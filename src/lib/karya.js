import { AUTHOR_FIELDS } from './supabase'

export const GENRE = ['Fiksyen', 'Cinta', 'Kekeluargaan', 'Seram', 'Thriller', 'Fantasi', 'Sejarah', 'Puisi', 'Cerpen', 'Bukan fiksyen', 'Lain-lain']
export const STATUS = { draf: 'Draf', bersiri: 'Bersiri', tamat: 'Tamat' }
export const STORY_SELECT = `*, author:profiles!stories_author_id_fkey(${AUTHOR_FIELDS})`

// Hanya format ringkas dibenarkan dalam bab. Semua atribut dibuang (selamat daripada skrip).
const DIBENAR = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'BLOCKQUOTE', 'HR'])
const TUKAR = { DIV: 'P', H1: 'P', H2: 'P', H3: 'P', SPAN: null, FONT: null, A: null }

export function bersihkan(html) {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const keluar = document.createElement('div')
  const salin = (dari, ke) => {
    for (const n of [...dari.childNodes]) {
      if (n.nodeType === Node.TEXT_NODE) { ke.appendChild(document.createTextNode(n.textContent)); continue }
      if (n.nodeType !== Node.ELEMENT_NODE) continue
      let tag = n.tagName
      if (tag in TUKAR) tag = TUKAR[tag]
      if (tag && DIBENAR.has(tag)) {
        const el = document.createElement(tag)
        ke.appendChild(el)
        if (tag !== 'BR' && tag !== 'HR') salin(n, el)
      } else if (!['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'IMG', 'VIDEO', 'AUDIO', 'SVG'].includes(n.tagName)) {
        salin(n, ke) // buang tag, kekalkan teks
      }
    }
  }
  salin(doc.body.firstChild, keluar)
  return keluar.innerHTML
}

export function kiraPerkataan(html) {
  const t = (html || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').trim()
  return t ? t.split(/\s+/).length : 0
}

export function teksKeHtml(teks) {
  return teks.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`).join('')
}

// Label bab yang dipaparkan: label penulis (cth. "Prolog 1", "Epilog") atau "Bab N" secara automatik
export const JENIS_LABEL = ['Prolog', 'Bab', 'Interlud', 'Epilog']
export function labelBab(c) {
  return (c?.label && c.label.trim()) || `Bab ${c?.no ?? ''}`.trim()
}
// Cadangkan label seterusnya bagi sesuatu jenis, cth. ada "Bab 1","Bab 2" -> "Bab 3"; Epilog pertama -> "Epilog"
export function cadangLabel(semua, jenis, kecualiId = null) {
  const re = new RegExp(`^${jenis}(?:\\s+(\\d+))?$`, 'i')
  const nombor = semua.filter((b) => b.id !== kecualiId).map((b) => labelBab(b).match(re)).filter(Boolean).map((m) => Number(m[1] || 1))
  if (jenis === 'Epilog' && !nombor.length) return 'Epilog'
  return `${jenis} ${nombor.length ? Math.max(...nombor) + 1 : 1}`
}
// Label untuk bab baharu: teruskan corak label bab terakhir jika penulis guna label sendiri
export function labelBabBaru(semua) {
  if (!semua.some((b) => b.label)) return null
  const akhir = semua[semua.length - 1]
  const m = labelBab(akhir).match(/^(.*?)\s*(\d+)$/)
  if (m) return `${m[1] || 'Bab'} ${Number(m[2]) + 1}`.trim()
  return cadangLabel(semua, 'Bab')
}
