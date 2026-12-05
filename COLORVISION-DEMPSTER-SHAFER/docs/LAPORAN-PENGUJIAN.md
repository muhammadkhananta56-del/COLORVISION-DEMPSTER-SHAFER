# Laporan pengujian ColorVision

Tanggal: 21 November 2026 · Lingkungan: sandbox Linux (Ubuntu 24), Node v22, Chromium 1243 · Log mentah: `docs/bukti/`.

## 1. Ringkasan hasil (dijalankan nyata)
| Pemeriksaan | Hasil | Bukti |
|---|---|---|
| ESLint (`npm run lint`) | 0 error, 0 warning | bukti/lint.txt |
| TypeScript strict (`tsc --noEmit`) | 0 error | bukti/typecheck.txt |
| Unit + integrasi DB (Vitest) | **47/47 lulus** (5 berkas) | bukti/vitest.txt |
| Build produksi (`next build`) | berhasil, tanpa peringatan | bukti/build.txt |
| Verifikasi desain pelat (simulasi) | **21/21 pelat lulus** | bukti/verifikasi-pelat.txt |
| E2E Playwright (server produksi) | **49/49 lulus** | bukti/e2e-report.json, e2e-log.txt |
| Verifikasi independen nilai harapan (Python `fractions`) | V2–V6 cocok persis | bagian 3 |
| Seed ulang aman | menolak bila ada data, lolos dengan `--force` | bagian 5 |

## 2. Cakupan
- **Mesin DS (17 tes):** aritmetika rasional, validasi mass function, K, normalisasi, komutatif/asosiatif/identitas vakum, K=1 ditolak, Bel ≤ Pl dan Pl(A)=1−Bel(¬A), 7 kasus validasi (harapan tangan = eksak = float, toleransi 1e-12).
- **Alur pemeriksaan + DB (12 tes):** pengamat normal (17 pelat, Bel(N)=0,925), deutan (Bel(D)=0,70, K=0, eksak 7/10), protan, E2 seri → RG, batas kriteria 2 vs 3 kesalahan, kontrol gagal → INVALID, urutan/jawaban tak sah ditolak, tidak ada kebocoran jawaban, validasi input, daftar/cari/hapus, snapshot vs hitung ulang.
- **CRUD admin (7 tes):** kategori (duplikat, kode tak valid, dilindungi bila dipakai), evidence (r dihitung server; Se/Sp di luar 0–1, referensi tak dikenal, LITERATURE tanpa referensi ditolak), aturan/bobot (himpunan fokal valid; bobot 1 pada NORMAL_PATTERN memunculkan K = 259/400), pelat, ambang.
- **Autentikasi (3 tes):** bcrypt, JWT valid/kedaluwarsa/dirusak/secret lain, pembatas percobaan.
- **Pelat (8 tes):** determinisme, tidak ada teks/atribut pembocor, simulasi Machado, d′ per pelat.
- **E2E (49):** semua halaman publik, validasi form (dan pemertahanan isian), tes lengkap (deutan, normal, kontrol gagal), riwayat localStorage, buka via kode, 404, halaman Validasi, login/logout/cookie HttpOnly/cookie palsu, CRUD kategori/evidence/aturan, pelat, pengaturan, manajemen pemeriksaan, tampilan mobile 375 px tanpa scroll horizontal, tanpa error konsol.

## 3. Verifikasi independen perhitungan
Nilai harapan V2–V6 dihitung ulang dengan modul `fractions.Fraction` Python (kode terpisah dari TypeScript): K, massa akhir, Bel, Pl identik dengan nilai seed. V1 dan V7 sederhana (dihitung tangan di docs/CONTOH-PAPAN-TULIS.md).

## 4. Masalah yang ditemukan pengujian dan diperbaiki
1. **Nilai harapan hitungan tangan saya salah** (V3: Bel({P,D}) = 193/200; seharusnya 391/400). Tertangkap tes; seed diperbaiki.
2. **Metrik pelat memberi hasil palsu** (d′ = 0 akibat matriks kovarians hampir singular pada warna dikromat) sehingga palet klasifikasi tampak bagus padahal tidak. Diperbaiki dengan lantai derau persepsi σ = 0,01 OKLab; palet dicari ulang.
3. Dua tes salah ekspektasi (regex mencocokkan koordinat SVG; Bel(N) = 21/141, bukan > 0,5). Tes diperbaiki, bukan kode.
4. Pelat terlalu jarang (410 titik) → dinaikkan menjadi ±573; verifikasi diulang.
5. **Bug form:** setelah validasi gagal, dropdown jenis kelamin/riwayat keluarga kosong lagi. Diperbaiki (remount form), ditambah asersi E2E.
6. **Balapan pemuatan pelat:** tombol jawaban aktif sebelum gambar tampil, dan waktu respons salah. Tombol kini menunggu `onLoad`.
7. Skrip E2E membiarkan proses server hidup (port tersangkut, tes berjalan terhadap server lama). Diperbaiki dengan grup proses + pemeriksaan port.
8. **`db:seed` menghapus jawaban pemeriksaan.** Kini menolak tanpa `--force`.
9. Favicon belum ada (404 konsol) → ditambahkan.
10. **Instalasi dari nol (`npm ci`) gagal** pada uji ruang bersih: lockfile memuat dua versi `better-sqlite3` (12.11.1 milik adapter Prisma, 13.2.0 dari saya) dan versi 12.x mencoba kompilasi native saat unduhan prebuilt gagal. Diperbaiki dengan menyamakan ke 12.11.1 (satu salinan) dan menambah `engines.node >= 20.19`.
11. Asersi E2E "tombol aktif" berbalapan dengan render React pada ruang bersih (48/49) → diubah menunggu dengan batas waktu (bukan perubahan aplikasi).

