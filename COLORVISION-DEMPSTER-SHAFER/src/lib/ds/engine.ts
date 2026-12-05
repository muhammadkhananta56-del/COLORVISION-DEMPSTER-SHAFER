/**
 * Mesin Dempster-Shafer (teori asli: Dempster 1967, Shafer 1976).
 *
 *  Frame of discernment Θ, himpunan kuasa 2^Θ.
 *  Mass function m: 2^Θ -> [0,1], m(∅)=0, Σ m(A)=1.
 *  Aturan kombinasi Dempster:
 *     K = Σ_{A∩B=∅} m1(A)·m2(B)
 *     m12(C) = Σ_{A∩B=C} m1(A)·m2(B) / (1−K),  C ≠ ∅
 *  Bel(A) = Σ_{B⊆A} m(B)           Pl(A) = Σ_{B∩A≠∅} m(B)
 *
 * Mesin generik terhadap "Field" sehingga sama persis dapat dijalankan dengan
 * float (program) dan rasional eksak (perhitungan manual).
 */
import { Frac } from "./fraction";

export interface Field<T> {
  zero: T;
  one: T;
  add(a: T, b: T): T;
  sub(a: T, b: T): T;
  mul(a: T, b: T): T;
  div(a: T, b: T): T;
  isZero(a: T): boolean;
  isNegative(a: T): boolean;
  from(v: number | string): T;
  toNumber(a: T): number;
}

export const FloatField: Field<number> = {
  zero: 0,
  one: 1,
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  div: (a, b) => a / b,
  isZero: (a) => Math.abs(a) < 1e-12,
  isNegative: (a) => a < -1e-12,
  from: (v) => Number(v),
  toNumber: (a) => a,
};

export const FracField: Field<Frac> = {
  zero: new Frac(0n),
  one: new Frac(1n),
  add: (a, b) => a.add(b),
  sub: (a, b) => a.sub(b),
  mul: (a, b) => a.mul(b),
  div: (a, b) => a.div(b),
  isZero: (a) => a.isZero(),
  isNegative: (a) => a.n < 0n,
  from: (v) => Frac.parse(v),
  toNumber: (a) => a.toNumber(),
};

export const THETA = "*";
export const SEP = "|";

export class DempsterShaferError extends Error {}
export class TotalConflictError extends DempsterShaferError {
  constructor() {
    super("Konflik total (K = 1): kedua evidence tidak punya irisan sama sekali, kombinasi Dempster tidak terdefinisi.");
  }
}

/** Kunci himpunan: kode kategori terurut sesuai frame, digabung dengan "|". Θ ditulis sebagai himpunan penuh. */
export function setKey(frame: string[], codes: string[]): string {
  const expanded = codes.includes(THETA) ? frame : codes;
  for (const c of expanded) if (!frame.includes(c)) throw new DempsterShaferError(`Kategori "${c}" tidak ada di frame [${frame.join(", ")}]`);
  const uniq = frame.filter((c) => expanded.includes(c));
  if (uniq.length === 0) throw new DempsterShaferError("Himpunan fokal kosong tidak diperbolehkan (m(∅)=0).");
  return uniq.join(SEP);
}
export const keyToSet = (k: string): string[] => k.split(SEP);
export const intersect = (a: string, b: string, frame: string[]): string => {
  const sb = new Set(keyToSet(b));
  return keyToSet(a).filter((c) => sb.has(c) && frame.includes(c)).join(SEP);
};
export const isSubset = (a: string, b: string): boolean => {
  const sb = new Set(keyToSet(b));
  return keyToSet(a).every((c) => sb.has(c));
};
export const prettySet = (k: string, frame: string[]): string =>
  k === frame.join(SEP) ? "Θ" : `{${keyToSet(k).join(", ")}}`;

export type Mass<T> = Map<string, T>;

/** Membangun mass function dari daftar (himpunan, nilai). Mengakumulasi himpunan yang sama dan memvalidasi. */
export function makeMass<T>(F: Field<T>, frame: string[], items: { set: string[]; mass: number | string }[]): Mass<T> {
  const m: Mass<T> = new Map();
  for (const it of items) {
    const k = setKey(frame, it.set);
    const v = F.from(it.mass);
    if (F.isNegative(v)) throw new DempsterShaferError(`Massa negatif untuk ${prettySet(k, frame)}.`);
    m.set(k, F.add(m.get(k) ?? F.zero, v));
  }
  for (const [k, v] of m) if (F.isZero(v)) m.delete(k);
  validateMass(F, m);
  return m;
}

export function validateMass<T>(F: Field<T>, m: Mass<T>): void {
  let sum = F.zero;
  for (const v of m.values()) sum = F.add(sum, v);
  if (!F.isZero(F.sub(sum, F.one))) throw new DempsterShaferError(`Total massa harus 1, ditemukan ${F.toNumber(sum)}.`);
}

