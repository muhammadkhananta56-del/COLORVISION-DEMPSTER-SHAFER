/** Seed knowledge base ColorVision. Semua angka BPA berasal dari literatur (lihat tabel Reference & docs/DASAR-ILMIAH.md). */
import bcrypt from "bcryptjs";
import type { PrismaClient } from "../src/generated/prisma/client";
import { makeClient } from "../src/lib/db";
import { PLATE_SPECS, DESIGNS } from "../src/lib/plates/designs";
import { mulberry32, shuffle } from "../src/lib/plates/prng";
import { reliabilityFrom } from "../src/lib/assess";
import type { CaseDef } from "../src/lib/validation";

export const REFERENCES = [
  { key: "birch2010", citation: "Birch J. (2010). Identification of red-green colour deficiency: sensitivity of the Ishihara and American Optical Company (Hardy, Rand and Rittler) pseudo-isochromatic plates to identify slight anomalous trichromatism. Ophthalmic & Physiological Optics 30(5):667–671.", doi: "10.1111/j.1475-1313.2010.00770.x", url: "https://scilit.net/publications/3c5757766bbf2795acb0232048b3ce64", note: "Sensitivitas 16 pelat skrining Ishihara (transformasi + vanishing) = 98,4% pada kriteria gagal ≥3 kesalahan (97,7% pada 4 kesalahan); 486 pria trikromat anomali." },
  { key: "birch1997", citation: "Birch J. (1997). Efficiency of the Ishihara test for identifying red-green colour deficiency. Ophthalmic & Physiological Optics 17(5):403–408.", doi: "10.1016/s0275-5408(97)00022-7", url: "https://pubmed.ncbi.nlm.nih.gov/9390366/", note: "Spesifisitas 94,1% (kriteria ≥3 kesalahan) sebagaimana dikutip oleh Arnegard et al. (2022); ±85% penderita terklasifikasi benar sebagai protan/deutan sebagaimana dikutip dalam tesis Almustanyir. Angka dikutip dari sumber sekunder: verifikasi pada naskah asli sebelum publikasi." },
  { key: "arnegard2022", citation: "Arnegard S, Baraas RC, Neitz J, Hagen LA, Neitz M. (2022). The limitation of standard pseudo-isochromatic plates in identifying colour vision deficiencies when compared with genetic testing. Acta Ophthalmologica 100(7):805–812.", doi: "10.1111/aos.15103", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9614865", note: "Pembanding konservatif (acuan genotipe): Ishihara 24 pelat, ≥3 kesalahan, pria: sensitivitas 0,50, spesifisitas 0,98. Juga: prevalensi merah-hijau 8–10% pria dan ±0,5% wanita (Kaukasia)." },
  { key: "almustanyir", citation: "Almustanyir A. Computerized and Non-Computerized Colour Vision Tests. Tesis, University of Waterloo.", doi: null, url: "https://uwspace.uwaterloo.ca/handle/10012/8599", note: "Melaporkan ±85% klasifikasi protan/deutan benar pada Ishihara, sejalan dengan Birch (1997)." },
  { key: "ishihara-protan", citation: "Studi klinis perbandingan Ishihara, HRR, dan uji lain untuk membedakan protan dan deutan (naskah final; metadata penulis perlu diverifikasi).", doi: null, url: "https://core.ac.uk/download/385853994.pdf", note: "Melaporkan bahwa Ishihara salah mengklasifikasikan seluruh 18 protanop sebagai deutan: dasar peringatan keterbatasan klasifikasi." },
  { key: "machado2009", citation: "Machado GM, Oliveira MM, Fernandes LAF. (2009). A physiologically-based model for simulation of color vision deficiency. IEEE Transactions on Visualization and Computer Graphics 15(6):1291–1298.", doi: "10.1109/TVCG.2009.113", url: null, note: "Matriks simulasi protanopia/deuteranopia untuk verifikasi desain pelat." },
  { key: "ottosson2020", citation: "Ottosson B. (2020). A perceptual color space for image processing (OKLab).", doi: null, url: "https://bottosson.github.io/posts/oklab/", note: "Ruang warna untuk perancangan dan metrik pelat." },
  { key: "dempster1967", citation: "Dempster AP. (1967). Upper and lower probabilities induced by a multivalued mapping. Annals of Mathematical Statistics 38(2):325–339.", doi: "10.1214/aoms/1177698950", url: null, note: "Aturan kombinasi Dempster." },
  { key: "shafer1976", citation: "Shafer G. (1976). A Mathematical Theory of Evidence. Princeton University Press.", doi: null, url: null, note: "Mass function, Belief, Plausibility, discounting." },
  { key: "zadeh1986", citation: "Zadeh LA. (1986). A simple view of the Dempster-Shafer theory of evidence and its implication for the rule of combination. AI Magazine 7(2):85–90.", doi: null, url: null, note: "Contoh konflik tinggi (counterexample Zadeh) pada kasus validasi V6." },
];

export const CATEGORIES = [
  { code: "N", name: "Penglihatan warna normal", description: "Tidak terindikasi gangguan penglihatan warna merah-hijau pada pemeriksaan ini. Tidak menyingkirkan tritan, akromatopsia, atau defisiensi didapat.", sortOrder: 1 },
  { code: "P", name: "Protan (defisiensi merah)", description: "Gangguan fungsi kerucut-L (protanomali/protanopia). Merah tampak lebih gelap dan mudah tertukar dengan hijau/cokelat.", sortOrder: 2 },
  { code: "D", name: "Deutan (defisiensi hijau)", description: "Gangguan fungsi kerucut-M (deuteranomali/deuteranopia), bentuk tersering. Hijau dan merah mudah tertukar.", sortOrder: 3 },
];

const Y = reliabilityFrom("YOUDEN", { sensitivity: 0.984, specificity: 0.941 })!; // 0.925
const A = reliabilityFrom("ACCURACY", { accuracy: 0.85 })!; // 0.70

export const SETTINGS = [
  { key: "bel_strong", value: "0.70", description: "Ambang Bel untuk kesimpulan 'terindikasi kuat'. Parameter kebijakan keputusan (bukan data empiris); tetapkan bersama pakar." },
  { key: "bel_moderate", value: "0.50", description: "Ambang Bel untuk kesimpulan 'terindikasi sedang'. Parameter kebijakan keputusan (bukan data empiris)." },
];

export const VALIDATION_CASES: CaseDef[] = [
  { code: "V1", title: "Dua evidence tanpa konflik (kasus aplikasi sederhana)", description: "m1: {P,D}=0,6 ; Θ=0,4.  m2: {D}=0,7 ; Θ=0,3.  Tidak ada irisan kosong sehingga K=0.", frame: ["N", "P", "D"], evidences: [{ label: "m1", masses: [{ set: ["P", "D"], mass: "0.6" }, { set: ["*"], mass: "0.4" }] }, { label: "m2", masses: [{ set: ["D"], mass: "0.7" }, { set: ["*"], mass: "0.3" }] }], expected: { K: ["0"], final: { D: "7/10", "P|D": "9/50", "N|P|D": "3/25" }, bel: { D: "7/10", P: "0" }, pl: { D: "1", P: "3/10" } } },
  { code: "V2", title: "Dua evidence dengan konflik parsial", description: "m1: {N}=0,5 ; Θ=0,5.  m2: {P,D}=0,6 ; Θ=0,4.  K = 0,5×0,6 = 0,3 sehingga penyebut normalisasi = 0,7.", frame: ["N", "P", "D"], evidences: [{ label: "m1", masses: [{ set: ["N"], mass: "0.5" }, { set: ["*"], mass: "0.5" }] }, { label: "m2", masses: [{ set: ["P", "D"], mass: "0.6" }, { set: ["*"], mass: "0.4" }] }], expected: { K: ["3/10"], final: { N: "2/7", "P|D": "3/7", "N|P|D": "2/7" }, bel: { N: "2/7", "P|D": "3/7" }, pl: { N: "4/7", "P|D": "5/7" } } },
  { code: "V3", title: "Skenario nyata: E1 positif + E2 pola deutan (bobot seed)", description: "E1 (reliabilitas 0,925): {P,D}=0,925 ; Θ=0,075.  E2 (reliabilitas 0,70): {D}=0,70 ; Θ=0,30.", frame: ["N", "P", "D"], evidences: [{ label: "E1", masses: [{ set: ["P", "D"], mass: "0.925" }, { set: ["*"], mass: "0.075" }] }, { label: "E2", masses: [{ set: ["D"], mass: "0.7" }, { set: ["*"], mass: "0.3" }] }], expected: { K: ["0"], final: { D: "7/10", "P|D": "111/400", "N|P|D": "9/400" }, bel: { N: "0", P: "0", D: "7/10", "P|D": "391/400", "N|P|D": "1" }, pl: { N: "9/400", P: "3/10", D: "1", "P|D": "1", "N|P|D": "1" } } },
  { code: "V4", title: "Konflik tinggi: E1 negatif vs E2 pola deutan (hipotetis)", description: "Skenario hipotetis (dalam aplikasi E2 hanya dijalankan bila E1 positif) untuk memperlihatkan perilaku K besar. E1: {N}=0,925 ; Θ=0,075.  E2: {D}=0,7 ; Θ=0,3.  K=0,925×0,7=0,6475.", frame: ["N", "P", "D"], evidences: [{ label: "E1", masses: [{ set: ["N"], mass: "0.925" }, { set: ["*"], mass: "0.075" }] }, { label: "E2", masses: [{ set: ["D"], mass: "0.7" }, { set: ["*"], mass: "0.3" }] }], expected: { K: ["259/400"], final: { N: "37/47", D: "7/47", "N|P|D": "3/47" }, bel: { N: "37/47", D: "7/47" }, pl: { N: "40/47", D: "10/47" } } },
  { code: "V5", title: "Tiga evidence bertahap (untuk papan tulis)", description: "m1: {P,D}=0,6/Θ=0,4.  m2: {N,D}=0,5/Θ=0,5.  m3: {D}=0,4/Θ=0,6.  Hitung (m1⊕m2) lalu ⊕m3; K=0 pada kedua langkah.", frame: ["N", "P", "D"], evidences: [{ label: "m1", masses: [{ set: ["P", "D"], mass: "0.6" }, { set: ["*"], mass: "0.4" }] }, { label: "m2", masses: [{ set: ["N", "D"], mass: "0.5" }, { set: ["*"], mass: "0.5" }] }, { label: "m3", masses: [{ set: ["D"], mass: "0.4" }, { set: ["*"], mass: "0.6" }] }], expected: { K: ["0", "0"], final: { D: "29/50", "P|D": "9/50", "N|D": "3/25", "N|P|D": "3/25" }, bel: { D: "29/50", P: "0", N: "0" }, pl: { D: "1", P: "3/10", N: "6/25" } } },
  { code: "V6", title: "Counterexample Zadeh (konflik hampir total)", description: "m1: {N}=0,99 ; {P}=0,01.  m2: {D}=0,99 ; {P}=0,01.  K=0,9999 dan seluruh massa jatuh pada {P}: perilaku khas aturan Dempster saat konflik sangat tinggi (Zadeh, 1986).", frame: ["N", "P", "D"], evidences: [{ label: "m1", masses: [{ set: ["N"], mass: "0.99" }, { set: ["P"], mass: "0.01" }] }, { label: "m2", masses: [{ set: ["D"], mass: "0.99" }, { set: ["P"], mass: "0.01" }] }], expected: { K: ["9999/10000"], final: { P: "1" }, bel: { P: "1" }, pl: { P: "1", N: "0" } } },
  { code: "V7", title: "Konflik total (K = 1): kombinasi tidak terdefinisi", description: "m1: {N}=1.  m2: {D}=1.  Tidak ada irisan sehingga 1−K=0; sistem harus menolak, bukan membagi dengan nol.", frame: ["N", "P", "D"], evidences: [{ label: "m1", masses: [{ set: ["N"], mass: "1" }] }, { label: "m2", masses: [{ set: ["D"], mass: "1" }] }], expected: { error: true } },
];

const POOL = ["12", "3", "5", "6", "7", "8", "15", "16", "29", "45", "57", "73", "74", "2", "35", "42", "97", "68", "26", "9"];

export async function seedDatabase(db: PrismaClient, opts: { adminUser?: string; adminPassword?: string } = {}) {
  await db.$transaction([
    db.answer.deleteMany(), db.plate.deleteMany(), db.outcome.deleteMany(), db.evidence.deleteMany(),
    db.category.deleteMany(), db.reference.deleteMany(), db.setting.deleteMany(), db.validationCase.deleteMany(),
  ]);
  await db.reference.createMany({ data: REFERENCES });
  await db.category.createMany({ data: CATEGORIES });
  await db.setting.createMany({ data: SETTINGS });
  await db.validationCase.createMany({ data: VALIDATION_CASES.map((v, i) => ({ code: v.code, title: v.title, description: v.description, frame: JSON.stringify(v.frame), evidences: JSON.stringify(v.evidences), expected: JSON.stringify(v.expected), sortOrder: i })) });

  const e0 = await db.evidence.create({ data: { code: "E0", name: "Pelat kontrol (validitas pemeriksaan)", description: "Pelat yang terbaca oleh semua orang. Bila salah dijawab, pemeriksaan tetap dilanjutkan dan hasil diberi peringatan kualitas (layar/pencahayaan/atensi). Tidak ikut dikombinasikan dalam Dempster-Shafer.", kind: "CONTROL", reliability: 0, reliabilityMethod: "MANUAL", calibration: "LITERATURE", sortOrder: 0 } });
  const e1 = await db.evidence.create({
    data: {
      code: "E1", name: "Skrining merah-hijau (16 pelat)", description: "Jumlah kesalahan pada 16 pelat skrining pseudoisokromatik. Kriteria gagal: ≥3 kesalahan (Birch 2010). BPA: reliabilitas = Sensitivitas + Spesifisitas − 1 (indeks Youden), massa sisa ke Θ.",
      kind: "SCREENING", sensitivity: 0.984, specificity: 0.941, reliability: Y, reliabilityMethod: "YOUDEN", calibration: "LITERATURE", referenceKeys: JSON.stringify(["birch2010", "birch1997", "arnegard2022"]), sortOrder: 1,
      outcomes: { create: [
        { code: "POSITIVE", label: "Gagal skrining (≥3 kesalahan)", description: "Mendukung himpunan {P, D}: gangguan merah-hijau.", minErrors: 3, maxErrors: null, focalSet: JSON.stringify(["P", "D"]), weight: 1, sortOrder: 1 },
        { code: "NEGATIVE", label: "Lulus skrining (≤2 kesalahan)", description: "Mendukung {N}: tidak ada gangguan merah-hijau.", minErrors: 0, maxErrors: 2, focalSet: JSON.stringify(["N"]), weight: 1, sortOrder: 2 },
      ] },
    },
  });
  const e2 = await db.evidence.create({
    data: {
      code: "E2", name: "Klasifikasi protan/deutan (4 pelat)", description: "Hanya dijalankan bila E1 positif. Pola jawaban mayoritas menentukan dukungan ke {P} atau {D}. BPA: reliabilitas = 2×akurasi − 1 (informedness untuk dua kelas seimbang).",
      kind: "CLASSIFICATION", requires: "E1:POSITIVE", accuracy: 0.85, reliability: A, reliabilityMethod: "ACCURACY", calibration: "PROVISIONAL", referenceKeys: JSON.stringify(["birch1997", "almustanyir", "ishihara-protan"]), sortOrder: 2,
      outcomes: { create: [
        { code: "PROTAN_PATTERN", label: "Pola protan", description: "Mayoritas jawaban sesuai pola protan.", focalSet: JSON.stringify(["P"]), weight: 1, sortOrder: 1 },
        { code: "DEUTAN_PATTERN", label: "Pola deutan", description: "Mayoritas jawaban sesuai pola deutan.", focalSet: JSON.stringify(["D"]), weight: 1, sortOrder: 2 },
        { code: "NORMAL_PATTERN", label: "Pola normal", description: "Tidak ada data reliabilitas terpublikasi untuk pola ini: bobot 0 (massa penuh ke Θ). Naikkan bobot hanya bila ada data pakar.", focalSet: JSON.stringify(["N"]), weight: 0, sortOrder: 3 },
        { code: "INCONCLUSIVE", label: "Tidak konklusif", description: "Pola seri atau tidak dikenali: tidak menambah informasi (massa penuh ke Θ).", focalSet: JSON.stringify(["*"]), weight: 1, sortOrder: 4 },
      ] },
    },
  });
  const evId: Record<string, number> = { E0: e0.id, E1: e1.id, E2: e2.id };
  let order = 0;
  for (const s of PLATE_SPECS) {
    const rnd = mulberry32(s.seed + 7);
    const distract = shuffle(POOL.filter((x) => x !== s.text && x !== s.text[0] && x !== s.text[s.text.length - 1]), rnd).slice(0, 2);
    const set = s.role === "CLASSIFY" ? [s.text, s.text[0], s.text[1], s.text.split("").reverse().join(""), ...distract.slice(0, 1)] : [s.text, ...distract];
    const options = shuffle([...new Set(set)], rnd).concat(["NONE"]);
    await db.plate.create({
      data: {
        code: s.code, evidenceId: evId[s.evidence], role: s.role, seed: s.seed, normalAnswer: s.text,
        protanAnswer: s.role === "CLASSIFY" ? s.text[1] : null, deutanAnswer: s.role === "CLASSIFY" ? s.text[0] : null,
        options: JSON.stringify(options), design: JSON.stringify({ name: s.design, ...DESIGNS[s.design] }), sortOrder: order++,
      },
    });
  }
  const username = opts.adminUser ?? process.env.ADMIN_USERNAME ?? "admin";
  const password = opts.adminPassword ?? process.env.ADMIN_PASSWORD ?? "ColorVision#2026";
  const passwordHash = await bcrypt.hash(password, 10);
  await db.admin.upsert({ where: { username }, update: { passwordHash }, create: { username, passwordHash } });
  return { admin: username };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  const db = makeClient();
  (async () => {
    const n = await db.examination.count();
    if (n > 0 && !process.argv.includes("--force")) {
      console.error(`Ditolak: ada ${n} pemeriksaan tersimpan. Seed ulang menghapus seluruh jawaban pemeriksaan.\nCadangkan prisma/dev.db lalu jalankan: npm run db:seed -- --force`);
      process.exitCode = 1;
      return;
    }
    const r = await seedDatabase(db);
    console.log(`Seed selesai. Admin: ${r.admin}`);
  })().finally(() => db.$disconnect());
}
