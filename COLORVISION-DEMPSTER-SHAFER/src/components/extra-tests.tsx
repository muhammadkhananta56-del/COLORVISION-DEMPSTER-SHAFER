"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { scoreFmAction, scoreLanternAction } from "@/app/uji-tambahan/actions";
import { LIGHT_HEX, type Light } from "@/lib/extra-tests";

type Cap = { id: string; hex: string };
const Strip = ({ hexes, label }: { hexes: string[]; label: string }) => (
  <div role="img" aria-label={label} className="flex rounded overflow-hidden h-8 max-w-full">{hexes.map((h, i) => <span key={i} className="flex-1" style={{ background: h }} />)}</div>
);

export function ColorSortTest({ token, start, end, caps }: { token: string; start: Cap; end: Cap; caps: Cap[] }) {
  const router = useRouter();
  const [order, setOrder] = useState(caps);
  const [sel, setSel] = useState<number | null>(null);
  const [res, setRes] = useState<Awaited<ReturnType<typeof scoreFmAction>> | null>(null);
  const [pending, start_] = useTransition();
  function tap(i: number) {
    if (res?.ok) return;
    if (sel === null) return setSel(i);
    if (sel !== i) setOrder((o) => { const n = [...o]; [n[sel], n[i]] = [n[i], n[sel]]; return n; });
    setSel(null);
  }
  const submit = () => start_(async () => setRes(await scoreFmAction(token, order.map((c) => c.id))));
  const capBtn = (c: Cap, i: number) => (
    <button key={c.id} type="button" onClick={() => tap(i)} aria-pressed={sel === i} aria-label={`Kotak warna posisi ${i + 1}${sel === i ? ", dipilih" : ""}`}
      className={`h-14 w-11 sm:w-14 rounded-md border-2 ${sel === i ? "border-navy-900 ring-2 ring-cyan-500 -translate-y-1" : "border-white"}`} style={{ background: c.hex }} />
  );
  return (
    <div className="max-w-3xl">
      <p className="mb-3">Ketuk satu kotak, lalu ketuk kotak lain untuk menukar posisinya. Susun dari kiri ke kanan agar gradasi berubah halus. Kotak terkunci di kedua ujung adalah acuan.</p>
      <div className="flex flex-wrap gap-1.5 items-center p-3 rounded-lg bg-slate-100" role="group" aria-label="Susunan kotak warna">
        <span className="h-14 w-11 sm:w-14 rounded-md border-2 border-slate-400 grid place-items-center text-[10px]" style={{ background: start.hex }}>🔒</span>
        {order.map(capBtn)}
        <span className="h-14 w-11 sm:w-14 rounded-md border-2 border-slate-400 grid place-items-center text-[10px]" style={{ background: end.hex }}>🔒</span>
      </div>
      {!res?.ok && <div className="mt-4 flex gap-3"><button type="button" className="btn btn-primary" disabled={pending} onClick={submit}>{pending ? "Menilai…" : "Selesai, nilai susunan"}</button></div>}
      {res && !res.ok && <p role="alert" className="mt-3 text-bad font-semibold">{res.error}</p>}
      {res?.ok && (
        <div className="mt-5 border border-line rounded-lg p-4" role="status">
          <p className="font-display font-bold text-xl">Skor kesalahan total (TES): <span className="num">{res.tes}</span> {res.perfect && "· urutan sempurna"}</p>
          <p className="text-sm text-muted mb-3">Per kotak: error = |selisih ke tetangga kiri| + |selisih ke tetangga kanan| − 2. Skor 0 berarti urutan benar; makin besar makin banyak penyimpangan.</p>
          <p className="text-sm font-semibold mb-1">Susunan Anda</p><Strip hexes={res.caps} label="Susunan Anda" />
          <p className="text-sm font-semibold mt-3 mb-1">Urutan benar</p><Strip hexes={res.correct} label="Urutan benar" />
          <p className="text-sm mt-3 num">Skor per kotak: {res.perCap.join(" · ")}</p>
          <button type="button" className="btn btn-ghost mt-4" onClick={() => router.refresh()}>Ulangi dengan susunan baru</button>
        </div>
      )}
    </div>
  );
}

const NAMES: Record<Light, string> = { R: "Merah", G: "Hijau", W: "Putih" };
export function LanternTest({ token, sequence }: { token: string; sequence: Light[] }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Light[]>([]);
  const [res, setRes] = useState<Awaited<ReturnType<typeof scoreLanternAction>> | null>(null);
  const [pending, start] = useTransition();
  const i = answers.length;
  function pick(l: Light) {
    const next = [...answers, l];
    setAnswers(next);
    if (next.length === sequence.length) start(async () => setRes(await scoreLanternAction(token, next)));
  }
  if (res) {
    if (!res.ok) return <p role="alert" className="text-bad font-semibold">{res.error}</p>;
    return (
      <div className="max-w-xl border border-line rounded-lg p-4" role="status">
        <p className="font-display font-bold text-xl">Benar <span className="num">{res.correct}</span> dari <span className="num">{res.total}</span></p>
        <ul className="mt-2 text-sm space-y-1"><li>Tertukar merah↔hijau: <span className="num">{res.redGreenSwaps}</span></li><li>Kesalahan terkait putih: <span className="num">{res.whiteErrors}</span></li></ul>
        <p className="text-sm text-muted mt-2">Skor deskriptif tanpa ambang diagnosis.</p>
        <button type="button" className="btn btn-ghost mt-4" onClick={() => router.refresh()}>Ulangi dengan urutan baru</button>
      </div>
    );
  }
  return (
    <div className="max-w-xl">
      <p className="text-sm mb-2 num">Lampu {i + 1} dari {sequence.length}</p>
      <div className="rounded-xl bg-black grid place-items-center h-56"><span key={i} role="img" aria-label="Lampu sinyal" className="block rounded-full" style={{ width: 70, height: 70, background: LIGHT_HEX[sequence[i]], boxShadow: `0 0 18px ${LIGHT_HEX[sequence[i]]}88` }} /></div>
      <div className="grid grid-cols-3 gap-3 mt-4">{(["R", "G", "W"] as Light[]).map((l) => <button key={l} type="button" disabled={pending} className="btn btn-ghost !min-h-14" onClick={() => pick(l)}>{NAMES[l]}</button>)}</div>
    </div>
  );
}
