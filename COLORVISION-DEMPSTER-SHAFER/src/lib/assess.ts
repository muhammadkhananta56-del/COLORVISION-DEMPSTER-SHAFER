/**
 * Pipeline inferensi (murni, tanpa database):
 *   jawaban pengguna -> hasil tiap evidence -> BPA (mass function) -> kombinasi Dempster -> Bel/Pl -> keputusan.
 */
import {
  FloatField, FracField, THETA, combineAll, hypothesisTable, hypothesisTableExact, makeMass, massToRecord, prettySet, setKey,
  type HypothesisRow, type HypothesisRowExact, type Mass,
} from "./ds/engine";
import { Frac } from "./ds/fraction";

export const ENGINE_VERSION = "cv-ds-1.1";

export interface KbOutcome { code: string; label: string; description: string; minErrors: number | null; maxErrors: number | null; focalSet: string[]; weight: number }
export interface KbEvidence {
  code: string; name: string; description: string; kind: string; requires: string | null;
  sensitivity: number | null; specificity: number | null; accuracy: number | null;
  reliability: number; reliabilityMethod: string; calibration: string; referenceKeys: string[]; sortOrder: number; outcomes: KbOutcome[];
}
export interface KbPlate { code: string; evidenceCode: string; role: string; normalAnswer: string; protanAnswer: string | null; deutanAnswer: string | null; sortOrder: number }
export interface KbCategory { code: string; name: string; description: string }
export interface KnowledgeBase {
  frame: string[]; categories: KbCategory[]; evidences: KbEvidence[]; plates: KbPlate[];
  settings: { belStrong: number; belModerate: number };
}
export interface AnswerIn { plateCode: string; answer: string }

export const NONE_ANSWER = "NONE";
export type Pattern = "NORMAL" | "PROTAN" | "DEUTAN" | "OTHER";

export function patternOf(p: KbPlate, answer: string): Pattern {
  if (answer === p.normalAnswer) return "NORMAL";
  if (p.protanAnswer && answer === p.protanAnswer) return "PROTAN";
  if (p.deutanAnswer && answer === p.deutanAnswer) return "DEUTAN";
  return "OTHER";
}

/** Reliabilitas BPA dari data uji diagnostik. Pembulatan 4 desimal agar angka dapat ditelusuri di papan tulis. */
export function reliabilityFrom(method: string, v: { sensitivity?: number | null; specificity?: number | null; accuracy?: number | null; manual?: number | null }): number | null {
  const r4 = (x: number) => Math.round(x * 1e4) / 1e4;
  if (method === "YOUDEN" && v.sensitivity != null && v.specificity != null) return Math.min(1, Math.max(0, r4(v.sensitivity + v.specificity - 1)));
  if (method === "ACCURACY" && v.accuracy != null) return Math.min(1, Math.max(0, r4(2 * v.accuracy - 1)));
  if (method === "MANUAL" && v.manual != null) return Math.min(1, Math.max(0, v.manual));
  return null;
}

export interface EvidenceEval {
  code: string; name: string; kind: string; applicable: boolean; complete: boolean;
  errors?: number; counts?: { normal: number; protan: number; deutan: number; other: number }; answered: number; planned: number;
  outcomeCode: string | null; outcomeLabel: string | null; note: string;
}

function evaluateEvidence(kb: KnowledgeBase, ev: KbEvidence, answers: AnswerIn[], prior: Map<string, string | null>): EvidenceEval {
  const plates = kb.plates.filter((p) => p.evidenceCode === ev.code && p.role !== "CONTROL");
  const byCode = new Map(answers.map((a) => [a.plateCode, a.answer]));
  const mine = plates.filter((p) => byCode.has(p.code));
  const base = { code: ev.code, name: ev.name, kind: ev.kind, answered: mine.length, planned: plates.length, outcomeCode: null, outcomeLabel: null };
  if (ev.requires) {
    const [reqCode, reqOutcome] = ev.requires.split(":");
    if (prior.get(reqCode) !== reqOutcome) return { ...base, applicable: false, complete: false, note: `Tidak dievaluasi: prasyarat ${ev.requires} tidak terpenuhi.` };
  }
  const complete = plates.length > 0 && mine.length === plates.length;
  if (!complete) return { ...base, applicable: true, complete: false, note: "Belum semua pelat dijawab." };
  const counts = { normal: 0, protan: 0, deutan: 0, other: 0 };
  let errors = 0;
  for (const p of mine) {
    const pat = patternOf(p, byCode.get(p.code) ?? NONE_ANSWER);
    counts[pat.toLowerCase() as keyof typeof counts]++;
    if (pat !== "NORMAL") errors++;
  }
  let code: string | null = null;
  if (ev.kind === "SCREENING") {
    code = ev.outcomes.find((o) => (o.minErrors == null || errors >= o.minErrors) && (o.maxErrors == null || errors <= o.maxErrors))?.code ?? null;
  } else if (ev.kind === "CLASSIFICATION") {
    code = counts.protan > counts.deutan ? "PROTAN_PATTERN" : counts.deutan > counts.protan ? "DEUTAN_PATTERN" : counts.normal > 0 && counts.normal >= counts.other ? "NORMAL_PATTERN" : "INCONCLUSIVE";
    if (!ev.outcomes.some((o) => o.code === code)) code = ev.outcomes.find((o) => o.code === "INCONCLUSIVE")?.code ?? null;
  }
  const label = ev.outcomes.find((o) => o.code === code)?.label ?? null;
  return { ...base, applicable: true, complete: true, errors, counts, outcomeCode: code, outcomeLabel: label, note: code ? "" : "Tidak ada aturan yang cocok untuk hasil ini." };
}

