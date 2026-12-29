// Tukar nilai ini setiap kali Terma Penjual dikemas kini dengan ketara.
// Permohonan penjual merekodkan versi yang dipersetujui.
export const TERMA_PENJUAL_VERSI = '2026-12.2'
export const TERMA_PENJUAL_TARIKH = '29 Disember 2026'
export const EMEL_HUBUNGI = 'bookestra.my@gmail.com'

// Terma Pengguna & Dasar Privasi. Tukar versi bila kandungan berubah dengan ketara;
// pendaftaran baharu merekodkan versi yang dipersetujui dalam metadata akaun.
export const TERMA_PENGGUNA_VERSI = '2026-12'
export const TERMA_PENGGUNA_TARIKH = '29 Disember 2026'

// Kadar penjual (lihat Terma Penjual seksyen 5). Tukar di sini dan kemas kini versi terma jika kadar berubah.
export const KOMISEN_PLATFORM = 0.05 // 5% daripada harga buku
export const CAJ_BAYARAN = 1.25 // RM sejualan, caj pemprosesan Billplz

// Pecahan hasil sejualan untuk paparan kepada penjual. harga dan hasil dalam RM.
export function pecahanHasil(harga, kadarAffiliate = 0) {
  const h = Number(harga) || 0
  if (h <= 0) return { harga: 0, komisen: 0, caj: 0, affiliate: 0, terima: 0 }
  const sen = (x) => Math.round(x * 100) / 100
  const komisen = sen(h * KOMISEN_PLATFORM)
  const affiliate = sen((h * (Number(kadarAffiliate) || 0)) / 100)
  const terima = sen(h - komisen - CAJ_BAYARAN - affiliate)
  return { harga: h, komisen, caj: CAJ_BAYARAN, affiliate, terima }
}
export const rm = (x) => 'RM' + Number(x).toFixed(2)
