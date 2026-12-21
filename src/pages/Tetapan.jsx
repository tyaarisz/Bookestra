import { useState, useEffect } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { muatNaikGambar, mesejRalat } from '../lib/utils'
import Icon from '../components/Icon'
import { Avatar, TopBar, Memuat } from '../components/ui'

export default function Tetapan() {
  const { user, profil, muatProfil } = useAuth()
  const nav = useNavigate()
  const [b, setB] = useState(null)
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')

  useEffect(() => {
    if (profil) setB({ nama: profil.nama, username: profil.username, bio: profil.bio ?? '', genre: (profil.genre ?? []).join(', '), peranan: profil.peranan, avatar_url: profil.avatar_url, cover_url: profil.cover_url })
  }, [profil?.id])

  if (!user) return <Navigate to="/log-masuk" replace />
  if (!b) return <><TopBar tajuk="Sunting profil" kembali /><Memuat /></>

  const set = (k) => (e) => setB({ ...b, [k]: k === 'username' ? e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') : e.target.value })

  async function gambar(jenis, e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    setSibuk(true); setRalat('')
    try {
      const { url } = await muatNaikGambar(jenis === 'avatar_url' ? 'avatars' : 'covers', user.id, f, jenis === 'avatar_url' ? 400 : 1500)
      setB((x) => ({ ...x, [jenis]: url }))
    } catch (err) { setRalat('Gambar gagal dimuat naik: ' + mesejRalat(err)) }
    setSibuk(false)
  }

  async function simpan(e) {
    e.preventDefault(); setRalat('')
    if (!/^[a-z0-9_]{3,30}$/.test(b.username)) return setRalat('Nama pengguna mesti 3–30 aksara: huruf kecil, nombor atau _.')
    setSibuk(true)
    const { error } = await supabase.from('profiles').update({
      nama: b.nama.trim(), username: b.username, bio: b.bio.trim() || null,
      genre: b.genre.split(',').map((g) => g.trim()).filter(Boolean).slice(0, 5),
      peranan: b.peranan === 'penerbit' ? undefined : b.peranan,
      avatar_url: b.avatar_url, cover_url: b.cover_url,
    }).eq('id', user.id)
    setSibuk(false)
    if (error) return setRalat(mesejRalat(error))
    await muatProfil()
    nav(`/u/${b.username}`, { replace: true })
  }

  return (
    <form onSubmit={simpan}>
      <TopBar tajuk="Sunting profil" kembali kanan={<button className="btn btn-utama btn-kecil" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan'}</button>} />
      <div className="cover" style={b.cover_url ? { backgroundImage: `url(${b.cover_url})` } : undefined}>
        <label className="ganti-gambar"><Icon name="camera" size={18} stroke="#fff" />Tukar cover<input type="file" accept="image/*" hidden onChange={(e) => gambar('cover_url', e)} /></label>
      </div>
      <div className="kad tetapan">
        <div className="baris">
          <div className="avatar-cincin naik"><Avatar profil={{ ...profil, avatar_url: b.avatar_url }} size={88} link={false} /></div>
          <label className="btn btn-garis btn-kecil"><Icon name="camera" size={16} />Tukar gambar<input type="file" accept="image/*" hidden onChange={(e) => gambar('avatar_url', e)} /></label>
        </div>
        <label className="medan">Nama paparan<input required maxLength={60} value={b.nama} onChange={set('nama')} /></label>
        <label className="medan">Nama pengguna<div className="input-awalan"><span>@</span><input required value={b.username} maxLength={30} onChange={set('username')} /></div></label>
        <label className="medan">Bio<textarea rows={3} maxLength={300} value={b.bio} onChange={set('bio')} placeholder="Ceritakan sedikit tentang diri dan karya anda" /><span className="kecil kelabu kanan">{b.bio.length}/300</span></label>
        <label className="medan">Genre / minat<input value={b.genre} onChange={set('genre')} placeholder="cth. Fiksyen, Puisi, Thriller" /><span className="kecil kelabu">Pisahkan dengan koma, maksimum 5.</span></label>
        {profil.peranan !== 'penerbit' && (
          <fieldset className="pilih-peranan">
            <legend>Peranan</legend>
            {[['pembaca', 'Pembaca'], ['penulis', 'Penulis']].map(([v, t]) => (
              <label key={v} className={'pilihan' + (b.peranan === v ? ' dipilih' : '')}><input type="radio" name="peranan" value={v} checked={b.peranan === v} onChange={set('peranan')} /><b>{t}</b></label>
            ))}
          </fieldset>
        )}
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
      </div>
    </form>
  )
}
