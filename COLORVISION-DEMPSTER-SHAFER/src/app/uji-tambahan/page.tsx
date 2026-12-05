import type { Metadata } from "next";
import Link from "next/link";
import { Container, Notice, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Uji tambahan" };
export default function Tambahan() {
  return (
    <>
      <PageHead kicker="Demonstrasi" title="Uji tambahan: penyusunan warna dan lentera">Dua latihan pelengkap di luar skrining utama Dempster-Shafer.</PageHead>
      <Container>
        <Notice tone="warn" title="Bukan bagian dari inferensi dan bukan uji klinis"><p>Kedua uji ini tidak memengaruhi hasil skrining Dempster-Shafer dan tidak disimpan. Warna dibangkitkan pada ruang OKLCH, bukan cap Munsell terkalibrasi (FM-100) atau lentera klinis berfilter, dan tampilannya bergantung pada layar. Tidak ada ambang diagnosis; hanya skor deskriptif.</p></Notice>
        <div className="grid gap-5 md:grid-cols-2">
          <Link href="/uji-tambahan/penyusunan-warna" className="border border-line rounded-xl p-5 hover:bg-surface"><h2 className="text-xl font-bold mb-1">Penyusunan warna (gaya Farnsworth-Munsell)</h2><p className="text-muted">Susun gradasi merah → kuning → hijau → biru → ungu. Skor error dihitung di server.</p></Link>
          <Link href="/uji-tambahan/lentera" className="border border-line rounded-xl p-5 hover:bg-surface"><h2 className="text-xl font-bold mb-1">Lentera warna</h2><p className="text-muted">Kenali lampu sinyal merah, hijau, atau putih (9 lampu).</p></Link>
        </div>
      </Container>
    </>
  );
}
