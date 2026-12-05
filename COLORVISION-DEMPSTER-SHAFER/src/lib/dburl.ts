import path from "node:path";

/** Mengubah DATABASE_URL (mis. "file:./prisma/dev.db") menjadi URL file absolut. */
export function resolveDbUrl(raw: string | undefined = process.env.DATABASE_URL): string {
  const value = raw && raw.length > 0 ? raw : "file:./prisma/dev.db";
  if (!value.startsWith("file:")) return value;
  const p = value.slice("file:".length);
  const abs = path.isAbsolute(p) ? p : path.resolve(/*turbopackIgnore: true*/ process.cwd(), p);
  return "file:" + abs;
}

export function dbFilePath(raw?: string): string {
  return resolveDbUrl(raw).slice("file:".length);
}
