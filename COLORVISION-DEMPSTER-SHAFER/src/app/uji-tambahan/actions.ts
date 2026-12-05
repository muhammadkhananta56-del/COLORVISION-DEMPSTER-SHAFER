"use server";
import { fmScore, lanternScore, readChallenge } from "@/lib/extra-tests";

export async function scoreFmAction(token: string, ids: string[]) {
  try { return { ok: true as const, ...fmScore(await readChallenge(token, "fm"), ids) }; }
  catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Terjadi kesalahan" }; }
}
export async function scoreLanternAction(token: string, answers: string[]) {
  try { return { ok: true as const, ...lanternScore(await readChallenge(token, "ln"), answers) }; }
  catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : "Terjadi kesalahan" }; }
}
