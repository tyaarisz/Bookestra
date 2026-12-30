// Tukar nilai ini setiap kali Terma Penjual dikemas kini dengan ketara.
// Permohonan penjual merekodkan versi yang dipersetujui.
export const TERMA_PENJUAL_VERSI = '2026-12.4'
export const TERMA_PENJUAL_TARIKH = '30 Disember 2026'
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
export const rm = (x) => (Number(x) < 0 ? '−RM' : 'RM') + Math.abs(Number(x) || 0).toFixed(2)

// ===== Pusingan pembayaran: 16hb (jualan 1–15hb) dan 1hb (jualan 16hb–akhir bulan lepas) =====
const pad = (n) => String(n).padStart(2, '0')
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
const hariAkhir = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate() // m: 1–12
// Tarikh hari ini di Malaysia
export function hariIniMyt() {
  const t = new Date(Date.now() + 8 * 3600e3)
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }
}
// Pusingan yang mengandungi tarikh jualan (y, m, d)
export function pusinganUntuk(y, m, d) {
  if (d <= 15) return { mula: iso(y, m, 1), akhir: iso(y, m, 15), bayar: iso(y, m, 16) }
  const [ny, nm] = m === 12 ? [y + 1, 1] : [y, m + 1]
  return { mula: iso(y, m, 16), akhir: iso(y, m, hariAkhir(y, m)), bayar: iso(ny, nm, 1) }
}
// n pusingan terkini yang sudah tamat (paling baru dahulu), untuk senarai admin
export function pusinganTamat(n = 6) {
  let { y, m, d } = hariIniMyt()
  const hasil = []
  // mula dari pusingan sebelum pusingan semasa
  let p = pusinganUntuk(y, m, d)
  for (let i = 0; i < n; i++) {
    const [py, pm, pd] = p.mula.split('-').map(Number)
    // hari sebelum p.mula
    if (pd === 16) p = pusinganUntuk(py, pm, 15)
    else { const [qy, qm] = pm === 1 ? [py - 1, 12] : [py, pm - 1]; p = pusinganUntuk(qy, qm, 16) }
    hasil.push(p)
  }
  return hasil
}
export const tarikhPendek = (s) => new Date(s + 'T00:00:00').toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' })
export const senRm = (sen) => rm((Number(sen) || 0) / 100)

// Amaran berat buku fizikal (Terma Penjual seksyen 7). Dipaparkan pada medan berat dan semasa mohon jual.
export const AMARAN_BERAT = 'Isi berat sebenar selepas dibungkus. Jika berat yang disahkan kurier lebih tinggi, 100% caj tambahan ditolak daripada hasil jualan anda.'
