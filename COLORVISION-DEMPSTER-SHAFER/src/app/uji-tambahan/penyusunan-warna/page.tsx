import { ColorSortTest } from "@/components/extra-tests";
import { Container, Notice, PageHead } from "@/components/ui";
import { fmChallenge, newSeed, signChallenge } from "@/lib/extra-tests";

export const dynamic = "force-dynamic";
export const metadata = { title: "Penyusunan warna" };
export default async function Page() {
  const seed = newSeed();
  const token = await signChallenge("fm", seed);
  const c = fmChallenge(seed);
  return (
    <>
      <PageHead kicker="Uji tambahan (demonstrasi)" title="Penyusunan warna" />
      <Container>
        <ColorSortTest key={token} token={token} start={c.start} end={c.end} caps={c.caps} />
        <Notice tone="info" title="Keterbatasan"><p>Skema skor mengikuti Farnsworth-Munsell, tetapi warna bukan cap Munsell terkalibrasi dan tidak ada analisis sumbu (protan/deutan/tritan). Tidak untuk diagnosis.</p></Notice>
      </Container>
    </>
  );
}
