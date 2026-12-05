import { generateDots, type PlateDesign, type Region, type Win } from "./generator";
import { oklabToHex, perceivedLab, type Observer, type Vec3 } from "./color";
import { mulberry32 } from "./prng";

/** Lantai derau persepsi (σ² = 1e-4 ≈ (0,01 OKLab)²): mencegah d' meledak pada warna yang runtuh ke bidang 2D akibat dikromasi. */
const NOISE_FLOOR = 1e-4;
const mean = (xs: Vec3[]): Vec3 => [0, 1, 2].map((i) => xs.reduce((s, v) => s + v[i], 0) / xs.length) as Vec3;
function cov(xs: Vec3[], mu: Vec3): number[][] {
  const c = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of xs) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i][j] += (v[i] - mu[i]) * (v[j] - mu[j]);
  return c.map((r) => r.map((x) => x / Math.max(1, xs.length - 1)));
}
function solve3(A: number[][], b: number[]): number[] {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < 3; i++) {
    let p = i;
    for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = i + 1; r < 3; r++) {
      const f = M[r][i] / M[i][i];
      for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c];
    }
  }
  const x = [0, 0, 0];
  for (let i = 2; i >= 0; i--) x[i] = (M[i][3] - M.slice(i + 1).reduce((s, r, k) => s + r[i + 1 + k] * x[i + 1 + k], 0)) / M[i][i];
  return x;
}
/** d' multivariat (jarak Mahalanobis antar dua kelas dengan kovarians gabungan) pada warna yang dipersepsikan. */
export function dPrime(a: Vec3[], b: Vec3[]): number {
  if (a.length < 4 || b.length < 4) return 0;
  const ma = mean(a), mb = mean(b);
  const ca = cov(a, ma), cb = cov(b, mb);
  const S = ca.map((r, i) => r.map((v, j) => (v + cb[i][j]) / 2 + (i === j ? NOISE_FLOOR : 0)));
  const d = [0, 1, 2].map((i) => ma[i] - mb[i]);
  const x = solve3(S, d);
  const q = d.reduce((s, v, i) => s + v * x[i], 0);
  return Number.isFinite(q) ? Math.sqrt(Math.max(0, q)) : 0;
}
/** d' hanya pada sumbu luminans (untuk memeriksa bahwa kecerahan tidak membocorkan angka). */
export function dPrimeL(a: Vec3[], b: Vec3[]): number {
  const ma = a.reduce((s, v) => s + v[0], 0) / a.length, mb = b.reduce((s, v) => s + v[0], 0) / b.length;
  const va = a.reduce((s, v) => s + (v[0] - ma) ** 2, 0) / (a.length - 1), vb = b.reduce((s, v) => s + (v[0] - mb) ** 2, 0) / (b.length - 1);
  return Math.abs(ma - mb) / Math.sqrt((va + vb) / 2 + NOISE_FLOOR);
}

export type Separation = Record<Observer, number>;
export function separationFromDots(dots: { region: Region; hex: string }[], target: Region): Separation {
  const out = {} as Separation;
  for (const who of ["normal", "protan", "deutan"] as Observer[]) {
    const fig = dots.filter((d) => d.region === target).map((d) => perceivedLab(d.hex, who));
    const bg = dots.filter((d) => d.region === "bg").map((d) => perceivedLab(d.hex, who));
    out[who] = dPrime(fig, bg);
  }
  return out;
}
export function luminanceCue(dots: { region: Region; hex: string }[], target: Region): number {
  return dPrimeL(
    dots.filter((d) => d.region === target).map((d) => perceivedLab(d.hex, "normal")),
    dots.filter((d) => d.region === "bg").map((d) => perceivedLab(d.hex, "normal")),
  );
}
export function plateSeparations(seed: number, text: string, design: PlateDesign) {
  const dots = generateDots(seed, text, design);
  if (design.kind === "single") return { fig: separationFromDots(dots, "fig"), lum: luminanceCue(dots, "fig") };
  return { figA: separationFromDots(dots, "figA"), figB: separationFromDots(dots, "figB"), lumA: luminanceCue(dots, "figA"), lumB: luminanceCue(dots, "figB") };
}

/** Pencarian acak ringan untuk menyetel jendela warna (dipakai skrip tune). */
export function sampleSep(figW: Win, bgW: Win, n = 300, seed = 7): Separation {
  const rnd = mulberry32(seed);
  const s = (w: Win): { hex: string }[] =>
    Array.from({ length: n }, () => ({ hex: oklabToHex([w.L[0] + (w.L[1] - w.L[0]) * rnd(), w.a[0] + (w.a[1] - w.a[0]) * rnd(), w.b[0] + (w.b[1] - w.b[0]) * rnd()]) }));
  const f = s(figW), b = s(bgW);
  const out = {} as Separation;
  for (const who of ["normal", "protan", "deutan"] as Observer[])
    out[who] = dPrime(f.map((d) => perceivedLab(d.hex, who)), b.map((d) => perceivedLab(d.hex, who)));
  return out;
}
