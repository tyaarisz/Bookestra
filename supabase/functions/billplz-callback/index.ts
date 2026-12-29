// MyBookestra: terima pemberitahuan bayaran Billplz (callback pelayan & redirect pelayar).
// Setiap pemberitahuan disahkan dengan X Signature (HMAC-SHA256) dan disemak semula dengan API Billplz.
// Ebook: akses diberi automatik. Buku fizikal: stok dikurangkan dan penghantaran ditempah di EasyParcel.
import { cors, json, dbAdmin } from "./common.ts";
import { epAktif, tempahPesanan } from "./ep.ts";

async function hmacHex(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function samaMasaTetap(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function rentetanSumber(p: Record<string, string>) {
  return Object.entries(p)
    .map(([k, v]) => [k.replace(/[\[\]]/g, ""), v] as const)
    .filter(([k]) => k !== "x_signature" && k !== "billplzx_signature")
    .map(([k, v]) => k + v)
    .sort((a, b) => { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; })
    .join("|");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ralat: "Kaedah tidak dibenarkan" }, 405);
  const XKEY = Deno.env.get("BILLPLZ_X_SIGNATURE");
  const KEY = Deno.env.get("BILLPLZ_API_KEY");
  if (!XKEY || !KEY) return json({ ralat: "Pembayaran belum diaktifkan" }, 503);

  let p: Record<string, string> = {};
  let mod = "callback";
  const jenis = req.headers.get("content-type") ?? "";
  if (jenis.includes("application/json")) {
    const b = await req.json().catch(() => ({}));
    if (b && typeof b.params === "object") { p = Object.fromEntries(Object.entries(b.params).map(([k, v]) => [k, String(v)])); mod = "redirect"; }
  } else {
    const f = await req.formData().catch(() => null);
    if (f) for (const [k, v] of f.entries()) p[k] = String(v);
  }
  const sig = p["x_signature"] ?? p["billplz[x_signature]"] ?? "";
  const billId = p["id"] ?? p["billplz[id]"] ?? "";
  if (!sig || !billId) return json({ ralat: "Data tidak lengkap" }, 400);
  const kira = await hmacHex(XKEY, rentetanSumber(p));
  if (!samaMasaTetap(kira, sig)) { console.warn("X Signature tidak sah untuk bil", billId); return json({ ralat: "Tandatangan tidak sah" }, 401); }

  const db = dbAdmin();
  const { data: o } = await db.from("orders").select("*").eq("billplz_bill_id", billId).maybeSingle();
  if (!o) return json({ ralat: "Pesanan tidak ditemui" }, 404);

  const dibayarMenurutPemberitahuan = (p["paid"] ?? p["billplz[paid]"]) === "true";
  if (dibayarMenurutPemberitahuan && o.status !== "dibayar") {
    const base = Deno.env.get("BILLPLZ_SANDBOX") === "true" ? "https://www.billplz-sandbox.com" : "https://www.billplz.com";
    const r = await fetch(`${base}/api/v3/bills/${encodeURIComponent(billId)}`, { headers: { Authorization: "Basic " + btoa(KEY + ":") } });
    const bill = await r.json().catch(() => ({}));
    if (r.ok && bill.paid === true && Number(bill.paid_amount ?? bill.amount) >= o.amount_sen) {
      const { data: dikemaskini } = await db.from("orders")
        .update({ status: "dibayar", paid_at: new Date().toISOString(), maklumat: { ...(o.maklumat ?? {}), bayaran: { state: bill.state, paid_at: bill.paid_at, transaction_id: p["transaction_id"] ?? p["billplz[transaction_id]"] ?? null } } })
        .eq("id", o.id).neq("status", "dibayar").select("id");
      if (dikemaskini?.length) {
        if (o.jenis === "fizikal") {
          await db.rpc("kurang_stok", { p_listing: o.listing_id, p_kuantiti: o.kuantiti });
          if (await epAktif(db)) {
            try { await tempahPesanan(db, o.id); } catch (e) { console.error("Tempahan EasyParcel gagal untuk", o.id, e); }
          }
        } else {
          await db.from("ebook_access").upsert({ user_id: o.buyer_id, listing_id: o.listing_id, sumber: "beli", order_id: o.id }, { onConflict: "user_id,listing_id", ignoreDuplicates: true });
        }
      }
    } else {
      console.warn("Billplz tidak mengesahkan bayaran untuk", billId);
    }
  } else if (!dibayarMenurutPemberitahuan && o.status === "menunggu" && mod === "callback" && (p["state"] ?? "") !== "due") {
    await db.from("orders").update({ status: "gagal" }).eq("id", o.id).eq("status", "menunggu");
  }

  if (mod === "callback") return new Response("OK", { status: 200 });
  const { data: akhir } = await db.from("orders").select("status, jenis").eq("id", o.id).single();
  return json({ status: akhir?.status ?? o.status, order_id: o.id, listing_id: o.listing_id, jenis: akhir?.jenis ?? o.jenis });
});
