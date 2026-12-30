import { supabase, AUTHOR_FIELDS } from './supabase'

export const KATEGORI = ['Novel', 'Puisi', 'Bukan fiksyen', 'Kanak-kanak', 'Antologi', 'Lain-lain']
export const FORMAT = ['Kulit lembut', 'Kulit keras']

export const LISTING_SELECT = `*, kedai:sellers!listings_seller_id_fkey(user_id, nama_kedai, aktif, affiliate_aktif, boleh_hantar,
  profil:profiles!sellers_user_id_fkey(${AUTHOR_FIELDS}))`

export function rm(n) {
  return 'RM ' + Number(n ?? 0).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// 012-345 6789 -> 60123456789
export function nomborWa(tel) {
  if (!tel) return null
  let d = tel.replace(/\D/g, '')
  if (d.startsWith('0')) d = '6' + d
  if (!d.startsWith('60') && d.length <= 10) d = '60' + d
  return d.length >= 10 ? d : null
}

export function pautanWa(tel, buku) {
  const n = nomborWa(tel)
  if (!n) return null
  const teks = `Salam, saya berminat dengan buku "${buku.tajuk}" (${rm(buku.harga)}) yang dijual di MyBookestra: ${location.origin}/kedai/buku/${buku.id}`
  return `https://wa.me/${n}?text=${encodeURIComponent(teks)}`
}

export async function statusPenjual(userId) {
  if (!userId) return { penjual: null, permohonan: null }
  const [s, a] = await Promise.all([
    supabase.from('sellers').select('user_id, nama_kedai, penerangan, aktif, created_at, affiliate_aktif, boleh_hantar').eq('user_id', userId).maybeSingle(),
    supabase.from('seller_applications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  return { penjual: s.data, permohonan: a.data }
}
