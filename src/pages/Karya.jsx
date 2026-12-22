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

const TAPIS = [['semua', 'Semua'], ['dibaca', 'Sedang dibaca'], ['disimpan', 'Disimpan'], ['selesai', 'Selesai'], ['ebook', 'Ebook']]

const GENRE_CIP = ['Semua', 'Cinta', 'Kekeluargaan', 'Seram', 'Thriller', 'Fantasi', 'Sejarah', 'Cerpen', 'Puisi', 'Fiksyen', 'Bukan fiksyen']

function KulitKecil({ s }) {
  return (
    <Link to={`/cerita/${s.id}`} className="kulit-mendatar">
      <Kulit buku={{ id: s.id, tajuk: s.tajuk, penulis: s.author?.nama ?? '', kulit_url: s.kulit_url }} lebar={108} />
      <span className="kulit-mendatar-tajuk">{s.tajuk}</span>
      <span className="kecil kelabu kulit-mendatar-meta"><Icon name="eye" size={13} />{ringkasNombor(s.bil_bacaan)} · {s.bil_bab} bab</span>
    </Link>
  )
}

function Baris({ tajuk, senarai }) {
  if (!senarai?.length) return null
  return (
    <section className="kad seksyen baris-teroka">
      <h2 className="seksyen-tajuk">{tajuk}</h2>
      <div className="rak-mendatar">{senarai.map((s) => <KulitKecil key={s.id} s={s} />)}</div>
    </section>
  )
}

function Teroka() {
  const { user } = useAuth()
  const [cari, setCari] = useState('')
  const [genre, setGenre] = useState('Semua')
  const [baris, setBaris] = useState(null)
  const [hasil, setHasil] = useState(null)
  const [sambung, setSambung] = useState(null)

  useEffect(() => {
    (async () => {
      const asas = () => supabase.from('stories').select(STORY_SELECT).neq('status', 'draf').gt('bil_bab', 0).limit(15)
      const [pop, baru, tamat] = await Promise.all([
        asas().order('bil_bacaan', { ascending: false }),
        asas().order('updated_at', { ascending: false }),
        asas().eq('status', 'tamat').order('bil_undi', { ascending: false }),
      ])
      setBaris({ pop: pop.data ?? [], baru: baru.data ?? [], tamat: tamat.data ?? [] })
      if (user) {
        const { data } = await supabase.from('library').select(`*, cerita:stories(${STORY_SELECT})`).eq('user_id', user.id)
          .not('bab_terakhir', 'is', null).eq('selesai', false).order('updated_at', { ascending: false }).limit(1).maybeSingle()
        setSambung(data?.cerita ? data : null)
      }
    })()
  }, [user?.id])

  // carian atau tapisan genre menggantikan baris-baris
  useEffect(() => {
    const t = cari.trim().replace(/[%,()]/g, '')
    if (t.length < 2 && genre === 'Semua') { setHasil(null); return }
    const id = setTimeout(async () => {
      setHasil(undefined)
      let q = supabase.from('stories').select(STORY_SELECT).neq('status', 'draf').gt('bil_bab', 0).order('bil_bacaan', { ascending: false }).limit(40)
      if (genre !== 'Semua') q = q.eq('genre', genre)
      if (t.length >= 2) {
        const tag = t.toLowerCase().replace(/[^a-z0-9_-]/g, '')
        q = q.or(`tajuk.ilike.%${t}%,sinopsis.ilike.%${t}%${tag ? `,tags.cs.{${tag}}` : ''}`)
      }
      const { data } = await q
      setHasil(data ?? [])
    }, t ? 300 : 0)
    return () => clearTimeout(id)
  }, [cari, genre])

  const kosong = baris && !baris.pop.length
  return (
    <>
      <div className="kad teroka-atas">
        <div className="input-cari"><Icon name="search" size={20} /><label className="sr" htmlFor="cari-karya">Cari karya</label>
          <input id="cari-karya" type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari tajuk, tema atau #tag" autoComplete="off" />
          {cari && <button className="ikon-btn kecil-btn" aria-label="Kosongkan carian" onClick={() => setCari('')}><Icon name="x" size={16} /></button>}
        </div>
        <div className="cip-baris kecil-pad" role="tablist" aria-label="Genre">
          {GENRE_CIP.map((g) => <button key={g} role="tab" aria-selected={genre === g} className={'cip' + (genre === g ? ' aktif' : '')} onClick={() => setGenre(g)}>{g}</button>)}
        </div>
      </div>

      {hasil !== null ? (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk">{cari.trim().length >= 2 ? `Hasil untuk “${cari.trim()}”` : genre}{genre !== 'Semua' && cari.trim().length >= 2 ? ` · ${genre}` : ''}</h2>
          {hasil === undefined ? <Memuat /> : hasil.length === 0
            ? <p className="kecil kelabu">Tiada karya ditemui. Cuba perkataan lain.</p>
            : hasil.map((s) => <KadCerita key={s.id} s={s} meta={`${s.author?.nama} · ${s.genre}`} kanan={<StatusCerita status={s.status} />} />)}
        </section>
      ) : baris === null ? <Memuat /> : (
        <>
          {sambung && (
            <Link to={`/cerita/${sambung.story_id}/bab/${Math.min(sambung.bab_terakhir + 1, sambung.cerita.bil_bab) || 1}`} className="kad sambung-ringkas">
              <Kulit buku={{ id: sambung.cerita.id, tajuk: sambung.cerita.tajuk, penulis: '', kulit_url: sambung.cerita.kulit_url }} lebar={44} />
              <span className="flex1"><span className="label-hijau blok">SAMBUNG MEMBACA</span><b>{sambung.cerita.tajuk}</b><span className="kecil kelabu"> · Bab {Math.min(sambung.bab_terakhir + 1, sambung.cerita.bil_bab)}</span></span>
              <Icon name="chev" size={18} stroke="#556B2F" />
            </Link>
          )}
          {kosong
            ? <Kosong ikon="bookopen" tajuk="Belum ada karya diterbitkan" teks="Jadilah penulis pertama di MyBookestra."><Link to="/karya?tab=tulis" className="btn btn-utama">Mula menulis</Link></Kosong>
            : <>
              <Baris tajuk="Popular" senarai={baris.pop} />
              <Baris tajuk="Baru dikemas kini" senarai={baris.baru} />
              <Baris tajuk="Tamat — baca sekaligus" senarai={baris.tamat} />
            </>}
        </>
      )}
    </>
  )
}

