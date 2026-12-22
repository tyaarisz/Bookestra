import { useEffect, useRef, useState } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { gambarHalaman } from '../lib/ebook'
import Icon from '../components/Icon'
import { Memuat, Kosong } from '../components/ui'

const TEMA = { terang: ['#FFFFFF', '#1F1A14'], sepia: ['#F6EEDC', '#3B2F1E'], gelap: ['#1B1C1A', '#D9D6CE'] }
const simpanTetapan = (k, v) => { try { localStorage.setItem('ebook-' + k, JSON.stringify(v)) } catch { /* abaikan */ } }
const bacaTetapan = (k, d) => { try { const v = localStorage.getItem('ebook-' + k); return v ? JSON.parse(v) : d } catch { return d } }

// Satu halaman dalam Mod Halaman: dimuat bila hampir kelihatan, dikosongkan bila jauh (jimat memori)
function HalamanKanvas({ h, teraAir }) {
  const kotak = useRef(); const kanvas = useRef()
  const [keadaan, setKeadaan] = useState('kosong')
  useEffect(() => {
    let dilukis = false, batal = false
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !dilukis) {
        dilukis = true; setKeadaan('memuat')
        gambarHalaman(h.image_path).then((bmp) => {
          if (batal || !kanvas.current) return
          kanvas.current.width = bmp.width; kanvas.current.height = bmp.height
          kanvas.current.getContext('2d').drawImage(bmp, 0, 0); bmp.close?.()
          setKeadaan('sedia')
        }).catch(() => { dilukis = false; if (!batal) setKeadaan('ralat') })
      } else if (!e.isIntersecting && dilukis && kanvas.current) {
        dilukis = false; kanvas.current.width = 1; kanvas.current.height = 1; setKeadaan('kosong')
      }
    }, { rootMargin: '1800px 0px' })
    ob.observe(kotak.current)
    return () => { batal = true; ob.disconnect() }
  }, [h.image_path])
  return (
    <div ref={kotak} className="ebook-halaman" data-no={h.no} style={{ aspectRatio: `${h.lebar || 1} / ${h.tinggi || 1.414}` }}>
      <canvas ref={kanvas} className="ebook-kanvas" aria-label={`Halaman ${h.no}`} />
      {keadaan !== 'sedia' && <span className="ebook-tunggu">{keadaan === 'ralat' ? 'Halaman gagal dimuatkan' : h.no}</span>}
      <div className="tera-air" style={teraAir} aria-hidden="true" />
    </div>
  )
}

