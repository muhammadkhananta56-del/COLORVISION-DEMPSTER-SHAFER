import { describe, expect, it } from "vitest";
import { FM_CAPS, fmChallenge, fmScore, lanternChallenge, lanternScore, readChallenge, signChallenge } from "../src/lib/extra-tests";

describe("penyusunan warna (skor gaya FM)", () => {
  const seed = 12345;
  const ids = (c: ReturnType<typeof fmChallenge>) => c.caps.map((x) => x.id);
  // urutan benar: cari lewat percobaan skor -> bangun dari fmScore pada permutasi yang diurutkan memakai hue (hex tidak dipakai)
  it("jumlah kotak, jangkar tetap, dan susunan awal tidak sudah terurut", () => {
    const c = fmChallenge(seed);
    expect(c.caps).toHaveLength(FM_CAPS - 2);
    expect(new Set([c.start.id, c.end.id, ...ids(c)]).size).toBe(FM_CAPS);
    expect(fmScore(seed, ids(c)).tes).toBeGreaterThan(0);
  });
  it("urutan benar menghasilkan TES 0; satu pertukaran tetangga menghasilkan TES 4", () => {
    const c = fmChallenge(seed);
    // ambil urutan benar dengan mencari permutasi tak-turun lewat skor: gunakan fmScore.correct (hex) untuk memetakan id
    const byHex = new Map(c.caps.map((x) => [x.hex, x.id]));
    const correct = fmScore(seed, ids(c)).correct.map((h) => byHex.get(h)!);
    expect(fmScore(seed, correct).tes).toBe(0);
    const sw = [...correct]; [sw[3], sw[4]] = [sw[4], sw[3]];
    expect(fmScore(seed, sw).tes).toBe(4);
  });
  it("validasi server: panjang salah, duplikat, id tak dikenal, jangkar, bukan array", () => {
    const c = fmChallenge(seed);
    expect(() => fmScore(seed, ids(c).slice(1))).toThrow();
    expect(() => fmScore(seed, [...ids(c).slice(1), ids(c)[1]])).toThrow();
    expect(() => fmScore(seed, [...ids(c).slice(1), "zzz"])).toThrow();
    expect(() => fmScore(seed, [...ids(c).slice(1), c.start.id])).toThrow();
    expect(() => fmScore(seed, "x")).toThrow();
  });
});

describe("lentera warna", () => {
  it("9 lampu: 3 merah, 3 hijau, 3 putih; skor dihitung di server", () => {
    const seq = lanternChallenge(99);
    expect(seq.filter((x) => x === "R")).toHaveLength(3);
    const perfect = lanternScore(99, seq);
    expect(perfect.correct).toBe(9);
    const swapped = lanternScore(99, seq.map((x) => (x === "R" ? "G" : x === "G" ? "R" : "W")));
    expect(swapped.redGreenSwaps).toBe(6);
    expect(swapped.correct).toBe(3);
    expect(() => lanternScore(99, seq.slice(1))).toThrow();
    expect(() => lanternScore(99, [...seq.slice(1), "X"])).toThrow();
  });
});

describe("token tantangan", () => {
  it("menolak token palsu atau jenis salah", async () => {
    const t = await signChallenge("fm", 7);
    expect(await readChallenge(t, "fm")).toBe(7);
    await expect(readChallenge(t, "ln")).rejects.toThrow();
    await expect(readChallenge(t + "x", "fm")).rejects.toThrow();
    await expect(readChallenge(undefined, "fm")).rejects.toThrow();
  });
});
