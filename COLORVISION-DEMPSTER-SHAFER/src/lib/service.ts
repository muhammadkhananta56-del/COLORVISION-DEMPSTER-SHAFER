import crypto from "node:crypto";
import { z } from "zod";
import type { PrismaClient } from "../generated/prisma/client";
import { ENGINE_VERSION, nextStep, patternOf, runInference, type AnswerIn, type InferenceResult, type KnowledgeBase } from "./assess";

export const j = <T,>(s: string | null | undefined, fallback: T): T => {
  try { return s ? (JSON.parse(s) as T) : fallback; } catch { return fallback; }
};

export async function loadKb(db: PrismaClient): Promise<KnowledgeBase> {
  const [cats, evs, plates, settings] = await Promise.all([
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.evidence.findMany({ where: { active: true }, include: { outcomes: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } }),
    db.plate.findMany({ where: { active: true }, include: { evidence: true }, orderBy: { sortOrder: "asc" } }),
    db.setting.findMany(),
  ]);
  const s = Object.fromEntries(settings.map((x) => [x.key, Number(x.value)]));
  return {
    frame: cats.map((c) => c.code),
    categories: cats.map((c) => ({ code: c.code, name: c.name, description: c.description })),
    evidences: evs.map((e) => ({
      code: e.code, name: e.name, description: e.description, kind: e.kind, requires: e.requires, sensitivity: e.sensitivity, specificity: e.specificity, accuracy: e.accuracy,
      reliability: e.reliability, reliabilityMethod: e.reliabilityMethod, calibration: e.calibration, referenceKeys: j<string[]>(e.referenceKeys, []), sortOrder: e.sortOrder,
      outcomes: e.outcomes.map((o) => ({ code: o.code, label: o.label, description: o.description, minErrors: o.minErrors, maxErrors: o.maxErrors, focalSet: j<string[]>(o.focalSet, []), weight: o.weight })),
    })),
    plates: plates.map((p) => ({ code: p.code, evidenceCode: p.evidence.code, role: p.role, normalAnswer: p.normalAnswer, protanAnswer: p.protanAnswer, deutanAnswer: p.deutanAnswer, sortOrder: p.sortOrder })),
    settings: { belStrong: s.bel_strong ?? 0.7, belModerate: s.bel_moderate ?? 0.5 },
  };
}

export const examInput = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80, "Nama maksimal 80 karakter"),
  age: z.coerce.number().int("Umur harus bilangan bulat").min(3, "Umur minimal 3 tahun").max(120, "Umur maksimal 120 tahun"),
  gender: z.enum(["Laki-laki", "Perempuan", "Lainnya"], { message: "Pilih jenis kelamin" }),
  familyHistory: z.enum(["ya", "tidak", "tidak-tahu"], { message: "Pilih riwayat keluarga" }),
  consent: z.literal("on", { message: "Anda harus menyetujui pernyataan skrining" }),
});

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newExamCode(): string {
  const bytes = crypto.randomBytes(8);
  return "CV-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export async function createExamination(db: PrismaClient, input: z.infer<typeof examInput>) {
  const data = examInput.parse(input);
  for (let i = 0; i < 5; i++) {
    try {
      return await db.examination.create({ data: { code: newExamCode(), name: data.name, age: data.age, gender: data.gender, familyHistory: data.familyHistory } });
    } catch (e) {
      if (i === 4) throw e;
    }
  }
  throw new Error("unreachable");
}

export interface PlatePublic { code: string; role: string; options: string[]; seed: number }

export async function getFlow(db: PrismaClient, code: string) {
  const exam = await db.examination.findUnique({ where: { code }, include: { answers: { include: { plate: true } } } });
  if (!exam) return null;
  const kb = await loadKb(db);
  const answers: AnswerIn[] = exam.answers.map((a) => ({ plateCode: a.plate.code, answer: a.answer }));
  const step = nextStep(kb, answers);
  let plate: PlatePublic | null = null;
  if (exam.status === "IN_PROGRESS" && step.next) {
    const p = await db.plate.findUnique({ where: { code: step.next } });
    if (p) plate = { code: p.code, role: p.role, options: j<string[]>(p.options, []), seed: p.seed };
  }
  return { exam, plate, answered: step.answered, planned: step.planned, finished: exam.status !== "IN_PROGRESS" || step.next === null };
}

