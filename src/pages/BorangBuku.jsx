import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Navigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { KATEGORI, FORMAT, statusPenjual } from '../lib/kedai'
import { muatNaikGambar, mesejRalat } from '../lib/utils'
import { prosesPdf, MAKS_MB } from '../lib/ebook'
import Icon from '../components/Icon'
import Kulit from '../components/Kulit'
import { TopBar, Memuat, Kosong } from '../components/ui'
import { pecahanHasil, rm, KOMISEN_PLATFORM, AMARAN_BERAT } from '../lib/terma'

const KOSONG = { jenis: 'fizikal', pilihan_penerbit: false, tajuk: '', penulis: '', kategori: 'Novel', format: 'Kulit lembut', harga: '', stok: '', sinopsis: '', isbn: '', halaman: '', pra_tempah: false, tarikh_hantar: '', aktif: true, kulit_url: null, gambar: [], komisen_affiliate: '', berat_gram: '' }

export default function BorangBuku() {
  const { id } = useParams()
  const { user, profil } = useAuth()
  const nav = useNavigate()
  const [st, setSt] = useState(null)
  const [b, setB] = useState(id ? null : { ...KOSONG, penulis: '' })
  const [kongsi, setKongsi] = useState(!id)
  const [sibuk, setSibuk] = useState(false)
  const [ralat, setRalat] = useState('')
  const [pdf, setPdf] = useState(null)
  const [maju, setMaju] = useState(null)
  const [pendua, setPendua] = useState(null)
  const [abaiPendua, setAbaiPendua] = useState(false)
  const kulitRef = useRef(); const gambarRef = useRef(); const pdfRef = useRef()

  useEffect(() => { statusPenjual(user?.id).then(setSt) }, [user?.id])
  useEffect(() => {
    if (!id) return
    supabase.from('listings').select('*').eq('id', id).maybeSingle().then(({ data }) => setB(data ? { ...data, harga: String(data.harga), stok: String(data.stok), halaman: data.halaman ?? '', isbn: data.isbn ?? '', sinopsis: data.sinopsis ?? '', tarikh_hantar: data.tarikh_hantar ?? '', komisen_affiliate: data.komisen_affiliate ?? '', berat_gram: data.berat_gram ?? '' } : false))
  }, [id])

  if (!user) return <Navigate to="/log-masuk" replace />
  if (!st || b === null) return <><TopBar tajuk={id ? 'Sunting buku' : 'Tambah buku'} kembali /><Memuat /></>
  if (!st.penjual?.aktif) return <><TopBar tajuk="Tambah buku" kembali /><Kosong ikon="store" tajuk="Hanya untuk penjual diluluskan" teks="Mohon untuk menjadi penjual dahulu."><Link to="/jual/mohon" className="btn btn-utama">Mohon jadi penjual</Link></Kosong></>
  if (b === false || (id && b.seller_id !== user.id)) return <><TopBar tajuk="Sunting buku" kembali /><Kosong tajuk="Buku tidak ditemui" /></>

  const set = (k) => (e) => setB({ ...b, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function muatKulit(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    setSibuk(true); setRalat('')
    try { const { url } = await muatNaikGambar('book-covers', user.id, f, 1000); setB((x) => ({ ...x, kulit_url: url })) }
    catch (err) { setRalat('Kulit gagal dimuat naik: ' + err.message) }
    setSibuk(false)
  }
  async function muatGambar(e) {
    const fs = [...e.target.files].slice(0, 4 - b.gambar.length); e.target.value = ''
    setSibuk(true); setRalat('')
    try {
      const baru = []
      for (const f of fs) baru.push(await muatNaikGambar('book-covers', user.id, f, 1400))
      setB((x) => ({ ...x, gambar: [...x.gambar, ...baru] }))
    } catch (err) { setRalat('Gambar gagal dimuat naik: ' + err.message) }
    setSibuk(false)
  }

  async function simpan(e) {
    e.preventDefault(); setRalat('')
    const harga = Number(String(b.harga).replace(',', '.'))
    if (!(harga >= 0)) return setRalat('Harga tidak sah.')
    if (b.jenis === 'ebook' && harga > 0 && harga < 2) return setRalat('Harga ebook berbayar minimum RM2.00 (untuk menampung caj bayaran). Letak 0 untuk ebook percuma.')
    const berat = parseInt(b.berat_gram || '0', 10)
    if (b.jenis === 'fizikal' && !(berat >= 1 && berat <= 30000)) return setRalat('Isi berat buku selepas dibungkus (gram), contohnya 350.')
    if (b.jenis === 'fizikal' && b.aktif && !st?.penjual?.boleh_hantar) return setRalat('Tambah alamat pickup di halaman Hasil jualan dahulu. Buku fizikal hanya boleh dijual dengan penghantaran melalui MyBookestra.')
    if (b.jenis === 'ebook' && !pdf && !(id && b.ebook_status === 'sedia')) return setRalat('Sila pilih fail PDF ebook anda.')
    // amaran pendua: buku sendiri dengan tajuk atau ISBN yang sama (termasuk yang dipadam)
    if (!id && !abaiPendua) {
      const { data: sama } = await supabase.rpc('semak_pendua', { p_tajuk: b.tajuk, p_isbn: b.isbn || null })
      if (sama?.length) return setPendua(sama)
    }
    setSibuk(true)
    const data = {
      jenis: b.jenis, pilihan_penerbit: profil?.peranan === 'penerbit' ? b.pilihan_penerbit : false,
      tajuk: b.tajuk.trim(), penulis: b.penulis.trim(), kategori: b.kategori, format: b.jenis === 'ebook' ? 'Ebook' : b.format, harga,
      stok: parseInt(b.stok || '0', 10), sinopsis: b.sinopsis.trim() || null, isbn: b.isbn.trim() || null,
      halaman: b.halaman ? parseInt(b.halaman, 10) : null, pra_tempah: b.pra_tempah, berat_gram: b.jenis === 'fizikal' ? berat : null,
      tarikh_hantar: b.jenis === 'fizikal' && b.pra_tempah && b.tarikh_hantar ? b.tarikh_hantar : null, aktif: b.aktif, kulit_url: b.kulit_url, gambar: b.gambar,
      komisen_affiliate: st?.penjual?.affiliate_aktif && b.jenis === 'ebook' && harga > 0 && b.komisen_affiliate !== '' ? Number(b.komisen_affiliate) : null,
    }
    const res = id
      ? await supabase.from('listings').update(data).eq('id', id).select('id').single()
      : await supabase.from('listings').insert({ ...data, seller_id: user.id }).select('id').single()
    if (res.error) { setSibuk(false); return setRalat('Tidak berjaya disimpan: ' + res.error.message) }
    if (b.jenis === 'ebook' && pdf) {
      try {
        setMaju({ i: 0, n: 0 })
        const n = await prosesPdf(pdf, res.data.id, (i, n) => setMaju({ i, n }))
        if (!data.halaman) await supabase.from('listings').update({ halaman: n }).eq('id', res.data.id)
      } catch (err) {
        setSibuk(false); setMaju(null)
        if (!id) nav(`/jual/sunting/${res.data.id}`, { replace: true })
        return setRalat('Maklumat disimpan, tetapi PDF gagal diproses: ' + err.message + ' Cuba pilih PDF sekali lagi.')
      }
    }
    if (kongsi && !id) {
      await supabase.from('posts').insert({
        author_id: user.id, jenis: profil?.peranan === 'pembaca' ? 'teks' : 'pengumuman', listing_id: res.data.id,
        isi: `${b.pra_tempah ? 'Pra-tempahan dibuka' : 'Kini dijual'}: “${data.tajuk}” oleh ${data.penulis}. Dapatkan di Kedai MyBookestra!`,
      })
    }
    nav(`/kedai/buku/${res.data.id}`, { replace: true })
  }

  async function pulihkan(bid) {
    const { error } = await supabase.rpc('pulihkan_buku', { p_id: bid })
    if (error) return alert(mesejRalat(error))
    nav(`/jual/sunting/${bid}`, { replace: true })
  }
  async function padam() {
    if (!confirm('Padam buku ini? Buku akan hilang daripada kedai anda. Tindakan ini tidak boleh diundur.')) return
    // ambil senarai fail halaman ebook dahulu, untuk dibersihkan dari storan jika buku dipadam sepenuhnya
    const { data: hal } = b.jenis === 'ebook' ? await supabase.from('ebook_pages').select('image_path').eq('listing_id', id) : { data: [] }
    const { data: hasil, error } = await supabase.rpc('padam_buku', { p_id: id })
    if (error) return alert('Tidak berjaya memadam: ' + mesejRalat(error))
    if (hasil === 'dipadam' && hal?.length) await supabase.storage.from('ebook-pages').remove(hal.map((x) => x.image_path))
    if (hasil === 'disimpan') alert('Buku telah dipadam daripada kedai anda. Pembeli yang sudah memilikinya masih boleh membacanya dari Rak mereka.')
    nav('/kedai', { replace: true })
  }


  return (
    <form onSubmit={simpan}>
      <TopBar tajuk={id ? 'Sunting buku' : 'Tambah buku'} kembali kanan={<button className="btn btn-utama btn-kecil" disabled={sibuk}>{maju ? 'Memproses…' : sibuk ? 'Menyimpan…' : id ? 'Simpan' : 'Terbitkan'}</button>} />
      <div className="kad seksyen borang">
        <div className="baris-mula">
          <button type="button" className="slot-kulit" onClick={() => kulitRef.current.click()} aria-label="Muat naik kulit buku">
            {b.kulit_url ? <Kulit buku={{ ...b, id: 'x' }} lebar={116} /> : <><Icon name="upload" size={24} />Kulit buku<span className="kecil">JPG/PNG/WebP</span></>}
          </button>
          <input ref={kulitRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={muatKulit} />
          <div className="flex1">
            <div className="pratonton-grid dua">
              {b.gambar.map((g, i) => (
                <div key={g.url} className="pratonton"><img src={g.url} alt={`Gambar ${i + 1}`} />
                  <button type="button" aria-label={`Buang gambar ${i + 1}`} onClick={() => setB({ ...b, gambar: b.gambar.filter((_, j) => j !== i) })}><Icon name="x" size={16} stroke="#fff" width={2.4} /></button></div>
              ))}
              {b.gambar.length < 4 && <button type="button" className="slot-tambah" aria-label="Tambah gambar" onClick={() => gambarRef.current.click()}><Icon name="plus" size={20} /></button>}
            </div>
            <input ref={gambarRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={muatGambar} />
            <span className="kecil kelabu">Gambar tambahan (pilihan, maks 4)</span>
          </div>
        </div>
        <fieldset className="pilih-peranan">
          <legend>Jenis</legend>
          {[['fizikal', 'Buku fizikal', 'Dihantar kepada pembeli'], ['ebook', 'Ebook', 'Dibaca dalam MyBookestra']].map(([v, t, k]) => (
            <label key={v} className={'pilihan' + (b.jenis === v ? ' dipilih' : '')}><input type="radio" name="jenis" value={v} checked={b.jenis === v} onChange={set('jenis')} /><b>{t}</b><span className="kecil kelabu">{k}</span></label>
          ))}
        </fieldset>
        {b.jenis === 'ebook' && (
          <div className="kotak-pdf">
            <button type="button" className="slot-pdf" onClick={() => pdfRef.current.click()} disabled={sibuk}>
              <Icon name="upload" size={22} />
              <span className="flex1"><b>{pdf ? pdf.name : id && b.ebook_status === 'sedia' ? `Ebook sedia · ${b.ebook_halaman} halaman` : 'Pilih fail PDF ebook'}</b><br />
                <span className="kecil kelabu">{pdf ? `${pdf.size > 1048576 ? (pdf.size / 1048576).toFixed(1) + " MB" : Math.ceil(pdf.size / 1024) + " KB"} · akan diproses semasa disimpan` : id && b.ebook_status === 'sedia' ? 'Tekan untuk ganti dengan PDF baharu' : `PDF sahaja, maksimum ${MAKS_MB} MB`}</span></span>
            </button>
            <input ref={pdfRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) setPdf(f) }} />
            {maju && <div className="maju" role="progressbar" aria-valuemin={0} aria-valuemax={maju.n || 1} aria-valuenow={maju.i}><div style={{ width: maju.n ? `${(maju.i / maju.n) * 100}%` : '4%' }} /><span className="kecil">{maju.n ? `Memproses halaman ${maju.i} / ${maju.n}… jangan tutup halaman ini` : 'Membuka PDF…'}</span></div>}
            <p className="kecil kelabu"><Icon name="shield" size={13} stroke="#556B2F" /> PDF anda tidak disimpan. Setiap halaman ditukar menjadi gambar dalam storan tertutup, hanya boleh dibaca oleh pembeli dalam MyBookestra, tanpa muat turun atau salin.</p>
          </div>
        )}
        <label>Tajuk buku<input required maxLength={200} value={b.tajuk} onChange={set('tajuk')} placeholder="cth. Hujan Lewat Petang" /></label>
        <label>Penulis<input required maxLength={120} value={b.penulis} onChange={set('penulis')} placeholder={profil?.nama} /></label>
        <div className="dua-lajur">
          <label>Kategori<select value={b.kategori} onChange={set('kategori')}>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select></label>
          {b.jenis === 'fizikal' ? <label>Format<select value={b.format === 'Ebook' ? 'Kulit lembut' : b.format} onChange={set('format')}>{FORMAT.map((k) => <option key={k}>{k}</option>)}</select></label> : <label>Format<input value="Ebook" disabled /></label>}
        </div>
        <div className="dua-lajur">
          <label>Harga (RM)<input required inputMode="decimal" value={b.harga} onChange={set('harga')} placeholder="0.00" /></label>
          {b.jenis === 'fizikal' ? <label>Stok<input inputMode="numeric" value={b.stok} onChange={set('stok')} placeholder="cth. 50" /></label> : <span />}
        </div>
        {b.jenis === 'fizikal' && (
          <label>Berat selepas dibungkus (gram)
            <input required inputMode="numeric" maxLength={5} value={b.berat_gram} onChange={set('berat_gram')} placeholder="cth. 350" />
            <span className="kecil amaran-teks">{AMARAN_BERAT}</span>
            {!st?.penjual?.boleh_hantar && <span className="kecil ralat">Wajib: tambah alamat pickup di <Link to="/jual/hasil">Hasil jualan</Link> sebelum menerbitkan buku fizikal.</span>}
          </label>
        )}
        <div className="dua-lajur">
          <label>ISBN (pilihan)<input maxLength={20} value={b.isbn} onChange={set('isbn')} /></label>
          <label>Halaman (pilihan)<input inputMode="numeric" value={b.halaman} onChange={set('halaman')} /></label>
        </div>
        <label>Sinopsis<textarea rows={5} maxLength={4000} value={b.sinopsis} onChange={set('sinopsis')} placeholder="Ceritakan tentang buku ini…" /></label>
        {st?.penjual?.affiliate_aktif && b.jenis === 'ebook' && (
          <label className="medan">Komisen affiliate
            <select value={b.komisen_affiliate} onChange={set('komisen_affiliate')}>
              <option value="">Tiada komisen</option>
              {[5, 10, 15, 20, 25, 30].map((k) => <option key={k} value={k}>{k}% daripada harga{Number(b.harga) > 0 ? ` (≈ RM${((Number(b.harga) * k) / 100).toFixed(2)} sejualan)` : ''}</option>)}
            </select>
            <span className="kecil kelabu">Dibayar kepada pengguna yang membawa pembeli melalui pautan mereka, diambil daripada bahagian anda. Buku dengan komisen dipaparkan di tab Affiliate.</span>
          </label>
        )}
        {b.jenis === 'ebook' && Number(String(b.harga).replace(',', '.')) > 0 && (() => {
          const harga = Number(String(b.harga).replace(',', '.'))
          const p = pecahanHasil(harga)
          const pa = b.komisen_affiliate !== '' ? pecahanHasil(harga, b.komisen_affiliate) : null
          return (
            <div className="kotak-hasil" aria-live="polite">
              <div className="baris"><span>Harga ebook</span><span>{rm(p.harga)}</span></div>
              <div className="baris kelabu"><span>Komisen platform {Math.round(KOMISEN_PLATFORM * 100)}%</span><span>− {rm(p.komisen)}</span></div>
              <div className="baris kelabu"><span>Caj bayaran (Billplz)</span><span>− {rm(p.caj)}</span></div>
              <div className="baris jumlah"><span>Anda terima sejualan</span><span>{rm(p.terima)}</span></div>
              {pa && <p className="kecil kelabu">Jualan melalui pautan affiliate: {rm(pa.terima)} (selepas komisen affiliate {b.komisen_affiliate}%).</p>}
              {p.terima <= 0 && <p className="kecil ralat">Harga terlalu rendah untuk menampung caj bayaran.</p>}
              <p className="kecil kelabu">Dibayar dua kali sebulan. <Link to="/terma/penjual" target="_blank" rel="noopener">Lihat Terma Penjual</Link></p>
            </div>
          )
        })()}
        {profil?.peranan === 'penerbit' && <label className="baris-semak kotak"><input type="checkbox" checked={b.pilihan_penerbit} onChange={set('pilihan_penerbit')} /><span><b>Pilihan penerbit</b><br /><span className="kecil kelabu">Tonjolkan buku ini dalam senarai “Pilihan penerbit” di Kedai</span></span></label>}
        {b.jenis === 'fizikal' && <label className="baris-semak kotak"><input type="checkbox" checked={b.pra_tempah} onChange={set('pra_tempah')} /><span><b>Pra-tempah</b><br /><span className="kecil kelabu">Buku belum dicetak</span></span></label>}
        {b.jenis === 'fizikal' && b.pra_tempah && <label>Tarikh mula hantar<input type="date" value={b.tarikh_hantar} onChange={set('tarikh_hantar')} /></label>}
        {id && <label className="baris-semak kotak"><input type="checkbox" checked={b.aktif} onChange={set('aktif')} /><span><b>Papar di kedai</b><br /><span className="kecil kelabu">Nyahtanda untuk menyorok buku ini sementara</span></span></label>}
        {!id && <label className="baris-semak"><input type="checkbox" checked={kongsi} onChange={(e) => setKongsi(e.target.checked)} />Kongsi juga sebagai post di suapan pengikut saya</label>}
        {pendua && (
          <div className="kotak-pendua" role="alert">
            <b>Anda sudah ada buku yang sama:</b>
            {pendua.map((x) => (
              <div key={x.id} className="baris">
                <span className="flex1">“{x.tajuk}” · {x.jenis === 'ebook' ? 'Ebook' : 'Fizikal'} · {x.dipadam ? 'dipadam' : x.aktif ? 'di kedai' : 'disorok'}</span>
                {x.dipadam
                  ? <button type="button" className="btn btn-utama btn-kecil" onClick={() => pulihkan(x.id)}>Pulihkan</button>
                  : <Link to={`/jual/sunting/${x.id}`} className="btn btn-utama btn-kecil">Sunting</Link>}
              </div>
            ))}
            <p className="kecil kelabu">Memulihkan atau menyunting buku sedia ada mengekalkan pembeli, ulasan dan kiraan. Untuk edisi baharu, muat naik PDF baharu di borang sunting.</p>
            <button type="button" className="btn btn-garis btn-kecil" onClick={() => { setAbaiPendua(true); setPendua(null) }}>Tetap cipta buku baharu</button>
          </div>
        )}
        {ralat && <p className="ralat" role="alert">{ralat}</p>}
        {id && <button type="button" className="pautan bahaya" onClick={padam}><Icon name="trash" size={16} />Padam buku ini</button>}
      </div>
    </form>
  )
}
