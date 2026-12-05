import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { PrismaClient } from "../generated/prisma/client";

export const SESSION_COOKIE = "cv_admin";
export const secretKey = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET (min. 16 karakter) wajib diisi pada produksi.");
    return new TextEncoder().encode("dev-only-secret-change-me-please");
  }
  return new TextEncoder().encode(s);
};

export async function signSession(adminId: number, username: string, ttlSeconds = 60 * 60 * 8) {
  return new SignJWT({ sub: String(adminId), username }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${ttlSeconds}s`).sign(secretKey());
}
export async function verifySession(token: string | undefined): Promise<{ id: number; username: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return { id: Number(payload.sub), username: String(payload.username) };
  } catch {
    return null;
  }
}

/** Pembatas percobaan login (in-memory): 5 gagal per 10 menit per kunci. */
const attempts = new Map<string, { n: number; first: number }>();
export function checkRate(key: string, now = Date.now()): boolean {
  const a = attempts.get(key);
  if (!a || now - a.first > 10 * 60_000) return true;
  return a.n < 5;
}
export function recordFailure(key: string, now = Date.now()) {
  const a = attempts.get(key);
  if (!a || now - a.first > 10 * 60_000) attempts.set(key, { n: 1, first: now });
  else a.n++;
}
export const clearFailures = (key: string) => void attempts.delete(key);

const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);
export async function verifyLogin(db: PrismaClient, username: string, password: string) {
  const admin = await db.admin.findUnique({ where: { username } });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH); // waktu konstan terhadap username tak dikenal
  return admin && ok ? { id: admin.id, username: admin.username } : null;
}
