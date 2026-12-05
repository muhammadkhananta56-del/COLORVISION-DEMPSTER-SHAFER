import { getDb } from "@/lib/db";
import { j } from "@/lib/service";
import { Flash } from "@/components/flash";
import { Notice, calibrationBadge } from "@/components/ui";
import { evidenceAction } from "../../actions";

export const metadata = { title: "Admin · Evidence" };
type Ev = { id?: number; code: string; name: string; description: string; kind: string; requires: string | null; sensitivity: number | null; specificity: number | null; accuracy: number | null; reliability: number; reliabilityMethod: string; calibration: string; referenceKeys: string[]; sortOrder: number; active: boolean };

function EvForm({ e, refs, idp }: { e: Ev; refs: { key: string }[]; idp: string }) {
  const n = (v: number | null) => (v == null ? "" : String(v));
  return (
    <form action={evidenceAction} className="p-4 grid gap-3 border-t border-line">
      {e.id && <input type="hidden" name="id" value={e.id} />}
      <div className="grid sm:grid-cols-[8rem_1fr_12rem] gap-3">
        <div><label className="label" htmlFor={`${idp}code`}>Kode</label><input id={`${idp}code`} name="code" defaultValue={e.code} className="field" required /></div>
        <div><label className="label" htmlFor={`${idp}name`}>Nama</label><input id={`${idp}name`} name="name" defaultValue={e.name} className="field" required /></div>
        <div><label className="label" htmlFor={`${idp}kind`}>Jenis</label><select id={`${idp}kind`} name="kind" defaultValue={e.kind} className="field"><option>SCREENING</option><option>CLASSIFICATION</option><option>CONTROL</option></select></div>
      </div>
      <div><label className="label" htmlFor={`${idp}desc`}>Deskripsi</label><textarea id={`${idp}desc`} name="description" defaultValue={e.description} className="field" rows={3} required /></div>
      <div className="grid sm:grid-cols-4 gap-3">
        <div><label className="label" htmlFor={`${idp}se`}>Sensitivitas (0–1)</label><input id={`${idp}se`} name="sensitivity" type="number" step="0.001" min="0" max="1" defaultValue={n(e.sensitivity)} className="field" /></div>
        <div><label className="label" htmlFor={`${idp}sp`}>Spesifisitas (0–1)</label><input id={`${idp}sp`} name="specificity" type="number" step="0.001" min="0" max="1" defaultValue={n(e.specificity)} className="field" /></div>
        <div><label className="label" htmlFor={`${idp}ac`}>Akurasi klasifikasi (0–1)</label><input id={`${idp}ac`} name="accuracy" type="number" step="0.001" min="0" max="1" defaultValue={n(e.accuracy)} className="field" /></div>
        <div><label className="label" htmlFor={`${idp}mr`}>Reliabilitas manual (0–1)</label><input id={`${idp}mr`} name="manualReliability" type="number" step="0.001" min="0" max="1" defaultValue={e.reliabilityMethod === "MANUAL" ? e.reliability : ""} className="field" /></div>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <div><label className="label" htmlFor={`${idp}rm`}>Metode reliabilitas</label><select id={`${idp}rm`} name="reliabilityMethod" defaultValue={e.reliabilityMethod} className="field"><option value="YOUDEN">YOUDEN: Se + Sp − 1</option><option value="ACCURACY">ACCURACY: 2×akurasi − 1</option><option value="MANUAL">MANUAL (nilai pakar)</option></select></div>
        <div><label className="label" htmlFor={`${idp}cal`}>Status kalibrasi</label><select id={`${idp}cal`} name="calibration" defaultValue={e.calibration} className="field"><option value="LITERATURE">LITERATURE</option><option value="PROVISIONAL">PROVISIONAL</option><option value="UNCALIBRATED">UNCALIBRATED</option></select></div>
        <div><label className="label" htmlFor={`${idp}rq`}>Prasyarat (mis. E1:POSITIVE)</label><input id={`${idp}rq`} name="requires" defaultValue={e.requires ?? ""} className="field num" /></div>
      </div>
      <fieldset><legend className="label">Referensi</legend><div className="flex flex-wrap gap-x-5 gap-y-1">{refs.map((r) => <label key={r.key} className="flex gap-2 items-center text-sm"><input type="checkbox" name="referenceKeys" value={r.key} defaultChecked={e.referenceKeys.includes(r.key)} className="size-4 accent-cyan-700" />{r.key}</label>)}</div></fieldset>
      <div className="flex flex-wrap gap-4 items-end"><div><label className="label" htmlFor={`${idp}so`}>Urutan</label><input id={`${idp}so`} name="sortOrder" type="number" defaultValue={e.sortOrder} className="field !w-28" /></div>
        <label className="flex gap-2 items-center"><input type="checkbox" name="active" defaultChecked={e.active} className="size-5 accent-cyan-700" /> Aktif</label>
        <button name="intent" value="save" className="btn btn-dark">Simpan</button>{e.id && <button name="intent" value="delete" className="btn btn-ghost !text-bad !border-bad">Hapus</button>}</div>
    </form>
  );
}

export default async function EvidencePage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const db = getDb();
  const [evs, refs] = await Promise.all([db.evidence.findMany({ orderBy: { sortOrder: "asc" } }), db.reference.findMany({ select: { key: true } })]);
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Evidence / gejala</h1>
      <p className="text-muted mb-2">Reliabilitas dihitung otomatis di server dari data uji diagnostik; nilai tidak diketik langsung kecuali metode MANUAL (nilai pakar, wajib berstatus PROVISIONAL/LITERATURE dengan referensi).</p>
      <Notice tone="warn"><p>Status LITERATURE mewajibkan minimal satu referensi. Menghapus evidence ikut menghapus aturan dan pelatnya.</p></Notice>
      <Flash sp={searchParams} />
      <div className="space-y-3 my-4">
        {evs.map((e) => (
          <details key={e.id} className="border border-line rounded-lg"><summary className="px-4 py-3 cursor-pointer font-semibold flex flex-wrap gap-2 items-center"><span className="num">{e.code}</span> {e.name} <span className="num text-muted font-normal">r = {e.reliability}</span> {calibrationBadge(e.calibration)}</summary>
            <EvForm idp={`e${e.id}`} refs={refs} e={{ ...e, referenceKeys: j<string[]>(e.referenceKeys, []) }} /></details>
        ))}
      </div>
      <h2 className="text-xl font-bold mb-2">Tambah evidence</h2>
      <details className="border border-line rounded-lg"><summary className="px-4 py-3 cursor-pointer font-semibold">Form evidence baru</summary>
        <EvForm idp="new" refs={refs} e={{ code: "", name: "", description: "", kind: "SCREENING", requires: null, sensitivity: null, specificity: null, accuracy: null, reliability: 0, reliabilityMethod: "YOUDEN", calibration: "PROVISIONAL", referenceKeys: [], sortOrder: 9, active: true }} /></details>
    </div>
  );
}