export default function BacaEbook() {
  const { id } = useParams()
  const { user, profil, memuat } = useAuth()
  const [b, setB] = useState(undefined)
  const [halaman, setHalaman] = useState([])
  const [hal, setHal] = useState(1)
  const [mod, setMod] = useState(() => bacaTetapan('mod', 'halaman'))
  const [saiz, setSaiz] = useState(() => bacaTetapan('saiz', 19))
  const [jarak, setJarak] = useState(() => bacaTetapan('jarak', 1.75))
  const [tema, setTema] = useState(() => bacaTetapan('tema', 'sepia'))
  const [zoom, setZoom] = useState(1)
  const [panel, setPanel] = useState(false)
  const [sorok, setSorok] = useState(false)
  const mula = useRef(1)
  const sedia = useRef(false)
  const jumlah = halaman.length

  // akses: RLS hanya membenarkan halaman dibaca oleh pembeli, penjual atau admin
  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: l } = await supabase.from('listings').select('id, tajuk, penulis, jenis, ebook_status, ebook_halaman, seller_id').eq('id', id).maybeSingle()
      const semua = []
      for (let dari = 0; ; dari += 1000) {
        const { data } = await supabase.from('ebook_pages').select('no, image_path, teks, lebar, tinggi').eq('listing_id', id).order('no').range(dari, dari + 999)
        semua.push(...(data ?? []))
        if (!data || data.length < 1000) break
      }
      const { data: p } = semua.length ? await supabase.from('ebook_progress').select('halaman').eq('user_id', user.id).eq('listing_id', id).maybeSingle() : { data: null }
      mula.current = Math.min(p?.halaman || 1, semua.length || 1)
      setHal(mula.current)
      setHalaman(semua)
      setB(l && l.jenis === 'ebook' ? { ...l, akses: semua.length > 0 } : null)
    })()
  }, [id, user?.id])

  // lompat ke halaman terakhir dibaca / kekalkan kedudukan bila tukar mod
  useEffect(() => {
    if (!jumlah) return
    sedia.current = false
    const t = setTimeout(() => { lompat(mula.current, 'auto'); setTimeout(() => { sedia.current = true }, 300) }, 60)
    return () => clearTimeout(t)
  }, [jumlah, mod]) // eslint-disable-line

  // kesan halaman semasa ketika menatal
  useEffect(() => {
    if (!jumlah) return
    const kira = () => {
      if (!sedia.current) return
      const garis = window.innerHeight * 0.35
      let semasa = 1
      for (const el of document.querySelectorAll('[data-no]')) {
        if (el.getBoundingClientRect().top <= garis) semasa = Number(el.dataset.no); else break
      }
      setHal(semasa); mula.current = semasa
    }
    window.addEventListener('scroll', kira, { passive: true })
    return () => window.removeEventListener('scroll', kira)
  }, [jumlah, mod])

  // simpan kemajuan (dilambatkan)
  useEffect(() => {
    if (!jumlah || !user) return
    const t = setTimeout(() => supabase.from('ebook_progress').upsert({ user_id: user.id, listing_id: id, halaman: hal, updated_at: new Date().toISOString() }).then(() => {}), 1200)
    return () => clearTimeout(t)
  }, [hal, jumlah]) // eslint-disable-line

  function lompat(no, behavior = 'smooth') {
    const el = document.querySelector(`[data-no="${no}"]`)
    if (!el) return
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior })
    setHal(no); mula.current = no
  }

  // sekatan: salin, klik kanan, cetak, simpan; kabur bila tab tidak aktif
  useEffect(() => {
    const halang = (e) => e.preventDefault()
    const kekunci = (e) => {
      const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'p', 's', 'a', 'u'].includes(k)) e.preventDefault()
      if (k === 'printscreen') { setSorok(true); setTimeout(() => setSorok(false), 1500) }
    }
    const kabur = () => setSorok(document.hidden)
    const ev = [['copy', halang], ['cut', halang], ['contextmenu', halang], ['dragstart', halang], ['keydown', kekunci], ['visibilitychange', kabur]]
    ev.forEach(([n, f]) => document.addEventListener(n, f))
    return () => ev.forEach(([n, f]) => document.removeEventListener(n, f))
  }, [])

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
  const tanda = `${profil?.nama ?? ''} · ${user.email}`.replace(/[<>&'"]/g, '')
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='220'><text x='0' y='130' transform='rotate(-24 150 110)' font-family='sans-serif' font-size='13' fill='rgba(120,120,120,0.17)'>${tanda}</text></svg>`
  const teraAir = { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")` }
  const [bg, fg] = TEMA[tema]
  const selesa = mod === 'selesa'
  const warnaBar = selesa ? { background: bg, color: fg, borderColor: tema === 'gelap' ? '#333' : '#E7E1D5' } : undefined

  return (
    <div className={'ebook' + (sorok ? ' ebook-sorok' : '')} style={{ background: selesa ? bg : '#E9E7E2' }}>
      <header className="ebook-atas" style={warnaBar}>
        <Link to="/karya?tab=rak" className="ikon-btn" aria-label="Tutup ebook" style={{ color: 'inherit' }}><Icon name="back" size={22} width={2.2} /></Link>
        <div className="flex1"><div className="baca-tajuk-cerita">{b.tajuk}</div><div className="kecil" style={{ opacity: 0.7 }}>Halaman {hal} / {jumlah}</div></div>
        <div className="suis-mod" role="radiogroup" aria-label="Mod bacaan">
          <button role="radio" aria-checked={!selesa} className={!selesa ? 'aktif' : ''} onClick={() => setMod('halaman')}>Halaman</button>
          <button role="radio" aria-checked={selesa} className={selesa ? 'aktif' : ''} onClick={() => setMod('selesa')}>Selesa</button>
        </div>
        <button className="ikon-btn aa" style={{ color: 'inherit' }} aria-label="Tetapan bacaan" aria-expanded={panel} onClick={() => setPanel((p) => !p)}>Aa</button>
      </header>

      {panel && (
        <div className="ebook-panel" role="dialog" aria-label="Tetapan bacaan">
          {selesa ? (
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
          <p className="kecil kelabu">{selesa ? 'Mod Selesa memaparkan teks sahaja. Gambar dan susun atur hanya dalam Mod Halaman.' : 'Mod Halaman memaparkan rupa asal PDF.'}</p>
        </div>
      )}

      <main className="ebook-isi" onClick={() => panel && setPanel(false)}>
        {selesa ? (
          <article className="ebook-teks" style={{ fontSize: saiz, lineHeight: jarak, color: fg }}>
            {halaman.map((h) => {
              const per = (h.teks ?? '').split(/\n{2,}/).filter((p) => p.trim())
              return (
                <section key={h.no} data-no={h.no} className="ebook-bahagian">
                  {per.length ? per.map((p, i) => <p key={i}>{p}</p>) : <p className="ebook-tiada-teks">Halaman {h.no} tiada teks (mungkin gambar). Lihat dalam Mod Halaman.</p>}
                  <div className="ebook-pemisah" aria-hidden="true"><span>{h.no}</span></div>
                </section>
              )
            })}
            <div className="tera-air" style={teraAir} aria-hidden="true" />
          </article>
        ) : (
          <div className="ebook-tindan" style={{ width: `${zoom * 100}%` }}>
            {halaman.map((h) => <HalamanKanvas key={h.no} h={h} teraAir={teraAir} />)}
          </div>
        )}
        <p className="ebook-tamat kecil">— Tamat · {b.tajuk} —</p>
      </main>

      <nav className="ebook-bawah" aria-label="Lompat ke halaman" style={warnaBar}>
        <span className="kecil tebal">{hal}</span>
        <input type="range" min="1" max={jumlah} value={hal} onChange={(e) => lompat(Number(e.target.value), 'auto')} aria-label="Lompat ke halaman" className="flex1" />
        <span className="kecil" style={{ opacity: 0.7 }}>{jumlah}</span>
      </nav>
    </div>
  )
}
