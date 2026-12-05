import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { applyMigrations } from "../scripts/db-apply";
import { makeClient } from "../src/lib/db";
import { seedDatabase } from "../prisma/seed";

export async function freshDb(seed = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cv-test-"));
  const file = path.join(dir, "test.db");
  applyMigrations(file);
  const db = makeClient("file:" + file);
  if (seed) await seedDatabase(db, { adminUser: "admin", adminPassword: "Test#Pass-1234" });
  return { db, file, cleanup: async () => { await db.$disconnect(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
