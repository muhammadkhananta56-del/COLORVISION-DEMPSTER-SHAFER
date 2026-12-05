import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "../src/generated/prisma/client";
import { createExamination, finalizeExamination, getFlow, getResult, listExams, deleteExamination, loadKb, submitAnswer, summariesByCodes } from "../src/lib/service";
import { runInference } from "../src/lib/assess";
import { freshDb } from "./helpers";

let db: PrismaClient, cleanup: () => Promise<void>;
beforeAll(async () => { ({ db, cleanup } = await freshDb()); });
afterAll(async () => { await cleanup(); });

const person = { name: "Budi Santoso", age: 25, gender: "Laki-laki" as const, familyHistory: "tidak" as const, consent: "on" as const };

type Who = "normal" | "protan" | "deutan" | "random-wrong";
/** Menjalankan seluruh alur lewat service (seperti UI) dengan perilaku pengamat tertentu. */
async function runExam(who: Who, opts: { failControl?: boolean; screeningErrors?: number } = {}) {
  const exam = await createExamination(db, person);
  let screenIdx = 0;
  for (let guard = 0; guard < 60; guard++) {
    const flow = await getFlow(db, exam.code);
    if (!flow || !flow.plate) break;
    const p = await db.plate.findUniqueOrThrow({ where: { code: flow.plate.code } });
    let ans = p.normalAnswer;
    if (p.role === "CONTROL" && opts.failControl) ans = "NONE";
    if (p.role === "SCREEN" && who !== "normal") {
      screenIdx++;
      const limit = opts.screeningErrors ?? 99;
      ans = screenIdx <= limit ? "NONE" : p.normalAnswer;
    }
    if (p.role === "CLASSIFY") ans = who === "protan" ? p.protanAnswer! : who === "deutan" ? p.deutanAnswer! : who === "random-wrong" ? "NONE" : p.normalAnswer;
    const r = await submitAnswer(db, exam.code, p.code, ans, 1200);
    if (r.done) break;
  }
  return exam.code;
}

