// Lectures 4.1–4.3: the trapezoidal rule, Simpson's 1/3 rule and Simpson's 3/8 rule, single and
// multiple segment, the mixed 1/3 + 3/8 scheme, and the integrands used in the notes.

export interface Integrand {
  id: string;
  label: string;
  tex: string;
  f: (x: number) => number;
  a: number;
  b: number;
  /** the exact value of the integral from a to b */
  exact: number;
  unit?: string;
  /** axis label for x */
  xname: string;
}

const rocketV = (t: number) => 2000 * Math.log(140000 / (140000 - 2100 * t)) - 9.8 * t;

/** Exact ∫ of the rocket velocity: with u = 140000 − 2100t, ∫ln(140000/u) dt has a closed form. */
function rocketExact(a: number, b: number): number {
  // ∫ 2000 ln(140000/(140000 − 2100t)) dt = 2000[t ln140000 − ∫ ln(140000 − 2100t) dt]
  // ∫ ln(c − kt) dt = −((c − kt) ln(c − kt) − (c − kt)) / k
  const c = 140000, k = 2100;
  const F = (t: number) => {
    const u = c - k * t;
    return 2000 * (t * Math.log(c) + (u * Math.log(u) - u) / k) - 4.9 * t * t;
  };
  return F(b) - F(a);
}

/** Simpson's rule with very many segments, for integrands with no neat antiderivative. */
function fine(f: (x: number) => number, a: number, b: number, n = 200000): number {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

const logistic = (x: number) => (300 * x) / (1 + Math.exp(x));

export const INTEGRANDS: Record<string, Integrand> = {
  rocket: {
    id: 'rocket', label: 'Rocket distance, t = 8 to 30 s', xname: 't',
    tex: String.raw`\int_8^{30}\left(2000\ln\frac{140000}{140000-2100t}-9.8t\right)dt`,
    f: rocketV, a: 8, b: 30, exact: rocketExact(8, 30), unit: 'm',
  },
  hump: {
    id: 'hump', label: '300x/(1 + eˣ), x = 0 to 10', xname: 'x',
    tex: String.raw`\int_0^{10}\frac{300x}{1+e^{x}}\,dx`,
    f: logistic, a: 0, b: 10, exact: fine(logistic, 0, 10),
  },
  rsqrt: {
    id: 'rsqrt', label: '1/√x, x = 0 to 2 (f(0) taken as 0)', xname: 'x',
    tex: String.raw`\int_0^{2}\frac{dx}{\sqrt x}`,
    f: (x: number) => (x <= 0 ? 0 : 1 / Math.sqrt(x)), a: 0, b: 2, exact: 2 * Math.SQRT2,
  },
  cubic: {
    id: 'cubic', label: 'x³ + 2x, x = 0 to 2 (check: Simpson is exact)', xname: 'x',
    tex: String.raw`\int_0^{2}(x^3+2x)\,dx`,
    f: (x: number) => x ** 3 + 2 * x, a: 0, b: 2, exact: 8,
  },
  gauss: {
    id: 'gauss', label: 'e^(−x²), x = 0 to 1', xname: 'x',
    tex: String.raw`\int_0^{1}e^{-x^2}\,dx`,
    f: (x: number) => Math.exp(-x * x), a: 0, b: 1, exact: 0.746824132812427,
  },
};

export const nodes = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** Multiple-segment trapezoidal rule: (b − a)/(2n) [f(a) + 2Σf(a + ih) + f(b)]. */
export function trapezium(f: (x: number) => number, a: number, b: number, n: number): number {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += 2 * f(a + i * h);
  return (h / 2) * s;
}

/** Multiple-segment Simpson 1/3 rule; n must be even. */
export function simpson13(f: (x: number) => number, a: number, b: number, n: number): number {
  if (n % 2) return NaN;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (h / 3) * s;
}

/** Multiple-segment Simpson 3/8 rule; n must be a multiple of 3. */
export function simpson38(f: (x: number) => number, a: number, b: number, n: number): number {
  if (n % 3) return NaN;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 3 ? 3 : 2) * f(a + i * h);
  return ((3 * h) / 8) * s;
}

/** The notes' mixed scheme: Simpson 1/3 on the first n1 segments (even), 3/8 on the last n2 (multiple of 3). */
export function mixedSimpson(f: (x: number) => number, a: number, b: number, n1: number, n2: number): { I1: number; I2: number; I: number; h: number } {
  const n = n1 + n2;
  const h = (b - a) / n;
  const mid = a + n1 * h;
  const I1 = n1 ? simpson13(f, a, mid, n1) : 0;
  const I2 = n2 ? simpson38(f, mid, b, n2) : 0;
  return { I1, I2, I: I1 + I2, h };
}

/** How to split n segments: all 1/3 if even, all 3/8 if a multiple of 3 (and odd), else 1/3 then a final 3/8 block. */
export function splitSegments(n: number): { n1: number; n2: number } | null {
  if (n < 2) return null;
  if (n % 2 === 0) return { n1: n, n2: 0 };
  if (n === 3) return { n1: 0, n2: 3 };
  if (n >= 5) return { n1: n - 3, n2: 3 };
  return null;
}

/** True error and absolute relative true error in %. */
export const trueErr = (exact: number, approx: number) => ({ Et: exact - approx, et: Math.abs((exact - approx) / exact) * 100 });

/** The single-segment error constants from the notes: trapezium (b−a)³/12, Simpson 1/3 (b−a)⁵/2880, 3/8 (b−a)⁵/6480. */
export const ERR_CONST = { trap: 12, s13: 2880, s38: 6480 };