export function evaluateAll(kb: KnowledgeBase, answers: AnswerIn[]): EvidenceEval[] {
  const prior = new Map<string, string | null>();
  const out: EvidenceEval[] = [];
  for (const ev of [...kb.evidences].filter((e) => e.kind !== "CONTROL").sort((a, b) => a.sortOrder - b.sortOrder)) {
    const r = evaluateEvidence(kb, ev, answers, prior);
    prior.set(ev.code, r.outcomeCode);
    out.push(r);
  }
  return out;
}

export function controlStatus(kb: KnowledgeBase, answers: AnswerIn[]): "PASS" | "FAIL" | "PENDING" {
  const ctl = kb.plates.filter((p) => p.role === "CONTROL");
  if (ctl.length === 0) return "PASS";
  const byCode = new Map(answers.map((a) => [a.plateCode, a.answer]));
  if (ctl.some((p) => !byCode.has(p.code))) return "PENDING";
  return ctl.every((p) => byCode.get(p.code) === p.normalAnswer) ? "PASS" : "FAIL";
}

/** Pelat berikutnya + progres. Pelat klasifikasi hanya muncul bila prasyaratnya terpenuhi (tes adaptif). */
export function nextStep(kb: KnowledgeBase, answers: AnswerIn[]): { next: string | null; answered: number; planned: number } {
  const done = new Set(answers.map((a) => a.plateCode));
  const evals = evaluateAll(kb, answers);
  const prior = new Map(evals.map((e) => [e.code, e.outcomeCode]));
  const ordered = [...kb.plates].sort((a, b) => a.sortOrder - b.sortOrder);
  let planned = 0;
  let next: string | null = null;
  for (const p of ordered) {
    const ev = kb.evidences.find((e) => e.code === p.evidenceCode);
    let eligible = true;
    if (ev?.requires) {
      const [rc, ro] = ev.requires.split(":");
      eligible = prior.get(rc) === ro;
    }
    if (p.role === "CONTROL") eligible = true;
    if (!eligible) continue;
    planned++;
    if (!done.has(p.code) && next === null) next = p.code;
  }
  // Jawaban salah (termasuk pada pelat kontrol) TIDAK menghentikan pemeriksaan: alur hanya berakhir bila semua pelat yang wajib sudah dijawab.
  return { next, answered: answers.length, planned: Math.max(planned, answers.length) };
}

export interface MassRow { key: string; label: string; value: string }
export interface UsedEvidence {
  code: string; name: string; outcomeCode: string; outcomeLabel: string; focalSet: string[]; focalLabel: string;
  reliability: number; weight: number; focalMass: number; thetaMass: number; calibration: string; referenceKeys: string[];
  method: string; sensitivity: number | null; specificity: number | null; accuracy: number | null; mass: MassRow[];
}
export interface PairRowOut { a: string; b: string; ma: string; mb: string; product: string; intersection: string }
export interface StepOut {
  index: number; label: string; left: MassRow[]; right: MassRow[]; rows: PairRowOut[];
  K: number; KExact: string; normalizer: number; unnormalized: MassRow[]; result: MassRow[]; resultExact: MassRow[]; maxAbsDiff: number;
}
export interface Decision { code: string; text: string; strength: "KUAT" | "SEDANG" | "TIDAK_ADA"; topCode: string | null; topBelief: number; rule: string }
export interface InferenceResult {
  engineVersion: string; valid: boolean; invalidReason?: string; frame: string[];
  evaluations: EvidenceEval[]; used: UsedEvidence[]; steps: StepOut[];
  final: MassRow[]; finalExact: MassRow[]; table: HypothesisRow[]; tableExact?: HypothesisRowExact[]; tableMaxDiff?: number;
  totalMass?: number; totalMassExact?: string; controlStatus?: "PASS" | "FAIL" | "PENDING"; warnings?: string[];
  decision: Decision; settings: KnowledgeBase["settings"];
  incomplete?: boolean; hasUncalibrated: boolean;
}

