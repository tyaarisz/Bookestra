import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { mesejRalat } from '../lib/utils'

// Buang gambar peribadi pengguna dari storan (cuba sedaya upaya)
async function bersihkanStoran(uid) {
  for (const bucket of ['avatars', 'covers', 'post-media']) {
    try {
      const { data } = await supabase.storage.from(bucket).list(uid, { limit: 1000 })
      if (data?.length) await supabase.storage.from(bucket).remove(data.map((f) => `${uid}/${f.name}`))
    } catch { /* abaikan */ }
  }
}

export default function TutupAkaun({ user, profil }) {
  const nav = useNavigate()
  const [buka, setBuka] = useState(false)
  const [taip, setTaip] = useState('')
  const [faham, setFaham] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const sepadan = taip.trim().toLowerCase() === profil.username

  async function tutup() {
    setRalat('')
    if (!sepadan || !faham) return
    if (!confirm('Langkah terakhir: tutup akaun @' + profil.username + ' secara kekal? Tindakan ini tidak boleh diundur.')) return
    setSibuk(true)
    await bersihkanStoran(user.id)
    const { error } = await supabase.rpc('tutup_akaun', { p_pengesahan: taip.trim() })
    if (error) { setSibuk(false); return setRalat(mesejRalat(error)) }
    await supabase.auth.signOut().catch(() => {})
    alert('Akaun anda telah ditutup. Terima kasih kerana pernah bersama MyBookestra.')
    nav('/', { replace: true })
  }

  return (
    <section className="kad seksyen zon-bahaya" aria-labelledby="tajuk-tutup">
      <h2 id="tajuk-tutup">Tutup akaun</h2>
      {profil.is_admin ? (
        <p className="kecil kelabu">Akaun admin tidak boleh ditutup dari sini. Serahkan peranan admin kepada akaun lain dahulu.</p>
      ) : !buka ? (
        <>
          <p className="kecil kelabu">Tutup akaun MyBookestra anda secara kekal dan buang maklumat peribadi anda.</p>
          <button type="button" className="btn btn-garis btn-kecil bahaya" onClick={() => setBuka(true)}>Tutup akaun saya…</button>
        </>
      ) : (
        <div className="lajur" style={{ gap: 10 }}>
          <p className="kecil"><b>Apabila akaun ditutup:</b></p>
          <ul className="kecil senarai-kesan">
            <li>Nama, gambar, bio dan e-mel anda dibuang. Profil dipaparkan sebagai “Pengguna dipadam”.</li>
            <li>Post anda dipadam, karya anda dijadikan draf, dan senarai ikutan serta Rak anda dikosongkan.</li>
            <li>Anda tidak boleh log masuk lagi, termasuk untuk membaca ebook yang anda beli.</li>
            <li>Jika anda penjual: kedai ditutup dan semua buku disorok. <b>Pembeli ebook anda masih boleh membacanya.</b></li>
            <li>Rekod pesanan dan jualan disimpan untuk tujuan perakaunan.</li>
          </ul>
          <label className="medan"><span>Taip nama pengguna anda <b>{profil.username}</b> untuk mengesahkan</span>
            <input value={taip} onChange={(e) => setTaip(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={profil.username} />
          </label>
          <label className="baris-semak"><input type="checkbox" checked={faham} onChange={(e) => setFaham(e.target.checked)} />Saya faham tindakan ini kekal dan tidak boleh diundur.</label>
          {ralat && <p className="ralat" role="alert">{ralat}</p>}
          <div className="baris">
            <button type="button" className="btn btn-bahaya btn-kecil" disabled={!sepadan || !faham || sibuk} onClick={tutup}>{sibuk ? 'Menutup akaun…' : 'Tutup akaun secara kekal'}</button>
            <button type="button" className="btn btn-garis btn-kecil" disabled={sibuk} onClick={() => { setBuka(false); setTaip(''); setFaham(false) }}>Batal</button>
          </div>
        </div>
      )}
    </section>
  )
}
