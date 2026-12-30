/** Exact base conversion with BigInt fractions, so no floating-point rounding sneaks in. */

export type Base = 2 | 8 | 10 | 16;

export interface Rational {
  num: bigint;
  den: bigint;
}

const DIGITS = '0123456789ABCDEF';

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));

const reduce = (num: bigint, den: bigint): Rational => {
  const g = gcd(num, den) || 1n;
  return { num: num / g, den: den / g };
};

export function parseRadix(text: string, base: Base): { ok: true; value: Rational; int: string; frac: string } | { ok: false; error: string } {
  const t = text.trim().replace(/[\s_,]/g, '').toUpperCase();
  const m = t.match(/^([0-9A-F]*)(?:\.([0-9A-F]*))?$/);
  if (!t || !m || (!m[1] && !m[2])) return { ok: false, error: 'Type a number such as 635.653' };
  const int = m[1] || '0';
  const frac = m[2] ?? '';
  if (int.length + frac.length > 40) return { ok: false, error: 'Keep it under 40 digits' };
  const bad = [...(int + frac)].find((c) => DIGITS.indexOf(c) >= base);
  if (bad) return { ok: false, error: `${bad} is not a base-${base} digit` };
  const b = BigInt(base);
  let num = 0n;
  for (const c of int + frac) num = num * b + BigInt(DIGITS.indexOf(c));
  return { ok: true, value: reduce(num, b ** BigInt(frac.length)), int, frac };
}

export interface Converted {
  int: string;
  frac: string;
  text: string;
  /** False when digits were cut off. */
  exact: boolean;
  intSteps: { dividend: bigint; quotient: bigint; remainder: string }[];
  fracSteps: { fraction: Rational; digit: string }[];
}

export function convert(value: Rational, base: Base, maxFrac = 12): Converted {
  const b = BigInt(base);
  let q = value.num / value.den;
  const intSteps: Converted['intSteps'] = [];
  if (q === 0n) intSteps.push({ dividend: 0n, quotient: 0n, remainder: '0' });
  while (q > 0n) {
    intSteps.push({ dividend: q, quotient: q / b, remainder: DIGITS[Number(q % b)] });
    q /= b;
  }
  // Remainders are read last to first.
  const int = intSteps.map((s) => s.remainder).reverse().join('');

  let r = value.num % value.den;
  const fracSteps: Converted['fracSteps'] = [];
  while (r > 0n && fracSteps.length < maxFrac) {
    const product = r * b;
    fracSteps.push({ fraction: reduce(r, value.den), digit: DIGITS[Number(product / value.den)] });
    r = product % value.den;
  }
  // Carries are read first to last.
  const frac = fracSteps.map((s) => s.digit).join('');
  return { int, frac, text: frac ? `${int}.${frac}` : int, exact: r === 0n, intSteps, fracSteps };
}

export const toNumber = (v: Rational): number => Number(v.num) / Number(v.den);

/** Place-value terms for Axiom 1: digit x base^position. */
export function placeTerms(int: string, frac: string, base: Base) {
  const all = [...int].map((d, i) => ({ digit: d, power: int.length - 1 - i }));
  [...frac].forEach((d, i) => all.push({ digit: d, power: -(i + 1) }));
  return all.map((t) => ({ ...t, value: DIGITS.indexOf(t.digit) * base ** t.power }));
}

/** Axiom 3 grouping: pad on the outside of each half, never next to the point. */
export function groupBits(intBits: string, fracBits: string, size: 3 | 4) {
  const i = intBits.replace(/^0+(?=.)/, '');
  const f = fracBits;
  const ip = i.padStart(Math.ceil(i.length / size) * size, '0');
  const fp = f.padEnd(Math.ceil(f.length / size) * size, '0');
  const split = (s: string) => s.match(new RegExp(`.{${size}}`, 'g')) ?? [];
  const mapG = (s: string) => split(s).map((bits) => ({ bits, digit: DIGITS[parseInt(bits, 2)] }));
  return { int: mapG(ip), frac: mapG(fp), paddedInt: ip.length - i.length, paddedFrac: fp.length - f.length };
}