export async function submitAnswer(db: PrismaClient, code: string, plateCode: string, answer: string, responseMs: number) {
  const flow = await getFlow(db, code);
  if (!flow) throw new Error("Pemeriksaan tidak ditemukan");
  if (flow.exam.status !== "IN_PROGRESS") throw new Error("Pemeriksaan sudah selesai");
  if (!flow.plate || flow.plate.code !== plateCode) throw new Error("Urutan pelat tidak sesuai");
  if (!flow.plate.options.includes(answer)) throw new Error("Jawaban tidak valid");
  const plate = await db.plate.findUniqueOrThrow({ where: { code: plateCode }, include: { evidence: true } });
  const kbPlate = { code: plate.code, evidenceCode: plate.evidence.code, role: plate.role, normalAnswer: plate.normalAnswer, protanAnswer: plate.protanAnswer, deutanAnswer: plate.deutanAnswer, sortOrder: plate.sortOrder };
  const pattern = patternOf(kbPlate, answer);
  try {
    await db.answer.create({ data: { examId: flow.exam.id, plateId: plate.id, answer, pattern, correct: pattern === "NORMAL", responseMs: Math.max(0, Math.min(600000, Math.round(Number.isFinite(responseMs) ? responseMs : 0))) } });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new Error("Jawaban untuk pelat ini sudah tercatat");
    throw e;
  }
  const after = await getFlow(db, code);
  if (after && after.plate === null) {
    await finalizeExamination(db, code);
    return { done: true as const };
  }
  return { done: false as const };
}

export async function finalizeExamination(db: PrismaClient, code: string): Promise<InferenceResult> {
  const exam = await db.examination.findUniqueOrThrow({ where: { code }, include: { answers: { include: { plate: true } } } });
  const kb = await loadKb(db);
  const answers: AnswerIn[] = exam.answers.map((a) => ({ plateCode: a.plate.code, answer: a.answer }));
  // Hasil tidak boleh dihitung sebelum seluruh tahapan wajib selesai.
  if (exam.status === "IN_PROGRESS" && nextStep(kb, answers).next !== null) throw new Error("Pemeriksaan belum selesai");
  const result = runInference(kb, answers);
  const snapshot = {
    result,
    answers: exam.answers.map((a) => ({ plate: a.plate.code, role: a.plate.role, answer: a.answer, pattern: a.pattern, correct: a.correct, ms: a.responseMs })),
    knowledgeBase: { frame: kb.frame, evidences: kb.evidences.map((e) => ({ code: e.code, reliability: e.reliability, outcomes: e.outcomes })) },
  };
  await db.examination.update({
    where: { code },
    data: {
      status: result.valid ? "COMPLETED" : "INVALID", finishedAt: new Date(), conclusionCode: result.decision.code, conclusionText: result.decision.text,
      topBelief: result.decision.topBelief, resultJson: JSON.stringify(snapshot), engineVersion: ENGINE_VERSION,
    },
  });
  return result;
}

export interface Snapshot { result: InferenceResult; answers: { plate: string; role: string; answer: string; pattern: string; correct: boolean; ms: number }[]; knowledgeBase: unknown }
export async function getResult(db: PrismaClient, code: string) {
  const exam = await db.examination.findUnique({ where: { code } });
  if (!exam) return null;
  return { exam, snapshot: j<Snapshot | null>(exam.resultJson, null) };
}

export async function listExams(db: PrismaClient, opts: { q?: string; status?: string; skip?: number; take?: number } = {}) {
  const where = {
    ...(opts.q ? { OR: [{ name: { contains: opts.q } }, { code: { contains: opts.q.toUpperCase() } }] } : {}),
    ...(opts.status ? { status: opts.status } : {}),
  };
  const [rows, total] = await Promise.all([
    db.examination.findMany({ where, orderBy: { createdAt: "desc" }, skip: opts.skip ?? 0, take: opts.take ?? 20 }),
    db.examination.count({ where }),
  ]);
  return { rows, total };
}
export const deleteExamination = (db: PrismaClient, code: string) => db.examination.delete({ where: { code } });
export async function summariesByCodes(db: PrismaClient, codes: string[]) {
  return db.examination.findMany({ where: { code: { in: codes.slice(0, 50) } }, orderBy: { createdAt: "desc" }, select: { code: true, name: true, status: true, createdAt: true, conclusionText: true, topBelief: true } });
}
