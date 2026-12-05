import type { ReactNode } from "react";

export function Badge({ tone = "slate", children }: { tone?: "slate" | "cyan" | "ok" | "warn" | "bad"; children: ReactNode }) {
  const t = { slate: "bg-slate-100 text-slate-700", cyan: "bg-cyan-500/15 text-cyan-800", ok: "bg-teal-100 text-teal-800", warn: "bg-amber-100 text-amber-800", bad: "bg-red-100 text-red-800" }[tone];
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${t}`}>{children}</span>;
}
export const calibrationBadge = (c: string) =>
  c === "LITERATURE" ? <Badge tone="ok">Dari literatur</Badge> : c === "PROVISIONAL" ? <Badge tone="warn">Sementara · perlu validasi pakar</Badge> : <Badge tone="bad">Belum dikalibrasi</Badge>;

export function Notice({ tone = "info", title, children }: { tone?: "info" | "warn" | "bad" | "ok"; title?: string; children: ReactNode }) {
  const c = { info: "border-cyan-700 bg-cyan-500/10", warn: "border-warn bg-amber-50", bad: "border-bad bg-red-50", ok: "border-ok bg-teal-50" }[tone];
  return <div role={tone === "bad" ? "alert" : "note"} className={`border-l-4 ${c} rounded-r-md px-4 py-3 my-4`}>{title && <p className="font-display font-semibold mb-1">{title}</p>}<div className="text-[0.97rem]">{children}</div></div>;
}

export function PageHead({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <div className="bg-surface border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-10">
        {kicker && <p className="text-cyan-800 font-display text-sm font-semibold uppercase tracking-wider mb-2">{kicker}</p>}
        <h1 className="text-3xl md:text-4xl font-bold max-w-3xl">{title}</h1>
        {children && <div className="mt-3 text-muted max-w-3xl">{children}</div>}
      </div>
    </div>
  );
}
export const Container = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`mx-auto max-w-6xl px-4 py-10 ${className}`}>{children}</div>;

export function MassTable({ rows, caption }: { rows: { label: string; value: string }[]; caption?: string }) {
  return (
    <div className="table-wrap">
      <table className="tbl">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead><tr><th>Himpunan</th><th>Massa m</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.label}><td className="num">{r.label}</td><td className="num">{r.value}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** Interval kepercayaan [Bel, Pl]: batang gelap = Bel, batang cyan = ketidakpastian (Pl − Bel). */
export function BeliefBar({ label, bel, pl, highlight }: { label: string; bel: number; pl: number; highlight?: boolean }) {
  const pct = (x: number) => `${Math.max(0, Math.min(100, x * 100))}%`;
  return (
    <div className={`print-card ${highlight ? "bg-cyan-500/10 border-cyan-700" : "border-line"} border rounded-lg p-3`}>
      <div className="flex justify-between gap-3 text-sm mb-1.5"><span className="font-semibold">{label}</span><span className="num">Bel {bel.toFixed(4)} · Pl {pl.toFixed(4)}</span></div>
      <div className="h-3.5 rounded bg-slate-200 relative overflow-hidden" role="img" aria-label={`${label}: Belief ${bel.toFixed(3)}, Plausibility ${pl.toFixed(3)}`}>
        <div className="absolute inset-y-0 left-0 bg-cyan-500/55" style={{ width: pct(pl) }} />
        <div className="absolute inset-y-0 left-0 bg-navy-900" style={{ width: pct(bel) }} />
      </div>
    </div>
  );
}
