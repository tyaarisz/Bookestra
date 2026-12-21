import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { STORY_SELECT } from '../lib/karya'
import { ringkasNombor } from '../lib/utils'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import KadCerita, { StatusCerita } from '../components/KadCerita'
import { Loceng, Memuat, Kosong } from '../components/ui'

const TAPIS = [['semua', 'Semua'], ['dibaca', 'Sedang dibaca'], ['disimpan', 'Disimpan'], ['selesai', 'Selesai']]

function Rak() {
  const { user } = useAuth()
  const [rak, setRak] = useState(null)
  const [terkini, setTerkini] = useState(null)
  const [tapis, setTapis] = useState('semua')

  useEffect(() => {
    (async () => {
      if (user) {
        const { data } = await supabase.from('library').select(`*, cerita:stories(${STORY_SELECT})`).eq('user_id', user.id).order('updated_at', { ascending: false }).limit(100)
        setRak((data ?? []).filter((r) => r.cerita))
      } else setRak([])
      let q = supabase.from('stories').select(STORY_SELECT).neq('status', 'draf').gt('bil_bab', 0).order('updated_at', { ascending: false }).limit(12)
      if (user) q = q.neq('author_id', user.id)
      const { data: t } = await q
      setTerkini(t ?? [])
    })()
  }, [user?.id])

  if (rak === null) return <Memuat />
  const sambung = rak.find((r) => r.bab_terakhir && !r.selesai)
  const kumpulan = {
    dibaca: rak.filter((r) => r.bab_terakhir && !r.selesai),
    disimpan: rak.filter((r) => !r.bab_terakhir),
    selesai: rak.filter((r) => r.selesai),
  }
  const papar = (k) => tapis === 'semua' || tapis === k
  const kem = (r) => Math.round(((r.bab_terakhir ?? 0) / Math.max(1, r.cerita.bil_bab)) * 100)

  return (
    <>
      {sambung && (
        <div className="kad seksyen">
          <Link to={`/cerita/${sambung.story_id}/bab/${Math.min(sambung.bab_terakhir + (sambung.bab_terakhir < sambung.cerita.bil_bab ? 1 : 0), sambung.cerita.bil_bab) || 1}`} className="kad-sambung">
            <Kulit buku={{ id: sambung.cerita.id, tajuk: sambung.cerita.tajuk, penulis: sambung.cerita.author?.nama, kulit_url: sambung.cerita.kulit_url }} lebar={78} />
            <span className="flex1 lajur">
              <span className="label-hijau">SAMBUNG MEMBACA</span>
              <b className="tajuk-sambung">{sambung.cerita.tajuk}</b>
              <span className="kecil kelabu">Bab {sambung.bab_terakhir} daripada {sambung.cerita.bil_bab} · {sambung.cerita.author?.nama}</span>
              <span className="bar-kecil" aria-hidden="true"><span style={{ width: `${kem(sambung)}%` }} /></span>
              <span className="btn btn-utama btn-kecil mula"><Icon name="bookopen" size={16} stroke="#fff" width={2} />{sambung.bab_terakhir < sambung.cerita.bil_bab ? `Teruskan Bab ${sambung.bab_terakhir + 1}` : `Baca semula Bab ${sambung.bab_terakhir}`}</span>
            </span>
          </Link>
        </div>
      )}
      {rak.length > 0 && (
        <div className="cip-baris" role="tablist" aria-label="Tapis rak">
          {TAPIS.map(([v, t]) => <button key={v} role="tab" aria-selected={tapis === v} className={'cip' + (tapis === v ? ' aktif' : '')} onClick={() => setTapis(v)}>{t}</button>)}
        </div>
      )}
      {papar('dibaca') && kumpulan.dibaca.length > 0 && <section className="kad seksyen"><h2 className="seksyen-tajuk">Sedang dibaca</h2>
        {kumpulan.dibaca.map((r) => <KadCerita key={r.story_id} s={r.cerita} meta={`Bab ${r.bab_terakhir} / ${r.cerita.bil_bab} · ${r.cerita.author?.nama}`} kemajuan={kem(r)} />)}</section>}
      {papar('disimpan') && kumpulan.disimpan.length > 0 && <section className="kad seksyen"><h2 className="seksyen-tajuk">Disimpan untuk dibaca</h2>
        {kumpulan.disimpan.map((r) => <KadCerita key={r.story_id} s={r.cerita} />)}</section>}
      {papar('selesai') && kumpulan.selesai.length > 0 && <section className="kad seksyen"><h2 className="seksyen-tajuk">Selesai dibaca</h2>
        {kumpulan.selesai.map((r) => <KadCerita key={r.story_id} s={r.cerita} />)}</section>}
      {tapis === 'semua' && (
        <section className="kad seksyen baris-mula">
          <span className="ikon-bulat"><Icon name="book" size={20} stroke="#0F766E" /></span>
          <div className="kecil"><b className="hitam" style={{ fontSize: 14 }}>Ebook saya — akan datang</b><br /><span className="kelabu">Ebook yang dibeli akan dibaca terus di sini, dilindungi dan tidak boleh dimuat turun.</span></div>
        </section>
      )}
      {tapis === 'semua' && (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk">{rak.length ? 'Cerita terkini' : 'Mula membaca'}</h2>
          {terkini === null ? <Memuat /> : terkini.length === 0
            ? <p className="kecil kelabu">Belum ada cerita diterbitkan. Jadilah penulis pertama!</p>
            : terkini.map((s) => <KadCerita key={s.id} s={s} meta={`${s.author?.nama} · ${s.genre}`} kanan={<StatusCerita status={s.status} />} />)}
        </section>
      )}
    </>
  )
}

