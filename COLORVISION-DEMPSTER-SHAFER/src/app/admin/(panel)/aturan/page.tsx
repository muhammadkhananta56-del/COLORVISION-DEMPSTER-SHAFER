import { getDb } from "@/lib/db";
import { j } from "@/lib/service";
import { Flash } from "@/components/flash";
import { Notice } from "@/components/ui";
import { outcomeAction } from "../../actions";

export const metadata = { title: "Admin · Aturan & bobot" };
type O = { id?: number; evidenceId: number; code: string; label: string; description: string; minErrors: number | null; maxErrors: number | null; focalSet: string[]; weight: number; sortOrder: number };

function OutForm({ o, cats, idp }: { o: O; cats: string[]; idp: string }) {
  return (
    <form action={outcomeAction} className="p-4 grid gap-3 border-t border-line">
      {o.id && <input type="hidden" name="id" value={o.id} />}<input type="hidden" name="evidenceId" value={o.evidenceId} />
      <div className="grid sm:grid-cols-[14rem_1fr] gap-3"><div><label className="label" htmlFor={`${idp}c`}>Kode aturan</label><input id={`${idp}c`} name="code" defaultValue={o.code} className="field num" required /></div><div><label className="label" htmlFor={`${idp}l`}>Label</label><input id={`${idp}l`} name="label" defaultValue={o.label} className="field" required /></div></div>
      <div><label className="label" htmlFor={`${idp}d`}>Deskripsi</label><input id={`${idp}d`} name="description" defaultValue={o.description} className="field" /></div>
      <div className="grid sm:grid-cols-4 gap-3">
        <div><label className="label" htmlFor={`${idp}mn`}>Kesalahan min</label><input id={`${idp}mn`} name="minErrors" type="number" min="0" defaultValue={o.minErrors ?? ""} className="field" /></div>
        <div><label className="label" htmlFor={`${idp}mx`}>Kesalahan maks</label><input id={`${idp}mx`} name="maxErrors" type="number" min="0" defaultValue={o.maxErrors ?? ""} className="field" /></div>
        <div><label className="label" htmlFor={`${idp}w`}>Bobot w (0–1)</label><input id={`${idp}w`} name="weight" type="number" step="0.01" min="0" max="1" defaultValue={o.weight} className="field" required /></div>
        <div><label className="label" htmlFor={`${idp}s`}>Urutan</label><input id={`${idp}s`} name="sortOrder" type="number" defaultValue={o.sortOrder} className="field" /></div>
      </div>
      <fieldset><legend className="label">Himpunan fokal (m = r × w)</legend><div className="flex flex-wrap gap-x-5 gap-y-1">{[...cats, "*"].map((c) => <label key={c} className="flex gap-2 items-center"><input type="checkbox" name="focalSet" value={c} defaultChecked={o.focalSet.includes(c)} className="size-4 accent-cyan-700" /><span className="num">{c === "*" ? "Θ (seluruh frame / vakum)" : c}</span></label>)}</div></fieldset>
      <div className="flex gap-3"><button name="intent" value="save" className="btn btn-dark">Simpan</button>{o.id && <button name="intent" value="delete" className="btn btn-ghost !text-bad !border-bad">Hapus</button>}</div>
    </form>
  );
}

export default async function Aturan({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const db = getDb();
  const [evs, cats] = await Promise.all([db.evidence.findMany({ where: { kind: { not: "CONTROL" } }, orderBy: { sortOrder: "asc" }, include: { outcomes: { orderBy: { sortOrder: "asc" } } } }), db.category.findMany({ select: { code: true }, orderBy: { sortOrder: "asc" } })]);
  const codes = cats.map((c) => c.code);
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Aturan dan bobot</h1>
      <p className="text-muted mb-2">Setiap aturan memetakan hasil evidence ke himpunan fokal. Massa himpunan fokal = reliabilitas evidence × bobot; sisanya ke Θ. Bobot 0 berarti aturan tidak memberi informasi.</p>
      <Notice tone="info"><p>Untuk evidence SCREENING, isi batas kesalahan min/maks. Untuk CLASSIFICATION, kode aturan baku: PROTAN_PATTERN, DEUTAN_PATTERN, NORMAL_PATTERN, INCONCLUSIVE.</p></Notice>
      <Flash sp={searchParams} />
      {evs.map((e) => (
        <section key={e.id} className="my-6"><h2 className="text-xl font-bold mb-2"><span className="num">{e.code}</span> · {e.name} <span className="num text-muted text-base">(r = {e.reliability})</span></h2>
          <div className="space-y-3">{e.outcomes.map((o) => <details key={o.id} className="border border-line rounded-lg"><summary className="px-4 py-3 cursor-pointer"><b className="num">{o.code}</b> · {o.label} → <span className="num">{j<string[]>(o.focalSet, []).join(",")}</span> × w={o.weight}</summary><OutForm idp={`o${o.id}`} cats={codes} o={{ ...o, focalSet: j<string[]>(o.focalSet, []) }} /></details>)}
            <details className="border border-dashed border-line rounded-lg"><summary className="px-4 py-3 cursor-pointer text-cyan-800 font-semibold">+ Tambah aturan untuk {e.code}</summary><OutForm idp={`n${e.id}`} cats={codes} o={{ evidenceId: e.id, code: "", label: "", description: "", minErrors: null, maxErrors: null, focalSet: [], weight: 1, sortOrder: 9 }} /></details></div></section>
      ))}
    </div>
  );
}
