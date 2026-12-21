import { useState, useRef, useEffect } from 'react'
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { muatNaikGambar } from '../lib/utils'
import Icon from '../components/Icon'
import { Avatar, TopBar, Bintang, Lencana } from '../components/ui'

const JENIS = [['teks', 'Post'], ['petikan', 'Petikan'], ['ulasan', 'Ulasan'], ['pengumuman', 'Pengumuman']]

export default function Tulis() {
  const { user, profil } = useAuth()
  const nav = useNavigate()
  const [qs] = useSearchParams()
  const [jenis, setJenis] = useState(qs.get('jenis') || 'teks')
  const [isi, setIsi] = useState('')
  const [petikan, setPetikan] = useState('')
  const [tajuk, setTajuk] = useState('')
  const [bintang, setBintang] = useState(0)
  const [gambar, setGambar] = useState([]) // {file, pratonton}
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const failRef = useRef()

  useEffect(() => { if (qs.get('gambar')) failRef.current?.click() }, []) // eslint-disable-line
  useEffect(() => () => gambar.forEach((g) => URL.revokeObjectURL(g.pratonton)), []) // eslint-disable-line
  if (!user) return <Navigate to="/log-masuk" replace />

  const bolehUmum = profil?.peranan === 'penulis' || profil?.peranan === 'penerbit'
  const pilihan = JENIS.filter(([v]) => v !== 'pengumuman' || bolehUmum)

  function tambahGambar(e) {
    const fail = [...e.target.files].filter((f) => f.type.startsWith('image/'))
    const besar = fail.find((f) => f.size > 15 * 1024 * 1024)
    if (besar) setRalat('Gambar terlalu besar (maksimum 15 MB sebelum dikecilkan).')
    const baru = fail.filter((f) => f.size <= 15 * 1024 * 1024).slice(0, 4 - gambar.length).map((f) => ({ file: f, pratonton: URL.createObjectURL(f) }))
    setGambar((g) => [...g, ...baru])
    e.target.value = ''
  }

  const sah = (isi.trim() || petikan.trim() || gambar.length) && (jenis !== 'ulasan' || (bintang > 0 && tajuk.trim())) && (jenis !== 'petikan' || petikan.trim())

  async function hantar(e) {
    e.preventDefault()
    if (!sah || sibuk) return
    setSibuk(true); setRalat('')
    try {
      const media = []
      for (const g of gambar) media.push(await muatNaikGambar('post-media', user.id, g.file, 1600))
      const { data, error } = await supabase.from('posts').insert({
        author_id: user.id, jenis, isi: isi.trim(),
        petikan: jenis === 'petikan' ? petikan.trim() : null,
        tajuk_buku: (jenis === 'ulasan' || jenis === 'petikan') && tajuk.trim() ? tajuk.trim() : null,
        bintang: jenis === 'ulasan' ? bintang : null,
        media,
      }).select('id').single()
      if (error) throw error
      nav(`/post/${data.id}`, { replace: true })
    } catch (err) {
      setRalat('Post tidak berjaya dihantar: ' + (err.message ?? err))
      setSibuk(false)
    }
  }

  return (
    <form onSubmit={hantar}>
      <TopBar tajuk="Cipta post" kembali kanan={<button className="btn btn-utama btn-kecil" disabled={!sah || sibuk}>{sibuk ? 'Menghantar…' : 'Kongsi'}</button>} />
      <div className="kad tulis">
        <div className="baris">
          <Avatar profil={profil} size={44} link={false} />
          <div><b>{profil?.nama}</b><div><Lencana peranan={profil?.peranan} /></div></div>
        </div>
        <div className="cip-baris kecil-pad" role="radiogroup" aria-label="Jenis post">
          {pilihan.map(([v, t]) => (
            <button type="button" key={v} role="radio" aria-checked={jenis === v} className={'cip' + (jenis === v ? ' aktif' : '')} onClick={() => setJenis(v)}>{t}</button>
          ))}
        </div>

        {(jenis === 'ulasan' || jenis === 'petikan') && (
          <label className="medan">{jenis === 'ulasan' ? 'Tajuk buku yang diulas' : 'Dari karya (pilihan)'}
            <input value={tajuk} maxLength={200} onChange={(e) => setTajuk(e.target.value)} placeholder={jenis === 'ulasan' ? 'cth. Kota Seribu Pintu' : 'cth. Hujan Lewat Petang, Bab 7'} />
          </label>
        )}
        {jenis === 'ulasan' && <div className="medan"><span>Penilaian anda</span><Bintang nilai={bintang} saiz={30} onPilih={setBintang} /></div>}
        {jenis === 'petikan' && (
          <label className="medan">Petikan
            <textarea className="petikan-input" rows={4} maxLength={2000} value={petikan} onChange={(e) => setPetikan(e.target.value)} placeholder="Tampal ayat atau perenggan dari karya anda…" />
          </label>
        )}
        <label className="medan">
          <span className="sr">{jenis === 'ulasan' ? 'Ulasan anda' : 'Apa yang ingin dikongsi'}</span>
          <textarea rows={jenis === 'teks' || jenis === 'pengumuman' ? 6 : 4} maxLength={5000} value={isi} onChange={(e) => setIsi(e.target.value)}
            placeholder={{ teks: 'Apa yang sedang anda tulis atau baca?', petikan: 'Ceritakan sedikit tentang petikan ini (pilihan)', ulasan: 'Apa pendapat anda tentang buku ini?', pengumuman: 'Kongsi berita, pelancaran atau pra-tempahan…' }[jenis]} />
          <span className="kecil kelabu kanan">{isi.length}/5000</span>
        </label>

        {gambar.length > 0 && (
          <div className="pratonton-grid">
            {gambar.map((g, i) => (
              <div key={g.pratonton} className="pratonton">
                <img src={g.pratonton} alt={`Gambar ${i + 1}`} />
                <button type="button" aria-label={`Buang gambar ${i + 1}`} onClick={() => setGambar((x) => x.filter((_, j) => j !== i))}><Icon name="x" size={16} stroke="#fff" width={2.4} /></button>
              </div>
            ))}
          </div>
        )}
        <input ref={failRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={tambahGambar} />
        <button type="button" className="btn-lembut" onClick={() => failRef.current.click()} disabled={gambar.length >= 4}>
          <Icon name="image" size={18} stroke="#0F766E" />Tambah gambar ({gambar.length}/4)
        </button>
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
      </div>
    </form>
  )
}
