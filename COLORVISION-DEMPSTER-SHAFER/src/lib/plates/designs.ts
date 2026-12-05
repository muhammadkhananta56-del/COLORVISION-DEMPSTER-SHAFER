import type { PlateDesign, Win } from "./generator";

const win = (L: [number, number], a: number, b: number, wa: number, wb: number): Win => ({ L, a: [a - wa, a + wa], b: [b - wb, b + wb] });
const polar = (h: number, c: number) => [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)] as const;

const WIDE: [number, number] = [0.45, 0.9]; // luminans diacak lebar agar kecerahan tidak menjadi petunjuk

/** Hasil penyetelan lewat scripts/tune-plates.ts (lihat docs/LAPORAN-PENGUJIAN.md). */
export const DESIGNS: Record<string, PlateDesign> = {
  SKRINING_A: { kind: "single", fig: win(WIDE, 0.055, 0.085, 0.01, 0.03), bg: win(WIDE, -0.1, 0.085, 0.01, 0.03) },
  SKRINING_B: { kind: "single", fig: win(WIDE, 0.067, 0.044, 0.011, 0.029), bg: win(WIDE, -0.098, 0.044, 0.011, 0.029) },
  KONTROL: { kind: "single", fig: win([0.3, 0.45], 0, -0.12, 0.02, 0.02), bg: win([0.78, 0.92], 0.02, 0.1, 0.02, 0.02) },
  KLASIFIKASI: {
    kind: "pair",
    figA: win([0.73, 0.865], ...polar(10, 0.148), 0.012, 0.012), // digit kiri: merah muda terang -> relatif lebih terlihat oleh deutan
    figB: win([0.58, 0.636], ...polar(345, 0.151), 0.012, 0.012), // digit kanan: magenta gelap -> relatif lebih terlihat oleh protan
    bg: win([0.5, 0.85], 0, 0, 0.012, 0.012),
  },
};

export interface PlateSpec { code: string; role: "CONTROL" | "SCREEN" | "CLASSIFY"; text: string; seed: number; design: keyof typeof DESIGNS; evidence: "E0" | "E1" | "E2" }

/** 1 pelat kontrol + 16 pelat skrining (kriteria Birch 2010: gagal bila >=3 kesalahan) + 4 pelat klasifikasi. */
export const PLATE_SPECS: PlateSpec[] = [
  { code: "K-01", role: "CONTROL", text: "12", seed: 1101, design: "KONTROL", evidence: "E0" },
  ...["29", "8", "15", "74", "6", "45", "3", "97", "16", "73", "5", "57", "2", "35", "68", "42"].map(
    (text, i): PlateSpec => ({ code: `S-${String(i + 1).padStart(2, "0")}`, role: "SCREEN", text, seed: 2000 + i * 37, design: i % 2 === 0 ? "SKRINING_A" : "SKRINING_B", evidence: "E1" }),
  ),
  ...["26", "42", "35", "74"].map(
    (text, i): PlateSpec => ({ code: `C-${String(i + 1).padStart(2, "0")}`, role: "CLASSIFY", text, seed: 3000 + i * 53, design: "KLASIFIKASI", evidence: "E2" }),
  ),
];
