import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";
const LINKS = [["/admin", "Dashboard"], ["/admin/kategori", "Kategori"], ["/admin/evidence", "Evidence"], ["/admin/aturan", "Aturan & bobot"], ["/admin/pelat", "Pelat"], ["/admin/pemeriksaan", "Pemeriksaan"], ["/admin/pengaturan", "Pengaturan"], ["/validasi", "Validasi"]];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 grid md:grid-cols-[13rem_1fr] gap-8">
      <aside className="md:sticky md:top-24 self-start">
        <p className="text-sm text-muted mb-2">Masuk sebagai <b>{a.username}</b></p>
        <nav aria-label="Menu admin" className="flex md:flex-col flex-wrap gap-1">
          {LINKS.map(([h, l]) => <Link key={h} href={h} className="px-3 py-2 rounded-md hover:bg-surface font-semibold text-navy-800">{l}</Link>)}
        </nav>
        <form action={logoutAction} className="mt-3"><button className="btn btn-ghost w-full">Keluar</button></form>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
