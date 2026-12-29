import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase, AUTHOR_FIELDS } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { masaLalu } from '../lib/utils'
import Icon from '../components/Icon'
import { Avatar, Memuat, Kosong } from '../components/ui'

const GAYA = {
  suka: ['heart', '#BE123C', 'menyukai post anda'],
  komen: ['comment', '#556B2F', 'mengulas post anda'],
  balas: ['comment', '#556B2F', 'membalas komen anda'],
  ikut: ['user', '#1D4ED8', 'mula mengikuti anda'],
  kongsi: ['repost', '#7C3AED', 'berkongsi semula post anda'],
  sebut: ['comment', '#A1490B', 'menyebut anda'],
  bab_baru: ['bookopen', '#556B2F', 'menerbitkan bab baharu'],
  komen_bab: ['comment', '#556B2F', 'mengulas bab dalam karya anda'],
  undi_bab: ['star', '#B45309', 'mengundi bab anda'],
  penjual_lulus: ['store', '#556B2F', 'meluluskan permohonan penjual anda. Kedai anda kini dibuka!'],
  penjual_tolak: ['store', '#BE123C', 'telah menyemak permohonan penjual anda'],
  disahkan: ['check', '#556B2F', 'mengesahkan akaun anda. Tanda ✓ kini dipaparkan di sebelah nama anda!'],
  pengesahan_tolak: ['check', '#BE123C', 'telah menyemak permohonan pengesahan anda'],
  affiliate_lulus: ['megaphone', '#556B2F', 'meluluskan kedai anda untuk program affiliate. Tetapkan kadar komisen di borang sunting ebook anda.'],
  affiliate_tolak: ['megaphone', '#BE123C', 'telah menyemak permohonan program affiliate anda'],
  affiliate_jualan: ['megaphone', '#556B2F', 'menjual ebook melalui pautan affiliate anda. Komisen telah direkodkan!'],
  ebook_terjual: ['bookopen', '#556B2F', 'membeli ebook anda. Ebook telah masuk ke Rak pembeli secara automatik.'],
  buku_terjual: ['store', '#556B2F', 'membeli buku fizikal anda. Buka Pesanan untuk mencetak airway bill.'],
  pesanan_dihantar: ['store', '#556B2F', 'telah menghantar buku anda. Jejak penghantaran di halaman Pesanan.'],
}
const PASUKAN = ['penjual_lulus', 'penjual_tolak', 'disahkan', 'pengesahan_tolak', 'affiliate_lulus', 'affiliate_tolak']

function kumpulan(t) {
  const j = (Date.now() - new Date(t)) / 36e5
  return j < 24 ? 'Hari ini' : j < 24 * 7 ? 'Minggu ini' : 'Lebih awal'
}

export default function Notifikasi() {
  const { user, profil, kiraBelumBaca } = useAuth()
  const [senarai, setSenarai] = useState(undefined)

  async function muat() {
    const { data } = await supabase.from('notifications')
      .select(`*, actor:profiles!notifications_actor_id_fkey(${AUTHOR_FIELDS}), post:posts(id, isi, petikan), comment:comments(id, isi), story:stories(id, tajuk), chapter:chapters(id, no, tajuk)`)
      .eq('recipient_id', user.id).order('created_at', { ascending: false }).limit(60)
    setSenarai(data ?? [])
  }

  useEffect(() => {
    if (!user) return
    muat()
    const ch = supabase.channel('senarai-notif')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${user.id}` }, muat)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [user?.id]) // eslint-disable-line

  if (!user) return <Navigate to="/log-masuk" replace />

  async function tandaSemua() {
    await supabase.from('notifications').update({ dibaca: true }).eq('recipient_id', user.id).eq('dibaca', false)
    setSenarai((s) => s.map((n) => ({ ...n, dibaca: true })))
    kiraBelumBaca()
  }
  async function tanda(n) {
    if (n.dibaca) return
    await supabase.from('notifications').update({ dibaca: true }).eq('id', n.id)
    kiraBelumBaca()
  }

  let label = ''
  return (
    <>
      <header className="topbar">
        <h1 className="topbar-tajuk besar">Notifikasi</h1>
        <div className="topbar-kanan">{senarai?.some((n) => !n.dibaca) && <button className="pautan kecil tebal" onClick={tandaSemua}>Tanda semua dibaca</button>}</div>
      </header>
      {senarai === undefined && <Memuat />}
      {senarai?.length === 0 && <Kosong ikon="bell" tajuk="Tiada notifikasi lagi" teks="Bila orang menyukai, mengulas atau mengikuti anda, ia akan muncul di sini." />}
      <div className="notif-senarai">
        {senarai?.map((n) => {
          const [ikon, warna, ayat] = GAYA[n.jenis] ?? ['bell', '#556B2F', '']
          const ke = n.jenis === 'ikut' ? `/u/${n.actor.username}` : n.jenis.startsWith('penjual') ? '/jual/mohon' : n.jenis === 'affiliate_jualan' && n.listing_id ? `/kedai/buku/${n.listing_id}` : n.jenis.startsWith('affiliate') ? '/kedai?tab=affiliate' : n.jenis.includes('sah') ? '/tetapan' : n.jenis === 'ebook_terjual' ? `/kedai/${profil?.username}` : n.jenis === 'buku_terjual' ? '/pesanan?tab=jualan' : n.jenis === 'pesanan_dihantar' ? '/pesanan' : n.chapter && n.story ? `/cerita/${n.story.id}/bab/${n.chapter.no}` : n.story ? `/cerita/${n.story.id}` : n.post ? `/post/${n.post.id}` : '#'
          const k = kumpulan(n.created_at)
          const tajuk = k !== label ? (label = k) : null
          const petik = n.story ? `${n.story.tajuk}${n.chapter ? ` — Bab ${n.chapter.no}${n.chapter.tajuk ? `: ${n.chapter.tajuk}` : ''}` : ''}` : n.comment?.isi ?? n.post?.isi ?? n.post?.petikan
          return (
            <div key={n.id}>
              {tajuk && <div className="notif-kumpulan">{tajuk}</div>}
              <Link to={ke} className={'notif' + (n.dibaca ? '' : ' belum')} onClick={() => tanda(n)}>
                <span className="notif-avatar">
                  <Avatar profil={n.actor} size={44} link={false} />
                  <span className="notif-ikon" style={{ background: warna }}><Icon name={ikon} size={12} stroke="#fff" fill={ikon === 'heart' ? '#fff' : 'none'} width={2.2} /></span>
                </span>
                <span className="notif-badan">
                  <span><b>{PASUKAN.includes(n.jenis) ? 'Pasukan MyBookestra' : n.actor?.nama}</b> {ayat}</span>
                  {petik && n.jenis !== 'ikut' && <span className="notif-petik">{petik.slice(0, 120)}</span>}
                  <span className="kecil kelabu">{masaLalu(n.created_at)}</span>
                </span>
                {!n.dibaca && <span className="titik-belum" aria-label="Belum dibaca" />}
              </Link>
            </div>
          )
        })}
      </div>
    </>
  )
}
