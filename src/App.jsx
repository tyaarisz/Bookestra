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
import Karya from './pages/Karya'
import Cerita from './pages/Cerita'
import Baca from './pages/Baca'
import StudioCerita from './pages/StudioCerita'
import EditorBab from './pages/EditorBab'
import { lazy, Suspense } from 'react'
import Bayaran from './pages/Bayaran'
import TermaPenjual from './pages/TermaPenjual'
import TermaPengguna from './pages/TermaPengguna'
import DasarPrivasi from './pages/DasarPrivasi'
import HasilJualan from './pages/HasilJualan'
import Beli from './pages/Beli'
import Pesanan from './pages/Pesanan'
const BacaEbook = lazy(() => import('./pages/BacaEbook'))
import { LogMasuk, Daftar, LupaKataLaluan, TukarKataLaluan } from './pages/Auth'

// Halaman yang tidak memaparkan navigasi bawah
const TANPA_NAV = ['/log-masuk', '/daftar', '/lupa-kata-laluan', '/tukar-kata-laluan', '/tulis', '/tetapan', '/terma/penjual', '/terma', '/privasi', '/mesej', '/jual/mohon', '/jual/tambah', '/jual/hasil', '/beli', '/pesanan', '/admin']

export default function App() {
  const { memuat } = useAuth()
  const { pathname } = useLocation()
  if (memuat) return <div className="app"><Memuat /></div>
  const nav = !TANPA_NAV.includes(pathname) && !pathname.startsWith('/post/') && !pathname.startsWith('/kedai/buku/') && !pathname.startsWith('/jual/') && !pathname.startsWith('/cerita/') && !pathname.startsWith('/tulis/') && !pathname.startsWith('/ebook/') && !pathname.startsWith('/bayaran/') && !pathname.startsWith('/beli/')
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
        <Route path="/ebook/:id" element={<Suspense fallback={<Memuat />}><BacaEbook /></Suspense>} />
        <Route path="/bayaran/:id" element={<Bayaran />} />
        <Route path="/terma/penjual" element={<TermaPenjual />} />
        <Route path="/terma" element={<TermaPengguna />} />
        <Route path="/privasi" element={<DasarPrivasi />} />
        <Route path="/kedai/:username" element={<KedaiPenjual />} />
        <Route path="/jual/mohon" element={<MohonJual />} />
        <Route path="/beli/:id" element={<Beli />} />
        <Route path="/pesanan" element={<Pesanan />} />
        <Route path="/jual/hasil" element={<HasilJualan />} />
        <Route path="/jual/tambah" element={<BorangBuku />} />
        <Route path="/jual/sunting/:id" element={<BorangBuku />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/karya" element={<Karya />} />
        <Route path="/cerita/:id" element={<Cerita />} />
        <Route path="/cerita/:id/bab/:no" element={<Baca />} />
        <Route path="/tulis/cerita/:id" element={<StudioCerita />} />
        <Route path="/tulis/cerita/:id/bab/:babId" element={<EditorBab />} />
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
