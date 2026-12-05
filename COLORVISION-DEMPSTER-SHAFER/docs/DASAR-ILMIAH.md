# Dasar ilmiah angka BPA

Prinsip: **tidak ada angka evidence tanpa sumber.** Yang belum punya sumber diberi massa nol (seluruh massa ke Θ) atau ditandai *sementara*.

## 1. Frame of discernment
Θ = {N (normal), P (protan), D (deutan)}. Tritan, akromatopsia, dan defisiensi didapat **sengaja tidak dimodelkan**: pelat pseudoisokromatik tidak mengujinya dan tidak ditemukan data sensitivitas/spesifisitas yang dapat dipertanggungjawabkan untuk pelat tritan. Hasil "normal" berarti *tidak terindikasi gangguan merah-hijau*. Admin dapat menambah kategori bila kelak ada data.

## 2. Dari data uji diagnostik ke BPA
Evidence adalah **hasil satu kelompok pemeriksaan**, bukan jawaban satu pelat. Reliabilitas *r* ∈ [0,1] menentukan massa himpunan fokal (diskon Shafer, 1976):

m(A) = r × w,  m(Θ) = 1 − r × w   (w = bobot aturan, default 1)

| Evidence | Rumus r | Data | r |
|---|---|---|---|
| E1 skrining 16 pelat, gagal bila ≥3 kesalahan | **Indeks Youden** r = Se + Sp − 1 | Se = 0,984 (Birch 2010); Sp = 0,941 (Birch 1997, dikutip Arnegard dkk. 2022) | **0,925** |
| E2 klasifikasi 4 pelat (hanya bila E1 positif) | r = 2 × akurasi − 1 (informedness dua kelas seimbang) | akurasi ±0,85 (Birch 1997, dikutip dalam tesis Almustanyir) | **0,70** |

Alasan memakai Youden: r = 0 bila tes tidak informatif (Se + Sp = 1) sehingga massa penuh ke Θ (ketidaktahuan), dan r = 1 hanya bila tes sempurna. **Ini pilihan pemodelan sistem, bukan angka dari literatur**; yang berasal dari literatur adalah Se, Sp, dan akurasi. Pemilihan transformasi ini perlu dikonfirmasi pakar.

Pemetaan hasil → himpunan fokal:
- E1 POSITIVE → {P, D}; NEGATIVE → {N}
- E2 PROTAN_PATTERN → {P}; DEUTAN_PATTERN → {D}; NORMAL_PATTERN → {N} dengan **bobot 0** (tidak ada data reliabilitas); INCONCLUSIVE → Θ

## 3. Ketidakpastian sumber (dilaporkan, bukan disembunyikan)
- Arnegard dkk. (2022), acuan genotipe, Ishihara 24 pelat, ≥3 kesalahan: **Se 0,50, Sp 0,98** (r = 0,48). Selisih dengan Birch sangat besar karena acuan berbeda (anomaloskop vs genotipe) dan sampel kecil. Halaman /validasi memuat analisis sensitivitas kedua set.
- Angka Birch 1997 dikutip melalui sumber sekunder; **verifikasi pada naskah asli sebelum publikasi**. DOI pada tabel Reference perlu diperiksa ulang.
- Naskah yang melaporkan Ishihara salah mengklasifikasikan seluruh protanop sebagai deutan menjadi dasar peringatan bahwa E2 lemah; E2 ditandai **PROVISIONAL**.

## 4. Batas validitas yang harus diakui
1. Angka literatur berasal dari **pelat cetak standar**, bukan pelat digital buatan ColorVision. Pelat digital belum divalidasi klinis; transfer angka adalah asumsi.
2. Pelat dibuat prosedural dan diverifikasi hanya dengan **simulasi dikromasi** (Machado 2009) + d′. Itu bukan pengganti uji pada pengamat nyata, terutama trikromat anomali.
3. Margin simulasi klasifikasi protan/deutan hanya moderat (≈0,2 pada skala rasio), konsisten dengan lemahnya kemampuan pelat membedakan keduanya.
4. DS mengasumsikan evidence **independen**. E1 dan E2 berasal dari orang yang sama dan pelat sejenis; independensi tidak terjamin.
5. Aturan Dempster dapat berperilaku kontra-intuitif saat konflik tinggi (contoh Zadeh, kasus V6).
6. Ambang keputusan (Bel ≥ 0,70 kuat; ≥ 0,50 sedang) adalah **parameter kebijakan**, bukan data empiris.
7. Layar tidak dikalibrasi; kondisi cahaya tidak terkontrol.

## 5. Yang diperlukan untuk validitas klinis
Uji pada sampel dengan acuan anomaloskop (Nagel), analisis ROC untuk menentukan kriteria dan reliabilitas pelat digital, kalibrasi layar, dan penetapan ambang bersama dokter mata/optometris.