function Rak() {
  const { user } = useAuth()
  const [rak, setRak] = useState(null)
  const [tapis, setTapis] = useState('semua')
  const [ebook, setEbook] = useState([])

  useEffect(() => {
    (async () => {
      if (user) {
        supabase.from('ebook_access').select('listing_id, created_at, buku:listings(id, tajuk, penulis, kulit_url, ebook_halaman)').eq('user_id', user.id).order('created_at', { ascending: false })
          .then(async ({ data: e }) => {
            const { data: pr } = await supabase.from('ebook_progress').select('listing_id, halaman').eq('user_id', user.id)
            const m = Object.fromEntries((pr ?? []).map((x) => [x.listing_id, x.halaman]))
            setEbook((e ?? []).filter((x) => x.buku).map((x) => ({ ...x, halaman: m[x.listing_id] ?? 0 })))
          })
        const { data } = await supabase.from('library').select(`*, cerita:stories(${STORY_SELECT})`).eq('user_id', user.id).order('updated_at', { ascending: false }).limit(100)
        setRak((data ?? []).filter((r) => r.cerita))
      } else setRak([])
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
      {(rak.length > 0 || ebook.length > 0) && (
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
      {papar('ebook') && ebook.length > 0 && (
        <section className="kad seksyen"><h2 className="seksyen-tajuk">Ebook saya</h2>
          {ebook.map((x) => (
            <Link key={x.listing_id} to={`/ebook/${x.listing_id}`} className="baris-cerita">
              <Kulit buku={x.buku} lebar={58} />
              <span className="flex1 lajur">
                <b>{x.buku.tajuk}</b>
                <span className="kecil kelabu">{x.buku.penulis}{x.buku.ebook_halaman ? ` · ${x.halaman ? `Hal. ${x.halaman} / ${x.buku.ebook_halaman}` : `${x.buku.ebook_halaman} halaman`}` : ''}</span>
                {x.halaman > 0 && x.buku.ebook_halaman > 0 && <span className="bar-kecil" aria-hidden="true"><span style={{ width: `${Math.round((x.halaman / x.buku.ebook_halaman) * 100)}%` }} /></span>}
              </span>
              <span className="btn btn-garis btn-kecil">{x.halaman ? 'Sambung' : 'Baca'}</span>
            </Link>
          ))}
        </section>
      )}
      {tapis === 'semua' && ebook.length === 0 && (
        <section className="kad seksyen baris-mula">
          <span className="ikon-bulat"><Icon name="book" size={20} stroke="#556B2F" /></span>
          <div className="kecil"><b className="hitam" style={{ fontSize: 14 }}>Ebook saya</b><br /><span className="kelabu">Ebook yang anda beli di Kedai masuk ke sini secara automatik, dibaca terus dalam MyBookestra.</span></div>
          <Link to="/kedai?tab=ebook" className="btn btn-garis btn-kecil">Ke Kedai</Link>
        </section>
      )}
      {rak.length === 0 && ebook.length === 0 && <Kosong ikon="bookopen" tajuk="Rak anda masih kosong" teks="Karya yang anda baca atau simpan akan muncul di sini."><Link to="/karya" className="btn btn-utama">Teroka karya</Link></Kosong>}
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
  const tab = ['rak', 'tulis'].includes(qs.get('tab')) ? qs.get('tab') : 'teroka'
  return (
    <>
      <header className="topbar"><h1 className="topbar-tajuk besar">Karya</h1><div className="topbar-kanan"><Loceng /></div></header>
      <div className="suis-karya" role="tablist" aria-label="Bahagian Karya">
        {[['teroka', 'Teroka', 'compass'], ['rak', 'Rak', 'bookopen']].map(([v, t, i]) => (
          <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'aktif' : ''} onClick={() => setQs(v === 'teroka' ? {} : { tab: v }, { replace: true })}>
            <Icon name={i} size={17} />{t}
          </button>
        ))}
      </div>
      {tab === 'tulis' && <div className="tajuk-studio"><Icon name="edit" size={18} stroke="#556B2F" />Studio menulis</div>}
      {tab === 'teroka' ? <Teroka /> : tab === 'rak' ? <Rak /> : <Tulis />}
    </>
  )
}
