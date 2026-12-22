import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { gambarHalaman } from '../lib/ebook'
import Icon from '../components/Icon'
import { Memuat, Kosong } from '../components/ui'

const TEMA = { terang: ['#FFFFFF', '#1F1A14'], sepia: ['#F6EEDC', '#3B2F1E'], gelap: ['#1B1C1A', '#D9D6CE'] }
const simpanTetapan = (k, v) => { try { localStorage.setItem('ebook-' + k, JSON.stringify(v)) } catch { /* abaikan */ } }
const bacaTetapan = (k, d) => { try { const v = localStorage.getItem('ebook-' + k); return v ? JSON.parse(v) : d } catch { return d } }

export default function BacaEbook() {
  const { id } = useParams()
  const { user, profil, memuat } = useAuth()
  const [b, setB] = useState(undefined)
  const [jumlah, setJumlah] = useState(0)
  const [hal, setHal] = useState(1)
  const [mod, setMod] = useState(() => bacaTetapan('mod', 'halaman'))
  const [saiz, setSaiz] = useState(() => bacaTetapan('saiz', 19))
  const [jarak, setJarak] = useState(() => bacaTetapan('jarak', 1.75))
  const [tema, setTema] = useState(() => bacaTetapan('tema', 'sepia'))
  const [zoom, setZoom] = useState(1)
  const [teks, setTeks] = useState('')
  const [panel, setPanel] = useState(false)
  const [ralat, setRalat] = useState('')
  const [sorok, setSorok] = useState(false)
  const kanvas = useRef()
  const cache = useRef(new Map())

  // akses: RLS hanya membenarkan halaman dibaca oleh pembeli, penjual atau admin
  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: l } = await supabase.from('listings').select('id, tajuk, penulis, jenis, ebook_status, ebook_halaman, seller_id').eq('id', id).maybeSingle()
      // RLS: halaman hanya kelihatan kepada pembeli, penjual atau admin
      const { data: pg } = await supabase.from('ebook_pages').select('no').eq('listing_id', id).order('no', { ascending: false }).limit(1)
      const n = pg?.[0]?.no ?? 0
      const { data: p } = n ? await supabase.from('ebook_progress').select('halaman').eq('user_id', user.id).eq('listing_id', id).maybeSingle() : { data: null }
      if (p?.halaman) setHal(Math.min(p.halaman, n))
      setB(l && l.jenis === 'ebook' ? { ...l, akses: n > 0 } : null)
      setJumlah(n)
    })()
  }, [id, user?.id])

  const muatHalaman = useCallback(async (no) => {
    if (cache.current.has(no)) return cache.current.get(no)
    const { data } = await supabase.from('ebook_pages').select('no, image_path, teks, lebar, tinggi').eq('listing_id', id).eq('no', no).maybeSingle()
    if (!data) throw new Error('Halaman tidak ditemui')
    const janji = gambarHalaman(data.image_path).then((bmp) => ({ ...data, bmp }))
    cache.current.set(no, janji)
    if (cache.current.size > 8) { const k = cache.current.keys().next().value; cache.current.delete(k) }
    return janji
  }, [id])

  // lukis halaman pada kanvas (bukan <img>, jadi tiada "Simpan gambar")
  useEffect(() => {
    if (!b?.akses || !jumlah) return
    let batal = false
    setRalat('')
    muatHalaman(hal).then((d) => {
      if (batal) return
      setTeks(d.teks)
      const c = kanvas.current
      if (c && d.bmp) {
        c.width = d.bmp.width; c.height = d.bmp.height
        c.getContext('2d').drawImage(d.bmp, 0, 0)
      }
      if (hal < jumlah) muatHalaman(hal + 1).catch(() => {})
    }).catch(() => !batal && setRalat('Halaman gagal dimuatkan. Semak sambungan internet.'))
    supabase.from('ebook_progress').upsert({ user_id: user.id, listing_id: id, halaman: hal, updated_at: new Date().toISOString() }).then(() => {})
    window.scrollTo(0, 0)
    return () => { batal = true }
  }, [hal, b?.akses, jumlah, mod]) // eslint-disable-line

  // sekatan: salin, klik kanan, cetak, simpan; kabur bila tab tidak aktif
  useEffect(() => {
    const halang = (e) => e.preventDefault()
    const kekunci = (e) => {
      const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'p', 's', 'a', 'u'].includes(k)) e.preventDefault()
      if (k === 'printscreen') { setSorok(true); setTimeout(() => setSorok(false), 1500) }
      if (k === 'arrowright') setHal((h) => Math.min(h + 1, jumlah || h))
      if (k === 'arrowleft') setHal((h) => Math.max(h - 1, 1))
    }
    const kabur = () => setSorok(document.hidden)
    document.addEventListener('copy', halang); document.addEventListener('cut', halang)
    document.addEventListener('contextmenu', halang); document.addEventListener('dragstart', halang)
    document.addEventListener('keydown', kekunci); document.addEventListener('visibilitychange', kabur)
    return () => {
      document.removeEventListener('copy', halang); document.removeEventListener('cut', halang)
      document.removeEventListener('contextmenu', halang); document.removeEventListener('dragstart', halang)
      document.removeEventListener('keydown', kekunci); document.removeEventListener('visibilitychange', kabur)
    }
  }, [jumlah])

  useEffect(() => { simpanTetapan('mod', mod) }, [mod])
  useEffect(() => { simpanTetapan('saiz', saiz) }, [saiz])
  useEffect(() => { simpanTetapan('jarak', jarak) }, [jarak])
  useEffect(() => { simpanTetapan('tema', tema) }, [tema])

  if (memuat) return <Memuat />
  if (!user) return <Navigate to="/log-masuk" replace />
  if (b === undefined) return <div className="ebook"><Memuat teks="Membuka ebook…" /></div>
  if (b === null) return <Kosong tajuk="Ebook tidak ditemui" />
  if (!b.akses) return (
    <Kosong ikon="shield" tajuk="Ebook ini belum ada dalam Rak anda" teks={b.ebook_status !== 'sedia' ? 'Ebook ini sedang disediakan oleh penjual.' : 'Beli ebook ini untuk membacanya di MyBookestra.'}>
      <Link to={`/kedai/buku/${id}`} className="btn btn-utama">Ke halaman ebook</Link>
    </Kosong>
  )

  // tera air peribadi: nama & emel pembeli, berulang dan samar
  const tanda = `${profil?.nama ?? ''} · ${user.email}`
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='340' height='200'><text x='10' y='120' transform='rotate(-24 170 100)' font-family='sans-serif' font-size='13' fill='rgba(120,120,120,0.16)'>${tanda.replace(/[<>&'"]/g, '')}</text></svg>`
  const teraAir = { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")` }
  const [bg, fg] = TEMA[tema]
  const perenggan = teks.split(/\n{2,}/).filter((p) => p.trim())

  return (
    <div className={'ebook' + (sorok ? ' ebook-sorok' : '')} style={{ background: mod === 'selesa' ? bg : '#E9E7E2' }}>
      <header className="ebook-atas" style={mod === 'selesa' ? { background: bg, color: fg, borderColor: tema === 'gelap' ? '#333' : '#E7E1D5' } : undefined}>
        <Link to="/karya?tab=rak" className="ikon-btn" aria-label="Tutup ebook" style={{ color: 'inherit' }}><Icon name="back" size={22} width={2.2} /></Link>
        <div className="flex1"><div className="baca-tajuk-cerita">{b.tajuk}</div><div className="kecil" style={{ opacity: 0.7 }}>Halaman {hal} / {jumlah}</div></div>
        <div className="suis-mod" role="radiogroup" aria-label="Mod bacaan">
          <button role="radio" aria-checked={mod === 'halaman'} className={mod === 'halaman' ? 'aktif' : ''} onClick={() => setMod('halaman')}>Halaman</button>
          <button role="radio" aria-checked={mod === 'selesa'} className={mod === 'selesa' ? 'aktif' : ''} onClick={() => setMod('selesa')}>Selesa</button>
        </div>
        <button className="ikon-btn aa" style={{ color: 'inherit' }} aria-label="Tetapan bacaan" aria-expanded={panel} onClick={() => setPanel((p) => !p)}>Aa</button>
      </header>

      {panel && (
        <div className="ebook-panel" role="dialog" aria-label="Tetapan bacaan">
          {mod === 'selesa' ? (
            <>
              <label>Saiz huruf <b>{saiz}px</b><input type="range" min="14" max="30" value={saiz} onChange={(e) => setSaiz(Number(e.target.value))} /></label>
              <label>Jarak baris <b>{jarak.toFixed(2)}</b><input type="range" min="1.4" max="2.2" step="0.05" value={jarak} onChange={(e) => setJarak(Number(e.target.value))} /></label>
              <div className="baris">{Object.entries({ terang: 'Terang', sepia: 'Sepia', gelap: 'Gelap' }).map(([k, t]) => (
                <button key={k} className={'tema-btn' + (tema === k ? ' aktif' : '')} style={{ background: TEMA[k][0], color: TEMA[k][1] }} aria-pressed={tema === k} onClick={() => setTema(k)}>{t}</button>
              ))}</div>
            </>
          ) : (
            <label>Zum <b>{Math.round(zoom * 100)}%</b><input type="range" min="1" max="2.5" step="0.1" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
          )}
          <p className="kecil kelabu">{mod === 'halaman' ? 'Mod Halaman memaparkan rupa asal PDF.' : 'Mod Selesa memaparkan teks sahaja. Gambar dan susun atur hanya dalam Mod Halaman.'}</p>
        </div>
      )}

      <main className="ebook-isi" onClick={() => panel && setPanel(false)}>
        {ralat && <p className="ralat tengah">{ralat}</p>}
        {mod === 'halaman' ? (
          <div className="ebook-halaman" style={{ width: `${zoom * 100}%` }}>
            <canvas ref={kanvas} className="ebook-kanvas" aria-label={`Halaman ${hal}`} />
            <div className="tera-air" style={teraAir} aria-hidden="true" />
          </div>
        ) : (
          <article className="ebook-teks" style={{ fontSize: saiz, lineHeight: jarak, color: fg }}>
            <canvas ref={kanvas} hidden />
            {perenggan.length ? perenggan.map((p, i) => <p key={i}>{p}</p>) : <p style={{ opacity: 0.6 }}>Halaman ini tiada teks (mungkin gambar). Tukar ke Mod Halaman untuk melihatnya.</p>}
            <div className="tera-air" style={teraAir} aria-hidden="true" />
          </article>
        )}
      </main>

      <nav className="ebook-bawah" aria-label="Navigasi halaman" style={mod === 'selesa' ? { background: bg, color: fg } : undefined}>
        <button className="btn btn-garis" onClick={() => setHal((h) => Math.max(1, h - 1))} disabled={hal <= 1} aria-label="Halaman sebelum"><Icon name="back" size={18} /></button>
        <input type="range" min="1" max={jumlah} value={hal} onChange={(e) => setHal(Number(e.target.value))} aria-label="Lompat ke halaman" className="flex1" />
        <button className="btn btn-utama" onClick={() => setHal((h) => Math.min(jumlah, h + 1))} disabled={hal >= jumlah} aria-label="Halaman seterusnya"><Icon name="chev" size={18} stroke="#fff" /></button>
      </nav>
    </div>
  )
}
