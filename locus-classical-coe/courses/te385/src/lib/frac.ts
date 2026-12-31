/** Small exact fractions, used for periods and for printing tidy numbers. */
export interface Frac {
  n: number;
  d: number;
}

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number): number => Math.abs(a * b) / gcd(a, b);

export function frac(n: number, d = 1): Frac {
  if (d === 0) throw new Error('zero denominator');
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}

export const mul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const div = (a: Frac, b: Frac): Frac => frac(a.n * b.d, a.d * b.n);
/** Smallest fraction that is a whole multiple of both. */
export const lcmFrac = (a: Frac, b: Frac): Frac => frac(lcm(a.n, b.n), gcd(a.d, b.d));
/** Largest fraction that divides both a whole number of times. */
export const gcdFrac = (a: Frac, b: Frac): Frac => frac(gcd(a.n, b.n), lcm(a.d, b.d));
export const value = (f: Frac): number => f.n / f.d;

/** The simplest fraction within 1e-9 of v, or null. */
export function approx(v: number, maxD = 48): Frac | null {
  for (let d = 1; d <= maxD; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) return frac(n, d);
  }
  return null;
}

/** 4 significant digits, no trailing zeros, real minus sign. */
export const num = (v: number, digits = 4): string => {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : 'undefined';
  const r = Math.abs(v) < 1e-10 ? 0 : v;
  return String(Number(r.toPrecision(digits))).replace('-', '−');
};

/** Same number for LaTeX: a fraction when there is a simple one, otherwise decimals. */
export function tex(v: number): string {
  if (!Number.isFinite(v)) return v > 0 ? '\\infty' : '-\\infty';
  const f = approx(v);
  if (!f) return String(Number(v.toPrecision(4)));
  return f.d === 1 ? String(f.n) : `${f.n < 0 ? '-' : ''}\\tfrac{${Math.abs(f.n)}}{${f.d}}`;
}
/** tex(v) in brackets when it would read badly as a base or after a sign. */
export const texBase = (v: number): string => (v < 0 || !Number.isInteger(v) ? `\\left(${tex(v)}\\right)` : tex(v));

/** Coefficient in front of something: 1 disappears, -1 becomes a minus sign. */
export const texCoef = (c: number): string => (Math.abs(c - 1) < 1e-12 ? '' : Math.abs(c + 1) < 1e-12 ? '-' : tex(c));

/** Join signed LaTeX terms: ['a', '-b'] gives 'a - b'. */
export const joinTerms = (terms: string[]): string =>
  terms.length ? terms.map((t, i) => (i === 0 ? t : t.startsWith('-') ? ` - ${t.slice(1)}` : ` + ${t}`)).join('') : '0';