export interface PairRow<T> {
  a: string;
  b: string;
  ma: T;
  mb: T;
  product: T;
  intersection: string; // "" bila kosong
}
export interface CombineResult<T> {
  rows: PairRow<T>[];
  K: T;
  normalizer: T; // 1 − K
  unnormalized: Mass<T>;
  result: Mass<T>;
}

export function combine<T>(F: Field<T>, frame: string[], m1: Mass<T>, m2: Mass<T>): CombineResult<T> {
  const rows: PairRow<T>[] = [];
  const raw: Mass<T> = new Map();
  let K = F.zero;
  for (const [a, ma] of m1) {
    for (const [b, mb] of m2) {
      const product = F.mul(ma, mb);
      const inter = intersect(a, b, frame);
      rows.push({ a, b, ma, mb, product, intersection: inter });
      if (inter === "") K = F.add(K, product);
      else raw.set(inter, F.add(raw.get(inter) ?? F.zero, product));
    }
  }
  const normalizer = F.sub(F.one, K);
  if (F.isZero(normalizer)) throw new TotalConflictError();
  const result: Mass<T> = new Map();
  for (const [k, v] of raw) result.set(k, F.div(v, normalizer));
  return { rows, K, normalizer, unnormalized: raw, result };
}

export function belief<T>(F: Field<T>, m: Mass<T>, setCodes: string[], frame: string[]): T {
  const target = setKey(frame, setCodes);
  let s = F.zero;
  for (const [k, v] of m) if (isSubset(k, target)) s = F.add(s, v);
  return s;
}
export function plausibility<T>(F: Field<T>, m: Mass<T>, setCodes: string[], frame: string[]): T {
  const target = setKey(frame, setCodes);
  let s = F.zero;
  for (const [k, v] of m) if (intersect(k, target, frame) !== "") s = F.add(s, v);
  return s;
}

export interface StepTrace<T> {
  index: number;
  label: string;
  left: Mass<T>;
  right: Mass<T>;
  combined: CombineResult<T>;
}
/** Kombinasi bertahap kiri-ke-kanan: ((m1⊕m2)⊕m3)… (operator Dempster bersifat komutatif & asosiatif). */
export function combineAll<T>(F: Field<T>, frame: string[], masses: { label: string; mass: Mass<T> }[]) {
  if (masses.length === 0) throw new DempsterShaferError("Tidak ada evidence untuk dikombinasikan.");
  let acc = masses[0].mass;
  const steps: StepTrace<T>[] = [];
  for (let i = 1; i < masses.length; i++) {
    const combined = combine(F, frame, acc, masses[i].mass);
    steps.push({ index: i, label: `${masses.slice(0, i).map((x) => x.label).join(" ⊕ ")} ⊕ ${masses[i].label}`, left: acc, right: masses[i].mass, combined });
    acc = combined.result;
  }
  return { final: acc, steps };
}

export interface HypothesisRow {
  set: string[];
  label: string;
  bel: number;
  pl: number;
  doubt: number; // 1 − Pl
  width: number; // Pl − Bel (ketidakpastian)
}
export function hypothesisTable(frame: string[], m: Mass<number>, groups: { label: string; set: string[] }[] = []): HypothesisRow[] {
  const sets = [...frame.map((c) => ({ label: c, set: [c] })), ...groups];
  return sets.map((s) => {
    const bel = belief(FloatField, m, s.set, frame);
    const pl = plausibility(FloatField, m, s.set, frame);
    return { set: s.set, label: s.label, bel, pl, doubt: 1 - pl, width: pl - bel };
  });
}

export const massToRecord = <T>(F: Field<T>, m: Mass<T>, frame: string[], fmt: (v: T) => string = (v) => String(F.toNumber(v))) =>
  [...m.entries()]
    .sort((a, b) => keyToSet(a[0]).length - keyToSet(b[0]).length || a[0].localeCompare(b[0]))
    .map(([k, v]) => ({ key: k, label: prettySet(k, frame), value: fmt(v) }));

export interface HypothesisRowExact { set: string[]; label: string; bel: string; pl: string; belNum: number; plNum: number }
/** Bel/Pl dengan pecahan eksak (rumus sama dengan hypothesisTable; dipakai untuk verifikasi silang). */
export function hypothesisTableExact(frame: string[], m: Mass<Frac>, groups: { label: string; set: string[] }[] = []): HypothesisRowExact[] {
  const sets = [...frame.map((c) => ({ label: c, set: [c] })), ...groups];
  return sets.map((s) => {
    const bel = belief(FracField, m, s.set, frame);
    const pl = plausibility(FracField, m, s.set, frame);
    return { set: s.set, label: s.label, bel: bel.toString(), pl: pl.toString(), belNum: bel.toNumber(), plNum: pl.toNumber() };
  });
}
