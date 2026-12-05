import { z } from "zod";
import type { PrismaClient } from "../generated/prisma/client";
import { reliabilityFrom } from "./assess";
import { j } from "./service";

const code = z.string().trim().regex(/^[A-Za-z0-9_-]{1,12}$/, "Kode 1–12 karakter huruf/angka/_/-");
const num01 = z.coerce.number().min(0, "Minimal 0").max(1, "Maksimal 1");
const optNum01 = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().min(0).max(1).nullable());

export const categorySchema = z.object({ code, name: z.string().trim().min(2).max(80), description: z.string().trim().min(2).max(500), sortOrder: z.coerce.number().int().default(0), active: z.boolean().default(true) });
export async function saveCategory(db: PrismaClient, input: unknown, id?: number) {
  const d = categorySchema.parse(input);
  if (id) {
    const old = await db.category.findUniqueOrThrow({ where: { id } });
    if (old.code !== d.code && (await categoryInUse(db, old.code))) throw new Error(`Kode ${old.code} dipakai pada aturan; ubah aturan terlebih dahulu.`);
    return db.category.update({ where: { id }, data: d });
  }
  return db.category.create({ data: d });
}
async function categoryInUse(db: PrismaClient, c: string) {
  const outs = await db.outcome.findMany({ select: { focalSet: true } });
  return outs.some((o) => j<string[]>(o.focalSet, []).includes(c));
}
export async function deleteCategory(db: PrismaClient, id: number) {
  const c = await db.category.findUniqueOrThrow({ where: { id } });
  if (await categoryInUse(db, c.code)) throw new Error(`Kategori ${c.code} masih dipakai sebagai himpunan fokal pada aturan.`);
  return db.category.delete({ where: { id } });
}

export const evidenceSchema = z.object({
  code, name: z.string().trim().min(2).max(120), description: z.string().trim().min(2).max(1000),
  kind: z.enum(["SCREENING", "CLASSIFICATION", "CONTROL"]), requires: z.string().trim().regex(/^[A-Za-z0-9_-]+:[A-Z_]+$/, "Format prasyarat: E1:POSITIVE").nullable().or(z.literal("").transform(() => null)),
  sensitivity: optNum01, specificity: optNum01, accuracy: optNum01, manualReliability: optNum01,
  reliabilityMethod: z.enum(["YOUDEN", "ACCURACY", "MANUAL"]), calibration: z.enum(["LITERATURE", "PROVISIONAL", "UNCALIBRATED"]),
  referenceKeys: z.array(z.string()).default([]), sortOrder: z.coerce.number().int().default(0), active: z.boolean().default(true),
});
export async function saveEvidence(db: PrismaClient, input: unknown, id?: number) {
  const d = evidenceSchema.parse(input);
  const rel = reliabilityFrom(d.reliabilityMethod, { sensitivity: d.sensitivity, specificity: d.specificity, accuracy: d.accuracy, manual: d.manualReliability });
  if (rel == null) throw new Error("Data tidak cukup untuk menghitung reliabilitas (YOUDEN: sensitivitas+spesifisitas; ACCURACY: akurasi; MANUAL: nilai manual).");
  if (d.referenceKeys.length) {
    const found = await db.reference.count({ where: { key: { in: d.referenceKeys } } });
    if (found !== d.referenceKeys.length) throw new Error("Ada kunci referensi yang tidak ditemukan.");
  }
  if (d.calibration === "LITERATURE" && d.referenceKeys.length === 0 && d.kind !== "CONTROL") throw new Error("Evidence berstatus LITERATURE wajib punya minimal satu referensi.");
  const { manualReliability: _m, referenceKeys, ...rest } = d;
  void _m;
  const data = { ...rest, reliability: rel, referenceKeys: JSON.stringify(referenceKeys) };
  return id ? db.evidence.update({ where: { id }, data }) : db.evidence.create({ data });
}
export const deleteEvidence = (db: PrismaClient, id: number) => db.evidence.delete({ where: { id } });

export const outcomeSchema = z.object({
  evidenceId: z.coerce.number().int(), code: z.string().trim().regex(/^[A-Z0-9_]{2,24}$/, "Kode aturan: huruf besar/angka/_"), label: z.string().trim().min(2).max(120), description: z.string().trim().max(500).default(""),
  minErrors: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(0).nullable()),
  maxErrors: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(0).nullable()),
  focalSet: z.array(z.string()).min(1, "Pilih minimal satu kategori (atau Θ)"), weight: num01, sortOrder: z.coerce.number().int().default(0),
});
export async function saveOutcome(db: PrismaClient, input: unknown, id?: number) {
  const d = outcomeSchema.parse(input);
  if (d.minErrors != null && d.maxErrors != null && d.minErrors > d.maxErrors) throw new Error("Batas minimum kesalahan tidak boleh melebihi maksimum.");
  const cats = (await db.category.findMany({ select: { code: true } })).map((c) => c.code);
  for (const c of d.focalSet) if (c !== "*" && !cats.includes(c)) throw new Error(`Kategori ${c} tidak ada pada frame of discernment.`);
  const data = { ...d, focalSet: JSON.stringify(d.focalSet) };
  return id ? db.outcome.update({ where: { id }, data }) : db.outcome.create({ data });
}
export const deleteOutcome = (db: PrismaClient, id: number) => db.outcome.delete({ where: { id } });

export async function savePlate(db: PrismaClient, id: number, input: { active?: boolean; normalAnswer?: string; options?: string[] }) {
  const p = await db.plate.findUniqueOrThrow({ where: { id } });
  const options = input.options ?? j<string[]>(p.options, []);
  const normal = input.normalAnswer ?? p.normalAnswer;
  if (!options.includes(normal)) throw new Error("Jawaban normal harus termasuk dalam pilihan jawaban.");
  return db.plate.update({ where: { id }, data: { active: input.active ?? p.active, normalAnswer: normal, options: JSON.stringify(options) } });
}

export async function saveSettings(db: PrismaClient, values: { bel_strong: number; bel_moderate: number }) {
  const s = z.object({ bel_strong: num01, bel_moderate: num01 }).parse(values);
  if (s.bel_moderate > s.bel_strong) throw new Error("Ambang 'sedang' tidak boleh melebihi ambang 'kuat'.");
  await db.$transaction(Object.entries(s).map(([key, value]) => db.setting.update({ where: { key }, data: { value: String(value) } })));
}
