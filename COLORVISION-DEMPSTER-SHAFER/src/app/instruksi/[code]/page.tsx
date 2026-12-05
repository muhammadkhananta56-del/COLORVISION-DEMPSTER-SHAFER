import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getFlow } from "@/lib/service";
import { RememberExam } from "@/components/client";
import { Container, Notice, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";
export default async function Instruksi({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const flow = await getFlow(getDb(), code);
  if (!flow) notFound();
  if (flow.exam.status !== "IN_PROGRESS") redirect(`/hasil/${code}`);
  return (
    <>
      <RememberExam code={code} />
      <PageHead kicker="Langkah 2 dari 3" title="Instruksi pemeriksaan">Kode pemeriksaan Anda: <span className="num font-bold text-navy-900">{code}</span>. Simpan kode ini untuk membuka hasil kembali.</PageHead>
      <Container className="prose-cv">
        <ol className="list-decimal pl-6 space-y-2 mb-6 max-w-2xl"><li>Setiap layar menampilkan satu lingkaran titik-titik berwarna.</li><li>Pilih angka yang Anda lihat. Bila tidak ada angka yang terlihat, pilih <strong>“Tidak ada angka / tidak yakin”</strong>.</li><li>Jangan menebak berlebihan, dan jangan mendekatkan wajah ke layar.</li><li>Tes dapat berjalan 17 pelat (bila skrining lulus) hingga 21 pelat.</li></ol>
        <Notice tone="warn" title="Periksa sebelum mulai"><p>Matikan filter cahaya biru/mode malam, atur kecerahan layar, dan pastikan tidak ada pantulan cahaya. Pemeriksaan di layar tidak dikalibrasi sehingga hanya bersifat skrining awal.</p></Notice>
        <Link href={`/tes/${code}`} className="btn btn-primary no-underline">Saya siap, mulai tes</Link>
      </Container>
    </>
  );
}
