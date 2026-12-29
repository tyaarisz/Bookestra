import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Icon from '../components/Icon'
import { Memuat } from '../components/ui'

// Halaman selepas pembeli kembali dari Billplz
export default function Bayaran() {
  const { id } = useParams()
  const [qs] = useSearchParams()
  const [o, setO] = useState(null)
  const [cuba, setCuba] = useState(0)

  useEffect(() => {
    // sahkan parameter redirect Billplz di pelayan (tandatangan disemak di sana)
    const params = {}
    for (const [k, v] of qs.entries()) if (k.startsWith('billplz[')) params[k] = v
    if (Object.keys(params).length) supabase.functions.invoke('billplz-callback', { body: { params } }).catch(() => {})
  }, []) // eslint-disable-line

  useEffect(() => {
    let henti = false
    const semak = async () => {
      const { data } = await supabase.from('orders').select('id, status, jenis, listing_id, amount_sen, listing:listings(tajuk)').eq('id', id).maybeSingle()
      if (henti) return
      setO(data ?? false)
      if (data?.status === 'menunggu' && cuba < 20) setTimeout(() => setCuba((c) => c + 1), 2500)
    }
    semak()
    return () => { henti = true }
  }, [id, cuba])

  if (o === null) return <div className="kad seksyen tengah-isi"><Memuat teks="Menyemak bayaran…" /></div>
  if (o === false) return <div className="kad seksyen tengah-isi"><h2>Pesanan tidak ditemui</h2><Link to="/kedai" className="btn btn-utama">Ke Kedai</Link></div>
  const ok = o.status === 'dibayar'
  const fizikal = o.jenis === 'fizikal'
  return (
    <div className="kad seksyen tengah-isi bayaran">
      <span className="ikon-besar" style={{ background: ok ? '#EFF2E4' : o.status === 'menunggu' ? '#FDF1E4' : '#FDECEC' }}>
        <Icon name={ok ? 'check' : o.status === 'menunggu' ? 'store' : 'x'} size={30} stroke={ok ? '#556B2F' : o.status === 'menunggu' ? '#A1490B' : '#BE123C'} width={2.4} />
      </span>
      <h2>{ok ? 'Bayaran berjaya!' : o.status === 'menunggu' ? 'Menunggu pengesahan bayaran…' : 'Bayaran tidak berjaya'}</h2>
      <p className="kelabu">{ok ? (fizikal ? `Pesanan “${o.listing?.tajuk}” diterima. Penjual akan membungkus buku dan kurier akan mengambilnya. Anda boleh menjejak penghantaran di halaman Pesanan.` : `“${o.listing?.tajuk}” kini dalam Rak anda dan boleh dibaca bila-bila masa.`) : o.status === 'menunggu' ? 'Ini biasanya mengambil beberapa saat. Halaman ini akan dikemas kini sendiri.' : 'Tiada caj dikenakan untuk bayaran yang gagal. Anda boleh cuba sekali lagi.'}</p>
      {ok && fizikal && <Link to="/pesanan" className="btn btn-utama btn-besar">Lihat pesanan saya</Link>}
      {ok && !fizikal && <Link to={`/ebook/${o.listing_id}`} className="btn btn-utama btn-besar"><Icon name="bookopen" size={18} stroke="#fff" />Baca sekarang</Link>}
      {!ok && o.status !== 'menunggu' && <Link to={`/kedai/buku/${o.listing_id}`} className="btn btn-utama">Cuba lagi</Link>}
      {fizikal ? <Link to="/kedai" className="btn btn-garis">Kembali ke Kedai</Link> : <Link to="/karya?tab=rak" className="btn btn-garis">Ke Rak saya</Link>}
    </div>
  )
}
