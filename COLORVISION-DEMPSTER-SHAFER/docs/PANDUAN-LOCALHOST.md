# Menjalankan di localhost

## Alur pemakaian
1. http://localhost:3000 → **Mulai pemeriksaan** → isi data → baca instruksi → jawab 17–21 pelat.
2. Setelah selesai: **analisis** → **hasil** (Bel/Pl, kesimpulan) → **Detail perhitungan Dempster-Shafer** → **Cetak hasil**.
3. Riwayat: /riwayat (perangkat ini) atau buka dengan kode `CV-XXXXXXXX`.
4. Validasi akademik: /validasi.
5. Admin: /admin/login → dashboard, kategori, evidence, aturan & bobot, pelat, pemeriksaan, pengaturan.

## Perintah
```bash
npm run dev            # pengembangan
npm run build && npm start
npm run db:reset       # hapus & buat ulang database + seed (data hilang!)
```

## Pengujian
```bash
npm run lint && npm run typecheck && npm test
npm run verify:plates
# E2E (butuh Chromium Playwright):
npx playwright install chromium
npm run build && npm run test:e2e
# bila Chromium sudah ada di lokasi lain: CHROMIUM_PATH=/path/ke/chrome npm run test:e2e
```
E2E memakai database sementara `e2e/tmp/e2e.db` dan port 3111.

## Variabel lingkungan (.env)
`DATABASE_URL` (default `file:./prisma/dev.db`) · `SESSION_SECRET` · `ADMIN_USERNAME` · `ADMIN_PASSWORD` · `INSECURE_COOKIES` (opsional).

## Pencadangan
Seluruh data ada di satu berkas SQLite: salin `prisma/dev.db`.
