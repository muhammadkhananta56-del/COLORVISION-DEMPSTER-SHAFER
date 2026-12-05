import fs from "node:fs";
import { dbFilePath } from "../src/lib/dburl";
import { applyMigrations } from "./db-apply";
import { makeClient } from "../src/lib/db";
import { seedDatabase } from "../prisma/seed";

const f = dbFilePath();
for (const s of ["", "-journal", "-wal", "-shm"]) fs.rmSync(f + s, { force: true });
applyMigrations(f);
const db = makeClient();
seedDatabase(db).then(() => console.log("Database direset dan di-seed ulang.")).finally(() => db.$disconnect());
