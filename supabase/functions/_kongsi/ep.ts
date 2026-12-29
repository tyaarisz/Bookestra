// MyBookestra: pembantu EasyParcel Open API (versi 2026-12, OAuth 2.0) untuk akaun Bookestra.
// Rahsia: EASYPARCEL_CLIENT_ID, EASYPARCEL_CLIENT_SECRET. Token disimpan dalam jadual easyparcel_sambungan
// (diisi oleh fungsi easyparcel-oauth apabila admin menyambung akaun).
// deno-lint-ignore-file no-explicit-any
export const API = "https://api.easyparcel.com/open_api/2026-12/";
export const TOKEN_URL = "https://api.easyparcel.com/oauth/token";
export const LOGIN_URL = "https://api.easyparcel.com/oauth/login";
export const REDIRECT_URI = () => `${Deno.env.get("SUPABASE_URL")}/functions/v1/easyparcel-oauth`;
const CID = () => Deno.env.get("EASYPARCEL_CLIENT_ID") ?? "";
const CSEC = () => Deno.env.get("EASYPARCEL_CLIENT_SECRET") ?? "";
export const kunciAda = () => !!(CID() && CSEC());

// Kod negeri MyBookestra → ISO 3166-2 (format EasyParcel)
export const ISO: Record<string, string> = {
  jhr: "MY-01", kdh: "MY-02", ktn: "MY-03", mlk: "MY-04", nsn: "MY-05", phg: "MY-06", png: "MY-07", prk: "MY-08",
  pls: "MY-09", sgr: "MY-10", trg: "MY-11", sbh: "MY-12", srw: "MY-13", kul: "MY-14", lbn: "MY-15", pjy: "MY-16",
};
// Nombor telefon Malaysia tanpa awalan 0 / 60 (cth. 0123456789 → 123456789)
export function telefon(t: string) {
  let d = String(t ?? "").replace(/\D/g, "");
  if (d.startsWith("60") && d.length >= 11) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  return d;
}

