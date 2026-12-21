import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import Icon from '../components/Icon'
import { Avatar, Lencana, Disahkan, Memuat } from '../components/ui'

const MEDAN = 'id, username, nama, peranan, avatar_url, disahkan, bio, bil_pengikut'

export default function Teroka() {
  const { user } = useAuth()
  const [cari, setCari] = useState('')
  const [hasil, setHasil] = useState(null)
  const [cadangan, setCadangan] = useState(null)
  const [diikuti, setDiikuti] = useState(new Set())

  useEffect(() => {
    (async () => {
      let q = supabase.from('profiles').select(MEDAN).order('bil_pengikut', { ascending: false }).limit(12)
      if (user) q = q.neq('id', user.id)
      const { data } = await q
      setCadangan(data ?? [])
      if (user) {
        const { data: f } = await supabase.from('follows').select('following_id').eq('follower_id', user.id)
        setDiikuti(new Set((f ?? []).map((r) => r.following_id)))
      }
    })()
  }, [user?.id])

  useEffect(() => {
    const t = cari.trim().replace(/[%,()]/g, '')
    if (t.length < 2) { setHasil(null); return }
    const id = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select(MEDAN).or(`nama.ilike.%${t}%,username.ilike.%${t.replace(/^@/, '')}%`).limit(20)
      setHasil(data ?? [])
    }, 300)
    return () => clearTimeout(id)
  }, [cari])

  async function ikut(p) {
    if (!user) return
    const sedang = diikuti.has(p.id)
    const s = new Set(diikuti); sedang ? s.delete(p.id) : s.add(p.id); setDiikuti(s)
    if (sedang) await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', p.id)
    else await supabase.from('follows').insert({ follower_id: user.id, following_id: p.id })
  }

  const Baris = ({ p }) => (
    <div className="orang">
      <Avatar profil={p} size={48} />
      <div className="orang-teks">
        <div className="nama-baris"><Link to={`/u/${p.username}`} className="nama">{p.nama}</Link>{p.disahkan && <Disahkan size={14} />}<Lencana peranan={p.peranan} /></div>
        <div className="kecil kelabu">@{p.username}{p.bio ? ` · ${p.bio}` : ''}</div>
      </div>
      {user && user.id !== p.id && (
        <button className={'btn btn-kecil ' + (diikuti.has(p.id) ? 'btn-garis' : 'btn-utama')} onClick={() => ikut(p)} aria-pressed={diikuti.has(p.id)}>
          {diikuti.has(p.id) ? 'Mengikuti' : 'Ikuti'}
        </button>
      )}
    </div>
  )

  return (
    <>
      <header className="topbar"><h1 className="topbar-tajuk besar">Teroka</h1></header>
      <div className="kotak-cari">
        <label className="sr" htmlFor="cari">Cari</label>
        <div className="input-cari"><Icon name="search" size={20} /><input id="cari" type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari penulis, pembaca, penerbit" autoComplete="off" /></div>
      </div>
      {hasil ? (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk">Hasil carian</h2>
          {hasil.length === 0 ? <p className="kelabu kecil">Tiada padanan untuk “{cari}”.</p> : hasil.map((p) => <Baris key={p.id} p={p} />)}
        </section>
      ) : (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk">Cadangan untuk diikuti</h2>
          {cadangan === null ? <Memuat /> : cadangan.length === 0 ? <p className="kelabu kecil">Belum ada ahli lain. Jemput rakan penulis anda!</p> : cadangan.map((p) => <Baris key={p.id} p={p} />)}
        </section>
      )}
    </>
  )
}
