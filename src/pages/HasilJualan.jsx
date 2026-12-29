import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { mesejRalat } from '../lib/utils'
import { TopBar, Memuat } from '../components/ui'
import BorangAlamat from '../components/BorangAlamat'
import { ALAMAT_KOSONG, semakAlamat, bersihAlamat, alamatSebaris } from '../lib/hantar'
import { senRm, hariIniMyt, pusinganUntuk, tarikhPendek, KOMISEN_PLATFORM } from '../lib/terma'

const BANK = ['Maybank', 'CIMB Bank', 'Public Bank', 'RHB Bank', 'Hong Leong Bank', 'AmBank', 'Bank Islam', 'Bank Rakyat', 'BSN', 'Bank Muamalat', 'Affin Bank', 'Alliance Bank', 'OCBC Bank', 'UOB Malaysia', 'HSBC Malaysia', 'Standard Chartered', 'Agrobank', 'MBSB Bank', 'Al Rajhi Bank', 'GXBank', 'AEON Bank', 'Boost Bank']

export default function HasilJualan() {
  const { user } = useAuth()
  const [penjual, setPenjual] = useState(undefined)
  const [baki, setBaki] = useState(null)
  const [sejarah, setSejarah] = useState(null)
  const [bank, setBank] = useState(undefined)
  const [borang, setBorang] = useState(null)
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [pickup, setPickup] = useState(undefined)
  const [borangP, setBorangP] = useState(null)
  const [ralatP, setRalatP] = useState('')

  async function muat() {
    const { data: s } = await supabase.from('sellers').select('user_id, nama_kedai').eq('user_id', user.id).maybeSingle()
    setPenjual(s ?? null)
    if (!s) return
    const [{ data: b }, { data: k }, { data: h }, { data: pk }] = await Promise.all([
      supabase.rpc('penjual_baki'),
      supabase.from('seller_bank').select('*').eq('seller_id', user.id).maybeSingle(),
      supabase.from('payouts').select('*').eq('seller_id', user.id).order('dibayar_at', { ascending: false }).limit(50),
      supabase.from('seller_pickup').select('*').eq('seller_id', user.id).maybeSingle(),
    ])
    setPickup(pk ?? null)
    setBaki(Array.isArray(b) ? b[0] : b)
    setBank(k ?? null)
    setSejarah(h ?? [])
  }
  useEffect(() => { if (user) muat() }, [user]) // eslint-disable-line

  if (!user) return <Navigate to="/log-masuk" replace />
  if (penjual === undefined) return <><TopBar tajuk="Hasil jualan" kembali /><Memuat /></>
  if (penjual === null) return <Navigate to="/jual/mohon" replace />

  const { y, m, d } = hariIniMyt()
  const semasa = pusinganUntuk(y, m, d)

  async function simpanBank(e) {
    e.preventDefault(); setRalat('')
    const no = borang.no_akaun.replace(/[\s-]/g, '')
    if (!/^[0-9]{6,20}$/.test(no)) return setRalat('Nombor akaun mesti 6–20 digit.')
    if (!borang.nama_bank) return setRalat('Pilih bank.')
    setSibuk(true)
    const isi = { nama_bank: borang.nama_bank, nama_pemegang: borang.nama_pemegang.trim(), no_akaun: no }
    const { error } = bank
      ? await supabase.from('seller_bank').update({ ...isi, updated_at: new Date().toISOString() }).eq('seller_id', user.id)
      : await supabase.from('seller_bank').insert({ seller_id: user.id, ...isi })
    setSibuk(false)
    if (error) return setRalat(mesejRalat(error))
    setBorang(null); muat()
  }

  async function simpanPickup(e) {
    e.preventDefault(); setRalatP('')
    const er = semakAlamat(borangP)
    if (er) return setRalatP(er)
    setSibuk(true)
    const isi = bersihAlamat(borangP)
    const { error } = pickup
      ? await supabase.from('seller_pickup').update({ ...isi, updated_at: new Date().toISOString() }).eq('seller_id', user.id)
      : await supabase.from('seller_pickup').insert({ seller_id: user.id, ...isi })
    setSibuk(false)
    if (error) return setRalatP(mesejRalat(error))
    setBorangP(null); muat()
  }

  const sembunyi = (no) => '•••• ' + no.slice(-4)

  return (
    <>
      <TopBar tajuk="Hasil jualan" kembali />
      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Baki belum dibayar</h2>
        <div className="hasil-besar">{senRm(baki?.bersih_sen ?? 0)}</div>
        <p className="kecil kelabu">Daripada {baki?.bil_jualan ?? 0} jualan. Pusingan semasa ({tarikhPendek(semasa.mula)} – {tarikhPendek(semasa.akhir)}) dibayar pada <b>{tarikhPendek(semasa.bayar)}</b>.</p>
        {baki?.bil_jualan > 0 && (
          <div className="kotak-hasil">
            <div className="baris"><span>Jualan kasar</span><span>{senRm(baki.kasar_sen)}</span></div>
            <div className="baris kelabu"><span>Komisen platform {Math.round(KOMISEN_PLATFORM * 100)}%</span><span>− {senRm(baki.komisen_sen)}</span></div>
            <div className="baris kelabu"><span>Caj bayaran Billplz</span><span>− {senRm(baki.caj_sen)}</span></div>
            {baki.affiliate_sen > 0 && <div className="baris kelabu"><span>Komisen affiliate</span><span>− {senRm(baki.affiliate_sen)}</span></div>}
            {baki.caj_lebihan_sen > 0 && <div className="baris kelabu"><span>Caj lebihan berat</span><span>− {senRm(baki.caj_lebihan_sen)}</span></div>}
            <div className="baris jumlah"><span>Hasil anda</span><span>{senRm(baki.bersih_sen)}</span></div>
          </div>
        )}
        {baki?.menunggu_hantar > 0 && <p className="kecil kelabu">{baki.menunggu_hantar} jualan buku fizikal akan dibayar selepas buku sampai kepada pembeli.</p>}
        <p className="kecil kelabu"><Link to="/pesanan?tab=jualan">Lihat pesanan buku fizikal</Link></p>
        <p className="kecil kelabu">Hasil dibayar dua kali sebulan, tanpa amaun minimum. <Link to="/terma/penjual">Terma Penjual</Link></p>
      </section>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Akaun bank</h2>
        {!borang && bank && (
          <>
            <p className="tanpa-jarak"><b>{bank.nama_bank}</b> · {sembunyi(bank.no_akaun)}<br /><span className="kecil kelabu">{bank.nama_pemegang}</span></p>
            <button className="btn btn-garis btn-kecil" onClick={() => setBorang({ nama_bank: bank.nama_bank, nama_pemegang: bank.nama_pemegang, no_akaun: bank.no_akaun })}>Tukar akaun bank</button>
          </>
        )}
        {!borang && bank === null && (
          <>
            <p className="ralat kecil">Anda belum menambah akaun bank. Hasil jualan tidak dapat dibayar tanpanya.</p>
            <button className="btn btn-utama btn-kecil" onClick={() => setBorang({ nama_bank: '', nama_pemegang: '', no_akaun: '' })}>Tambah akaun bank</button>
          </>
        )}
        {borang && (
          <form onSubmit={simpanBank} className="borang">
            <label>Bank<select required value={borang.nama_bank} onChange={(e) => setBorang({ ...borang, nama_bank: e.target.value })}>
              <option value="">Pilih bank…</option>
              {[...new Set([...BANK, borang.nama_bank].filter(Boolean))].map((b) => <option key={b}>{b}</option>)}
            </select></label>
            <label>Nama pemegang akaun<input required minLength={2} maxLength={100} value={borang.nama_pemegang} onChange={(e) => setBorang({ ...borang, nama_pemegang: e.target.value })} /><span className="kecil kelabu">Mesti atas nama anda sendiri, atau nama syarikat/perniagaan berdaftar anda.</span></label>
            <label>Nombor akaun<input required inputMode="numeric" autoComplete="off" maxLength={24} value={borang.no_akaun} onChange={(e) => setBorang({ ...borang, no_akaun: e.target.value })} /></label>
            {ralat && <p className="ralat" role="alert">{ralat}</p>}
            <div className="baris"><button className="btn btn-utama btn-kecil" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan'}</button><button type="button" className="btn btn-garis btn-kecil" onClick={() => { setBorang(null); setRalat('') }}>Batal</button></div>
            <p className="kecil kelabu">Hanya anda dan pentadbir MyBookestra boleh melihat maklumat ini.</p>
          </form>
        )}
      </section>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Alamat pickup buku fizikal</h2>
        <p className="kecil kelabu">Kurier akan mengambil bungkusan dari alamat ini. Dengan alamat pickup, pembeli boleh membeli buku fizikal anda dan membayar kos pos terus di MyBookestra.</p>
        {!borangP && pickup && (
          <>
            <p className="tanpa-jarak"><b>{pickup.nama}</b> · {pickup.telefon}<br /><span className="kecil">{alamatSebaris(pickup)}</span></p>
            <button className="btn btn-garis btn-kecil" onClick={() => setBorangP({ ...pickup, alamat2: pickup.alamat2 ?? '' })}>Tukar alamat pickup</button>
          </>
        )}
        {!borangP && pickup === null && <button className="btn btn-utama btn-kecil" onClick={() => setBorangP(ALAMAT_KOSONG)}>Tambah alamat pickup</button>}
        {borangP && (
          <form onSubmit={simpanPickup} className="borang">
            <BorangAlamat nilai={borangP} ubah={setBorangP} labelNama="Nama pengirim" />
            {ralatP && <p className="ralat" role="alert">{ralatP}</p>}
            <div className="baris"><button className="btn btn-utama btn-kecil" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan'}</button><button type="button" className="btn btn-garis btn-kecil" onClick={() => { setBorangP(null); setRalatP('') }}>Batal</button></div>
            <p className="kecil kelabu">Hanya anda dan pentadbir MyBookestra boleh melihat alamat ini. Ia dicetak pada airway bill sebagai alamat pengirim.</p>
          </form>
        )}
      </section>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Sejarah pembayaran</h2>
        {sejarah?.length === 0 && <p className="kecil kelabu">Belum ada pembayaran.</p>}
        {sejarah?.map((p) => (
          <div key={p.id} className="baris-bayaran">
            <div>
              <b>{senRm(p.bersih_sen)}</b>
              <div className="kecil kelabu">Jualan {tarikhPendek(p.tempoh_mula)} – {tarikhPendek(p.tempoh_akhir)} · {p.bil_jualan} jualan</div>
              <div className="kecil kelabu">Kasar {senRm(p.kasar_sen)} − komisen {senRm(p.komisen_sen)} − caj {senRm(p.caj_sen)}{p.affiliate_sen > 0 ? ` − affiliate ${senRm(p.affiliate_sen)}` : ''}{p.caj_lebihan_sen > 0 ? ` − lebihan berat ${senRm(p.caj_lebihan_sen)}` : ''}</div>
            </div>
            <div className="kecil kelabu kanan">Dibayar<br />{new Date(p.dibayar_at).toLocaleDateString('ms-MY')}{p.rujukan && <><br />Ruj: {p.rujukan}</>}</div>
          </div>
        ))}
      </section>
    </>
  )
}
