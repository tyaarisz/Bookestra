// Penghantaran buku fizikal (EasyParcel)
export const NEGERI = [
  ['jhr', 'Johor'], ['kdh', 'Kedah'], ['ktn', 'Kelantan'], ['mlk', 'Melaka'], ['nsn', 'Negeri Sembilan'], ['phg', 'Pahang'],
  ['prk', 'Perak'], ['pls', 'Perlis'], ['png', 'Pulau Pinang'], ['sgr', 'Selangor'], ['trg', 'Terengganu'],
  ['kul', 'W.P. Kuala Lumpur'], ['pjy', 'W.P. Putrajaya'], ['lbn', 'W.P. Labuan'], ['srw', 'Sarawak'], ['sbh', 'Sabah'],
]
export const namaNegeri = (k) => NEGERI.find(([v]) => v === k)?.[1] ?? k
export const ALAMAT_KOSONG = { nama: '', telefon: '', alamat1: '', alamat2: '', poskod: '', bandar: '', negeri: '' }

export function bersihAlamat(a) {
  return { nama: a.nama.trim(), telefon: a.telefon.replace(/[\s-]/g, ''), alamat1: a.alamat1.trim(), alamat2: a.alamat2?.trim() || null, poskod: a.poskod.trim(), bandar: a.bandar.trim(), negeri: a.negeri }
}
export function semakAlamat(a) {
  const x = bersihAlamat(a)
  if (x.nama.length < 2) return 'Isi nama penuh.'
  if (!/^[0-9+]{9,15}$/.test(x.telefon)) return 'Nombor telefon tidak sah.'
  if (x.alamat1.length < 3) return 'Isi alamat.'
  if (!/^[0-9]{5}$/.test(x.poskod)) return 'Poskod mesti 5 digit.'
  if (x.bandar.length < 2) return 'Isi bandar.'
  if (!x.negeri) return 'Pilih negeri.'
  return null
}
export const alamatSebaris = (a) => a ? [a.alamat1, a.alamat2, `${a.poskod} ${a.bandar}`, namaNegeri(a.negeri)].filter(Boolean).join(', ') : ''

export const STATUS_HANTAR = {
  menunggu_tempah: ['Sedang disediakan', 'kuning'],
  ditempah: ['Menunggu pickup kurier', 'kuning'],
  gagal_tempah: ['Penghantaran sedang diuruskan', 'kuning'],
  dalam_hantaran: ['Dalam penghantaran', 'biru'],
  sampai: ['Telah sampai', 'hijau'],
  dibatal: ['Dibatalkan', 'merah'],
}
