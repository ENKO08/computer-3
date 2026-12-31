// The numbers behind STAT 392: counting, discrete and continuous distributions, expectations,
// numerical integration and moment generating functions. Pure functions; the widgets draw them and
// test/ps.test.ts recomputes every answer in the course with them.

// ------------------------------------------------------------------ counting
export function fact(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
/** n choose k, exact for the sizes used here (multiplicative form, no big factorials). */
export function comb(n: number, k: number): number {
  if (k < 0 || k > n || !Number.isInteger(k) || !Number.isInteger(n)) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r < 9e15 ? Math.round(r) : r;
}
export function lnComb(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  let s = 0;
  k = Math.min(k, n - k);
  for (let i = 1; i <= k; i++) s += Math.log(n - k + i) - Math.log(i);
  return s;
}

// ------------------------------------------------------------------ discrete distributions
export interface Pmf { xs: number[]; ps: number[] }

export const pmf = (pairs: [number, number][]): Pmf => ({ xs: pairs.map((p) => p[0]), ps: pairs.map((p) => p[1]) });
export const total = (d: Pmf) => d.ps.reduce((a, b) => a + b, 0);
export const mean = (d: Pmf) => d.xs.reduce((s, x, i) => s + x * d.ps[i], 0);
/** E[g(X)] */
export const expect = (d: Pmf, g: (x: number) => number) => d.xs.reduce((s, x, i) => s + g(x) * d.ps[i], 0);
export const variance = (d: Pmf) => { const m = mean(d); return expect(d, (x) => (x - m) ** 2); };
/** P(X ∈ set) for a predicate */
export const prob = (d: Pmf, pred: (x: number) => boolean) => d.xs.reduce((s, x, i) => s + (pred(x) ? d.ps[i] : 0), 0);
/** F(x) = P(X ≤ x) */
export const cdfAt = (d: Pmf, x: number) => prob(d, (v) => v <= x + 1e-12);
/** the staircase points [x, F(x)] at each jump, sorted, starting from F = 0 */
export function cdfSteps(d: Pmf, from: number): [number, number][] {
  const order = d.xs.map((x, i) => [x, d.ps[i]] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [[from, 0]];
  let F = 0;
  for (const [x, p] of order) { F += p; out.push([x, F]); }
  return out;
}
/** recover a PMF from the jumps of a step CDF given as [x, F(x)] pairs (F just after each jump) */
export function pmfFromCdf(steps: [number, number][]): Pmf {
  let prev = 0;
  return pmf(steps.map(([x, F]) => { const p = F - prev; prev = F; return [x, p]; }));
}

export const binomPmf = (n: number, p: number, k: number) => (k < 0 || k > n ? 0 : Math.exp(lnComb(n, k) + (k ? k * Math.log(p) : 0) + (n - k ? (n - k) * Math.log(1 - p) : 0)));
export const binom = (n: number, p: number): Pmf => pmf(Array.from({ length: n + 1 }, (_, k) => [k, binomPmf(n, p, k)]));
export const hyperPmf = (N: number, K: number, n: number, k: number) => (k < 0 || k > n || k > K || n - k > N - K ? 0 : Math.exp(lnComb(K, k) + lnComb(N - K, n - k) - lnComb(N, n)));
export const hyper = (N: number, K: number, n: number): Pmf => pmf(Array.from({ length: n + 1 }, (_, k) => [k, hyperPmf(N, K, n, k)]));
/** geometric: number of trials until the first success, x = 1, 2, … */
export const geomPmf = (p: number, x: number) => (x < 1 ? 0 : p * (1 - p) ** (x - 1));
/** negative binomial: number of trials until the k-th success, x = k, k + 1, … */
export const nbPmf = (p: number, k: number, x: number) => (x < k ? 0 : comb(x - 1, k - 1) * p ** k * (1 - p) ** (x - k));
export const poisPmf = (mu: number, x: number) => (x < 0 ? 0 : Math.exp(-mu + x * Math.log(mu) - lnFact(x)));
export function lnFact(n: number) { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; }
export const pois = (mu: number, upto: number): Pmf => pmf(Array.from({ length: upto + 1 }, (_, x) => [x, poisPmf(mu, x)]));
export function multinomPmf(counts: number[], probs: number[]) {
  const n = counts.reduce((a, b) => a + b, 0);
  let lc = lnFact(n);
  counts.forEach((c, i) => { lc += c * Math.log(probs[i]) - lnFact(c); });
  return Math.exp(lc);
}
/** discrete uniform on the integers a … b */
export const uniformInts = (a: number, b: number): Pmf => pmf(Array.from({ length: b - a + 1 }, (_, i) => [a + i, 1 / (b - a + 1)]));

// ------------------------------------------------------------------ total probability and Bayes
export const totalProb = (priors: number[], liks: number[]) => priors.reduce((s, p, i) => s + p * liks[i], 0);
export const posterior = (priors: number[], liks: number[], i: number) => (priors[i] * liks[i]) / totalProb(priors, liks);

// ------------------------------------------------------------------ continuous
/** composite Simpson's rule; n is rounded up to an even number */
export function simpson(f: (x: number) => number, a: number, b: number, n = 2000): number {
  if (b <= a) return 0;
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

/** A continuous distribution given by its density on [lo, hi] (hi may be Infinity; then tail cuts it off).
 *  kinks: places inside the support where the formula changes or jumps; integrals split there. */
export interface Pdf { f: (x: number) => number; lo: number; hi: number; tail?: number; kinks?: number[] }
const top = (d: Pdf) => (Number.isFinite(d.hi) ? d.hi : d.lo + (d.tail ?? 200));
/**
 * ∫ g(x) f(x) dx over [a, b] ∩ support, split at the kinks. Each piece stops a hair short of its ends,
 * because densities written with strict inequalities (0 < x < 3) are 0 exactly at the end points, and
 * Simpson's rule would otherwise count that 0 with full weight.
 */
export function integrate(d: Pdf, g: (x: number) => number, a: number, b: number, n = 4000): number {
  const lo = Math.max(a, d.lo), hi = Math.min(b, top(d));
  if (hi <= lo) return 0;
  const cuts = [lo, ...(d.kinks ?? []).filter((k) => k > lo && k < hi).sort((x, y) => x - y), hi];
  let s = 0;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i], q = cuts[i + 1], eps = (q - p) * 1e-9;
    s += simpson((x) => g(x) * d.f(x), p + eps, q - eps, Math.max(200, Math.round((n * (q - p)) / (hi - lo))));
  }
  return s;
}
/** P(a < X < b) */
export const area = (d: Pdf, a: number, b: number, n = 4000) => integrate(d, () => 1, a, b, n);
export const pdfTotal = (d: Pdf) => area(d, d.lo, top(d), 8000);
export const pdfMean = (d: Pdf) => integrate(d, (x) => x, d.lo, top(d), 8000);
export const pdfExpect = (d: Pdf, g: (x: number) => number) => integrate(d, g, d.lo, top(d), 8000);
export const pdfVar = (d: Pdf) => { const m = pdfMean(d); return pdfExpect(d, (x) => (x - m) ** 2); };
export const pdfCdf = (d: Pdf, x: number) => area(d, d.lo, x);

// ------------------------------------------------------------------ moment generating functions
/** first and second derivatives at t by central differences */
export function derivs(M: (t: number) => number, t = 0, h = 1e-3) {
  const d1 = (M(t + h) - M(t - h)) / (2 * h);
  const d2 = (M(t + h) - 2 * M(t) + M(t - h)) / (h * h);
  return { d1, d2 };
}
export const mgfOfPmf = (d: Pmf) => (t: number) => expect(d, (x) => Math.exp(t * x));

// ------------------------------------------------------------------ formatting
/** a probability for display: 4 significant figures, small values in scientific form */
export function fmtP(p: number, sig = 4): string {
  if (!Number.isFinite(p)) return '—';
  if (p === 0) return '0';
  if (Math.abs(p) < 1e-4) return p.toExponential(2);
  return String(+p.toPrecision(sig));
}
/** a simple fraction for a decimal when one with a small denominator fits */
export function frac(x: number, maxDen = 400): string {
  if (!Number.isFinite(x)) return '—';
  const s = x < 0 ? '-' : '';
  const a = Math.abs(x);
  if (Math.abs(a - Math.round(a)) < 1e-9) return s + Math.round(a);
  for (let d = 2; d <= maxDen; d++) {
    const n = Math.round(a * d);
    if (Math.abs(a - n / d) < 1e-9) return `${s}${n}/${d}`;
  }
  return s + fmtP(a);
}
/** a seeded random generator (mulberry32), so simulations replay the same way */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
