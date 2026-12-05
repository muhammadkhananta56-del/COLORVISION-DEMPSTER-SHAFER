"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { answerAction, startExam, summariesAction, type StartState } from "@/app/actions";
import type { PlatePublic } from "@/lib/service";

const KEY = "cv_history";
const nowMs = () => Date.now();
export const readHistory = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; } };
export const writeHistory = (codes: string[]) => { try { localStorage.setItem(KEY, JSON.stringify([...new Set(codes)].slice(0, 50))); } catch { /* penyimpanan dinonaktifkan */ } };

export function RememberExam({ code }: { code: string }) {
  useEffect(() => { writeHistory([code, ...readHistory()]); }, [code]);
  return null;
}

export function PrintButton() {
  return <button type="button" className="btn btn-dark no-print" onClick={() => window.print()}>Cetak hasil</button>;
}

export function SubmitButton({ children, className = "btn btn-primary" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending}>{pending ? "Memproses…" : children}</button>;
}

export function StartForm() {
  const [state, action] = useActionState<StartState, FormData>(startExam, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  const err = (k: string) => e[k] && <p id={`${k}-err`} className="text-bad text-sm mt-1" role="alert">{e[k]}</p>;
  return (
    <form key={JSON.stringify(state.values ?? {})} action={action} className="grid gap-5 max-w-xl" noValidate>
      <div>
        <label className="label" htmlFor="name">Nama (boleh inisial)</label>
        <input id="name" name="name" className="field" defaultValue={v.name} autoComplete="name" aria-invalid={!!e.name} aria-describedby={e.name ? "name-err" : undefined} />
        {err("name")}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="age">Umur (tahun)</label>
          <input id="age" name="age" type="number" inputMode="numeric" min={3} max={120} className="field" defaultValue={v.age} aria-invalid={!!e.age} aria-describedby={e.age ? "age-err" : undefined} />
          {err("age")}
        </div>
        <div>
          <label className="label" htmlFor="gender">Jenis kelamin</label>
          <select id="gender" name="gender" className="field" defaultValue={v.gender ?? ""} aria-invalid={!!e.gender}>
            <option value="" disabled>Pilih…</option><option>Laki-laki</option><option>Perempuan</option><option>Lainnya</option>
          </select>
          {err("gender")}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="familyHistory">Riwayat buta warna di keluarga</label>
        <select id="familyHistory" name="familyHistory" className="field" defaultValue={v.familyHistory ?? ""} aria-invalid={!!e.familyHistory}>
          <option value="" disabled>Pilih…</option><option value="ya">Ya</option><option value="tidak">Tidak</option><option value="tidak-tahu">Tidak tahu</option>
        </select>
        <p className="text-sm text-muted mt-1">Hanya dicatat sebagai informasi; tidak memengaruhi perhitungan.</p>
        {err("familyHistory")}
      </div>
      <div>
        <label className="flex gap-3 items-start cursor-pointer">
          <input type="checkbox" name="consent" className="mt-1.5 size-5 accent-cyan-700" defaultChecked={v.consent === "on"} aria-describedby={e.consent ? "consent-err" : undefined} />
          <span>Saya memahami bahwa ini adalah <strong>skrining awal, bukan diagnosis</strong>, dan bahwa data saya disimpan untuk keperluan riwayat dan evaluasi sistem.</span>
        </label>
        {err("consent")}
      </div>
      <div><SubmitButton>Lanjut ke instruksi</SubmitButton></div>
    </form>
  );
}

const ROLE_LABEL: Record<string, string> = { CONTROL: "Pelat kontrol", SCREEN: "Skrining", CLASSIFY: "Klasifikasi" };
export function TestRunner({ code, initial, answered, planned }: { code: string; initial: PlatePublic; answered: number; planned: number }) {
  const router = useRouter();
  const [plate, setPlate] = useState(initial);
  const [progress, setProgress] = useState({ answered, planned });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shownAt = useRef(0);
  const [loadedCode, setLoadedCode] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loaded = loadedCode === plate.code;

  function choose(option: string) {
    setError(null);
    const ms = nowMs() - shownAt.current;
    startTransition(async () => {
      const r = await answerAction(code, plate.code, option, ms);
      if ("error" in r) { setError(r.error); router.refresh(); return; } // sinkronkan ulang dengan server (mis. setelah refresh/tab ganda)
      if (r.done) return router.push(`/analisis/${code}`);
      setBroken(false);
      setPlate(r.plate);
      setProgress({ answered: r.answered, planned: r.planned });
    });
  }
  const pct = Math.round((progress.answered / Math.max(1, progress.planned)) * 100);
  return (
    <div className="max-w-xl mx-auto">
      <div className="flex justify-between text-sm mb-1.5"><span className="font-semibold">{ROLE_LABEL[plate.role] ?? "Pelat"}</span><span className="num">Pelat {progress.answered + 1} dari {progress.planned}</span></div>
      <div className="h-2.5 rounded bg-slate-200 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progres pemeriksaan"><div className="h-full bg-cyan-500 transition-[width] duration-300" style={{ width: `${pct}%` }} /></div>
      <div className="my-6 flex justify-center relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={`${plate.code}-${attempt}`} src={`/api/plate/${plate.code}?t=${attempt}`} width={380} height={380} alt="Pelat uji: lingkaran titik-titik berwarna yang mungkin memuat angka" className="rounded-full bg-[#f4f4f1]" style={{ maxWidth: "100%", height: "auto", aspectRatio: "1 / 1", visibility: loaded ? "visible" : "hidden" }}
          onLoad={() => { shownAt.current = nowMs(); setLoadedCode(plate.code); }} onError={() => setBroken(true)} />
        {!loaded && <div className="absolute inset-0 grid place-items-center text-muted" role="status">{broken ? <button type="button" className="btn btn-ghost" onClick={() => { setBroken(false); setAttempt((a) => a + 1); }}>Gagal memuat pelat. Coba lagi</button> : "Memuat pelat…"}</div>}
      </div>
      <p className="text-center font-display font-semibold mb-3" id="pertanyaan">Angka apa yang Anda lihat?</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" role="group" aria-labelledby="pertanyaan">
        {plate.options.map((o) => (
          <button key={o} type="button" disabled={pending || !loaded} onClick={() => choose(o)} className={`btn btn-ghost !min-h-14 ${o === "NONE" ? "col-span-2 sm:col-span-3 !text-base" : "!text-2xl"}`}>{o === "NONE" ? "Tidak ada angka / tidak yakin" : o}</button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 text-bad font-semibold text-center">{error}</p>}
      <p className="text-center text-sm text-muted mt-5">Jawab secara spontan, tanpa mendekatkan layar. Jangan menebak berlebihan: pilih “Tidak ada angka” bila tidak terlihat.</p>
    </div>
  );
}

export function Analyzer({ code, steps }: { code: string; steps: { title: string; detail: string }[] }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= steps.length) return;
    const t = setTimeout(() => setN((x) => x + 1), 650);
    return () => clearTimeout(t);
  }, [n, steps.length]);
  const done = n >= steps.length;
  return (
    <div className="max-w-2xl">
      <ol className="space-y-3" aria-live="polite">
        {steps.map((s, i) => (
          <li key={s.title} className={`flex gap-4 border rounded-lg p-4 transition-opacity ${i < n ? "opacity-100 border-cyan-700 bg-cyan-500/5" : "opacity-35 border-line"}`}>
            <span className={`shrink-0 size-8 rounded-full grid place-items-center font-display font-bold text-sm ${i < n ? "bg-cyan-500 text-navy-950" : "bg-slate-200"}`} aria-hidden="true">{i < n ? "✓" : i + 1}</span>
            <div><p className="font-display font-semibold">{s.title}</p><p className="text-sm text-muted">{s.detail}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex gap-3 flex-wrap">
        <Link href={`/hasil/${code}`} className={`btn btn-primary ${done ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!done}>Lihat hasil pemeriksaan</Link>
        <Link href={`/hasil/${code}/perhitungan`} className="btn btn-ghost">Langsung ke detail perhitungan</Link>
      </div>
    </div>
  );
}

interface Row { code: string; name: string; status: string; createdAt: string; conclusionText: string | null; topBelief: number | null }
export function HistoryList() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    const codes = readHistory();
    (codes.length === 0 ? Promise.resolve([]) : summariesAction(codes)).then((r) => setRows(r as Row[]));
  }, []);
  if (rows === null) return <p className="text-muted">Memuat riwayat…</p>;
  if (rows.length === 0) return <p className="text-muted">Belum ada pemeriksaan di perangkat ini. Riwayat disimpan pada peramban Anda (localStorage); hasil juga dapat dibuka kembali memakai kode pemeriksaan.</p>;
  return (
    <div className="table-wrap">
      <table className="tbl">
        <thead><tr><th>Kode</th><th>Nama</th><th>Tanggal</th><th>Kesimpulan</th><th><span className="sr-only">Aksi</span></th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.code}>
            <td className="num">{r.code}</td><td>{r.name}</td><td className="whitespace-nowrap">{new Date(r.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</td>
            <td>{r.status === "IN_PROGRESS" ? "Belum selesai" : `${r.conclusionText ?? "—"}${r.topBelief != null ? ` (Bel ${r.topBelief.toFixed(3)})` : ""}`}</td>
            <td><Link className="text-cyan-800 underline font-semibold" href={r.status === "IN_PROGRESS" ? `/tes/${r.code}` : `/hasil/${r.code}`}>{r.status === "IN_PROGRESS" ? "Lanjutkan" : "Buka"}</Link></td>
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}

export function CodeLookup() {
  const router = useRouter();
  const [v, setV] = useState("");
  return (
    <form className="flex gap-2 max-w-md" onSubmit={(e) => { e.preventDefault(); const c = v.trim().toUpperCase(); if (/^CV-[A-Z0-9]{8}$/.test(c)) router.push(`/hasil/${c}`); }}>
      <label className="sr-only" htmlFor="kode">Kode pemeriksaan</label>
      <input id="kode" className="field num" placeholder="CV-XXXXXXXX" value={v} onChange={(e) => setV(e.target.value)} pattern="[Cc][Vv]-[A-Za-z0-9]{8}" />
      <button className="btn btn-dark" type="submit">Buka</button>
    </form>
  );
}
