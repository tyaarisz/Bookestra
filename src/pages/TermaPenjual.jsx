import { Link } from 'react-router-dom'
import { TopBar } from '../components/ui'
import { TERMA_PENJUAL_VERSI, TERMA_PENJUAL_TARIKH, EMEL_HUBUNGI, KOMISEN_PLATFORM, CAJ_BAYARAN, pecahanHasil, rm } from '../lib/terma'

const PERATUS = Math.round(KOMISEN_PLATFORM * 100)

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

        <S no={5} tajuk="Harga, komisen dan caj">
          <p>Anda menetapkan harga jualan. Bagi setiap jualan yang dibayar melalui MyBookestra, sama ada ebook atau buku fizikal, kami menolak:</p>
          <ul>
            <li><b>Komisen platform {PERATUS}%</b> daripada harga buku; dan</li>
            <li><b>Caj pemprosesan bayaran {rm(CAJ_BAYARAN)}</b> bagi setiap transaksi, iaitu caj yang dikenakan oleh penyedia pembayaran (Billplz).</li>
          </ul>
          <p>Baki selepas potongan ini ialah hasil anda. Komisen dibundarkan kepada sen yang terdekat.</p>
          <div className="jadual-skrol">
            <table className="jadual-kadar">
              <thead><tr><th>Harga buku</th><th>Komisen {PERATUS}%</th><th>Caj bayaran</th><th>Anda terima</th></tr></thead>
              <tbody>
                {[10, 20, 35, 50].map((h) => { const p = pecahanHasil(h); return (
                  <tr key={h}><td>{rm(h)}</td><td>{rm(p.komisen)}</td><td>{rm(p.caj)}</td><td><b>{rm(p.terima)}</b></td></tr>
                ) })}
              </tbody>
            </table>
          </div>
          <p>Potongan ini dikenakan pada setiap jualan berbayar, termasuk ebook. Hanya ebook yang diberi percuma (harga RM0) tidak dikenakan potongan kerana tiada bayaran dibuat. Kos penghantaran yang dibayar oleh pembeli bagi buku fizikal tidak dikenakan komisen. Semua jualan buku yang disenaraikan di MyBookestra, sama ada ebook atau buku fizikal, mesti dibuat dan dibayar melalui sistem bayaran MyBookestra. Anda tidak boleh meminta atau mengarahkan pembeli membayar di luar MyBookestra (contohnya melalui pindahan bank terus atau WhatsApp) bagi buku yang ditemui di MyBookestra. Pelanggaran syarat ini boleh menyebabkan kedai anda digantung.</p>
          <p>Kadar terkini sentiasa dipaparkan di halaman ini dan semasa anda menetapkan harga buku.</p>
        </S>

        <S no={6} tajuk="Pembayaran hasil jualan">
          <p>Hasil jualan anda dibayar <b>dua kali sebulan</b>:</p>
          <ul>
            <li>pada <b>16hb</b>, bagi jualan dari 1hb hingga 15hb bulan yang sama; dan</li>
            <li>pada <b>1hb</b>, bagi jualan dari 16hb hingga hari terakhir bulan sebelumnya.</li>
          </ul>
          <p>Tiada amaun minimum. Pindahan dibuat dalam tempoh 3 hari bekerja selepas tarikh tersebut ke akaun bank yang anda daftarkan dengan kami. Akaun bank mesti atas nama anda sendiri, atau atas nama syarikat atau perniagaan berdaftar anda. Kami tidak bertanggungjawab atas kelewatan atau kehilangan akibat maklumat bank yang salah.</p>
          <p>Kami boleh menahan bayaran bagi jualan yang sedang disiasat kerana aduan, bayaran balik atau disyaki penipuan, sehingga perkara itu selesai. Penyata jualan setiap pusingan akan disediakan kepada anda.</p>
        </S>

        <S no={7} tajuk="Buku fizikal dan penghantaran">
          <p>Bagi buku fizikal yang dibayar melalui MyBookestra, anda mesti:</p>
          <ul>
            <li>memastikan stok yang dipaparkan tepat;</li>
            <li>menghantar buku dalam tempoh <b>3 hari bekerja</b> selepas bayaran disahkan (atau pada tarikh yang dinyatakan bagi buku pra-tempah), dan memasukkan nombor penjejakan;</li>
            <li>membungkus buku dengan baik supaya tidak rosak semasa penghantaran;</li>
            <li>mengisi <b>berat sebenar buku selepas dibungkus</b> dengan tepat. Berat ini digunakan untuk mengira kos penghantaran yang dibayar oleh pembeli.</li>
          </ul>
          <div className="kotak-amaran">
            <b>Perbezaan berat ditanggung sepenuhnya oleh penjual.</b> Jika berat yang disahkan oleh syarikat kurier melebihi berat yang anda isytiharkan, <b>100% caj tambahan</b> yang dikenakan oleh kurier akan ditolak daripada hasil jualan anda. Contohnya, jika anda mengisytiharkan 200 gram tetapi berat sebenar ialah 600 gram, seluruh perbezaan kos antara 200 gram dan 600 gram ditanggung oleh anda. Jika hasil jualan tidak mencukupi, baki akan ditolak daripada pusingan pembayaran seterusnya. Penjual yang berulang kali mengisytiharkan berat yang salah boleh digantung.
          </div>
          <p>Jika buku tidak dihantar dalam tempoh 7 hari bekerja tanpa sebab yang munasabah, pembeli boleh membatalkan pesanan dan menerima bayaran balik penuh. Hasil jualan buku fizikal dimasukkan ke dalam pusingan pembayaran selepas buku diterima oleh pembeli, atau 7 hari selepas penghantaran jika tiada aduan.</p>
        </S>

        <S no={8} tajuk="Program affiliate">
          <p>Jika kedai anda diluluskan untuk program affiliate dan anda menetapkan kadar komisen affiliate pada sesuatu ebook, komisen itu dibayar kepada pengguna yang membawa pembeli melalui pautan mereka. Komisen affiliate dikira daripada harga buku dan ditolak daripada hasil anda, sebagai tambahan kepada komisen platform dan caj bayaran. Contohnya, bagi ebook {rm(20)} dengan komisen affiliate 10%, anda menerima {rm(pecahanHasil(20, 10).terima)} bagi jualan melalui pautan affiliate.</p>
        </S>

        <S no={9} tajuk="Bayaran balik">
          <p>Ebook biasanya tidak boleh dikembalikan selepas dibeli. Kami boleh meluluskan bayaran balik jika ebook rosak, tidak dapat dibaca, atau jauh berbeza daripada penerangannya. Bagi buku fizikal, bayaran balik boleh diluluskan jika buku tidak dihantar, tidak sampai, rosak, atau berbeza daripada penerangannya.</p>
          <p>Jika bayaran balik diluluskan kerana kesilapan penjual, jumlah yang dikembalikan kepada pembeli ditolak daripada hasil anda. Caj pemprosesan bayaran yang telah dikenakan oleh penyedia pembayaran tidak dapat dituntut semula. Jika hasil jualan itu sudah dibayar kepada anda, jumlah tersebut ditolak daripada pusingan pembayaran seterusnya.</p>
        </S>

        <S no={10} tajuk="Cukai">
          <p>Anda bertanggungjawab melaporkan pendapatan daripada jualan anda dan membayar sebarang cukai yang berkaitan mengikut undang-undang Malaysia.</p>
        </S>

        <S no={11} tajuk="Penggantungan">
          <p>Kami boleh menyorok buku atau menggantung kedai anda jika terdapat aduan hak cipta, kandungan yang dilarang, maklumat palsu, kegagalan menghantar pesanan berulang kali, atau pelanggaran terma ini. Jika boleh, kami akan memaklumkan sebabnya kepada anda.</p>
        </S>

        <S no={12} tajuk="Penutupan akaun">
          <p>Anda boleh menutup akaun pada bila-bila masa melalui Tetapan. Sebelum menutup akaun, selesaikan semua pesanan buku fizikal yang belum dihantar. Apabila akaun ditutup, kedai anda ditutup, semua buku disorok, dan maklumat peribadi anda dibuang daripada profil. Rekod pesanan, jualan dan komisen disimpan untuk tujuan perakaunan dan undang-undang, dan pembeli sedia ada terus boleh membaca ebook mereka (Seksyen 4). Baki hasil jualan yang belum dibayar akan dibayar kepada anda pada pusingan pembayaran seterusnya, selepas ditolak sebarang bayaran balik.</p>
        </S>

        <S no={13} tajuk="Data peribadi">
          <p>Kami mengumpul dan menggunakan maklumat anda (seperti nama, nombor telefon, maklumat SSM dan maklumat akaun bank) hanya untuk menyemak permohonan, mengendalikan kedai, membayar hasil jualan dan mematuhi undang-undang, selaras dengan Akta Perlindungan Data Peribadi 2010 dan <Link to="/privasi">Dasar Privasi</Link> kami.</p>
        </S>

        <S no={14} tajuk="Perubahan terma dan kadar">
          <p>Kami boleh mengemas kini terma ini dari semasa ke semasa. Perubahan kepada komisen platform atau caj akan dimaklumkan sekurang-kurangnya <b>30 hari</b> lebih awal melalui MyBookestra, dan tidak terpakai kepada jualan yang berlaku sebelum tarikh berkuat kuasa. Meneruskan penjualan selepas perubahan bermakna anda bersetuju dengan terma yang dikemas kini.</p>
        </S>

        <S no={15} tajuk="Undang-undang dan hubungi kami">
          <p>Terma ini ditadbir oleh undang-undang Malaysia. Sebarang pertanyaan, aduan hak cipta atau permintaan berkaitan data boleh dihantar ke <a href={`mailto:${EMEL_HUBUNGI}`}>{EMEL_HUBUNGI}</a>.</p>
        </S>
      </article>
    </>
  )
}
