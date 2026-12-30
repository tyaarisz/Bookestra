import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { statusPenjual, nomborWa } from '../lib/kedai'
import { masaLalu } from '../lib/utils'
import { TERMA_PENJUAL_VERSI, KOMISEN_PLATFORM, CAJ_BAYARAN, rm } from '../lib/terma'
import Icon from '../components/Icon'
import { TopBar, Memuat } from '../components/ui'

export default function MohonJual() {
  const { user, profil } = useAuth()
  const [st, setSt] = useState(null)
  const [b, setB] = useState({ jenis: 'penulis', nama_kedai: '', ssm: '', buku_dijual: '', telefon: '', setuju: false })
  const [ralat, setRalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [mohonSemula, setMohonSemula] = useState(false)

  useEffect(() => { statusPenjual(user?.id).then(setSt) }, [user?.id])
  if (!user) return <Navigate to="/log-masuk" replace />
  if (!st) return <><TopBar tajuk="Jadi penjual" kembali /><Memuat /></>
  if (st.penjual) return <Navigate to={`/kedai/${profil?.username}`} replace />
  const set = (k) => (e) => setB({ ...b, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function hantar(e) {
    e.preventDefault(); setRalat('')
    if (!nomborWa(b.telefon)) return setRalat('Nombor telefon tidak sah. Contoh: 012-345 6789')
    if (b.jenis === 'penerbit' && !b.ssm.trim()) return setRalat('No. pendaftaran SSM wajib untuk penerbit.')
    if (!b.setuju) return setRalat('Sila bersetuju dengan Terma Penjual.')
    setSibuk(true)
    const { error } = await supabase.from('seller_applications').insert({
      user_id: user.id, jenis: b.jenis, nama_kedai: b.nama_kedai.trim(), ssm: b.ssm.trim() || null,
      buku_dijual: b.buku_dijual.trim(), telefon: b.telefon.trim(), terma_versi: TERMA_PENJUAL_VERSI,
    })
    setSibuk(false)
    if (error) return setRalat(error.message.includes('satu_menunggu') ? 'Anda sudah ada permohonan yang sedang disemak.' : 'Permohonan gagal dihantar: ' + error.message)
    setMohonSemula(false)
    statusPenjual(user.id).then(setSt)
  }

  const p = st.permohonan
  if (p && (p.status === 'menunggu' || (p.status === 'ditolak' && !mohonSemula))) {
    return (
      <>
        <TopBar tajuk="Jadi penjual" kembali />
        <div className="kad seksyen tengah-isi">
          <span className="ikon-besar" style={{ background: p.status === 'menunggu' ? '#FDF1E4' : '#FDECEC' }}><Icon name={p.status === 'menunggu' ? 'store' : 'x'} size={30} stroke={p.status === 'menunggu' ? '#A1490B' : '#BE123C'} /></span>
          <h2>{p.status === 'menunggu' ? 'Permohonan sedang disemak' : 'Permohonan tidak diluluskan'}</h2>
          <p className="kelabu">{p.status === 'menunggu'
            ? `Permohonan "${p.nama_kedai}" dihantar ${masaLalu(p.created_at)}. Anda akan menerima notifikasi sebaik sahaja ia disemak.`
            : 'Pasukan Bookestra tidak meluluskan permohonan anda kali ini.'}</p>
          {p.catatan_admin && <p className="kotak-catatan"><b>Catatan:</b> {p.catatan_admin}</p>}
          {p.status === 'ditolak' && <button className="btn btn-utama" onClick={() => setMohonSemula(true)}>Mohon semula</button>}
          <Link to="/kedai" className="btn btn-garis">Kembali ke Kedai</Link>
        </div>
      </>
    )
  }

  return (
    <form onSubmit={hantar}>
      <TopBar tajuk="Jadi penjual" kembali />
      <div className="kad seksyen">
        <div className="baris"><span className="ikon-bulat besar"><Icon name="store" size={26} stroke="#556B2F" /></span>
          <div><b style={{ fontSize: 17 }}>Jual di Kedai MyBookestra</b><div className="kecil kelabu">Terbuka kepada penulis &amp; penerbit yang diluluskan.</div></div></div>
        <ul className="senarai-syarat kecil">
          <li><Icon name="check" size={16} stroke="#556B2F" width={2.6} />Buku sendiri atau terbitan sendiri (bukan jualan semula)</li>
          <li><Icon name="check" size={16} stroke="#556B2F" width={2.6} />Profil lengkap dengan nama dan gambar</li>
          <li><Icon name="check" size={16} stroke="#556B2F" width={2.6} />Sanggup menguruskan bayaran &amp; penghantaran dengan pembeli</li>
        </ul>
      </div>
      <div className="kad seksyen borang">
        <fieldset className="pilih-peranan">
          <legend>Saya memohon sebagai</legend>
          {[['penulis', 'Penulis', 'Jual buku sendiri'], ['penerbit', 'Penerbit', 'Syarikat penerbitan']].map(([v, t, s]) => (
            <label key={v} className={'pilihan' + (b.jenis === v ? ' dipilih' : '')}><input type="radio" name="jenis" value={v} checked={b.jenis === v} onChange={set('jenis')} /><b>{t}</b><span className="kecil kelabu">{s}</span></label>
          ))}
        </fieldset>
        <label>Nama kedai / jenama<input required minLength={2} maxLength={80} value={b.nama_kedai} onChange={set('nama_kedai')} placeholder="cth. Aisyah Rahman Books" /></label>
        <label><span>No. pendaftaran SSM{b.jenis === 'penulis' && <span className="kelabu"> (pilihan)</span>}</span><input maxLength={40} required={b.jenis === 'penerbit'} value={b.ssm} onChange={set('ssm')} placeholder="cth. 202401012345" /></label>
        <label>Buku yang akan dijual<textarea required minLength={3} maxLength={1000} rows={3} value={b.buku_dijual} onChange={set('buku_dijual')} placeholder="Tajuk, ISBN atau pautan ke buku anda" /></label>
        <label>Telefon perniagaan<input required inputMode="tel" maxLength={20} value={b.telefon} onChange={set('telefon')} placeholder="012-345 6789" /><span className="kecil kelabu">Untuk dihubungi oleh pasukan MyBookestra. Tidak dipaparkan kepada pembeli.</span></label>
        <div className="kotak-hasil">
          <b>Ringkasan kadar penjual</b>
          <ul className="senarai-kadar">
            <li>Semua jualan, <b>ebook dan buku fizikal</b>, dibuat dan dibayar terus di MyBookestra</li>
            <li>Komisen platform <b>{Math.round(KOMISEN_PLATFORM * 100)}%</b> daripada harga buku bagi setiap jualan</li>
            <li>Caj pemprosesan bayaran Billplz <b>{rm(CAJ_BAYARAN)}</b> sejualan</li>
            <li>Hasil jualan dibayar <b>dua kali sebulan</b> (1hb dan 16hb), tanpa amaun minimum</li>
            <li>Tiada potongan hanya bagi ebook yang diberi percuma (harga RM0)</li>
            <li>Buku fizikal: <b>isi berat sebenar</b>. Jika berat yang disahkan kurier lebih tinggi, 100% caj tambahan ditanggung oleh penjual</li>
          </ul>
        </div>
        <label className="baris-semak"><input type="checkbox" checked={b.setuju} onChange={set('setuju')} /><span>Saya mengesahkan maklumat ini benar dan bersetuju dengan <Link to="/terma/penjual" target="_blank" rel="noopener">Terma Penjual MyBookestra</Link>, termasuk bahawa pembeli ebook kekal boleh membaca ebook yang mereka beli.</span></label>
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
        <button className="btn btn-utama btn-penuh btn-besar" disabled={sibuk}>{sibuk ? 'Menghantar…' : 'Hantar permohonan'}</button>
      </div>
    </form>
  )
}
