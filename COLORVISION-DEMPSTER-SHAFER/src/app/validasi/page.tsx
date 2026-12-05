import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { j } from "@/lib/service";
import { runCase, type CaseDef } from "@/lib/validation";
import { FloatField as F, belief, combine, makeMass } from "@/lib/ds/engine";
import plateVerification from "@/data/plate-verification.json";
import { Badge, Container, Notice, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Validasi sistem" };
export const dynamic = "force-dynamic";

function sensitivity() {
  const frame = ["N", "P", "D"];
  const sets = [
    { name: "Birch (default sistem)", r1: 0.925, r2: 0.7, note: "Se 0,984 (Birch 2010), Sp 0,941 (Birch 1997); akurasi klasifikasi 0,85" },
    { name: "Arnegard 2022 (konservatif, acuan genotipe)", r1: 0.48, r2: 0.7, note: "Se 0,50, Sp 0,98 untuk E1; E2 tetap" },
  ];
  return sets.map((s) => {
    const m1 = makeMass(F, frame, [{ set: ["P", "D"], mass: s.r1 }, { set: ["*"], mass: 1 - s.r1 }]);
    const m2 = makeMass(F, frame, [{ set: ["D"], mass: s.r2 }, { set: ["*"], mass: 1 - s.r2 }]);
    const fin = combine(F, frame, m1, m2).result;
    const n = makeMass(F, frame, [{ set: ["N"], mass: s.r1 }, { set: ["*"], mass: 1 - s.r1 }]);
    return { ...s, belD: belief(F, fin, ["D"], frame), belRG: belief(F, fin, ["P", "D"], frame), belN: belief(F, n, ["N"], frame) };
  });
}

export default async function Validasi() {
  const db = getDb();
  const cases = (await db.validationCase.findMany({ orderBy: { sortOrder: "asc" } })).map((c) => runCase({ code: c.code, title: c.title, description: c.description, frame: j(c.frame, []), evidences: j(c.evidences, []), expected: j(c.expected, {}) } as CaseDef));
  const refs = await db.reference.findMany({ orderBy: { id: "asc" } });
  const plates = plateVerification as { rows: { code: string; role: string; text: string; normal: number; protan: number; deutan: number; normalB?: number; protanB?: number; deutanB?: number; lum: number; pass: boolean; rule: string }[]; method: string; generatedAt: string };
  const sens = sensitivity();
  const allPass = cases.every((c) => c.pass);
  return (
    <>
      <PageHead kicker="Validasi akademik" title="Membuktikan perhitungannya benar">Setiap kasus dihitung tiga kali: nilai harapan hitungan tangan, pecahan eksak (BigInt), dan program (floating point). Hasilnya dijalankan ulang setiap halaman ini dibuka.</PageHead>
      <Container className="space-y-12">
        <Notice tone={allPass ? "ok" : "bad"} title={allPass ? `Semua ${cases.length} kasus sesuai` : "Ada kasus yang tidak sesuai"}><p>Toleransi program vs eksak: 1e-12. Nilai harapan diverifikasi terpisah dengan modul Fraction Python (lihat laporan pengujian).</p></Notice>

        {cases.map((c) => (
          <section key={c.code} aria-labelledby={`c-${c.code}`} className="border border-line rounded-xl p-5">
            <div className="flex flex-wrap items-center gap-3 mb-1"><Badge tone="cyan">{c.code}</Badge><h2 id={`c-${c.code}`} className="text-xl font-bold">{c.title}</h2><Badge tone={c.pass ? "ok" : "bad"}>{c.pass ? "SESUAI" : "TIDAK SESUAI"}</Badge></div>
            <p className="text-muted mb-4">{c.description}</p>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              {c.inputs.map((i) => <div key={i.label}><p className="font-semibold text-sm mb-1">{i.label}</p><div className="table-wrap"><table className="tbl"><tbody>{i.rows.map((r) => <tr key={r.label}><td className="num">m({r.label})</td><td className="num">{r.value}</td></tr>)}</tbody></table></div></div>)}
            </div>
            {c.errorRaised && <Notice tone="warn" title="Sistem menolak kombinasi"><p>{c.errorRaised}</p></Notice>}
            {c.steps.map((s) => (
              <div key={s.label} className="mb-4"><p className="font-semibold mb-1">{s.label}</p>
                <div className="table-wrap"><table className="tbl"><thead><tr><th>A</th><th>m(A)</th><th>B</th><th>m(B)</th><th>A∩B</th><th>Hasil kali</th><th>Eksak</th></tr></thead><tbody>
                  {s.pairs.map((p, i) => <tr key={i} className={p.inter === "∅" ? "hl" : ""}><td className="num">{p.a}</td><td className="num">{p.ma}</td><td className="num">{p.b}</td><td className="num">{p.mb}</td><td className="num">{p.inter}</td><td className="num">{p.product}</td><td className="num">{p.exact}</td></tr>)}</tbody></table></div>
                <p className="num mt-1">K = {s.K} = {s.KExact} · 1−K = {s.normalizer}</p></div>
            ))}
            <p className="font-semibold mb-1">Perbandingan manual vs program</p>
            <div className="table-wrap"><table className="tbl"><thead><tr><th>Besaran</th><th>Manual (harapan)</th><th>Eksak (pecahan)</th><th>Program</th><th>|selisih|</th><th>Status</th></tr></thead><tbody>
              {c.comparisons.map((x) => <tr key={x.name}><td className="num">{x.name}</td><td className="num">{x.expected}</td><td className="num">{x.exact}</td><td className="num">{x.program}</td><td className="num">{x.diff.toExponential(1)}</td><td>{x.pass ? <Badge tone="ok">sesuai</Badge> : <Badge tone="bad">beda</Badge>}</td></tr>)}</tbody></table></div>
          </section>
        ))}

        <section aria-labelledby="sa"><h2 id="sa" className="text-2xl font-bold mb-2">Analisis sensitivitas terhadap sumber parameter</h2>
          <p className="text-muted mb-3">Skenario: pengamat gagal skrining dengan pola deutan (E1 positif + E2 deutan) atau lulus skrining. Dua set reliabilitas dari literatur yang berbeda menghasilkan tingkat keyakinan berbeda; ini ketidakpastian ilmiah nyata, bukan galat program.</p>
          <div className="table-wrap"><table className="tbl"><thead><tr><th>Set parameter</th><th>r(E1)</th><th>Bel(D)</th><th>Bel({"{P,D}"})</th><th>Bel(N) jika lulus</th></tr></thead><tbody>
            {sens.map((s) => <tr key={s.name}><td><b>{s.name}</b><br /><span className="text-xs text-muted">{s.note}</span></td><td className="num">{s.r1}</td><td className="num">{s.belD.toFixed(4)}</td><td className="num">{s.belRG.toFixed(4)}</td><td className="num">{s.belN.toFixed(4)}</td></tr>)}</tbody></table></div></section>

        <section aria-labelledby="pv"><h2 id="pv" className="text-2xl font-bold mb-2">Verifikasi desain pelat (simulasi defisiensi warna)</h2>
          {plates ? (<>
            <p className="text-muted mb-3">{plates.method}. d′ = keterpisahan figur vs latar pada warna yang dipersepsikan (lantai derau σ = 0,01 OKLab). Dibuat {new Date(plates.generatedAt).toLocaleString("id-ID")}.</p>
            <div className="table-wrap"><table className="tbl"><thead><tr><th>Pelat</th><th>Peran</th><th>d′ normal</th><th>d′ protan</th><th>d′ deutan</th><th>Digit kanan (N/P/D)</th><th>Petunjuk luminans</th><th>Lulus</th></tr></thead><tbody>
              {plates.rows.map((r) => <tr key={r.code}><td className="num">{r.code}</td><td>{r.role}</td><td className="num">{r.normal}</td><td className="num">{r.protan}</td><td className="num">{r.deutan}</td><td className="num">{r.normalB != null ? `${r.normalB} / ${r.protanB} / ${r.deutanB}` : "—"}</td><td className="num">{r.lum}</td><td>{r.pass ? <Badge tone="ok">ya</Badge> : <Badge tone="bad">tidak</Badge>}</td></tr>)}</tbody></table></div>
            <Notice tone="warn" title="Batas verifikasi"><p>Simulasi dikromasi penuh bukan pengganti uji pada pengamat nyata (trikromat anomali, variasi layar). Pada pelat klasifikasi, margin protan vs deutan hanya moderat; ini sejalan dengan literatur bahwa pelat kurang andal membedakan keduanya, sehingga E2 ditandai “sementara”.</p></Notice></>
          ) : <p>Jalankan <code>npm run verify:plates</code> untuk menghasilkan data verifikasi.</p>}
        </section>

        <section aria-labelledby="rf"><h2 id="rf" className="text-2xl font-bold mb-3">Referensi</h2>
          <ol className="space-y-3 list-decimal pl-6">{refs.map((r) => <li key={r.key}><span className="font-semibold">{r.citation}</span>{r.doi && <> DOI: <span className="num">{r.doi}</span>.</>}{r.url && <> <a className="text-cyan-800 underline" href={r.url} rel="noreferrer noopener" target="_blank">tautan</a></>}{r.note && <span className="block text-sm text-muted">{r.note}</span>}</li>)}</ol></section>
      </Container>
    </>
  );
}
