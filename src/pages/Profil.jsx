import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { ambilSuapan, POST_SELECT, lengkapkanStatus } from '../lib/posts'
import { ringkasNombor } from '../lib/utils'
import PostCard from '../components/PostCard'
import Icon from '../components/Icon'
import { Avatar, Lencana, Disahkan, Memuat, Kosong} from '../components/ui'

const TAB = [['post', 'Post'], ['ulasan', 'Ulasan'], ['media', 'Media'], ['disimpan', 'Disimpan']]

export default function Profil() {
  const { username } = useParams()
  const { user, profil: saya } = useAuth()
  const nav = useNavigate()
  const [p, setP] = useState(undefined)
  const [ikut, setIkut] = useState(false)
  const [tab, setTab] = useState('post')
  const [posts, setPosts] = useState([])
  const [memuat, setMemuat] = useState(true)
  const sayaSendiri = user && p && user.id === p.id

  useEffect(() => {
    setP(undefined); setTab('post')
    supabase.from('profiles').select('*').eq('username', username).maybeSingle().then(({ data }) => setP(data ?? null))
  }, [username, saya?.updated_at])

  useEffect(() => {
    if (!p || !user || user.id === p.id) return
    supabase.from('follows').select('follower_id').eq('follower_id', user.id).eq('following_id', p.id).maybeSingle().then(({ data }) => setIkut(!!data))
  }, [p?.id, user?.id])

  useEffect(() => {
    if (!p) return
    (async () => {
      setMemuat(true)
      if (tab === 'disimpan') {
        const { data } = await supabase.from('bookmarks').select(`created_at, post:posts(${POST_SELECT})`).eq('user_id', user.id).order('created_at', { ascending: false }).limit(30)
        setPosts(await lengkapkanStatus((data ?? []).map((r) => r.post).filter(Boolean), user.id))
      } else {
        let { posts: r } = await ambilSuapan({ userId: user?.id, authorId: p.id })
        if (tab === 'ulasan') r = r.filter((x) => (x.asal ?? x).jenis === 'ulasan')
        if (tab === 'media') r = r.filter((x) => !x.repost_of && x.media?.length)
        setPosts(r)
      }
      setMemuat(false)
    })()
  }, [p?.id, tab, user?.id])

  async function togolIkut() {
    if (!user) return nav('/log-masuk')
    const sedang = ikut
    setIkut(!sedang)
    setP((x) => ({ ...x, bil_pengikut: x.bil_pengikut + (sedang ? -1 : 1) }))
    const { error } = sedang
      ? await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', p.id)
      : await supabase.from('follows').insert({ follower_id: user.id, following_id: p.id })
    if (error) { setIkut(sedang); setP((x) => ({ ...x, bil_pengikut: x.bil_pengikut + (sedang ? 1 : -1) })) }
  }

  async function logKeluar() {
    await supabase.auth.signOut()
    nav('/', { replace: true })
  }

  if (p === undefined) return <Memuat />
  if (p === null) return <Kosong ikon="user" tajuk="Pengguna tidak ditemui" teks={`Tiada akaun bernama @${username}.`}><Link to="/" className="btn btn-utama">Ke laman utama</Link></Kosong>

  return (
    <>
      <div className="cover" style={p.cover_url ? { backgroundImage: `url(${p.cover_url})` } : undefined}>
        <div className="cover-btn">
          <button className="ikon-btn gelap" aria-label="Kembali" onClick={() => nav(-1)}><Icon name="back" size={22} stroke="#fff" width={2.2} /></button>
          {sayaSendiri && <Link to="/tetapan" className="ikon-btn gelap" aria-label="Tetapan"><Icon name="settings" size={20} stroke="#fff" /></Link>}
        </div>
      </div>
      <div className="kad profil-kepala">
        <div className="profil-atas">
          <div className="avatar-cincin"><Avatar profil={p} size={88} link={false} /></div>
          <div className="baris">
            {sayaSendiri
              ? <Link to="/tetapan" className="btn btn-garis btn-kecil">Sunting profil</Link>
              : <>
                <button className={'btn btn-kecil ' + (ikut ? 'btn-garis' : 'btn-utama')} onClick={togolIkut} aria-pressed={ikut}>{ikut ? 'Mengikuti' : 'Ikuti'}</button>
                <Link to="/mesej" className="btn btn-garis btn-ikon" aria-label="Hantar mesej"><Icon name="msg" size={20} /></Link>
              </>}
          </div>
        </div>
        <div>
          <div className="nama-baris"><h1 className="profil-nama">{p.nama}</h1>{p.disahkan && <Disahkan size={18} />}</div>
          <div className="kecil kelabu">@{p.username}</div>
        </div>
        <div className="baris kecil-jarak"><Lencana peranan={p.peranan} />{p.genre?.length > 0 && <span className="cip-kecil">{p.genre.join(' · ')}</span>}</div>
        {p.bio && <p className="bio">{p.bio}</p>}
        <div className="statistik-profil">
          <span><b>{ringkasNombor(p.bil_post)}</b> Post</span>
          <span><b>{ringkasNombor(p.bil_pengikut)}</b> Pengikut</span>
          <span><b>{ringkasNombor(p.bil_mengikuti)}</b> Mengikuti</span>
        </div>
        {sayaSendiri && <button className="pautan kecil kelabu log-keluar" onClick={logKeluar}><Icon name="logout" size={16} />Log keluar</button>}
      </div>
      <div className="tab-baris" role="tablist">
        {TAB.filter(([v]) => v !== 'disimpan' || sayaSendiri).map(([v, t]) => (
          <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'aktif' : ''} onClick={() => setTab(v)}>{t}</button>
        ))}
      </div>
      <div className="senarai">
        {!memuat && posts.map((x) => <PostCard key={x.id} post={x} onPadam={(id) => setPosts((a) => a.filter((q) => q.id !== id))} />)}
      </div>
      {memuat && <Memuat />}
      {!memuat && posts.length === 0 && <Kosong tajuk={{ post: 'Belum ada post', ulasan: 'Belum ada ulasan', media: 'Belum ada gambar', disimpan: 'Tiada post disimpan' }[tab]} />}
    </>
  )
}
