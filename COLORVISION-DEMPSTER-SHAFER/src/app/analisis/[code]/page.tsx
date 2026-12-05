import { notFound, redirect } from "next/navigation";
import { loadResult } from "@/lib/pageData";
import { Analyzer } from "@/components/client";
import { Container, PageHead } from "@/components/ui";
import { finalizeExamination, getFlow } from "@/lib/service";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analisis" };
export default async function Analisis({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let data = await loadResult(code);
  if (!data) notFound();
  if (!data.snapshot) {
    const flow = await getFlow(getDb(), code);
    if (flow?.plate) redirect(`/tes/${code}`); // masih ada pelat wajib: jangan finalisasi dini
    await finalizeExamination(getDb(), code);
    data = (await loadResult(code))!;
  }
  const r = data.snapshot!.result;
  const steps = [
    { title: "Membaca jawaban", detail: `${data.snapshot!.answers.length} pelat dijawab.` },
    { title: "Menentukan hasil tiap evidence", detail: r.evaluations.filter((e) => e.complete).map((e) => `${e.code}: ${e.outcomeLabel ?? "—"}`).join(" · ") || "Belum ada evidence lengkap." },
    { title: "Menetapkan BPA (mass function)", detail: r.used.map((u) => `${u.code}: m(${u.focalLabel}) = ${Math.round(u.focalMass * 1e4) / 1e4}`).join(" · ") || "—" },
    { title: "Kombinasi Dempster dan faktor konflik", detail: r.steps.length ? r.steps.map((s) => `K = ${Math.round(s.K * 1e4) / 1e4}`).join(" · ") : "Satu evidence: tidak ada kombinasi." },
    { title: "Belief, Plausibility, dan keputusan", detail: r.decision.rule },
  ];
  return (<><PageHead kicker="Langkah 3 dari 3" title="Menganalisis jawaban Anda">Sistem menghitung secara transparan; setiap langkah dapat dilihat di detail perhitungan.</PageHead><Container><Analyzer code={code} steps={steps} /></Container></>);
}