## 5. Uji seed aman
Pada DB sementara: seed pertama sukses; setelah ada 1 pemeriksaan, `db:seed` keluar dengan kode 1 dan pesan penolakan; dengan `--force` kode 0.

## 6. Hasil verifikasi pelat (ringkas)
Skrining (16 pelat): d′ normal 13,1–14,2; protan tersimulasi 1,3–1,6; deutan 0,4–0,9; petunjuk luminans ≤ 0,24. Kontrol: d′ ≥ 16,7 untuk ketiga pengamat. Klasifikasi (4 pelat): digit kiri normal 5,9 / protan 0,8–1,0 / deutan 3,0–3,2; digit kanan normal 13,9–14,2 / protan 5,3–5,5 / deutan 2,3–2,6 (petunjuk luminans pada pelat klasifikasi 1,5–1,7: disengaja, karena pembedaan protan/deutan bergantung pada luminans). **Pemisahan protan vs deutan hanya moderat.** Data lengkap: halaman /validasi dan docs/bukti/verifikasi-pelat.txt.

## 7. Audit dependensi
`npm audit`: 3 kerentanan *high* pada `effect` (ReDoS, GHSA-7589-6fvf-x4pw) yang masuk lewat `prisma` → `@prisma/config`. Itu rantai alat CLI Prisma, tidak dimuat oleh server web yang berjalan, tetapi **belum diperbaiki**: perbaikan otomatis menurunkan ke Prisma 6 (breaking). Pantau rilis Prisma 7.x berikutnya.

## 8. Uji ruang bersih dari ZIP final
ZIP diekstrak ke direktori baru, lalu: `npm ci` (exit 0) → `db:apply` → `db:seed` → `eslint` (exit 0) → `tsc --noEmit` (exit 0) → Vitest **47/47** → `next build` (exit 0) → E2E **49/49** terhadap server produksi hasil build tersebut. Log: `docs/bukti/ruang-bersih-*.txt`. Catatan: `npm ci` di sandbox memakai `PRISMA_SCHEMA_ENGINE_BINARY` tiruan karena binaries.prisma.sh diblokir; pada mesin berinternet tidak diperlukan. File dokumen (README/docs) ditambah setelah uji ini; kode tidak berubah (dibandingkan pada langkah verifikasi ZIP).

## 9. Yang TIDAK diuji / batasan laporan ini
- **Instalasi di Windows nyata tidak diuji** (panduan disusun dari praktik umum). Jalur Linux diuji (bagian 8).
- **`prisma migrate deploy` / `migrate dev` tidak dapat dijalankan** di sandbox karena `binaries.prisma.sh` diblokir. Migrasi SQL **ditulis tangan** mengikuti format Prisma dan diterapkan dengan `scripts/db-apply.ts` (mencatat `_prisma_migrations` dengan checksum SHA-256). Seluruh model dipakai oleh tes terhadap Prisma Client sehingga skema dan SQL sinkron secara fungsional, tetapi `migrate dev` bisa mendeteksi selisih kosmetik. `prisma generate` juga hanya dapat dijalankan di sandbox dengan binary engine tiruan (`PRISMA_SCHEMA_ENGINE_BINARY`); di mesin berinternet tidak perlu.
- Hanya Chromium yang diuji (bukan Firefox/Safari). Tidak ada audit aksesibilitas otomatis (axe) maupun uji pembaca layar; kepatuhan WCAG tidak diklaim. Hasil cetak (pratinjau cetak) tidak diperiksa visual.
- Tidak ada uji beban/konkurensi; SQLite satu berkas.
- **Validitas klinis tidak diuji sama sekali**: tidak ada partisipan, tidak ada pembanding anomaloskop. Semua pernyataan akurasi merujuk literatur untuk pelat cetak, bukan pelat ini.
- Keamanan: tidak ada uji penetrasi; hanya pemeriksaan fungsional autentikasi.
