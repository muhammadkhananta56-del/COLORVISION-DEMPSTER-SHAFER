import { getDb } from "@/lib/db";
import { Flash } from "@/components/flash";
import { Notice } from "@/components/ui";
import { passwordAction, settingsAction } from "../../actions";

export const metadata = { title: "Admin · Pengaturan" };
export default async function Pengaturan({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const st = Object.fromEntries((await getDb().setting.findMany()).map((s) => [s.key, s]));
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold mb-4">Pengaturan</h1>
      <Flash sp={searchParams} />
      <h2 className="text-xl font-bold mt-4 mb-2">Ambang keputusan</h2>
      <Notice tone="warn"><p>{st.bel_strong?.description} Ubah hanya atas kesepakatan pakar dan catat alasannya pada laporan.</p></Notice>
      <form action={settingsAction} className="grid gap-3"><div><label className="label" htmlFor="bs">Ambang “kuat” — Bel ≥</label><input id="bs" name="bel_strong" type="number" step="0.01" min="0" max="1" defaultValue={st.bel_strong?.value} className="field" /></div>
        <div><label className="label" htmlFor="bm">Ambang “sedang” — Bel ≥</label><input id="bm" name="bel_moderate" type="number" step="0.01" min="0" max="1" defaultValue={st.bel_moderate?.value} className="field" /></div><div><button className="btn btn-dark">Simpan</button></div></form>
      <h2 className="text-xl font-bold mt-10 mb-2">Ganti kata sandi</h2>
      <form action={passwordAction} className="grid gap-3"><div><label className="label" htmlFor="cur">Kata sandi saat ini</label><input id="cur" name="current" type="password" autoComplete="current-password" className="field" required /></div>
        <div><label className="label" htmlFor="nx">Kata sandi baru (min. 10 karakter)</label><input id="nx" name="next" type="password" autoComplete="new-password" className="field" minLength={10} required /></div><div><button className="btn btn-dark">Ganti</button></div></form>
    </div>
  );
}
