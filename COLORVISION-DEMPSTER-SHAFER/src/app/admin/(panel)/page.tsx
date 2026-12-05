import Link from "next/link";
import { getDb } from "@/lib/db";
import { Container } from "@/components/ui";

export const metadata = { title: "Dashboard admin" };
export default async function Dashboard() {
  const db = getDb();
  const [total, byStatus, byConc, avg, recent, cats, evs, plates] = await Promise.all([
    db.examination.count(), db.examination.groupBy({ by: ["status"], _count: true }), db.examination.groupBy({ by: ["conclusionCode"], _count: true, where: { conclusionCode: { not: null } } }),
    db.examination.aggregate({ _avg: { topBelief: true }, where: { status: "COMPLETED" } }), db.examination.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.category.count(), db.evidence.count({ where: { kind: { not: "CONTROL" } } }), db.plate.count(),
  ]);
  const stat = [["Total pemeriksaan", total], ["Kategori", cats], ["Evidence", evs], ["Pelat", plates], ["Rata-rata Bel teratas", (avg._avg.topBelief ?? 0).toFixed(3)]];
  return (
    <Container className="!p-0">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">{stat.map(([k, v]) => <div key={String(k)} className="border border-line rounded-lg p-4"><p className="text-sm text-muted">{k}</p><p className="text-2xl font-display font-bold num">{v}</p></div>)}</div>
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div><h2 className="text-lg font-bold mb-2">Status</h2><div className="table-wrap"><table className="tbl"><tbody>{byStatus.length ? byStatus.map((x) => <tr key={x.status}><td>{x.status}</td><td className="num">{x._count}</td></tr>) : <tr><td className="text-muted">Belum ada data</td></tr>}</tbody></table></div></div>
        <div><h2 className="text-lg font-bold mb-2">Sebaran kesimpulan</h2><div className="table-wrap"><table className="tbl"><tbody>{byConc.length ? byConc.map((x) => <tr key={x.conclusionCode}><td>{x.conclusionCode}</td><td className="num">{x._count}</td></tr>) : <tr><td className="text-muted">Belum ada data</td></tr>}</tbody></table></div></div>
      </div>
      <h2 className="text-lg font-bold mb-2">Pemeriksaan terbaru</h2>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Kode</th><th>Nama</th><th>Status</th><th>Kesimpulan</th></tr></thead><tbody>
        {recent.map((r) => <tr key={r.code}><td><Link className="text-cyan-800 underline num" href={`/admin/pemeriksaan/${r.code}`}>{r.code}</Link></td><td>{r.name}</td><td>{r.status}</td><td>{r.conclusionText ?? "—"}</td></tr>)}</tbody></table></div>
    </Container>
  );
}
