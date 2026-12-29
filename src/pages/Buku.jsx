import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { LISTING_SELECT, rm, pautanWa } from '../lib/kedai'
import { terimaRef, ambilRef, pautanAffiliate } from '../lib/affiliate'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import { Avatar, TopBar, Memuat, Kosong, Bintang } from '../components/ui'

export default function Buku() {
  const { id } = useParams()
  const { user, profil } = useAuth()
  const nav = useNavigate()
  const [qs] = useSearchParams()
  const [disalin, setDisalin] = useState(false)
  const [b, setB] = useState(undefined)
  const [ulasan, setUlasan] = useState({ purata: 0, bil: 0 })
  const [disimpan, setDisimpan] = useState(false)
  const [akses, setAkses] = useState(false)
  const [beli, setBeli] = useState('')
  const [sudahAda, setSudahAda] = useState(null)

  useEffect(() => {
    supabase.from('listings').select(LISTING_SELECT).eq('id', id).maybeSingle().then(async ({ data }) => {
      setB(data ?? null)
      if (data) {
        const { data: u } = await supabase.from('posts').select('bintang').eq('jenis', 'ulasan').eq('dipadam', false).ilike('tajuk_buku', data.tajuk).limit(500)
        const n = (u ?? []).filter((r) => r.bintang)
        setUlasan({ bil: n.length, purata: n.length ? n.reduce((s, r) => s + r.bintang, 0) / n.length : 0 })
      }
    })
  }, [id])

  // pautan affiliate: rekod klik sekali, simpan rujukan 30 hari
  useEffect(() => {
    const ref = qs.get('ref')
    if (ref) terimaRef(id, ref.toLowerCase())
  }, [id]) // eslint-disable-line

  useEffect(() => {
    if (!user) return
    supabase.from('listing_saves').select('listing_id').eq('user_id', user.id).eq('listing_id', id).maybeSingle().then(({ data }) => setDisimpan(!!data))
    supabase.from('ebook_access').select('listing_id').eq('user_id', user.id).eq('listing_id', id).maybeSingle().then(({ data }) => setAkses(!!data))
    supabase.rpc('milik_karya_sama', { p_listing: id }).then(({ data }) => setSudahAda(data ?? null))
  }, [id, user?.id])

  async function togolSimpan() {
    if (!user) return nav('/log-masuk')
    const sedang = disimpan
    setDisimpan(!sedang)
    const { error } = sedang
      ? await supabase.from('listing_saves').delete().eq('user_id', user.id).eq('listing_id', id)
      : await supabase.from('listing_saves').insert({ user_id: user.id, listing_id: id })
    if (error) setDisimpan(sedang)
  }
  async function dapatkanEbook() {
    if (!user) return nav('/log-masuk')
    setBeli('sibuk')
    if (Number(b.harga) === 0) {
      const { error } = await supabase.rpc('dapatkan_ebook_percuma', { p_listing: id })
      if (error) { setBeli(''); return alert('Tidak berjaya: ' + error.message) }
      return nav(`/ebook/${id}`)
    }
    rekodMinat()
    const { data, error } = await supabase.functions.invoke('cipta-bil', { body: { listing_id: id, ref: ambilRef(id) } })
    if (data?.sudah_ada) return nav(`/ebook/${id}`)
    if (data?.url) { location.href = data.url; return }
    let kod = data?.kod, mesej = data?.ralat
    if (error?.context?.json) { const j = await error.context.json().catch(() => ({})); kod = j.kod; mesej = j.ralat }
    setBeli(kod === 'belum_aktif' ? 'belum' : '')
    if (kod !== 'belum_aktif') alert(mesej || 'Pembayaran tidak dapat dimulakan. Cuba lagi sebentar.')
  }
  function rekodMinat() {
    if (user && user.id !== b?.seller_id) supabase.from('listing_interest').upsert({ user_id: user.id, listing_id: id }, { onConflict: 'user_id,listing_id', ignoreDuplicates: true }).then(() => {})
  }

  if (b === undefined) return <><TopBar tajuk="" kembali /><Memuat /></>
  if (b === null) return <><TopBar tajuk="" kembali /><Kosong tajuk="Buku tidak ditemui" teks="Buku ini mungkin telah dikeluarkan dari kedai."><Link to="/kedai" className="btn btn-utama">Ke Kedai</Link></Kosong></>

  const milik = user?.id === b.seller_id
  const wa = pautanWa(b.kedai?.telefon, b)
  const salin = () => { navigator.clipboard?.writeText(location.href); alert('Pautan buku disalin.') }
  const ebook = b.jenis === 'ebook'
  const komisen = b.kedai?.affiliate_aktif && b.komisen_affiliate && Number(b.harga) > 0 && ebook ? b.komisen_affiliate : null
  async function kongsiAffiliate() {
    if (!user) return nav('/log-masuk')
    const url = pautanAffiliate(b.id, profil.username)
    if (navigator.share) { try { await navigator.share({ title: b.tajuk, text: `${b.tajuk} oleh ${b.penulis} di MyBookestra`, url }); return } catch { /* batal */ } }
    await navigator.clipboard?.writeText(url)
    setDisalin(true); setTimeout(() => setDisalin(false), 2500)
  }
  const spek = [['Kategori', b.kategori], ['Format', b.format], b.halaman && ['Halaman', b.halaman], ['Bahasa', 'Bahasa Melayu'], b.isbn && ['ISBN', b.isbn], !ebook && ['Stok', b.pra_tempah ? 'Pra-tempah' : b.stok > 0 ? `Tersedia (${b.stok})` : 'Habis']].filter(Boolean)

  return (
    <div className="ruang-input-bawah">
      <TopBar tajuk="" kembali kanan={<>
        {milik && <Link to={`/jual/sunting/${b.id}`} className="btn btn-garis btn-kecil">Sunting</Link>}
        <button className="ikon-btn" aria-label="Salin pautan buku" onClick={salin}><Icon name="send" size={20} /></button>
        <button className={'ikon-btn' + (disimpan ? ' disukai-ikon' : '')} aria-pressed={disimpan} aria-label={disimpan ? 'Buang dari simpanan' : 'Simpan buku'} onClick={togolSimpan}><Icon name="heart" size={21} fill={disimpan ? '#BE123C' : 'none'} stroke={disimpan ? '#BE123C' : 'currentColor'} /></button>
      </>} />
      <div className="buku-kulit-besar"><Kulit buku={b} lebar={170} /></div>
      <div className="kad buku-info">
        {b.dipadam_at ? <span className="tag-pratempah tag-sorok statik">Dikeluarkan oleh penjual · masih dalam Rak anda</span>
          : !b.aktif && <span className="tag-pratempah tag-sorok statik">Disorok daripada kedai</span>}
        {b.jenis === 'ebook' && <span className="tag-ebook statik">EBOOK</span>}
        {b.pra_tempah && <span className="tag-pratempah statik">PRA-TEMPAH{b.tarikh_hantar && ` · Hantar mulai ${new Date(b.tarikh_hantar).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' })}`}</span>}
        <h1 className="buku-tajuk">{b.tajuk}</h1>
        <div className="kelabu">oleh <b className="hitam">{b.penulis}</b></div>
        {ulasan.bil > 0 && <div className="baris kecil"><Bintang nilai={Math.round(ulasan.purata)} saiz={15} /><b>{ulasan.purata.toFixed(1)}</b><span className="kelabu">· {ulasan.bil} ulasan komuniti</span></div>}
        <div className="harga harga-besar">{rm(b.harga)}</div>
        {komisen && !milik && (
          <div className="kotak-affiliate">
            <span className="ikon-bulat kecil-ikon"><Icon name="megaphone" size={17} stroke="#556B2F" /></span>
            <div className="flex1 kecil"><b className="hitam">Kongsi & dapat {komisen}% komisen</b><br /><span className="kelabu">≈ {rm((Number(b.harga) * komisen) / 100)} bagi setiap jualan melalui pautan anda (30 hari).</span></div>
            <button className="btn btn-utama btn-kecil" onClick={kongsiAffiliate}>{disalin ? 'Disalin ✓' : 'Kongsi'}</button>
          </div>
        )}
        {komisen && milik && <p className="kecil kelabu"><Icon name="megaphone" size={13} stroke="#556B2F" /> Komisen affiliate {komisen}% aktif untuk buku ini.</p>}
        {b.kedai?.profil && (
          <div className="kotak-penjual">
            <Avatar profil={b.kedai.profil} size={44} />
            <div className="flex1"><b>{b.kedai.nama_kedai}</b><div><span className="lencana-penjual"><Icon name="shield" size={12} stroke="#556B2F" width={2.2} />Penjual disahkan</span></div></div>
            <Link to={`/kedai/${b.kedai.profil.username}`} className="btn btn-garis btn-kecil">Lihat kedai</Link>
          </div>
        )}
      </div>
      {b.sinopsis && <section className="kad seksyen"><h2 className="seksyen-tajuk">Tentang buku ini</h2><p className="teks-post">{b.sinopsis}</p></section>}
      <section className="kad seksyen spek">{spek.map(([k, v]) => <div key={k}><span className="kelabu">{k}</span><b>{v}</b></div>)}</section>
      {ebook ? (
        <section className="kad seksyen baris-mula">
          <span className="ikon-bulat"><Icon name="shield" size={20} stroke="#556B2F" /></span>
          <div className="kecil"><b className="hitam" style={{ fontSize: 14 }}>Ebook dilindungi</b><br /><span className="kelabu">Dibaca terus dalam MyBookestra selepas dibeli, tanpa fail untuk dimuat turun. Selepas bayaran disahkan, ebook masuk ke Rak anda secara automatik.{b.ebook_halaman ? ` ${b.ebook_halaman} halaman.` : ''}</span></div>
        </section>
      ) : (
        <section className="kad seksyen baris-mula">
          <span className="ikon-bulat"><Icon name="truck" size={20} stroke="#556B2F" /></span>
          <div className="kecil"><b className="hitam" style={{ fontSize: 14 }}>Penghantaran oleh penjual</b><br /><span className="kelabu">Kos, kaedah dan bayaran dipersetujui terus bersama penjual. MyBookestra tidak memproses bayaran.</span></div>
        </section>
      )}
      {(b.gambar ?? []).length > 0 && <section className="kad seksyen"><div className="pratonton-grid">{b.gambar.map((g, i) => <img key={i} src={g.url} alt={`Gambar ${i + 1}`} className="pratonton" />)}</div></section>}

      {ebook && !akses && sudahAda && !milik && (
        <div className="kotak-pendua seksyen-luar">
          <b>Anda sudah memiliki karya ini</b>
          <span className="kecil">Edisi lain karya yang sama daripada penjual ini sudah ada dalam Rak anda.</span>
          <Link to={`/ebook/${sudahAda}`} className="btn btn-utama btn-kecil">Baca dari Rak</Link>
        </div>
      )}
      {beli === 'belum' && <p className="kotak-catatan seksyen-luar">Pembayaran dalam talian akan dibuka tidak lama lagi. Simpan ebook ini (ikon hati) dan cuba semula nanti.</p>}
      {milik && ebook && (
        <div className="input-bawah bar-beli">
          {b.ebook_status === 'sedia'
            ? <Link to={`/ebook/${b.id}`} className="btn btn-garis flex1 btn-besar"><Icon name="eye" size={19} />Pratonton ebook saya</Link>
            : <Link to={`/jual/sunting/${b.id}`} className="btn btn-utama flex1 btn-besar"><Icon name="upload" size={19} stroke="#fff" />{b.ebook_status === 'memproses' ? 'Pemprosesan belum selesai, muat naik semula' : 'Muat naik PDF ebook'}</Link>}
        </div>
      )}
      {!milik && (
        <div className="input-bawah bar-beli">
          <button className="btn btn-garis btn-ikon-besar" aria-label="Kongsi pautan" onClick={salin}><Icon name="send" size={22} /></button>
          {ebook
            ? akses
              ? <Link to={`/ebook/${b.id}`} className="btn btn-utama flex1 btn-besar"><Icon name="bookopen" size={20} stroke="#fff" />Baca sekarang</Link>
              : b.ebook_status !== 'sedia'
              ? <button className="btn btn-utama flex1 btn-besar" disabled>Ebook sedang disediakan</button>
              : <button className="btn btn-utama flex1 btn-besar" disabled={beli === 'sibuk' || beli === 'belum'} onClick={dapatkanEbook}>{beli === 'sibuk' ? 'Sebentar…' : Number(b.harga) === 0 ? 'Dapatkan percuma' : `Beli ${rm(b.harga)}`}</button>
            : b.kedai?.boleh_hantar && b.berat_gram && (b.pra_tempah || (b.stok ?? 0) > 0)
            ? <>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-garis btn-ikon-besar" aria-label="Tanya penjual melalui WhatsApp" onClick={rekodMinat}><Icon name="phone" size={22} /></a>}
                <Link to={`/beli/${b.id}`} className="btn btn-utama flex1 btn-besar"><Icon name="store" size={20} stroke="#fff" />Beli {rm(b.harga)} + pos</Link>
              </>
            : wa
            ? <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-utama flex1 btn-besar" onClick={rekodMinat}><Icon name="phone" size={20} stroke="#fff" width={2} />Hubungi penjual (WhatsApp)</a>
            : <button className="btn btn-utama flex1 btn-besar" onClick={() => nav(`/kedai/${b.kedai?.profil?.username}`)}>Lihat kedai penjual</button>}
        </div>
      )}
    </div>
  )
}
