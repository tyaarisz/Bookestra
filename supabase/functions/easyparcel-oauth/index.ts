// MyBookestra: sambung akaun EasyParcel Bookestra melalui OAuth 2.0.
//   POST { aksi: "mula" }  (admin, dengan JWT)  → { url } halaman log masuk EasyParcel
//   POST { aksi: "putus" } (admin)              → padam sambungan
//   GET  ?code=…&state=…                        → EasyParcel kembali ke sini; token disimpan, admin dibawa semula ke laman
import { cors, json, dbAdmin, penggunaDari } from "./common.ts";
import { kunciAda, tukarToken, barisToken, LOGIN_URL, REDIRECT_URI, ep } from "./ep.ts";

const KEMBALI = "https://mybookestra.com/admin?tab=hantar";
const pulang = (status: string) => new Response(null, { status: 302, headers: { Location: `${KEMBALI}&ep=${encodeURIComponent(status)}` } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = dbAdmin();

  if (req.method === "GET") {
    const u = new URL(req.url);
    const code = u.searchParams.get("code");
    const state = u.searchParams.get("state") ?? "";
    if (u.searchParams.get("error")) return pulang("ditolak");
    if (!code || !state) return pulang("tidak_lengkap");
    // state mesti wujud, belum digunakan dan kurang 15 minit
    const { data: st } = await db.from("easyparcel_oauth_state").delete().eq("state", state).select("admin_id, created_at").maybeSingle();
    if (!st || Date.now() - new Date(st.created_at).getTime() > 15 * 60e3) return pulang("tamat_tempoh");
    try {
      const t = await tukarToken({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI() });
      await db.from("easyparcel_sambungan").upsert({ id: 1, ...barisToken(t), disambung_oleh: st.admin_id });
      const a = await ep(db, "account/get_account_information").catch(() => null);
      if (a?.data?.account) await db.from("easyparcel_sambungan").update({ akaun: a.data.account }).eq("id", 1);
      return pulang("ok");
    } catch (e) {
      console.error(e);
      return pulang("gagal");
    }
  }

  if (req.method !== "POST") return json({ ralat: "Kaedah tidak dibenarkan" }, 405);
  const user = await penggunaDari(db, req);
  if (!user) return json({ ralat: "Sila log masuk" }, 401);
  const { data: prof } = await db.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!prof?.is_admin) return json({ ralat: "Akses admin sahaja" }, 403);
  const { aksi } = await req.json().catch(() => ({}));

  if (aksi === "mula") {
    if (!kunciAda()) return json({ ralat: "EASYPARCEL_CLIENT_ID / EASYPARCEL_CLIENT_SECRET belum disimpan di Supabase" }, 503);
    const state = crypto.randomUUID() + crypto.randomUUID().slice(0, 8);
    await db.from("easyparcel_oauth_state").delete().lt("created_at", new Date(Date.now() - 3600e3).toISOString());
    await db.from("easyparcel_oauth_state").insert({ state, admin_id: user.id });
    const url = `${LOGIN_URL}?` + new URLSearchParams({ client_id: Deno.env.get("EASYPARCEL_CLIENT_ID")!, redirect_uri: REDIRECT_URI(), state });
    return json({ url });
  }
  if (aksi === "putus") {
    await db.from("easyparcel_sambungan").delete().eq("id", 1);
    return json({ ok: true });
  }
  return json({ ralat: "Aksi tidak dikenali" }, 400);
});
