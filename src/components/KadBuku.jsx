import { Link } from 'react-router-dom'
import Icon from './Icon'
import Kulit from './Kulit'
import { rm } from '../lib/kedai'

export default function KadBuku({ buku, tunjukKedai = true }) {
  return (
    <Link to={`/kedai/buku/${buku.id}`} className="kad-buku">
      <div className="kad-buku-kulit">
        <Kulit buku={buku} lebar={104} />
        {buku.pra_tempah && <span className="tag-pratempah">Pra-tempah</span>}
        {buku.jenis === 'ebook' && <span className="tag-ebook">Ebook</span>}
        {!buku.aktif && <span className="tag-pratempah tag-sorok">Disorok</span>}
      </div>
      <div className="kad-buku-tajuk">{buku.tajuk}</div>
      <div className="kecil kelabu">{buku.penulis}</div>
      {tunjukKedai && buku.kedai && <div className="kad-buku-kedai"><Icon name="shield" size={12} stroke="#556B2F" width={2.2} />{buku.kedai.nama_kedai}</div>}
      <div className="harga">{rm(buku.harga)}</div>
    </Link>
  )
}
