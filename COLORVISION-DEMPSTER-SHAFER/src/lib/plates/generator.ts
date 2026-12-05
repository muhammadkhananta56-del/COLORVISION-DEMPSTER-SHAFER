import { insideGlyph, textSegments } from "./digits";
import { oklabToHex, type Vec3 } from "./color";
import { mulberry32 } from "./prng";

export type Win = { L: [number, number]; a: [number, number]; b: [number, number] };
export type PlateDesign =
  | { kind: "single"; fig: Win; bg: Win }
  | { kind: "pair"; figA: Win; figB: Win; bg: Win };

export type Region = "fig" | "figA" | "figB" | "bg";
export interface Dot { x: number; y: number; r: number; hex: string; region: Region; lab: Vec3 }

const SIZE = 400, CX = 200, CY = 200, RAD = 190, DIGIT_H = 215;
const between = (rnd: () => number, [lo, hi]: [number, number]) => lo + (hi - lo) * rnd();
const sample = (rnd: () => number, w: Win): Vec3 => [between(rnd, w.L), between(rnd, w.a), between(rnd, w.b)];

/** Menempatkan titik tanpa tumpang tindih (dart throwing bertahap dari besar ke kecil). */
function packCircles(rnd: () => number) {
  const dots: { x: number; y: number; r: number }[] = [];
  const cell = 24;
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const passes: [number, number, number][] = [[6.5, 9.5, 3000], [4.2, 6.5, 12000], [2.6, 4.2, 30000]];
  for (const [rmin, rmax, tries] of passes) {
    for (let t = 0; t < tries; t++) {
      const r = rmin + (rmax - rmin) * rnd();
      const ang = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * (RAD - r - 1);
      const x = CX + d * Math.cos(ang), y = CY + d * Math.sin(ang);
      let ok = true;
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
      for (let i = -1; i <= 1 && ok; i++)
        for (let j = -1; j <= 1 && ok; j++) {
          for (const idx of grid.get(`${gx + i},${gy + j}`) ?? []) {
            const o = dots[idx];
            if (Math.hypot(o.x - x, o.y - y) < o.r + r + 1.1) { ok = false; break; }
          }
        }
      if (!ok) continue;
      dots.push({ x, y, r });
      const k = key(x, y);
      grid.set(k, [...(grid.get(k) ?? []), dots.length - 1]);
    }
  }
  return dots;
}

export function generateDots(seed: number, text: string, design: PlateDesign): Dot[] {
  const rnd = mulberry32(seed);
  const base = packCircles(rnd);
  const glyph = textSegments(text, CX, CY, DIGIT_H);
  return base.map((d) => {
    let region: Region = "bg";
    if (design.kind === "single") {
      if (glyph.segs.some((s) => insideGlyph(d.x, d.y, s, glyph.half))) region = "fig";
    } else if (glyph.segs.length >= 2) {
      if (insideGlyph(d.x, d.y, glyph.segs[0], glyph.half)) region = "figA";
      else if (insideGlyph(d.x, d.y, glyph.segs[1], glyph.half)) region = "figB";
    }
    const win = region === "bg" ? design.bg : region === "fig" ? (design as { fig: Win }).fig : region === "figA" ? (design as { figA: Win }).figA : (design as { figB: Win }).figB;
    const lab = sample(rnd, win);
    return { ...d, region, lab, hex: oklabToHex(lab) };
  });
}

export function plateSvg(seed: number, text: string, design: PlateDesign): string {
  const dots = generateDots(seed, text, design);
  const body = dots.map((d) => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${d.r.toFixed(1)}" fill="${d.hex}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="Pelat uji warna"><circle cx="${CX}" cy="${CY}" r="${RAD + 3}" fill="#f4f4f1"/>${body}</svg>`;
}
