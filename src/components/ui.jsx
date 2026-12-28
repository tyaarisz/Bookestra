import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import Icon from './Icon'
import { inisial, warnaDari } from '../lib/utils'
import { useAuth } from '../lib/auth'

export function Avatar({ profil, size = 44, link = true }) {
  const isi = profil?.avatar_url
    ? <img src={profil.avatar_url} alt="" className="avatar" style={{ width: size, height: size }} />
    : <span className="avatar" aria-hidden="true" style={{ width: size, height: size, background: warnaDari(profil?.id), fontSize: Math.round(size * 0.36) }}>{inisial(profil?.nama)}</span>
  if (!link || !profil?.username) return isi
  return <Link to={`/u/${profil.username}`} aria-label={`Profil ${profil.nama}`} className="avatar-link">{isi}</Link>
}

const LABEL = { pembaca: 'Pembaca', penulis: 'Penulis', penerbit: 'Penerbit' }
export function Lencana({ peranan }) {
  if (!peranan) return null
  return <span className={`lencana lencana-${peranan}`}>{LABEL[peranan]}</span>
}

export function Disahkan({ size = 16 }) {
  return <span className="disahkan" aria-label="Disahkan" title="Disahkan" style={{ width: size, height: size }}><Icon name="check" size={size * 0.66} stroke="#fff" width={3} /></span>
}

export function NamaPengguna({ profil, besar }) {
  return (
    <span className="nama-baris">
      <Link to={`/u/${profil.username}`} className={besar ? 'nama nama-besar' : 'nama'}>{profil.nama}</Link>
      {profil.disahkan && <Disahkan />}
      <Lencana peranan={profil.peranan} />
    </span>
  )
}

export function TopBar({ tajuk, kembali, kanan }) {
  const nav = useNavigate()
  return (
    <header className="topbar">
      {kembali && (
        <button className="ikon-btn" aria-label="Kembali" onClick={() => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav('/', { replace: true }))}>
          <Icon name="back" size={24} width={2.2} />
        </button>
      )}
      <h1 className="topbar-tajuk">{tajuk}</h1>
      <div className="topbar-kanan">{kanan}</div>
    </header>
  )
}

export function Loceng() {
  const { belumBaca, user } = useAuth()
  if (!user) return null
  return (
    <Link to="/notifikasi" className="ikon-btn loceng" aria-label={belumBaca ? `Notifikasi, ${belumBaca} belum dibaca` : 'Notifikasi'}>
      <Icon name="bell" />{belumBaca > 0 && <span className="titik-kiraan">{belumBaca > 99 ? '99+' : belumBaca}</span>}
    </Link>
  )
}

export function BottomNav() {
  const { profil } = useAuth()
  const { pathname } = useLocation()
  const ruangKarya = pathname.startsWith('/karya')
  const item = (to, ikon, label, extra) => (
    <NavLink to={to} end={to === '/'} className={({ isActive }) => 'nav-item' + (isActive ? ' aktif' : '')}>
      <span className="nav-ikon"><Icon name={ikon} size={23} />{extra}</span>
      {label}
    </NavLink>
  )
  return (
    <nav className="bottomnav" aria-label="Navigasi utama">
      {item('/', 'home', 'Utama')}
      {item('/kedai', 'store', 'Kedai')}
      {ruangKarya
        ? <Link to="/karya?tab=tulis" className="nav-cipta nav-pensel" aria-label="Mula menulis"><Icon name="edit" size={24} stroke="#fff" width={2.2} /></Link>
        : <Link to="/tulis" className="nav-cipta" aria-label="Cipta post"><Icon name="plus" size={26} stroke="#fff" width={2.4} /></Link>}
      {item('/karya', 'bookopen', 'Karya')}
      {item(profil ? `/u/${profil.username}` : '/log-masuk', 'user', 'Profil')}
    </nav>
  )
}

export function Memuat({ teks = 'Memuatkan…' }) {
  return <div className="memuat" role="status"><span className="pusing" aria-hidden="true" />{teks}</div>
}

export function Kosong({ ikon = 'book', tajuk, teks, children }) {
  return (
    <div className="kosong">
      <span className="kosong-ikon"><Icon name={ikon} size={28} /></span>
      <h2>{tajuk}</h2>
      {teks && <p>{teks}</p>}
      {children}
    </div>
  )
}

export function Bintang({ nilai, saiz = 18, onPilih }) {
  return (
    <span className="bintang" role={onPilih ? 'radiogroup' : 'img'} aria-label={onPilih ? 'Penilaian' : `${nilai} daripada 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const ikon = <Icon name="star" size={saiz} width={1.4} stroke={n <= nilai ? '#B45309' : '#D1D5DB'} fill={n <= nilai ? '#F59E0B' : '#E5E7EB'} />
        return onPilih
          ? <button key={n} type="button" role="radio" aria-checked={n === nilai} aria-label={`${n} bintang`} className="bintang-btn" onClick={() => onPilih(n)}>{ikon}</button>
          : <span key={n}>{ikon}</span>
      })}
    </span>
  )
}
