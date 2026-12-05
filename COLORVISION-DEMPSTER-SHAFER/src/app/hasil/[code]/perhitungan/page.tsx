import Link from "next/link";
import { notFound } from "next/navigation";
import { loadResult } from "@/lib/pageData";
import { DsDetail } from "@/components/ds-detail";
import { PrintButton } from "@/components/client";
import { Container, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail perhitungan Dempster-Shafer" };

export default async function Perhitungan({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = await loadResult(code);
  if (!data) notFound();
  return (
    <>
      <PageHead kicker={`Pemeriksaan ${code}`} title="Detail perhitungan Dempster-Shafer">Snapshot perhitungan saat pemeriksaan selesai. Perubahan knowledge base setelahnya tidak mengubah halaman ini.</PageHead>
      <Container>
        {data.snapshot ? <DsDetail r={data.snapshot.result} refs={data.refs} /> : <p>Pemeriksaan belum selesai.</p>}
        <div className="flex gap-3 mt-10 no-print"><Link href={`/hasil/${code}`} className="btn btn-ghost">Kembali ke hasil</Link><PrintButton /></div>
      </Container>
    </>
  );
}
