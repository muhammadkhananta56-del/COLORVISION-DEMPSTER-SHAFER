import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/chrome";

export const metadata: Metadata = {
  title: { default: "ColorVision — Sistem Pakar Skrining Buta Warna", template: "%s · ColorVision" },
  description: "Skrining awal gangguan penglihatan warna merah-hijau berbasis sistem pakar dengan teori Dempster-Shafer, perhitungan transparan, bukan alat diagnosis.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1f3a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col">
        <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2 focus:rounded">Lewati ke konten</a>
        <SiteHeader />
        <main id="isi" className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
