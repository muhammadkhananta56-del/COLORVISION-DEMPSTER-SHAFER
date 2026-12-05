import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "../src/generated/prisma/client";
import { deleteCategory, deleteEvidence, deleteOutcome, saveCategory, saveEvidence, saveOutcome, savePlate, saveSettings } from "../src/lib/admin-service";
import { loadKb } from "../src/lib/service";
import { runInference } from "../src/lib/assess";
import { freshDb } from "./helpers";

let db: PrismaClient, cleanup: () => Promise<void>;
beforeAll(async () => { ({ db, cleanup } = await freshDb()); });
afterAll(async () => { await cleanup(); });

describe("CRUD kategori", () => {
  it("create, update, duplikat ditolak, hapus", async () => {
    const c = await saveCategory(db, { code: "T", name: "Tritan", description: "Defisiensi biru-kuning (belum dievaluasi)", sortOrder: 9, active: true });
    expect(c.id).toBeGreaterThan(0);
    await expect(saveCategory(db, { code: "T", name: "Dobel", description: "x y" })).rejects.toThrow();
    const u = await saveCategory(db, { code: "T", name: "Tritan (biru)", description: "Defisiensi biru-kuning", sortOrder: 9, active: true }, c.id);
    expect(u.name).toBe("Tritan (biru)");
    await expect(saveCategory(db, { code: "bad code!", name: "X", description: "xx" })).rejects.toThrow(/Kode/);
    await deleteCategory(db, c.id);
    expect(await db.category.count({ where: { code: "T" } })).toBe(0);
  });
  it("kategori yang dipakai aturan tidak boleh dihapus/diganti kodenya", async () => {
    const d = await db.category.findUniqueOrThrow({ where: { code: "D" } });
    await expect(deleteCategory(db, d.id)).rejects.toThrow(/masih dipakai/);
    await expect(saveCategory(db, { code: "DX", name: "Deutan", description: "xx" }, d.id)).rejects.toThrow(/dipakai/);
  });
});

describe("CRUD evidence & reliabilitas BPA", () => {
  it("reliabilitas dihitung server dari sensitivitas/spesifisitas (Youden) dan akurasi", async () => {
    const e1 = await db.evidence.findUniqueOrThrow({ where: { code: "E1" } });
    expect(e1.reliability).toBeCloseTo(0.925, 9);
    const upd = await saveEvidence(db, { code: "E1", name: e1.name, description: e1.description, kind: "SCREENING", requires: "", sensitivity: 0.5, specificity: 0.98, accuracy: "", manualReliability: "", reliabilityMethod: "YOUDEN", calibration: "LITERATURE", referenceKeys: ["arnegard2022"], sortOrder: 1, active: true }, e1.id);
    expect(upd.reliability).toBeCloseTo(0.48, 9);
    await saveEvidence(db, { code: "E1", name: e1.name, description: e1.description, kind: "SCREENING", requires: "", sensitivity: 0.984, specificity: 0.941, accuracy: "", manualReliability: "", reliabilityMethod: "YOUDEN", calibration: "LITERATURE", referenceKeys: ["birch2010", "birch1997"], sortOrder: 1, active: true }, e1.id);
  });
  it("menolak data tak cukup, referensi tak dikenal, LITERATURE tanpa referensi, nilai di luar 0–1", async () => {
    const base = { code: "E9", name: "Uji baru", description: "uji", kind: "SCREENING", requires: "", sensitivity: "", specificity: "", accuracy: "", manualReliability: "", reliabilityMethod: "YOUDEN", calibration: "PROVISIONAL", referenceKeys: [], sortOrder: 9, active: true };
    await expect(saveEvidence(db, base)).rejects.toThrow(/tidak cukup/);
    await expect(saveEvidence(db, { ...base, sensitivity: 0.9, specificity: 0.9, referenceKeys: ["tidak-ada"] })).rejects.toThrow(/referensi/);
    await expect(saveEvidence(db, { ...base, sensitivity: 0.9, specificity: 0.9, calibration: "LITERATURE" })).rejects.toThrow(/LITERATURE/);
    await expect(saveEvidence(db, { ...base, sensitivity: 1.5, specificity: 0.9 })).rejects.toThrow();
    const ok = await saveEvidence(db, { ...base, sensitivity: 0.9, specificity: 0.9 });
    expect(ok.reliability).toBeCloseTo(0.8, 9);
    await deleteEvidence(db, ok.id);
  });
});

