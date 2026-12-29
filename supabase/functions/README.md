# Edge Functions MyBookestra

Salinan rujukan fungsi yang di-deploy ke Supabase. Setiap fungsi di-deploy bersama `common.ts` dan `ep.ts`
dari folder `_kongsi` (diletakkan sebelah `index.ts`).

| Fungsi | JWT | Tujuan |
|---|---|---|
| cipta-bil | ya | Cipta bil Billplz (ebook & buku fizikal + kos pos) |
| billplz-callback | tidak | Sahkan bayaran (X Signature), beri akses ebook / tempah penghantaran EasyParcel |
| kadar-pos | ya | Semak kos pos EasyParcel untuk pembeli |
| hantaran | ya | Semak status penghantaran, tempah semula (admin) |

Rahsia (Supabase → Edge Functions → Secrets): BILLPLZ_API_KEY, BILLPLZ_COLLECTION_ID, BILLPLZ_X_SIGNATURE,
BILLPLZ_SANDBOX, EASYPARCEL_API_KEY, EASYPARCEL_DEMO ("true" untuk pelayan ujian EasyParcel).
