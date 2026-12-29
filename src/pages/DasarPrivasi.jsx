import { Link } from 'react-router-dom'
import { TopBar } from '../components/ui'
import { TERMA_PENGGUNA_VERSI, TERMA_PENGGUNA_TARIKH, EMEL_HUBUNGI } from '../lib/terma'

const S = ({ no, tajuk, children }) => (
  <section className="terma-seksyen">
    <h2>{no}. {tajuk}</h2>
    {children}
  </section>
)

export default function DasarPrivasi() {
  return (
    <>
      <TopBar tajuk="Dasar Privasi" kembali />
      <article className="kad seksyen terma">
        <h1>Dasar Privasi MyBookestra</h1>
        <p className="kecil kelabu">Versi {TERMA_PENGGUNA_VERSI} · Berkuat kuasa {TERMA_PENGGUNA_TARIKH}</p>
        <p>Notis ini menerangkan bagaimana Bookestra, jenama di bawah Nadaritma Publishing (“kami”), mengumpul, menggunakan dan melindungi data peribadi anda apabila anda menggunakan MyBookestra (mybookestra.com), selaras dengan Akta Perlindungan Data Peribadi 2010 (“APDP”). Notis ini disediakan dalam Bahasa Melayu.</p>

        <S no={1} tajuk="Data yang kami kumpul">
          <ul>
            <li><b>Maklumat akaun:</b> nama paparan, nama pengguna, alamat e-mel, kata laluan (disimpan dalam bentuk yang disulitkan; kami tidak dapat melihatnya), dan peranan anda (pembaca, penulis atau penerbit).</li>
            <li><b>Profil:</b> gambar profil, gambar muka depan, bio dan genre kegemaran yang anda pilih untuk kongsikan.</li>
            <li><b>Kandungan dan aktiviti:</b> post, komen, suka, karya dan bab, undian, mesej, pengikut, simpanan, rak bacaan dan kemajuan membaca.</li>
            <li><b>Pembelian:</b> rekod pesanan (buku, jumlah, tarikh dan status bayaran), serta nama, nombor telefon dan alamat penghantaran bagi buku fizikal. Butiran kad atau akaun bank dimasukkan terus di laman Billplz dan tidak sampai kepada kami.</li>
            <li><b>Maklumat penjual dan penerbit:</b> nama kedai, nombor telefon, nombor pendaftaran SSM, alamat pickup, maklumat akaun bank untuk pembayaran hasil jualan, dan maklumat permohonan yang anda hantar.</li>
            <li><b>Affiliate:</b> rekod klik pautan affiliate (nama pengguna perujuk dan masa) serta komisen yang diperoleh.</li>
            <li><b>Maklumat teknikal:</b> log pelayan asas (seperti alamat IP dan jenis pelayar) yang direkodkan oleh penyedia perkhidmatan kami untuk keselamatan.</li>
          </ul>
        </S>

        <S no={2} tajuk="Tujuan kami menggunakan data anda">
          <ul>
            <li>mencipta dan mengurus akaun anda, termasuk menghantar e-mel pengesahan dan tetapan semula kata laluan;</li>
            <li>memaparkan profil dan kandungan anda kepada pengguna lain mengikut ciri yang anda gunakan;</li>
            <li>memproses pembelian, memberi akses ebook, menempah penghantaran buku fizikal, membayar penjual dan mengira komisen affiliate;</li>
            <li>menghantar notifikasi di dalam MyBookestra tentang aktiviti berkaitan akaun anda;</li>
            <li>menyemak permohonan penjual, penerbit dan pengesahan;</li>
            <li>mengekalkan keselamatan, mencegah penipuan dan menyiasat laporan pelanggaran terma;</li>
            <li>mematuhi kewajipan undang-undang, perakaunan dan cukai.</li>
          </ul>
          <p>Kami tidak menjual data peribadi anda dan tidak menggunakannya untuk iklan pihak ketiga.</p>
        </S>

        <S no={3} tajuk="Maklumat yang dipaparkan secara awam">
          <p>Nama paparan, nama pengguna, gambar profil, bio, post, komen dan karya yang diterbitkan boleh dilihat oleh pengguna lain. Alamat e-mel, nombor SSM, maklumat bank, rekod pembelian dan kemajuan membaca anda tidak dipaparkan secara awam. Alamat penghantaran anda hanya dilihat oleh penjual buku yang anda beli, untuk tujuan penghantaran. Nombor telefon penjual hanya dipaparkan di kedai jika penjual memilih untuk memasukkannya.</p>
        </S>

        <S no={4} tajuk="Pihak yang memproses data bagi pihak kami">
          <p>Kami menggunakan penyedia perkhidmatan berikut untuk mengendalikan MyBookestra. Mereka hanya memproses data mengikut arahan kami:</p>
          <ul>
            <li><b>Supabase</b>: pangkalan data, storan fail dan log masuk (pelayan di Singapura);</li>
            <li><b>Netlify</b>: pengehosan laman web;</li>
            <li><b>Billplz</b> (Malaysia): pemprosesan bayaran;</li>
            <li><b>Resend</b>: penghantaran e-mel akaun;</li>
            <li><b>EasyParcel</b> (Malaysia) dan syarikat kurier: penghantaran buku fizikal. Nama, telefon dan alamat penerima serta pengirim dikongsi untuk mencetak airway bill dan menghantar bungkusan.</li>
          </ul>
          <p>Sebahagian penyedia ini menyimpan atau memproses data di luar Malaysia. Kami memilih penyedia yang mempunyai langkah perlindungan data yang munasabah. Kami juga boleh mendedahkan data jika dikehendaki oleh undang-undang atau pihak berkuasa yang sah.</p>
        </S>

        <S no={5} tajuk="Storan dalam pelayar anda">
          <p>MyBookestra menyimpan sedikit maklumat dalam pelayar anda (local storage) supaya laman berfungsi: sesi log masuk, tetapan bacaan dan kedudukan ebook, serta kod perujuk affiliate selama 30 hari. Kami tidak menggunakan kuki pengiklanan atau penjejak pihak ketiga.</p>
        </S>

        <S no={6} tajuk="Tempoh simpanan">
          <p>Kami menyimpan data anda selagi akaun anda aktif. Apabila anda menutup akaun melalui Tetapan:</p>
          <ul>
            <li>nama, nama pengguna, bio dan gambar dibuang daripada profil, dan alamat e-mel dipadam daripada sistem log masuk;</li>
            <li>post anda disorok, karya anda dijadikan draf, dan kedai anda ditutup;</li>
            <li>pengikut, simpanan, rak bacaan, kemajuan membaca, notifikasi dan permohonan penjual dipadam;</li>
            <li>komen dan mesej yang telah dihantar kepada orang lain kekal, tetapi dipaparkan di bawah nama “Pengguna dipadam”;</li>
            <li>rekod pesanan, jualan dan komisen disimpan selama tempoh yang dikehendaki oleh undang-undang perakaunan dan cukai (biasanya 7 tahun).</li>
          </ul>
        </S>

        <S no={7} tajuk="Keselamatan">
          <p>Sambungan ke MyBookestra disulitkan (HTTPS). Akses kepada data dikawal mengikut akaun, dan hanya pentadbir yang diberi kuasa boleh melihat maklumat permohonan dan pesanan untuk tujuan operasi. Tiada sistem yang selamat sepenuhnya; jika berlaku pelanggaran data yang menjejaskan anda, kami akan memaklumkan anda dan pihak berkuasa yang berkaitan mengikut undang-undang.</p>
        </S>

        <S no={8} tajuk="Hak anda">
          <p>Di bawah APDP, anda berhak untuk:</p>
          <ul>
            <li>mendapatkan akses kepada data peribadi anda yang kami simpan;</li>
            <li>membetulkan data yang tidak tepat (kebanyakannya boleh dibuat sendiri di Tetapan);</li>
            <li>menarik balik persetujuan dan menutup akaun anda;</li>
            <li>mengehadkan penggunaan data anda untuk tujuan tertentu.</li>
          </ul>
          <p>Hantar permintaan ke <a href={`mailto:${EMEL_HUBUNGI}`}>{EMEL_HUBUNGI}</a> daripada alamat e-mel akaun anda. Kami akan membalas dalam tempoh 21 hari. Menarik balik persetujuan bagi data yang diperlukan untuk mengendalikan akaun bermakna kami tidak dapat terus menyediakan perkhidmatan kepada anda.</p>
        </S>

        <S no={9} tajuk="Kanak-kanak">
          <p>MyBookestra tidak bertujuan untuk kanak-kanak bawah 13 tahun. Pengguna bawah 18 tahun perlu mendapat kebenaran ibu bapa atau penjaga. Jika anda percaya seorang kanak-kanak telah mendaftar tanpa kebenaran, hubungi kami dan kami akan mengambil tindakan.</p>
        </S>

        <S no={10} tajuk="Perubahan dasar ini">
          <p>Kami boleh mengemas kini dasar ini. Perubahan penting akan dimaklumkan melalui MyBookestra, dan versi terkini sentiasa tersedia di halaman ini.</p>
        </S>

        <S no={11} tajuk="Hubungi kami">
          <p>Nadaritma Publishing (Bookestra)<br />E-mel: <a href={`mailto:${EMEL_HUBUNGI}`}>{EMEL_HUBUNGI}</a></p>
          <p className="kecil kelabu">Lihat juga <Link to="/terma">Terma Pengguna</Link>.</p>
        </S>
      </article>
    </>
  )
}
