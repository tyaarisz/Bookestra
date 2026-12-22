import { supabase } from './supabase'

export const MAKS_MB = 80
export const MAKS_HALAMAN = 1500

// Pecahkan PDF kepada gambar halaman (WebP) + teks, terus dalam pelayar penjual.
// Fail PDF asal TIDAK dimuat naik — hanya halaman yang diproses, dalam storan tertutup.
export async function prosesPdf(file, listingId, kemajuan = () => {}) {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) throw new Error('Hanya fail PDF dibenarkan.')
  if (file.size > MAKS_MB * 1024 * 1024) throw new Error(`Fail terlalu besar (maksimum ${MAKS_MB} MB).`)

  const pdfjs = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker

  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const n = pdf.numPages
  if (n > MAKS_HALAMAN) throw new Error(`PDF terlalu panjang (maksimum ${MAKS_HALAMAN} halaman).`)

  await supabase.from('listings').update({ ebook_status: 'memproses' }).eq('id', listingId)

  for (let i = 1; i <= n; i++) {
    const page = await pdf.getPage(i)
    const asal = page.getViewport({ scale: 1 })
    const skala = Math.min(2.5, 1100 / asal.width)
    const vp = page.getViewport({ scale: skala })
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport: vp }).promise
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.72))
    const path = `${listingId}/${i}.webp`
    const up = await supabase.storage.from('ebook-pages').upload(path, blob, { contentType: 'image/webp', upsert: true, cacheControl: '60' })
    if (up.error) throw new Error(`Halaman ${i} gagal dimuat naik: ${up.error.message}`)

    // teks untuk Mod Selesa: susun mengikut baris, pisah perenggan bila jarak besar
    const tc = await page.getTextContent()
    let teks = '', yAkhir = null, tinggiBaris = 0
    for (const it of tc.items) {
      if (!('str' in it)) continue
      const y = it.transform[5], h = Math.abs(it.transform[3]) || 10
      if (yAkhir !== null) {
        const beza = Math.abs(yAkhir - y)
        if (beza > h * 1.8) teks += '\n\n'
        else if (beza > h * 0.5) teks += teks.endsWith('-') ? '' : ' '
      }
      teks += it.str
      if (it.hasEOL) teks += ' '
      yAkhir = y; tinggiBaris = h
    }
    void tinggiBaris
    const { error } = await supabase.from('ebook_pages').upsert({
      listing_id: listingId, no: i, image_path: path,
      teks: teks.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim(),
      lebar: canvas.width, tinggi: canvas.height,
    })
    if (error) throw new Error(`Teks halaman ${i} gagal disimpan: ${error.message}`)
    page.cleanup()
    kemajuan(i, n)
  }

  // buang halaman lebihan jika PDF baharu lebih pendek
  const { data: lama } = await supabase.from('ebook_pages').select('no, image_path').eq('listing_id', listingId).gt('no', n)
  if (lama?.length) {
    await supabase.storage.from('ebook-pages').remove(lama.map((x) => x.image_path))
    await supabase.from('ebook_pages').delete().eq('listing_id', listingId).gt('no', n)
  }
  await supabase.from('listings').update({ ebook_status: 'sedia', ebook_halaman: n }).eq('id', listingId)
  return n
}

// Pautan sementara (luput dalam 2 minit) untuk satu halaman — hanya berjaya jika pengguna ada akses
export async function gambarHalaman(path) {
  const { data, error } = await supabase.storage.from('ebook-pages').createSignedUrl(path, 120)
  if (error) throw error
  const res = await fetch(data.signedUrl, { cache: 'no-store' })
  if (!res.ok) throw new Error('Halaman tidak dapat dimuatkan')
  return createImageBitmap(await res.blob())
}
