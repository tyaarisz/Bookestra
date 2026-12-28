import { supabase } from './supabase'

export const TEMPOH_HARI = 30
export const KADAR_MIN = 5
export const KADAR_MAKS = 30
const KUNCI = 'mybookestra-ref'

// Pautan affiliate: /kedai/buku/<id>?ref=<username>
export function pautanAffiliate(listingId, username) {
  return `${location.origin}/kedai/buku/${listingId}?ref=${encodeURIComponent(username)}`
}

function bacaSemua() {
  try { return JSON.parse(localStorage.getItem(KUNCI) || '{}') } catch { return {} }
}

// Simpan rujukan affiliate untuk buku ini selama 30 hari (klik terbaru menang)
export function simpanRef(listingId, username) {
  try {
    const semua = bacaSemua()
    const had = Date.now() - TEMPOH_HARI * 864e5
    for (const k of Object.keys(semua)) if (!semua[k]?.t || semua[k].t < had) delete semua[k]
    semua[listingId] = { ref: username, t: Date.now() }
    localStorage.setItem(KUNCI, JSON.stringify(semua))
  } catch { /* storan tidak tersedia */ }
}

export function ambilRef(listingId) {
  const x = bacaSemua()[listingId]
  return x && x.t > Date.now() - TEMPOH_HARI * 864e5 ? x.ref : null
}

// Rekod klik di pelayan (pelayan menolak klik sendiri / penjual sendiri) dan simpan rujukan
export async function terimaRef(listingId, ref) {
  if (!ref || !/^[a-z0-9_]{3,30}$/i.test(ref)) return
  const { data } = await supabase.rpc('rekod_klik_affiliate', { p_listing: listingId, p_ref: ref })
  if (data) simpanRef(listingId, data)
}

export const senKeRm = (sen) => 'RM ' + (Number(sen || 0) / 100).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
