/** Validasi akademik: bandingkan hitungan tangan (nilai harapan), rasional eksak, dan program (float). */
import {
  DempsterShaferError, FloatField, FracField, belief, combineAll, makeMass, massToRecord, plausibility, prettySet, setKey,
  type Mass,
} from "./ds/engine";
import { Frac } from "./ds/fraction";

export interface CaseDef {
  code: string; title: string; description: string; frame: string[];
  evidences: { label: string; masses: { set: string[]; mass: string }[] }[];
  expected: { error?: boolean; K?: string[]; final?: Record<string, string>; bel?: Record<string, string>; pl?: Record<string, string> };
}
export interface Cmp { name: string; expected: string; exact: string; program: number; diff: number; pass: boolean }
export interface CaseRun {
  code: string; title: string; description: string; frame: string[];
  inputs: { label: string; rows: { label: string; value: string }[] }[];
  steps: { label: string; K: number; KExact: string; normalizer: string; pairs: { a: string; b: string; ma: string; mb: string; product: string; inter: string; exact: string }[]; result: { label: string; value: string; exact: string }[] }[];
  final: { label: string; program: number; exact: string }[];
  comparisons: Cmp[]; errorRaised: string | null; pass: boolean;
}
const TOL = 1e-12;
const keyFromExpected = (frame: string[], k: string) => setKey(frame, k === "N|P|D" ? ["*"] : k.split("|"));

export function runCase(c: CaseDef): CaseRun {
  const { frame } = c;
  const base = { code: c.code, title: c.title, description: c.description, frame, inputs: c.evidences.map((e) => ({ label: e.label, rows: e.masses.map((m) => ({ label: prettySet(setKey(frame, m.set), frame), value: m.mass })) })) };
  const fl: { label: string; mass: Mass<number> }[] = [];
  const fx: { label: string; mass: Mass<Frac> }[] = [];
  for (const e of c.evidences) {
    fl.push({ label: e.label, mass: makeMass(FloatField, frame, e.masses) });
    fx.push({ label: e.label, mass: makeMass(FracField, frame, e.masses) });
  }
  let errorRaised: string | null = null;
  let f: ReturnType<typeof combineAll<number>> | null = null;
  let x: ReturnType<typeof combineAll<Frac>> | null = null;
  try {
    f = combineAll(FloatField, frame, fl);
    x = combineAll(FracField, frame, fx);
  } catch (e) {
    if (!(e instanceof DempsterShaferError)) throw e;
    errorRaised = e.message;
  }
  if (!f || !x) return { ...base, steps: [], final: [], comparisons: [{ name: "Kombinasi ditolak (K = 1)", expected: "galat", exact: "galat", program: 0, diff: 0, pass: !!c.expected.error }], errorRaised, pass: !!c.expected.error };
  const comparisons: Cmp[] = [];
  const add = (name: string, expected: string, exact: Frac, program: number) => {
    const diff = Math.abs(program - Frac.parse(expected).toNumber());
    comparisons.push({ name, expected, exact: exact.toString(), program, diff, pass: exact.cmp(Frac.parse(expected)) === 0 && diff < TOL });
  };
  (c.expected.K ?? []).forEach((k, i) => add(`K langkah ${i + 1}`, k, x!.steps[i].combined.K, f!.steps[i].combined.K));
  for (const [k, v] of Object.entries(c.expected.final ?? {})) {
    const key = keyFromExpected(frame, k);
    add(`m(${prettySet(key, frame)})`, v, x.final.get(key) ?? FracField.zero, f.final.get(key) ?? 0);
  }
  for (const [k, v] of Object.entries(c.expected.bel ?? {})) add(`Bel(${prettySet(keyFromExpected(frame, k), frame)})`, v, belief(FracField, x.final, k.split("|"), frame), belief(FloatField, f.final, k.split("|"), frame));
  for (const [k, v] of Object.entries(c.expected.pl ?? {})) add(`Pl(${prettySet(keyFromExpected(frame, k), frame)})`, v, plausibility(FracField, x.final, k.split("|"), frame), plausibility(FloatField, f.final, k.split("|"), frame));
  const fmt = (v: number) => String(Math.round(v * 1e6) / 1e6);
  const steps = f.steps.map((s, i) => ({
    label: s.label, K: s.combined.K, KExact: x!.steps[i].combined.K.toString(), normalizer: x!.steps[i].combined.normalizer.toString(),
    pairs: s.combined.rows.map((r, j) => ({ a: prettySet(r.a, frame), b: prettySet(r.b, frame), ma: fmt(r.ma), mb: fmt(r.mb), product: fmt(r.product), inter: r.intersection ? prettySet(r.intersection, frame) : "∅", exact: x!.steps[i].combined.rows[j].product.toString() })),
    result: massToRecord(FloatField, s.combined.result, frame, fmt).map((r) => ({ label: r.label, value: r.value, exact: x!.steps[i].combined.result.get(r.key)?.toString() ?? "0" })),
  }));
  const final = massToRecord(FloatField, f.final, frame).map((r) => ({ label: r.label, program: Number(r.value), exact: x!.final.get(r.key)?.toString() ?? "0" }));
  return { ...base, steps, final, comparisons, errorRaised, pass: comparisons.every((c2) => c2.pass) };
}
