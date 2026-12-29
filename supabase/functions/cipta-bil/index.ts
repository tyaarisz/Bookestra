// MyBookestra: cipta bil Billplz untuk pembelian ebook (dengan komisen affiliate) dan buku fizikal (dengan kos pos EasyParcel).
// Rahsia: BILLPLZ_API_KEY, BILLPLZ_COLLECTION_ID, BILLPLZ_X_SIGNATURE, BILLPLZ_SANDBOX ("true" untuk ujian), EASYPARCEL_CLIENT_ID/SECRET
import { cors, json, dbAdmin, penggunaDari, NEGERI } from "./common.ts";
import { epAktif, semakKadar, beratKg } from "./ep.ts";

const TEMPOH_AFFILIATE_HARI = 30;
const SITE = "https://mybookestra.com";

// deno-lint-ignore no-explicit-any
function semakAlamat(a: any) {
  if (!a || typeof a !== "object") return null;
  const t = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const x = { nama: t(a.nama, 100), telefon: t(a.telefon, 20).replace(/[\s-]/g, ""), alamat1: t(a.alamat1, 100), alamat2: t(a.alamat2, 100), poskod: t(a.poskod, 5), bandar: t(a.bandar, 60), negeri: t(a.negeri, 3) };
  if (x.nama.length < 2 || !/^[0-9+]{9,15}$/.test(x.telefon) || x.alamat1.length < 3 || !/^[0-9]{5}$/.test(x.poskod) || x.bandar.length < 2 || !NEGERI.includes(x.negeri)) return null;
  return x;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ralat: "Kaedah tidak dibenarkan" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = dbAdmin();
    const user = await penggunaDari(db, req);
    if (!user) return json({ ralat: "Sila log masuk" }, 401);

    const body = await req.json().catch(() => ({}));
    const { listing_id, ref } = body;
    if (typeof listing_id !== "string") return json({ ralat: "Permintaan tidak sah" }, 400);

    const { data: l } = await db.from("listings")
      .select("id, tajuk, harga, jenis, aktif, ebook_status, seller_id, komisen_affiliate, dipadam_at, stok, pra_tempah, berat_gram, kedai:sellers!listings_seller_id_fkey(aktif, affiliate_aktif, boleh_hantar)")
      .eq("id", listing_id).maybeSingle();
    // deno-lint-ignore no-explicit-any
    const kedai = (l as any)?.kedai;
    if (!l || !l.aktif || l.dipadam_at || !kedai?.aktif) return json({ ralat: "Buku ini tidak tersedia untuk dibeli" }, 400);
    if (l.seller_id === user.id) return json({ ralat: "Anda pemilik buku ini" }, 400);

    const KEY = Deno.env.get("BILLPLZ_API_KEY");
    const COL = Deno.env.get("BILLPLZ_COLLECTION_ID");
    const bayaranAktif = !!(KEY && COL && Deno.env.get("BILLPLZ_X_SIGNATURE"));

    // deno-lint-ignore no-explicit-any
    let pesanan: Record<string, any>;
    let keterangan: string;

    if (l.jenis === "fizikal") {
      // ===== Buku fizikal =====
      if (!(await epAktif(db))) return json({ kod: "belum_aktif", ralat: "Penghantaran melalui MyBookestra belum diaktifkan" }, 503);
      if (!kedai.boleh_hantar || !l.berat_gram) return json({ ralat: "Buku ini tidak boleh dihantar melalui MyBookestra" }, 400);
      const qty = Math.floor(Number(body.kuantiti) || 1);
      if (qty < 1 || qty > 20) return json({ ralat: "Kuantiti tidak sah" }, 400);
      if (!l.pra_tempah && (l.stok ?? 0) < qty) return json({ ralat: `Stok tidak mencukupi (baki ${l.stok ?? 0})` }, 400);
      const alamat = semakAlamat(body.alamat);
      if (!alamat) return json({ ralat: "Sila lengkapkan alamat penghantaran" }, 400);
      if (typeof body.service_id !== "string") return json({ ralat: "Sila pilih kurier" }, 400);
      if (!bayaranAktif) return json({ kod: "belum_aktif", ralat: "Pembayaran belum diaktifkan" }, 503);

      const { data: pk } = await db.from("seller_pickup").select("poskod, negeri").eq("seller_id", l.seller_id).single();
      if (!pk) return json({ ralat: "Penjual belum mengisi alamat pickup" }, 400);
      // kira semula kos pos di pelayan (harga daripada pelayar tidak dipercayai)
      const kadar = await semakKadar(db, pk, alamat, beratKg(l.berat_gram, qty), Number(l.harga) * qty, qty);
      const pilih = kadar.find((k) => k.service_id === body.service_id);
      if (!pilih) return json({ ralat: "Kadar kurier telah berubah. Sila semak kos pos semula." }, 409);
      const hargaSen = Math.round(Number(l.harga) * 100) * qty;
      const posSen = Math.round(pilih.harga * 100);
      if (hargaSen < 100) return json({ ralat: "Harga terlalu rendah untuk bayaran dalam talian" }, 400);
      await db.from("alamat_saya").upsert({ user_id: user.id, ...alamat, alamat2: alamat.alamat2 || null, updated_at: new Date().toISOString() });
      pesanan = { buyer_id: user.id, listing_id: l.id, seller_id: l.seller_id, jenis: "fizikal", kuantiti: qty, amount_sen: hargaSen + posSen, pos_sen: posSen,
        kurier: { service_id: pilih.service_id, kurier: pilih.kurier, servis: pilih.servis, harga: pilih.harga, tempoh: pilih.tempoh }, alamat };
      keterangan = `${qty} × ${l.tajuk} + pos ${pilih.kurier}`;
    } else {
      // ===== Ebook =====
      if (l.ebook_status !== "sedia") return json({ ralat: "Ebook ini tidak tersedia untuk dibeli" }, 400);
      const { data: ada } = await db.from("ebook_access").select("user_id").eq("user_id", user.id).eq("listing_id", l.id).maybeSingle();
      if (ada) return json({ sudah_ada: true });
      const sen = Math.round(Number(l.harga) * 100);
      if (sen === 0) {
        await db.from("ebook_access").insert({ user_id: user.id, listing_id: l.id, sumber: "percuma" });
        return json({ sudah_ada: true });
      }
      if (!bayaranAktif) return json({ kod: "belum_aktif", ralat: "Pembayaran belum diaktifkan" }, 503);
      if (sen < 100) return json({ ralat: "Harga minimum untuk bayaran dalam talian ialah RM1.00" }, 400);
      let aff: { id: string; kadar: number; sen: number } | null = null;
      if (typeof ref === "string" && ref && kedai.affiliate_aktif && l.komisen_affiliate) {
        const { data: ap } = await db.from("profiles").select("id").eq("username", ref.toLowerCase().slice(0, 40)).maybeSingle();
        if (ap && ap.id !== user.id && ap.id !== l.seller_id) {
          const sejak = new Date(Date.now() - TEMPOH_AFFILIATE_HARI * 864e5).toISOString();
          const { count } = await db.from("affiliate_clicks").select("id", { count: "exact", head: true })
            .eq("affiliate_id", ap.id).eq("listing_id", l.id).gte("created_at", sejak);
          if ((count ?? 0) > 0) aff = { id: ap.id, kadar: l.komisen_affiliate, sen: Math.floor((sen * l.komisen_affiliate) / 100) };
        }
      }
      pesanan = { buyer_id: user.id, listing_id: l.id, seller_id: l.seller_id, amount_sen: sen,
        affiliate_id: aff?.id ?? null, affiliate_kadar: aff?.kadar ?? null, affiliate_sen: aff?.sen ?? 0 };
      keterangan = `Ebook: ${l.tajuk}`;
    }

    const { data: prof } = await db.from("profiles").select("nama").eq("id", user.id).single();
    const { data: o, error: oe } = await db.from("orders").insert(pesanan).select("id").single();
    if (oe || !o) { console.error(oe); return json({ ralat: "Pesanan gagal dicipta" }, 500); }

    const base = Deno.env.get("BILLPLZ_SANDBOX") === "true" ? "https://www.billplz-sandbox.com" : "https://www.billplz.com";
    const res = await fetch(`${base}/api/v3/bills`, {
      method: "POST",
      headers: { Authorization: "Basic " + btoa(KEY + ":"), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        collection_id: COL!, email: user.email ?? "", name: (prof?.nama ?? "Pembeli MyBookestra").slice(0, 255),
        amount: String(pesanan.amount_sen), callback_url: `${url}/functions/v1/billplz-callback`, redirect_url: `${SITE}/bayaran/${o.id}`,
        description: keterangan.slice(0, 200), reference_1_label: "Pesanan", reference_1: o.id,
      }),
    });
    const bill = await res.json().catch(() => ({}));
    if (!res.ok || !bill.id || !bill.url) {
      await db.from("orders").update({ status: "gagal", maklumat: { cipta: bill } }).eq("id", o.id);
      return json({ ralat: "Bil gagal dicipta. Cuba lagi sebentar." }, 502);
    }
    await db.from("orders").update({ billplz_bill_id: bill.id, billplz_url: bill.url }).eq("id", o.id);
    return json({ url: bill.url, order_id: o.id });
  } catch (e) {
    console.error(e);
    return json({ ralat: (e as Error).message?.startsWith("EasyParcel") ? "Kos pos tidak dapat disemak sekarang. Cuba lagi." : "Ralat pelayan" }, 500);
  }
});
