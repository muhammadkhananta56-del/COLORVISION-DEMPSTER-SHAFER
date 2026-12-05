import Link from "next/link";
import { PlateImg } from "@/components/plate-img";
import { Container, MassTable } from "@/components/ui";
import { getDb } from "@/lib/db";
import { j } from "@/lib/service";
import { runCase, type CaseDef } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Contoh V3 dihitung hidup oleh mesin inferensi dari kasus validasi di database (bukan angka statis). */
async function liveV3() {
  try {
    const c = await getDb().validationCase.findUnique({ where: { code: "V3" } });
    if (!c) return null;
    const run = runCase({ code: c.code, title: c.title, description: c.description, frame: j(c.frame, []), evidences: j(c.evidences, []), expected: j(c.expected, {}) } as CaseDef);
    const cmp = (n: string) => run.comparisons.find((x) => x.name === n);
    return { run, belD: cmp("Bel({D})"), plD: cmp("Pl({D})") };
  } catch { return null; }
}

export default async function Home() {
  const v3 = await liveV3();
  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 md:py-20 grid md:grid-cols-[1.15fr_1fr] gap-10 items-center">
          <div>
            <p className="font-display text-cyan-300 text-sm font-semibold uppercase tracking-wider mb-3">Sistem pakar · Teori Dempster-Shafer</p>
            <h1 className="text-4xl md:text-5xl font-extrabold !text-white leading-tight">Skrining buta warna yang menunjukkan cara berpikirnya.</h1>
            <p className="mt-5 text-lg text-slate-200 max-w-xl">Jawab 17–21 pelat angka. Sistem mengubah jawaban menjadi evidence, menghitung belief dan plausibility, lalu menampilkan setiap langkah perhitungannya, dari massa awal sampai faktor konflik.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/mulai" className="btn btn-primary">Mulai pemeriksaan</Link>
              <Link href="/validasi" className="btn border-2 border-navy-700 text-white hover:bg-navy-800">Lihat validasi metode</Link>
            </div>
            <p className="mt-6 text-sm text-slate-300">Estimasi 3–5 menit · tanpa akun · hasil dapat dicetak</p>
          </div>
          <figure className="justify-self-center text-center">
            <PlateImg code="demo" size={340} className="ring-4 ring-navy-700" />
            <figcaption className="text-sm text-slate-300 mt-3 max-w-xs mx-auto">Pelat contoh buatan ColorVision. Orang dengan penglihatan warna normal melihat sebuah angka dua digit.</figcaption>
          </figure>
        </div>
      </section>

      <Container>
        <div className="grid md:grid-cols-[1fr_1.1fr] gap-10 items-start">
          <div>
            <h2 className="text-3xl font-bold mb-4">Dari jawaban ke kesimpulan, tanpa kotak hitam</h2>
            <ol className="space-y-4">
              {[["Pelat", "Pelat titik pseudoisokromatik menguji sumbu merah-hijau. Satu pelat kontrol memastikan layar dan pencahayaan layak."],
                ["Evidence", "Jumlah kesalahan skrining dan pola jawaban klasifikasi menjadi evidence, bukan tebakan per pelat."],
                ["BPA", "Setiap evidence diberi massa dari sensitivitas dan spesifisitas pada literatur; sisanya diserahkan ke Θ."],
                ["Dempster", "Evidence digabung dengan aturan Dempster, faktor konflik K dihitung dan ditampilkan."],
                ["Keputusan", "Belief dan Plausibility dibandingkan dengan ambang keputusan yang dapat diaudit."]].map(([t, d], i) => (
                <li key={t} className="flex gap-4"><span className="shrink-0 size-9 rounded-full bg-navy-900 text-white grid place-items-center font-display font-bold">{i + 1}</span><div><p className="font-display font-semibold">{t}</p><p className="text-muted">{d}</p></div></li>))}
            </ol>
          </div>
          <div className="border border-line rounded-xl p-5 bg-surface">
            <p className="font-display font-semibold mb-1">Contoh perhitungan nyata (kasus V3)</p>
            <p className="text-sm text-muted mb-3">E1 (gagal skrining): m({"{P,D}"}) = 0,925 · E2 (pola deutan): m({"{D}"}) = 0,70. K = 0.</p>
            <MassTable caption="Hasil kombinasi E1 ⊕ E2" rows={v3 ? v3.run.final.map((f) => ({ label: f.label, value: `${Math.round(f.program * 1e6) / 1e6} = ${f.exact}` })) : []} />
            {v3?.belD && v3.plD && <p className="text-sm mt-3">Bel(D) = {v3.belD.program.toFixed(4)} · Pl(D) = {v3.plD.program.toFixed(4)} → <b>Deutan, terindikasi kuat</b>, dengan ketidakpastian yang tetap terlihat.</p>}
          </div>
        </div>
      </Container>

      <section className="bg-surface border-y border-line">
        <Container>
          <h2 className="text-3xl font-bold mb-6">Dibuat untuk dapat dipertanggungjawabkan</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[["Angka bersumber", "Reliabilitas BPA dihitung dari data Birch (1997, 2010) dan Arnegard dkk. (2022). Tidak ada angka evidence tanpa referensi; yang belum bersumber ditandai “sementara”."],
              ["Dapat diperiksa", "Halaman validasi membandingkan hitungan tangan, pecahan eksak, dan program untuk tujuh kasus, termasuk konflik tinggi dan konflik total."],
              ["Jujur soal batas", "Ini skrining awal pada layar yang belum dikalibrasi. Tritan, akromatopsia, dan defisiensi didapat tidak dinilai. Hasil bukan diagnosis."]].map(([t, d]) => (
              <div key={t}><h3 className="text-lg font-bold mb-2">{t}</h3><p className="text-muted">{d}</p></div>))}
          </div>
        </Container>
      </section>
      <Container className="text-center">
        <h2 className="text-3xl font-bold mb-3">Siap mencoba?</h2>
        <p className="text-muted mb-6">Duduk di ruangan terang alami, atur kecerahan layar ke sedang-tinggi, dan matikan filter cahaya biru.</p>
        <Link href="/mulai" className="btn btn-dark">Mulai pemeriksaan</Link>
      </Container>
    </>
  );
}
