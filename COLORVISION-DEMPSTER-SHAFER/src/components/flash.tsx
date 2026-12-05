import { Notice } from "./ui";
export async function Flash({ sp }: { sp: Promise<{ ok?: string; err?: string }> }) {
  const { ok, err } = await sp;
  if (err) return <Notice tone="bad" title="Gagal"><p>{err}</p></Notice>;
  if (ok) return <Notice tone="ok"><p>{ok}</p></Notice>;
  return null;
}
