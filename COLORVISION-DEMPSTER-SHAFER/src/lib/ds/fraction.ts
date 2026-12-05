/** Bilangan rasional eksak (BigInt) untuk "perhitungan manual" yang bebas galat pembulatan. */
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};

export class Frac {
  readonly n: bigint;
  readonly d: bigint;
  constructor(n: bigint, d: bigint = 1n) {
    if (d === 0n) throw new RangeError("Penyebut tidak boleh nol");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  /** Menerima "2/7", "0.925", "1", atau number (diubah lewat representasi desimal terpendeknya). */
  static parse(v: string | number | Frac): Frac {
    if (v instanceof Frac) return v;
    const s = String(v).trim();
    if (s.includes("/")) {
      const [a, b] = s.split("/");
      return new Frac(BigInt(a.trim()), BigInt(b.trim()));
    }
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
    if (!m) throw new RangeError(`Bilangan tidak valid: ${s}`);
    const frac = m[3] ?? "";
    const num = BigInt(m[2] + frac) * (m[1] ? -1n : 1n);
    return new Frac(num, 10n ** BigInt(frac.length));
  }
  add(o: Frac) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Frac) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Frac) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o: Frac) { return new Frac(this.n * o.d, this.d * o.n); }
  isZero() { return this.n === 0n; }
  cmp(o: Frac) { const x = this.n * o.d - o.n * this.d; return x === 0n ? 0 : x > 0n ? 1 : -1; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
}