describe("CRUD aturan & bobot mengubah hasil inferensi", () => {
  it("validasi himpunan fokal, batas kesalahan, dan efek bobot pada BPA", async () => {
    const e2 = await db.evidence.findUniqueOrThrow({ where: { code: "E2" } });
    const base = { evidenceId: e2.id, code: "TEST_RULE", label: "Aturan uji", description: "", minErrors: "", maxErrors: "", focalSet: ["N"], weight: 0.5, sortOrder: 9 };
    await expect(saveOutcome(db, { ...base, focalSet: ["Z"] })).rejects.toThrow(/frame/);
    await expect(saveOutcome(db, { ...base, minErrors: 5, maxErrors: 2 })).rejects.toThrow(/minimum/);
    await expect(saveOutcome(db, { ...base, weight: 1.2 })).rejects.toThrow();
    const o = await saveOutcome(db, base);
    await deleteOutcome(db, o.id);
    // naikkan bobot NORMAL_PATTERN -> K > 0 muncul pada E1 positif + E2 pola normal
    const np = await db.outcome.findFirstOrThrow({ where: { evidenceId: e2.id, code: "NORMAL_PATTERN" } });
    await saveOutcome(db, { evidenceId: e2.id, code: "NORMAL_PATTERN", label: np.label, description: np.description, minErrors: "", maxErrors: "", focalSet: ["N"], weight: 1, sortOrder: 3 }, np.id);
    const kb = await loadKb(db);
    const ans = kb.plates.map((p) => ({ plateCode: p.code, answer: p.role === "SCREEN" ? "NONE" : p.normalAnswer }));
    const res = runInference(kb, ans);
    expect(res.steps[0].K).toBeCloseTo(0.925 * 0.7, 9); // {P,D} ∩ {N} = ∅
    expect(res.steps[0].KExact).toBe("259/400");
    expect(res.table.find((t) => t.label === "N")!.bel).toBeCloseTo(21 / 141, 9); // 0,0525 / 0,3525
    await saveOutcome(db, { evidenceId: e2.id, code: "NORMAL_PATTERN", label: np.label, description: np.description, minErrors: "", maxErrors: "", focalSet: ["N"], weight: 0, sortOrder: 3 }, np.id);
  });
});

describe("pelat & pengaturan", () => {
  it("nonaktifkan pelat dan jaga jawaban normal ∈ pilihan", async () => {
    const p = await db.plate.findUniqueOrThrow({ where: { code: "S-16" } });
    await savePlate(db, p.id, { active: false });
    expect((await loadKb(db)).plates.some((x) => x.code === "S-16")).toBe(false);
    await savePlate(db, p.id, { active: true });
    await expect(savePlate(db, p.id, { normalAnswer: "000" })).rejects.toThrow(/pilihan/);
  });
  it("ambang keputusan tervalidasi", async () => {
    await expect(saveSettings(db, { bel_strong: 0.4, bel_moderate: 0.6 })).rejects.toThrow(/tidak boleh/);
    await expect(saveSettings(db, { bel_strong: 1.4, bel_moderate: 0.6 })).rejects.toThrow();
    await saveSettings(db, { bel_strong: 0.8, bel_moderate: 0.5 });
    expect((await loadKb(db)).settings.belStrong).toBe(0.8);
    await saveSettings(db, { bel_strong: 0.7, bel_moderate: 0.5 });
  });
});
