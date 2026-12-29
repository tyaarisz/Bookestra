// MyBookestra: urus penghantaran buku fizikal.
//   { aksi: "semak", order_id }   → kemas kini status daripada EasyParcel (pembeli, penjual atau admin)
//   { aksi: "semak_semua" }       → kemas kini semua pesanan dalam hantaran (admin)
//   { aksi: "tempah", order_id }  → cuba tempah semula penghantaran yang gagal (admin)
import { cors, json, dbAdmin, penggunaDari } from "./common.ts";
import { epAktif, tempahPesanan, semakStatus, ep } from "./ep.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ralat: "Kaedah tidak dibenarkan" }, 405);
  try {
    const db = dbAdmin();
    const user = await penggunaDari(db, req);
    if (!user) return json({ ralat: "Sila log masuk" }, 401);
    const { data: prof } = await db.from("profiles").select("is_admin").eq("id", user.id).single();
    const admin = !!prof?.is_admin;
    const { aksi, order_id } = await req.json().catch(() => ({}));
    if (!(await epAktif(db))) return json({ kod: "belum_aktif", ralat: "Akaun EasyParcel belum disambung" }, 503);

    if (aksi === "akaun") {
      if (!admin) return json({ ralat: "Akses admin sahaja" }, 403);
      const [w, a] = await Promise.all([ep(db, "wallet").catch((e) => ({ ralat: (e as Error).message })), ep(db, "account/get_account_information").catch((e) => ({ ralat_akaun: (e as Error).message }))]);
      // deno-lint-ignore no-explicit-any
      const wd: any = (w as any)?.data;
      const baki = wd?.wallet?.[0]?.balance ?? null;
      const percuma = wd?.free_credit_wallet?.[0]?.balance ?? 0;
      // deno-lint-ignore no-explicit-any
      const akaun = (a as any)?.data?.account ?? (a as any)?.data?.[0]?.account ?? null;
      if (akaun) await db.from("easyparcel_sambungan").update({ akaun }).eq("id", 1);
      // deno-lint-ignore no-explicit-any
      return json({ baki, percuma, akaun, ralat: (w as any)?.ralat ?? (a as any)?.ralat_akaun ?? (baki == null ? `Respons wallet: ${JSON.stringify(w).slice(0, 300)}` : null) });
    }

    if (aksi === "semak_semua") {
      if (!admin) return json({ ralat: "Akses admin sahaja" }, 403);
      const { data } = await db.from("orders").select("*").eq("jenis", "fizikal").in("status_hantar", ["ditempah", "dalam_hantaran"]).limit(70);
      return json({ dikemas_kini: await semakStatus(db, data ?? []) });
    }
    if (typeof order_id !== "string") return json({ ralat: "Permintaan tidak sah" }, 400);
    const { data: o } = await db.from("orders").select("*").eq("id", order_id).maybeSingle();
    if (!o || o.jenis !== "fizikal") return json({ ralat: "Pesanan tidak ditemui" }, 404);

    if (aksi === "tempah") {
      if (!admin) return json({ ralat: "Akses admin sahaja" }, 403);
      return json({ pesanan: await tempahPesanan(db, o.id) });
    }
    if (aksi === "semak") {
      if (!admin && user.id !== o.buyer_id && user.id !== o.seller_id) return json({ ralat: "Tiada akses" }, 403);
      const r = await semakStatus(db, [o]);
      return json({ dikemas_kini: r });
    }
    return json({ ralat: "Aksi tidak dikenali" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ralat: (e as Error).message || "Ralat pelayan" }, 502);
  }
});
