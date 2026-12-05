# [Judul] Sistem Pakar Skrining Gangguan Penglihatan Warna Merah-Hijau Berbasis Teori Dempster-Shafer dengan Perhitungan Transparan

**Penulis:** [Nama¹, Nama²] · **Afiliasi:** [...] · **Korespondensi:** [email]

## Abstrak
Latar belakang: [prevalensi gangguan warna merah-hijau; keterbatasan skrining mandiri]. Tujuan: [merancang dan memvalidasi sistem pakar skrining berbasis Dempster-Shafer]. Metode: [pelat pseudoisokromatik prosedural, BPA dari sensitivitas/spesifisitas literatur, kombinasi Dempster, Bel/Pl]. Hasil: [akurasi/kesesuaian pada N = ... partisipan terhadap anomaloskop; kesesuaian hitung manual vs program 7/7 kasus]. Simpulan: [...]. 
**Kata kunci:** sistem pakar; Dempster-Shafer; buta warna; pelat pseudoisokromatik; skrining.

## 1. Pendahuluan
1.1 Gangguan penglihatan warna (prevalensi, dampak). 1.2 Keterbatasan pelat Ishihara dan skrining daring. 1.3 Teori Dempster-Shafer untuk penalaran dengan ketidakpastian. 1.4 Kesenjangan penelitian dan kontribusi. [Sitasi: Arnegard dkk. 2022; Birch 1997, 2010; Dempster 1967; Shafer 1976]

## 2. Tinjauan pustaka
2.1 Fisiologi dan klasifikasi CVD. 2.2 Uji penglihatan warna (pelat, anomaloskop, D-15, genetik). 2.3 Sistem pakar pada skrining kesehatan. 2.4 Teori evidence dan kritiknya (Zadeh 1986).

## 3. Metode
3.1 *Frame of discernment* Θ = {N, P, D} dan justifikasi cakupan. 
3.2 *Evidence* E1 (skrining 16 pelat, ≥3 kesalahan) dan E2 (klasifikasi 4 pelat, bersyarat E1 positif).
3.3 *BPA*: r = Se + Sp − 1; r = 2·akurasi − 1; m(A) = r·w; m(Θ) = 1 − r·w. Tabel parameter dan sumber: [Tabel 1].
3.4 Kombinasi Dempster, K, Bel, Pl (persamaan 1–4). 
3.5 Aturan keputusan R0–R4 dan penetapan ambang [jelaskan prosedur penetapan bersama pakar].
3.6 Rancangan pelat dan verifikasi simulasi (Machado 2009; OKLab; d′).
3.7 Desain studi validasi: populasi, kriteria inklusi/eksklusi, standar acuan (anomaloskop Nagel), kalibrasi layar, persetujuan etik [no. komite etik], analisis (sensitivitas, spesifisitas, ROC, κ Cohen, interval kepercayaan Wilson).
3.8 Implementasi: Next.js, Prisma/SQLite; verifikasi perangkat lunak.

## 4. Hasil
4.1 Verifikasi perhitungan: tujuh kasus (V1–V7); hitungan tangan = pecahan eksak = program (|Δ| < 1e-12). [Tabel 2]
4.2 Verifikasi pelat: d′ normal vs protan/deutan tersimulasi. [Tabel 3]
4.3 Uji fungsional: [47 uji unit/integrasi; 49 pemeriksaan E2E].
4.4 Validasi klinis: [matriks konfusi; sensitivitas/spesifisitas E1 dan sistem; akurasi klasifikasi protan/deutan; kurva ROC].
4.5 Analisis sensitivitas parameter (set Birch vs Arnegard). [Tabel 4]

## 5. Pembahasan
Interpretasi; perbandingan dengan Ishihara cetak dan aplikasi lain; perilaku aturan Dempster pada konflik tinggi; dampak asumsi independensi E1–E2; sumber ketidakpastian parameter; keterbatasan (pelat digital, layar tak terkalibrasi, tritan tidak dinilai, populasi lokal); implikasi.

## 6. Simpulan dan saran
[...]

## Pernyataan etik, pendanaan, dan ketersediaan data
[...]

## Daftar pustaka
Arnegard S, dkk. (2022) Acta Ophthalmol 100(7):805–812. · Birch J. (1997) Ophthalmic Physiol Opt 17(5):403–408. · Birch J. (2010) Ophthalmic Physiol Opt 30(5):667–671. · Dempster AP. (1967) Ann Math Stat 38(2):325–339. · Machado GM dkk. (2009) IEEE TVCG 15(6):1291–1298. · Shafer G. (1976) *A Mathematical Theory of Evidence*. · Zadeh LA. (1986) AI Magazine 7(2):85–90.
> **Verifikasi semua DOI, volume, dan halaman pada sumber asli sebelum submit**; sebagian angka (Birch 1997) dikutip dari sumber sekunder.

## Lampiran
A. Skema basis data. B. Seed knowledge base. C. Kode sumber. D. Contoh perhitungan papan tulis.
