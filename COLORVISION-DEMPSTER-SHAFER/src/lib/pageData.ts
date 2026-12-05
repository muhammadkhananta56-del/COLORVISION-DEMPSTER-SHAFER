import { getDb } from "./db";
import { getResult } from "./service";

export async function loadRefs(): Promise<Record<string, string>> {
  const refs = await getDb().reference.findMany();
  return Object.fromEntries(refs.map((r) => [r.key, r.citation.split(". ").slice(0, 2).join(". ")]));
}
export async function loadResult(code: string) {
  const r = await getResult(getDb(), code);
  if (!r) return null;
  return { ...r, refs: await loadRefs() };
}
