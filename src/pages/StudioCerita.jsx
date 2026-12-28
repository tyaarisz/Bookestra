import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate, Navigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { GENRE, labelBab, labelBabBaru } from '../lib/karya'
import { muatNaikGambar, masaLalu } from '../lib/utils'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import { StatusCerita } from '../components/KadCerita'
import { TopBar, Memuat, Kosong } from '../components/ui'

export default function StudioCerita() {
  const { id } = useParams()
  const baru = id === 'baru'
  const { user } = useAuth()
  const nav = useNavigate()
  const [s, setS] = useState(baru ? { tajuk: '', sinopsis: '', genre: 'Fiksyen', tags: '', status: 'draf', jadual: '', kulit_url: null } : null)
  const [bab, setBab] = useState([])
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const [tersimpan, setTersimpan] = useState(false)
  const kulitRef = useRef()

  useEffect(() => {
    if (baru || !user) return
    supabase.from('stories').select('*').eq('id', id).maybeSingle().then(({ data }) => setS(data ? { ...data, tags: (data.tags ?? []).join(', '), sinopsis: data.sinopsis ?? '', jadual: data.jadual ?? '' } : false))
    supabase.from('chapters').select('id, no, tajuk, label, status, bil_perkataan, updated_at, bil_undi, bil_komen').eq('story_id', id).order('no').then(({ data }) => setBab(data ?? []))
  }, [id, user?.id]) // eslint-disable-line

  if (!user) return <Navigate to="/log-masuk" replace />
  if (s === null) return <><TopBar tajuk="Karya" kembali /><Memuat /></>
  if (s === false || (!baru && s.author_id !== user.id)) return <><TopBar tajuk="Karya" kembali /><Kosong tajuk="Karya tidak ditemui" /></>

  const set = (k) => (e) => { setS({ ...s, [k]: e.target.value }); setTersimpan(false) }

  async function kulit(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    setSibuk(true); setRalat('')
    try { const { url } = await muatNaikGambar('covers', user.id, f, 900); setS((x) => ({ ...x, kulit_url: url })); setTersimpan(false) }
    catch (err) { setRalat('Kulit gagal dimuat naik: ' + err.message) }
    setSibuk(false)
  }

  async function simpan(e) {
    e?.preventDefault(); setRalat('')
    if (s.status !== 'draf' && !bab.some((b) => b.status === 'terbit') && !baru) {
      if (!confirm('Belum ada bab diterbitkan. Cerita akan kelihatan tetapi kosong. Teruskan?')) return
    }
    setSibuk(true)
    const data = {
      tajuk: s.tajuk.trim() || 'Tanpa tajuk', sinopsis: s.sinopsis.trim() || null, genre: s.genre,
      tags: s.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 8),
      status: s.status, jadual: s.jadual.trim() || null, kulit_url: s.kulit_url,
    }
    const r = baru
      ? await supabase.from('stories').insert({ ...data, author_id: user.id }).select('id').single()
      : await supabase.from('stories').update(data).eq('id', id).select('id').single()
    setSibuk(false)
    if (r.error) return setRalat('Tidak berjaya disimpan: ' + r.error.message)
    if (baru) {
      // terus buka editor bab pertama
      const { data: c } = await supabase.from('chapters').insert({ story_id: r.data.id, no: 1 }).select('id').single()
      return nav(c ? `/tulis/cerita/${r.data.id}/bab/${c.id}` : `/tulis/cerita/${r.data.id}`, { replace: true })
    }
    setTersimpan(true)
  }

  async function babBaru() {
    const no = (bab.reduce((m, b) => Math.max(m, b.no), 0) || 0) + 1
    const { data, error } = await supabase.from('chapters').insert({ story_id: id, no, label: labelBabBaru(bab) }).select('id').single()
    if (error) return alert('Tidak berjaya: ' + error.message)
    nav(`/tulis/cerita/${id}/bab/${data.id}`)
  }

  async function padam() {
    if (!confirm(`Padam "${s.tajuk}" bersama semua bab, undi dan komennya? Tindakan ini tidak boleh diundur.`)) return
    const { error } = await supabase.from('stories').delete().eq('id', id)
    if (error) return alert('Tidak berjaya memadam.')
    nav('/karya?tab=tulis', { replace: true })
  }

  return (
    <form onSubmit={simpan}>
      <TopBar tajuk={baru ? 'Karya baru' : 'Butiran karya'} kembali kanan={<>
        {!baru && <Link to={`/cerita/${id}`} className="btn btn-garis btn-kecil">Lihat</Link>}
        <button className="btn btn-utama btn-kecil" disabled={sibuk}>{sibuk ? 'Menyimpan…' : baru ? 'Seterusnya' : tersimpan ? 'Disimpan ✓' : 'Simpan'}</button>
      </>} />
      <div className="kad seksyen borang">
        <div className="baris-mula">
          <button type="button" className="slot-kulit" onClick={() => kulitRef.current.click()} aria-label="Muat naik kulit cerita">
            {s.kulit_url ? <Kulit buku={{ id: id ?? 'x', tajuk: s.tajuk, penulis: '', kulit_url: s.kulit_url }} lebar={116} /> : <><Icon name="upload" size={24} />Kulit cerita<span className="kecil">Pilihan</span></>}
          </button>
          <input ref={kulitRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={kulit} />
          <div className="flex1 lajur">
            <label>Tajuk<input required maxLength={150} value={s.tajuk} onChange={set('tajuk')} placeholder="Tajuk karya anda" /></label>
            <label>Genre<select value={s.genre} onChange={set('genre')}>{GENRE.map((g) => <option key={g}>{g}</option>)}</select></label>
          </div>
        </div>
        <label>Sinopsis<textarea rows={4} maxLength={3000} value={s.sinopsis} onChange={set('sinopsis')} placeholder="Apa yang akan pembaca temui dalam karya ini?" /></label>
        <label>Tag (pilihan)<input value={s.tags} onChange={set('tags')} placeholder="cth. hujan, kampung, keluarga" /><span className="kecil kelabu">Pisahkan dengan koma, maksimum 8.</span></label>
        {!baru && (
          <fieldset className="pilih-peranan tiga">
            <legend>Status</legend>
            {[['draf', 'Draf', 'Hanya anda'], ['bersiri', 'Bersiri', 'Masih ditulis'], ['tamat', 'Tamat', 'Sudah lengkap']].map(([v, t, k]) => (
              <label key={v} className={'pilihan' + (s.status === v ? ' dipilih' : '')}><input type="radio" name="status" value={v} checked={s.status === v} onChange={set('status')} /><b>{t}</b><span className="kecil kelabu">{k}</span></label>
            ))}
          </fieldset>
        )}
        {!baru && s.status === 'bersiri' && <label>Jadual (pilihan)<input maxLength={80} value={s.jadual} onChange={set('jadual')} placeholder="cth. Bab baharu setiap Isnin" /></label>}
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
        {baru && <p className="kecil kelabu">Seterusnya anda akan terus menulis Bab 1. Karya kekal draf (hanya anda boleh lihat) sehingga anda menerbitkannya.</p>}
      </div>

      {!baru && (
        <section className="kad seksyen">
          <div className="baris"><h2 className="seksyen-tajuk flex1">Bab ({bab.length})</h2><button type="button" className="btn btn-utama btn-kecil" onClick={babBaru}><Icon name="plus" size={16} stroke="#fff" width={2.4} />Bab baru</button></div>
          {bab.length === 0 && <p className="kecil kelabu">Belum ada bab.</p>}
          {bab.map((c) => (
            <Link key={c.id} to={`/tulis/cerita/${id}/bab/${c.id}`} className="baris-bab">
              <span className="flex1"><span className="kecil kelabu blok">{labelBab(c)} · {c.bil_perkataan.toLocaleString('ms-MY')} patah perkataan · {masaLalu(c.updated_at)}</span><b>{c.tajuk || labelBab(c)}</b></span>
              {c.status === 'draf' ? <StatusCerita status="draf" /> : <span className="kecil kelabu">{c.bil_undi} undi · {c.bil_komen} komen</span>}
              <Icon name="edit" size={16} stroke="#5B6270" />
            </Link>
          ))}
          {s.status === 'draf' && bab.some((b) => b.status === 'terbit') && <p className="kotak-catatan">Karya ini masih <b>Draf</b>, jadi bab yang diterbitkan belum kelihatan kepada pembaca. Tukar status kepada <b>Bersiri</b> atau <b>Tamat</b> dan simpan.</p>}
          <button type="button" className="pautan bahaya kecil" onClick={padam}><Icon name="trash" size={16} />Padam karya ini</button>
        </section>
      )}
    </form>
  )
}
