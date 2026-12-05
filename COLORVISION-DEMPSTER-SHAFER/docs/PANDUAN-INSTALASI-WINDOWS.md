# Panduan instalasi Windows 10/11

## 1. Prasyarat
1. **Node.js 22 LTS** (minimal 20.19): https://nodejs.org → pilih *LTS*, centang "Add to PATH".
2. Koneksi internet saat `npm install` (mengunduh paket, serta berkas engine Prisma dari `binaries.prisma.sh`).
3. (Hanya bila `better-sqlite3` gagal terpasang) *Visual Studio Build Tools* dengan beban kerja "Desktop development with C++".

Periksa di PowerShell:
```powershell
node -v    # v22.x
npm -v
```

## 2. Pasang
```powershell
# ekstrak COLORVISION-DEMPSTER-SHAFER.zip, lalu:
cd C:\path\ke\COLORVISION-DEMPSTER-SHAFER
copy .env.example .env
notepad .env        # ganti SESSION_SECRET (acak, min. 16 karakter) dan ADMIN_PASSWORD
npm install
npm run setup
```
`npm run setup` = `prisma generate` + penerapan migrasi + seed. Tanpa internet untuk Prisma, `npm run db:apply` tetap menerapkan migrasi yang sama (format kompatibel `prisma migrate deploy`).

## 3. Jalankan
```powershell
npm run dev     # http://localhost:3000
```
Admin: http://localhost:3000/admin/login

## 4. Produksi lokal
```powershell
npm run build
npm run start   # http://localhost:3000
```
Pada produksi `SESSION_SECRET` **wajib** terisi. Bila memakai HTTP biasa (bukan HTTPS) pada jaringan lokal, tambahkan `INSECURE_COOKIES=1` ke `.env` agar cookie admin tidak ditandai Secure.

## 5. Masalah umum
| Gejala | Solusi |
|---|---|
| `npm install` gagal pada `prisma generate` | Periksa koneksi/proxy: `npm config set proxy ...`; atau jalankan ulang. |
| `better-sqlite3` gagal kompilasi | Pasang Build Tools (butir 1.3) lalu `npm rebuild better-sqlite3`. |
| `EADDRINUSE: 3000` | `npm run dev -- -p 3001`. |
| Skrip PowerShell diblokir | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| Lupa sandi admin | Cadangkan `prisma/dev.db`, ubah `ADMIN_PASSWORD` di `.env`, lalu `npm run db:seed -- --force` (lihat catatan di bawah). |

> Catatan: seed ulang menimpa kategori, evidence, aturan, pelat, **dan menghapus seluruh jawaban pemeriksaan**. Karena itu `npm run db:seed` menolak berjalan bila sudah ada pemeriksaan, kecuali memakai `--force`. Cadangkan `prisma/dev.db` terlebih dahulu. Untuk hanya mengganti sandi, gunakan /admin/pengaturan.
