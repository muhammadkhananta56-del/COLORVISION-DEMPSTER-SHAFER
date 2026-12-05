/**
 * Uji tambahan (DEMONSTRASI, terpisah dari inferensi Dempster-Shafer): penyusunan gradasi warna (skema skor Farnsworth-Munsell)
 * dan identifikasi lampu sinyal. Stateless: tantangan ditandatangani (JWT) dan dinilai ulang di server dari seed.
 *
 * BATAS ILMIAH: warna di sini dibangkitkan pada ruang OKLCH (L, C tetap, hue disapu), BUKAN cap Munsell terkalibrasi seperti
 * FM-100 asli; lampu sinyal adalah warna layar, bukan lentera klinis berfilter. Tidak ada ambang diagnosis; hanya skor deskriptif.
 */
import { SignJWT, jwtVerify } from "jose";
import { secretKey } from "./auth";
import { mulberry32, shuffle } from "./plates/prng";
import { oklabToHex } from "./plates/color";

export const FM_CAPS = 16; // 2 jangkar tetap + 14 dapat dipindah
export const FM_H0 = 25, FM_H1 = 330; // derajat hue OKLCH: merah → kuning → hijau → biru → ungu
export type Light = "R" | "G" | "W";
export const LANTERN_N = 9;
export const LIGHT_HEX: Record<Light, string> = { R: "#ff2d2d", G: "#22e06b", W: "#ffffff" };

export async function signChallenge(kind: "fm" | "ln", seed: number) {
  return new SignJWT({ k: kind, seed }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("2h").sign(secretKey());
}
export async function readChallenge(token: unknown, kind: "fm" | "ln"): Promise<number> {
  if (typeof token !== "string") throw new Error("Tantangan tidak valid");
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (payload.k !== kind || !Number.isInteger(payload.seed)) throw new Error("x");
    return payload.seed as number;
  } catch { throw new Error("Tantangan tidak valid atau kedaluwarsa. Muat ulang halaman."); }
}
export const newSeed = () => 1 + Math.floor(Math.random() * 2 ** 30);

/* ---------- Penyusunan warna ---------- */
export const capHex = (i: number) => {
  const h = ((FM_H0 + (i * (FM_H1 - FM_H0)) / (FM_CAPS - 1)) * Math.PI) / 180;
  return oklabToHex([0.72, 0.11 * Math.cos(h), 0.11 * Math.sin(h)]);
};
const capIds = (seed: number) => shuffle(Array.from({ length: FM_CAPS }, (_, i) => i), mulberry32(seed + 11)).map((p) => `c${p.toString(36)}`); // id buram per indeks sebenarnya

export function fmChallenge(seed: number) {
  const ids = capIds(seed);
  const cap = (i: number) => ({ id: ids[i], hex: capHex(i) });
  const movable = Array.from({ length: FM_CAPS - 2 }, (_, i) => i + 1);
  let order = shuffle(movable, mulberry32(seed));
  if (order.every((v, i) => v === movable[i])) order = [...order.slice(1), order[0]];
  return { start: cap(0), end: cap(FM_CAPS - 1), caps: order.map(cap) };
}

/** Skor error ala Farnsworth-Munsell: per cap = |Δ ke tetangga kiri| + |Δ ke tetangga kanan| − 2; total (TES) = jumlah. 0 = urutan sempurna. */
export function fmScore(seed: number, submitted: unknown) {
  const ids = capIds(seed);
  if (!Array.isArray(submitted) || submitted.length !== FM_CAPS - 2) throw new Error("Susunan tidak lengkap");
  const idx = submitted.map((s) => ids.indexOf(String(s)));
  if (idx.some((i) => i < 1 || i > FM_CAPS - 2) || new Set(idx).size !== idx.length) throw new Error("Susunan tidak valid");
  const full = [0, ...idx, FM_CAPS - 1];
  const perCap = idx.map((v, p) => Math.abs(v - full[p]) + Math.abs(v - full[p + 2]) - 2);
  const tes = perCap.reduce((a, b) => a + b, 0);
  return { tes, perCap, perfect: tes === 0, caps: idx.map((i) => capHex(i)), correct: Array.from({ length: FM_CAPS - 2 }, (_, i) => capHex(i + 1)) };
}

/* ---------- Lentera warna ---------- */
export function lanternChallenge(seed: number): Light[] {
  return shuffle<Light>(["R", "R", "R", "G", "G", "G", "W", "W", "W"], mulberry32(seed));
}
export function lanternScore(seed: number, answers: unknown) {
  const seq = lanternChallenge(seed);
  if (!Array.isArray(answers) || answers.length !== LANTERN_N || answers.some((a) => a !== "R" && a !== "G" && a !== "W")) throw new Error("Jawaban tidak valid");
  const a = answers as Light[];
  const correct = a.filter((x, i) => x === seq[i]).length;
  const redGreenSwaps = a.filter((x, i) => (x === "R" && seq[i] === "G") || (x === "G" && seq[i] === "R")).length;
  const whiteErrors = a.filter((x, i) => x !== seq[i] && (x === "W" || seq[i] === "W")).length;
  return { correct, total: LANTERN_N, wrong: LANTERN_N - correct, redGreenSwaps, whiteErrors, shown: seq };
}
