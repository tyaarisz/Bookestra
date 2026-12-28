import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate, Navigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { bersihkan, kiraPerkataan, teksKeHtml, labelBab, cadangLabel, labelBabBaru, JENIS_LABEL } from '../lib/karya'
import Icon from '../components/Icon'
import { Memuat, Kosong } from '../components/ui'

const ALAT = [
  ['bold', 'B', 'Tebal', { fontWeight: 800 }],
  ['italic', 'I', 'Condong', { fontStyle: 'italic', fontFamily: 'Georgia, serif' }],
  ['underline', 'U', 'Garis bawah', { textDecoration: 'underline' }],
  ['blockquote', '❝', 'Petikan', {}],
  ['hr', '—', 'Pemisah babak', {}],
]

export default function EditorBab() {
  const { id, babId } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const [s, setS] = useState(null)
  const [bab, setBab] = useState([])
  const [c, setC] = useState(null)
  const [tajuk, setTajuk] = useState('')
  const [label, setLabel] = useState('')
  const [kata, setKata] = useState(0)
  const [status, setStatus] = useState('tersimpan') // tersimpan | berubah | menyimpan | ralat
  const isiRef = useRef()
  const pemasa = useRef()
  const kotor = useRef(false)
  const nilai = useRef({ tajuk: '', label: '' }) // nilai terkini untuk simpan automatik (elak nilai lama)

  useEffect(() => {
    if (!user) return
    (async () => {
      const [{ data: st }, { data: ch }, { data: semua }] = await Promise.all([
        supabase.from('stories').select('id, tajuk, status, author_id').eq('id', id).maybeSingle(),
        supabase.from('chapters').select('*').eq('id', babId).maybeSingle(),
        supabase.from('chapters').select('id, no, status, label').eq('story_id', id).order('no'),
      ])
      setS(st ?? false); setC(ch ?? false); setBab(semua ?? [])
      if (ch) {
        setTajuk(ch.tajuk)
        setLabel(ch.label ?? '')
        nilai.current = { tajuk: ch.tajuk ?? '', label: ch.label ?? '' }
        setKata(ch.bil_perkataan)
      }
    })()
  }, [id, babId, user?.id])

  // isi editor dimuatkan sekali setiap kali bab bertukar
  useEffect(() => {
    if (c && isiRef.current) { isiRef.current.innerHTML = bersihkan(c.isi); kotor.current = false; setStatus('tersimpan') }
  }, [c?.id]) // eslint-disable-line

  const simpan = useCallback(async (tambahan = {}) => {
    if (!c) return false
    clearTimeout(pemasa.current)
    setStatus('menyimpan')
    const isi = bersihkan(isiRef.current?.innerHTML ?? '')
    const { error } = await supabase.from('chapters').update({ tajuk: nilai.current.tajuk.trim(), label: nilai.current.label.trim() || null, isi, ...tambahan }).eq('id', c.id)
    if (error) { setStatus('ralat'); return false }
    kotor.current = false
    setStatus('tersimpan')
    return true
  }, [c])

  // simpan automatik 1.5 saat selepas berhenti menaip
  const ubah = useCallback(() => {
    kotor.current = true
    setStatus('berubah')
    setKata(kiraPerkataan(isiRef.current?.innerHTML))
    clearTimeout(pemasa.current)
    pemasa.current = setTimeout(() => simpan(), 1500)
  }, [simpan])

  useEffect(() => {
    const amaran = (e) => { if (kotor.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', amaran)
    return () => { window.removeEventListener('beforeunload', amaran); clearTimeout(pemasa.current) }
  }, [])

  if (!user) return <Navigate to="/log-masuk" replace />
  if (s === null || c === null) return <Memuat />
  if (!s || !c || s.author_id !== user.id || c.story_id !== id) return <Kosong tajuk="Bab tidak ditemui" />

  function alat(cmd) {
    isiRef.current.focus()
    if (cmd === 'blockquote') document.execCommand('formatBlock', false, document.queryCommandValue('formatBlock') === 'blockquote' ? 'p' : 'blockquote')
    else if (cmd === 'hr') document.execCommand('insertHorizontalRule')
    else document.execCommand(cmd)
    ubah()
  }

  function tampal(e) {
    // tampal sebagai teks biasa supaya format luar (Word, web) tidak terbawa
    e.preventDefault()
    const t = e.clipboardData.getData('text/plain')
    document.execCommand('insertHTML', false, t.includes('\n') ? teksKeHtml(t) : t.replace(/&/g, '&amp;').replace(/</g, '&lt;'))
    ubah()
  }

  async function pergi(ke) {
    if (kotor.current) await simpan()
    nav(ke)
  }

  async function terbit() {
    if (kata < 1) return alert('Bab ini masih kosong.')
    const pertama = c.status !== 'terbit'
    if (!confirm(pertama ? `Terbitkan Bab ${c.no}? Pembaca yang menyimpan karya ini akan dimaklumkan.` : 'Simpan perubahan pada bab yang telah diterbitkan?')) return
    const ok = await simpan(pertama ? { status: 'terbit' } : {})
    if (!ok) return alert('Tidak berjaya. Cuba lagi.')
    if (s.status === 'draf') {
      if (confirm('Karya ini masih Draf, jadi pembaca belum boleh melihatnya. Tukar status kepada "Bersiri" sekarang?')) {
        await supabase.from('stories').update({ status: 'bersiri' }).eq('id', id)
      }
    }
    nav(`/cerita/${id}/bab/${c.no}`)
  }

  function tukarLabel(v) {
    setLabel(v); nilai.current.label = v
    kotor.current = true; setStatus('berubah')
    clearTimeout(pemasa.current); pemasa.current = setTimeout(() => simpan(), 1200)
  }
  async function babBaru() {
    if (kotor.current) await simpan()
    const no = bab.reduce((m, b) => Math.max(m, b.no), 0) + 1
    const { data } = await supabase.from('chapters').insert({ story_id: id, no, label: labelBabBaru(bab) }).select('id').single()
    if (data) nav(`/tulis/cerita/${id}/bab/${data.id}`)
  }

  const labelStatus = { tersimpan: c.status === 'terbit' ? 'Disimpan' : 'Draf disimpan', berubah: 'Belum disimpan', menyimpan: 'Menyimpan…', ralat: 'Gagal disimpan — cuba lagi' }[status]
  return (
    <div className="editor">
      <header className="topbar">
        <button className="ikon-btn" aria-label="Kembali ke butiran karya" onClick={() => pergi(`/tulis/cerita/${id}`)}><Icon name="back" size={24} width={2.2} /></button>
        <div className="flex1"><div className="editor-tajuk-cerita">{s.tajuk}</div>
          <div className={'kecil ' + (status === 'ralat' ? 'ralat' : 'hijau')} role="status">{status === 'tersimpan' && <Icon name="check" size={12} stroke="#556B2F" width={2.6} />} {labelStatus}</div></div>
        {c.status === 'terbit' && <Link to={`/cerita/${id}/bab/${c.no}`} className="btn btn-garis btn-kecil">Lihat</Link>}
        <button className="btn btn-utama btn-kecil" onClick={terbit}>{c.status === 'terbit' ? 'Kemas kini' : 'Terbitkan'}</button>
      </header>
      <div className="cip-baris editor-bab">
        {bab.map((b) => (
          <button key={b.id} className={'cip' + (b.id === c.id ? ' aktif' : '')} onClick={() => b.id !== c.id && pergi(`/tulis/cerita/${id}/bab/${b.id}`)}>
            {b.id === c.id ? (label.trim() || `Bab ${b.no}`) : labelBab(b)}{b.status === 'draf' ? ' · draf' : ''}
          </button>
        ))}
        <button className="cip cip-tambah" aria-label="Bab baru" onClick={babBaru}><Icon name="plus" size={16} /></button>
      </div>
      <div className="editor-label" role="group" aria-label="Label bab">
        <label htmlFor="label-bab" className="kecil kelabu">Label</label>
        <input id="label-bab" value={label} maxLength={30} placeholder={`Bab ${c.no}`} onChange={(e) => tukarLabel(e.target.value)} />
        {JENIS_LABEL.map((j) => <button key={j} type="button" className={'cip cip-kecil' + (label.toLowerCase().startsWith(j.toLowerCase()) ? ' aktif' : '')} onClick={() => tukarLabel(cadangLabel(bab.map((b) => (b.id === c.id ? { ...b, label } : b)), j, c.id))}>{j}</button>)}
      </div>
      <div className="editor-kertas">
        <label className="sr" htmlFor="tajuk-bab">Tajuk bab</label>
        <input id="tajuk-bab" className="editor-tajuk" value={tajuk} maxLength={150} placeholder={label.trim() ? `Tajuk ${label.trim()} (pilihan)` : `Tajuk Bab ${c.no}`} onChange={(e) => { setTajuk(e.target.value); nilai.current.tajuk = e.target.value; kotor.current = true; setStatus('berubah'); clearTimeout(pemasa.current); pemasa.current = setTimeout(() => simpan(), 1500) }} />
        <div ref={isiRef} className="editor-isi" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Isi bab"
          data-kosong="Mula menulis di sini…" onInput={ubah} onPaste={tampal} onBlur={() => kotor.current && simpan()} />
      </div>
      <div className="editor-alat" role="toolbar" aria-label="Format teks">
        {ALAT.map(([cmd, t, l, gaya]) => <button key={cmd} type="button" aria-label={l} title={l} style={gaya} onMouseDown={(e) => e.preventDefault()} onClick={() => alat(cmd)}>{t}</button>)}
        <span className="kecil kelabu">{kata.toLocaleString('ms-MY')} patah perkataan</span>
      </div>
    </div>
  )
}
