import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { ambilSuapan } from '../lib/posts'
import PostCard from '../components/PostCard'
import Icon from '../components/Icon'
import { Avatar, Memuat, Kosong } from '../components/ui'

const TAPIS = [['semua', 'Untuk Anda'], ['mengikuti', 'Mengikuti'], ['penulis', 'Penulis'], ['penerbit', 'Penerbit'], ['ulasan', 'Ulasan']]

export default function Feed() {
  const { user, profil } = useAuth()
  const [tapis, setTapis] = useState('semua')
  const [posts, setPosts] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [habis, setHabis] = useState(false)
  const [ralat, setRalat] = useState('')

  const muat = useCallback(async (tambah = false) => {
    setMemuat(true); setRalat('')
    try {
      const sebelum = tambah ? posts[posts.length - 1]?.created_at : undefined
      const r = await ambilSuapan({ userId: user?.id, tapis, sebelum })
      setPosts((p) => (tambah ? [...p, ...r.posts] : r.posts))
      setHabis(r.habis)
    } catch (e) { setRalat('Suapan gagal dimuatkan. Semak sambungan internet anda.') }
    setMemuat(false)
  }, [user?.id, tapis, posts])

  useEffect(() => { muat(false) }, [user?.id, tapis]) // eslint-disable-line

  return (
    <>
      <header className="topbar">
        <Link to="/" className="jenama"><span className="logo"><Icon name="quill" size={18} stroke="#fff" width={2.2} /></span><h1>MyBookestra</h1></Link>
        <div className="topbar-kanan">
          <Link to="/teroka" className="ikon-btn" aria-label="Cari"><Icon name="search" /></Link>
          <Link to="/mesej" className="ikon-btn" aria-label="Mesej"><Icon name="msg" /></Link>
        </div>
      </header>

      {user ? (
        <div className="kad komposer-ringkas">
          <div className="baris">
            <Avatar profil={profil} size={40} />
            <Link to="/tulis" className="input-palsu">Apa yang sedang anda tulis atau baca?</Link>
          </div>
          <div className="baris-btn">
            <Link to="/tulis?jenis=teks&gambar=1" className="btn-lembut"><Icon name="image" size={18} stroke="#0F766E" />Gambar</Link>
            <Link to="/tulis?jenis=petikan" className="btn-lembut"><Icon name="book" size={18} stroke="#A1490B" />Petikan</Link>
            <Link to="/tulis?jenis=ulasan" className="btn-lembut"><Icon name="star" size={18} stroke="#B45309" />Ulasan</Link>
          </div>
        </div>
      ) : (
        <div className="kad sambutan">
          <h2>Selamat datang ke MyBookestra</h2>
          <p className="kelabu">Ikuti penulis kegemaran, kongsi petikan karya, baca ulasan jujur dan dapatkan buku terus dari penulis &amp; penerbit.</p>
          <div className="baris"><Link to="/daftar" className="btn btn-utama">Daftar percuma</Link><Link to="/log-masuk" className="btn btn-garis">Log masuk</Link></div>
        </div>
      )}

      <div className="cip-baris" role="tablist" aria-label="Tapis suapan">
        {TAPIS.filter(([v]) => user || v !== 'mengikuti').map(([v, t]) => (
          <button key={v} role="tab" aria-selected={tapis === v} className={'cip' + (tapis === v ? ' aktif' : '')} onClick={() => setTapis(v)}>{t}</button>
        ))}
      </div>

      <div className="senarai">
        {posts.map((p) => <PostCard key={p.id} post={p} onPadam={(id) => setPosts((x) => x.filter((q) => q.id !== id))} />)}
      </div>
      {memuat && <Memuat />}
      {ralat && <p className="ralat tengah">{ralat} <button className="pautan" onClick={() => muat(false)}>Cuba lagi</button></p>}
      {!memuat && !ralat && posts.length === 0 && (
        tapis === 'mengikuti'
          ? <Kosong ikon="user" tajuk="Belum mengikuti sesiapa" teks="Ikuti penulis dan penerbit untuk melihat post mereka di sini."><Link to="/teroka" className="btn btn-utama">Cari orang untuk diikuti</Link></Kosong>
          : <Kosong tajuk="Belum ada post" teks="Jadilah yang pertama berkongsi sesuatu.">{user && <Link to="/tulis" className="btn btn-utama">Tulis post</Link>}</Kosong>
      )}
      {!memuat && !habis && posts.length > 0 && <button className="btn btn-garis muat-lagi" onClick={() => muat(true)}>Muat lagi</button>}
    </>
  )
}
