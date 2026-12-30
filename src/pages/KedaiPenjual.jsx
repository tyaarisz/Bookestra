import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { LISTING_SELECT, nomborWa } from '../lib/kedai'
import Icon from '../components/Icon'
import KadBuku from '../components/KadBuku'
import { Avatar, Lencana, TopBar, Memuat, Kosong, Disahkan } from '../components/ui'
import BukuDipadam from '../components/BukuDipadam'

export default function KedaiPenjual() {
  const { username } = useParams()
  const { user } = useAuth()
  const [d, setD] = useState(undefined)
  const [buku, setBuku] = useState(null)
  const [sunting, setSunting] = useState(false)
  const [borang, setBorang] = useState({})

  async function muat() {
    const { data: p } = await supabase.from('profiles').select('*').eq('username', username).maybeSingle()
    if (!p) return setD(null)
    const { data: s } = await supabase.from('sellers').select('user_id, nama_kedai, penerangan, aktif, created_at, affiliate_aktif, boleh_hantar').eq('user_id', p.id).maybeSingle()
    if (!s) return setD(null)
    setD({ p, s })
    setBorang({ nama_kedai: s.nama_kedai, telefon: '', penerangan: s.penerangan ?? '' })
    if (s && user?.id === s.user_id) supabase.rpc('telefon_kedai_saya').then(({ data }) => setBorang((b) => ({ ...b, telefon: data ?? '' })))
    const { data } = await supabase.from('listings').select(LISTING_SELECT).eq('seller_id', p.id).is('dipadam_at', null).order('created_at', { ascending: false })
    setBuku(data ?? [])
  }
  useEffect(() => { muat() }, [username]) // eslint-disable-line

  if (d === undefined) return <><TopBar tajuk="Kedai" kembali /><Memuat /></>
  if (d === null) return <><TopBar tajuk="Kedai" kembali /><Kosong ikon="store" tajuk="Kedai tidak ditemui" teks="Pengguna ini bukan penjual di MyBookestra."><Link to="/kedai" className="btn btn-utama">Ke Kedai</Link></Kosong></>
  const { p, s } = d
  const milik = user?.id === p.id

  async function simpan(e) {
    e.preventDefault()
    if (borang.telefon && !nomborWa(borang.telefon)) return alert('Nombor telefon tidak sah. Contoh: 012-345 6789')
    const { error } = await supabase.from('sellers').update({ nama_kedai: borang.nama_kedai.trim(), telefon: borang.telefon.trim() || null, penerangan: borang.penerangan.trim() || null }).eq('user_id', p.id)
    if (error) return alert('Tidak berjaya menyimpan: ' + error.message)
    setSunting(false); muat()
  }

  return (
    <>
      <TopBar tajuk={s.nama_kedai} kembali kanan={milik && <Link to="/jual/tambah" className="btn btn-utama btn-kecil"><Icon name="plus" size={16} stroke="#fff" width={2.4} />Tambah buku</Link>} />
      <div className="kad seksyen">
        <div className="baris">
          <Avatar profil={p} size={64} />
          <div className="flex1">
            <div className="nama-baris"><h1 className="profil-nama">{s.nama_kedai}</h1>{p.disahkan && <Disahkan size={18} />}</div>
            <Link to={`/u/${p.username}`} className="kecil kelabu">@{p.username}</Link>
          </div>
        </div>
        <div className="baris kecil-jarak"><Lencana peranan={p.peranan} /><span className="lencana-penjual"><Icon name="shield" size={12} stroke="#556B2F" width={2.2} />Penjual disahkan</span>{!s.aktif && <span className="tag-pratempah tag-sorok statik">Digantung</span>}</div>
        {s.penerangan && <p className="bio">{s.penerangan}</p>}
        {milik && !sunting && (
          <div className="nota-milik kecil">
            {!s.boleh_hantar && <p className="ralat">Tambah alamat pickup di <Link to="/jual/hasil">Hasil jualan</Link> supaya pembeli boleh membeli buku fizikal anda.</p>}
            <div className="baris baris-balut"><button className="btn btn-garis btn-kecil" onClick={() => setSunting(true)}>Sunting maklumat kedai</button><Link to="/jual/hasil" className="btn btn-garis btn-kecil">Hasil jualan & akaun bank</Link><Link to="/pesanan?tab=jualan" className="btn btn-garis btn-kecil">Pesanan</Link></div>
          </div>
        )}
        {milik && sunting && (
          <form onSubmit={simpan} className="borang">
            <label>Nama kedai<input required minLength={2} maxLength={80} value={borang.nama_kedai} onChange={(e) => setBorang({ ...borang, nama_kedai: e.target.value })} /></label>
            <label>Telefon perniagaan<input inputMode="tel" maxLength={20} value={borang.telefon} onChange={(e) => setBorang({ ...borang, telefon: e.target.value })} placeholder="012-345 6789" /><span className="kecil kelabu">Untuk dihubungi oleh pasukan MyBookestra. Tidak dipaparkan kepada pembeli.</span></label>
            <label>Penerangan kedai<textarea rows={3} maxLength={600} value={borang.penerangan} onChange={(e) => setBorang({ ...borang, penerangan: e.target.value })} /></label>
            <div className="baris"><button className="btn btn-utama btn-kecil">Simpan</button><button type="button" className="btn btn-garis btn-kecil" onClick={() => setSunting(false)}>Batal</button></div>
          </form>
        )}
      </div>
      <section className="kad seksyen">
        <h2 className="seksyen-tajuk">Buku ({buku?.filter((b) => b.aktif || milik).length ?? 0})</h2>
        {buku === null ? <Memuat /> : buku.length === 0
          ? <Kosong ikon="book" tajuk="Belum ada buku" teks={milik ? 'Tambah buku pertama anda untuk mula menjual.' : 'Kedai ini belum menyenaraikan buku.'}>{milik && <Link to="/jual/tambah" className="btn btn-utama">Tambah buku</Link>}</Kosong>
          : <div className="grid-buku">{buku.map((b) => <KadBuku key={b.id} buku={b} tunjukKedai={false} />)}</div>}
      </section>
      {milik && <BukuDipadam />}
    </>
  )
}
