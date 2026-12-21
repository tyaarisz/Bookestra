import { useEffect, useState, useMemo, useRef } from 'react'
import { useParams, Link, useNavigate, Navigate } from 'react-router-dom'
import { supabase, AUTHOR_FIELDS } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { POST_SELECT, lengkapkanStatus } from '../lib/posts'
import { masaLalu } from '../lib/utils'
import PostCard from '../components/PostCard'
import Icon from '../components/Icon'
import { Avatar, Lencana, TopBar, Memuat, Kosong, Disahkan } from '../components/ui'

export default function PostPage() {
  const { id } = useParams()
  const { user, profil } = useAuth()
  const nav = useNavigate()
  const [post, setPost] = useState(undefined)
  const [komen, setKomen] = useState([])
  const [sukaKomen, setSukaKomen] = useState(new Set())
  const [teks, setTeks] = useState('')
  const [balas, setBalas] = useState(null)
  const [sibuk, setSibuk] = useState(false)
  const inputRef = useRef()

  async function muatKomen() {
    const { data } = await supabase.from('comments').select(`*, author:profiles!comments_author_id_fkey(${AUTHOR_FIELDS})`)
      .eq('post_id', id).eq('dipadam', false).order('created_at')
    setKomen(data ?? [])
    if (user && data?.length) {
      const { data: s } = await supabase.from('comment_likes').select('comment_id').eq('user_id', user.id).in('comment_id', data.map((c) => c.id))
      setSukaKomen(new Set((s ?? []).map((r) => r.comment_id)))
    }
  }

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('posts').select(POST_SELECT).eq('id', id).maybeSingle()
      if (!data) return setPost(null)
      const [p] = await lengkapkanStatus([data], user?.id)
      setPost(p ?? null)
    })()
    muatKomen()
    const ch = supabase.channel('komen-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comments', filter: `post_id=eq.${id}` }, muatKomen)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [id, user?.id]) // eslint-disable-line

  useEffect(() => { if (location.hash === '#komen' && post) inputRef.current?.focus() }, [post])

  const pokok = useMemo(() => {
    const induk = komen.filter((c) => !c.parent_id)
    return induk.map((c) => ({ ...c, balasan: komen.filter((r) => r.parent_id === c.id) }))
  }, [komen])

  async function hantar(e) {
    e.preventDefault()
    if (!user) return nav('/log-masuk')
    if (!teks.trim() || sibuk) return
    setSibuk(true)
    const { error } = await supabase.from('comments').insert({ post_id: id, author_id: user.id, isi: teks.trim(), parent_id: balas?.id ?? null })
    setSibuk(false)
    if (error) return alert('Komen tidak berjaya dihantar.')
    setTeks(''); setBalas(null); muatKomen()
  }

  async function togolSukaKomen(c) {
    if (!user) return nav('/log-masuk')
    const sedang = sukaKomen.has(c.id)
    const s = new Set(sukaKomen); sedang ? s.delete(c.id) : s.add(c.id); setSukaKomen(s)
    setKomen((k) => k.map((x) => (x.id === c.id ? { ...x, bil_suka: x.bil_suka + (sedang ? -1 : 1) } : x)))
    if (sedang) await supabase.from('comment_likes').delete().eq('user_id', user.id).eq('comment_id', c.id)
    else await supabase.from('comment_likes').insert({ user_id: user.id, comment_id: c.id })
  }

  async function padamKomen(c) {
    if (!confirm('Padam komen ini?')) return
    const { error } = await supabase.from('comments').delete().eq('id', c.id)
    if (error) return alert('Tidak berjaya memadam komen.')
    muatKomen()
  }

  function mulaBalas(c) {
    setBalas(c.parent_id ? komen.find((x) => x.id === c.parent_id) : c)
    setTeks(c.parent_id ? `@${c.author.username} ` : '')
    inputRef.current?.focus()
  }

  if (post === undefined) return <><TopBar tajuk="Post" kembali /><Memuat /></>
  if (post === null) return <><TopBar tajuk="Post" kembali /><Kosong tajuk="Post tidak ditemui" teks="Post ini mungkin telah dipadam." /></>
  const asal = post.asal ?? post
  if (post.repost_of) return <Navigate to={`/post/${asal.id}`} replace />

  const Komen = ({ c, kecil }) => {
    const bolehPadam = user && (user.id === c.author_id || user.id === asal.author_id)
    return (
      <div className={'komen' + (kecil ? ' komen-balasan' : '')}>
        <Avatar profil={c.author} size={kecil ? 30 : 36} />
        <div className="komen-badan">
          <div className="komen-gelembung">
            <div className="nama-baris">
              <Link to={`/u/${c.author.username}`} className="nama kecil-nama">{c.author.nama}</Link>
              {c.author.disahkan && <Disahkan size={14} />}
              <Lencana peranan={c.author.peranan} />
              {c.author_id === asal.author_id && <span className="tag-penulis">Penulis post</span>}
            </div>
            <p>{c.isi}</p>
          </div>
          <div className="komen-meta">
            <span>{masaLalu(c.created_at)}</span>
            <button className={sukaKomen.has(c.id) ? 'disukai' : ''} onClick={() => togolSukaKomen(c)} aria-pressed={sukaKomen.has(c.id)}>Suka{c.bil_suka > 0 && ` · ${c.bil_suka}`}</button>
            <button onClick={() => mulaBalas(c)}>Balas</button>
            {bolehPadam && <button onClick={() => padamKomen(c)}>Padam</button>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="ruang-input-bawah">
      <TopBar tajuk="Post" kembali />
      <PostCard post={post} penuh onPadam={() => nav('/', { replace: true })} />
      <section className="kad komen-seksyen" id="komen" aria-label="Komen">
        <h2 className="seksyen-tajuk">Komen</h2>
        {pokok.length === 0 && <p className="kelabu kecil">Belum ada komen. Mulakan perbualan.</p>}
        {pokok.map((c) => (
          <div key={c.id} className="komen-kumpulan">
            <Komen c={c} />
            {c.balasan.map((r) => <Komen key={r.id} c={r} kecil />)}
          </div>
        ))}
      </section>

      <form className="input-bawah" onSubmit={hantar}>
        {balas && <div className="membalas kecil">Membalas <b>{balas.author.nama}</b><button type="button" aria-label="Batal balas" onClick={() => { setBalas(null); setTeks('') }}><Icon name="x" size={16} /></button></div>}
        <div className="baris">
          {user && <Avatar profil={profil} size={36} link={false} />}
          <label className="sr" htmlFor="tulis-komen">Tulis komen</label>
          <input id="tulis-komen" ref={inputRef} value={teks} maxLength={2000} onChange={(e) => setTeks(e.target.value)}
            placeholder={user ? 'Tulis komen…' : 'Log masuk untuk berkomen'} onFocus={() => !user && nav('/log-masuk')} />
          <button className="btn-bulat" aria-label="Hantar komen" disabled={!teks.trim() || sibuk}><Icon name="send" size={20} stroke="#fff" width={2} /></button>
        </div>
      </form>
    </div>
  )
}
