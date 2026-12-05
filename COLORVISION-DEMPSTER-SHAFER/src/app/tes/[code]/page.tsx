import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getFlow } from "@/lib/service";
import { TestRunner } from "@/components/client";
import { Container } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tes berlangsung" };
export default async function Tes({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const flow = await getFlow(getDb(), code);
  if (!flow) notFound();
  if (!flow.plate) redirect(flow.exam.status === "IN_PROGRESS" ? `/analisis/${code}` : `/hasil/${code}`);
  return <Container><TestRunner key={flow.plate.code} code={code} initial={flow.plate} answered={flow.answered} planned={flow.planned} /></Container>;
}