describe("alur pemeriksaan end-to-end (service + DB)", () => {
  it("pengamat normal: 17 pelat (kontrol + 16 skrining), kesimpulan Normal kuat, tanpa pelat klasifikasi", async () => {
    const code = await runExam("normal");
    const r = (await getResult(db, code))!;
    expect(r.exam.status).toBe("COMPLETED");
    expect(r.exam.conclusionCode).toBe("N");
    expect(r.exam.topBelief).toBeCloseTo(0.925, 9);
    expect(r.snapshot!.answers).toHaveLength(17);
    expect(r.snapshot!.result.used.map((u) => u.code)).toEqual(["E1"]);
    expect(r.snapshot!.result.steps).toHaveLength(0);
  });
  it("pengamat deutan: E1 positif + E2 pola deutan, Bel(D)=0,70, K=0, hitungan eksak = program", async () => {
    const code = await runExam("deutan");
    const r = (await getResult(db, code))!;
    const res = r.snapshot!.result;
    expect(r.snapshot!.answers).toHaveLength(21);
    expect(res.used.map((u) => u.code)).toEqual(["E1", "E2"]);
    expect(res.steps).toHaveLength(1);
    expect(res.steps[0].K).toBeCloseTo(0, 12);
    expect(res.table.find((t) => t.label === "D")!.bel).toBeCloseTo(0.7, 9);
    expect(res.table.find((t) => t.label === "D")!.pl).toBeCloseTo(1, 9);
    expect(res.finalExact.find((x) => x.label === "{D}")!.value).toBe("7/10");
    expect(res.steps[0].maxAbsDiff).toBeLessThan(1e-12);
    expect(r.exam.conclusionCode).toBe("D");
    expect(res.decision.strength).toBe("KUAT"); // 0,70 ≥ ambang 0,70 (toleransi float)
  });
  it("V3 pada alur nyata identik dengan PDF: massa, Bel, Pl, total massa, float = eksak", async () => {
    const res = (await getResult(db, await runExam("deutan")))!.snapshot!.result;
    const exact = Object.fromEntries(res.finalExact.map((x) => [x.label, x.value]));
    expect(exact).toEqual({ "{D}": "7/10", "{P, D}": "111/400", "Θ": "9/400" });
    const row = (l: string) => res.tableExact!.find((t) => t.label === l)!;
    expect([row("D").bel, row("D").pl]).toEqual(["7/10", "1"]);
    expect([row("P").bel, row("P").pl]).toEqual(["0", "3/10"]);
    expect([row("N").bel, row("N").pl]).toEqual(["0", "9/400"]);
    expect([row("Merah-hijau {P, D}").bel, row("Merah-hijau {P, D}").pl]).toEqual(["391/400", "1"]);
    expect(res.totalMassExact).toBe("1");
    expect(res.totalMass!).toBeCloseTo(1, 12);
    expect(res.tableMaxDiff!).toBeLessThan(1e-12);
    for (const t of res.table) { const e = row(t.label); expect(t.bel).toBeCloseTo(e.belNum, 12); expect(t.pl).toBeCloseTo(e.plNum, 12); }
  });
  it("pengamat protan: Bel(P)=0,70", async () => {
    const code = await runExam("protan");
    const res = (await getResult(db, code))!.snapshot!.result;
    expect(res.decision.code).toBe("P");
    expect(res.table.find((t) => t.label === "P")!.bel).toBeCloseTo(0.7, 9);
  });
  it("E2 tidak konklusif -> hanya E1: kesimpulan RG (Bel{P,D}=0,925)", async () => {
    const code = await runExam("random-wrong");
    const res = (await getResult(db, code))!.snapshot!.result;
    expect(res.decision.code).toBe("RG");
    expect(res.decision.topBelief).toBeCloseTo(0.925, 9);
    expect(res.table.find((t) => t.label === "D")!.bel).toBe(0);
  });
  it("batas kriteria Birch: 2 kesalahan lulus, 3 kesalahan gagal", async () => {
    const two = (await getResult(db, await runExam("deutan", { screeningErrors: 2 })))!;
    expect(two.snapshot!.result.evaluations[0].outcomeCode).toBe("NEGATIVE");
    expect(two.exam.conclusionCode).toBe("N");
    const three = (await getResult(db, await runExam("deutan", { screeningErrors: 3 })))!;
    expect(three.snapshot!.result.evaluations[0].outcomeCode).toBe("POSITIVE");
    expect(three.snapshot!.result.evaluations[0].errors).toBe(3);
  });
  it("REGRESI: jawaban salah di pelat pertama (K-01) tidak mengakhiri pemeriksaan", async () => {
    const exam = await createExamination(db, person);
    const first = await getFlow(db, exam.code);
    expect(first!.plate!.code).toBe("K-01");
    const r = await submitAnswer(db, exam.code, "K-01", "NONE", 100);
    expect(r.done).toBe(false);
    const next = await getFlow(db, exam.code);
    expect(next!.exam.status).toBe("IN_PROGRESS");
    expect(next!.plate!.code).toBe("S-01");
    expect(next!.answered).toBe(1);
  });
  it("kontrol salah: seluruh 17 pelat tetap dijawab, hasil dihitung dengan peringatan kualitas", async () => {
    const code = await runExam("normal", { failControl: true });
    const r = (await getResult(db, code))!;
    expect(r.exam.status).toBe("COMPLETED");
    expect(r.snapshot!.answers).toHaveLength(17);
    const res = r.snapshot!.result;
    expect(res.controlStatus).toBe("FAIL");
    expect(res.warnings!.length).toBe(1);
    expect(res.used.map((u) => u.code)).toEqual(["E1"]); // kontrol tidak ikut dihitung
    expect(r.exam.conclusionCode).toBe("N");
  });
  it("kontrol salah + skrining positif: E2 tetap dijalankan (21 pelat) dan Bel(D)=0,70", async () => {
    const code = await runExam("deutan", { failControl: true });
    const r = (await getResult(db, code))!;
    expect(r.snapshot!.answers).toHaveLength(21);
    expect(r.snapshot!.result.table.find((t) => t.label === "D")!.bel).toBeCloseTo(0.7, 9);
  });
  it("jawaban salah pada tiap tahap (K, S, C) tidak menghentikan alur", async () => {
    const exam = await createExamination(db, person);
    const seen: string[] = [];
    for (let i = 0; i < 40; i++) {
      const flow = await getFlow(db, exam.code);
      if (!flow?.plate) break;
      seen.push(flow.plate.code);
      const r = await submitAnswer(db, exam.code, flow.plate.code, "NONE", 50); // selalu salah
      if (r.done) break;
    }
    expect(seen).toHaveLength(new Set(seen).size); // tidak ada pelat terduplikasi
    expect(seen.slice(0, 3)).toEqual(["K-01", "S-01", "S-02"]);
    expect(seen).toHaveLength(21); // kontrol + 16 skrining + 4 klasifikasi
    const r = (await getResult(db, exam.code))!;
    expect(r.exam.status).toBe("COMPLETED");
    expect(r.snapshot!.result.evaluations[0].errors).toBe(16);
  });
  it("hasil tidak dihitung sebelum semua tahap wajib selesai", async () => {
    const exam = await createExamination(db, person);
    await submitAnswer(db, exam.code, "K-01", "NONE", 10);
    await expect(finalizeExamination(db, exam.code)).rejects.toThrow(/belum selesai/);
    expect((await getResult(db, exam.code))!.snapshot).toBeNull();
  });
  it("menolak urutan pelat salah, jawaban di luar pilihan, jawaban ganda, dan menjawab setelah selesai", async () => {
    const exam = await createExamination(db, person);
    await expect(submitAnswer(db, exam.code, "S-05", "NONE", 100)).rejects.toThrow(/Urutan/);
    await expect(submitAnswer(db, exam.code, "K-01", "99999", 100)).rejects.toThrow(/tidak valid/);
    await submitAnswer(db, exam.code, "K-01", "NONE", 100);
    await expect(submitAnswer(db, exam.code, "K-01", "NONE", 100)).rejects.toThrow(/Urutan/); // jawaban ganda ditolak
    const done = await runExam("normal");
    await expect(submitAnswer(db, done, "S-01", "NONE", 100)).rejects.toThrow(/selesai/);
    await expect(submitAnswer(db, "CV-TIDAKADA", "K-01", "NONE", 1)).rejects.toThrow(/tidak ditemukan/);
  });
  it("pengiriman paralel untuk pelat yang sama hanya mencatat satu jawaban", async () => {
    const exam = await createExamination(db, person);
    const res = await Promise.allSettled([submitAnswer(db, exam.code, "K-01", "NONE", 1), submitAnswer(db, exam.code, "K-01", "NONE", 1)]);
    expect(res.filter((x) => x.status === "fulfilled").length).toBe(1);
    expect(await db.answer.count({ where: { exam: { code: exam.code } } })).toBe(1);
  });
  it("getFlow tidak membocorkan jawaban benar ke klien", async () => {
    const exam = await createExamination(db, person);
    const flow = await getFlow(db, exam.code);
    expect(Object.keys(flow!.plate!).sort()).toEqual(["code", "options", "role", "seed"]);
  });
  it("validasi input pendaftaran", async () => {
    await expect(createExamination(db, { ...person, name: "A" })).rejects.toThrow();
    await expect(createExamination(db, { ...person, age: 2 })).rejects.toThrow();
    await expect(createExamination(db, { ...person, age: 130 })).rejects.toThrow();
    await expect(createExamination(db, { ...person, gender: "X" as never })).rejects.toThrow();
    await expect(createExamination(db, { ...person, consent: "off" as never })).rejects.toThrow();
  });
  it("daftar, pencarian, ringkasan riwayat, dan penghapusan", async () => {
    const all = await listExams(db, { take: 100 });
    expect(all.total).toBeGreaterThanOrEqual(8);
    const found = await listExams(db, { q: "Budi", status: "COMPLETED", take: 100 });
    expect(found.rows.every((x) => x.status === "COMPLETED")).toBe(true);
    const code = all.rows[0].code;
    expect((await summariesByCodes(db, [code, "CV-NOPE"])).map((s) => s.code)).toEqual([code]);
    await deleteExamination(db, code);
    expect(await getResult(db, code)).toBeNull();
    expect(await db.answer.count({ where: { exam: { code } } })).toBe(0);
  });
  it("finalize ulang memakai knowledge base terkini (hasil snapshot tersimpan)", async () => {
    const code = await runExam("deutan");
    const before = (await getResult(db, code))!.snapshot!.result.table.find((t) => t.label === "D")!.bel;
    await db.evidence.update({ where: { code: "E2" }, data: { reliability: 0.5 } });
    const stored = (await getResult(db, code))!.snapshot!.result.table.find((t) => t.label === "D")!.bel;
    expect(stored).toBeCloseTo(before, 12); // snapshot tidak berubah
    const re = await finalizeExamination(db, code);
    expect(re.table.find((t) => t.label === "D")!.bel).toBeCloseTo(0.5, 9);
    await db.evidence.update({ where: { code: "E2" }, data: { reliability: 0.7 } });
  });
  it("runInference murni: tanpa jawaban -> belum konklusif", async () => {
    const kb = await loadKb(db);
    expect(runInference(kb, []).decision.code).toBe("INCONCLUSIVE");
  });
});
