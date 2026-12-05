/**
 * Uji end-to-end (Playwright) terhadap server produksi `next start`.
 * Jalankan: npm run build && npm run test:e2e
 * Memakai database sementara (e2e/tmp/e2e.db) sehingga tidak menyentuh data asli.
 */
import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { chromium } from "playwright";

const PORT = 3111, BASE = `http://localhost:${PORT}`;
const DB = path.resolve("e2e/tmp/e2e.db");
fs.rmSync("e2e/tmp", { recursive: true, force: true });
fs.mkdirSync("e2e/tmp", { recursive: true });
fs.mkdirSync("e2e/screenshots", { recursive: true });
const env = { ...process.env, DATABASE_URL: `file:${DB}`, SESSION_SECRET: "e2e-secret-e2e-secret-e2e-secret", ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "E2E#Password-77", INSECURE_COOKIES: "1", NODE_ENV: "production" };
execSync("npx tsx scripts/db-apply.ts && npx tsx prisma/seed.ts", { env, stdio: "pipe" });

const results = [];
const check = (name, ok, extra = "") => { results.push({ name, ok: !!ok, extra }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };

const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "pipe", detached: true });
const stopServer = () => { try { process.kill(-server.pid, "SIGTERM"); } catch { /* sudah berhenti */ } };
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));
if (await fetch(BASE).then(() => true, () => false)) { console.error(`Port ${PORT} sudah dipakai proses lain; hentikan dahulu.`); stopServer(); process.exit(2); }
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }

