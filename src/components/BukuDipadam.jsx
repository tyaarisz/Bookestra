import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { rm } from '../lib/kedai'
import { masaLalu, mesejRalat } from '../lib/utils'
import Kulit from './Kulit'

// Senarai buku yang pernah dipadam oleh penjual (hanya pemilik nampak), dengan butang pulihkan
export default function BukuDipadam() {
  const [senarai, setSenarai] = useState(null)
  const [buka, setBuka] = useState(false)
  const muat = () => supabase.rpc('senarai_buku_dipadam').then(({ data }) => setSenarai(data ?? []))
  useEffect(() => { muat() }, [])

  async function pulihkan(b) {
    if (!confirm(`Pulihkan “${b.tajuk}” ke kedai anda?`)) return
    const { error } = await supabase.rpc('pulihkan_buku', { p_id: b.id })
    if (error) return alert(mesejRalat(error))
    location.reload()
  }

  if (!senarai?.length) return null
  return (
    <section className="kad seksyen">
      <button type="button" className="baris lebar-penuh tanpa-gaya" aria-expanded={buka} onClick={() => setBuka((x) => !x)}>
        <h2 className="seksyen-tajuk flex1" style={{ margin: 0 }}>Buku yang dipadam ({senarai.length})</h2>
        <span className="kecil hijau tebal">{buka ? 'Sorok' : 'Lihat'}</span>
      </button>
      {buka && (
        <>
          <p className="kecil kelabu">Hanya anda yang nampak senarai ini. Pembeli yang sudah memiliki ebook ini masih boleh membacanya.</p>
          {senarai.map((b) => (
            <div key={b.id} className="baris aff-buku">
              <Kulit buku={b} lebar={44} />
              <span className="flex1 lajur">
                <b>{b.tajuk}</b>
                <span className="kecil kelabu">{rm(b.harga)} · dipadam {masaLalu(b.dipadam_at)} · {b.bil_pembeli} pembeli</span>
              </span>
              <button type="button" className="btn btn-garis btn-kecil" onClick={() => pulihkan(b)}>Pulihkan</button>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
