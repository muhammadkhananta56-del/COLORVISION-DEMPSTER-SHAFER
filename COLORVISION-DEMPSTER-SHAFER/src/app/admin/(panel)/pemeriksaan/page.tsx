import Link from "next/link";
import { getDb } from "@/lib/db";
import { listExams } from "@/lib/service";
import { Flash } from "@/components/flash";
import { examAction } from "../../actions";

export const metadata = { title: "Admin · Pemeriksaan" };
const PAGE = 15;
export default async function Pemeriksaan({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; q?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total } = await listExams(getDb(), { q: sp.q, status: sp.status || undefined, skip: (page - 1) * PAGE, take: PAGE });
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => `?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(p) })}`;
  return (
    <div>
      <h1 className="text-3xl font-bold mb-4">Manajemen pemeriksaan</h1>
      <Flash sp={searchParams} />
      <form className="flex flex-wrap gap-2 my-4"><label className="sr-only" htmlFor="q">Cari</label><input id="q" name="q" defaultValue={sp.q} placeholder="Nama atau kode" className="field !w-64" />
        <label className="sr-only" htmlFor="st">Status</label><select id="st" name="status" defaultValue={sp.status ?? ""} className="field !w-48"><option value="">Semua status</option><option>IN_PROGRESS</option><option>COMPLETED</option><option>INVALID</option></select><button className="btn btn-dark">Filter</button></form>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Kode</th><th>Nama</th><th>Umur</th><th>Status</th><th>Kesimpulan</th><th>Bel</th><th><span className="sr-only">Aksi</span></th></tr></thead><tbody>
        {rows.length === 0 && <tr><td colSpan={7} className="text-muted">Tidak ada data.</td></tr>}
        {rows.map((r) => <tr key={r.code}><td><Link className="num text-cyan-800 underline" href={`/admin/pemeriksaan/${r.code}`}>{r.code}</Link></td><td>{r.name}</td><td>{r.age}</td><td>{r.status}</td><td>{r.conclusionText ?? "—"}</td><td className="num">{r.topBelief?.toFixed(3) ?? "—"}</td>
          <td><form action={examAction}><input type="hidden" name="code" value={r.code} /><button name="intent" value="delete" className="text-bad underline font-semibold" aria-label={`Hapus ${r.code}`}>Hapus</button></form></td></tr>)}</tbody></table></div>
      <div className="flex items-center gap-3 mt-4 text-sm"><span>Halaman {page} dari {pages} · {total} data</span>{page > 1 && <Link className="btn btn-ghost !min-h-9" href={qs(page - 1)}>Sebelumnya</Link>}{page < pages && <Link className="btn btn-ghost !min-h-9" href={qs(page + 1)}>Berikutnya</Link>}</div>
    </div>
  );
}
