"use server";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { SESSION_COOKIE, checkRate, clearFailures, recordFailure, signSession, verifyLogin } from "@/lib/auth";
import { requireAdmin } from "@/lib/session";
import { deleteCategory, deleteEvidence, deleteOutcome, saveCategory, saveEvidence, saveOutcome, savePlate, saveSettings } from "@/lib/admin-service";
import { deleteExamination, finalizeExamination } from "@/lib/service";
import { ZodError } from "zod";

const msg = (e: unknown) => (e instanceof ZodError ? e.issues.map((i) => i.message).join("; ") : e instanceof Error ? e.message : "Terjadi kesalahan");
function done(path: string, ok?: string, err?: string): never {
  const q = new URLSearchParams();
  if (ok) q.set("ok", ok);
  if (err) q.set("err", err);
  redirect(`${path}?${q.toString()}`);
}
async function run(path: string, okText: string, fn: () => Promise<unknown>): Promise<never> {
  await requireAdmin();
  try { await fn(); } catch (e) { return done(path, undefined, msg(e)); }
  return done(path, okText);
}
const s = (f: FormData, k: string) => String(f.get(k) ?? "");
const bool = (f: FormData, k: string) => f.get(k) === "on";
const id = (f: FormData) => (f.get("id") ? Number(f.get("id")) : undefined);

export async function loginAction(form: FormData) {
  const username = s(form, "username").trim(), password = s(form, "password");
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = `${ip}|${username.toLowerCase()}`;
  if (!checkRate(key)) return done("/admin/login", undefined, "Terlalu banyak percobaan gagal. Coba lagi dalam 10 menit.");
  const admin = await verifyLogin(getDb(), username, password);
  if (!admin) { recordFailure(key); return done("/admin/login", undefined, "Nama pengguna atau kata sandi salah."); }
  clearFailures(key);
  (await cookies()).set(SESSION_COOKIE, await signSession(admin.id, admin.username), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: 60 * 60 * 8 });
  redirect("/admin");
}
export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function categoryAction(f: FormData) {
  const intent = s(f, "intent");
  return run("/admin/kategori", intent === "delete" ? "Kategori dihapus." : "Kategori disimpan.", () =>
    intent === "delete" ? deleteCategory(getDb(), id(f)!) : saveCategory(getDb(), { code: s(f, "code"), name: s(f, "name"), description: s(f, "description"), sortOrder: s(f, "sortOrder") || 0, active: bool(f, "active") }, id(f)));
}
export async function evidenceAction(f: FormData) {
  const intent = s(f, "intent");
  return run("/admin/evidence", intent === "delete" ? "Evidence dihapus." : "Evidence disimpan; reliabilitas dihitung ulang.", () =>
    intent === "delete" ? deleteEvidence(getDb(), id(f)!) : saveEvidence(getDb(), {
      code: s(f, "code"), name: s(f, "name"), description: s(f, "description"), kind: s(f, "kind"), requires: s(f, "requires"),
      sensitivity: s(f, "sensitivity"), specificity: s(f, "specificity"), accuracy: s(f, "accuracy"), manualReliability: s(f, "manualReliability"),
      reliabilityMethod: s(f, "reliabilityMethod"), calibration: s(f, "calibration"), referenceKeys: f.getAll("referenceKeys").map(String), sortOrder: s(f, "sortOrder") || 0, active: bool(f, "active"),
    }, id(f)));
}
export async function outcomeAction(f: FormData) {
  const intent = s(f, "intent");
  return run("/admin/aturan", intent === "delete" ? "Aturan dihapus." : "Aturan disimpan.", () =>
    intent === "delete" ? deleteOutcome(getDb(), id(f)!) : saveOutcome(getDb(), {
      evidenceId: s(f, "evidenceId"), code: s(f, "code"), label: s(f, "label"), description: s(f, "description"), minErrors: s(f, "minErrors"), maxErrors: s(f, "maxErrors"),
      focalSet: f.getAll("focalSet").map(String), weight: s(f, "weight"), sortOrder: s(f, "sortOrder") || 0,
    }, id(f)));
}
export async function plateAction(f: FormData) {
  return run("/admin/pelat", "Pelat diperbarui.", () => savePlate(getDb(), id(f)!, { active: bool(f, "active"), normalAnswer: s(f, "normalAnswer"), options: s(f, "options").split(",").map((x) => x.trim()).filter(Boolean) }));
}
export async function settingsAction(f: FormData) {
  return run("/admin/pengaturan", "Ambang keputusan disimpan.", () => saveSettings(getDb(), { bel_strong: Number(s(f, "bel_strong")), bel_moderate: Number(s(f, "bel_moderate")) }));
}
export async function passwordAction(f: FormData) {
  const a = await requireAdmin();
  const cur = s(f, "current"), next = s(f, "next");
  if (next.length < 10) return done("/admin/pengaturan", undefined, "Kata sandi baru minimal 10 karakter.");
  if (!(await verifyLogin(getDb(), a.username, cur))) return done("/admin/pengaturan", undefined, "Kata sandi saat ini salah.");
  await getDb().admin.update({ where: { id: a.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  return done("/admin/pengaturan", "Kata sandi diganti.");
}
export async function examAction(f: FormData) {
  const intent = s(f, "intent"), code = s(f, "code");
  if (intent === "delete") return run("/admin/pemeriksaan", "Pemeriksaan dihapus.", () => deleteExamination(getDb(), code));
  return run(`/admin/pemeriksaan/${code}`, "Dihitung ulang dengan knowledge base terkini.", () => finalizeExamination(getDb(), code));
}
