/** Alat bantu: mencari jendela warna pelat dengan pencarian acak, dievaluasi lewat simulasi dikromasi. */
import { sampleSep } from "../src/lib/plates/metrics";
import { mulberry32 } from "../src/lib/plates/prng";
import type { Win } from "../src/lib/plates/generator";

const rnd = mulberry32(2026);
const u = (lo: number, hi: number) => lo + (hi - lo) * rnd();
const win = (L: [number, number], a: number, b: number, wa = 0.02, wb = 0.02): Win => ({ L, a: [a - wa, a + wa], b: [b - wb, b + wb] });

// --- Skrining: merah vs hijau, luminans diacak lebar
const best: { score: number; af: number; ab: number; bc: number; s: ReturnType<typeof sampleSep> }[] = [];
for (let i = 0; i < 1500; i++) {
  const af = u(0.03, 0.15), ab = u(-0.15, -0.03), bc = u(-0.02, 0.13);
  const L: [number, number] = [0.5, 0.88];
  const s = sampleSep(win(L, af, bc), win(L, ab, bc), 200, 11);
  const score = s.normal - 2.5 * Math.max(s.protan, s.deutan);
  best.push({ score, af, ab, bc, s });
}
best.sort((x, y) => y.score - x.score);
console.log("SKRINING top:");
for (const b of best.slice(0, 6)) console.log(JSON.stringify({ af: +b.af.toFixed(3), ab: +b.ab.toFixed(3), bc: +b.bc.toFixed(3), ...Object.fromEntries(Object.entries(b.s).map(([k, v]) => [k, +v.toFixed(2)])) }));

// --- Klasifikasi: figA & figB vs latar netral (abu)
type R = { score: number; hA: number; cA: number; hB: number; cB: number; LA: [number, number]; LB: [number, number]; sA: ReturnType<typeof sampleSep>; sB: ReturnType<typeof sampleSep> };
const res: R[] = [];
const bg = win([0.55, 0.85], 0, 0, 0.012, 0.012);
for (let i = 0; i < 4000; i++) {
  const hA = u(0, 360), hB = u(0, 360), cA = u(0.05, 0.15), cB = u(0.05, 0.15);
  const LA: [number, number] = [u(0.45, 0.6), u(0.62, 0.8)];
  const LB: [number, number] = [u(0.5, 0.65), u(0.66, 0.85)];
  const mk = (h: number, c: number, L: [number, number]): Win => {
    const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
    return win(L, a, b, 0.01, 0.01);
  };
  const sA = sampleSep(mk(hA, cA, LA), bg, 160, 5), sB = sampleSep(mk(hB, cB, LB), bg, 160, 6);
  // normal melihat keduanya; protan melihat B bukan A; deutan melihat A bukan B
  const score = Math.min(sA.normal, sB.normal, sB.protan - sA.protan, sA.deutan - sB.deutan);
  res.push({ score, hA, cA, hB, cB, LA, LB, sA, sB });
}
res.sort((x, y) => y.score - x.score);
console.log("KLASIFIKASI top:");
for (const r of res.slice(0, 5)) console.log(JSON.stringify({ score: +r.score.toFixed(2), hA: +r.hA.toFixed(0), cA: +r.cA.toFixed(3), LA: r.LA.map((v) => +v.toFixed(2)), hB: +r.hB.toFixed(0), cB: +r.cB.toFixed(3), LB: r.LB.map((v) => +v.toFixed(2)), A: r.sA, B: r.sB }, (k, v) => (typeof v === "number" ? +v.toFixed(2) : v)));
