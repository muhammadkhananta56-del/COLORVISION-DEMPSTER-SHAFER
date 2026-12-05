# Catatan revisi (audit & perbaikan)
- Bug: `nextStep()` (assess.ts) menetapkan `next = null` saat pelat kontrol K-01 salah → pemeriksaan langsung final & INVALID. Sekarang alur selesai hanya bila semua pelat wajib dijawab; kontrol salah = peringatan kualitas (hasil tetap dihitung, kontrol tidak masuk DS).
- `/analisis/[code]` tidak lagi memfinalisasi pemeriksaan yang belum selesai; `finalizeExamination` menolak bila masih ada pelat wajib.
- Jawaban ganda/paralel: error unik DB (P2002) diterjemahkan; klien menyinkronkan ulang bila server menolak.
- BPA dihitung eksak (pecahan) lalu dikonversi sekali; tidak ada pembulatan 1e-6 sebelum kombinasi.
- Bel/Pl kini dihitung juga dengan FracField, ditampilkan (float vs eksak) beserta total massa.
- Beranda: contoh V3 dihitung hidup dari kasus validasi di DB.
- Uji tambahan (demonstrasi, di luar DS): /uji-tambahan (penyusunan warna gaya FM, lentera); stateless, token JWT, skor di server.
