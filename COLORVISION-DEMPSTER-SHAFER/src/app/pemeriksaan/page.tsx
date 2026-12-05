import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { j } from "@/lib/service";
import { Badge, Container, Notice, PageHead, calibrationBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Informasi pemeriksaan" };
export const dynamic = "force-dynamic";

export default async function Pemeriksaan() {
  const evs = await getDb().evidence.findMany({ where: { active: true, kind: { not: "CONTROL" } }, orderBy: { sortOrder: "asc" }, include: { outcomes: true } });
  return (
    <>
      <PageHead kicker="Cara kerja" title="Bagaimana pemeriksaan berlangsung">Tiga tahap: kontrol, skrining, lalu klasifikasi (hanya bila skrining positif).</PageHead>
      <Container className="prose-cv">
        <h2>Persiapan</h2>
        <ul><li>Cahaya ruangan alami/putih, hindari lampu berwarna dan silau pada layar.</li><li>Kecerahan layar sedang-tinggi; matikan mode malam, filter cahaya biru, dan mode warna khusus.</li><li>Pakai kacamata/lensa yang biasa Anda pakai. Jarak ±50 cm.</li><li>Jawab spontan; tiap pelat tidak perlu lebih dari beberapa detik.</li></ul>
        <h2>Tahapan</h2>
        <ul><li><strong>Pelat kontrol (1):</strong> dapat dibaca semua orang. Bila salah, pemeriksaan tetap dilanjutkan sampai selesai, tetapi hasil diberi peringatan kualitas dan disarankan diulang.</li><li><strong>Skrining merah-hijau (16):</strong> pelat dengan angka yang “menghilang” bagi penderita. Gagal bila ≥3 kesalahan.</li><li><strong>Klasifikasi (4):</strong> hanya bila skrining gagal; pola jawaban menunjukkan kecenderungan protan atau deutan.</li></ul>
        <h2>Evidence dan bobot yang dipakai sistem</h2>
        <p>Nilai di bawah diambil dari knowledge base (dapat diubah admin; sumbernya tercantum di halaman Validasi).</p>
        <div className="grid gap-4 md:grid-cols-2 my-4">
          {evs.map((e) => (
            <div key={e.id} className="border border-line rounded-lg p-4">
              <div className="flex justify-between gap-2 mb-1"><h3 className="font-display font-semibold !mt-0 !mb-0">{e.code} · {e.name}</h3>{calibrationBadge(e.calibration)}</div>
              <p className="text-sm text-muted mb-2">{e.description}</p>
              <p className="text-sm num">Reliabilitas r = {e.reliability}</p>
              <ul className="text-sm mt-2 space-y-1">{e.outcomes.map((o) => <li key={o.id}><Badge tone="cyan">{o.code}</Badge> {o.label} → <span className="num">{j<string[]>(o.focalSet, []).join(",")}</span> × {o.weight}</li>)}</ul>
            </div>
          ))}
        </div>
        <Notice tone="info" title="Bukan diagnosis"><p>Hasil ColorVision adalah indikasi berbasis derajat kepercayaan (belief), bukan vonis. Selalu konfirmasi dengan pemeriksaan profesional.</p></Notice>
        <p><Link href="/mulai" className="btn btn-primary no-underline">Mulai pemeriksaan</Link></p>
      </Container>
    </>
  );
}
