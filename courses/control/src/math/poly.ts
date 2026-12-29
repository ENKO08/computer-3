// Real polynomials stored highest power first, MATLAB style: [1, 2, 4] = s^2 + 2s + 4.
import { C, cx, add, mul, sub, div, abs, scale, conj } from './complex';

export type Poly = number[];

/** Drop leading (near-)zero coefficients. Always returns at least [0]. */
export function trim(p: Poly, relTol = 1e-14): Poly {
  const m = p.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
  if (m === 0 || !Number.isFinite(m)) return [0];
  let i = 0;
  while (i < p.length - 1 && Math.abs(p[i]) <= relTol * m) i++;
  return p.slice(i);
}

export const degree = (p: Poly) => trim(p).length - 1;
export const isZero = (p: Poly) => trim(p).every((c) => c === 0);

export function padTo(p: Poly, n: number): Poly {
  return p.length >= n ? p.slice() : new Array(n - p.length).fill(0).concat(p);
}

export function padd(a: Poly, b: Poly): Poly {
  const n = Math.max(a.length, b.length);
  const A = padTo(a, n), B = padTo(b, n);
  return trim(A.map((x, i) => x + B[i]));
}

export function psub(a: Poly, b: Poly): Poly {
  return padd(a, b.map((x) => -x));
}

export function pscale(p: Poly, k: number): Poly {
  return trim(p.map((x) => x * k));
}

export function pmul(a: Poly, b: Poly): Poly {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return trim(out);
}

/** Horner evaluation at a real point. */
export function pevalReal(p: Poly, x: number): number {
  let r = 0;
  for (const c of p) r = r * x + c;
  return r;
}

/** Horner evaluation at a complex point. */
export function peval(p: Poly, z: C): C {
  let r = cx(0);
  for (const c of p) r = add(mul(r, z), cx(c));
  return r;
}

/** Evaluate a polynomial with complex coefficients. */
export function pevalC(p: C[], z: C): C {
  let r = cx(0);
  for (const c of p) r = add(mul(r, z), c);
  return r;
}

export function pderiv(p: Poly): Poly {
  const n = p.length - 1;
  if (n <= 0) return [0];
  return trim(p.slice(0, n).map((c, i) => c * (n - i)));
}

/** Polynomial long division: a = q*b + r. */
export function pdiv(a: Poly, b: Poly): { q: Poly; r: Poly } {
  const A = trim(a), B = trim(b);
  if (B.length === 1 && B[0] === 0) throw new Error('Division by the zero polynomial');
  if (A.length < B.length) return { q: [0], r: A };
  const q = new Array(A.length - B.length + 1).fill(0);
  const r = A.slice();
  for (let i = 0; i < q.length; i++) {
    const c = r[i] / B[0];
    q[i] = c;
    for (let j = 0; j < B.length; j++) r[i + j] -= c * B[j];
  }
  const rem = trim(r.slice(q.length));
  return { q: trim(q), r: rem };
}

/** Real polynomial with the given roots (conjugate pairs expected); leading coefficient k. */
export function fromRoots(roots: C[], k = 1): Poly {
  let p: C[] = [cx(1)];
  for (const r of roots) {
    const next: C[] = new Array(p.length + 1).fill(null).map(() => cx(0));
    for (let i = 0; i < p.length; i++) {
      next[i] = add(next[i], p[i]);
      next[i + 1] = sub(next[i + 1], mul(p[i], r));
    }
    p = next;
  }
  return p.map((c) => c.re * k);
}

/** Coefficients (lowest power first) of p(a + h) as a polynomial in h. Works for complex a. */
export function taylorAt(p: Poly, a: C, order: number): C[] {
  // Repeated synthetic division by (s - a) yields the Taylor coefficients p^(k)(a)/k!.
  let work: C[] = p.map((c) => cx(c));
  const out: C[] = [];
  for (let k = 0; k <= order; k++) {
    if (work.length === 0) {
      out.push(cx(0));
      continue;
    }
    const q: C[] = [];
    let acc = cx(0);
    for (let i = 0; i < work.length; i++) {
      acc = add(mul(acc, a), work[i]);
      if (i < work.length - 1) q.push(acc);
    }
    out.push(acc);
    work = q;
  }
  return out;
}

/** Count of exact zero roots (trailing zero coefficients). */
export function zeroRootCount(p: Poly): number {
  const t = trim(p);
  let m = 0;
  for (let i = t.length - 1; i > 0 && t[i] === 0; i--) m++;
  return m;
}

/**
 * All complex roots by the Aberth–Ehrlich method, then Newton polishing.
 * Roots exactly at the origin are factored out first so integrators stay exact.
 * Results are cleaned so real roots are exactly real and complex roots come in conjugate pairs.
 */
