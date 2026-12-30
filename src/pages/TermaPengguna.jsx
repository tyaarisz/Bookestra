import { Link } from 'react-router-dom'
import { TopBar } from '../components/ui'
import { TERMA_PENGGUNA_VERSI, TERMA_PENGGUNA_TARIKH, EMEL_HUBUNGI } from '../lib/terma'

const S = ({ no, tajuk, children }) => (
  <section className="terma-seksyen">
    <h2>{no}. {tajuk}</h2>
    {children}
  </section>
)

export default function TermaPengguna() {
  return (
    <>
      <TopBar tajuk="Terma Pengguna" kembali />
      <article className="kad seksyen terma">
        <h1>Terma Pengguna MyBookestra</h1>
        <p className="kecil kelabu">Versi {TERMA_PENGGUNA_VERSI} · Berkuat kuasa {TERMA_PENGGUNA_TARIKH}</p>
        <p>MyBookestra (mybookestra.com) ialah komuniti dan kedai buku dalam talian yang dikendalikan oleh Bookestra, jenama di bawah Nadaritma Publishing (“kami”). Terma ini terpakai kepada semua pengguna (“anda”). Dengan mendaftar atau menggunakan MyBookestra, anda bersetuju dengan terma ini dan dengan <Link to="/privasi">Dasar Privasi</Link> kami. Penjual juga tertakluk kepada <Link to="/terma/penjual">Terma Penjual</Link>.</p>

        <S no={1} tajuk="Kelayakan">
          <p>Anda mesti berumur sekurang-kurangnya 13 tahun untuk mendaftar. Jika anda berumur bawah 18 tahun, anda perlu mendapat kebenaran ibu bapa atau penjaga. Pembelian hanya boleh dibuat oleh pengguna yang layak membuat pembayaran di sisi undang-undang, atau dengan kebenaran ibu bapa atau penjaga.</p>
        </S>

        <S no={2} tajuk="Akaun anda">
          <p>Berikan maklumat yang benar semasa mendaftar. Anda bertanggungjawab menjaga kerahsiaan kata laluan dan atas semua aktiviti dalam akaun anda. Satu orang hanya boleh menggunakan satu akaun peribadi. Jangan menyamar sebagai orang atau organisasi lain. Maklumkan kepada kami segera jika anda mengesyaki akaun anda telah digunakan tanpa izin.</p>
        </S>

        <S no={3} tajuk="Kandungan anda">
          <p>Hak cipta atas post, komen dan karya yang anda terbitkan kekal milik anda. Dengan menerbitkannya di MyBookestra, anda memberi kami lesen bukan eksklusif dan tanpa bayaran untuk menyimpan, memaparkan dan mengedarkannya di dalam MyBookestra, serta menggunakan petikan ringkas untuk mempromosikan MyBookestra. Lesen ini tamat apabila anda memadam kandungan itu atau menutup akaun, kecuali bagi salinan yang sudah dikongsi oleh pengguna lain atau yang perlu kami simpan atas sebab undang-undang.</p>
          <p>Anda hanya boleh menerbitkan kandungan yang anda miliki atau yang anda ada kebenaran untuk kongsikan.</p>
        </S>

        <S no={4} tajuk="Perkara yang tidak dibenarkan">
          <p>Anda tidak boleh menggunakan MyBookestra untuk:</p>
          <ul>
            <li>menerbitkan kandungan yang melanggar hak cipta, termasuk memuat naik semula karya, ebook atau buku orang lain tanpa izin;</li>
            <li>menerbitkan kandungan lucah, ganas, menghasut, atau yang menyentuh sensitiviti agama, kaum dan institusi diraja;</li>
            <li>membuli, mengugut, mengganggu atau mendedahkan maklumat peribadi orang lain;</li>
            <li>menghantar spam, penipuan, atau pautan berbahaya;</li>
            <li>memanipulasi undian, ulasan, statistik bacaan atau komisen affiliate, termasuk dengan akaun palsu;</li>
            <li>menyalin, merakam skrin secara sistematik, memuat turun atau mengedar ebook dan karya daripada MyBookestra;</li>
            <li>mengganggu, menggodam atau cuba memintas perlindungan keselamatan MyBookestra.</li>
          </ul>
        </S>

        <S no={5} tajuk="Membaca karya dan ebook">
          <p>Karya percuma di bahagian Karya disediakan untuk bacaan peribadi di dalam MyBookestra. Ebook yang anda beli memberi anda lesen peribadi, tidak boleh dipindah milik, untuk membacanya di dalam MyBookestra. Ebook tidak boleh dimuat turun atau dikongsi. Akses anda kekal walaupun penjual memadam buku itu atau menutup kedainya.</p>
        </S>

        <S no={6} tajuk="Pembelian dan bayaran">
          <p>Harga ditetapkan oleh penjual dan dipaparkan dalam Ringgit Malaysia. Bayaran diproses melalui penyedia pembayaran berlesen, Billplz. Kami tidak menyimpan butiran kad atau akaun bank anda. Ebook dimasukkan ke rak anda sebaik sahaja bayaran disahkan.</p>
          <p>Ebook biasanya tidak boleh dikembalikan selepas dibeli. Jika ebook rosak, tidak dapat dibaca, atau jauh berbeza daripada penerangannya, hubungi kami dalam tempoh 14 hari dan kami akan menyemak permohonan bayaran balik. Bagi buku fizikal yang dibayar melalui MyBookestra, kos penghantaran dikira mengikut alamat anda dan kurier yang dipilih, dan bungkusan dihantar melalui EasyParcel. Jika buku tidak dihantar dalam tempoh 7 hari bekerja, anda boleh membatalkan pesanan dan menerima bayaran balik penuh. Semua pembelian mesti dibuat di MyBookestra. Jika sesiapa meminta anda membayar di luar MyBookestra bagi buku yang ditemui di sini, jangan lakukannya dan laporkan kepada kami, kerana pembayaran sedemikian tidak dilindungi oleh MyBookestra.</p>
        </S>

        <S no={7} tajuk="Program affiliate">
          <p>Anda boleh berkongsi pautan affiliate bagi buku yang menawarkan komisen. Komisen dikira apabila pembeli yang mengklik pautan anda membuat pembelian dalam tempoh 30 hari, dan dibayar oleh kami secara berkala. Pembelian sendiri, akaun palsu, atau cara lain yang mengelirukan tidak layak, dan kami boleh membatalkan komisen yang diperoleh dengan cara tersebut.</p>
        </S>

        <S no={8} tajuk="Laporan dan tindakan">
          <p>Anda boleh melaporkan kandungan yang melanggar terma ini melalui butang lapor atau dengan menghubungi kami. Pemilik hak cipta boleh menghantar aduan ke {EMEL_HUBUNGI}. Kami boleh memadam atau menyorok kandungan, menyekat ciri tertentu, atau menggantung akaun yang melanggar terma ini. Jika boleh, kami akan memaklumkan sebabnya.</p>
        </S>

        <S no={9} tajuk="Menutup akaun">
          <p>Anda boleh menutup akaun pada bila-bila masa melalui Tetapan. Apabila akaun ditutup, anda tidak boleh log masuk lagi, termasuk untuk membaca ebook yang telah dibeli. Butiran tentang data yang dibuang dan yang disimpan diterangkan dalam <Link to="/privasi">Dasar Privasi</Link>.</p>
        </S>

        <S no={10} tajuk="Penafian dan had tanggungjawab">
          <p>MyBookestra disediakan “seadanya”. Kami berusaha memastikan perkhidmatan sentiasa tersedia dan selamat, tetapi tidak menjamin ia bebas daripada gangguan atau ralat. Pandangan dalam kandungan pengguna adalah milik pengguna itu, bukan kami. Setakat yang dibenarkan oleh undang-undang, tanggungjawab kami terhad kepada jumlah yang anda bayar kepada kami bagi pembelian berkaitan.</p>
        </S>

        <S no={11} tajuk="Perubahan terma">
          <p>Kami boleh mengemas kini terma ini dari semasa ke semasa. Perubahan penting akan dimaklumkan melalui MyBookestra. Terus menggunakan MyBookestra selepas perubahan bermakna anda bersetuju dengan terma yang dikemas kini.</p>
        </S>

        <S no={12} tajuk="Undang-undang dan hubungi kami">
          <p>Terma ini ditadbir oleh undang-undang Malaysia. Sebarang pertanyaan boleh dihantar ke <a href={`mailto:${EMEL_HUBUNGI}`}>{EMEL_HUBUNGI}</a>.</p>
        </S>
      </article>
    </>
  )
}
