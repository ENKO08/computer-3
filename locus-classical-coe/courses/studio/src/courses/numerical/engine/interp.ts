// Lectures 3.1–3.3: polynomial interpolation by the direct method, Lagrange and Newton's divided
// differences, plus the derivative and integral of the interpolant.
import { gauss } from './linalg';

/** The rocket data used throughout the notes: time (s) and upward velocity (m/s). */
export const ROCKET = { t: [0, 10, 15, 20, 22.5, 30], v: [0, 227.04, 362.78, 517.35, 602.97, 901.67] };

/**
 * The order+1 data points closest to t that also bracket it (the notes' rule): grow the window from
 * the bracketing pair, adding whichever neighbour is closer.
 */
export function pickPoints(xs: number[], t: number, order: number): number[] {
  const n = xs.length;
  let hi = xs.findIndex((x) => x >= t);
  if (hi <= 0) hi = hi === 0 ? 1 : n - 1;
  let lo = hi - 1;
  const idx = [lo, hi];
  while (idx.length < order + 1) {
    const left = lo - 1, right = hi + 1;
    const dl = left >= 0 ? Math.abs(t - xs[left]) : Infinity;
    const dr = right < n ? Math.abs(xs[right] - t) : Infinity;
    if (dl === Infinity && dr === Infinity) break;
    if (dr <= dl) { hi = right; idx.push(right); } else { lo = left; idx.unshift(left); }
  }
  return idx.slice(0, order + 1).sort((a, b) => a - b);
}

/** Coefficients a0..an of y = a0 + a1 x + … + an xⁿ through the points (the direct method). */
export function directCoeffs(xs: number[], ys: number[]): { V: number[][]; a: number[] } {
  const V = xs.map((x) => xs.map((_, j) => x ** j));
  const g = gauss(V, ys, { pivot: 'partial' });
  return { V, a: g.x ?? xs.map(() => NaN) };
}

export const polyEval = (a: number[], x: number): number => a.reduceRight((s, c) => s * x + c, 0);
export const polyDeriv = (a: number[]): number[] => a.slice(1).map((c, i) => c * (i + 1));
export const polyIntegral = (a: number[], lo: number, hi: number): number => {
  const P = (x: number) => a.reduce((s, c, i) => s + (c * x ** (i + 1)) / (i + 1), 0);
  return P(hi) - P(lo);
};

/** The Lagrange weights L_i(x) = Π_{j≠i} (x − x_j)/(x_i − x_j). */
export const lagrangeWeights = (xs: number[], x: number): number[] =>
  xs.map((xi, i) => xs.reduce((p, xj, j) => (j === i ? p : (p * (x - xj)) / (xi - xj)), 1));

export const lagrangeEval = (xs: number[], ys: number[], x: number): number => lagrangeWeights(xs, x).reduce((s, w, i) => s + w * ys[i], 0);

/** The derivative of L_i at x, by the product rule (the notes' closing remark). */
export function lagrangeWeightDerivs(xs: number[], x: number): number[] {
  return xs.map((xi, i) => {
    let s = 0;
    xs.forEach((_, k) => {
      if (k === i) return;
      let p = 1 / (xi - xs[k]);
      xs.forEach((xj, j) => { if (j !== i && j !== k) p *= (x - xj) / (xi - xj); });
      s += p;
    });
    return s;
  });
}

/** The divided-difference table: table[m][i] = f[x_i, …, x_{i+m}]. b_m = table[m][0]. */
export function dividedDiffs(xs: number[], ys: number[]): { table: number[][]; b: number[] } {
  const table: number[][] = [ys.slice()];
  for (let m = 1; m < xs.length; m++) {
    const prev = table[m - 1];
    table.push(prev.slice(0, prev.length - 1).map((_, i) => (prev[i + 1] - prev[i]) / (xs[i + m] - xs[i])));
  }
  return { table, b: table.map((col) => col[0]) };
}

/** Newton form b0 + b1(x − x0) + b2(x − x0)(x − x1) + …, and each term's value. */
export function newtonEval(xs: number[], b: number[], x: number): { value: number; terms: number[] } {
  let prod = 1;
  const terms = b.map((bm, m) => {
    const t = bm * prod;
    prod *= x - xs[m];
    return t;
  });
  return { value: terms.reduce((s, v) => s + v, 0), terms };
}

/** Expand the Newton form into monomial coefficients a0..an. */
export function newtonToMonomial(xs: number[], b: number[]): number[] {
  let poly = [1];
  const a = new Array<number>(b.length).fill(0);
  b.forEach((bm, m) => {
    poly.forEach((c, i) => (a[i] += bm * c));
    // multiply poly by (x − x_m)
    const next = new Array<number>(poly.length + 1).fill(0);
    poly.forEach((c, i) => { next[i + 1] += c; next[i] -= c * xs[m]; });
    poly = next;
  });
  return a;
}

/** Absolute relative approximate error in %, comparing a new value with the previous one. */
export const approxErr = (now: number, before: number): number => Math.abs((now - before) / now) * 100;
