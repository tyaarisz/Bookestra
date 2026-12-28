import { TopBar } from '../components/ui'
import { TERMA_PENJUAL_VERSI, TERMA_PENJUAL_TARIKH, EMEL_HUBUNGI } from '../lib/terma'

const S = ({ no, tajuk, children }) => (
  <section className="terma-seksyen">
    <h2>{no}. {tajuk}</h2>
    {children}
  </section>
)

export default function TermaPenjual() {
  return (
    <>
      <TopBar tajuk="Terma Penjual" kembali />
      <article className="kad seksyen terma">
        <h1>Terma Penjual MyBookestra</h1>
        <p className="kecil kelabu">Versi {TERMA_PENJUAL_VERSI} · Berkuat kuasa {TERMA_PENJUAL_TARIKH}</p>
        <p>MyBookestra dikendalikan oleh Bookestra, jenama di bawah Nadaritma Publishing (“kami”). Terma ini terpakai kepada setiap penulis, penerbit atau pihak lain yang menjual buku fizikal atau ebook di Kedai MyBookestra (“penjual”, “anda”). Dengan menghantar permohonan penjual, anda bersetuju dengan terma ini.</p>

        <S no={1} tajuk="Kelayakan dan akaun penjual">
          <p>Hanya pemohon yang diluluskan oleh kami boleh menjual. Anda mesti memberi maklumat yang benar dan terkini, termasuk nombor pendaftaran SSM bagi penerbit. Kami boleh menolak permohonan atau menggantung kedai yang tidak mematuhi terma ini.</p>
        </S>

        <S no={2} tajuk="Hak cipta dan kandungan">
          <p>Anda mengesahkan bahawa anda memiliki hak cipta, atau mempunyai kebenaran bertulis daripada pemilik hak cipta, untuk menjual setiap buku dan ebook yang anda senaraikan. Anda bertanggungjawab sepenuhnya atas kandungan tersebut, termasuk sebarang tuntutan pihak ketiga yang berpunca daripadanya.</p>
          <p>Kandungan yang melanggar undang-undang Malaysia, melanggar hak cipta, berunsur lucah, menghasut, atau menyentuh sensitiviti agama dan kaum tidak dibenarkan.</p>
        </S>

        <S no={3} tajuk="Lesen kepada MyBookestra">
          <p>Hak cipta kekal milik anda. Anda memberi kami lesen bukan eksklusif untuk menyimpan, memproses (termasuk menukar fail PDF kepada halaman bacaan yang dilindungi), memaparkan, mempromosi dan menyampaikan buku dan ebook anda kepada pembeli melalui MyBookestra.</p>
        </S>

        <S no={4} tajuk="Akses berterusan pembeli ebook">
          <p>Pembeli ebook mendapat lesen peribadi untuk membaca ebook itu di dalam MyBookestra. Ebook tidak boleh dimuat turun.</p>
          <p><b>Akses pembeli yang telah membeli atau mendapatkan ebook kekal walaupun anda memadam atau menyorok buku itu, berhenti menjual, digantung, atau menutup akaun penjual anda.</b> Apabila anda memadam ebook yang sudah dimiliki pembaca, ebook itu hilang daripada kedai dan panel anda, tetapi disimpan oleh kami supaya pembeli sedia ada masih boleh membacanya. Lesen dalam Seksyen 3 berterusan setakat yang perlu untuk menyediakan akses ini.</p>
        </S>

        <S no={5} tajuk="Harga, bayaran dan komisen">
          <p>Anda menetapkan harga jualan. Bayaran pembeli bagi jualan melalui MyBookestra dikutip oleh kami melalui penyedia pembayaran berlesen (seperti Billplz). Kami menolak komisen platform dan yuran pemprosesan bayaran pada kadar yang dipaparkan di panel penjual atau dimaklumkan kepada anda secara bertulis, kemudian membayar baki kepada akaun bank anda mengikut jadual pembayaran yang dimaklumkan.</p>
          <p>Bagi jualan yang anda uruskan terus dengan pembeli (contohnya melalui WhatsApp), pembayaran dan penghantaran adalah urusan antara anda dan pembeli.</p>
        </S>

        <S no={6} tajuk="Program affiliate">
          <p>Jika kedai anda diluluskan untuk program affiliate dan anda menetapkan kadar komisen pada sesuatu ebook, komisen itu dibayar kepada pengguna yang membawa pembeli melalui pautan mereka. Komisen affiliate diambil daripada bahagian anda, bukan daripada komisen platform.</p>
        </S>

        <S no={7} tajuk="Bayaran balik">
          <p>Ebook biasanya tidak boleh dikembalikan selepas dibeli. Kami boleh meluluskan bayaran balik jika ebook rosak, tidak dapat dibaca, atau jauh berbeza daripada penerangannya. Jumlah bayaran balik akan ditolak daripada bahagian anda.</p>
        </S>

        <S no={8} tajuk="Penggantungan">
          <p>Kami boleh menyorok buku atau menggantung kedai anda jika terdapat aduan hak cipta, kandungan yang dilarang, maklumat palsu, atau pelanggaran terma ini. Jika boleh, kami akan memaklumkan sebabnya kepada anda.</p>
        </S>

        <S no={9} tajuk="Penutupan akaun">
          <p>Anda boleh menutup akaun pada bila-bila masa melalui Tetapan. Apabila akaun ditutup, kedai anda ditutup, semua buku disorok, dan maklumat peribadi anda dibuang daripada profil. Rekod pesanan, jualan dan komisen disimpan untuk tujuan perakaunan dan undang-undang, dan pembeli sedia ada terus boleh membaca ebook mereka (Seksyen 4). Baki bayaran yang belum diselesaikan akan dibayar kepada anda.</p>
        </S>

        <S no={10} tajuk="Data peribadi">
          <p>Kami mengumpul dan menggunakan maklumat anda (seperti nama, nombor telefon dan maklumat SSM) hanya untuk menyemak permohonan, mengendalikan kedai, memproses bayaran dan mematuhi undang-undang, selaras dengan Akta Perlindungan Data Peribadi 2010.</p>
        </S>

        <S no={11} tajuk="Perubahan terma">
          <p>Kami boleh mengemas kini terma ini dari semasa ke semasa. Perubahan penting akan dimaklumkan melalui MyBookestra. Meneruskan penjualan selepas perubahan bermakna anda bersetuju dengan terma yang dikemas kini.</p>
        </S>

        <S no={12} tajuk="Undang-undang dan hubungi kami">
          <p>Terma ini ditadbir oleh undang-undang Malaysia. Sebarang pertanyaan, aduan hak cipta atau permintaan berkaitan data boleh dihantar ke <a href={`mailto:${EMEL_HUBUNGI}`}>{EMEL_HUBUNGI}</a>.</p>
        </S>
      </article>
    </>
  )
}
