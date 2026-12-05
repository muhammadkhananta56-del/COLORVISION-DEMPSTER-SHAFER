import { describe, expect, it } from "vitest";
import { FloatField as F, FracField as X, TotalConflictError, DempsterShaferError, belief, combine, combineAll, makeMass, plausibility, setKey } from "../src/lib/ds/engine";
import { Frac } from "../src/lib/ds/fraction";
import { VALIDATION_CASES } from "../prisma/seed";
import { runCase } from "../src/lib/validation";

const frame = ["N", "P", "D"];
const mf = (items: [string[], number][]) => makeMass(F, frame, items.map(([set, mass]) => ({ set, mass })));

describe("Frac (rasional eksak)", () => {
  it("parse & aritmetika", () => {
    expect(Frac.parse("0.925").toString()).toBe("37/40");
    expect(Frac.parse("3/6").toString()).toBe("1/2");
    expect(Frac.parse("0.6").mul(Frac.parse("0.7")).toString()).toBe("21/50");
    expect(Frac.parse("1").sub(Frac.parse("0.3")).toString()).toBe("7/10");
    expect(() => Frac.parse("abc")).toThrow();
    expect(() => new Frac(1n, 0n)).toThrow();
  });
});

describe("Mass function", () => {
  it("menolak massa negatif, total ≠ 1, himpunan kosong/tak dikenal", () => {
    expect(() => mf([[["N"], -0.1], [["*"], 1.1]])).toThrow(DempsterShaferError);
    expect(() => mf([[["N"], 0.5]])).toThrow(/Total massa/);
    expect(() => makeMass(F, frame, [{ set: ["Z"], mass: 1 }])).toThrow(/tidak ada di frame/);
    expect(() => makeMass(F, frame, [{ set: [], mass: 1 }])).toThrow(/kosong/);
  });
  it("mengakumulasi himpunan yang sama & Θ ekuivalen himpunan penuh", () => {
    const m = mf([[["P"], 0.2], [["P"], 0.3], [["*"], 0.5]]);
    expect(m.get(setKey(frame, ["P"]))).toBeCloseTo(0.5, 12);
    expect(setKey(frame, ["*"])).toBe("N|P|D");
    expect(setKey(frame, ["D", "N", "P"])).toBe("N|P|D");
  });
});

