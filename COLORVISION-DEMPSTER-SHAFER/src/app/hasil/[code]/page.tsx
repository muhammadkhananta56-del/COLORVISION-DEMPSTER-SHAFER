import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { loadResult } from "@/lib/pageData";
import { PrintButton, RememberExam } from "@/components/client";
import { BeliefBar, Badge, Container, Notice, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hasil pemeriksaan" };

export default async function Hasil({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = await loadResult(code);
  if (!data) notFound();
  if (!data.snapshot) redirect(data.exam.status === "IN_PROGRESS" ? `/tes/${code}` : `/analisis/${code}`);
  const { exam, snapshot } = data;
  const r = snapshot.result;
  const d = r.decision;
  const tone = d.code === "N" ? "ok" : d.code === "INVALID" || d.code === "INCONCLUSIVE" ? "bad" : "warn";
  const bar = { ok: "border-ok bg-teal-50", warn: "border-warn bg-amber-50", bad: "border-bad bg-red-50" }[tone];
  const errors = snapshot.answers.filter((a) => a.role === "SCREEN" && !a.correct).length;
  return (
    <>
      <RememberExam code={code} />
      <PageHead kicker="Hasil pemeriksaan" title="Ringkasan hasil skrining" />
      <Container>
        <div className="grid sm:grid-cols-4 gap-4 text-sm mb-6 print-card">
          {[["Kode", exam.code], ["Nama", exam.name], ["Umur / jenis kelamin", `${exam.age} th · ${exam.gender}`], ["Tanggal", (exam.finishedAt ?? exam.createdAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })]].map(([k, v]) => <div key={k}><p className="text-muted">{k}</p><p className="font-semibold num !font-sans">{v}</p></div>)}
        </div>
        <div className={`border-l-8 ${bar} rounded-r-lg p-5 mb-6 print-card`}>
          <p className="text-sm font-display font-semibold uppercase tracking-wider text-muted">Kesimpulan sistem pakar</p>
          <p className="text-2xl md:text-3xl font-display font-bold mt-1">{d.text}</p>
          {r.valid && d.code !== "INVALID" && <p className="mt-2">Belief tertinggi: <span className="num font-bold">{d.topBelief.toFixed(4)}</span> · aturan <span className="num">{d.rule}</span></p>}
          {r.invalidReason && <p className="mt-2">{r.invalidReason}</p>}
        </div>
        {r.warnings?.map((w) => <Notice key={w} tone="warn" title="Peringatan kualitas pemeriksaan"><p>{w}</p></Notice>)}
        {r.valid && r.table.length > 0 && (
          <section aria-labelledby="bp"><h2 id="bp" className="text-xl font-bold mb-3">Derajat kepercayaan: Belief (gelap) dan Plausibility (sampai ujung cyan)</h2>
            <div className="grid gap-3 md:grid-cols-2">{r.table.map((t) => <BeliefBar key={t.label} label={t.label} bel={t.bel} pl={t.pl} highlight={t.label === d.topCode} />)}</div>
            <p className="text-sm text-muted mt-2">Selisih Plausibility − Belief adalah ketidakpastian yang belum dapat dialokasikan oleh bukti.</p></section>
        )}
        <section className="mt-8 print-card" aria-labelledby="ev"><h2 id="ev" className="text-xl font-bold mb-3">Evidence</h2>
          <ul className="space-y-2">{r.evaluations.filter((e) => e.applicable).map((e) => <li key={e.code}><b className="num">{e.code}</b> {e.name}: {e.outcomeLabel ?? "belum lengkap"}{e.errors != null && <span className="text-muted"> · {e.errors} pola non-normal</span>}</li>)}</ul>
          <p className="text-sm text-muted mt-2">Kesalahan pada 16 pelat skrining: <span className="num">{errors}</span> (gagal bila ≥3). Waktu jawab rata-rata {(snapshot.answers.reduce((s, a) => s + a.ms, 0) / Math.max(1, snapshot.answers.length) / 1000).toFixed(1)} dtk/pelat.</p></section>
        {r.hasUncalibrated && <Notice tone="warn" title="Sebagian bobot masih sementara"><p>Satu atau lebih evidence memakai bobot yang belum divalidasi pakar atau diturunkan dari sumber sekunder. Perlakukan hasil dengan kehati-hatian ekstra.</p></Notice>}
        <Notice tone="info" title="Penting dipahami">
          <ul className="list-disc pl-5 space-y-1">
            <li>Ini skrining awal pada layar yang tidak dikalibrasi; <b>bukan diagnosis</b>.</li>
            <li>Hasil “normal” tidak menyingkirkan gangguan tritan, akromatopsia, atau defisiensi didapat.</li>
            <li>Pembedaan protan/deutan oleh pelat kurang andal. Konfirmasikan dengan dokter mata atau optometris (anomaloskop/uji klinis).</li>
          </ul></Notice>
        <div className="flex flex-wrap gap-3 mt-6 no-print">
          <Link href={`/hasil/${code}/perhitungan`} className="btn btn-primary">Detail perhitungan Dempster-Shafer</Link>
          <PrintButton /><Link href="/riwayat" className="btn btn-ghost">Riwayat</Link><Link href="/mulai" className="btn btn-ghost">Pemeriksaan baru</Link>
        </div>
        <p className="mt-6 text-xs text-muted">Mesin {r.engineVersion} · status {exam.status} <Badge>{exam.status}</Badge></p>
      </Container>
    </>
  );
}