// ===== Token =====
export async function tukarToken(body: Record<string, string>) {
  const auth = "Basic " + btoa(`${CID()}:${CSEC()}`);
  let res = await fetch(TOKEN_URL, { method: "POST", headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(body) });
  if (!res.ok && res.status !== 401) {
    // sesetengah pelayan OAuth hanya menerima JSON
    res = await fetch(TOKEN_URL, { method: "POST", headers: { Authorization: auth, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
  }
  const j: any = await res.json().catch(() => ({}));
  const t = j.access_token ? j : j.data;
  if (!res.ok || !t?.access_token) throw new Error(`Token EasyParcel gagal: ${j.message || j.error_description || j.error || res.status}`);
  return t;
}
export function barisToken(t: any) {
  return {
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    expires_at: t.expires_at ?? new Date(Date.now() + (Number(t.expires_in) || 3600) * 1000).toISOString(),
    refresh_expires_at: t.refresh_token_expires_at ?? (t.refresh_token_expires_in ? new Date(Date.now() + Number(t.refresh_token_expires_in) * 1000).toISOString() : null),
    updated_at: new Date().toISOString(),
  };
}
export async function epAktif(db: any) {
  if (!kunciAda()) return false;
  const { data } = await db.from("easyparcel_sambungan").select("id").eq("id", 1).maybeSingle();
  return !!data;
}
async function token(db: any): Promise<string> {
  const { data: s } = await db.from("easyparcel_sambungan").select("*").eq("id", 1).maybeSingle();
  if (!s) throw new Error("Akaun EasyParcel belum disambung");
  if (new Date(s.expires_at).getTime() - Date.now() > 5 * 60e3) return s.access_token;
  const t = await tukarToken({ grant_type: "refresh_token", refresh_token: s.refresh_token, redirect_uri: REDIRECT_URI() });
  const b = barisToken({ refresh_token: s.refresh_token, ...t });
  await db.from("easyparcel_sambungan").update(b).eq("id", 1);
  return b.access_token;
}

// ===== Panggilan API =====
export async function ep(db: any, laluan: string, body?: unknown, kepala: Record<string, string> = {}): Promise<any> {
  const res = await fetch(API + laluan, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${await token(db)}`, "Content-Type": "application/json", Accept: "application/json", ...kepala },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j: any = await res.json().catch(() => ({}));
  const kod = Number(j.status_code ?? res.status);
  if (!res.ok || kod >= 400) throw new Error(`EasyParcel ${laluan}: ${j.message || res.status}`);
  return j;
}

// Berat bungkusan (kg): berat buku × kuantiti, minimum 0.1 kg; saiz anggaran sebuah buku
export const beratKg = (gram: number, qty: number) => Math.max(0.1, Math.round((gram * qty) / 10) / 100);
const saiz = (qty: number) => ({ length: 25, width: 18, height: Math.min(40, 3 * qty) });

// Kurier yang ditawarkan kepada pembeli MyBookestra (J&T Express dan Poslaju sahaja; J&T Cargo dikecualikan)
export function kurierDibenarkan(nama: string) {
  const n = nama.toLowerCase();
  if (/j\s*&\s*t|j\s*and\s*t/.test(n)) return !n.includes("cargo");
  return /pos\s*laju/.test(n);
}

export type Kadar = { service_id: string; kurier: string; servis: string; harga: number; tempoh: string | null };
export async function semakKadar(db: any, dari: { poskod: string; negeri: string }, ke: { poskod: string; negeri: string }, kg: number, nilai: number, qty = 1): Promise<Kadar[]> {
  const j = await ep(db, "shipment/quotations", {
    auto_apply_coupon: false,
    shipment: [{
      sender: { postcode: dari.poskod, subdivision_code: ISO[dari.negeri], country: "MY" },
      receiver: { postcode: ke.poskod, subdivision_code: ISO[ke.negeri], country: "MY" },
      parcel_value: Number(nilai.toFixed(2)), parcel_value_currency_code: "MYR", weight: kg, ...saiz(qty),
    }],
  });
  const r = j.data?.[0];
  if (!r || r.status !== "success") throw new Error(r?.message || "Kadar tidak ditemui untuk poskod ini");
  return (r.quotations ?? [])
    .filter((q: any) => q.courier?.is_pickup && !q.courier?.is_deliver_to_point)
    .map((q: any) => ({
      service_id: String(q.courier.service_id),
      kurier: String(q.courier.courier_name ?? q.courier.service_name ?? "Kurier"),
      servis: String(q.courier.service_name ?? ""),
      harga: Number(q.pricing?.total_amount),
      tempoh: q.courier.delivery_duration ? String(q.courier.delivery_duration) : null,
    }))
    .filter((x: Kadar) => x.service_id && x.harga > 0 && kurierDibenarkan(`${x.kurier} ${x.servis}`))
    .sort((a: Kadar, b: Kadar) => a.harga - b.harga);
}

// Tarikh pickup: hari bekerja seterusnya (waktu Malaysia), elak Ahad
export function tarikhPickup() {
  const t = new Date(Date.now() + 8 * 3600e3 + 864e5);
  if (t.getUTCDay() === 0) t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

// Tempah penghantaran untuk pesanan yang sudah dibayar (dibayar daripada kredit EasyParcel Bookestra)
export async function tempahPesanan(db: any, orderId: string) {
  const { data: o } = await db.from("orders").select("*").eq("id", orderId).single();
  if (!o || o.jenis !== "fizikal" || o.status !== "dibayar") throw new Error("Pesanan tidak layak ditempah");
  if (o.ep_parcel_no) return o;
  const [{ data: l }, { data: pk }, { data: u }] = await Promise.all([
    db.from("listings").select("tajuk, berat_gram").eq("id", o.listing_id).single(),
    db.from("seller_pickup").select("*").eq("seller_id", o.seller_id).single(),
    db.auth.admin.getUserById(o.buyer_id),
  ]);
  if (!pk) throw new Error("Penjual belum mengisi alamat pickup");
  const a = o.alamat ?? {};
  const kg = beratKg(l.berat_gram, o.kuantiti);
  const sz = saiz(o.kuantiti);
  const nilai = Number(((o.amount_sen - o.pos_sen) / 100).toFixed(2));
  try {
    const j = await ep(db, "shipment/submit_orders", {
      auto_apply_coupon: false,
      shipment: [{
        reference: o.id.slice(0, 30), service_id: o.kurier?.service_id, collection_date: tarikhPickup(), weight: kg, ...sz,
        item: [{ content: `Buku: ${l.tajuk}`.slice(0, 60), weight: kg, ...sz, currency_code: "MYR", value: nilai, quantity: o.kuantiti }],
        sender: { name: pk.nama, phone_number_country_code: "MY", phone_number: telefon(pk.telefon), address_1: pk.alamat1, address_2: pk.alamat2 ?? "", postcode: pk.poskod, city: pk.bandar, subdivision_code: ISO[pk.negeri], country_code: "MY" },
        receiver: { name: a.nama, phone_number_country_code: "MY", phone_number: telefon(a.telefon), email: u?.user?.email ?? undefined, address_1: a.alamat1, address_2: a.alamat2 ?? "", postcode: a.poskod, city: a.bandar, subdivision_code: ISO[a.negeri], country_code: "MY" },
        feature: { sms_tracking: false, email_tracking: true, whatsapp_tracking: false },
      }],
    }, { "Idempotency-Key": `mybookestra-${o.id}` });
    const d = j.data?.[0];
    const s = d?.shipments?.[0];
    if (!s || s.status !== "success" || !s.shipment_number) throw new Error((s?.errors ?? []).join("; ") || j.message || "Tempahan EasyParcel gagal");
    const kemas = { status_hantar: "ditempah", ep_order_no: d.order_details?.order_number ?? null, ep_parcel_no: s.shipment_number,
      awb_no: s.awb_number || null, awb_url: s.awb_urls_by_format?.A6 || s.awb_url || null, tracking_url: s.tracking_url || null, tempah_ralat: null };
    await db.from("orders").update(kemas).eq("id", o.id);
    return { ...o, ...kemas };
  } catch (e) {
    await db.from("orders").update({ status_hantar: "gagal_tempah", tempah_ralat: String((e as Error).message).slice(0, 300) }).eq("id", o.id);
    throw e;
  }
}

// Kemas kini AWB & status penghantaran daripada EasyParcel
export async function semakStatus(db: any, orders: any[]) {
  const hasil: any[] = [];
  // 1) AWB belum ada → minta butiran shipment
  for (const o of orders.filter((x) => x.ep_parcel_no && !x.awb_no).slice(0, 20)) {
    const j = await ep(db, "shipment/details", { shipment_number: o.ep_parcel_no }).catch(() => null);
    const sd = j?.data?.[0]?.shipment_details;
    if (!sd) continue;
    const kemas: Record<string, unknown> = { ship_status: sd.shipment_status ?? null };
    if (sd.awb_number) { kemas.awb_no = sd.awb_number; o.awb_no = sd.awb_number; }
    if (sd.awb_url) kemas.awb_url = sd.awb_url;
    if (sd.tracking_url) kemas.tracking_url = sd.tracking_url;
    await db.from("orders").update(kemas).eq("id", o.id);
    hasil.push({ id: o.id, ...kemas });
  }
  // 2) Jejak status menggunakan nombor AWB (maksimum 50 sekali)
  const ada = orders.filter((x) => x.awb_no).slice(0, 50);
  if (!ada.length) return hasil;
  const j = await ep(db, "shipment/tracking_status", { awb_numbers: ada.map((o) => o.awb_no) });
  for (const r of j.data?.results ?? []) {
    const o = ada.find((x) => x.awb_no === r.awb_number);
    if (!o || r.status !== "success") continue;
    const kod = Number(r.latest_shipment_status_code);
    const kemas: Record<string, unknown> = { ship_status: r.latest_tracking_status ?? null };
    if (kod === 5) {
      kemas.status_hantar = "sampai"; kemas.sampai_at = o.sampai_at ?? new Date().toISOString();
      if (!o.dihantar_at) kemas.dihantar_at = new Date().toISOString();
    } else if ([3, 4, 8, 11].includes(kod)) {
      kemas.status_hantar = "dalam_hantaran"; if (!o.dihantar_at) kemas.dihantar_at = new Date().toISOString();
    }
    await db.from("orders").update(kemas).eq("id", o.id);
    hasil.push({ id: o.id, ...kemas });
  }
  return hasil;
}
