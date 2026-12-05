/**
 * Penerap migrasi offline yang kompatibel dengan `prisma migrate deploy`.
 * Membaca prisma/migrations/*\/migration.sql, menjalankannya berurutan, dan
 * mencatat ke tabel _prisma_migrations (checksum SHA-256, sama seperti Prisma).
 * Dipakai bila mesin schema-engine Prisma tidak dapat diunduh (jaringan terbatas).
 */
import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { dbFilePath } from "../src/lib/dburl";

export function applyMigrations(file = dbFilePath()): string[] {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("foreign_keys = ON");
  db.exec(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" TEXT PRIMARY KEY NOT NULL, "checksum" TEXT NOT NULL, "finished_at" DATETIME,
    "migration_name" TEXT NOT NULL, "logs" TEXT, "rolled_back_at" DATETIME,
    "started_at" DATETIME NOT NULL DEFAULT current_timestamp, "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0)`);
  const dir = path.resolve(process.cwd(), "prisma/migrations");
  const names = fs.readdirSync(dir).filter((n) => fs.statSync(path.join(dir, n)).isDirectory()).sort();
  const done = new Set(
    (db.prepare(`SELECT migration_name n FROM _prisma_migrations WHERE finished_at IS NOT NULL`).all() as { n: string }[]).map((r) => r.n),
  );
  const applied: string[] = [];
  for (const name of names) {
    if (done.has(name)) continue;
    const sql = fs.readFileSync(path.join(dir, name, "migration.sql"), "utf8");
    const checksum = crypto.createHash("sha256").update(sql).digest("hex");
    db.transaction(() => {
      db.exec(sql);
      db.prepare(
        `INSERT INTO _prisma_migrations (id, checksum, finished_at, migration_name, applied_steps_count) VALUES (?, ?, CURRENT_TIMESTAMP, ?, 1)`,
      ).run(crypto.randomUUID(), checksum, name);
    })();
    applied.push(name);
  }
  db.close();
  return applied;
}

if (process.argv[1] && process.argv[1].endsWith("db-apply.ts")) {
  const a = applyMigrations();
  console.log(a.length ? `Migrasi diterapkan: ${a.join(", ")}` : "Database sudah mutakhir.");
}
