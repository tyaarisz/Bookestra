import { useEffect, useRef, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase, AUTHOR_FIELDS } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { bersihkan, labelBab } from '../lib/karya'
import { masaLalu } from '../lib/utils'
import Icon from '../components/Icon'
import { Avatar, Memuat, Kosong } from '../components/ui'

const SAIZ = [16, 18, 20, 22]
function bacaSaiz() { try { return Number(localStorage.getItem('saiz-baca')) || 18 } catch { return 18 } }

export default function Baca() {
  const { id, no } = useParams()
  const { user, profil } = useAuth()
  const nav = useNavigate()
  const [s, setS] = useState(undefined)
  const [c, setC] = useState(undefined)
  const [jumlah, setJumlah] = useState(0)
  const [undi, setUndi] = useState(false)
  const [kiraUndi, setKiraUndi] = useState(0)
  const [komen, setKomen] = useState([])
  const [teks, setTeks] = useState('')
  const [saiz, setSaiz] = useState(bacaSaiz)
  const [maju, setMaju] = useState(0)
  const [senarai, setSenarai] = useState([])
  const artikel = useRef()

  useEffect(() => {
    window.scrollTo(0, 0)
    ;(async () => {
      const { data: st } = await supabase.from('stories').select(`id, tajuk, status, author_id, bil_bab, author:profiles!stories_author_id_fkey(${AUTHOR_FIELDS})`).eq('id', id).maybeSingle()
      setS(st ?? null)
      if (!st) return
      const { data: ch } = await supabase.from('chapters').select('*').eq('story_id', id).eq('no', Number(no)).maybeSingle()
      setC(ch ?? null)
      const { data: senarai } = await supabase.from('chapters').select('no, label').eq('story_id', id).eq('status', 'terbit').order('no')
      const count = senarai?.length ?? 0
      setJumlah(count); setSenarai(senarai ?? [])
      if (!ch) return
      setKiraUndi(ch.bil_undi)
      muatKomen(ch.id)
      if (user && ch.status === 'terbit') {
        const [{ data: v }] = await Promise.all([
          supabase.from('chapter_votes').select('chapter_id').eq('user_id', user.id).eq('chapter_id', ch.id).maybeSingle(),
          supabase.from('chapter_reads').upsert({ user_id: user.id, chapter_id: ch.id }, { onConflict: 'user_id,chapter_id', ignoreDuplicates: true }),
        ])
        setUndi(!!v)
        if (user.id !== st.author_id) {
          const { data: l } = await supabase.from('library').select('bab_terakhir').eq('user_id', user.id).eq('story_id', id).maybeSingle()
          const baru = Math.max(l?.bab_terakhir ?? 0, ch.no)
          await supabase.from('library').upsert({ user_id: user.id, story_id: id, bab_terakhir: baru, selesai: st.status === 'tamat' && baru >= (count ?? 0), updated_at: new Date().toISOString() })
        }
      }
    })()
  }, [id, no, user?.id]) // eslint-disable-line

  useEffect(() => {
    const f = () => {
      const el = artikel.current
      if (!el) return
      const r = el.getBoundingClientRect()
      setMaju(Math.max(0, Math.min(100, ((window.innerHeight - r.top) / r.height) * 100)))
    }
    window.addEventListener('scroll', f, { passive: true }); f()
    return () => window.removeEventListener('scroll', f)
  }, [c])

  async function muatKomen(cid) {
    const { data } = await supabase.from('chapter_comments').select(`*, author:profiles!chapter_comments_author_id_fkey(${AUTHOR_FIELDS})`).eq('chapter_id', cid).order('created_at')
    setKomen(data ?? [])
  }

  function tukarSaiz() {
    const n = SAIZ[(SAIZ.indexOf(saiz) + 1) % SAIZ.length]
    setSaiz(n)
    try { localStorage.setItem('saiz-baca', String(n)) } catch { /* abaikan */ }
  }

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
    setTeks(''); muatKomen(c.id)
  }
  async function padamKomen(k) {
    if (!confirm('Padam komen ini?')) return
    await supabase.from('chapter_comments').delete().eq('id', k.id)
    muatKomen(c.id)
  }

  if (s === undefined || (s && c === undefined)) return <div className="baca"><Memuat /></div>
  if (!s || !c) return <div className="baca"><Kosong tajuk="Bab tidak ditemui" teks="Bab ini belum diterbitkan atau telah dipadam."><Link to={`/cerita/${id}`} className="btn btn-utama">Ke halaman cerita</Link></Kosong></div>

  const n = Number(no)
  const milik = user?.id === s.author_id
  // bab sebelum/seterusnya ikut susunan bab yang diterbitkan (melangkau draf)
  const kedudukan = senarai.findIndex((x) => x.no === n)
  const sebelum = kedudukan > 0 ? senarai[kedudukan - 1] : null
  const seterusnya = kedudukan >= 0 && kedudukan < senarai.length - 1 ? senarai[kedudukan + 1] : null
  const label = labelBab(c)
  return (
    <div className="baca">
      <header className="baca-atas">
        <Link to={`/cerita/${id}`} className="ikon-btn" aria-label="Kembali ke cerita"><Icon name="back" size={22} width={2.2} /></Link>
        <div className="flex1"><div className="baca-tajuk-cerita">{s.tajuk}</div><div className="kecil kelabu">{label}{kedudukan >= 0 ? ` · ${kedudukan + 1}/${jumlah}` : ''}{c.status === 'draf' && ' · DRAF'}</div></div>
        {milik && <Link to={`/tulis/cerita/${id}/bab/${c.id}`} className="btn btn-garis btn-kecil">Sunting</Link>}
        <Link to={`/cerita/${id}`} className="ikon-btn" aria-label="Senarai bab"><Icon name="list" size={20} /></Link>
        <button className="ikon-btn aa" aria-label={`Saiz tulisan ${saiz}`} onClick={tukarSaiz}>Aa</button>
      </header>
      <div className="baca-kemajuan" aria-hidden="true"><span style={{ width: `${maju}%` }} /></div>
      <article ref={artikel} className="baca-artikel" style={{ fontSize: saiz }}>
        {c.tajuk && c.tajuk.trim().toLowerCase() !== label.toLowerCase() && <div className="baca-label">{label.toUpperCase()}</div>}
        <h1>{c.tajuk || label}</h1>
        <div className="baca-isi" dangerouslySetInnerHTML={{ __html: bersihkan(c.isi) }} />
        <div className="baca-tamat" aria-hidden="true">• • •</div>
      </article>

      {c.status === 'terbit' && (
        <div className="baca-kotak">
          <b>Suka bab ini?</b>
          <div className="baris lebar-penuh">
            <button className={'btn flex1 btn-undi' + (undi ? ' diundi' : '')} aria-pressed={undi} onClick={togolUndi}>
              <Icon name="star" size={18} stroke="#B45309" fill={undi ? '#F59E0B' : 'none'} width={1.6} />{undi ? 'Diundi' : 'Undi'} · {kiraUndi}
            </button>
            <a href="#komen-bab" className="btn btn-garis flex1"><Icon name="comment" size={18} />Komen · {komen.length}</a>
          </div>
        </div>
      )}

      <div className="baris baca-nav">
        {sebelum ? <Link to={`/cerita/${id}/bab/${sebelum.no}`} className="btn btn-garis flex1"><Icon name="back" size={18} />{labelBab(sebelum)}</Link> : <span className="flex1" />}
        {seterusnya
          ? <Link to={`/cerita/${id}/bab/${seterusnya.no}`} className="btn btn-utama flex1">{labelBab(seterusnya)}<Icon name="chev" size={18} stroke="#fff" /></Link>
          : <Link to={`/u/${s.author?.username}`} className="btn btn-utama flex1">{s.status === 'tamat' ? 'Tamat · Lihat penulis' : 'Ikuti penulis'}</Link>}
      </div>

      {c.status === 'terbit' && (
        <section className="baca-komen" id="komen-bab" aria-label="Komen bab">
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
            <label className="sr" htmlFor="komen-baru">Tulis komen</label>
            <input id="komen-baru" className="input-komen" value={teks} maxLength={2000} onChange={(e) => setTeks(e.target.value)} placeholder={user ? 'Apa pendapat anda tentang bab ini?' : 'Log masuk untuk berkomen'} onFocus={() => !user && nav('/log-masuk')} />
            <button className="btn-bulat" aria-label="Hantar komen" disabled={!teks.trim()}><Icon name="send" size={18} stroke="#fff" width={2} /></button>
          </form>
        </section>
      )}
    </div>
  )
}
