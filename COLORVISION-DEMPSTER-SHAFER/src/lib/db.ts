import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import { resolveDbUrl } from "./dburl";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaUrl?: string };

export function makeClient(url = resolveDbUrl()): PrismaClient {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

/** Singleton; dibuat ulang bila DATABASE_URL berubah (berguna untuk pengujian). */
export function getDb(): PrismaClient {
  const url = resolveDbUrl();
  if (!globalForPrisma.prisma || globalForPrisma.prismaUrl !== url) {
    globalForPrisma.prisma = makeClient(url);
    globalForPrisma.prismaUrl = url;
  }
  return globalForPrisma.prisma;
}
