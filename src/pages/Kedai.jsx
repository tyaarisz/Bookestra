import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { KATEGORI, LISTING_SELECT, statusPenjual, rm } from '../lib/kedai'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import KadBuku from '../components/KadBuku'
import { Avatar, Lencana, Memuat, Kosong, Loceng } from '../components/ui'
import KedaiAffiliate from './KedaiAffiliate'

const TAB = [['teroka', 'Teroka'], ['fizikal', 'Buku Fizikal'], ['ebook', 'Ebook'], ['affiliate', 'Affiliate']]
const aktifSahaja = (d) => (d ?? []).filter((b) => b.kedai?.aktif)
const asas = () => supabase.from('listings').select(LISTING_SELECT).eq('aktif', true)

function KotakCari({ nilai, ubah, ph }) {
  return (
    <div className="input-cari"><Icon name="search" size={20} /><label className="sr" htmlFor="cari-buku">Cari buku</label>
      <input id="cari-buku" type="search" value={nilai} onChange={(e) => ubah(e.target.value)} placeholder={ph} autoComplete="off" />
      {nilai && <button className="ikon-btn kecil-btn" aria-label="Kosongkan carian" onClick={() => ubah('')}><Icon name="x" size={16} /></button>}
    </div>
  )
}

// Baris buku mendatar
function Rel({ tajuk, ikon, senarai }) {
  if (!senarai?.length) return null
  return (
    <section className="kad seksyen baris-teroka">
      <h2 className="seksyen-tajuk baris">{ikon && <Icon name={ikon} size={18} stroke="#556B2F" />}{tajuk}</h2>
      <div className="rak-mendatar">
        {senarai.map((b) => (
          <Link key={b.id} to={`/kedai/buku/${b.id}`} className="kulit-mendatar">
            <span className="kulit-bertag"><Kulit buku={b} lebar={108} />{b.jenis === 'ebook' && <span className="tag-mini">Ebook</span>}{b.pra_tempah && <span className="tag-mini tag-mini-pt">Pra-tempah</span>}</span>
            <span className="kulit-mendatar-tajuk">{b.tajuk}</span>
            <span className="harga kecil-harga">{rm(b.harga)}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

// Senarai bernombor (kedudukan)
function Kedudukan({ tajuk, senarai, mendatar }) {
  if (!senarai?.length) return null
  if (mendatar) {
    return (
      <section className="kad seksyen baris-teroka">
        <h2 className="seksyen-tajuk">{tajuk}</h2>
        <div className="rak-mendatar">
          {senarai.map((b, i) => (
            <Link key={b.id} to={`/kedai/buku/${b.id}`} className="kedudukan-kad">
              <span className="nombor-besar" aria-hidden="true">{i + 1}</span>
              <Kulit buku={b} lebar={92} />
              <span className="kulit-mendatar-tajuk">{b.tajuk}</span>
              <span className="harga kecil-harga">{rm(b.harga)}</span>
            </Link>
          ))}
        </div>
      </section>
    )
  }
  return (
    <section className="kad seksyen">
      <h2 className="seksyen-tajuk">{tajuk}</h2>
      <ol className="senarai-kedudukan">
        {senarai.map((b, i) => (
          <li key={b.id}>
            <Link to={`/kedai/buku/${b.id}`} className="baris-kedudukan">
              <span className="nombor" aria-hidden="true">{i + 1}</span>
              <Kulit buku={b} lebar={44} />
              <span className="flex1"><b>{b.tajuk}</b><span className="kecil kelabu blok">{b.penulis} · {b.kedai?.nama_kedai}</span></span>
              <span className="harga">{rm(b.harga)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Grid({ tajuk, buku, kosong }) {
  return (
    <section className="kad seksyen">
      <h2 className="seksyen-tajuk">{tajuk}</h2>
      {buku === null ? <Memuat /> : buku.length === 0 ? <p className="kecil kelabu">{kosong}</p>
        : <div className="grid-buku">{buku.map((b) => <KadBuku key={b.id} buku={b} />)}</div>}
    </section>
  )
}

function useCarian(cari, jenis, kategori = 'Semua') {
  const [hasil, setHasil] = useState(null)
  useEffect(() => {
    const t = cari.trim().replace(/[%,()]/g, '')
    if (t.length < 2 && kategori === 'Semua' && !jenis) { setHasil(null); return }
    const id = setTimeout(async () => {
      setHasil(undefined)
      let q = asas().order('bil_minat', { ascending: false }).order('created_at', { ascending: false }).limit(60)
      if (jenis) q = q.eq('jenis', jenis)
      if (kategori === 'Pra-tempah') q = q.eq('pra_tempah', true)
      else if (kategori !== 'Semua') q = q.eq('kategori', kategori)
      if (t.length >= 2) q = q.or(`tajuk.ilike.%${t}%,penulis.ilike.%${t}%`)
      const { data } = await q
      setHasil(aktifSahaja(data))
    }, cari ? 300 : 0)
    return () => clearTimeout(id)
  }, [cari, jenis, kategori])
  return hasil
}

function Teroka({ user, saya }) {
  const [cari, setCari] = useState('')
  const [d, setD] = useState(null)
  const [kedai, setKedai] = useState([])
  const hasil = useCarian(cari, null)

  useEffect(() => {
    (async () => {
      const [penerbit, pembaca, editor, topF, topE, sel] = await Promise.all([
        asas().eq('pilihan_penerbit', true).order('updated_at', { ascending: false }).limit(12),
        asas().gt('bil_simpan', 0).order('bil_simpan', { ascending: false }).limit(12),
        asas().eq('pilihan_editor', true).order('updated_at', { ascending: false }).limit(12),
        asas().eq('jenis', 'fizikal').order('bil_minat', { ascending: false }).order('created_at', { ascending: false }).limit(5),
        asas().eq('jenis', 'ebook').order('bil_minat', { ascending: false }).order('created_at', { ascending: false }).limit(5),
        supabase.from('sellers').select('user_id, nama_kedai, profil:profiles!sellers_user_id_fkey(id, username, nama, peranan, avatar_url, disahkan)').eq('aktif', true).limit(12),
      ])
      setD({ penerbit: aktifSahaja(penerbit.data), pembaca: aktifSahaja(pembaca.data), editor: aktifSahaja(editor.data), topF: aktifSahaja(topF.data), topE: aktifSahaja(topE.data) })
      setKedai(sel.data ?? [])
    })()
  }, [])

  const tiadaLangsung = d && !d.topF.length && !d.topE.length
  return (
    <>
      <div className="kad kedai-atas">
        <KotakCari nilai={cari} ubah={setCari} ph="Cari buku atau ebook" />
      </div>
      {hasil !== null ? <Grid tajuk={`Hasil untuk “${cari.trim()}”`} buku={hasil === undefined ? null : hasil} kosong="Tiada buku ditemui." /> : d === null ? <Memuat /> : (
        <>
          <Rel tajuk="Pilihan penerbit" ikon="megaphone" senarai={d.penerbit} />
          <Rel tajuk="Pilihan pembaca" ikon="heart" senarai={d.pembaca} />
          <Rel tajuk="Pilihan editor" ikon="star" senarai={d.editor} />
          <Kedudukan tajuk="5 buku paling diminati" senarai={d.topF} />
          <Kedudukan tajuk="5 ebook paling diminati" senarai={d.topE} />
          {tiadaLangsung && <Kosong ikon="store" tajuk="Kedai baru dibuka" teks="Buku daripada penulis & penerbit disahkan akan muncul di sini tidak lama lagi." />}
          {kedai.length > 0 && (
            <section className="kad seksyen">
              <h2 className="seksyen-tajuk">Kedai penjual</h2>
              <div className="baris-kedai">
                {kedai.map((k) => k.profil && (
                  <Link key={k.user_id} to={`/kedai/${k.profil.username}`} className="kad-kedai">
                    <Avatar profil={k.profil} size={48} link={false} />
                    <b>{k.nama_kedai}</b>
                    <Lencana peranan={k.profil.peranan} />
                  </Link>
                ))}
              </div>
            </section>
          )}
          {user && saya && !saya.penjual && (
            <Link to="/jual/mohon" className="kad ajak-jual">
              <span className="ajak-ikon"><Icon name="store" size={24} stroke="#556B2F" /></span>
              <span><b>Penulis atau penerbit?</b><br /><span className="kecil kelabu">{saya.permohonan?.status === 'menunggu' ? 'Permohonan anda sedang disemak.' : 'Mohon untuk menjual buku anda di sini.'}</span></span>
              <Icon name="chev" size={18} stroke="#5B6270" />
            </Link>
          )}
        </>
      )}
    </>
  )
}

function Katalog({ jenis }) {
  const [cari, setCari] = useState('')
  const [kategori, setKategori] = useState('Semua')
  const [top, setTop] = useState(null)
  const katalog = useCarian(cari, jenis, kategori)
  const nama = jenis === 'ebook' ? 'ebook' : 'buku'

  useEffect(() => {
    setTop(null)
    asas().eq('jenis', jenis).order('bil_minat', { ascending: false }).order('created_at', { ascending: false }).limit(10)
      .then(({ data }) => setTop(aktifSahaja(data)))
  }, [jenis])

  const menapis = cari.trim().length >= 2 || kategori !== 'Semua'
  return (
    <>
      <div className="kad kedai-atas">
        {jenis === 'ebook' && <p className="nota-ebook kecil"><Icon name="shield" size={16} stroke="#556B2F" />Ebook dibaca terus dalam MyBookestra dan tidak boleh dimuat turun, jadi karya penulis lebih terlindung.</p>}
        <KotakCari nilai={cari} ubah={setCari} ph={`Cari ${nama}`} />
        <div className="cip-baris kecil-pad" role="tablist" aria-label="Kategori">
          {['Semua', ...KATEGORI, ...(jenis === 'fizikal' ? ['Pra-tempah'] : [])].map((k) => (
            <button key={k} role="tab" aria-selected={kategori === k} className={'cip' + (kategori === k ? ' aktif' : '')} onClick={() => setKategori(k)}>{k}</button>
          ))}
        </div>
      </div>
      {!menapis && <Kedudukan tajuk={`10 ${nama} paling diminati`} senarai={top} mendatar />}
      <Grid tajuk={menapis ? 'Hasil' : `Katalog ${nama}`} buku={katalog === undefined ? null : katalog}
        kosong={menapis ? 'Tiada padanan. Cuba perkataan atau kategori lain.' : `Belum ada ${nama} dalam katalog.`} />
    </>
  )
}

export default function Kedai() {
  const { user, profil } = useAuth()
  const [qs, setQs] = useSearchParams()
  const tab = TAB.some(([v]) => v === qs.get('tab')) ? qs.get('tab') : 'teroka'
  const [saya, setSaya] = useState(null)
  useEffect(() => { statusPenjual(user?.id).then(setSaya) }, [user?.id])

  return (
    <>
      <header className="topbar"><h1 className="topbar-tajuk besar">Kedai</h1>
        <div className="topbar-kanan">{user && <Link to="/pesanan" className="btn-ikon" aria-label="Pesanan saya" title="Pesanan saya"><Icon name="store" size={22} /></Link>}{saya?.penjual?.aktif && <Link to="/jual/tambah" className="btn btn-utama btn-kecil"><Icon name="plus" size={16} stroke="#fff" width={2.4} />Tambah buku</Link>}<Loceng /></div>
      </header>
      <div className="suis-karya suis-empat" role="tablist" aria-label="Bahagian Kedai">
        {TAB.map(([v, t]) => (
          <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'aktif' : ''} onClick={() => setQs(v === 'teroka' ? {} : { tab: v }, { replace: true })}>{t}</button>
        ))}
      </div>
      {tab === 'teroka' && <Teroka user={user} saya={saya} />}
      {tab === 'fizikal' && <Katalog key="f" jenis="fizikal" />}
      {tab === 'ebook' && <Katalog key="e" jenis="ebook" />}
      {tab === 'affiliate' && <KedaiAffiliate user={user} saya={saya} profil={profil} />}
    </>
  )
}
