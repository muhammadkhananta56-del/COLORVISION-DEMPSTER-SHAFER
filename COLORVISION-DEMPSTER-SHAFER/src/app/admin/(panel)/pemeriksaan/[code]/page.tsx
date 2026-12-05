import Link from "next/link";
import { notFound } from "next/navigation";
import { loadResult } from "@/lib/pageData";
import { Flash } from "@/components/flash";
import { examAction } from "../../../actions";

export default async function Detail({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { code } = await params;
  const d = await loadResult(code);
  if (!d) notFound();
  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Pemeriksaan <span className="num">{code}</span></h1>
      <Flash sp={searchParams} />
      <dl className="grid sm:grid-cols-4 gap-4 my-4 text-sm">{[["Nama", d.exam.name], ["Umur", d.exam.age], ["Jenis kelamin", d.exam.gender], ["Riwayat keluarga", d.exam.familyHistory], ["Status", d.exam.status], ["Kesimpulan", d.exam.conclusionText ?? "—"], ["Belief teratas", d.exam.topBelief?.toFixed(4) ?? "—"], ["Mesin", d.exam.engineVersion ?? "—"]].map(([k, v]) => <div key={String(k)}><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
      {d.snapshot && <div className="table-wrap my-4"><table className="tbl"><thead><tr><th>Pelat</th><th>Peran</th><th>Jawaban</th><th>Pola</th><th>ms</th></tr></thead><tbody>{d.snapshot.answers.map((a) => <tr key={a.plate} className={a.correct ? "" : "hl"}><td className="num">{a.plate}</td><td>{a.role}</td><td className="num">{a.answer}</td><td>{a.pattern}</td><td className="num">{a.ms}</td></tr>)}</tbody></table></div>}
      <div className="flex flex-wrap gap-3"><Link href={`/hasil/${code}/perhitungan`} className="btn btn-primary">Detail Dempster-Shafer</Link><Link href={`/hasil/${code}`} className="btn btn-ghost">Halaman hasil</Link>
        <form action={examAction}><input type="hidden" name="code" value={code} /><button name="intent" value="recompute" className="btn btn-ghost">Hitung ulang (KB terkini)</button></form>
        <form action={examAction}><input type="hidden" name="code" value={code} /><button name="intent" value="delete" className="btn btn-ghost !text-bad !border-bad">Hapus</button></form></div>
    </div>
  );
}
