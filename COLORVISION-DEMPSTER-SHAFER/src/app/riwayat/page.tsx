import type { Metadata } from "next";
import { CodeLookup, HistoryList } from "@/components/client";
import { Container, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Riwayat pemeriksaan" };
export default function Riwayat() {
  return (
    <>
      <PageHead kicker="Riwayat" title="Riwayat pemeriksaan di perangkat ini">Daftar mengikuti peramban yang Anda pakai. Di perangkat lain, buka hasil dengan kode pemeriksaan.</PageHead>
      <Container><HistoryList /><h2 className="text-xl font-bold mt-10 mb-3">Buka dengan kode</h2><CodeLookup /></Container>
    </>
  );
}
