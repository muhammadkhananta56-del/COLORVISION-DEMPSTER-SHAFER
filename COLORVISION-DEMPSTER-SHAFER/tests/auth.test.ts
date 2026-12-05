import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import type { PrismaClient } from "../src/generated/prisma/client";
import { checkRate, clearFailures, recordFailure, signSession, verifyLogin, verifySession } from "../src/lib/auth";
import { freshDb } from "./helpers";

let db: PrismaClient, cleanup: () => Promise<void>;
beforeAll(async () => { ({ db, cleanup } = await freshDb()); });
afterAll(async () => { await cleanup(); });

describe("autentikasi admin", () => {
  it("login benar/salah/tak dikenal; hash bcrypt tersimpan (bukan teks biasa)", async () => {
    expect(await verifyLogin(db, "admin", "Test#Pass-1234")).toMatchObject({ username: "admin" });
    expect(await verifyLogin(db, "admin", "salah")).toBeNull();
    expect(await verifyLogin(db, "tidak-ada", "Test#Pass-1234")).toBeNull();
    const a = await db.admin.findUniqueOrThrow({ where: { username: "admin" } });
    expect(a.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(a.passwordHash).not.toContain("Test#Pass");
  });
  it("sesi JWT: valid, kedaluwarsa, dirusak, algoritma/secret lain ditolak", async () => {
    const t = await signSession(1, "admin");
    expect(await verifySession(t)).toEqual({ id: 1, username: "admin" });
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession(t.slice(0, -3) + "abc")).toBeNull();
    expect(await verifySession(await signSession(1, "admin", -10))).toBeNull();
    const forged = await new SignJWT({ sub: "1", username: "admin" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(new TextEncoder().encode("secret-lain-yang-panjang-sekali"));
    expect(await verifySession(forged)).toBeNull();
  });
  it("pembatas percobaan: 5 gagal -> terkunci 10 menit, lalu pulih", () => {
    const k = "ip:test", t0 = 1_000_000;
    for (let i = 0; i < 5; i++) { expect(checkRate(k, t0)).toBe(true); recordFailure(k, t0); }
    expect(checkRate(k, t0 + 1000)).toBe(false);
    expect(checkRate(k, t0 + 11 * 60_000)).toBe(true);
    clearFailures(k);
    expect(checkRate(k, t0)).toBe(true);
  });
});
