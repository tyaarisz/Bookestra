import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { rm } from '../lib/kedai'
import { STATUS_HANTAR, alamatSebaris } from '../lib/hantar'
import Kulit from '../components/Kulit'
import { TopBar, Memuat, Kosong } from '../components/ui'

const PILIH = 'id, buyer_id, seller_id, listing_id, jenis, kuantiti, amount_sen, pos_sen, status, status_hantar, ship_status, kurier, alamat, awb_no, awb_url, tracking_url, paid_at, dihantar_at, sampai_at, listing:listings(id, tajuk, penulis, kulit_url, jenis)'

function Status({ o }) {
  const [t, w] = STATUS_HANTAR[o.status_hantar] ?? ['—', 'kuning']
  return <span className={`tag-status ${w}`}>{t}</span>
}

function KadPesanan({ o, jualan, muat }) {
  const [sibuk, setSibuk] = useState(false)
  async function semak() {
    setSibuk(true)
    await supabase.functions.invoke('hantaran', { body: { aksi: 'semak', order_id: o.id } }).catch(() => {})
    setSibuk(false); muat()
  }
  const a = o.alamat
  return (
    <article className="kad seksyen kad-pesanan">
      <div className="baris-pesanan">
        <Link to={`/kedai/buku/${o.listing_id}`}><Kulit buku={o.listing} lebar={56} /></Link>
        <div className="flex1">
          <b>{o.listing?.tajuk}</b>
          <div className="kecil kelabu">{o.kuantiti} unit · {rm((o.amount_sen - o.pos_sen) / 100)} + pos {rm(o.pos_sen / 100)}</div>
          <div className="kecil kelabu">Dibayar {new Date(o.paid_at).toLocaleDateString('ms-MY')}{o.kurier?.kurier ? ` · ${o.kurier.kurier}` : ''}</div>
          <div className="kecil-jarak"><Status o={o} />{o.ship_status && o.status_hantar !== 'gagal_tempah' && <span className="kecil kelabu"> {o.ship_status}</span>}</div>
        </div>
      </div>
      {jualan && a && (
        <div className="kotak-bank kecil"><b>Hantar kepada:</b> {a.nama} · {a.telefon}<br />{alamatSebaris(a)}</div>
      )}
      {o.awb_no && <div className="kecil">No. penjejakan: <b>{o.awb_no}</b></div>}
      <div className="baris baris-balut">
        {jualan && o.awb_url && ['ditempah', 'dalam_hantaran'].includes(o.status_hantar) && <a href={o.awb_url} target="_blank" rel="noopener noreferrer" className="btn btn-utama btn-kecil">Cetak airway bill</a>}
        {o.tracking_url && <a href={o.tracking_url} target="_blank" rel="noopener noreferrer" className="btn btn-garis btn-kecil">Jejak bungkusan</a>}
        {['ditempah', 'dalam_hantaran'].includes(o.status_hantar) && <button className="btn btn-garis btn-kecil" disabled={sibuk} onClick={semak}>{sibuk ? 'Menyemak…' : 'Kemas kini status'}</button>}
      </div>
      {jualan && o.status_hantar === 'ditempah' && <p className="kecil kelabu">Cetak airway bill, tampal pada bungkusan dan sediakan untuk diambil oleh kurier.</p>}
      {o.status_hantar === 'gagal_tempah' && <p className="kecil kelabu">{jualan ? 'Tempahan kurier sedang diuruskan oleh pasukan MyBookestra. Airway bill akan muncul di sini.' : 'Pasukan MyBookestra sedang menguruskan penghantaran pesanan ini.'}</p>}
    </article>
  )
}

export default function Pesanan() {
  const { user } = useAuth()
  const [qs, setQs] = useSearchParams()
  const tab = qs.get('tab') === 'jualan' ? 'jualan' : 'belian'
  const [data, setData] = useState(null)
  const [penjual, setPenjual] = useState(false)

  async function muat() {
    if (!user) return
    const lajur = tab === 'jualan' ? 'seller_id' : 'buyer_id'
    const { data } = await supabase.from('orders').select(PILIH).eq(lajur, user.id).eq('jenis', 'fizikal').eq('status', 'dibayar').order('paid_at', { ascending: false }).limit(100)
    setData(data ?? [])
  }
  useEffect(() => { setData(null); muat() }, [user, tab]) // eslint-disable-line
  useEffect(() => { if (user) supabase.from('sellers').select('user_id').eq('user_id', user.id).maybeSingle().then(({ data }) => setPenjual(!!data)) }, [user])

  if (!user) return <Navigate to="/log-masuk" replace />
  const perluTindakan = tab === 'jualan' ? (data ?? []).filter((o) => o.status_hantar === 'ditempah').length : 0

  return (
    <>
      <TopBar tajuk="Pesanan" kembali />
      {penjual && (
        <div className="tab-baris" role="tablist">
          <button role="tab" aria-selected={tab === 'belian'} className={tab === 'belian' ? 'aktif' : ''} onClick={() => setQs({})}>Belian saya</button>
          <button role="tab" aria-selected={tab === 'jualan'} className={tab === 'jualan' ? 'aktif' : ''} onClick={() => setQs({ tab: 'jualan' })}>Jualan kedai</button>
        </div>
      )}
      {!data && <Memuat />}
      {perluTindakan > 0 && <p className="kotak-catatan seksyen-luar"><b>{perluTindakan} pesanan</b> menunggu untuk dibungkus dan diambil oleh kurier.</p>}
      {data?.length === 0 && <Kosong ikon="store" tajuk={tab === 'jualan' ? 'Belum ada jualan buku fizikal' : 'Belum ada pesanan'} teks={tab === 'jualan' ? 'Pesanan buku fizikal yang dibayar melalui MyBookestra akan muncul di sini.' : 'Buku fizikal yang anda beli melalui MyBookestra akan muncul di sini.'}>{tab === 'belian' && <Link to="/kedai" className="btn btn-utama">Ke Kedai</Link>}</Kosong>}
      {data?.map((o) => <KadPesanan key={o.id} o={o} jualan={tab === 'jualan'} muat={muat} />)}
    </>
  )
}
