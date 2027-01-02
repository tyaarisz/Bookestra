import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase, AUTHOR_FIELDS } from '../lib/supabase'
import { senKeRm } from '../lib/affiliate'
import { useAuth } from '../lib/auth'
import { masaLalu } from '../lib/utils'
import AdminBayaran from '../components/AdminBayaran'
import AdminHantar from '../components/AdminHantar'
import AdminStatistik from '../components/AdminStatistik'
import { Avatar, Lencana, Disahkan, TopBar, Memuat, Kosong } from '../components/ui'

const TAB = [['statistik', 'Statistik'], ['menunggu', 'Penjual baru'], ['pengesahan', 'Pengesahan ✓'], ['bayaran', 'Bayaran'], ['hantar', 'Penghantaran'], ['affiliate', 'Affiliate'], ['penjual', 'Penjual'], ['buku', 'Buku'], ['laporan', 'Laporan']]

export default function Admin() {
  const { profil, user, memuat } = useAuth()
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'statistik')
  const [data, setData] = useState(null)

  async function muat() {
    setData(null)
    if (tab === 'menunggu') {
      const { data } = await supabase.from('seller_applications').select(`*, profil:profiles!seller_applications_user_id_fkey(${AUTHOR_FIELDS}, created_at)`).eq('status', 'menunggu').order('created_at')
      setData(data ?? [])
    } else if (tab === 'pengesahan') {
      const { data: m } = await supabase.from('verification_requests').select(`*, profil:profiles!verification_requests_user_id_fkey(${AUTHOR_FIELDS}, created_at, pengikut:bil_pengikut)`).eq('status', 'menunggu').order('created_at')
      const { data: d } = await supabase.from('profiles').select(AUTHOR_FIELDS).eq('disahkan', true).order('nama')
      setData([...(m ?? []).map((x) => ({ ...x, _m: true })), ...(d ?? []).map((p) => ({ id: 'd' + p.id, profil: p, _d: true }))])
    } else if (tab === 'affiliate') {
      const [m, k, a] = await Promise.all([
        supabase.from('affiliate_applications').select(`*, kedai:sellers!affiliate_applications_seller_id_fkey(nama_kedai, profil:profiles!sellers_user_id_fkey(${AUTHOR_FIELDS}))`).eq('status', 'menunggu').order('created_at'),
        supabase.rpc('admin_komisen_tertunggak'),
        supabase.from('sellers').select(`user_id, nama_kedai, profil:profiles!sellers_user_id_fkey(${AUTHOR_FIELDS})`).eq('affiliate_aktif', true).order('nama_kedai'),
      ])
      setData([...(m.data ?? []).map((x) => ({ ...x, _m: true })), ...(k.data ?? []).map((x) => ({ ...x, id: 'k' + x.affiliate_id, _k: true })), ...(a.data ?? []).map((x) => ({ ...x, id: 'a' + x.user_id, _a: true }))])
    } else if (tab === 'bayaran' || tab === 'hantar' || tab === 'statistik') {
      setData([])
    } else if (tab === 'penjual') {
      const [{ data: d0 }, { data: tel }] = await Promise.all([supabase.from('sellers').select(`user_id, nama_kedai, penerangan, aktif, created_at, affiliate_aktif, boleh_hantar, profil:profiles!sellers_user_id_fkey(${AUTHOR_FIELDS})`).order('created_at', { ascending: false }), supabase.rpc('admin_telefon_penjual')])
      const data = (d0 ?? []).map((x) => ({ ...x, telefon: tel?.find((t) => t.user_id === x.user_id)?.telefon ?? null }))
      setData(data ?? [])
    } else if (tab === 'buku') {
      const { data } = await supabase.from('listings').select('id, tajuk, penulis, jenis, harga, kulit_url, pilihan_editor, aktif, dipadam_at, bil_minat, bil_simpan, kedai:sellers!listings_seller_id_fkey(nama_kedai)').order('created_at', { ascending: false }).limit(200)
      setData(data ?? [])
    } else {
      const { data } = await supabase.from('reports').select(`*, pelapor:profiles!reports_reporter_id_fkey(${AUTHOR_FIELDS}), post:posts(id, isi), komen:comments(id, isi, post_id), profil:profiles!reports_profile_id_fkey(username, nama)`).eq('status', 'baru').order('created_at', { ascending: false })
      setData(data ?? [])
    }
  }
  useEffect(() => { if (profil?.is_admin) muat() }, [tab, profil?.is_admin]) // eslint-disable-line

  if (!memuat && !user) return <Navigate to="/log-masuk" state={{ dari: window.location.pathname + window.location.search }} replace />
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
  async function sahkan(v) {
    if (!confirm(`Beri tanda ✓ kepada ${v.profil?.nama}?`)) return
    const { error } = await supabase.rpc('luluskan_pengesahan', { p_id: v.id })
    if (error) return alert(error.message)
    muat()
  }
  async function tolakSah(v) {
    const catatan = prompt(`Sebab menolak pengesahan ${v.profil?.nama}? (akan dilihat oleh pemohon)`)
    if (catatan === null) return
    const { error } = await supabase.rpc('tolak_pengesahan', { p_id: v.id, p_catatan: catatan.trim() || null })
    if (error) return alert(error.message)
    muat()
  }
  async function tarikSah(p) {
    if (!confirm(`Tarik balik tanda ✓ daripada ${p.nama}?`)) return
    const { error } = await supabase.rpc('set_disahkan', { p_user: p.id, p_nilai: false })
    if (error) return alert(error.message)
    muat()
  }
  async function lulusAff(a) {
    if (!confirm(`Luluskan ${a.kedai?.nama_kedai} untuk program affiliate?`)) return
    const { error } = await supabase.rpc('luluskan_affiliate', { p_id: a.id })
    if (error) return alert(error.message)
    muat()
  }
  async function tolakAff(a) {
    const catatan = prompt(`Sebab menolak ${a.kedai?.nama_kedai}? (akan dilihat oleh pemohon)`)
    if (catatan === null) return
    const { error } = await supabase.rpc('tolak_affiliate', { p_id: a.id, p_catatan: catatan.trim() || null })
    if (error) return alert(error.message)
    muat()
  }
  async function hentiAff(s) {
    if (!confirm(`Keluarkan ${s.nama_kedai} daripada program affiliate? Komisen pada buku mereka tidak lagi dikira untuk jualan baharu.`)) return
    const { error } = await supabase.rpc('set_affiliate_aktif', { p_seller: s.user_id, p_nilai: false })
    if (error) return alert(error.message)
    muat()
  }
  async function tandaDibayar(k) {
    if (!confirm(`Sahkan anda telah memindahkan ${senKeRm(k.jumlah_sen)} kepada ${k.nama} (@${k.username})?`)) return
    const { error } = await supabase.rpc('tanda_komisen_dibayar', { p_affiliate: k.affiliate_id })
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
      <div className="tab-baris tab-skrol" role="tablist">
        {TAB.map(([v, t]) => <button key={v} role="tab" aria-selected={tab === v} className={tab === v ? 'aktif' : ''} onClick={() => setTab(v)}>{t}</button>)}
      </div>
      {data === null && <Memuat />}
      {!['bayaran', 'hantar', 'statistik'].includes(tab) && data?.length === 0 && <Kosong ikon="check" tajuk="Tiada apa-apa di sini" teks={{ menunggu: 'Tiada permohonan penjual yang menunggu.', pengesahan: 'Tiada permohonan pengesahan.', affiliate: 'Tiada permohonan, komisen tertunggak atau penjual affiliate.', penjual: 'Belum ada penjual.', buku: 'Belum ada buku di Kedai.', laporan: 'Tiada laporan baharu.' }[tab]} />}

      {tab === 'statistik' && <AdminStatistik />}
      {tab === 'bayaran' && <AdminBayaran />}
      {tab === 'hantar' && <AdminHantar />}
      {tab === 'affiliate' && data?.some((x) => x._m) && <h2 className="seksyen-tajuk seksyen-luar">Permohonan program affiliate</h2>}
      {tab === 'affiliate' && data?.filter((x) => x._m).map((a) => (
        <div key={a.id} className="kad seksyen admin-kad">
          <div className="baris"><Avatar profil={a.kedai?.profil} size={44} /><div className="flex1"><b>{a.kedai?.nama_kedai}</b>
            <div className="kecil kelabu">@{a.kedai?.profil?.username} · dihantar {masaLalu(a.created_at)}</div></div></div>
          <p className="kotak-catatan">{a.sebab}</p>
          <div className="baris"><button className="btn btn-garis btn-kecil bahaya flex1" onClick={() => tolakAff(a)}>Tolak</button>
            <Link to={`/kedai/${a.kedai?.profil?.username}`} className="btn btn-garis btn-kecil flex1">Lihat kedai</Link>
            <button className="btn btn-utama btn-kecil flex1" onClick={() => lulusAff(a)}>Luluskan</button></div>
        </div>
      ))}
      {tab === 'affiliate' && data?.some((x) => x._k) && (
        <div className="kad seksyen">
          <h2 className="seksyen-tajuk">Komisen perlu dibayar</h2>
          <p className="kecil kelabu">Pindahkan jumlah ini kepada affiliate melalui perbankan dalam talian, kemudian tekan “Dah dibayar”.</p>
          {data.filter((x) => x._k).map((k) => (
            <div key={k.id} className="baris baris-bab">
              <Link to={`/u/${k.username}`} className="flex1 hitam"><b>{k.nama}</b><span className="kecil kelabu blok">@{k.username} · {k.jualan} jualan</span></Link>
              <b>{senKeRm(k.jumlah_sen)}</b>
              <button className="btn btn-utama btn-kecil" onClick={() => tandaDibayar(k)}>Dah dibayar</button>
            </div>
          ))}
        </div>
      )}
      {tab === 'affiliate' && data?.some((x) => x._a) && (
        <div className="kad seksyen">
          <h2 className="seksyen-tajuk">Penjual dalam program</h2>
          {data.filter((x) => x._a).map((s) => (
            <div key={s.id} className="baris baris-bab">
              <Avatar profil={s.profil} size={36} /><Link to={`/kedai/${s.profil?.username}`} className="flex1 hitam"><b>{s.nama_kedai}</b><span className="kecil kelabu blok">@{s.profil?.username}</span></Link>
              <button className="btn btn-garis btn-kecil bahaya" onClick={() => hentiAff(s)}>Keluarkan</button>
            </div>
          ))}
        </div>
      )}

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

      {tab === 'pengesahan' && data?.filter((v) => v._m).map((v) => (
        <div key={v.id} className="kad seksyen admin-kad">
          <div className="baris"><Avatar profil={v.profil} size={44} /><div className="flex1"><div className="nama-baris"><b>{v.profil?.nama}</b><Lencana peranan={v.profil?.peranan} /></div>
            <div className="kecil kelabu">@{v.profil?.username} · {v.profil?.pengikut ?? 0} pengikut · dihantar {masaLalu(v.created_at)}</div></div></div>
          <p className="kotak-catatan">{v.sebab}</p>
          {v.pautan && <a href={v.pautan} target="_blank" rel="noopener noreferrer nofollow" className="kecil">{v.pautan}</a>}
          <div className="baris"><button className="btn btn-garis btn-kecil bahaya flex1" onClick={() => tolakSah(v)}>Tolak</button>
            <Link to={`/u/${v.profil?.username}`} className="btn btn-garis btn-kecil flex1">Lihat profil</Link>
            <button className="btn btn-utama btn-kecil flex1" onClick={() => sahkan(v)}>Beri ✓</button></div>
        </div>
      ))}
      {tab === 'pengesahan' && data?.some((v) => v._d) && (
        <div className="kad seksyen">
          <h2 className="seksyen-tajuk">Akaun disahkan</h2>
          {data.filter((v) => v._d).map(({ profil: p }) => (
            <div key={p.id} className="baris baris-bab">
              <Avatar profil={p} size={36} /><Link to={`/u/${p.username}`} className="flex1 hitam"><b>{p.nama}</b> <Disahkan /><span className="kecil kelabu blok">@{p.username}</span></Link>
              {p.username !== 'bookestra' && <button className="btn btn-garis btn-kecil bahaya" onClick={() => tarikSah(p)}>Tarik balik</button>}
            </div>
          ))}
        </div>
      )}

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
              <Link to={`/kedai/buku/${b.id}`} className="flex1 hitam"><b>{b.tajuk}</b><span className="kecil kelabu blok">{b.kedai?.nama_kedai} · {b.jenis === 'ebook' ? 'Ebook' : 'Fizikal'} · {b.bil_minat} minat · {b.bil_simpan} simpan{b.dipadam_at ? ' · dipadam oleh penjual (disimpan untuk pembeli)' : !b.aktif ? ' · disorok' : ''}</span></Link>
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