describe("Aturan kombinasi Dempster", () => {
  it("contoh V1 dihitung tangan: K=0, m(D)=0,7", () => {
    const c = combine(F, frame, mf([[["P", "D"], 0.6], [["*"], 0.4]]), mf([[["D"], 0.7], [["*"], 0.3]]));
    expect(c.K).toBeCloseTo(0, 12);
    expect(c.result.get("D")).toBeCloseTo(0.7, 12);
    expect(c.result.get("P|D")).toBeCloseTo(0.18, 12);
    expect(c.result.get("N|P|D")).toBeCloseTo(0.12, 12);
  });
  it("normalisasi: total hasil = 1 dan K = Σ irisan kosong", () => {
    const m1 = mf([[["N"], 0.5], [["P"], 0.2], [["*"], 0.3]]);
    const m2 = mf([[["D"], 0.4], [["N", "P"], 0.4], [["*"], 0.2]]);
    const c = combine(F, frame, m1, m2);
    const empty = c.rows.filter((r) => r.intersection === "").reduce((s, r) => s + r.product, 0);
    expect(c.K).toBeCloseTo(empty, 12);
    expect([...c.result.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(c.normalizer).toBeCloseTo(1 - c.K, 12);
  });
  it("komutatif, asosiatif, dan identitas (massa vakum)", () => {
    const a = mf([[["P", "D"], 0.6], [["*"], 0.4]]), b = mf([[["N", "D"], 0.5], [["*"], 0.5]]), c = mf([[["D"], 0.4], [["*"], 0.6]]);
    const vac = mf([[["*"], 1]]);
    const same = (x: Map<string, number>, y: Map<string, number>) => { expect(new Set(x.keys())).toEqual(new Set(y.keys())); for (const [k, v] of x) expect(v).toBeCloseTo(y.get(k)!, 12); };
    same(combine(F, frame, a, b).result, combine(F, frame, b, a).result);
    same(combine(F, frame, combine(F, frame, a, b).result, c).result, combine(F, frame, a, combine(F, frame, b, c).result).result);
    same(combine(F, frame, a, vac).result, a);
  });
  it("konflik total (K=1) memicu TotalConflictError", () => {
    expect(() => combine(F, frame, mf([[["N"], 1]]), mf([[["D"], 1]]))).toThrow(TotalConflictError);
    expect(() => combine(X, frame, makeMass(X, frame, [{ set: ["N"], mass: "1" }]), makeMass(X, frame, [{ set: ["D"], mass: "1" }]))).toThrow(TotalConflictError);
  });
  it("combineAll tanpa evidence ditolak", () => { expect(() => combineAll(F, frame, [])).toThrow(); });
});

describe("Belief & Plausibility", () => {
  const m = mf([[["D"], 0.3], [["P", "D"], 0.3], [["N", "D"], 0.2], [["*"], 0.2]]);
  it("Bel ≤ Pl, Bel(Θ)=Pl(Θ)=1, dan Pl(A)=1−Bel(¬A)", () => {
    for (const A of [["N"], ["P"], ["D"], ["P", "D"], ["N", "D"], ["N", "P"]]) {
      const comp = frame.filter((c) => !A.includes(c));
      const bel = belief(F, m, A, frame), pl = plausibility(F, m, A, frame);
      expect(bel).toBeLessThanOrEqual(pl + 1e-12);
      expect(pl).toBeCloseTo(1 - belief(F, m, comp, frame), 12);
    }
    expect(belief(F, m, ["*"], frame)).toBeCloseTo(1, 12);
    expect(plausibility(F, m, ["*"], frame)).toBeCloseTo(1, 12);
  });
  it("nilai terhitung tangan", () => {
    expect(belief(F, m, ["D"], frame)).toBeCloseTo(0.3, 12);
    expect(belief(F, m, ["P", "D"], frame)).toBeCloseTo(0.6, 12);
    expect(plausibility(F, m, ["P"], frame)).toBeCloseTo(0.5, 12);
    expect(plausibility(F, m, ["N"], frame)).toBeCloseTo(0.4, 12);
  });
});

describe("Kasus validasi (hitungan tangan vs rasional eksak vs program float)", () => {
  for (const c of VALIDATION_CASES) {
    it(`${c.code}: ${c.title}`, () => {
      const r = runCase(c);
      for (const cmp of r.comparisons) expect(cmp.pass, `${cmp.name}: harapan ${cmp.expected}, eksak ${cmp.exact}, program ${cmp.program}`).toBe(true);
      expect(r.pass).toBe(true);
    });
  }
});

describe("Bel/Pl vs oracle independen (bitmask) untuk seluruh himpunan bagian tak kosong, V1–V6", () => {
  const idx: Record<string, number> = { N: 1, P: 2, D: 4 };
  const mask = (key: string) => key.split("|").reduce((a, c) => a | idx[c], 0);
  for (const c of VALIDATION_CASES.filter((v) => v.code !== "V7")) {
    it(c.code, () => {
      const x = combineAll(X, frame, c.evidences.map((e) => ({ label: e.label, mass: makeMass(X, frame, e.masses) })));
      const f = combineAll(F, frame, c.evidences.map((e) => ({ label: e.label, mass: makeMass(F, frame, e.masses) })));
      const final = x.steps.length ? x.final : makeMass(X, frame, c.evidences[0].masses);
      const finalF = f.steps.length ? f.final : makeMass(F, frame, c.evidences[0].masses);
      let total = new Frac(0n);
      for (const v of final.values()) total = total.add(v);
      expect(total.toString()).toBe("1");
      for (let a = 1; a < 8; a++) {
        let bel = new Frac(0n), pl = new Frac(0n);
        for (const [k, v] of final) { const b = mask(k); if ((b & ~a) === 0) bel = bel.add(v); if ((b & a) !== 0) pl = pl.add(v); }
        const A = frame.filter((cd) => a & idx[cd]);
        expect(belief(X, final, A, frame).cmp(bel), `Bel ${A}`).toBe(0);
        expect(plausibility(X, final, A, frame).cmp(pl), `Pl ${A}`).toBe(0);
        expect(belief(F, finalF, A, frame)).toBeCloseTo(bel.toNumber(), 12);
        expect(plausibility(F, finalF, A, frame)).toBeCloseTo(pl.toNumber(), 12);
      }
    });
  }
  it("V3 sesuai PDF: Bel(D)=0,7000 dan Pl(D)=1,0000", () => {
    const v3 = VALIDATION_CASES.find((v) => v.code === "V3")!;
    const r = runCase(v3);
    expect(r.comparisons.find((q) => q.name === "Bel({D})")!.program).toBeCloseTo(0.7, 12);
    expect(r.comparisons.find((q) => q.name === "Pl({D})")!.program).toBeCloseTo(1, 12);
    expect(r.comparisons.every((q) => q.pass)).toBe(true);
  });
});
