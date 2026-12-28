import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { rm } from '../lib/kedai'
import { pautanAffiliate, senKeRm, TEMPOH_HARI, KADAR_MIN, KADAR_MAKS } from '../lib/affiliate'
import { masaLalu, mesejRalat } from '../lib/utils'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import { Memuat } from '../components/ui'

const PILIH_BUKU = 'id, tajuk, penulis, harga, kulit_url, jenis, komisen_affiliate, kedai:sellers!listings_seller_id_fkey!inner(user_id, nama_kedai, affiliate_aktif)'

function Pendapatan() {
  const [r, setR] = useState(null)
  useEffect(() => { supabase.rpc('affiliate_ringkasan').then(({ data }) => setR(data ?? {})) }, [])
  if (!r) return <section className="kad seksyen"><Memuat /></section>
  return (
    <section className="kad seksyen">
      <h2 className="seksyen-tajuk">Pendapatan affiliate saya</h2>
      <div className="aff-statistik">
        <div><b>{r.klik ?? 0}</b><span>Klik ({TEMPOH_HARI} hari)</span></div>
        <div><b>{r.jualan ?? 0}</b><span>Jualan</span></div>
        <div><b>{senKeRm(r.menunggu_sen)}</b><span>Belum dibayar</span></div>
        <div><b>{senKeRm(r.dibayar_sen)}</b><span>Telah dibayar</span></div>
      </div>
      {r.terkini?.length > 0 && (
        <div className="aff-senarai">
          {r.terkini.map((x, i) => (
            <Link key={i} to={`/kedai/buku/${x.listing_id}`} className="baris aff-baris">
              <span className="flex1"><b className="hitam">{x.tajuk}</b><span className="kecil kelabu blok">{masaLalu(x.paid_at)} · {x.affiliate_kadar}%</span></span>
              <span className="lajur kanan-teks"><b>{senKeRm(x.affiliate_sen)}</b><span className={'kecil ' + (x.affiliate_dibayar_at ? 'hijau' : 'kelabu')}>{x.affiliate_dibayar_at ? 'Dibayar' : 'Menunggu'}</span></span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

function UntukPenjual({ saya, user }) {
  const [mohon, setMohon] = useState(undefined)
  const [sebab, setSebab] = useState('')
  const [buka, setBuka] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const p = saya.penjual
  useEffect(() => {
    supabase.from('affiliate_applications').select('*').eq('seller_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle().then(({ data }) => setMohon(data ?? null))
  }, [user.id])
  async function hantar() {
    setSibuk(true)
    const { data, error } = await supabase.from('affiliate_applications').insert({ seller_id: user.id, sebab: sebab.trim() }).select('*').single()
    setSibuk(false)
    if (error) return alert(mesejRalat(error))
    setMohon(data); setBuka(false)
  }
  return (
    <section className="kad seksyen kotak-sah">
      <h2 className="seksyen-tajuk baris"><Icon name="store" size={18} stroke="#556B2F" />Untuk penjual</h2>
      {p.affiliate_aktif ? (
        <>
          <p className="kecil">Kedai anda <b className="hijau">dalam program affiliate</b>. Tetapkan kadar komisen ({KADAR_MIN}–{KADAR_MAKS}%) untuk setiap ebook di borang sunting buku. Komisen diambil daripada bahagian anda, hanya bila ada jualan melalui pautan affiliate.</p>
          <Link to={`/kedai/${saya.username}`} className="btn btn-garis btn-kecil">Ke kedai saya</Link>
        </>
      ) : mohon === undefined ? null : mohon?.status === 'menunggu' ? (
        <p className="kecil">Permohonan anda untuk sertai program affiliate sedang disemak oleh pasukan MyBookestra.</p>
      ) : buka ? (
        <div className="lajur" style={{ width: '100%', gap: 8 }}>
          <label className="medan">Kenapa anda mahu sertai program affiliate?<textarea rows={3} maxLength={1000} value={sebab} onChange={(e) => setSebab(e.target.value)} placeholder="cth. Saya ada 5 ebook dan mahu pembaca bantu promosikannya…" /></label>
          <div className="baris"><button className="btn btn-utama btn-kecil" disabled={sibuk || sebab.trim().length < 10} onClick={hantar}>{sibuk ? 'Menghantar…' : 'Hantar permohonan'}</button><button className="btn btn-garis btn-kecil" onClick={() => setBuka(false)}>Batal</button></div>
        </div>
      ) : (
        <>
          {mohon?.status === 'ditolak' && <p className="kecil ralat">Permohonan lepas tidak diluluskan{mohon.catatan_admin ? `: ${mohon.catatan_admin}` : '.'}</p>}
          <p className="kecil kelabu">Biar pembaca dan pempengaruh promosikan buku anda. Anda tetapkan kadar komisen sendiri, dan hanya bayar bila ada jualan.</p>
          <button className="btn btn-utama btn-kecil" onClick={() => setBuka(true)}>Mohon sertai program</button>
        </>
      )}
    </section>
  )
}

export default function KedaiAffiliate({ user, saya, profil }) {
  const [buku, setBuku] = useState(null)
  const [disalin, setDisalin] = useState(null)
  useEffect(() => {
    supabase.from('listings').select(PILIH_BUKU).eq('aktif', true).eq('jenis', 'ebook').eq('ebook_status', 'sedia')
      .not('komisen_affiliate', 'is', null).gt('harga', 0).eq('kedai.affiliate_aktif', true)
      .order('komisen_affiliate', { ascending: false }).limit(60)
      .then(({ data }) => setBuku(data ?? []))
  }, [])

  async function salin(b) {
    const url = pautanAffiliate(b.id, profil.username)
    if (navigator.share) { try { await navigator.share({ title: b.tajuk, url }); return } catch { /* batal */ } }
    await navigator.clipboard?.writeText(url)
    setDisalin(b.id); setTimeout(() => setDisalin(null), 2500)
  }

  return (
    <>
      <section className="kad seksyen aff-hero">
        <span className="ikon-bulat"><Icon name="megaphone" size={22} stroke="#556B2F" /></span>
        <h2>Promosikan buku, dapat komisen</h2>
        <ol className="aff-langkah">
          <li><b>Pilih buku</b> yang ada komisen di bawah.</li>
          <li><b>Kongsi pautan anda</b> di WhatsApp, Facebook, TikTok atau blog.</li>
          <li><b>Dapat komisen</b> bila pembeli membeli dalam {TEMPOH_HARI} hari selepas klik pautan anda.</li>
        </ol>
        {!user && <Link to="/log-masuk" className="btn btn-utama">Log masuk untuk mula</Link>}
      </section>

      {user && <Pendapatan />}
      {user && saya?.penjual?.aktif && <UntukPenjual saya={{ ...saya, username: profil?.username }} user={user} />}

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk">Buku dengan komisen</h2>
        {buku === null ? <Memuat /> : buku.length === 0 ? (
          <p className="kecil kelabu">Belum ada buku dengan komisen affiliate. Penjual yang menyertai program akan menyenaraikan buku mereka di sini.</p>
        ) : buku.map((b) => (
          <div key={b.id} className="baris aff-buku">
            <Link to={`/kedai/buku/${b.id}`}><Kulit buku={b} lebar={52} /></Link>
            <Link to={`/kedai/buku/${b.id}`} className="flex1 lajur hitam">
              <b>{b.tajuk}</b>
              <span className="kecil kelabu">{b.penulis} · {rm(b.harga)}</span>
              <span className="kecil hijau tebal">Komisen {b.komisen_affiliate}% ≈ {rm((Number(b.harga) * b.komisen_affiliate) / 100)}</span>
            </Link>
            {user && user.id !== b.kedai?.user_id && <button className="btn btn-garis btn-kecil" onClick={() => salin(b)}>{disalin === b.id ? 'Disalin ✓' : 'Pautan'}</button>}
          </div>
        ))}
      </section>
      <p className="kecil kelabu tengah seksyen-luar">Komisen dibayar oleh MyBookestra secara berkala selepas jualan disahkan. Pembelian sendiri dan pautan untuk buku sendiri tidak dikira.</p>
    </>
  )
}
