import { defineConfig } from "prisma/config";
import { resolveDbUrl } from "./src/lib/dburl";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: resolveDbUrl() },
});