const EPS = 1e-9;
const fmt = (n: number) => String(Math.round(n * 1e6) / 1e6);

const dec = (x: number) => x.toFixed(12); // representasi desimal tetap (tanpa notasi eksponen) agar dapat diparse sebagai pecahan eksak

/** BPA: m(A) = r×w, m(Θ) = 1 − r×w. Dihitung eksak (pecahan) lalu diubah ke float satu kali; tidak ada pembulatan antara. */
function buildBpa(ev: KbEvidence, o: KbOutcome) {
  const isTheta = o.focalSet.includes(THETA) || o.focalSet.length === 0;
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  const focal = isTheta ? new Frac(0n) : Frac.parse(dec(clamp01(ev.reliability))).mul(Frac.parse(dec(clamp01(o.weight))));
  const theta = new Frac(1n).sub(focal);
  const set = isTheta ? [THETA] : o.focalSet;
  const itemsFloat = isTheta ? [{ set: [THETA], mass: 1 }] : [{ set, mass: focal.toNumber() }, { set: [THETA], mass: theta.toNumber() }];
  const itemsExact = isTheta ? [{ set: [THETA], mass: "1" }] : [{ set, mass: focal.toString() }, { set: [THETA], mass: theta.toString() }];
  return { itemsFloat, itemsExact, focalMass: focal.toNumber(), thetaMass: theta.toNumber() };
}

