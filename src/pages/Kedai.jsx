import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { KATEGORI, LISTING_SELECT, statusPenjual } from '../lib/kedai'
import Icon from '../components/Icon'
import KadBuku from '../components/KadBuku'
import { Avatar, Lencana, Memuat, Kosong, Loceng } from '../components/ui'

export default function Kedai() {
  const { user } = useAuth()
  const [kategori, setKategori] = useState('Semua')
  const [cari, setCari] = useState('')
  const [buku, setBuku] = useState(null)
  const [kedai, setKedai] = useState([])
  const [saya, setSaya] = useState(null)

  useEffect(() => {
    supabase.from('sellers').select('user_id, nama_kedai, profil:profiles!sellers_user_id_fkey(id, username, nama, peranan, avatar_url, disahkan)')
      .eq('aktif', true).limit(12).then(({ data }) => setKedai(data ?? []))
  }, [])
  useEffect(() => { statusPenjual(user?.id).then(setSaya) }, [user?.id])

  useEffect(() => {
    const t = setTimeout(async () => {
      setBuku(null)
      let q = supabase.from('listings').select(LISTING_SELECT).eq('aktif', true).order('created_at', { ascending: false }).limit(40)
      if (kategori === 'Pra-tempah') q = q.eq('pra_tempah', true)
      else if (kategori !== 'Semua') q = q.eq('kategori', kategori)
      const s = cari.trim().replace(/[%,()]/g, '')
      if (s.length >= 2) q = q.or(`tajuk.ilike.%${s}%,penulis.ilike.%${s}%`)
      const { data } = await q
      setBuku((data ?? []).filter((b) => b.kedai?.aktif))
    }, cari ? 300 : 0)
    return () => clearTimeout(t)
  }, [kategori, cari])

  return (
    <>
      <header className="topbar"><h1 className="topbar-tajuk besar">Kedai</h1>
        <div className="topbar-kanan">{saya?.penjual?.aktif && <Link to="/jual/tambah" className="btn btn-utama btn-kecil"><Icon name="plus" size={16} stroke="#fff" width={2.4} />Tambah buku</Link>}<Loceng /></div>
      </header>
      <div className="kad kedai-atas">
        <div className="sepanduk">
          <div className="sepanduk-teks">
            <div className="sepanduk-label">KEDAI EKSKLUSIF</div>
            <div className="sepanduk-tajuk">Buku terus dari penulis &amp; penerbit disahkan</div>
            <div className="sepanduk-kecil">Setiap penjual disemak oleh pasukan Bookestra.</div>
          </div>
          <span className="sepanduk-ikon"><Icon name="shield" size={30} stroke="#fff" /></span>
        </div>
        <div className="input-cari"><Icon name="search" size={20} /><label className="sr" htmlFor="cari-buku">Cari buku</label>
          <input id="cari-buku" type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari tajuk atau penulis" autoComplete="off" /></div>
        <div className="cip-baris kecil-pad" role="tablist" aria-label="Kategori">
          {['Semua', ...KATEGORI, 'Pra-tempah'].map((k) => (
            <button key={k} role="tab" aria-selected={kategori === k} className={'cip' + (kategori === k ? ' aktif' : '')} onClick={() => setKategori(k)}>{k}</button>
          ))}
        </div>
      </div>

      <section className="kad seksyen">
        <h2 className="seksyen-tajuk">{kategori === 'Semua' && !cari ? 'Buku terbaharu' : 'Hasil'}</h2>
        {buku === null ? <Memuat /> : buku.length === 0
          ? <Kosong ikon="book" tajuk="Belum ada buku di sini" teks={cari ? `Tiada padanan untuk “${cari}”.` : 'Buku daripada penjual disahkan akan muncul di sini.'} />
          : <div className="grid-buku">{buku.map((b) => <KadBuku key={b.id} buku={b} />)}</div>}
      </section>

      {kedai.length > 0 && (
        <section className="kad seksyen">
          <h2 className="seksyen-tajuk">Kedai penjual</h2>
          <div className="baris-kedai">
            {kedai.map((k) => k.profil && (
              <Link key={k.user_id} to={`/kedai/${k.profil.username}`} className="kad-kedai">
                <Avatar profil={k.profil} size={48} link={false} />
                <b>{k.nama_kedai}</b>
                <Lencana peranan={k.profil.peranan} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {user && saya && !saya.penjual && (
        <Link to="/jual/mohon" className="kad ajak-jual">
          <span className="ajak-ikon"><Icon name="store" size={24} stroke="#0F766E" /></span>
          <span><b>Penulis atau penerbit?</b><br /><span className="kecil kelabu">{saya.permohonan?.status === 'menunggu' ? 'Permohonan anda sedang disemak.' : 'Mohon untuk menjual buku anda di sini.'}</span></span>
          <Icon name="chev" size={18} stroke="#5B6270" />
        </Link>
      )}
    </>
  )
}
