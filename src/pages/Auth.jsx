import { useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { mesejRalat } from '../lib/utils'
import Icon from '../components/Icon'
import { TERMA_PENGGUNA_VERSI } from '../lib/terma'

function Bingkai({ tajuk, sub, children }) {
  return (
    <div className="auth">
      <div className="auth-jenama">
        <img src="/logo-192.png" alt="Logo Bookestra" className="logo-besar-img" width="84" height="84" />
        <div className="jenama-teks">MyBookestra</div>
        <p className="kelabu">Komuniti &amp; kedai buku untuk penulis, pembaca dan penerbit.</p>
      </div>
      <div className="kad auth-kad">
        <h1>{tajuk}</h1>
        {sub && <p className="kelabu kecil">{sub}</p>}
        {children}
      </div>
      <p className="tengah kecil kelabu pautan-undang">
        <Link to="/terma">Terma Pengguna</Link> · <Link to="/privasi">Dasar Privasi</Link>
      </p>
    </div>
  )
}

export function LogMasuk() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [emel, setEmel] = useState('')
  const [kata, setKata] = useState('')
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  if (user) return <Navigate to="/" replace />

  async function hantar(e) {
    e.preventDefault(); setRalat(''); setSibuk(true)
    const { error } = await supabase.auth.signInWithPassword({ email: emel.trim(), password: kata })
    setSibuk(false)
    if (error) return setRalat(mesejRalat(error))
    nav('/')
  }

  return (
    <Bingkai tajuk="Log masuk">
      <form onSubmit={hantar} className="borang">
        <label>Emel<input type="email" autoComplete="email" required value={emel} onChange={(e) => setEmel(e.target.value)} /></label>
        <label>Kata laluan<input type="password" autoComplete="current-password" required value={kata} onChange={(e) => setKata(e.target.value)} /></label>
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
        <button className="btn btn-utama btn-penuh" disabled={sibuk}>{sibuk ? 'Sedang log masuk…' : 'Log masuk'}</button>
        <Link to="/lupa-kata-laluan" className="kecil tengah">Lupa kata laluan?</Link>
      </form>
      <p className="tengah kecil">Belum ada akaun? <Link to="/daftar"><b>Daftar sekarang</b></Link></p>
    </Bingkai>
  )
}