export function runInference(kb: KnowledgeBase, answers: AnswerIn[]): InferenceResult {
  const frame = kb.frame;
  const evaluations = evaluateAll(kb, answers);
  const base: Pick<InferenceResult, "engineVersion" | "frame" | "evaluations" | "used" | "steps" | "final" | "finalExact" | "table" | "settings" | "hasUncalibrated" | "controlStatus" | "warnings"> = { engineVersion: ENGINE_VERSION, frame, evaluations, used: [], steps: [], final: [], finalExact: [], table: [], settings: kb.settings, hasUncalibrated: false };
  const ctl = controlStatus(kb, answers);
  const warnings: string[] = [];
  if (ctl === "FAIL") warnings.push("Pelat kontrol (K-01) dijawab salah. Pelat ini seharusnya terbaca oleh semua orang, sehingga kualitas pemeriksaan (layar, pencahayaan, atau atensi) diragukan. Pemeriksaan tetap dilanjutkan dan dihitung sampai selesai, tetapi hasil perlu ditafsirkan dengan hati-hati dan sebaiknya pemeriksaan diulang.");
  base.controlStatus = ctl;
  base.warnings = warnings;
  const usable = evaluations.filter((e) => e.applicable && e.complete && e.outcomeCode);
  if (usable.length === 0) {
    return { ...base, valid: true, incomplete: true, decision: { code: "INCONCLUSIVE", text: "Belum ada evidence lengkap", strength: "TIDAK_ADA", topCode: null, topBelief: 0, rule: "Belum cukup data" } };
  }
  const used: UsedEvidence[] = [];
  const floatMasses: { label: string; mass: Mass<number> }[] = [];
  const fracMasses: { label: string; mass: Mass<Frac> }[] = [];
  for (const e of usable) {
    const ev = kb.evidences.find((x) => x.code === e.code)!;
    const o = ev.outcomes.find((x) => x.code === e.outcomeCode)!;
    const bpa = buildBpa(ev, o);
    const mf = makeMass(FloatField, frame, bpa.itemsFloat);
    const mx = makeMass(FracField, frame, bpa.itemsExact);
    floatMasses.push({ label: `m${used.length + 1}`, mass: mf });
    fracMasses.push({ label: `m${used.length + 1}`, mass: mx });
    used.push({
      code: ev.code, name: ev.name, outcomeCode: o.code, outcomeLabel: o.label, focalSet: o.focalSet, focalLabel: o.focalSet.includes(THETA) || o.focalSet.length === 0 ? "Θ" : prettySet(setKey(frame, o.focalSet), frame),
      reliability: ev.reliability, weight: o.weight, focalMass: bpa.focalMass, thetaMass: bpa.thetaMass, calibration: ev.calibration, referenceKeys: ev.referenceKeys,
      method: ev.reliabilityMethod, sensitivity: ev.sensitivity, specificity: ev.specificity, accuracy: ev.accuracy, mass: massToRecord(FloatField, mf, frame, fmt),
    });
  }
  let steps: StepOut[] = [];
  let final: Mass<number> = floatMasses[0].mass;
  let finalExact: Mass<Frac> = fracMasses[0].mass;
  try {
    if (floatMasses.length > 1) {
      const f = combineAll(FloatField, frame, floatMasses);
      const x = combineAll(FracField, frame, fracMasses);
      final = f.final;
      finalExact = x.final;
      steps = f.steps.map((s, i) => {
        const ex = x.steps[i];
        const diffs = [...s.combined.result.entries()].map(([k, v]) => Math.abs(v - (ex.combined.result.get(k)?.toNumber() ?? 0)));
        return {
          index: s.index, label: s.label,
          left: massToRecord(FloatField, s.left, frame, fmt), right: massToRecord(FloatField, s.right, frame, fmt),
          rows: s.combined.rows.map((r, j) => ({ a: prettySet(r.a, frame), b: prettySet(r.b, frame), ma: fmt(r.ma), mb: fmt(r.mb), product: fmt(r.product), intersection: r.intersection ? prettySet(r.intersection, frame) : "∅", exact: ex.combined.rows[j].product.toString() })) as PairRowOut[],
          K: s.combined.K, KExact: ex.combined.K.toString(), normalizer: s.combined.normalizer,
          unnormalized: massToRecord(FloatField, s.combined.unnormalized, frame, fmt),
          result: massToRecord(FloatField, s.combined.result, frame, fmt),
          resultExact: massToRecord(FracField, ex.combined.result, frame, (v) => v.toString()),
          maxAbsDiff: Math.max(0, ...diffs),
        };
      });
    }
  } catch (err) {
    return { ...base, used, valid: true, decision: { code: "INCONCLUSIVE", text: `Kombinasi gagal: ${(err as Error).message}`, strength: "TIDAK_ADA", topCode: null, topBelief: 0, rule: "Konflik total" }, hasUncalibrated: true };
  }
  const groups = frame.includes("P") && frame.includes("D") ? [{ label: "Merah-hijau {P, D}", set: ["P", "D"] }] : [];
  const table = hypothesisTable(frame, final, groups);
  const tableExact = hypothesisTableExact(frame, finalExact, groups);
  const tableMaxDiff = Math.max(0, ...table.map((t, i) => Math.max(Math.abs(t.bel - Number(tableExact[i].belNum)), Math.abs(t.pl - Number(tableExact[i].plNum)))));
  const sum = (m: Mass<number>) => [...m.values()].reduce((a, b) => a + b, 0);
  const sumExact = [...finalExact.values()].reduce((a, b) => a.add(b), new Frac(0n));
  const singles = table.filter((r) => r.set.length === 1 && groups.every((g) => g.label !== r.label));
  const top = [...singles].sort((a, b) => b.bel - a.bel)[0];
  const tie = singles.filter((r) => Math.abs(r.bel - top.bel) < EPS).length > 1;
  const rgBel = table.find((r) => r.label.startsWith("Merah-hijau"))?.bel ?? 0;
  const name = (c: string) => kb.categories.find((x) => x.code === c)?.name ?? c;
  const { belStrong, belModerate } = kb.settings;
  let decision: Decision;
  if (!tie && top.bel + EPS >= belStrong) decision = { code: top.label, text: `${name(top.label)} — terindikasi kuat`, strength: "KUAT", topCode: top.label, topBelief: top.bel, rule: `R1: Bel(${top.label}) ≥ ${belStrong}` };
  else if (!tie && top.bel + EPS >= belModerate) decision = { code: top.label, text: `${name(top.label)} — terindikasi sedang`, strength: "SEDANG", topCode: top.label, topBelief: top.bel, rule: `R2: ${belModerate} ≤ Bel(${top.label}) < ${belStrong}` };
  else if (rgBel + EPS >= belModerate) decision = { code: "RG", text: "Terindikasi gangguan penglihatan warna merah-hijau; tipe (protan/deutan) belum dapat dipastikan", strength: "SEDANG", topCode: null, topBelief: rgBel, rule: `R3: Bel({P,D}) ≥ ${belModerate} tetapi tidak ada kategori tunggal yang memenuhi R1/R2` };
  else decision = { code: "INCONCLUSIVE", text: "Hasil tidak konklusif — disarankan pemeriksaan ulang atau pemeriksaan oleh tenaga kesehatan mata", strength: "TIDAK_ADA", topCode: top?.label ?? null, topBelief: top?.bel ?? 0, rule: "R4: tidak ada aturan R1–R3 yang terpenuhi" };
  return {
    ...base, used, steps, valid: true,
    final: massToRecord(FloatField, final, frame, fmt), finalExact: massToRecord(FracField, finalExact, frame, (v) => v.toString()),
    table, tableExact, tableMaxDiff, totalMass: sum(final), totalMassExact: sumExact.toString(), decision, hasUncalibrated: used.some((u) => u.calibration !== "LITERATURE"),
  };
}
