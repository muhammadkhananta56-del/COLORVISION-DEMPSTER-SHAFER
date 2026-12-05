# Contoh hitung manual (papan tulis)

Θ = {N, P, D}. Rumus: **K = Σ_{A∩B=∅} m₁(A)·m₂(B)**, **m₁₂(C) = Σ_{A∩B=C} m₁(A)·m₂(B) / (1−K)**, **Bel(A) = Σ_{B⊆A} m(B)**, **Pl(A) = Σ_{B∩A≠∅} m(B)**.

## Kasus 1 (V1) — tanpa konflik
m₁: {P,D}=0,6 ; Θ=0,4 · m₂: {D}=0,7 ; Θ=0,3

| | {D} 0,7 | Θ 0,3 |
|---|---|---|
| **{P,D} 0,6** | {D} 0,42 | {P,D} 0,18 |
| **Θ 0,4** | {D} 0,28 | Θ 0,12 |

K = 0 → m({D}) = 0,42+0,28 = **0,70**; m({P,D}) = **0,18**; m(Θ) = **0,12**.
Bel(D)=0,70; Pl(D)=1; Bel(P)=0; Pl(P)=0,18+0,12=0,30.

## Kasus 2 (V2) — konflik parsial
m₁: {N}=0,5 ; Θ=0,5 · m₂: {P,D}=0,6 ; Θ=0,4
Irisan kosong: {N}∩{P,D} → 0,5×0,6 = **K = 0,3**; 1−K = 0,7.
{N}: 0,5×0,4 = 0,20 → 0,20/0,7 = **2/7** · {P,D}: 0,5×0,6 = 0,30 → **3/7** · Θ: 0,5×0,4 = 0,20 → **2/7**.
Bel(N) = 2/7, Pl(N) = 4/7.

## Kasus 3 (V3) — skenario aplikasi nyata
E1: {P,D}=0,925 ; Θ=0,075 · E2: {D}=0,70 ; Θ=0,30 → K=0
{D} = 0,925×0,7 + 0,075×0,7 = **0,70** · {P,D} = 0,925×0,3 = **0,2775** · Θ = 0,075×0,3 = **0,0225**
Bel({P,D}) = 0,70+0,2775 = **0,9775**.

## Kasus 4 (V4) — konflik tinggi (hipotetis)
E1: {N}=0,925 ; Θ=0,075 · E2: {D}=0,7 ; Θ=0,3 → **K = 0,925×0,7 = 0,6475**, 1−K = 0,3525
{N} = 0,2775/0,3525 = **37/47** ≈ 0,787 · {D} = 0,0525/0,3525 = **7/47** · Θ = 3/47.
Diskusi: bukti klasifikasi deutan kuat, tetapi hasil akhir masih condong normal. Mengapa? (Normalisasi membuang massa konflik secara proporsional.)

## Kasus 5 (V5) — tiga evidence bertahap
m₁: {P,D}=0,6/Θ=0,4 · m₂: {N,D}=0,5/Θ=0,5 · m₃: {D}=0,4/Θ=0,6
Langkah 1 (m₁⊕m₂): {D}=0,30, {P,D}=0,30, {N,D}=0,20, Θ=0,20 (K=0).
Langkah 2 (⊕m₃): {D}=0,58, {P,D}=0,18, {N,D}=0,12, Θ=0,12 (K=0) → {D}=29/50.

## Kasus 6 (V6) — counterexample Zadeh
m₁: {N}=0,99 ; {P}=0,01 · m₂: {D}=0,99 ; {P}=0,01 → K = 1 − 0,01×0,01 = 0,9999; seluruh massa pada {P}.
Diskusi: dua sumber hampir sepakat bahwa P *sangat tidak mungkin*, tetapi hasil menyatakan P pasti.

## Kasus 7 (V7) — K = 1
m₁: {N}=1 ; m₂: {D}=1 → 1−K = 0: kombinasi tidak terdefinisi; sistem menolak.

Semua kasus dihitung otomatis di halaman **/validasi** (hitungan tangan vs pecahan eksak vs program).
