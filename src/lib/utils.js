import { supabase } from './supabase'

export function masaLalu(tarikh) {
  const s = Math.floor((Date.now() - new Date(tarikh).getTime()) / 1000)
  if (s < 60) return 'baru sahaja'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min`
  const j = Math.floor(m / 60)
  if (j < 24) return `${j} jam`
  const h = Math.floor(j / 24)
  if (h === 1) return 'Semalam'
  if (h < 7) return `${h} hari`
  return new Date(tarikh).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: h > 300 ? 'numeric' : undefined })
}

export function ringkasNombor(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'j'
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k'
  return String(n ?? 0)
}

export function inisial(nama = '') {
  const p = nama.trim().split(/\s+/)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?'
}

const WARNA = ['#0F766E', '#1D4ED8', '#A1490B', '#7C3AED', '#BE185D', '#4338CA', '#0E7490', '#9A3412']
export function warnaDari(id = '') {
  let h = 2166136261
  for (const c of id ?? '') { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return WARNA[h % WARNA.length]
}

// Kecilkan gambar dalam pelayar sebelum muat naik (jimat storan pelan percuma)
export async function kecilkanGambar(file, maks = 1600, kualiti = 0.82) {
  if (file.type === 'image/gif') return { blob: file, ext: 'gif' }
  const bmp = await createImageBitmap(file)
  const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * skala), h = Math.round(bmp.height * skala)
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', kualiti))
  return { blob, ext: 'webp', w, h }
}

export async function muatNaikGambar(bucket, userId, file, maks) {
  if (!file.type.startsWith('image/')) throw new Error('Hanya fail gambar dibenarkan.')
  const { blob, ext, w, h } = await kecilkanGambar(file, maks)
  const path = `${userId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return { url: data.publicUrl, w, h }
}

export function mesejRalat(err) {
  const m = err?.message ?? String(err)
  if (m.includes('Invalid login credentials')) return 'Emel atau kata laluan salah.'
  if (m.includes('Email not confirmed')) return 'Sila sahkan emel anda dahulu. Semak peti masuk (dan folder spam).'
  if (m.includes('User already registered')) return 'Emel ini sudah didaftarkan. Cuba log masuk.'
  if (m.includes('Password should be')) return 'Kata laluan mesti sekurang-kurangnya 6 aksara.'
  if (m.includes('profiles_username_key')) return 'Nama pengguna ini sudah diambil.'
  if (m.includes('username')) return 'Nama pengguna hanya boleh huruf kecil, nombor dan _ (3–30 aksara).'
  if (m.includes('rate limit')) return 'Terlalu banyak cubaan. Cuba lagi sebentar.'
  return m
}
