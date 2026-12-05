import { LanternTest } from "@/components/extra-tests";
import { Container, Notice, PageHead } from "@/components/ui";
import { lanternChallenge, newSeed, signChallenge } from "@/lib/extra-tests";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lentera warna" };
export default async function Page() {
  const seed = newSeed();
  const token = await signChallenge("ln", seed);
  return (
    <>
      <PageHead kicker="Uji tambahan (demonstrasi)" title="Lentera warna" />
      <Container>
        <LanternTest key={token} token={token} sequence={lanternChallenge(seed)} />
        <Notice tone="info" title="Keterbatasan"><p>Lampu ini adalah warna layar, bukan lentera klinis berfilter dengan intensitas terkalibrasi. Tidak untuk diagnosis.</p></Notice>
      </Container>
    </>
  );
}
