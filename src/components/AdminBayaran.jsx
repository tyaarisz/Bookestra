import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { mesejRalat } from '../lib/utils'
import { Memuat } from './ui'
import { senRm, tarikhPendek, pusinganTamat, pusinganUntuk, hariIniMyt } from '../lib/terma'

export default function AdminBayaran() {
  const { y, m, d } = hariIniMyt()
  const semasa = pusinganUntuk(y, m, d)
  const pilihan = [...pusinganTamat(6), { ...semasa, berjalan: true }]
  const [idx, setIdx] = useState(0)
  const [baris, setBaris] = useState(null)
  const [sejarah, setSejarah] = useState(null)
  const [rujukan, setRujukan] = useState({})
  const [sibuk, setSibuk] = useState(null)
  const p = pilihan[idx]

  async function muat() {
    setBaris(null)
    const [{ data, error }, { data: h }] = await Promise.all([
      supabase.rpc('admin_ringkasan_pusingan', { p_mula: p.mula, p_akhir: p.akhir }),
      supabase.from('payouts').select('*, sellers(nama_kedai)').order('dibayar_at', { ascending: false }).limit(20),
    ])
    if (error) alert(mesejRalat(error))
    setBaris(data ?? []); setSejarah(h ?? [])
  }
  useEffect(() => { muat() }, [idx]) // eslint-disable-line

  async function tanda(r) {
    if (!r.no_akaun) return alert('Penjual ini belum menambah akaun bank.')
    if (!confirm(`Tanda ${senRm(r.bersih_sen)} kepada ${r.nama_kedai} sebagai sudah dibayar?\n\nPastikan anda sudah membuat pindahan ke ${r.nama_bank} ${r.no_akaun} (${r.nama_pemegang}).`)) return
    setSibuk(r.seller_id)
    const { error } = await supabase.rpc('admin_tanda_payout', { p_seller: r.seller_id, p_mula: p.mula, p_akhir: p.akhir, p_rujukan: rujukan[r.seller_id] ?? null })
    setSibuk(null)
    if (error) return alert(mesejRalat(error))
    muat()
  }

  const salin = (t) => navigator.clipboard?.writeText(t)
  const jumlah = (baris ?? []).reduce((a, r) => a + Number(r.bersih_sen), 0)

  return (
    <>
      <section className="kad seksyen">
        <label className="medan">Pusingan
          <select value={idx} onChange={(e) => setIdx(Number(e.target.value))}>
            {pilihan.map((x, i) => <option key={x.mula} value={i}>Jualan {tarikhPendek(x.mula)} – {tarikhPendek(x.akhir)} · bayar {tarikhPendek(x.bayar)}{x.berjalan ? ' (sedang berjalan)' : ''}</option>)}
          </select>
        </label>
        {p.berjalan && <p className="kecil ralat">Pusingan ini belum tamat. Jualan baharu masih boleh masuk sebelum {tarikhPendek(p.bayar)}.</p>}
        <p className="kecil kelabu">Termasuk jualan tertunggak daripada pusingan lepas. Buku fizikal hanya dikira selepas sampai kepada pembeli (atau 7 hari selepas dihantar).</p>
        {baris && <p className="kecil kelabu">{baris.length} penjual · jumlah perlu dibayar <b>{senRm(jumlah)}</b></p>}
      </section>
      {!baris && <Memuat />}
      {baris?.length === 0 && <p className="kecil kelabu tengah">Tiada hasil belum dibayar bagi pusingan ini.</p>}
      {baris?.map((r) => (
        <section key={r.seller_id} className="kad seksyen bayaran-penjual">
          <div className="baris-bayaran">
            <div><b>{r.nama_kedai}</b> <span className="kecil kelabu">@{r.username}</span><div className="kecil kelabu">{r.bil_jualan} jualan</div></div>
            <div className="hasil-sederhana">{senRm(r.bersih_sen)}</div>
          </div>
          <div className="kecil kelabu">Kasar {senRm(r.kasar_sen)} − komisen {senRm(r.komisen_sen)} − caj {senRm(r.caj_sen)}{Number(r.affiliate_sen) > 0 ? ` − affiliate ${senRm(r.affiliate_sen)}` : ''}{Number(r.caj_lebihan_sen) > 0 ? ` − lebihan berat ${senRm(r.caj_lebihan_sen)}` : ''}</div>
          {r.no_akaun
            ? <div className="kotak-bank"><span><b>{r.nama_bank}</b> · {r.no_akaun} <button type="button" className="tanpa-gaya pautan kecil" onClick={() => salin(r.no_akaun)}>salin</button><br /><span className="kecil">{r.nama_pemegang}</span></span></div>
            : <p className="ralat kecil">Belum ada akaun bank. Minta penjual tambah di halaman Hasil jualan.</p>}
          {Number(r.bersih_sen) <= 0 && <p className="kecil kelabu">Hasil bersih sifar atau negatif (harga terlalu rendah berbanding caj). Tanda untuk menutup pusingan tanpa pindahan.</p>}
          <div className="baris">
            <input className="input-kecil" placeholder="No. rujukan pindahan (pilihan)" maxLength={100} value={rujukan[r.seller_id] ?? ''} onChange={(e) => setRujukan({ ...rujukan, [r.seller_id]: e.target.value })} />
            <button className="btn btn-utama btn-kecil" disabled={sibuk === r.seller_id} onClick={() => tanda(r)}>Dah dibayar</button>
          </div>
        </section>
      ))}
      {sejarah?.length > 0 && (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk tanpa-jarak">Pembayaran terkini</h2>
          {sejarah.map((h) => (
            <div key={h.id} className="baris-bayaran kecil">
              <span>{h.sellers?.nama_kedai ?? '—'}<br /><span className="kelabu">{tarikhPendek(h.tempoh_mula)} – {tarikhPendek(h.tempoh_akhir)}{h.rujukan ? ` · ${h.rujukan}` : ''}</span></span>
              <span className="kanan"><b>{senRm(h.bersih_sen)}</b><br /><span className="kelabu">{new Date(h.dibayar_at).toLocaleDateString('ms-MY')}</span></span>
            </div>
          ))}
        </section>
      )}
    </>
  )
}
