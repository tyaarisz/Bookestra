import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { mesejRalat } from '../lib/utils'
import { rm } from '../lib/kedai'
import { STATUS_HANTAR, alamatSebaris } from '../lib/hantar'
import { Memuat } from './ui'

const PILIH = 'id, kuantiti, amount_sen, pos_sen, status_hantar, ship_status, tempah_ralat, kurier, alamat, awb_no, awb_url, ep_order_no, paid_at, caj_lebihan_sen, caj_lebihan_nota, payout_id, listing:listings(tajuk, berat_gram), kedai:profiles!orders_seller_id_fkey(nama_kedai:nama, username)'

const MESEJ_EP = {
  ok: ['Akaun EasyParcel berjaya disambung.', false],
  ditolak: ['Sambungan dibatalkan di halaman EasyParcel.', true],
  tamat_tempoh: ['Pautan sambungan tamat tempoh. Cuba sekali lagi.', true],
  tidak_lengkap: ['Maklumat daripada EasyParcel tidak lengkap. Cuba sekali lagi.', true],
  gagal: ['Sambungan gagal. Semak Client ID & Client Secret di Supabase, kemudian cuba lagi.', true],
}

function SambunganEasyParcel() {
  const [qs, setQs] = useSearchParams()
  const [st, setSt] = useState(undefined)
  const [akaun, setAkaun] = useState(null)
  const [sibuk, setSibuk] = useState(false)
  const mesej = MESEJ_EP[qs.get('ep')]

  async function muat() {
    const { data } = await supabase.rpc('admin_easyparcel_status')
    const s = Array.isArray(data) ? data[0] : data
    setSt(s ?? null)
    if (s) {
      const { data: a } = await supabase.functions.invoke('hantaran', { body: { aksi: 'akaun' } })
      setAkaun(a ?? null)
    }
  }
  useEffect(() => { muat() }, [])

  async function sambung() {
    setSibuk(true)
    const { data, error } = await supabase.functions.invoke('easyparcel-oauth', { body: { aksi: 'mula' } })
    if (data?.url) { window.location.href = data.url; return }
    setSibuk(false)
    alert(data?.ralat || (error && (await error.context?.json?.().catch(() => null))?.ralat) || 'Gagal memulakan sambungan')
  }
  async function putus() {
    if (!confirm('Putuskan sambungan akaun EasyParcel? Pembeli tidak akan dapat membeli buku fizikal dengan penghantaran sehingga anda sambung semula.')) return
    await supabase.functions.invoke('easyparcel-oauth', { body: { aksi: 'putus' } })
    setAkaun(null); muat()
  }

  return (
    <section className="kad seksyen">
      <h2 className="seksyen-tajuk tanpa-jarak">Akaun EasyParcel</h2>
      {mesej && <p className={mesej[1] ? 'ralat kecil' : 'kotak-catatan kecil'}>{mesej[0]} <button type="button" className="tanpa-gaya pautan" onClick={() => { qs.delete('ep'); setQs(qs, { replace: true }) }}>Tutup</button></p>}
      {st === undefined && <p className="kecil kelabu">Memuat…</p>}
      {st === null && (
        <>
          <p className="kecil kelabu">Sambungkan akaun EasyParcel Bookestra supaya pembeli boleh menyemak kos pos dan penghantaran ditempah secara automatik. Log masuk dengan akaun EasyParcel yang mempunyai kredit, kerana kos pos dipotong daripada kredit akaun itu.</p>
          <button className="btn btn-utama" disabled={sibuk} onClick={sambung}>{sibuk ? 'Membuka EasyParcel…' : 'Sambung akaun EasyParcel'}</button>
        </>
      )}
      {st && (
        <>
          <p className="tanpa-jarak">
            <span className="tag-status hijau">Disambung</span> <b>{akaun?.akaun?.name ?? st.akaun?.name ?? 'Akaun EasyParcel'}</b>
            {(akaun?.akaun?.account_type ?? st.akaun?.account_type) && <span className="kecil kelabu"> · {akaun?.akaun?.account_type ?? st.akaun?.account_type}</span>}
          </p>
          {akaun?.baki != null && (
            <div className="kotak-hasil">
              <div className="baris jumlah"><span>Baki kredit</span><span>{rm(akaun.baki)}</span></div>
              {Number(akaun.percuma) > 0 && <div className="baris kelabu"><span>Kredit percuma</span><span>{rm(akaun.percuma)}</span></div>}
              {Number(akaun.baki) < 20 && <p className="kecil ralat">Baki rendah. Top up di EasyParcel supaya tempahan penghantaran tidak gagal.</p>}
            </div>
          )}
          {akaun?.ralat && <p className="ralat kecil">{akaun.ralat}</p>}
          {st.refresh_expires_at && <p className="kecil kelabu">Sambungan sah sehingga {new Date(st.refresh_expires_at).toLocaleDateString('ms-MY')}. Sambung semula sebelum tarikh itu.</p>}
          <div className="baris baris-balut">
            <button className="btn btn-garis btn-kecil" disabled={sibuk} onClick={sambung}>Sambung semula</button>
            <button className="btn btn-garis btn-kecil" onClick={putus}>Putuskan</button>
          </div>
        </>
      )}
    </section>
  )
}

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
      <SambunganEasyParcel />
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
