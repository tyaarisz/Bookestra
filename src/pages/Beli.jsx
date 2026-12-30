import { useEffect, useState } from 'react'
import { useParams, Link, Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { LISTING_SELECT, rm } from '../lib/kedai'
import { ALAMAT_KOSONG, semakAlamat, bersihAlamat } from '../lib/hantar'
import Kulit from '../components/Kulit'
import BorangAlamat from '../components/BorangAlamat'
import { TopBar, Memuat, Kosong } from '../components/ui'

// Checkout buku fizikal: alamat → pilih kurier → bayar melalui Billplz
export default function Beli() {
  const { id } = useParams()
  const { user } = useAuth()
  const loc = useLocation()
  const [b, setB] = useState(undefined)
  const [qty, setQty] = useState(1)
  const [alamat, setAlamat] = useState(ALAMAT_KOSONG)
  const [kadar, setKadar] = useState(null)
  const [pilih, setPilih] = useState('')
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState('')

  useEffect(() => {
    supabase.from('listings').select(LISTING_SELECT).eq('id', id).maybeSingle().then(({ data }) => setB(data ?? null))
    if (user) supabase.from('alamat_saya').select('*').eq('user_id', user.id).maybeSingle().then(({ data }) => data && setAlamat({ ...ALAMAT_KOSONG, ...data, alamat2: data.alamat2 ?? '' }))
  }, [id, user])
  // alamat/kuantiti berubah → kadar lama tidak sah
  useEffect(() => { setKadar(null); setPilih('') }, [alamat.poskod, alamat.negeri, qty])

  if (!user) return <Navigate to="/log-masuk" state={{ dari: loc.pathname }} replace />
  if (b === undefined) return <><TopBar tajuk="Beli buku" kembali /><Memuat /></>
  if (!b || b.jenis !== 'fizikal' || !b.aktif || b.dipadam_at || !b.kedai?.boleh_hantar || !b.berat_gram)
    return <><TopBar tajuk="Beli buku" kembali /><Kosong ikon="book" tajuk="Buku ini tidak boleh dibeli dalam talian" teks="Hubungi penjual terus melalui halaman buku." /></>
  if (b.seller_id === user.id) return <Navigate to={`/kedai/buku/${b.id}`} replace />

  const maks = b.pra_tempah ? 20 : Math.min(20, b.stok ?? 0)
  const harga = Number(b.harga) * qty
  const k = kadar?.find((x) => x.service_id === pilih)

  async function semakKos() {
    setRalat('')
    const e = semakAlamat(alamat)
    if (e) return setRalat(e)
    setSibuk('kadar')
    const { data, error } = await supabase.functions.invoke('kadar-pos', { body: { listing_id: b.id, kuantiti: qty, poskod: alamat.poskod.trim(), negeri: alamat.negeri } })
    setSibuk('')
    const msg = data?.ralat || (error && (await error.context?.json?.().catch(() => null))?.ralat)
    if (error || !data?.kadar) return setRalat(msg || 'Kos pos tidak dapat disemak. Cuba lagi.')
    if (!data.kadar.length) return setRalat('J&T Express dan Poslaju tidak tersedia untuk poskod ini. Cuba alamat lain atau hubungi kami di bookestra.my@gmail.com.')
    setKadar(data.kadar); setPilih(data.kadar[0].service_id)
  }

  async function bayar() {
    setRalat('')
    if (!k) return setRalat('Pilih kurier.')
    setSibuk('bayar')
    const { data, error } = await supabase.functions.invoke('cipta-bil', { body: { listing_id: b.id, kuantiti: qty, alamat: bersihAlamat(alamat), service_id: pilih } })
    if (data?.url) { window.location.href = data.url; return }
    setSibuk('')
    const msg = data?.ralat || (error && (await error.context?.json?.().catch(() => null))?.ralat)
    setRalat(msg || 'Bil gagal dicipta. Cuba lagi.')
    if (error?.context?.status === 409) setKadar(null)
  }

  return (
    <>
      <TopBar tajuk="Beli buku" kembali />
      <section className="kad seksyen beli-ringkas">
        <Kulit buku={b} lebar={72} />
        <div>
          <b>{b.tajuk}</b>
          <div className="kecil kelabu">{b.penulis} · {b.kedai?.nama_kedai}</div>
          <div className="kecil">{rm(b.harga)} seunit{b.pra_tempah ? ' · Pra-tempah' : ` · Stok ${b.stok}`}</div>
          <label className="baris kecil-jarak">Kuantiti
            <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>{Array.from({ length: Math.max(1, maks) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}</select>
          </label>
        </div>
      </section>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk tanpa-jarak">Alamat penghantaran</h2>
        <form className="borang" onSubmit={(e) => { e.preventDefault(); semakKos() }}>
          <BorangAlamat nilai={alamat} ubah={setAlamat} />
          {!kadar && <button className="btn btn-garis" disabled={sibuk === 'kadar'}>{sibuk === 'kadar' ? 'Menyemak kos pos…' : 'Semak kos pos'}</button>}
        </form>
      </section>

      {kadar && (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk tanpa-jarak">Pilih kurier</h2>
          <div className="senarai-kurier" role="radiogroup">
            {kadar.map((x) => (
              <label key={x.service_id} className={'pilihan-kurier' + (pilih === x.service_id ? ' dipilih' : '')}>
                <input type="radio" name="kurier" checked={pilih === x.service_id} onChange={() => setPilih(x.service_id)} />
                <span className="flex1"><b>{x.kurier}</b>{x.servis && x.servis !== x.kurier && <span className="kecil kelabu"> · {x.servis}</span>}{x.tempoh && <span className="kecil kelabu"><br />{x.tempoh}</span>}</span>
                <b>{rm(x.harga)}</b>
              </label>
            ))}
          </div>
          <p className="kecil kelabu">MyBookestra menghantar melalui J&T Express dan Poslaju. Kurier akan mengambil bungkusan daripada penjual. Nombor penjejakan dipaparkan di halaman Pesanan selepas buku dihantar.</p>
        </section>
      )}

      {k && (
        <section className="kad seksyen">
          <div className="kotak-hasil">
            <div className="baris"><span>{qty} × {b.tajuk}</span><span>{rm(harga)}</span></div>
            <div className="baris"><span>Pos ({k.kurier})</span><span>{rm(k.harga)}</span></div>
            <div className="baris jumlah"><span>Jumlah</span><span>{rm(harga + k.harga)}</span></div>
          </div>
          <p className="kecil kelabu">Dengan membayar, anda bersetuju dengan <Link to="/terma" target="_blank" rel="noopener">Terma Pengguna</Link>. Bayaran diproses dengan selamat oleh Billplz.</p>
        </section>
      )}
      {ralat && <p className="ralat seksyen-luar" role="alert">{ralat}</p>}
      {k && (
        <div className="input-bawah bar-beli">
          <button className="btn btn-utama flex1 btn-besar" disabled={sibuk === 'bayar'} onClick={bayar}>{sibuk === 'bayar' ? 'Membuka pembayaran…' : `Bayar ${rm(harga + k.harga)}`}</button>
        </div>
      )}
    </>
  )
}
