import { Link } from 'react-router-dom'
import Icon from './Icon'
import Kulit from './Kulit'
import { STATUS } from '../lib/karya'
import { ringkasNombor } from '../lib/utils'

export function StatusCerita({ status }) {
  return <span className={`status-cerita status-${status}`}>{STATUS[status]}</span>
}

export function Statistik({ s, kecil }) {
  const sz = kecil ? 14 : 16
  return (
    <span className="stat-cerita">
      <span><Icon name="eye" size={sz} />{ringkasNombor(s.bil_bacaan)}</span>
      <span><Icon name="star" size={sz} />{ringkasNombor(s.bil_undi)}</span>
      <span><Icon name="list" size={sz} />{s.bil_bab} bab</span>
    </span>
  )
}

// Baris cerita: kulit kecil + maklumat
export default function KadCerita({ s, ke, meta, kemajuan, kanan }) {
  return (
    <Link to={ke ?? `/cerita/${s.id}`} className="baris-cerita">
      <Kulit buku={{ id: s.id, tajuk: s.tajuk, penulis: s.author?.nama ?? '', kulit_url: s.kulit_url }} lebar={56} />
      <span className="flex1">
        <span className="baris-cerita-atas"><b>{s.tajuk}</b>{kanan}</span>
        <span className="kecil kelabu blok">{meta ?? s.author?.nama}</span>
        {kemajuan != null && <span className="bar-kecil" aria-hidden="true"><span style={{ width: `${Math.min(100, kemajuan)}%` }} /></span>}
        {kemajuan == null && <Statistik s={s} kecil />}
      </span>
    </Link>
  )
}
