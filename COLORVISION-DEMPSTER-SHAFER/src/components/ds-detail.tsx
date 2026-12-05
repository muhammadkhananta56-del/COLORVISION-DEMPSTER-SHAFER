import type { InferenceResult } from "@/lib/assess";
import { BeliefBar, Badge, MassTable, calibrationBadge } from "./ui";

export function DsDetail({ r, refs }: { r: InferenceResult; refs: Record<string, string> }) {
  return (
    <div className="space-y-10">
      {r.warnings?.map((w) => <p key={w} role="alert" className="border-l-4 border-warn bg-amber-50 rounded-r-md px-4 py-3 text-sm">{w}</p>)}
      <section aria-labelledby="s1">
        <h2 id="s1" className="text-2xl font-bold mb-1">1. Evidence yang terbentuk dari jawaban</h2>
        <p className="text-muted mb-3">Frame of discernment Θ = {`{${r.frame.join(", ")}}`}. Tiap evidence adalah satu kelompok pemeriksaan; hasilnya dipetakan ke satu aturan.</p>
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Evidence</th><th>Jawaban</th><th>Hasil</th><th>Status</th></tr></thead><tbody>
          {r.evaluations.map((e) => (
            <tr key={e.code}><td><span className="num font-semibold">{e.code}</span> {e.name}</td>
              <td className="num">{e.counts ? `kesalahan ${e.errors} · normal ${e.counts.normal}, protan ${e.counts.protan}, deutan ${e.counts.deutan}, lain ${e.counts.other}` : `${e.answered}/${e.planned} dijawab`}</td>
              <td>{e.outcomeLabel ?? "—"}</td><td>{e.applicable ? (e.complete ? <Badge tone="ok">Dipakai</Badge> : <Badge>Belum lengkap</Badge>) : <Badge>Tidak dievaluasi</Badge>}{e.note && <span className="block text-xs text-muted mt-1">{e.note}</span>}</td></tr>
          ))}</tbody></table></div>
      </section>

      <section aria-labelledby="s2">
        <h2 id="s2" className="text-2xl font-bold mb-1">2. Basic Probability Assignment (BPA)</h2>
        <p className="text-muted mb-3">Massa himpunan fokal = reliabilitas × bobot aturan; sisanya diberikan ke Θ (ketidaktahuan). Reliabilitas berasal dari data uji diagnostik pada literatur.</p>
        {r.used.length === 0 && <p>Belum ada evidence.</p>}
        <div className="grid gap-5 md:grid-cols-2">
          {r.used.map((u, i) => (
            <div key={u.code} className="border border-line rounded-lg p-4 print-card">
              <div className="flex items-center justify-between gap-2 mb-2"><h3 className="font-display font-semibold">m{i + 1} = {u.code}: {u.outcomeLabel}</h3>{calibrationBadge(u.calibration)}</div>
              <p className="text-sm mb-1"><b>Reliabilitas</b> <span className="num">r = {u.reliability}</span>{" "}
                {u.method === "YOUDEN" && <span className="num">(= Se + Sp − 1 = {u.sensitivity} + {u.specificity} − 1)</span>}
                {u.method === "ACCURACY" && <span className="num">(= 2×akurasi − 1 = 2×{u.accuracy} − 1)</span>}</p>
              <p className="text-sm mb-2"><b>Bobot aturan</b> <span className="num">w = {u.weight}</span> · m({u.focalLabel}) = r×w = <span className="num">{Math.round(u.focalMass * 1e6) / 1e6}</span> · m(Θ) = 1 − r×w = <span className="num">{Math.round(u.thetaMass * 1e6) / 1e6}</span></p>
              <MassTable rows={u.mass} caption={`Mass function ${u.code}`} />
              <p className="text-xs text-muted mt-2">Sumber: {u.referenceKeys.map((k) => refs[k] ?? k).join("; ") || "—"}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="s3">
        <h2 id="s3" className="text-2xl font-bold mb-1">3. Kombinasi Dempster bertahap</h2>
        <div className="border border-line rounded-lg p-4 bg-surface mb-4 text-sm">
          <p className="num">K = Σ<sub>A∩B=∅</sub> m₁(A)·m₂(B)</p>
          <p className="num">m₁₂(C) = Σ<sub>A∩B=C</sub> m₁(A)·m₂(B) / (1 − K), C ≠ ∅</p>
        </div>
        {r.steps.length === 0 && <p className="text-muted">Hanya satu evidence yang dipakai, sehingga tidak ada kombinasi: mass function akhir = m1.</p>}
        {r.steps.map((s) => (
          <div key={s.index} className="mb-8">
            <h3 className="font-display font-semibold text-lg mb-2">Langkah {s.index}: {s.label}</h3>
            <div className="table-wrap"><table className="tbl"><thead><tr><th>A (dari akumulasi)</th><th>m(A)</th><th>B (evidence baru)</th><th>m(B)</th><th>A∩B</th><th>m(A)·m(B)</th><th>Eksak</th></tr></thead><tbody>
              {s.rows.map((p, i) => <tr key={i} className={p.intersection === "∅" ? "hl" : ""}><td className="num">{p.a}</td><td className="num">{p.ma}</td><td className="num">{p.b}</td><td className="num">{p.mb}</td><td className="num">{p.intersection}</td><td className="num">{p.product}</td><td className="num">{(p as unknown as { exact: string }).exact}</td></tr>)}
            </tbody></table></div>
            <p className="mt-2 num">Faktor konflik K = {Math.round(s.K * 1e6) / 1e6} (eksak {s.KExact}) · penyebut 1 − K = {Math.round(s.normalizer * 1e6) / 1e6}{s.K > 0 ? " · baris berlatar cyan = irisan kosong (menyumbang ke K)" : ""}</p>
            <div className="grid md:grid-cols-2 gap-4 mt-3">
              <div><p className="font-semibold text-sm mb-1">Sebelum normalisasi</p><MassTable rows={s.unnormalized} /></div>
              <div><p className="font-semibold text-sm mb-1">Setelah dibagi (1 − K)</p><MassTable rows={s.result} /></div>
            </div>
            <p className="text-xs text-muted mt-1">Selisih terbesar program (float) vs hitungan eksak (pecahan): <span className="num">{s.maxAbsDiff.toExponential(2)}</span></p>
          </div>
        ))}
      </section>

      <section aria-labelledby="s4">
        <h2 id="s4" className="text-2xl font-bold mb-3">4. Mass function akhir: program vs hitungan manual eksak</h2>
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Himpunan</th><th>Program (float)</th><th>Manual (pecahan eksak)</th></tr></thead><tbody>
          {r.final.map((f, i) => <tr key={f.key}><td className="num">{f.label}</td><td className="num">{f.value}</td><td className="num">{r.finalExact[i]?.value ?? "—"}</td></tr>)}
        </tbody></table></div>
        {r.totalMass != null && <p className="text-sm text-muted mt-2 num">Total massa = {Math.round(r.totalMass * 1e6) / 1e6} (eksak {r.totalMassExact})</p>}
      </section>

      <section aria-labelledby="s5">
        <h2 id="s5" className="text-2xl font-bold mb-1">5. Belief dan Plausibility</h2>
        <p className="text-muted mb-3 num">Bel(A) = Σ<sub>B⊆A</sub> m(B) · Pl(A) = Σ<sub>B∩A≠∅</sub> m(B) · ketidakpastian = Pl − Bel</p>
        <div className="grid gap-3 md:grid-cols-2">{r.table.map((t) => <BeliefBar key={t.label} label={t.label} bel={t.bel} pl={t.pl} highlight={t.label === r.decision.topCode} />)}</div>
        {r.tableExact && (
          <div className="table-wrap mt-4"><table className="tbl"><caption className="sr-only">Belief dan Plausibility: program vs pecahan eksak</caption><thead><tr><th>Hipotesis</th><th>Bel (float)</th><th>Bel (eksak)</th><th>Pl (float)</th><th>Pl (eksak)</th></tr></thead><tbody>
            {r.table.map((t, i) => <tr key={t.label}><td className="num">{t.label}</td><td className="num">{t.bel.toFixed(4)}</td><td className="num">{r.tableExact![i].bel}</td><td className="num">{t.pl.toFixed(4)}</td><td className="num">{r.tableExact![i].pl}</td></tr>)}
          </tbody></table></div>
        )}
        {r.tableMaxDiff != null && <p className="text-xs text-muted mt-1">Selisih terbesar Bel/Pl float vs eksak: <span className="num">{r.tableMaxDiff.toExponential(2)}</span></p>}
      </section>

      <section aria-labelledby="s6">
        <h2 id="s6" className="text-2xl font-bold mb-2">6. Aturan keputusan</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>R0: pelat kontrol salah → pemeriksaan tetap dihitung sampai selesai, tetapi hasil diberi peringatan kualitas dan disarankan diulang.</li>
          <li>R1: Bel(kategori teratas) ≥ <span className="num">{r.settings.belStrong}</span> → terindikasi kuat.</li>
          <li>R2: <span className="num">{r.settings.belModerate}</span> ≤ Bel &lt; <span className="num">{r.settings.belStrong}</span> → terindikasi sedang.</li>
          <li>R3: Bel({"{P, D}"}) ≥ <span className="num">{r.settings.belModerate}</span> tetapi tipe belum jelas → gangguan merah-hijau, tipe belum pasti.</li>
          <li>R4: selainnya → tidak konklusif.</li>
        </ul>
        <p className="mt-3"><b>Aturan terpenuhi:</b> <span className="num">{r.decision.rule}</span> → <b>{r.decision.text}</b></p>
        <p className="text-sm text-muted mt-1">Ambang R1/R2 adalah parameter kebijakan keputusan (dapat diubah admin), bukan data empiris.</p>
      </section>
    </div>
  );
}
