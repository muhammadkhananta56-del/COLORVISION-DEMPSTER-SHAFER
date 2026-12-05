import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { generateDots, plateSvg } from "../src/lib/plates/generator";
import { DESIGNS, PLATE_SPECS } from "../src/lib/plates/designs";
import { GLYPHS } from "../src/lib/plates/digits";
import { perceivedLab } from "../src/lib/plates/color";
import { plateSeparations } from "../src/lib/plates/metrics";

describe("generator pelat", () => {
  it("deterministik untuk seed sama, berbeda untuk seed lain", () => {
    const a = plateSvg(2000, "29", DESIGNS.SKRINING_A), b = plateSvg(2000, "29", DESIGNS.SKRINING_A), c = plateSvg(2001, "29", DESIGNS.SKRINING_A);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
  it("SVG aman: tanpa script/teks/atribut yang membocorkan jawaban; ukuran wajar; >500 titik", () => {
    const s = plateSvg(2000, "29", DESIGNS.SKRINING_A);
    expect(s).not.toMatch(/<script|<text|data-|<title/);
    expect(s.length).toBeLessThan(120_000);
    expect(generateDots(2000, "29", DESIGNS.SKRINING_A).length).toBeGreaterThan(500);
  });
  it("angka terbentuk: ada titik figur cukup banyak, dan tidak ada tumpang tindih", () => {
    const dots = generateDots(2000, "74", DESIGNS.SKRINING_A);
    const fig = dots.filter((d) => d.region === "fig").length;
    expect(fig).toBeGreaterThan(80);
    for (let i = 0; i < dots.length; i += 7) for (let j = i + 1; j < Math.min(dots.length, i + 60); j++) expect(Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y)).toBeGreaterThanOrEqual(dots[i].r + dots[j].r);
  });
  it("semua digit 0–9 tersedia & semua spesifikasi pelat memakai digit yang didukung", () => {
    for (const d of "0123456789") expect(GLYPHS[d]).toBeDefined();
    for (const p of PLATE_SPECS) for (const ch of p.text) expect(GLYPHS[ch]).toBeDefined();
    expect(PLATE_SPECS.filter((p) => p.role === "SCREEN")).toHaveLength(16);
    expect(new Set(PLATE_SPECS.map((p) => p.code)).size).toBe(PLATE_SPECS.length);
  });
});

describe("simulasi defisiensi warna (Machado 2009)", () => {
  it("putih tetap putih dan abu-abu netral tetap netral bagi semua pengamat", () => {
    for (const who of ["protan", "deutan"] as const) {
      const [L, a, b] = perceivedLab("#ffffff", who);
      expect(L).toBeCloseTo(1, 2);
      expect(Math.abs(a) + Math.abs(b)).toBeLessThan(0.01);
    }
  });
  it("merah murni runtuh ke kuning-gelap bagi protan (kehilangan sumbu merah-hijau)", () => {
    const [, a] = perceivedLab("#ff0000", "protan"), [, a0] = perceivedLab("#ff0000", "normal");
    expect(a0).toBeGreaterThan(0.2);
    expect(a).toBeLessThan(a0);
  });
});

describe("verifikasi desain pelat (d' pada pengamat tersimulasi)", () => {
  it("file hasil verifikasi menyatakan semua pelat lulus", () => {
    const v = JSON.parse(fs.readFileSync("src/data/plate-verification.json", "utf8"));
    expect(v.rows).toHaveLength(PLATE_SPECS.length);
    expect(v.rows.every((r: { pass: boolean }) => r.pass)).toBe(true);
  });
  it("pelat skrining: normal melihat angka; protan/deutan tersimulasi tidak; luminans tidak membocorkan", () => {
    const s = plateSeparations(2000, "29", DESIGNS.SKRINING_A) as { fig: Record<string, number>; lum: number };
    expect(s.fig.normal).toBeGreaterThan(8);
    expect(s.fig.protan).toBeLessThan(0.25 * s.fig.normal);
    expect(s.fig.deutan).toBeLessThan(0.25 * s.fig.normal);
    expect(s.lum).toBeLessThan(0.8);
  });
});
