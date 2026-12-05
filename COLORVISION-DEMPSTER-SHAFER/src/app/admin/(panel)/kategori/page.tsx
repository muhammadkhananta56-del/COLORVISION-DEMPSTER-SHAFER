import { getDb } from "@/lib/db";
import { Flash } from "@/components/flash";
import { Notice } from "@/components/ui";
import { categoryAction } from "../../actions";

export const metadata = { title: "Admin · Kategori" };
export default async function Kategori({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const cats = await getDb().category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Kategori (frame of discernment Θ)</h1>
      <p className="text-muted mb-2">Anggota Θ harus saling lepas dan lengkap untuk lingkup pemeriksaan. Kode dipakai pada himpunan fokal aturan.</p>
      <Notice tone="warn"><p>Menambah kategori baru (mis. Tritan) hanya berguna bila ada evidence dengan reliabilitas bersumber yang mendukungnya; bila tidak, massa jatuh ke Θ.</p></Notice>
      <Flash sp={searchParams} />
      <div className="space-y-3 my-4">
        {cats.map((c) => (
          <details key={c.id} className="border border-line rounded-lg"><summary className="px-4 py-3 cursor-pointer font-semibold"><span className="num">{c.code}</span> · {c.name} {!c.active && <span className="text-muted">(nonaktif)</span>}</summary>
            <form action={categoryAction} className="p-4 grid gap-3 border-t border-line"><input type="hidden" name="id" value={c.id} />
              <div className="grid sm:grid-cols-[8rem_1fr] gap-3"><div><label className="label" htmlFor={`c${c.id}code`}>Kode</label><input id={`c${c.id}code`} name="code" defaultValue={c.code} className="field" required /></div><div><label className="label" htmlFor={`c${c.id}n`}>Nama</label><input id={`c${c.id}n`} name="name" defaultValue={c.name} className="field" required /></div></div>
              <div><label className="label" htmlFor={`c${c.id}d`}>Deskripsi</label><textarea id={`c${c.id}d`} name="description" defaultValue={c.description} className="field" rows={3} required /></div>
              <div className="flex flex-wrap gap-4 items-end"><div><label className="label" htmlFor={`c${c.id}o`}>Urutan</label><input id={`c${c.id}o`} name="sortOrder" type="number" defaultValue={c.sortOrder} className="field !w-28" /></div><label className="flex gap-2 items-center"><input type="checkbox" name="active" defaultChecked={c.active} className="size-5 accent-cyan-700" /> Aktif</label>
                <button name="intent" value="save" className="btn btn-dark">Simpan</button><button name="intent" value="delete" className="btn btn-ghost !text-bad !border-bad">Hapus</button></div></form></details>
        ))}
      </div>
      <h2 className="text-xl font-bold mb-2">Tambah kategori</h2>
      <form action={categoryAction} className="grid gap-3 border border-line rounded-lg p-4"><div className="grid sm:grid-cols-[8rem_1fr] gap-3"><div><label className="label" htmlFor="ncode">Kode</label><input id="ncode" name="code" className="field" required /></div><div><label className="label" htmlFor="nname">Nama</label><input id="nname" name="name" className="field" required /></div></div>
        <div><label className="label" htmlFor="ndesc">Deskripsi</label><textarea id="ndesc" name="description" className="field" rows={2} required /></div><input type="hidden" name="active" value="on" /><div><button name="intent" value="save" className="btn btn-primary">Tambah</button></div></form>
    </div>
  );
}
