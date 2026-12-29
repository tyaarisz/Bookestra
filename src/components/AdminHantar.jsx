import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { mesejRalat } from '../lib/utils'
import { rm } from '../lib/kedai'
import { STATUS_HANTAR, alamatSebaris } from '../lib/hantar'
import { Memuat } from './ui'

const PILIH = 'id, kuantiti, amount_sen, pos_sen, status_hantar, ship_status, tempah_ralat, kurier, alamat, awb_no, awb_url, ep_order_no, paid_at, caj_lebihan_sen, caj_lebihan_nota, payout_id, listing:listings(tajuk, berat_gram), kedai:profiles!orders_seller_id_fkey(nama_kedai:nama, username)'

export default function AdminHantar() {
  const [data, setData] = useState(null)
  const [sibuk, setSibuk] = useState('')
  const [lebih, setLebih] = useState({})

  async function muat() {
    const { data, error } = await supabase.from('orders').select(PILIH).eq('jenis', 'fizikal').eq('status', 'dibayar').order('paid_at', { ascending: false }).limit(100)
    if (error) alert(mesejRalat(error))
    setData(data ?? [])
  }
  useEffect(() => { muat() }, [])

  async function panggil(body, k) {
    setSibuk(k)
    const { data: d, error } = await supabase.functions.invoke('hantaran', { body })
    setSibuk('')
    const msg = d?.ralat || (error && (await error.context?.json?.().catch(() => null))?.ralat)
    if (error || d?.ralat) alert(msg || 'Gagal')
    muat()
  }
  async function simpanLebih(o) {
    const v = lebih[o.id] ?? {}
    const sen = Math.round(Number(String(v.rm ?? '').replace(',', '.')) * 100)
    if (!(sen >= 0)) return alert('Jumlah tidak sah')
    const { error } = await supabase.rpc('admin_caj_lebihan', { p_order: o.id, p_sen: sen, p_nota: v.nota ?? '' })
    if (error) return alert(mesejRalat(error))
    setLebih({ ...lebih, [o.id]: undefined }); muat()
  }

  if (!data) return <Memuat />
  const gagal = data.filter((o) => ['gagal_tempah', 'menunggu_tempah'].includes(o.status_hantar))
  return (
    <>
      <section className="kad seksyen">
        <div className="baris baris-balut">
          <button className="btn btn-garis btn-kecil" disabled={sibuk === 'semua'} onClick={() => panggil({ aksi: 'semak_semua' }, 'semua')}>{sibuk === 'semua' ? 'Menyemak…' : 'Kemas kini semua status penghantaran'}</button>
        </div>
        <p className="kecil kelabu">Kos pos dibayar daripada kredit EasyParcel Bookestra. Pastikan baki kredit mencukupi.</p>
      </section>
      {gagal.length > 0 && <h2 className="seksyen-tajuk seksyen-luar">Perlu tindakan ({gagal.length})</h2>}
      {gagal.map((o) => (
        <section key={o.id} className="kad seksyen bayaran-penjual">
          <div><b>{o.listing?.tajuk}</b> × {o.kuantiti} <span className="kecil kelabu">· {o.kedai?.nama_kedai}</span></div>
          <div className="kecil">{o.kurier?.kurier} · pos {rm(o.pos_sen / 100)} · {alamatSebaris(o.alamat)}</div>
          {o.tempah_ralat && <p className="ralat kecil">{o.tempah_ralat}</p>}
          <button className="btn btn-utama btn-kecil" disabled={sibuk === o.id} onClick={() => panggil({ aksi: 'tempah', order_id: o.id }, o.id)}>{sibuk === o.id ? 'Menempah…' : 'Tempah semula di EasyParcel'}</button>
        </section>
      ))}
      <h2 className="seksyen-tajuk seksyen-luar">Pesanan buku fizikal</h2>
      {data.length === 0 && <p className="kecil kelabu tengah">Belum ada pesanan buku fizikal.</p>}
      {data.map((o) => (
        <section key={o.id} className="kad seksyen bayaran-penjual">
          <div className="baris-bayaran">
            <div><b>{o.listing?.tajuk}</b> × {o.kuantiti}<div className="kecil kelabu">{o.kedai?.nama_kedai} · {new Date(o.paid_at).toLocaleDateString('ms-MY')} · {o.listing?.berat_gram} g/unit</div></div>
            <span className={`tag-status ${(STATUS_HANTAR[o.status_hantar] ?? [, 'kuning'])[1]}`}>{(STATUS_HANTAR[o.status_hantar] ?? ['—'])[0]}</span>
          </div>
          <div className="kecil kelabu">{o.kurier?.kurier} · {o.ep_order_no ?? 'belum ditempah'}{o.awb_no ? ` · AWB ${o.awb_no}` : ''}{o.ship_status ? ` · ${o.ship_status}` : ''}</div>
          {o.awb_url && <a href={o.awb_url} target="_blank" rel="noopener noreferrer" className="kecil pautan">Airway bill</a>}
          {o.caj_lebihan_sen > 0 && <div className="kecil ralat">Caj lebihan berat: {rm(o.caj_lebihan_sen / 100)}{o.caj_lebihan_nota ? ` (${o.caj_lebihan_nota})` : ''}</div>}
          {!o.payout_id && (lebih[o.id]
            ? <div className="baris baris-balut">
                <input className="input-kecil" inputMode="decimal" placeholder="Caj lebihan (RM)" value={lebih[o.id].rm ?? ''} onChange={(e) => setLebih({ ...lebih, [o.id]: { ...lebih[o.id], rm: e.target.value } })} />
                <input className="input-kecil" placeholder="Nota (cth. berat sebenar 600 g)" maxLength={200} value={lebih[o.id].nota ?? ''} onChange={(e) => setLebih({ ...lebih, [o.id]: { ...lebih[o.id], nota: e.target.value } })} />
                <button className="btn btn-utama btn-kecil" onClick={() => simpanLebih(o)}>Simpan</button>
              </div>
            : <button type="button" className="tanpa-gaya pautan kecil" onClick={() => setLebih({ ...lebih, [o.id]: { rm: o.caj_lebihan_sen ? (o.caj_lebihan_sen / 100).toFixed(2) : '', nota: o.caj_lebihan_nota ?? '' } })}>Rekod caj lebihan berat</button>)}
        </section>
      ))}
      <p className="kecil kelabu tengah"><Link to="/terma/penjual">Terma Penjual seksyen 7</Link></p>
    </>
  )
}