const sdb = new Database(DB, { readonly: true });
const plates = sdb.prepare("SELECT code, role, normalAnswer, protanAnswer, deutanAnswer FROM Plate ORDER BY sortOrder").all();

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const consoleErrors = [];
let expect404 = false;
page.on("console", (m) => { if (m.type() === "error" && !(expect404 && /404/.test(m.text()))) consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push(String(e)));

async function register(name, age = "27") {
  await page.goto(`${BASE}/mulai`);
  await page.fill("#name", name); await page.fill("#age", age);
  await page.selectOption("#gender", "Laki-laki"); await page.selectOption("#familyHistory", "tidak");
  await page.check("input[name=consent]");
  await page.click("button[type=submit]");
  await page.waitForURL(/\/instruksi\/CV-/);
  const code = page.url().split("/").pop();
  await page.click("text=Saya siap, mulai tes");
  await page.waitForURL(/\/tes\//);
  return code;
}
/** who: normal | deutan | protan | failcontrol */
async function takeTest(who) {
  for (let step = 0; step < 30; step++) {
    if (!/\/tes\//.test(page.url())) break;
    await page.waitForSelector("#pertanyaan");
    const label = await page.locator("text=/Pelat \\d+ dari \\d+/").first().innerText();
    const idx = Number(/Pelat (\d+) dari/.exec(label)[1]) - 1;
    const p = plates[idx];
    let answer = p.normalAnswer;
    if (who === "failcontrol" && p.role === "CONTROL") answer = "NONE";
    if (p.role === "SCREEN" && who !== "normal") answer = "NONE";
    if (p.role === "CLASSIFY") answer = who === "protan" ? p.protanAnswer : who === "deutan" ? p.deutanAnswer : p.normalAnswer;
    const before = page.url();
    await page.locator(`button:text-is("${answer === "NONE" ? "Tidak ada angka / tidak yakin" : answer}")`).first().click();
    await page.waitForFunction(([b, l]) => location.href !== b || !document.body.innerText.includes(l), [before, label], { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(150);
  }
}

try {
  // 1. Landing
  let r = await page.goto(BASE);
  check("Landing 200", r.status() === 200);
  await page.waitForSelector("img[src='/api/plate/demo']");
  check("Pelat demo termuat (gambar nyata)", await page.$eval("img[src='/api/plate/demo']", (i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: "e2e/screenshots/01-landing.png" });
  for (const p of ["/informasi", "/pemeriksaan", "/riwayat", "/validasi", "/mulai"]) { r = await page.goto(BASE + p); check(`Halaman ${p} 200`, r.status() === 200); }

  // 2. Validasi form
  await page.goto(`${BASE}/mulai`);
  await page.click("button[type=submit]");
  await page.waitForSelector("#name-err");
  const errs = (await page.locator("[role=alert]").allInnerTexts()).filter((t) => t.trim());
  check("Form menolak input kosong (nama, jenis kelamin, persetujuan)", errs.length >= 3, errs.join(" | "));
  await page.fill("#name", "Ani"); await page.fill("#age", "2"); await page.selectOption("#gender", "Perempuan"); await page.selectOption("#familyHistory", "ya");
  await page.click("button[type=submit]");
  await page.waitForSelector("#age-err");
  await page.waitForTimeout(400);
  const keep = [await page.inputValue("#name"), await page.inputValue("#age"), await page.inputValue("#gender"), await page.inputValue("#familyHistory")];
  check("Form menolak umur < 3 dan mempertahankan isian", keep.join("|") === "Ani|2|Perempuan|ya", keep.join("|"));

  // 3. Pemeriksaan deutan penuh
  const codeD = await register("Budi Deutan");
  check("Pelat kontrol tampil pertama (progres 1)", await page.locator("text=/Pelat 1 dari/").count() > 0);
  const dis = await page.locator("button:text-is('Tidak ada angka / tidak yakin')").first();
  await page.waitForFunction(() => { const i = document.querySelector("img[src^='/api/plate/K']"); return i && i.complete && i.naturalWidth > 0; });
  check("Tombol jawaban aktif setelah pelat termuat", await dis.waitFor({ state: "visible" }).then(() => page.waitForSelector("button:text-is('Tidak ada angka / tidak yakin'):not([disabled])", { timeout: 5000 })).then(() => true, () => false));
  await page.screenshot({ path: "e2e/screenshots/02-tes.png" });
  await takeTest("deutan");
  await page.waitForURL(/\/analisis\//, { timeout: 20000 });
  check("Selesai tes -> halaman analisis", true);
  await page.waitForSelector("text=Lihat hasil pemeriksaan");
  await page.waitForTimeout(3800);
  await page.screenshot({ path: "e2e/screenshots/03-analisis.png" });
  await page.click("text=Lihat hasil pemeriksaan");
  await page.waitForURL(/\/hasil\//);
  const body = await page.innerText("body");
  check("Hasil deutan: kesimpulan 'Deutan'", /Deutan.*terindikasi kuat/s.test(body));
  check("Hasil deutan: Bel = 0.7000", body.includes("0.7000"));
  await page.screenshot({ path: "e2e/screenshots/04-hasil.png", fullPage: true });
  await page.click("text=Detail perhitungan Dempster-Shafer");
  await page.waitForURL(/perhitungan/);
  const calc = await page.innerText("body");
  check("Detail DS: BPA, K, kombinasi, eksak 7/10 dan 111/400", calc.includes("Faktor konflik K") && calc.includes("7/10") && calc.includes("111/400"));
  await page.screenshot({ path: "e2e/screenshots/05-perhitungan.png", fullPage: true });

  // 4. Normal
  const codeN = await register("Citra Normal");
  await takeTest("normal");
  await page.waitForURL(/\/analisis\//, { timeout: 20000 });
  await page.goto(`${BASE}/hasil/${codeN}`);
  const bn = await page.innerText("body");
  check("Hasil normal: 'Penglihatan warna normal' dan Bel 0.9250", bn.includes("Penglihatan warna normal") && bn.includes("0.9250"));
  const nAnswers = sdb.prepare("SELECT count(*) c FROM Answer a JOIN Examination e ON e.id=a.examId WHERE e.code=?").get(codeN).c;
  check("Pengamat normal hanya menjawab 17 pelat (tes adaptif)", nAnswers === 17, `jawaban=${nAnswers}`);

  // 5. Kontrol gagal
  const codeI = await register("Dodi Kontrol");
  await takeTest("failcontrol");
  await page.waitForURL(/\/analisis\//, { timeout: 20000 });
  await page.goto(`${BASE}/hasil/${codeI}`);
  check("Kontrol gagal -> 'tidak valid'", (await page.innerText("body")).includes("Pemeriksaan tidak valid"));

  // 6. Riwayat (localStorage)
  await page.goto(`${BASE}/riwayat`);
  await page.waitForSelector("table");
  const hist = await page.innerText("table");
  check("Riwayat memuat 3 kode pemeriksaan", [codeD, codeN, codeI].every((c) => hist.includes(c)));
  await page.fill("#kode", codeD); await page.click("button:text-is('Buka')");
  await page.waitForURL(new RegExp(`/hasil/${codeD}`));
  check("Buka hasil via kode", true);
  expect404 = true;
  const missing = await page.goto(`${BASE}/hasil/CV-TIDAKADA`);
  expect404 = false;
  check("Kode tak dikenal -> 404", missing.status() === 404);

  // 7. Validasi akademik
  await page.goto(`${BASE}/validasi`);
  const v = await page.innerText("body");
  check("Halaman Validasi: semua 7 kasus sesuai", v.includes("Semua 7 kasus sesuai"));
  check("Validasi memuat konflik total ditolak (V7) dan K=9999/10000 (V6)", v.includes("Konflik total") && v.includes("9999/10000"));
  await page.screenshot({ path: "e2e/screenshots/06-validasi.png", fullPage: true });

  // 8. Admin: autentikasi
  await ctx.clearCookies();
  await page.goto(`${BASE}/admin/kategori`);
  check("Admin tanpa login -> redirect ke /admin/login", page.url().includes("/admin/login"));
  await page.fill("#username", "admin"); await page.fill("#password", "salah");
  await page.click("button[type=submit]");
  await page.waitForSelector("text=Nama pengguna atau kata sandi salah");
  check("Login salah ditolak", true);
  await page.fill("#username", "admin"); await page.fill("#password", "E2E#Password-77");
  await page.click("button[type=submit]");
  await page.waitForURL(`${BASE}/admin`);
  check("Login benar -> dashboard", (await page.innerText("body")).includes("Total pemeriksaan"));
  const cookie = (await ctx.cookies()).find((c) => c.name === "cv_admin");
  check("Cookie sesi HttpOnly + SameSite=Lax", cookie?.httpOnly && cookie.sameSite === "Lax");
  await page.screenshot({ path: "e2e/screenshots/07-admin.png" });

  // 9. CRUD kategori
  await page.goto(`${BASE}/admin/kategori`);
  await page.fill("#ncode", "T"); await page.fill("#nname", "Tritan uji"); await page.fill("#ndesc", "Kategori uji E2E");
  await page.click("button:text-is('Tambah')");
  await page.waitForSelector("text=Kategori disimpan");
  check("CRUD: tambah kategori", (await page.innerText("body")).includes("Tritan uji"));
  await page.locator("details", { hasText: "Tritan uji" }).locator("summary").click();
  await page.locator("details", { hasText: "Tritan uji" }).locator("button:text-is('Hapus')").click();
  await page.waitForSelector("text=Kategori dihapus");
  check("CRUD: hapus kategori", !(await page.innerText("body")).includes("Tritan uji"));
  await page.locator("details", { hasText: "Deutan (defisiensi hijau)" }).locator("summary").click();
  await page.locator("details", { hasText: "Deutan (defisiensi hijau)" }).locator("button:text-is('Hapus')").click();
  await page.waitForSelector("text=masih dipakai");
  check("Kategori yang dipakai aturan tidak bisa dihapus", true);

  // 10. CRUD evidence -> reliabilitas dihitung ulang server
  await page.goto(`${BASE}/admin/evidence`);
  const e1 = page.locator("details", { hasText: "Skrining merah-hijau" }).first();
  await e1.locator("summary").click();
  await e1.locator("input[name=sensitivity]").fill("0.5"); await e1.locator("input[name=specificity]").fill("0.98");
  await e1.locator("button:text-is('Simpan')").click();
  await page.waitForSelector("text=Evidence disimpan");
  check("CRUD evidence: r dihitung ulang = 0.48 (Se+Sp-1)", (await page.innerText("body")).includes("r = 0.48"));
  await page.goto(`${BASE}/admin/evidence`);
  const e1b = page.locator("details", { hasText: "Skrining merah-hijau" }).first();
  await e1b.locator("summary").click();
  await e1b.locator("input[name=sensitivity]").fill("1.7");
  await e1b.locator("input[name=sensitivity]").evaluate((el) => el.removeAttribute("max"));
  await e1b.locator("button:text-is('Simpan')").click();
  await page.waitForSelector("[role=alert]");
  check("Validasi server menolak sensitivitas > 1", true);
  await page.goto(`${BASE}/admin/evidence`);
  const e1c = page.locator("details", { hasText: "Skrining merah-hijau" }).first();
  await e1c.locator("summary").click();
  await e1c.locator("input[name=sensitivity]").fill("0.984"); await e1c.locator("input[name=specificity]").fill("0.941");
  await e1c.locator("button:text-is('Simpan')").click();
  await page.waitForSelector("text=Evidence disimpan");
  check("Parameter dikembalikan: r = 0.925", (await page.innerText("body")).includes("r = 0.925"));

  // 11. CRUD aturan & bobot
  await page.goto(`${BASE}/admin/aturan`);
  const rule = page.locator("details", { hasText: "NORMAL_PATTERN" }).first();
  await rule.locator("summary").click();
  await rule.locator("input[name=weight]").fill("0.5");
  await rule.locator("button:text-is('Simpan')").click();
  await page.waitForSelector("text=Aturan disimpan");
  check("CRUD aturan: bobot diubah 0.5", (await page.innerText("body")).includes("w=0.5"));
  const rule2 = page.locator("details", { hasText: "NORMAL_PATTERN" }).first();
  await rule2.locator("summary").click();
  await rule2.locator("input[name=weight]").fill("0");
  await rule2.locator("button:text-is('Simpan')").click();
  await page.waitForSelector("text=Aturan disimpan");

  // 12. Pelat, pengaturan, pemeriksaan
  await page.goto(`${BASE}/admin/pelat`);
  check("Admin pelat menampilkan 21 pelat", (await page.locator("form:has(input[name=normalAnswer])").count()) === 21);
  await page.goto(`${BASE}/admin/pengaturan`);
  await page.fill("#bs", "0.4"); await page.fill("#bm", "0.6");
  await page.click("form:has(#bs) button");
  await page.waitForSelector("text=tidak boleh melebihi");
  check("Pengaturan: ambang tidak konsisten ditolak", true);
  await page.goto(`${BASE}/admin/pemeriksaan`);
  check("Manajemen pemeriksaan memuat 3 data", (await page.locator("tbody tr").count()) === 3);
  await page.fill("#q", "Budi"); await page.click("button:text-is('Filter')");
  await page.waitForURL(/q=Budi/);
  check("Pencarian pemeriksaan", (await page.locator("tbody tr").count()) === 1);
  await page.click(`a:text-is("${codeD}")`);
  await page.waitForURL(/admin\/pemeriksaan\/CV-/);
  await page.click("button:text-is('Hitung ulang (KB terkini)')");
  await page.waitForSelector("text=Dihitung ulang");
  check("Hitung ulang pemeriksaan", true);
  await page.goto(`${BASE}/admin/pemeriksaan`);
  await page.locator("tr", { hasText: "Dodi Kontrol" }).locator("button:text-is('Hapus')").click();
  await page.waitForSelector("text=Pemeriksaan dihapus");
  check("Hapus pemeriksaan", (await page.locator("tbody tr").count()) === 2);

  // 13. Logout
  await page.goto(`${BASE}/admin`);
  await page.click("button:text-is('Keluar')");
  await page.waitForURL(/admin\/login/);
  await page.goto(`${BASE}/admin/pelat`);
  check("Setelah logout /admin diproteksi lagi", page.url().includes("/admin/login"));
  check("Cookie palsu ditolak", await (async () => { await ctx.addCookies([{ name: "cv_admin", value: "abc.def.ghi", url: BASE }]); await page.goto(`${BASE}/admin`); return page.url().includes("/admin/login"); })());

  // 14. Mobile
  const mctx = await browser.newContext({ viewport: { width: 375, height: 760 }, isMobile: true });
  const mp = await mctx.newPage();
  for (const [p, shot] of [["/", "m1-landing"], ["/informasi", "m2-info"], [`/hasil/${codeD}`, "m3-hasil"], [`/hasil/${codeD}/perhitungan`, "m4-perhitungan"], ["/validasi", "m5-validasi"], ["/mulai", "m6-form"]]) {
    await mp.goto(BASE + p);
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`Mobile 375px tanpa scroll horizontal halaman: ${p.replace(codeD, "…")}`, overflow <= 1, `lebih=${overflow}px`);
    await mp.screenshot({ path: `e2e/screenshots/${shot}.png` });
  }
  await mctx.close();

  check("Tidak ada error konsol browser", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
} catch (e) {
  check("Skenario E2E selesai tanpa pengecualian", false, String(e).split("\n")[0]);
  await page.screenshot({ path: "e2e/screenshots/ERROR.png" }).catch(() => {});
} finally {
  await browser.close();
  stopServer();
  const failed = results.filter((x) => !x.ok);
  fs.writeFileSync("e2e/e2e-report.json", JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  console.log(`\nE2E: ${results.length - failed.length}/${results.length} lulus`);
  if (failed.length) { console.log("Server log:\n" + serverLog.slice(-1500)); process.exit(1); }
}
