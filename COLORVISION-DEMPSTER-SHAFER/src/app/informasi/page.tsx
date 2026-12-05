import type { Metadata } from "next";
import { Container, Notice, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Informasi buta warna" };

export default function Info() {
  return (
    <>
      <PageHead kicker="Edukasi" title="Memahami buta warna (gangguan penglihatan warna)">Istilah “buta warna” umumnya berarti sulit membedakan warna tertentu, bukan melihat dunia hitam-putih.</PageHead>
      <Container className="prose-cv">
        <h2>Bagaimana mata melihat warna</h2>
        <p>Retina memiliki tiga jenis sel kerucut yang peka terhadap gelombang panjang (L, “merah”), menengah (M, “hijau”), dan pendek (S, “biru”). Otak membandingkan sinyal ketiganya untuk membentuk persepsi warna. Gangguan pada salah satu jenis kerucut mengubah perbandingan itu.</p>
        <h2>Jenis utama</h2>
        <ul>
          <li><strong>Protan (kerucut-L terganggu):</strong> protanomali (sebagian) atau protanopia (tidak berfungsi). Merah tampak lebih gelap dan mudah tertukar dengan hijau atau cokelat.</li>
          <li><strong>Deutan (kerucut-M terganggu):</strong> deuteranomali atau deuteranopia. Bentuk paling sering; merah dan hijau mudah tertukar.</li>
          <li><strong>Tritan (kerucut-S):</strong> biru-kuning; jauh lebih jarang. <em>Tidak dinilai</em> oleh ColorVision.</li>
          <li><strong>Akromatopsia:</strong> sangat jarang; sering disertai gangguan ketajaman dan silau. <em>Tidak dinilai.</em></li>
        </ul>
        <h2>Seberapa umum</h2>
        <p>Pada populasi keturunan Eropa, gangguan merah-hijau kongenital dilaporkan pada sekitar 8–10% pria dan sekitar 0,5% wanita (dirangkum dalam Arnegard dkk., 2022). Gen kerucut-L dan -M berada pada kromosom X sehingga pria lebih sering terdampak. Angka pada populasi Indonesia dapat berbeda dan memerlukan studi lokal.</p>
        <h2>Penyebab</h2>
        <ul><li>Bawaan (kongenital), paling sering dan stabil seumur hidup.</li><li>Didapat: penyakit retina atau saraf optik, diabetes, glaukoma, efek obat atau zat tertentu, dan penuaan. Skrining ini tidak dirancang untuk menilainya.</li></ul>
        <h2>Dampak sehari-hari</h2>
        <p>Kesulitan membaca peta atau grafik berkode warna, memilih buah matang, membedakan kabel, atau mengenali indikator lampu. Beberapa profesi (penerbangan, pelayaran, perkeretaapian, kelistrikan) mensyaratkan uji resmi.</p>
        <Notice tone="warn" title="Keterbatasan penting"><p>Pelat pseudoisokromatik sensitif terhadap gangguan merah-hijau tetapi tidak sempurna. Studi yang membandingkan dengan pemeriksaan genetik melaporkan sensitivitas Ishihara yang jauh lebih rendah dari anggapan umum, dan pembedaan protan/deutan oleh pelat tergolong kurang andal. Layar komputer yang belum dikalibrasi menambah ketidakpastian.</p></Notice>
        <h2>Pemeriksaan lanjutan</h2>
        <p>Dokter mata atau optometris dapat menggunakan anomaloskop (standar emas fungsional), uji penyusunan warna (Farnsworth D-15, FM-100), pelat HRR, atau uji genetik. Bila hasil skrining menunjukkan indikasi, atau Anda membutuhkan sertifikasi, lakukan pemeriksaan tersebut.</p>
      </Container>
    </>
  );
}
