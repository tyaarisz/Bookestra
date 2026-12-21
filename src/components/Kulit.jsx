import { warnaDari } from '../lib/utils'

// Kulit buku: gambar sebenar jika ada, jika tiada kulit ringkas dengan tajuk
export default function Kulit({ buku, lebar = 104 }) {
  const tinggi = Math.round(lebar * 1.45)
  if (buku.kulit_url) {
    return <img src={buku.kulit_url} alt={`Kulit buku ${buku.tajuk}`} className="kulit" style={{ width: lebar, height: tinggi }} loading="lazy" />
  }
  return (
    <div className="kulit kulit-teks" aria-hidden="true" style={{ width: lebar, height: tinggi, background: warnaDari(buku.id), fontSize: Math.max(8, Math.round(lebar / 8.5)), padding: `${Math.round(lebar * 0.1)}px ${Math.round(lebar * 0.1)}px ${Math.round(lebar * 0.1)}px ${Math.round(lebar * 0.14)}px` }}>
      {lebar >= 70 && <b>{buku.tajuk}</b>}
      {lebar >= 70 && <span>{buku.penulis}</span>}
    </div>
  )
}
