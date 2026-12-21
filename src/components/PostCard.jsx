import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { Avatar, NamaPengguna, Bintang } from './ui'
import { masaLalu, ringkasNombor } from '../lib/utils'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { togolSuka, togolSimpan, togolKongsi } from '../lib/posts'
import { rm } from '../lib/kedai'
import Kulit from './Kulit'

const LABEL_JENIS = { petikan: 'Petikan karya', ulasan: 'Ulasan', pengumuman: 'Pengumuman' }

export default function PostCard({ post, penuh = false, onPadam }) {
  const { user } = useAuth()
  const nav = useNavigate()
  const asal = post.asal ?? post
  const [status, setStatus] = useState(post._status ?? {})
  const [kiraan, setKiraan] = useState({ suka: asal.bil_suka, komen: asal.bil_komen, kongsi: asal.bil_kongsi })
  const [menu, setMenu] = useState(false)
  const [sibuk, setSibuk] = useState(false)

  const perluLogMasuk = () => { if (!user) { nav('/log-masuk'); return true } return false }

  async function tindakan(jenis) {
    if (perluLogMasuk() || sibuk) return
    setSibuk(true)
    const sedang = status[jenis]
    // kemas kini optimistik
    setStatus((s) => ({ ...s, [jenis]: !sedang }))
    if (jenis !== 'simpan') setKiraan((k) => ({ ...k, [jenis]: k[jenis] + (sedang ? -1 : 1) }))
    const fn = { suka: togolSuka, simpan: togolSimpan, kongsi: togolKongsi }[jenis]
    const { error } = await fn(user.id, asal.id, sedang)
    if (error) {
      setStatus((s) => ({ ...s, [jenis]: sedang }))
      if (jenis !== 'simpan') setKiraan((k) => ({ ...k, [jenis]: k[jenis] + (sedang ? 1 : -1) }))
      alert('Tidak berjaya. Cuba lagi.')
    }
    setSibuk(false)
  }

  async function padam() {
    setMenu(false)
    if (!confirm('Padam post ini? Tindakan ini tidak boleh diundur.')) return
    const { error } = await supabase.from('posts').delete().eq('id', asal.id)
    if (error) return alert('Tidak berjaya memadam post.')
    onPadam?.(post.id)
  }

  async function lapor() {
    setMenu(false)
    if (perluLogMasuk()) return
    const sebab = prompt('Kenapa anda melaporkan post ini?')
    if (!sebab?.trim()) return
    const { error } = await supabase.from('reports').insert({ reporter_id: user.id, post_id: asal.id, sebab: sebab.trim().slice(0, 500) })
    alert(error ? 'Laporan tidak berjaya dihantar.' : 'Terima kasih. Laporan anda akan disemak oleh pentadbir.')
  }

  async function sekat() {
    setMenu(false)
    if (perluLogMasuk()) return
    if (!confirm(`Sekat ${asal.author.nama}? Anda tidak akan melihat post mereka lagi, dan ikutan antara anda akan diputuskan.`)) return
    const { error } = await supabase.from('blocks').insert({ blocker_id: user.id, blocked_id: asal.author.id })
    if (error) return alert('Tidak berjaya menyekat.')
    onPadam?.(post.id)
  }

  const milikSaya = user?.id === asal.author_id
  const kePost = `/post/${asal.id}`
  const Isi = penuh ? 'div' : Link

  return (
    <article className="kad post">
      {post.repost_of && (
        <div className="label-kongsi"><Icon name="repost" size={15} />
          <Link to={`/u/${post.author.username}`}>{user?.id === post.author_id ? 'Anda' : post.author.nama}</Link> berkongsi semula
        </div>
      )}
      <div className="post-kepala">
        <Avatar profil={asal.author} />
        <div className="post-kepala-teks">
          <NamaPengguna profil={asal.author} />
          <div className="kecil kelabu">
            <Link to={kePost} className="kelabu">{masaLalu(asal.created_at)}</Link>
            {LABEL_JENIS[asal.jenis] && <> · {LABEL_JENIS[asal.jenis]}</>}
          </div>
        </div>
        <div className="menu-wrap">
          <button className="ikon-btn kelabu" aria-label="Pilihan lain" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Icon name="more" size={20} /></button>
          {menu && (
            <div className="menu" role="menu">
              {milikSaya
                ? <button role="menuitem" onClick={padam} className="bahaya"><Icon name="trash" size={18} />Padam post</button>
                : <>
                  <button role="menuitem" onClick={lapor}><Icon name="flag" size={18} />Laporkan post</button>
                  <button role="menuitem" onClick={sekat} className="bahaya"><Icon name="ban" size={18} />Sekat {asal.author.nama}</button>
                </>}
              <button role="menuitem" onClick={() => { setMenu(false); navigator.clipboard?.writeText(location.origin + kePost); }}><Icon name="send" size={18} />Salin pautan</button>
            </div>
          )}
        </div>
      </div>

      <Isi {...(penuh ? {} : { to: kePost })} className="post-isi">
        {asal.jenis === 'ulasan' && (
          <div className="ulasan-baris"><Bintang nilai={asal.bintang} />{asal.tajuk_buku && <span className="kecil kelabu">untuk <b className="hitam">{asal.tajuk_buku}</b></span>}</div>
        )}
        {asal.jenis === 'petikan' && asal.tajuk_buku && <div className="kecil kelabu">Dari <b className="hitam">{asal.tajuk_buku}</b></div>}
        {asal.isi && <p className={penuh ? 'teks-post teks-besar' : 'teks-post'}>{asal.isi}</p>}
        {asal.petikan && <blockquote className="petikan">“{asal.petikan}”</blockquote>}
        {asal.media?.length > 0 && (
          <div className={`media media-${Math.min(asal.media.length, 4)}`}>
            {asal.media.slice(0, 4).map((m, i) => <img key={i} src={m.url} alt="" loading="lazy" style={m.w ? { aspectRatio: asal.media.length === 1 ? `${m.w}/${m.h}` : undefined } : undefined} />)}
          </div>
        )}
      </Isi>
      {asal.listing && (
        <Link to={`/kedai/buku/${asal.listing.id}`} className="kad-listing">
          <Kulit buku={asal.listing} lebar={64} />
          <span className="flex1"><b>{asal.listing.tajuk}</b><br /><span className="kecil kelabu">{asal.listing.penulis}</span><br /><span className="harga">{rm(asal.listing.harga)}</span></span>
          <span className="btn btn-utama btn-kecil">{asal.listing.pra_tempah ? 'Pra-tempah' : 'Lihat di Kedai'}</span>
        </Link>
      )}

      {penuh && (
        <div className="statistik kecil kelabu">
          <span><b className="hitam">{ringkasNombor(kiraan.suka)}</b> suka</span>
          <span><b className="hitam">{ringkasNombor(kiraan.komen)}</b> komen</span>
          <span><b className="hitam">{ringkasNombor(kiraan.kongsi)}</b> kongsi semula</span>
        </div>
      )}
      <div className="tindakan">
        <button className={'tindakan-btn' + (status.suka ? ' disukai' : '')} aria-pressed={!!status.suka} aria-label="Suka" onClick={() => tindakan('suka')}>
          <Icon name="heart" size={20} fill={status.suka ? '#BE123C' : 'none'} />{penuh ? 'Suka' : ringkasNombor(kiraan.suka)}
        </button>
        <Link to={kePost + (penuh ? '' : '#komen')} className="tindakan-btn" aria-label="Komen"><Icon name="comment" size={20} />{penuh ? 'Komen' : ringkasNombor(kiraan.komen)}</Link>
        <button className={'tindakan-btn' + (status.kongsi ? ' dikongsi' : '')} aria-pressed={!!status.kongsi} aria-label="Kongsi semula" onClick={() => tindakan('kongsi')} disabled={milikSaya}>
          <Icon name="repost" size={20} />{penuh ? 'Kongsi' : ringkasNombor(kiraan.kongsi)}
        </button>
        <button className={'tindakan-btn' + (status.simpan ? ' disimpan' : '')} aria-pressed={!!status.simpan} aria-label="Simpan" onClick={() => tindakan('simpan')}>
          <Icon name="bookmark" size={20} fill={status.simpan ? 'currentColor' : 'none'} />
        </button>
      </div>
    </article>
  )
}
