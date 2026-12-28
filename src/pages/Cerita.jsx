import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { STORY_SELECT, labelBab } from '../lib/karya'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import { StatusCerita, Statistik } from '../components/KadCerita'
import { Avatar, TopBar, Memuat, Kosong } from '../components/ui'

export default function Cerita() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const [s, setS] = useState(undefined)
  const [bab, setBab] = useState([])
  const [rak, setRak] = useState(null)

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('stories').select(STORY_SELECT).eq('id', id).maybeSingle()
      setS(data ?? null)
      if (!data) return
      const { data: c } = await supabase.from('chapters').select('id, no, tajuk, label, status, terbit_at, bil_perkataan').eq('story_id', id).order('no')
      setBab(c ?? [])
      if (user) {
        const { data: l } = await supabase.from('library').select('*').eq('user_id', user.id).eq('story_id', id).maybeSingle()
        setRak(l)
      }
    })()
  }, [id, user?.id])

  if (s === undefined) return <><TopBar tajuk="" kembali /><Memuat /></>
  if (s === null) return <><TopBar tajuk="" kembali /><Kosong tajuk="Cerita tidak ditemui" teks="Cerita ini mungkin masih draf atau telah dipadam." /></>

  const milik = user?.id === s.author_id
  const terbit = bab.filter((b) => b.status === 'terbit')
  const seterusnya = rak?.bab_terakhir ? Math.min(rak.bab_terakhir + 1, terbit.length) : 1
  const babBaharu = terbit.length && terbit[terbit.length - 1]

  async function togolRak() {
    if (!user) return nav('/log-masuk')
    if (rak) {
      await supabase.from('library').delete().eq('user_id', user.id).eq('story_id', id)
      setRak(null)
    } else {
      const { data } = await supabase.from('library').insert({ user_id: user.id, story_id: id }).select().single()
      setRak(data)
    }
  }
  const salin = () => { navigator.clipboard?.writeText(location.href); alert('Pautan cerita disalin.') }

  return (
    <>
      <TopBar tajuk="" kembali kanan={<>
        {milik && <Link to={`/tulis/cerita/${s.id}`} className="btn btn-garis btn-kecil">Sunting</Link>}
        <button className="ikon-btn" aria-label="Salin pautan cerita" onClick={salin}><Icon name="send" size={20} /></button>
      </>} />
      <div className="kad cerita-atas">
        <Kulit buku={{ id: s.id, tajuk: s.tajuk, penulis: s.author?.nama, kulit_url: s.kulit_url }} lebar={140} />
        <h1>{s.tajuk}</h1>
        <Link to={`/u/${s.author?.username}`} className="baris pautan-penulis"><Avatar profil={s.author} size={28} link={false} /><b>{s.author?.nama}</b></Link>
        <Statistik s={s} />
        {terbit.length > 0
          ? <div className="baris lebar-penuh">
            <Link to={`/cerita/${s.id}/bab/${seterusnya}`} className="btn btn-utama flex1 btn-besar">{rak?.bab_terakhir ? `Sambung Bab ${seterusnya}` : 'Mula membaca'}</Link>
            {!milik && <button className={'btn btn-ikon-besar ' + (rak ? 'btn-utama-lembut' : 'btn-garis')} aria-pressed={!!rak} aria-label={rak ? 'Buang dari Rak' : 'Tambah ke Rak'} onClick={togolRak}><Icon name={rak ? 'check' : 'plus'} size={22} width={rak ? 2.6 : 1.8} /></button>}
          </div>
          : <p className="kecil kelabu">{milik ? 'Terbitkan bab pertama supaya pembaca boleh mula membaca.' : 'Belum ada bab diterbitkan.'}</p>}
      </div>
      <section className="kad seksyen">
        <div className="baris kecil-jarak">
          <StatusCerita status={s.status} />
          <span className="cip-kecil">{s.genre}</span>
          {(s.tags ?? []).map((t) => <span key={t} className="cip-kecil">#{t}</span>)}
        </div>
        {s.sinopsis && <p className="teks-post">{s.sinopsis}</p>}
        {s.jadual && <div className="kecil kelabu">{s.jadual}</div>}
      </section>
      <section className="kad seksyen">
        <h2 className="seksyen-tajuk">Senarai bab</h2>
        {(milik ? bab : terbit).length === 0 && <p className="kecil kelabu">Tiada bab lagi.</p>}
        <div>
          {(milik ? bab : terbit).map((c) => (
            <Link key={c.id} to={c.status === 'terbit' ? `/cerita/${s.id}/bab/${c.no}` : `/tulis/cerita/${s.id}/bab/${c.id}`} className="baris-bab">
              <span className="flex1">{c.tajuk && c.tajuk.trim().toLowerCase() !== labelBab(c).toLowerCase() && <span className="kecil kelabu blok">{labelBab(c)}</span>}<b>{c.tajuk || labelBab(c)}</b></span>
              {c.status === 'draf'
                ? <span className="status-cerita status-draf">Draf</span>
                : <span className={'kecil ' + (babBaharu?.id === c.id && Date.now() - new Date(c.terbit_at) < 7 * 864e5 ? 'tebal hijau' : 'kelabu')}>
                  {babBaharu?.id === c.id && Date.now() - new Date(c.terbit_at) < 7 * 864e5 ? 'Baharu' : new Date(c.terbit_at).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short' })}</span>}
              {rak?.bab_terakhir >= c.no && c.status === 'terbit' && <Icon name="check" size={16} stroke="#556B2F" width={2.6} />}
              <Icon name="chev" size={16} stroke="#5B6270" />
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
