# ColorVision — Sistem Pakar Skrining Buta Warna (Dempster-Shafer)

Aplikasi web sistem pakar untuk **skrining awal** gangguan penglihatan warna merah-hijau.
Metode inferensi tunggal: **teori Dempster-Shafer** (BPA → kombinasi Dempster → faktor konflik K → Belief/Plausibility → keputusan).
Setiap langkah perhitungan ditampilkan, dan setiap angka bobot bersumber pada literatur (tabel `Reference`, halaman **/validasi**).

> **Bukan alat diagnosis.** Hasil adalah indikasi berbasis derajat kepercayaan pada layar yang tidak dikalibrasi.

## Teknologi
Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Prisma 7 + SQLite (adapter better-sqlite3) · Vitest · Playwright (E2E).

## Mulai cepat
```bash
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run setup               # generate client + migrasi + seed
npm run dev                 # http://localhost:3000
```
Admin awal: `admin` / `ColorVision#2026` (**ganti di .env sebelum seed, lalu ganti sandi di /admin/pengaturan**).

## Skrip
| Perintah | Fungsi |
|---|---|
| `npm run dev` / `build` / `start` | Pengembangan / build produksi / jalankan produksi |
| `npm run lint` · `typecheck` · `test` | ESLint · tsc · Vitest (47 tes) |
| `npm run test:e2e` | Playwright E2E (butuh `npm run build` dan Chromium; lihat docs/PANDUAN-LOCALHOST.md) |
| `npm run verify:plates` | Verifikasi desain pelat dengan simulasi dikromasi |
| `npm run db:apply` · `db:migrate` · `db:seed` · `db:reset` | Migrasi offline · `prisma migrate deploy` · seed · reset total |

## Dokumen
- `docs/DOKUMENTASI.md` — arsitektur, basis data, implementasi DS, fitur
- `docs/DASAR-ILMIAH.md` — asal setiap angka BPA, asumsi, keterbatasan
- `docs/CONTOH-PAPAN-TULIS.md` — kasus hitung manual untuk mahasiswa
- `docs/ARTIKEL-ILMIAH-TEMPLATE.md` — kerangka artikel jurnal
- `docs/PANDUAN-INSTALASI-WINDOWS.md` · `docs/PANDUAN-LOCALHOST.md`
- `docs/LAPORAN-PENGUJIAN.md` dan `docs/bukti/` — hasil pengujian nyata
