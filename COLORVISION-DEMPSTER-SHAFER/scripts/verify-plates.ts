/**
 * Verifikasi desain pelat memakai simulasi dikromasi (Machado 2009) + d' (Mahalanobis).
 * Keluaran: src/data/plate-verification.json (ditampilkan di halaman Validasi) dan kode keluar != 0 bila gagal.
 */
import fs from "node:fs";
import { PLATE_SPECS, DESIGNS } from "../src/lib/plates/designs";
import { plateSeparations } from "../src/lib/plates/metrics";

type Row = { code: string; role: string; text: string; normal: number; protan: number; deutan: number; normalB?: number; protanB?: number; deutanB?: number; lum: number; pass: boolean; rule: string };
const rows: Row[] = [];
for (const p of PLATE_SPECS) {
  const d = DESIGNS[p.design];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = plateSeparations(p.seed, p.text, d) as any;
  if (p.role === "CONTROL") {
    const pass = Math.min(s.fig.normal, s.fig.protan, s.fig.deutan) >= 3;
    rows.push({ code: p.code, role: p.role, text: p.text, normal: s.fig.normal, protan: s.fig.protan, deutan: s.fig.deutan, lum: s.lum, pass, rule: "terlihat oleh ketiga pengamat (d' >= 3)" });
  } else if (p.role === "SCREEN") {
    const bad = Math.max(s.fig.protan, s.fig.deutan);
    const pass = s.fig.normal >= 3 && bad <= 0.25 * s.fig.normal && s.lum <= 0.8;
    rows.push({ code: p.code, role: p.role, text: p.text, normal: s.fig.normal, protan: s.fig.protan, deutan: s.fig.deutan, lum: s.lum, pass, rule: "normal >= 3; protan/deutan <= 25% normal; petunjuk luminans <= 0.8" });
  } else {
    const A = s.figA, B = s.figB;
    const rp = (B.protan - 0) / B.normal - A.protan / A.normal; // protan: digit kanan lebih terlihat daripada kiri
    const rd = A.deutan / A.normal - B.deutan / B.normal; // deutan: digit kiri lebih terlihat daripada kanan
    const pass = A.normal >= 3 && B.normal >= 3 && rp >= 0.15 && rd >= 0.15;
    rows.push({ code: p.code, role: p.role, text: p.text, normal: A.normal, protan: A.protan, deutan: A.deutan, normalB: B.normal, protanB: B.protan, deutanB: B.deutan, lum: Math.max(s.lumA, s.lumB), pass, rule: "normal melihat keduanya (d' >= 3); margin relatif protan (kanan-kiri) >= 0,15 dan deutan (kiri-kanan) >= 0,15" });
  }
}
const f = (x: number) => +x.toFixed(2);
const out = { generatedAt: new Date().toISOString(), method: "Simulasi dikromasi penuh Machado et al. (2009) pada RGB linear, d' Mahalanobis di OKLab", rows: rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "number" ? f(v) : v]))) };
fs.mkdirSync("src/data", { recursive: true });
fs.writeFileSync("src/data/plate-verification.json", JSON.stringify(out, null, 2));
console.table(rows.map((r) => ({ kode: r.code, peran: r.role, normal: f(r.normal), protan: f(r.protan), deutan: f(r.deutan), "B.normal": r.normalB && f(r.normalB), "B.protan": r.protanB && f(r.protanB), "B.deutan": r.deutanB && f(r.deutanB), lum: f(r.lum), lulus: r.pass })));
const fail = rows.filter((r) => !r.pass);
console.log(fail.length ? `GAGAL: ${fail.map((r) => r.code).join(", ")}` : `SEMUA ${rows.length} PELAT LULUS verifikasi simulasi`);
process.exit(fail.length ? 1 : 0);
