import type { Metadata } from "next";
import { StartForm } from "@/components/client";
import { Container, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Mulai pemeriksaan" };
export default function Mulai() {
  return (<><PageHead kicker="Langkah 1 dari 3" title="Data pemeriksaan">Data hanya dipakai untuk identitas hasil dan riwayat. Nama boleh berupa inisial.</PageHead><Container><StartForm /></Container></>);
}
