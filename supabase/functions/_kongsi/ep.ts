// MyBookestra: pembantu EasyParcel (Individual API, akaun Bookestra).
// Rahsia: EASYPARCEL_API_KEY; EASYPARCEL_DEMO="true" untuk pelayan ujian EasyParcel.
// deno-lint-ignore-file no-explicit-any
export const epAktif = () => !!Deno.env.get("EASYPARCEL_API_KEY");
const BASE = () => Deno.env.get("EASYPARCEL_DEMO") === "true" ? "https://demo.connect.easyparcel.my/" : "https://connect.easyparcel.my/";

function borang(api: string, bulk: Record<string, unknown>[], extra: Record<string, string> = {}) {
  const f = new URLSearchParams({ api, ...extra });
  bulk.forEach((b, i) => Object.entries(b).forEach(([k, v]) => { if (v !== undefined && v !== null) f.append(`bulk[${i}][${k}]`, String(v)); }));
  return f;
}
export async function ep(aksi: string, bulk: Record<string, unknown>[], extra: Record<string, string> = {}): Promise<any> {
  const api = Deno.env.get("EASYPARCEL_API_KEY");
  if (!api) throw new Error("EasyParcel belum diaktifkan");
  const res = await fetch(`${BASE()}?ac=${aksi}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: borang(api, bulk, extra) });
  const t = await res.text();
  let j: any; try { j = JSON.parse(t); } catch { throw new Error(`EasyParcel ${aksi}: respons tidak sah (${res.status})`); }
  if (j.api_status !== "Success") throw new Error(`EasyParcel ${aksi}: ${j.error_remark || j.error_code || "ralat"}`);
  return j;
}

// Berat bungkusan (kg): berat buku × kuantiti, minimum 0.1 kg
export const beratKg = (gram: number, qty: number) => Math.max(0.1, Math.round((gram * qty) / 10) / 100);

export type Kadar = { service_id: string; kurier: string; servis: string; harga: number; tempoh: string | null };
export async function semakKadar(dari: { poskod: string; negeri: string }, ke: { poskod: string; negeri: string }, kg: number, nilai: number): Promise<Kadar[]> {
  const j = await ep("EPRateCheckingBulk", [{
    pick_code: dari.poskod, pick_state: dari.negeri, pick_country: "MY",
    send_code: ke.poskod, send_state: ke.negeri, send_country: "MY",
    weight: kg, parcel_value: nilai.toFixed(2),
  }], { "exclude_fields[0]": "rates.*.dropoff_point", "exclude_fields[1]": "rates.*.pickup_point" });
  const r = j.result?.[0];
  if (!r || r.status !== "Success") throw new Error(r?.remarks || "Kadar tidak ditemui untuk poskod ini");
  return (r.rates ?? [])
    .filter((x: any) => !x.service_detail || String(x.service_detail).toLowerCase().includes("pickup"))
    .map((x: any) => ({
      service_id: String(x.service_id),
      kurier: String(x.courier_name ?? x.service_name ?? "Kurier"),
      servis: String(x.service_name ?? ""),
      harga: Number(x.price ?? x.shipment_price),
      tempoh: x.delivery ? String(x.delivery) : null,
    }))
    .filter((x: Kadar) => x.service_id && x.harga > 0)
    .sort((a: Kadar, b: Kadar) => a.harga - b.harga);
}

// Tarikh pickup: hari bekerja seterusnya (waktu Malaysia), elak Ahad
export function tarikhPickup() {
  const t = new Date(Date.now() + 8 * 3600e3 + 864e5);
  if (t.getUTCDay() === 0) t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

// Tempah & bayar penghantaran untuk satu pesanan yang sudah dibayar. Kemas kini pesanan dalam pangkalan data.
export async function tempahPesanan(db: any, orderId: string) {
  const { data: o } = await db.from("orders").select("*").eq("id", orderId).single();
  if (!o || o.jenis !== "fizikal" || o.status !== "dibayar") throw new Error("Pesanan tidak layak ditempah");
  if (o.ep_order_no && o.awb_no) return o;
  const [{ data: l }, { data: pk }, { data: u }] = await Promise.all([
    db.from("listings").select("tajuk, berat_gram, harga").eq("id", o.listing_id).single(),
    db.from("seller_pickup").select("*").eq("seller_id", o.seller_id).single(),
    db.auth.admin.getUserById(o.buyer_id),
  ]);
  if (!pk) throw new Error("Penjual belum mengisi alamat pickup");
  const a = o.alamat ?? {};
  try {
    let orderNo = o.ep_order_no;
    if (!orderNo) {
      const s = await ep("EPSubmitOrderBulk", [{
        weight: beratKg(l.berat_gram, o.kuantiti), content: `Buku: ${l.tajuk}`.slice(0, 35), value: ((o.amount_sen - o.pos_sen) / 100).toFixed(2),
        service_id: o.kurier?.service_id,
        pick_name: pk.nama, pick_contact: pk.telefon, pick_mobile: pk.telefon, pick_addr1: pk.alamat1, pick_addr2: pk.alamat2 ?? "",
        pick_city: pk.bandar, pick_state: pk.negeri, pick_code: pk.poskod, pick_country: "MY",
        send_name: a.nama, send_contact: a.telefon, send_mobile: a.telefon, send_addr1: a.alamat1, send_addr2: a.alamat2 ?? "",
        send_city: a.bandar, send_state: a.negeri, send_code: a.poskod, send_country: "MY",
        collect_date: tarikhPickup(), sms: 0, send_email: u?.user?.email ?? "", reference: o.id.slice(0, 30),
      }], { idempotency_key: o.id });
      const r = s.result?.[0];
      if (!r || r.status !== "Success" || !r.order_number) throw new Error(r?.remarks || "Tempahan EasyParcel gagal");
      orderNo = r.order_number;
      await db.from("orders").update({ ep_order_no: orderNo, ep_parcel_no: r.parcel_number ?? null }).eq("id", o.id);
    }
    const p = await ep("EPPayOrderBulk", [{ order_no: orderNo }]);
    const pr = p.result?.[0];
    const parcel = Array.isArray(pr?.parcel) ? pr.parcel[0] : null;
    if (!parcel?.awb) throw new Error(pr?.messagenow || "Bayaran EasyParcel gagal (semak baki kredit)");
    const kemas = { status_hantar: "ditempah", awb_no: parcel.awb, awb_url: parcel.awb_id_link ?? null, tracking_url: parcel.tracking_url ?? null,
      ep_parcel_no: parcel.parcelno ?? o.ep_parcel_no, tempah_ralat: null, ship_status: pr.messagenow ?? null };
    await db.from("orders").update(kemas).eq("id", o.id);
    return { ...o, ...kemas };
  } catch (e) {
    await db.from("orders").update({ status_hantar: "gagal_tempah", tempah_ralat: String((e as Error).message).slice(0, 300) }).eq("id", o.id);
    throw e;
  }
}

const DIHANTAR = ["collected", "delivering", "parcel has been collected", "parcel drop off at point", "on hold", "schedule in arrangement"];
// Kemas kini status penghantaran beberapa pesanan daripada EasyParcel
export async function semakStatus(db: any, orders: any[]) {
  const ada = orders.filter((o) => o.ep_order_no);
  if (!ada.length) return [];
  const j = await ep("EPParcelStatusBulk", ada.map((o) => ({ order_no: o.ep_order_no })));
  const hasil = [];
  for (const r of j.result ?? []) {
    const o = ada.find((x) => x.ep_order_no === r.order_no);
    const st = String(r.parcel?.[0]?.ship_status ?? "");
    if (!o || !st) continue;
    const s = st.toLowerCase();
    const kemas: Record<string, unknown> = { ship_status: st };
    if (s.includes("successfully delivered")) {
      kemas.status_hantar = "sampai"; kemas.sampai_at = o.sampai_at ?? new Date().toISOString();
      if (!o.dihantar_at) kemas.dihantar_at = new Date().toISOString();
    } else if (DIHANTAR.some((k) => s.includes(k))) {
      kemas.status_hantar = "dalam_hantaran"; if (!o.dihantar_at) kemas.dihantar_at = new Date().toISOString();
    }
    if (r.parcel?.[0]?.awb && !o.awb_no) kemas.awb_no = r.parcel[0].awb;
    if (r.parcel?.[0]?.awb_id_link && !o.awb_url) kemas.awb_url = r.parcel[0].awb_id_link;
    await db.from("orders").update(kemas).eq("id", o.id);
    hasil.push({ id: o.id, ...kemas });
  }
  return hasil;
}
