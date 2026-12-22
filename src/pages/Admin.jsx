import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase, AUTHOR_FIELDS } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { masaLalu } from '../lib/utils'
import { Avatar, Lencana, TopBar, Memuat, Kosong } from '../components/ui'

const TAB = [['menunggu', 'Menunggu'], ['penjual', 'Penjual'], ['buku', 'Buku'], ['laporan', 'Laporan']]

export default function Admin() {
  const { profil } = useAuth()
  const [tab, setTab] = useState('menunggu')
  const [data, setData] = useState(null)

  async function muat() {
    setData(null)
    if (tab === 'menunggu') {
      const { data } = await supabase.from('seller_applications').select(`*, profil:profiles!seller_applications_user_id_fkey(${AUTHOR_FIELDS}, created_at)`).eq('status', 'menunggu').order('created_at')
      setData(data ?? [])
    } else if (tab === 'penjual') {
      const { data } = await supabase.from('sellers').select(`*, profil:profiles!sellers_user_id_fkey(${AUTHOR_FIELDS})`).order('created_at', { ascending: false })
      setData(data ?? [])
    } else if (tab === 'buku') {
      const { data } = await supabase.from('listings').select('id, tajuk, penulis, jenis, harga, kulit_url, pilihan_editor, aktif, bil_minat, bil_simpan, kedai:sellers!listings_seller_id_fkey(nama_kedai)').order('created_at', { ascending: false }).limit(200)
      setData(data ?? [])
    } else {
      const { data } = await supabase.from('reports').select(`*, pelapor:profiles!reports_reporter_id_fkey(${AUTHOR_FIELDS}), post:posts(id, isi), komen:comments(id, isi, post_id), profil:profiles!reports_profile_id_fkey(username, nama)`).eq('status', 'baru').order('created_at', { ascending: false })
      setData(data ?? [])
    }
  }
  useEffect(() => { if (profil?.is_admin) muat() }, [tab, profil?.is_admin]) // eslint-disable-line

  if (profil && !profil.is_admin) return <Navigate to="/" replace />
  if (!profil) return <Memuat />

  async function lulus(a) {
    if (!confirm(`Luluskan ${a.nama_kedai} sebagai penjual?`)) return
    const { error } = await supabase.rpc('luluskan_penjual', { p_id: a.id })
    if (error) return alert(error.message)
    muat()
  }
  async function tolak(a) {
    const catatan = prompt(`Sebab menolak ${a.nama_kedai}? (akan dilihat oleh pemohon)`)
    if (catatan === null) return
    const { error } = await supabase.rpc('tolak_penjual', { p_id: a.id, p_catatan: catatan.trim() || null })
    if (error) return alert(error.message)
    muat()
  }
  async function togolAktif(s) {
    if (!confirm(s.aktif ? `Gantung ${s.nama_kedai}? Semua bukunya akan disorok dari kedai.` : `Aktifkan semula ${s.nama_kedai}?`)) return
    const { error } = await supabase.rpc('set_penjual_aktif', { p_user: s.user_id, p_aktif: !s.aktif })
    if (error) return alert(error.message)
    muat()
  }
  async function togolEditor(b) {
    const { error } = await supabase.from('listings').update({ pilihan_editor: !b.pilihan_editor }).eq('id', b.id)
    if (error) return alert(error.message)
    setData((d) => d.map((x) => (x.id === b.id ? { ...x, pilihan_editor: !x.pilihan_editor } : x)))
  }
  async function laporan(r, status) {
    const { error } = await supabase.from('reports').update({ status }).eq('id', r.id)
    if (error) return alert(error.message)
    muat()
  }

  return (
    <>
      <TopBar tajuk="Panel admin" kembali />
      <div className="tab-baris" role="tablist">
        {TAB.map(([v, t]) => <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'aktif' : ''} onClick={() => setTab(v)}>{t}</button>)}
      </div>
      {data === null && <Memuat />}
      {data?.length === 0 && <Kosong ikon="check" tajuk="Tiada apa-apa di sini" teks={{ menunggu: 'Tiada permohonan penjual yang menunggu.', penjual: 'Belum ada penjual.', buku: 'Belum ada buku di Kedai.', laporan: 'Tiada laporan baharu.' }[tab]} />}

      {tab === 'menunggu' && data?.map((a) => (
        <div key={a.id} className="kad seksyen admin-kad">
          <div className="baris"><Avatar profil={a.profil} size={44} /><div className="flex1"><div className="nama-baris"><b>{a.nama_kedai}</b><Lencana peranan={a.jenis} /></div>
            <div className="kecil kelabu">@{a.profil?.username} · dihantar {masaLalu(a.created_at)} · ahli sejak {masaLalu(a.profil?.created_at)}</div></div></div>
          <dl className="admin-dl kecil">
            {a.ssm && <><dt>SSM</dt><dd>{a.ssm}</dd></>}
            <dt>Telefon</dt><dd>{a.telefon}</dd>
            <dt>Buku</dt><dd>{a.buku_dijual}</dd>
          </dl>
          <div className="baris"><button className="btn btn-garis btn-kecil bahaya flex1" onClick={() => tolak(a)}>Tolak</button>
            <Link to={`/u/${a.profil?.username}`} className="btn btn-garis btn-kecil flex1">Lihat profil</Link>
            <button className="btn btn-utama btn-kecil flex1" onClick={() => lulus(a)}>Luluskan</button></div>
        </div>
      ))}

      {tab === 'penjual' && data?.map((s) => (
        <div key={s.user_id} className="kad seksyen admin-kad">
          <div className="baris"><Avatar profil={s.profil} size={44} /><div className="flex1"><b>{s.nama_kedai}</b><div className="kecil kelabu">@{s.profil?.username} · {s.telefon ?? 'tiada telefon'}</div></div>
            <span className={'tag-pratempah statik' + (s.aktif ? ' tag-aktif' : ' tag-sorok')}>{s.aktif ? 'Aktif' : 'Digantung'}</span></div>
          <div className="baris"><Link to={`/kedai/${s.profil?.username}`} className="btn btn-garis btn-kecil flex1">Lihat kedai</Link>
            <button className={'btn btn-kecil flex1 ' + (s.aktif ? 'btn-garis bahaya' : 'btn-utama')} onClick={() => togolAktif(s)}>{s.aktif ? 'Gantung' : 'Aktifkan'}</button></div>
        </div>
      ))}

      {tab === 'buku' && data?.length > 0 && (
        <div className="kad seksyen">
          <p className="kecil kelabu">Tanda buku untuk dipaparkan dalam senarai <b>Pilihan editor</b> di Kedai.</p>
          {data.map((b) => (
            <div key={b.id} className="baris baris-bab">
              <Link to={`/kedai/buku/${b.id}`} className="flex1 hitam"><b>{b.tajuk}</b><span className="kecil kelabu blok">{b.kedai?.nama_kedai} · {b.jenis === 'ebook' ? 'Ebook' : 'Fizikal'} · {b.bil_minat} minat · {b.bil_simpan} simpan{!b.aktif ? ' · disorok' : ''}</span></Link>
              <button className={'btn btn-kecil ' + (b.pilihan_editor ? 'btn-utama' : 'btn-garis')} aria-pressed={b.pilihan_editor} onClick={() => togolEditor(b)}>{b.pilihan_editor ? '★ Pilihan editor' : 'Jadikan pilihan'}</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'laporan' && data?.map((r) => (
        <div key={r.id} className="kad seksyen admin-kad">
          <div className="kecil kelabu">Dilaporkan oleh @{r.pelapor?.username} · {masaLalu(r.created_at)}</div>
          <p className="kotak-catatan"><b>Sebab:</b> {r.sebab}</p>
          {r.post && <Link to={`/post/${r.post.id}`} className="kecil">Post: “{(r.post.isi || '(tiada teks)').slice(0, 100)}”</Link>}
          {r.komen && <Link to={`/post/${r.komen.post_id}`} className="kecil">Komen: “{r.komen.isi.slice(0, 100)}”</Link>}
          {r.profil && <Link to={`/u/${r.profil.username}`} className="kecil">Profil: @{r.profil.username}</Link>}
          <div className="baris"><button className="btn btn-garis btn-kecil flex1" onClick={() => laporan(r, 'ditolak')}>Abaikan</button>
            <button className="btn btn-utama btn-kecil flex1" onClick={() => laporan(r, 'tindakan')}>Tanda selesai</button></div>
        </div>
      ))}
    </>
  )
}
