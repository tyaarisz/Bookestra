# Edge Functions MyBookestra

Salinan rujukan fungsi yang di-deploy ke Supabase. Setiap fungsi di-deploy bersama `common.ts` dan `ep.ts`
dari folder `_kongsi` (diletakkan sebelah `index.ts`).

| Fungsi | JWT | Tujuan |
|---|---|---|
| cipta-bil | ya | Cipta bil Billplz (ebook & buku fizikal + kos pos) |
| billplz-callback | tidak | Sahkan bayaran (X Signature), beri akses ebook / tempah penghantaran EasyParcel |
| kadar-pos | ya | Semak kos pos EasyParcel untuk pembeli |
| hantaran | ya | Semak status penghantaran, baki kredit, tempah semula (admin) |
| easyparcel-oauth | tidak | Sambung akaun EasyParcel (OAuth 2.0) dari Panel admin |

Rahsia (Supabase → Edge Functions → Secrets): BILLPLZ_API_KEY, BILLPLZ_COLLECTION_ID, BILLPLZ_X_SIGNATURE,
BILLPLZ_SANDBOX, EASYPARCEL_CLIENT_ID, EASYPARCEL_CLIENT_SECRET (app MyBookestra di EasyParcel Developer Hub).
Token OAuth disimpan dalam jadual `easyparcel_sambungan` (hanya boleh dibaca oleh fungsi pelayan).
EasyParcel Open API versi 2026-12: https://easyparcel.github.io/OpenAPI
