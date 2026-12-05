/** Font digit vektor sederhana (goresan polyline) pada kotak 1 x 2. Sendiri/orisinal, bukan bentuk pelat berhak cipta. */
type P = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 20, from = 0, to = Math.PI * 2): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / n;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)] as P;
  });
const six: P[] = [[0.8, 0.15], [0.4, 0.3], [0.14, 0.8], [0.1, 1.4], [0.3, 1.88], [0.7, 1.88], [0.9, 1.45], [0.7, 1.05], [0.3, 1.05], [0.13, 1.3]];

export const GLYPHS: Record<string, P[][]> = {
  "0": [ellipse(0.5, 1, 0.4, 0.88)],
  "1": [[[0.22, 0.5], [0.52, 0.12], [0.52, 1.9]]],
  "2": [[[0.1, 0.5], [0.22, 0.2], [0.5, 0.1], [0.8, 0.2], [0.9, 0.5], [0.7, 0.95], [0.1, 1.88], [0.92, 1.88]]],
  "3": [[[0.1, 0.25], [0.5, 0.1], [0.85, 0.35], [0.5, 0.95], [0.9, 1.4], [0.5, 1.9], [0.1, 1.78]]],
  "4": [[[0.72, 1.9], [0.72, 0.1], [0.05, 1.3], [0.95, 1.3]]],
  "5": [[[0.85, 0.1], [0.15, 0.1], [0.1, 0.95], [0.5, 0.85], [0.9, 1.2], [0.82, 1.7], [0.5, 1.9], [0.1, 1.75]]],
  "6": [six],
  "7": [[[0.08, 0.1], [0.92, 0.1], [0.4, 1.9]]],
  "8": [ellipse(0.5, 0.52, 0.38, 0.42), ellipse(0.5, 1.4, 0.45, 0.5)],
  "9": [six.map(([x, y]) => [1 - x, 2 - y] as P)],
};

export const HALF_STROKE = 0.19; // satuan glyph
export const GAP = 0.4;

export interface Seg { x1: number; y1: number; x2: number; y2: number; }

/** Segmen goresan dalam piksel untuk deretan digit yang dipusatkan di (cx, cy) dengan tinggi digit `h`. */
export function textSegments(text: string, cx: number, cy: number, h: number): { segs: Seg[][]; half: number } {
  const s = h / 2;
  const n = text.length;
  const totalW = (n + (n - 1) * GAP) * s;
  const x0 = cx - totalW / 2;
  const segs: Seg[][] = [];
  [...text].forEach((ch, i) => {
    const glyph = GLYPHS[ch];
    if (!glyph) throw new Error(`Digit tidak didukung: ${ch}`);
    const ox = x0 + i * (1 + GAP) * s;
    const oy = cy - h / 2;
    const list: Seg[] = [];
    for (const stroke of glyph) {
      for (let k = 0; k < stroke.length - 1; k++) {
        list.push({ x1: ox + stroke[k][0] * s, y1: oy + stroke[k][1] * s, x2: ox + stroke[k + 1][0] * s, y2: oy + stroke[k + 1][1] * s });
      }
    }
    segs.push(list);
  });
  return { segs, half: HALF_STROKE * s };
}

export function distToSegment(px: number, py: number, s: Seg): number {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - s.x1) * dx + (py - s.y1) * dy) / len2));
  return Math.hypot(px - (s.x1 + t * dx), py - (s.y1 + t * dy));
}
export const insideGlyph = (px: number, py: number, segs: Seg[], half: number) => segs.some((s) => distToSegment(px, py, s) <= half);
