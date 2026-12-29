// MyBookestra: semak kos penghantaran buku fizikal (EasyParcel) untuk pembeli.
import { cors, json, dbAdmin, penggunaDari, NEGERI } from "./common.ts";
import { epAktif, semakKadar, beratKg } from "./ep.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ralat: "Kaedah tidak dibenarkan" }, 405);
  try {
    const db = dbAdmin();
    const user = await penggunaDari(db, req);
    if (!user) return json({ ralat: "Sila log masuk" }, 401);
    if (!(await epAktif(db))) return json({ kod: "belum_aktif", ralat: "Penghantaran melalui MyBookestra belum diaktifkan" }, 503);
    const { listing_id, kuantiti, poskod, negeri } = await req.json().catch(() => ({}));
    const qty = Number(kuantiti) || 1;
    if (typeof listing_id !== "string" || !/^[0-9]{5}$/.test(String(poskod)) || !NEGERI.includes(String(negeri)) || qty < 1 || qty > 20)
      return json({ ralat: "Maklumat alamat tidak sah" }, 400);
    const { data: l } = await db.from("listings").select("id, harga, jenis, aktif, dipadam_at, berat_gram, seller_id, kedai:sellers!listings_seller_id_fkey(aktif, boleh_hantar)").eq("id", listing_id).maybeSingle();
    // deno-lint-ignore no-explicit-any
    const k = (l as any)?.kedai;
    if (!l || l.jenis !== "fizikal" || !l.aktif || l.dipadam_at || !l.berat_gram || !k?.aktif || !k?.boleh_hantar) return json({ ralat: "Buku ini tidak boleh dihantar melalui MyBookestra" }, 400);
    const { data: pk } = await db.from("seller_pickup").select("poskod, negeri").eq("seller_id", l.seller_id).single();
    if (!pk) return json({ ralat: "Penjual belum mengisi alamat pickup" }, 400);
    const kadar = await semakKadar(db, pk, { poskod: String(poskod), negeri: String(negeri) }, beratKg(l.berat_gram, qty), Number(l.harga) * qty, qty);
    return json({ kadar: kadar.slice(0, 6), berat_kg: beratKg(l.berat_gram, qty) });
  } catch (e) {
    console.error(e);
    return json({ ralat: (e as Error).message || "Ralat pelayan" }, 502);
  }
});
