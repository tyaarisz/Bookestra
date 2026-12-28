import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { ambilSuapan, POST_SELECT, lengkapkanStatus } from '../lib/posts'
import { ringkasNombor } from '../lib/utils'
import { statusPenjual, LISTING_SELECT } from '../lib/kedai'
import KadBuku from '../components/KadBuku'
import { STORY_SELECT } from '../lib/karya'
import KadCerita, { StatusCerita } from '../components/KadCerita'
import PostCard from '../components/PostCard'
import Icon from '../components/Icon'
import { Avatar, Lencana, Disahkan, Memuat, Kosong, TopBar } from '../components/ui'

const TAB = [['post', 'Post'], ['karya', 'Karya'], ['ulasan', 'Ulasan'], ['disimpan', 'Disimpan']]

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
  const [kedai, setKedai] = useState(null)
  const [subKarya, setSubKarya] = useState('percuma')
  const [buku, setBuku] = useState([])

  useEffect(() => {
    setP(undefined); setTab('post')
    supabase.from('profiles').select('*').eq('username', username).maybeSingle().then(({ data }) => setP(data ?? null))
  }, [username, saya?.updated_at])

  useEffect(() => {
    if (!p) return
    statusPenjual(p.id).then((s) => setKedai(s))
  }, [p?.id])

  useEffect(() => {
    if (!p || !user || user.id === p.id) return
    supabase.from('follows').select('follower_id').eq('follower_id', user.id).eq('following_id', p.id).maybeSingle().then(({ data }) => setIkut(!!data))
  }, [p?.id, user?.id])

  useEffect(() => {
    if (!p) return
    (async () => {
      setMemuat(true)
      if (tab === 'karya') {
        const { data } = await supabase.from('stories').select(STORY_SELECT).eq('author_id', p.id).neq('status', 'draf').order('updated_at', { ascending: false })
        setPosts((data ?? []).map((s) => ({ ...s, _cerita: true })))
        const { data: l } = await supabase.from('listings').select(LISTING_SELECT).eq('seller_id', p.id).eq('aktif', true).order('created_at', { ascending: false }).limit(60)
        setBuku(l ?? [])
      } else if (tab === 'disimpan') {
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
  if (p.ditutup_at) return <><TopBar tajuk="" kembali /><Kosong ikon="user" tajuk="Akaun ini telah ditutup" teks="Pemilik akaun ini telah menutup akaun MyBookestra mereka."><Link to="/" className="btn btn-utama">Ke laman utama</Link></Kosong></>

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
        {kedai?.penjual?.aktif && (
          <Link to={`/kedai/${p.username}`} className="kad-listing pautan-kedai">
            <span className="ikon-bulat"><Icon name="store" size={20} stroke="#556B2F" /></span>
            <span className="flex1"><b>{kedai.penjual.nama_kedai}</b><br /><span className="lencana-penjual"><Icon name="shield" size={12} stroke="#556B2F" width={2.2} />Penjual disahkan</span></span>
            <Icon name="chev" size={18} stroke="#5B6270" />
          </Link>
        )}
        <div className="pautan-profil">
        {sayaSendiri && kedai && !kedai.penjual && p.peranan !== 'pembaca' && (
          <Link to="/jual/mohon" className="pautan kecil"><Icon name="store" size={16} />{kedai.permohonan?.status === 'menunggu' ? 'Permohonan penjual sedang disemak' : 'Mohon jadi penjual di Kedai'}</Link>
        )}
        {sayaSendiri && saya?.is_admin && <Link to="/admin" className="pautan kecil"><Icon name="settings" size={16} />Panel admin</Link>}
        </div>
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
        {!memuat && tab === 'karya' && (
          <div className="cip-baris" role="tablist" aria-label="Jenis karya">
            {[['percuma', `Bacaan percuma · ${posts.length}`], ['kedai', `Di Kedai · ${buku.length}`]].map(([v, t]) => <button key={v} role="tab" aria-selected={subKarya === v} className={'cip' + (subKarya === v ? ' aktif' : '')} onClick={() => setSubKarya(v)}>{t}</button>)}
          </div>
        )}
        {!memuat && tab === 'karya' && subKarya === 'percuma' && posts.length > 0 && <div className="kad seksyen">{posts.map((s) => <KadCerita key={s.id} s={s} meta={s.genre} kanan={<StatusCerita status={s.status} />} />)}</div>}
        {!memuat && tab === 'karya' && subKarya === 'kedai' && (buku.length > 0
          ? <div className="grid-buku seksyen-luar">{buku.map((b) => <KadBuku key={b.id} buku={b} />)}</div>
          : <Kosong ikon="store" tajuk="Tiada buku di Kedai" teks={kedai?.penjual?.aktif ? 'Buku dan ebook yang dijual akan dipaparkan di sini.' : 'Pengguna ini belum menjual di Kedai MyBookestra.'} />)}
        {!memuat && tab !== 'karya' && posts.map((x) => <PostCard key={x.id} post={x} onPadam={(id) => setPosts((a) => a.filter((q) => q.id !== id))} />)}
      </div>
      {memuat && <Memuat />}
      {!memuat && posts.length === 0 && !(tab === 'karya' && subKarya === 'kedai') && <Kosong tajuk={{ post: 'Belum ada post', karya: 'Belum ada bacaan percuma', ulasan: 'Belum ada ulasan', disimpan: 'Tiada post disimpan' }[tab]} />}
    </>
  )
}