function Tulis() {
  const { user, profil } = useAuth()
  const [cerita, setCerita] = useState(null)
  useEffect(() => {
    if (!user) return
    supabase.from('stories').select(STORY_SELECT + ', bab:chapters(status)').eq('author_id', user.id).order('updated_at', { ascending: false }).then(({ data }) => setCerita(data ?? []))
  }, [user?.id])
  if (!user) return <Kosong ikon="edit" tajuk="Log masuk untuk menulis" teks="Tulis cerita bersiri, cerpen atau puisi dan kongsi dengan pembaca."><Link to="/log-masuk" className="btn btn-utama">Log masuk</Link></Kosong>
  if (cerita === null) return <Memuat />
  const jumlah = (k) => cerita.reduce((a, s) => a + (s[k] ?? 0), 0)
  return (
    <>
      <div className="kad seksyen">
        <Link to="/tulis/cerita/baru" className="btn btn-utama btn-penuh btn-besar"><Icon name="plus" size={20} stroke="#fff" width={2.4} />Mula karya baru</Link>
        <div className="grid-statistik">
          {[[ringkasNombor(jumlah('bil_bacaan')), 'Bacaan'], [ringkasNombor(jumlah('bil_undi')), 'Undi'], [ringkasNombor(profil?.bil_pengikut ?? 0), 'Pengikut']].map(([v, k]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}
        </div>
      </div>
      <section className="kad seksyen">
        <h2 className="seksyen-tajuk">Karya saya</h2>
        {cerita.length === 0 && <p className="kecil kelabu">Belum ada karya. Tekan “Mula karya baru” untuk bab pertama anda.</p>}
        {cerita.map((s) => {
          const draf = (s.bab ?? []).filter((b) => b.status === 'draf').length
          return <KadCerita key={s.id} s={s} ke={`/tulis/cerita/${s.id}`} kanan={<StatusCerita status={s.status} />}
            meta={`${s.bil_bab} bab diterbitkan${draf ? ` · ${draf} draf` : ''}`} />
        })}
      </section>
      <section className="kad seksyen baris-mula">
        <span className="ikon-bulat" style={{ background: '#FDF1E4' }}><Icon name="store" size={20} stroke="#A1490B" /></span>
        <div className="kecil"><b className="hitam" style={{ fontSize: 14 }}>Siap untuk dibukukan?</b><br /><span className="kelabu">Karya yang tamat boleh dijual di Kedai (untuk penjual diluluskan) atau dihantar kepada penerbit yang menerima manuskrip.</span></div>
      </section>
    </>
  )
}

export default function Karya() {
  const [qs, setQs] = useSearchParams()
  const tab = qs.get('tab') === 'tulis' ? 'tulis' : 'rak'
  return (
    <>
      <header className="topbar"><h1 className="topbar-tajuk besar">Karya</h1><div className="topbar-kanan"><Loceng /></div></header>
      <div className="tab-baris" role="tablist">
        {[['rak', 'Rak', 'bookopen'], ['tulis', 'Tulis', 'edit']].map(([v, t, i]) => (
          <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'aktif' : ''} onClick={() => setQs(v === 'rak' ? {} : { tab: v }, { replace: true })}>
            <Icon name={i} size={18} />{t}
          </button>
        ))}
      </div>
      {tab === 'rak' ? <Rak /> : <Tulis />}
    </>
  )
}
