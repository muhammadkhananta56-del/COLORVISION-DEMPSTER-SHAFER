import { getDb } from "@/lib/db";
import { j } from "@/lib/service";
import { Flash } from "@/components/flash";
import { PlateImg } from "@/components/plate-img";
import { Badge } from "@/components/ui";
import { plateAction } from "../../actions";

export const metadata = { title: "Admin · Pelat" };
export default async function Pelat({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const plates = await getDb().plate.findMany({ orderBy: { sortOrder: "asc" }, include: { evidence: true } });
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Pelat uji</h1>
      <p className="text-muted mb-4">Pelat dibangkitkan prosedural dari seed dan palet yang diverifikasi simulasi (lihat halaman Validasi). Admin dapat menonaktifkan pelat atau menyunting jawaban/pilihan. Mengubah jumlah pelat skrining mengubah makna kriteria ≥3 kesalahan (Birch 2010 memakai 16 pelat).</p>
      <Flash sp={searchParams} />
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">
        {plates.map((p) => (
          <form key={p.id} action={plateAction} className="border border-line rounded-lg p-3 grid gap-2"><input type="hidden" name="id" value={p.id} />
            <div className="flex justify-between"><b className="num">{p.code}</b><span className="flex gap-1"><Badge tone="cyan">{p.role}</Badge><Badge>{p.evidence.code}</Badge></span></div>
            <PlateImg code={p.code} size={140} className="mx-auto" />
            <label className="label !mb-0" htmlFor={`n${p.id}`}>Jawaban normal</label><input id={`n${p.id}`} name="normalAnswer" defaultValue={p.normalAnswer} className="field num" />
            <label className="label !mb-0" htmlFor={`o${p.id}`}>Pilihan (pisah koma)</label><input id={`o${p.id}`} name="options" defaultValue={j<string[]>(p.options, []).join(",")} className="field num" />
            <label className="flex gap-2 items-center"><input type="checkbox" name="active" defaultChecked={p.active} className="size-5 accent-cyan-700" /> Aktif</label>
            <button className="btn btn-dark">Simpan</button></form>
        ))}
      </div>
    </div>
  );
}
