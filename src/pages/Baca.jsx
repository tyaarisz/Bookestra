import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase, AUTHOR_FIELDS } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { bersihkan, labelBab } from '../lib/karya'
import { masaLalu } from '../lib/utils'
import Icon from '../components/Icon'
import { Avatar, Memuat, Kosong } from '../components/ui'

// Tetapan bacaan (sama seperti Mod Selesa ebook), disimpan dalam pelayar
const TEMA = { terang: 'Terang', sepia: 'Sepia', gelap: 'Gelap' }
const ASAL = { saiz: 19, jarak: 1.75, tema: 'sepia', huruf: 'serif' }
function bacaTetapan() {
  try { return { ...ASAL, ...JSON.parse(localStorage.getItem('baca-tetapan') || '{}') } } catch { return ASAL }
}

// Satu bab: isi, undi dan komen. Bab seterusnya disambung di bawah komen.
function BabBlok({ c, s, user, profil, nav, kedudukan, jumlah, gaya, onNampak }) {
  const [undi, setUndi] = useState(false)
  const [kiraUndi, setKiraUndi] = useState(c.bil_undi)
  const [komen, setKomen] = useState([])
  const [teks, setTeks] = useState('')
  const blok = useRef()
  const direkod = useRef(false)
  const milik = user?.id === s.author_id
  const label = labelBab(c)

  const muatKomen = useCallback(async () => {
    const { data } = await supabase.from('chapter_comments').select(`*, author:profiles!chapter_comments_author_id_fkey(${AUTHOR_FIELDS})`).eq('chapter_id', c.id).order('created_at')
    setKomen(data ?? [])
  }, [c.id])

  useEffect(() => {
    muatKomen()
    if (user && c.status === 'terbit') supabase.from('chapter_votes').select('chapter_id').eq('user_id', user.id).eq('chapter_id', c.id).maybeSingle().then(({ data }) => setUndi(!!data))
  }, [c.id, user?.id]) // eslint-disable-line

  // rekod bacaan bila bab mula dibaca (bukan sekadar dimuatkan di bawah)
  useEffect(() => {
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !direkod.current) { direkod.current = true; onNampak(c) }
    }, { rootMargin: '0px 0px -60% 0px' })
    ob.observe(blok.current)
    return () => ob.disconnect()
  }, [c.id]) // eslint-disable-line

  async function togolUndi() {
    if (!user) return nav('/log-masuk')
    const sedang = undi
    setUndi(!sedang); setKiraUndi((k) => k + (sedang ? -1 : 1))
    const { error } = sedang
      ? await supabase.from('chapter_votes').delete().eq('user_id', user.id).eq('chapter_id', c.id)
      : await supabase.from('chapter_votes').insert({ user_id: user.id, chapter_id: c.id })
    if (error) { setUndi(sedang); setKiraUndi((k) => k + (sedang ? 1 : -1)) }
  }
  async function hantarKomen(e) {
    e.preventDefault()
    if (!user) return nav('/log-masuk')
    if (!teks.trim()) return
    const { error } = await supabase.from('chapter_comments').insert({ chapter_id: c.id, author_id: user.id, isi: teks.trim() })
    if (error) return alert('Komen tidak berjaya dihantar.')
    setTeks(''); muatKomen()
  }
  async function padamKomen(k) {
    if (!confirm('Padam komen ini?')) return
    await supabase.from('chapter_comments').delete().eq('id', k.id)
    muatKomen()
  }

  return (
    <section ref={blok} className="bab-blok" data-no={c.no} data-kedudukan={kedudukan} aria-label={label}>
      <article className="baca-artikel" style={gaya}>
        {c.tajuk && c.tajuk.trim().toLowerCase() !== label.toLowerCase() && <div className="baca-label">{label.toUpperCase()}</div>}
        <h1>{c.tajuk || label}</h1>
        <div className="baca-isi" dangerouslySetInnerHTML={{ __html: bersihkan(c.isi) }} />
        <div className="baca-tamat" aria-hidden="true">• • •</div>
      </article>

      {c.status === 'terbit' && (
        <>
          <div className="baca-kotak">
            <b>Suka {label.toLowerCase().startsWith('bab') ? 'bab ini' : label}?</b>
            <div className="baris lebar-penuh">
              <button className={'btn flex1 btn-undi' + (undi ? ' diundi' : '')} aria-pressed={undi} onClick={togolUndi}>
                <Icon name="star" size={18} stroke="#B45309" fill={undi ? '#F59E0B' : 'none'} width={1.6} />{undi ? 'Diundi' : 'Undi'} · {kiraUndi}
              </button>
              <a href={`#komen-${c.id}`} className="btn btn-garis flex1"><Icon name="comment" size={18} />Komen · {komen.length}</a>
            </div>
          </div>
          <section className="baca-komen" id={`komen-${c.id}`} aria-label={`Komen ${label}`}>
            <h2 className="seksyen-tajuk">Komen ({komen.length})</h2>
            {komen.map((k) => (
              <div key={k.id} className="komen">
                <Avatar profil={k.author} size={34} />
                <div className="komen-badan">
                  <div className="komen-gelembung"><Link to={`/u/${k.author.username}`} className="nama kecil-nama">{k.author.nama}</Link>{k.author_id === s.author_id && <span className="tag-penulis" style={{ marginLeft: 6 }}>Penulis</span>}<p>{k.isi}</p></div>
                  <div className="komen-meta"><span>{masaLalu(k.created_at)}</span>{user && (user.id === k.author_id || milik) && <button onClick={() => padamKomen(k)}>Padam</button>}</div>
                </div>
              </div>
            ))}
            <form className="baris" onSubmit={hantarKomen}>
              {user && <Avatar profil={profil} size={34} link={false} />}
              <label className="sr" htmlFor={`komen-baru-${c.id}`}>Tulis komen</label>
              <input id={`komen-baru-${c.id}`} className="input-komen" value={teks} maxLength={2000} onChange={(e) => setTeks(e.target.value)} placeholder={user ? `Apa pendapat anda tentang ${label}?` : 'Log masuk untuk berkomen'} onFocus={() => !user && nav('/log-masuk')} />
              <button className="btn-bulat" aria-label="Hantar komen" disabled={!teks.trim()}><Icon name="send" size={18} stroke="#fff" width={2} /></button>
            </form>
          </section>
        </>
      )}
      {kedudukan >= 0 && kedudukan < jumlah - 1 && <div className="bab-pemisah" aria-hidden="true"><span>Seterusnya</span></div>}
    </section>
  )
}

