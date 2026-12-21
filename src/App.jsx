import { Routes, Route, useLocation } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { BottomNav, Memuat, Kosong } from './components/ui'
import Feed from './pages/Feed'
import Tulis from './pages/Tulis'
import PostPage from './pages/PostPage'
import Profil from './pages/Profil'
import Tetapan from './pages/Tetapan'
import Notifikasi from './pages/Notifikasi'
import Teroka from './pages/Teroka'
import Mesej from './pages/Mesej'
import Kedai from './pages/Kedai'
import Buku from './pages/Buku'
import KedaiPenjual from './pages/KedaiPenjual'
import MohonJual from './pages/MohonJual'
import BorangBuku from './pages/BorangBuku'
import Admin from './pages/Admin'
import { LogMasuk, Daftar, LupaKataLaluan, TukarKataLaluan } from './pages/Auth'

// Halaman yang tidak memaparkan navigasi bawah
const TANPA_NAV = ['/log-masuk', '/daftar', '/lupa-kata-laluan', '/tukar-kata-laluan', '/tulis', '/tetapan', '/mesej', '/jual/mohon', '/jual/tambah', '/admin']

export default function App() {
  const { memuat } = useAuth()
  const { pathname } = useLocation()
  if (memuat) return <div className="app"><Memuat /></div>
  const nav = !TANPA_NAV.includes(pathname) && !pathname.startsWith('/post/') && !pathname.startsWith('/kedai/buku/') && !pathname.startsWith('/jual/')
  return (
    <div className={'app' + (nav ? ' ada-nav' : '')}>
      <Routes>
        <Route path="/" element={<Feed />} />
        <Route path="/teroka" element={<Teroka />} />
        <Route path="/notifikasi" element={<Notifikasi />} />
        <Route path="/tulis" element={<Tulis />} />
        <Route path="/post/:id" element={<PostPage />} />
        <Route path="/u/:username" element={<Profil />} />
        <Route path="/tetapan" element={<Tetapan />} />
        <Route path="/mesej" element={<Mesej />} />
        <Route path="/kedai" element={<Kedai />} />
        <Route path="/kedai/buku/:id" element={<Buku />} />
        <Route path="/kedai/:username" element={<KedaiPenjual />} />
        <Route path="/jual/mohon" element={<MohonJual />} />
        <Route path="/jual/tambah" element={<BorangBuku />} />
        <Route path="/jual/sunting/:id" element={<BorangBuku />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/log-masuk" element={<LogMasuk />} />
        <Route path="/daftar" element={<Daftar />} />
        <Route path="/lupa-kata-laluan" element={<LupaKataLaluan />} />
        <Route path="/tukar-kata-laluan" element={<TukarKataLaluan />} />
        <Route path="*" element={<Kosong tajuk="Halaman tidak ditemui" teks="Pautan ini mungkin salah atau telah dipindahkan." />} />
      </Routes>
      {nav && <BottomNav />}
    </div>
  )
}
