"use server";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { createExamination, examInput, getFlow, submitAnswer, summariesByCodes, type PlatePublic } from "@/lib/service";

export interface StartState { errors?: Record<string, string>; values?: Record<string, string> }

export async function startExam(_prev: StartState, form: FormData): Promise<StartState> {
  const raw = Object.fromEntries(["name", "age", "gender", "familyHistory", "consent"].map((k) => [k, String(form.get(k) ?? "")]));
  const parsed = examInput.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ||= i.message;
    return { errors, values: raw };
  }
  const exam = await createExamination(getDb(), parsed.data);
  redirect(`/instruksi/${exam.code}`);
}

export type AnswerState = { error: string } | { done: true } | { done: false; plate: PlatePublic; answered: number; planned: number };
export async function answerAction(code: string, plateCode: string, answer: string, ms: number): Promise<AnswerState> {
  const db = getDb();
  try {
    const r = await submitAnswer(db, String(code), String(plateCode), String(answer), Number(ms) || 0);
    if (r.done) return { done: true };
    const f = await getFlow(db, code);
    if (!f?.plate) return { done: true };
    return { done: false, plate: f.plate, answered: f.answered, planned: f.planned };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan" };
  }
}

export async function summariesAction(codes: string[]) {
  const safe = (Array.isArray(codes) ? codes : []).filter((c) => /^CV-[A-Z0-9]{8}$/.test(c));
  const rows = await summariesByCodes(getDb(), safe);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
