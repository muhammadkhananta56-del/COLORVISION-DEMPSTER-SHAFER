import Link from "next/link";

const NAV = [
  { href: "/informasi", label: "Buta warna" },
  { href: "/pemeriksaan", label: "Pemeriksaan" },
  { href: "/riwayat", label: "Riwayat" },
  { href: "/uji-tambahan", label: "Uji tambahan" },
  { href: "/validasi", label: "Validasi" },
];

export function Logo({ light = true }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 font-display font-bold text-lg" style={{ color: light ? "#fff" : "var(--color-navy-900)" }}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="13" fill="none" stroke="#06b6d4" strokeWidth="2" />
        <circle cx="9" cy="11" r="3" fill="#06b6d4" /><circle cx="17" cy="9" r="2.2" fill="#67e8f9" /><circle cx="15.5" cy="17" r="3.4" fill="#fff" /><circle cx="8.5" cy="18" r="1.8" fill="#67e8f9" />
      </svg>
      ColorVision
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="bg-navy-900 text-white sticky top-0 z-40 border-b border-navy-700">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
        <Link href="/" aria-label="ColorVision — beranda"><Logo /></Link>
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-1">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="px-3 py-2 rounded-md text-sm text-slate-200 hover:text-white hover:bg-navy-800">{n.label}</Link>)}
          <Link href="/mulai" className="btn btn-primary ml-3 !min-h-10">Mulai tes</Link>
        </nav>
        <details className="md:hidden relative">
          <summary className="list-none cursor-pointer px-3 py-2 rounded-md border border-navy-700 text-sm" aria-label="Buka menu">Menu</summary>
          <div className="absolute right-0 mt-2 w-56 bg-navy-900 border border-navy-700 rounded-lg p-2 flex flex-col shadow-xl">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="px-3 py-2.5 rounded-md hover:bg-navy-800">{n.label}</Link>)}
            <Link href="/mulai" className="btn btn-primary mt-2">Mulai tes</Link>
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy-950 text-slate-300 mt-16">
      <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 md:grid-cols-3 text-sm">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs">Sistem pakar skrining penglihatan warna dengan metode Dempster-Shafer. Setiap angka dapat ditelusuri ke literatur.</p>
        </div>
        <div>
          <p className="font-display font-semibold text-white mb-2">Halaman</p>
          <ul className="space-y-1.5">{[...NAV, { href: "/mulai", label: "Mulai pemeriksaan" }, { href: "/admin", label: "Admin" }].map((n) => <li key={n.href}><Link href={n.href} className="hover:text-white underline-offset-2 hover:underline">{n.label}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-display font-semibold text-white mb-2">Penting</p>
          <p>ColorVision adalah alat skrining awal dan pembelajaran. Hasilnya <strong className="text-white">bukan diagnosis</strong>. Hubungi dokter mata atau optometris untuk pemeriksaan resmi (anomaloskop, genetika, atau uji klinis lain).</p>
        </div>
      </div>
    </footer>
  );
}
