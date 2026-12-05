/** Konversi warna OKLab <-> sRGB (Björn Ottosson, 2020) serta simulasi defisiensi warna (Machado et al., 2009). */
export type Vec3 = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export function linearToOklab([r, g, b]: Vec3): Vec3 {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function oklabToLinear([L, a, b]: Vec3): Vec3 {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (v: Vec3) => v.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** Pemetaan gamut: kurangi chroma (bukan luminans) sampai masuk sRGB. */
export function oklabToLinearInGamut(lab: Vec3): Vec3 {
  let lin = oklabToLinear(lab);
  if (inGamut(lin)) return lin;
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklabToLinear([lab[0], lab[1] * mid, lab[2] * mid]))) lo = mid;
    else hi = mid;
  }
  lin = oklabToLinear([lab[0], lab[1] * lo, lab[2] * lo]);
  return lin.map((c) => Math.min(1, Math.max(0, c))) as Vec3;
}
export function oklabToHex(lab: Vec3): string {
  const lin = oklabToLinearInGamut(lab);
  return "#" + lin.map((c) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255).toString(16).padStart(2, "0")).join("");
}
export function hexToLinear(hex: string): Vec3 {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255)) as Vec3;
}

export type Observer = "normal" | "protan" | "deutan";
/** Matriks simulasi dikromasi penuh (severity 1.0) pada ruang RGB linear — Machado, Oliveira & Fernandes (2009). */
export const CVD_MATRIX: Record<Exclude<Observer, "normal">, number[][]> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};
export function simulate(lin: Vec3, who: Observer): Vec3 {
  if (who === "normal") return lin;
  const M = CVD_MATRIX[who];
  return M.map((row) => Math.min(1, Math.max(0, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]))) as Vec3;
}
export const perceivedLab = (hex: string, who: Observer): Vec3 => linearToOklab(simulate(hexToLinear(hex), who));
