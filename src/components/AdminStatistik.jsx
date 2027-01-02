import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { mesejRalat } from '../lib/utils'
import { senRm } from '../lib/terma'
import { Memuat } from './ui'

const nombor = (n) => Number(n ?? 0).toLocaleString('ms-MY')

function Kad({ label, nilai, kecil }) {
  return (
    <div className="stat-kad">
      <div className="stat-nilai">{nilai}</div>
      <div className="stat-label">{label}</div>
      {kecil && <div className="stat-kecil">{kecil}</div>}
    </div>
  )
}

export default function AdminStatistik() {
  const [s, setS] = useState(null)
  const [ralat, setRalat] = useState('')
  async function muat() {
    setRalat('')
    const { data, error } = await supabase.rpc('admin_statistik')
    if (error) return setRalat(mesejRalat(error))
    setS(data)
  }
  useEffect(() => { muat() }, [])

  if (ralat) return <p className="ralat seksyen-luar">{ralat}</p>
  if (!s) return <Memuat />
  const maks = Math.max(1, ...s.harian.map((h) => h.bil))
  const p = s.peranan ?? {}

  return (
    <>
      <section className="kad seksyen">
        <div className="baris-bayaran"><h2 className="seksyen-tajuk tanpa-jarak">Pengguna</h2><button className="btn btn-garis btn-kecil" onClick={() => { setS(null); muat() }}>Muat semula</button></div>
        <div className="stat-grid">
          <Kad label="Jumlah pendaftar" nilai={nombor(s.pengguna)} kecil={`${nombor(s.disahkan)} sahkan e-mel`} />
          <Kad label="Hari ini" nilai={nombor(s.hari_ini)} kecil="sejak 12 tengah malam" />
          <Kad label="7 hari lepas" nilai={nombor(s.minggu)} kecil={`${nombor(s.bulan)} dalam 30 hari`} />
          <Kad label="Aktif 7 hari" nilai={nombor(s.aktif_7hari)} kecil="log masuk minggu ini" />
        </div>
        <h3 className="stat-subtajuk">Pendaftaran 14 hari lepas</h3>
        <div className="stat-carta" role="img" aria-label="Carta pendaftaran harian 14 hari lepas">
          {s.harian.map((h) => (
            <div key={h.tarikh} className="stat-lajur" title={`${new Date(h.tarikh + 'T00:00:00').toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' })}: ${h.bil} pendaftar`}>
              <span className="stat-bil">{h.bil || ''}</span>
              <span className="stat-bar" style={{ height: `${(h.bil / maks) * 100}%` }} />
              <span className="stat-tarikh">{new Date(h.tarikh + 'T00:00:00').getDate()}</span>
            </div>
          ))}
        </div>
        <p className="kecil kelabu">Peranan: {nombor(p.pembaca)} pembaca · {nombor(p.penulis)} penulis · {nombor(p.penerbit)} penerbit{s.ditutup > 0 ? ` · ${nombor(s.ditutup)} akaun ditutup` : ''}</p>
      </section>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Komuniti & Karya</h2>
        <div className="stat-grid">
          <Kad label="Post" nilai={nombor(s.post)} kecil={`${nombor(s.post_minggu)} minggu ini`} />
          <Kad label="Komen" nilai={nombor(s.komen)} />
          <Kad label="Karya diterbitkan" nilai={nombor(s.karya)} kecil={`${nombor(s.bab)} bab`} />
          <Kad label="Bacaan karya" nilai={nombor(s.bacaan)} />
        </div>
      </section>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Kedai</h2>
        <div className="stat-grid">
          <Kad label="Penjual aktif" nilai={nombor(s.penjual)} kecil={s.permohonan_menunggu ? `${s.permohonan_menunggu} permohonan menunggu` : 'tiada permohonan menunggu'} />
          <Kad label="Buku di kedai" nilai={nombor(s.buku_ebook + s.buku_fizikal)} kecil={`${nombor(s.buku_ebook)} ebook · ${nombor(s.buku_fizikal)} fizikal`} />
          <Kad label="Jualan" nilai={nombor(s.jualan_bil)} kecil={`${nombor(s.jualan_ebook)} ebook · ${nombor(s.jualan_fizikal)} fizikal`} />
          <Kad label="Nilai jualan" nilai={senRm(s.jualan_sen)} kecil={`${senRm(s.jualan_bulan_sen)} dalam 30 hari`} />
          <Kad label="Komisen Bookestra" nilai={senRm(s.komisen_sen)} kecil="5% daripada harga buku" />
        </div>
        <p className="kecil kelabu">Nilai jualan tidak termasuk kos pos.</p>
      </section>
    </>
  )
}