export function Daftar() {
  const { user } = useAuth()
  const [b, setB] = useState({ nama: '', username: '', emel: '', kata: '', peranan: 'pembaca', setuju: false })
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [selesai, setSelesai] = useState(false)
  if (user) return <Navigate to="/" replace />
  const set = (k) => (e) => setB({ ...b, [k]: k === 'setuju' ? e.target.checked : k === 'username' ? e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') : e.target.value })

  async function hantar(e) {
    e.preventDefault(); setRalat('')
    if (!/^[a-z0-9_]{3,30}$/.test(b.username)) return setRalat('Nama pengguna mesti 3–30 aksara: huruf kecil, nombor atau _.')
    if (b.kata.length < 8) return setRalat('Kata laluan mesti sekurang-kurangnya 8 aksara.')
    if (!b.setuju) return setRalat('Sila bersetuju dengan Terma Pengguna dan Dasar Privasi untuk mendaftar.')
    setSibuk(true)
    const { data: ada } = await supabase.from('profiles').select('id').eq('username', b.username).maybeSingle()
    if (ada) { setSibuk(false); return setRalat('Nama pengguna ini sudah diambil.') }
    const { data, error } = await supabase.auth.signUp({
      email: b.emel.trim(), password: b.kata,
      options: { data: { nama: b.nama.trim(), username: b.username, peranan: b.peranan, terma_versi: TERMA_PENGGUNA_VERSI, terma_setuju_at: new Date().toISOString() }, emailRedirectTo: location.origin },
    })
    setSibuk(false)
    if (error) return setRalat(mesejRalat(error))
    if (data.user && data.user.identities?.length === 0) return setRalat('Emel ini sudah didaftarkan. Cuba log masuk.')
    setSelesai(true)
  }

  if (selesai) return (
    <Bingkai tajuk="Semak emel anda">
      <p>Kami telah menghantar pautan pengesahan ke <b>{b.emel}</b>. Klik pautan itu untuk mengaktifkan akaun, kemudian log masuk.</p>
      <p className="kecil kelabu">Tidak jumpa? Semak folder spam atau promosi.</p>
      <Link to="/log-masuk" className="btn btn-utama btn-penuh">Ke halaman log masuk</Link>
    </Bingkai>
  )

  return (
    <Bingkai tajuk="Cipta akaun" sub="Percuma. Sertai komuniti buku Malaysia.">
      <form onSubmit={hantar} className="borang">
        <fieldset className="pilih-peranan">
          <legend>Saya seorang…</legend>
          {[['pembaca', 'Pembaca', 'Membaca & mengulas'], ['penulis', 'Penulis', 'Berkongsi karya'], ['penerbit', 'Penerbit', 'Syarikat penerbitan']].map(([v, t, s]) => (
            <label key={v} className={'pilihan' + (b.peranan === v ? ' dipilih' : '')}>
              <input type="radio" name="peranan" value={v} checked={b.peranan === v} onChange={set('peranan')} />
              <b>{t}</b><span className="kecil kelabu">{s}</span>
            </label>
          ))}
        </fieldset>
        <p className="kecil kelabu">Penerbit? Daftar dahulu, kemudian mohon pengesahan penerbit daripada pentadbir.</p>
        <label>Nama paparan<input required maxLength={60} autoComplete="name" value={b.nama} onChange={set('nama')} /></label>
        <label>Nama pengguna<div className="input-awalan"><span>@</span><input required minLength={3} maxLength={30} autoComplete="username" value={b.username} onChange={set('username')} /></div></label>
        <label>Emel<input type="email" required autoComplete="email" value={b.emel} onChange={set('emel')} /></label>
        <label>Kata laluan<input type="password" required minLength={8} autoComplete="new-password" value={b.kata} onChange={set('kata')} /><span className="kecil kelabu">Sekurang-kurangnya 8 aksara.</span></label>
        <label className="baris-semak"><input type="checkbox" checked={b.setuju} onChange={set('setuju')} /><span>Saya berumur 13 tahun ke atas dan bersetuju dengan <Link to="/terma" target="_blank" rel="noopener">Terma Pengguna</Link> serta <Link to="/privasi" target="_blank" rel="noopener">Dasar Privasi</Link> MyBookestra.</span></label>
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
        <button className="btn btn-utama btn-penuh" disabled={sibuk}>{sibuk ? 'Mendaftar…' : 'Daftar'}</button>
      </form>
      <p className="tengah kecil">Sudah ada akaun? <Link to="/log-masuk"><b>Log masuk</b></Link></p>
    </Bingkai>
  )
}

export function LupaKataLaluan() {
  const [emel, setEmel] = useState('')
  const [hantar, setHantar] = useState(false)
  const [ralat, setRalat] = useState('')
  async function kirim(e) {
    e.preventDefault(); setRalat('')
    const { error } = await supabase.auth.resetPasswordForEmail(emel.trim(), { redirectTo: location.origin + '/tukar-kata-laluan' })
    if (error) return setRalat(mesejRalat(error))
    setHantar(true)
  }
  return (
    <Bingkai tajuk="Lupa kata laluan">
      {hantar
        ? <p>Jika emel itu berdaftar, pautan untuk menetapkan kata laluan baharu telah dihantar ke <b>{emel}</b>.</p>
        : <form onSubmit={kirim} className="borang">
          <label>Emel akaun anda<input type="email" required value={emel} onChange={(e) => setEmel(e.target.value)} /></label>
          {ralat && <p className="ralat" role="alert">{ralat}</p>}
          <button className="btn btn-utama btn-penuh">Hantar pautan</button>
        </form>}
      <p className="tengah kecil"><Link to="/log-masuk">Kembali ke log masuk</Link></p>
    </Bingkai>
  )
}

export function TukarKataLaluan() {
  const nav = useNavigate()
  const [kata, setKata] = useState('')
  const [ralat, setRalat] = useState('')
  async function simpan(e) {
    e.preventDefault(); setRalat('')
    if (kata.length < 8) return setRalat('Kata laluan mesti sekurang-kurangnya 8 aksara.')
    const { error } = await supabase.auth.updateUser({ password: kata })
    if (error) return setRalat(mesejRalat(error))
    alert('Kata laluan telah dikemas kini.'); nav('/')
  }
  return (
    <Bingkai tajuk="Tetapkan kata laluan baharu">
      <form onSubmit={simpan} className="borang">
        <label>Kata laluan baharu<input type="password" required minLength={8} autoComplete="new-password" value={kata} onChange={(e) => setKata(e.target.value)} /></label>
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
        <button className="btn btn-utama btn-penuh">Simpan</button>
      </form>
    </Bingkai>
  )
}
