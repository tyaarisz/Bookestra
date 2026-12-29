import { NEGERI } from '../lib/hantar'

// Medan alamat (digunakan untuk alamat pickup penjual dan alamat penghantaran pembeli)
export default function BorangAlamat({ nilai, ubah, labelNama = 'Nama penuh' }) {
  const set = (k) => (e) => ubah({ ...nilai, [k]: e.target.value })
  return (
    <>
      <label>{labelNama}<input required maxLength={100} autoComplete="name" value={nilai.nama} onChange={set('nama')} /></label>
      <label>Telefon<input required inputMode="tel" autoComplete="tel" maxLength={20} value={nilai.telefon} onChange={set('telefon')} placeholder="0123456789" /></label>
      <label>Alamat<input required maxLength={100} autoComplete="address-line1" value={nilai.alamat1} onChange={set('alamat1')} placeholder="No. rumah, jalan" /></label>
      <label>Alamat (baris 2, pilihan)<input maxLength={100} autoComplete="address-line2" value={nilai.alamat2 ?? ''} onChange={set('alamat2')} placeholder="Taman, kawasan" /></label>
      <div className="dua-lajur">
        <label>Poskod<input required inputMode="numeric" maxLength={5} autoComplete="postal-code" value={nilai.poskod} onChange={set('poskod')} /></label>
        <label>Bandar<input required maxLength={60} autoComplete="address-level2" value={nilai.bandar} onChange={set('bandar')} /></label>
      </div>
      <label>Negeri<select required value={nilai.negeri} onChange={set('negeri')}>
        <option value="">Pilih negeri…</option>
        {NEGERI.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select></label>
    </>
  )
}
