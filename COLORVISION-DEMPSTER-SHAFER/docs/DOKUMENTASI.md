# Dokumentasi teknis ColorVision

## 1. Arsitektur
```
src/lib/ds/        fraction.ts (rasional eksak BigInt) · engine.ts (mass, Dempster, Bel/Pl) — generik terhadap "Field"
src/lib/assess.ts  jawaban → evidence → BPA → kombinasi → Bel/Pl → keputusan (murni, tanpa DB)
src/lib/service.ts alur pemeriksaan (DB): buat, jawab, finalisasi, riwayat
src/lib/admin-service.ts  CRUD + validasi (zod) kategori/evidence/aturan/pelat/pengaturan
src/lib/auth.ts    bcrypt, JWT (jose, HS256), pembatas percobaan login
src/lib/plates/    generator pelat prosedural, font digit vektor, OKLab, simulasi dikromasi, metrik d′
src/lib/validation.ts  hitungan tangan vs eksak vs program
src/app/           halaman publik, /admin (terproteksi), /api/plate/[code]
prisma/            schema, migrasi SQL, seed (knowledge base + referensi + kasus validasi)
```
Mesin DS dijalankan **dua kali** pada data yang sama: `FloatField` (program) dan `FracField` (rasional eksak = "hitungan manual"). Selisihnya ditampilkan pada halaman perhitungan.

## 2. Implementasi metode (pemetaan ke 10 langkah)
| # | Langkah | Lokasi |
|---|---|---|
| 1 | Knowledge base kategori | tabel `Category` (N, P, D) |
| 2 | Daftar evidence | tabel `Evidence`, `Outcome`; E1 skrining, E2 klasifikasi (E0 kontrol, di luar DS) |
| 3 | BPA | `buildBpa` di assess.ts; r dari `reliabilityFrom` (Youden / akurasi) × bobot aturan |
| 4 | Mass function | `makeMass` (validasi m(∅)=0, m ≥ 0, Σ=1) |
| 5 | Kombinasi dua evidence | `combine` |
| 6 | Faktor konflik K | `combine` → `K`, `1−K`; K=1 → `TotalConflictError` |
| 7 | Aturan Dempster | `combine` + `combineAll` (kiri-ke-kanan) |
| 8 | Belief & Plausibility | `belief`, `plausibility`, `hypothesisTable` |
| 9 | Keputusan | `runInference`: R0–R4 (ambang di tabel `Setting`) |
| 10 | Transparansi | `/hasil/[code]/perhitungan`, `/validasi` |

### Aturan keputusan
R0 kontrol gagal → tidak valid · R1 Bel(teratas) ≥ 0,70 → kuat · R2 0,50 ≤ Bel < 0,70 → sedang · R3 Bel({P,D}) ≥ 0,50 tanpa kategori tunggal → merah-hijau, tipe belum pasti · R4 selain itu → tidak konklusif. Seri dianggap tidak ada pemenang tunggal.

### Alur tes (adaptif)
Pelat kontrol (1) → skrining (16) → bila ≥3 kesalahan: klasifikasi (4). Pelat berikutnya ditentukan server (`nextStep`), jawaban di luar urutan/pilihan ditolak, jawaban benar tidak pernah dikirim ke klien.

## 3. Basis data (SQLite)
`Reference`, `Category`, `Evidence`, `Outcome` (unik per evidence+kode), `Plate`, `Examination`, `Answer` (unik per pemeriksaan+pelat, cascade), `Admin`, `Setting`, `ValidationCase`. Migrasi: `prisma/migrations/20261120000000_init/migration.sql`. Hasil pemeriksaan disimpan sebagai **snapshot JSON** (`resultJson`) sehingga riwayat tetap dapat direproduksi walau knowledge base diubah; admin dapat "Hitung ulang".

## 4. Keamanan
Sandi di-hash bcrypt (cost 10); sesi JWT HS256 dalam cookie HttpOnly + SameSite=Lax (+Secure pada produksi), kedaluwarsa 8 jam; semua halaman dan server action admin memanggil `requireAdmin()`; pembatas 5 percobaan gagal/10 menit; validasi zod di server; header `X-Frame-Options: DENY`, `nosniff`; server action Next.js memeriksa origin. Keterbatasan: pembatas login in-memory (hilang saat restart, tidak dibagi antar instance); tidak ada CSRF token tambahan di luar proteksi bawaan Next.js; tautan hasil dilindungi hanya oleh kode acak 8 karakter (bukan autentikasi) — jangan simpan data sensitif.

## 5. Fitur
Landing · Informasi buta warna · Informasi pemeriksaan · Form data (validasi) · Instruksi · Tes dengan progres · Analisis · Hasil · Detail DS · Riwayat (localStorage + kode) · Cetak (CSS print) · Login admin · Dashboard · CRUD kategori/evidence/aturan-bobot · Manajemen pemeriksaan (cari, filter, detail, hitung ulang, hapus) · Validasi sistem.

## 6. Pelat
Dibangkitkan dari seed PRNG: pengepakan lingkaran, digit dari font vektor orisinal, warna di OKLab. Pelat skrining membedakan merah/hijau pada sumbu a dengan b dan luminans diacak; pelat klasifikasi memakai dua digit dengan warna berbeda; pelat kontrol berbeda dalam luminans dan b. `npm run verify:plates` memverifikasi tiap pelat dengan simulasi protanopia/deuteranopia (Machado 2009) dan d′; hasil ditampilkan di /validasi.