export default function Baca() {
  const { id, no } = useParams()
  const { user, profil } = useAuth()
  const nav = useNavigate()
  const [s, setS] = useState(undefined)
  const [senarai, setSenarai] = useState([]) // bab diterbitkan: no, label
  const [dimuat, setDimuat] = useState(undefined) // bab penuh yang dipaparkan, bersambung
  const [semasa, setSemasa] = useState(null)
  const [maju, setMaju] = useState(0)
  const [tetapan, setTetapan] = useState(bacaTetapan)
  const [panel, setPanel] = useState(false)
  const [sedangMuat, setSedangMuat] = useState(false)
  const penanda = useRef()
  const ceritaRef = useRef(null)

  useEffect(() => { try { localStorage.setItem('baca-tetapan', JSON.stringify(tetapan)) } catch { /* abaikan */ } }, [tetapan])

  useEffect(() => {
    window.scrollTo(0, 0)
    setDimuat(undefined)
    ;(async () => {
      const { data: st } = await supabase.from('stories').select(`id, tajuk, status, author_id, bil_bab, author:profiles!stories_author_id_fkey(${AUTHOR_FIELDS})`).eq('id', id).maybeSingle()
      setS(st ?? null); ceritaRef.current = st
      if (!st) return
      const [{ data: ch }, { data: sen }] = await Promise.all([
        supabase.from('chapters').select('*').eq('story_id', id).eq('no', Number(no)).maybeSingle(),
        supabase.from('chapters').select('no, label').eq('story_id', id).eq('status', 'terbit').order('no'),
      ])
      setSenarai(sen ?? [])
      setDimuat(ch ? [ch] : null)
      setSemasa(ch ?? null)
    })()
  }, [id, no]) // eslint-disable-line

  // rekod bacaan & kemajuan Rak bila sesuatu bab mula dibaca
  const rekodBaca = useCallback(async (ch) => {
    const st = ceritaRef.current
    if (!user || !st || ch.status !== 'terbit') return
    await supabase.from('chapter_reads').upsert({ user_id: user.id, chapter_id: ch.id }, { onConflict: 'user_id,chapter_id', ignoreDuplicates: true })
    if (user.id === st.author_id) return
    const { data: l } = await supabase.from('library').select('bab_terakhir').eq('user_id', user.id).eq('story_id', id).maybeSingle()
    const baru = Math.max(l?.bab_terakhir ?? 0, ch.no)
    const jumlahTerbit = senarai.length
    await supabase.from('library').upsert({ user_id: user.id, story_id: id, bab_terakhir: baru, selesai: st.status === 'tamat' && senarai.findIndex((x) => x.no === baru) >= jumlahTerbit - 1, updated_at: new Date().toISOString() })
  }, [user?.id, id, senarai]) // eslint-disable-line

  // muatkan bab seterusnya bila hampir sampai ke hujung (selepas komen bab semasa)
  const akhir = dimuat?.[dimuat.length - 1]
  const kedudukanAkhir = akhir ? senarai.findIndex((x) => x.no === akhir.no) : -1
  const adaLagi = akhir?.status === 'terbit' && kedudukanAkhir >= 0 && kedudukanAkhir < senarai.length - 1
  useEffect(() => {
    if (!adaLagi || !penanda.current) return
    const ob = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || sedangMuat) return
      setSedangMuat(true)
      const seterusnya = senarai[kedudukanAkhir + 1]
      const { data } = await supabase.from('chapters').select('*').eq('story_id', id).eq('no', seterusnya.no).maybeSingle()
      if (data) setDimuat((d) => (d.some((x) => x.id === data.id) ? d : [...d, data]))
      setSedangMuat(false)
    }, { rootMargin: '900px 0px' })
    ob.observe(penanda.current)
    return () => ob.disconnect()
  }, [adaLagi, kedudukanAkhir, sedangMuat]) // eslint-disable-line

  // bab semasa (untuk tajuk atas, kemajuan dan alamat pautan) ikut kedudukan tatal
  useEffect(() => {
    if (!dimuat?.length) return
    const f = () => {
      const bloks = [...document.querySelectorAll('.bab-blok')]
      let el = bloks[0]
      for (const b of bloks) if (b.getBoundingClientRect().top <= window.innerHeight * 0.35) el = b
      if (!el) return
      const ch = dimuat.find((x) => String(x.no) === el.dataset.no)
      if (ch && ch.id !== semasa?.id) {
        setSemasa(ch)
        window.history.replaceState(window.history.state, '', `/cerita/${id}/bab/${ch.no}`)
      }
      const art = el.querySelector('.baca-artikel')
      const r = art.getBoundingClientRect()
      setMaju(Math.max(0, Math.min(100, ((window.innerHeight - r.top) / r.height) * 100)))
    }
    window.addEventListener('scroll', f, { passive: true }); f()
    return () => window.removeEventListener('scroll', f)
  }, [dimuat, semasa?.id, id])

  if (s === undefined || (s && dimuat === undefined)) return <div className="baca"><Memuat /></div>
  if (!s || !dimuat) return <div className="baca"><Kosong tajuk="Bab tidak ditemui" teks="Bab ini belum diterbitkan atau telah dipadam."><Link to={`/cerita/${id}`} className="btn btn-utama">Ke halaman cerita</Link></Kosong></div>

  const milik = user?.id === s.author_id
  const c = semasa ?? dimuat[0]
  const kedudukan = senarai.findIndex((x) => x.no === c.no)
  const mula = senarai.findIndex((x) => x.no === dimuat[0].no)
  const sebelumMula = mula > 0 ? senarai[mula - 1] : null
  const gaya = { fontSize: tetapan.saiz, lineHeight: tetapan.jarak, fontFamily: tetapan.huruf === 'sans' ? "'Plus Jakarta Sans', system-ui, sans-serif" : undefined }
  const ubah = (k, v) => setTetapan((t) => ({ ...t, [k]: v }))
  // Kembali ke halaman sebelum pembaca (elak gelung pembaca ⇄ halaman cerita).
  // Jika pembaca dibuka terus dari pautan luar, ganti dengan halaman cerita.
  function keluar() {
    if ((window.history.state?.idx ?? 0) > 0) nav(-1)
    else nav(`/cerita/${id}`, { replace: true })
  }

  return (
    <div className={`baca tema-${tetapan.tema}`}>
      <header className="baca-atas">
        <button type="button" className="ikon-btn" aria-label="Kembali" onClick={keluar}><Icon name="back" size={22} width={2.2} /></button>
        <div className="flex1"><div className="baca-tajuk-cerita">{s.tajuk}</div><div className="kecil kelabu">{labelBab(c)}{kedudukan >= 0 ? ` · ${kedudukan + 1}/${senarai.length}` : ''}{c.status === 'draf' && ' · DRAF'}</div></div>
        {milik && <Link to={`/tulis/cerita/${id}/bab/${c.id}`} className="btn btn-garis btn-kecil">Sunting</Link>}
        <button type="button" className="ikon-btn" aria-label="Senarai bab" onClick={keluar}><Icon name="list" size={20} /></button>
        <button className="ikon-btn aa" aria-label="Tetapan bacaan" aria-expanded={panel} onClick={() => setPanel((p) => !p)}>Aa</button>
      </header>
      <div className="baca-kemajuan" aria-hidden="true"><span style={{ width: `${maju}%` }} /></div>

      {panel && (
        <div className="ebook-panel baca-panel" role="dialog" aria-label="Tetapan bacaan">
          <label>Saiz huruf <b>{tetapan.saiz}px</b><input type="range" min="14" max="30" value={tetapan.saiz} onChange={(e) => ubah('saiz', Number(e.target.value))} /></label>
          <label>Jarak baris <b>{tetapan.jarak.toFixed(2)}</b><input type="range" min="1.4" max="2.2" step="0.05" value={tetapan.jarak} onChange={(e) => ubah('jarak', Number(e.target.value))} /></label>
          <div className="baris">{Object.entries(TEMA).map(([k, t]) => (
            <button key={k} type="button" className={`tema-btn tema-contoh-${k}` + (tetapan.tema === k ? ' aktif' : '')} aria-pressed={tetapan.tema === k} onClick={() => ubah('tema', k)}>{t}</button>
          ))}</div>
          <div className="baris">{[['serif', 'Serif'], ['sans', 'Sans']].map(([k, t]) => (
            <button key={k} type="button" className={'tema-btn' + (tetapan.huruf === k ? ' aktif' : '')} style={{ fontFamily: k === 'sans' ? "'Plus Jakarta Sans', sans-serif" : "'Literata', Georgia, serif" }} aria-pressed={tetapan.huruf === k} onClick={() => ubah('huruf', k)}>{t}</button>
          ))}</div>
          <button type="button" className="btn btn-garis btn-kecil" onClick={() => setPanel(false)}>Tutup</button>
        </div>
      )}

      <main onClick={() => panel && setPanel(false)}>
        {sebelumMula && <div className="baca-sebelum"><Link to={`/cerita/${id}/bab/${sebelumMula.no}`} className="btn btn-garis btn-kecil"><Icon name="back" size={16} />{labelBab(sebelumMula)}</Link></div>}
        {dimuat.map((b) => (
          <BabBlok key={b.id} c={b} s={s} user={user} profil={profil} nav={nav} gaya={gaya}
            kedudukan={senarai.findIndex((x) => x.no === b.no)} jumlah={senarai.length} onNampak={rekodBaca} />
        ))}
        {adaLagi
          ? <div ref={penanda} className="baca-memuat"><Memuat teks={`Memuatkan ${labelBab(senarai[kedudukanAkhir + 1])}…`} /></div>
          : (
            <div className="baca-hujung">
              <p className="kecil kelabu">{akhir?.status !== 'terbit' ? 'Pratonton draf' : s.status === 'tamat' ? 'Tamat. Terima kasih kerana membaca!' : 'Anda telah sampai ke bab terkini.'}</p>
              <Link to={`/u/${s.author?.username}`} className="btn btn-utama">{s.status === 'tamat' ? 'Lihat penulis' : 'Ikuti penulis untuk bab baharu'}</Link>
            </div>
          )}
      </main>
    </div>
  )
}