export function roots(pIn: Poly): C[] {
  const p0 = trim(pIn);
  const n0 = p0.length - 1;
  if (n0 < 1) return [];
  const zeroCount = zeroRootCount(p0);
  const p = p0.slice(0, p0.length - zeroCount);
  const out: C[] = [];
  for (let i = 0; i < zeroCount; i++) out.push(cx(0));
  const n = p.length - 1;
  if (n === 1) {
    out.push(cx(-p[1] / p[0]));
    return sortRoots(out);
  }
  if (n === 2) {
    const [a, b, c] = p;
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      // Numerically stable quadratic formula.
      const q = -0.5 * (b + Math.sign(b || 1) * Math.sqrt(disc));
      const r1 = q / a;
      const r2 = q !== 0 ? c / q : -b / a - r1;
      out.push(cx(r1), cx(r2));
    } else {
      const re = -b / (2 * a);
      const im = Math.sqrt(-disc) / (2 * Math.abs(a));
      out.push(cx(re, im), cx(re, -im));
    }
    return sortRoots(out);
  }
  if (n === 0) return sortRoots(out);

  const monic = p.map((c) => c / p[0]);
  const dp = pderiv(monic);
  // Initial guesses: points on a circle of radius ~ geometric mean of root magnitudes.
  const r0 = Math.pow(Math.abs(monic[n]), 1 / n) || 1;
  const centre = -monic[1] / n;
  let z: C[] = [];
  for (let k = 0; k < n; k++) {
    const th = (2 * Math.PI * k) / n + 0.4;
    z.push(cx(centre + r0 * Math.cos(th), r0 * Math.sin(th)));
  }
  for (let iter = 0; iter < 800; iter++) {
    let maxStep = 0;
    for (let k = 0; k < n; k++) {
      const pv = peval(monic, z[k]);
      const dv = peval(dp, z[k]);
      if (abs(pv) === 0) continue;
      const w = div(pv, dv);
      let s = cx(0);
      for (let j = 0; j < n; j++) if (j !== k) s = add(s, div(cx(1), sub(z[k], z[j])));
      const denom = sub(cx(1), mul(w, s));
      const step = abs(denom) < 1e-300 ? w : div(w, denom);
      if (!Number.isFinite(step.re) || !Number.isFinite(step.im)) continue;
      z[k] = sub(z[k], step);
      maxStep = Math.max(maxStep, abs(step) / Math.max(1, abs(z[k])));
    }
    if (maxStep < 1e-15) break;
  }
  // Newton polish on the original polynomial.
  z = z.map((zz) => {
    let x = zz;
    for (let i = 0; i < 3; i++) {
      const pv = peval(monic, x);
      const dv = peval(dp, x);
      if (abs(dv) < 1e-300) break;
      const nx = sub(x, div(pv, dv));
      if (!Number.isFinite(nx.re) || !Number.isFinite(nx.im)) break;
      if (abs(peval(monic, nx)) < abs(pv)) x = nx;
      else break;
    }
    return x;
  });
  out.push(...z);
  return sortRoots(cleanConjugates(out));
}

/** Force tiny imaginary parts to zero and make complex roots exact conjugate pairs. */
export function cleanConjugates(rs: C[]): C[] {
  const tol = 1e-7;
  const res: C[] = [];
  const used = new Array(rs.length).fill(false);
  for (let i = 0; i < rs.length; i++) {
    if (used[i]) continue;
    const r = rs[i];
    const mag = Math.max(1, abs(r));
    if (Math.abs(r.im) <= tol * mag) {
      res.push(cx(r.re, 0));
      used[i] = true;
      continue;
    }
    // find best conjugate partner
    let best = -1, bd = Infinity;
    for (let j = 0; j < rs.length; j++) {
      if (j === i || used[j]) continue;
      const d = abs(sub(rs[j], conj(r)));
      if (d < bd) { bd = d; best = j; }
    }
    used[i] = true;
    if (best >= 0 && bd <= 1e-5 * mag) {
      used[best] = true;
      const re = (r.re + rs[best].re) / 2;
      const im = (Math.abs(r.im) + Math.abs(rs[best].im)) / 2;
      res.push(cx(re, im), cx(re, -im));
    } else res.push(r);
  }
  return res;
}

export function sortRoots(rs: C[]): C[] {
  return rs.slice().sort((a, b) => (Math.abs(a.re - b.re) > 1e-12 ? b.re - a.re : b.im - a.im));
}

/** Group nearly equal roots: returns distinct roots with multiplicities. */
export function groupRoots(rs: C[], relTol = 1e-5): { r: C; m: number }[] {
  const groups: { r: C; m: number; members: C[] }[] = [];
  for (const r of rs) {
    const g = groups.find((g) => abs(sub(g.r, r)) <= relTol * Math.max(1, abs(r)));
    if (g) {
      g.members.push(r);
      g.m++;
      g.r = scale(g.members.reduce((a, b) => add(a, b), cx(0)), 1 / g.members.length);
    } else groups.push({ r, m: 1, members: [r] });
  }
  return groups.map(({ r, m }) => ({ r: Math.abs(r.im) < 1e-9 ? cx(r.re) : r, m }));
}
