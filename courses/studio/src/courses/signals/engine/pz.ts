/** Poles, zeros, regions of convergence and partial fractions, for both the s-plane and the z-plane. */
import { approx, joinTerms, num, tex, texBase, texCoef } from './frac';
import type { C } from './fourier';

export type Plane = 's' | 'z';
export type Side = 'R' | 'L';

/**
 * One piece of a signal.
 *  s-plane: c e^(p t) [1, cos wt, sin wt] times u(t) on the right or u(-t) on the left.
 *  z-plane: c p^n [1, cos Wn, sin Wn] times u[n] on the right or u[-n-1] on the left.
 *  'delta' is c times an impulse at 0.
 */
export interface Term {
  kind: 'exp' | 'cos' | 'sin' | 'delta';
  c: number;
  p: number;
  w: number;
  side: Side;
}

// --------------------------------------------------------------- polynomials (lowest power first)

export type Poly = number[];
export const trimPoly = (p: Poly): Poly => {
  const q = p.map((v) => (Math.abs(v) < 1e-10 ? 0 : v));
  while (q.length > 1 && q[q.length - 1] === 0) q.pop();
  return q;
};
export const mulPoly = (a: Poly, b: Poly): Poly => {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
};
export const addPoly = (a: Poly, b: Poly): Poly => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));
export const scalePoly = (a: Poly, k: number): Poly => a.map((v) => v * k);
export const evalPoly = (p: Poly, x: number): number => p.reduceRight((s, v) => s * x + v, 0);
const evalC = (p: Poly, z: C): C => p.reduceRight<C>((s, v) => ({ re: s.re * z.re - s.im * z.im + v, im: s.re * z.im + s.im * z.re }), { re: 0, im: 0 });
const divC = (a: C, b: C): C => {
  const m = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / m, im: (a.im * b.re - a.re * b.im) / m };
};

/** Quotient and remainder. */
export function divPoly(a: Poly, b: Poly): { q: Poly; r: Poly } {
  let r = trimPoly(a);
  const d = trimPoly(b);
  if (r.length < d.length) return { q: [0], r };
  const q = new Array<number>(r.length - d.length + 1).fill(0);
  for (let k = r.length - d.length; k >= 0; k--) {
    q[k] = (r[k + d.length - 1] ?? 0) / d[d.length - 1];
    r = addPoly(r, scalePoly(mulPoly([...new Array<number>(k).fill(0), 1], d), -q[k]));
  }
  return { q: trimPoly(q), r: trimPoly(r) };
}

/** All roots at once (Durand-Kerner), then tidied. */
export function roots(p: Poly): C[] {
  const q = trimPoly(p);
  const n = q.length - 1;
  if (n < 1) return [];
  const zeros = q.findIndex((v) => v !== 0);
  if (zeros > 0) return [...Array.from({ length: zeros }, () => ({ re: 0, im: 0 })), ...roots(q.slice(zeros))];
  const m = scalePoly(q, 1 / q[n]);
  const R = 1 + Math.max(...m.slice(0, n).map(Math.abs));
  let z: C[] = Array.from({ length: n }, (_, i) => ({ re: R * 0.6 * Math.cos((2 * Math.PI * i) / n + 0.4), im: R * 0.6 * Math.sin((2 * Math.PI * i) / n + 0.4) }));
  for (let it = 0; it < 400; it++) {
    z = z.map((zi, i) => {
      let den: C = { re: 1, im: 0 };
      z.forEach((zj, j) => {
        if (i !== j) {
          const d = { re: zi.re - zj.re, im: zi.im - zj.im };
          den = { re: den.re * d.re - den.im * d.im, im: den.re * d.im + den.im * d.re };
        }
      });
      const s = divC(evalC(m, zi), den);
      return { re: zi.re - s.re, im: zi.im - s.im };
    });
  }
  const tidy = (v: number) => {
    const f = approx(Number(v.toFixed(7)), 24);
    return f && Math.abs(f.n / f.d - v) < 1e-5 ? f.n / f.d : Math.abs(v) < 1e-6 ? 0 : v;
  };
  return z.map((v) => ({ re: tidy(v.re), im: Math.abs(v.im) < 1e-5 ? 0 : tidy(v.im) })).sort((a, b) => a.re - b.re || a.im - b.im);
}

// --------------------------------------------------------------- forward: terms to transform

/** Transform of the right-sided version of a term, as numerator and denominator. */
function basic(t: Term, plane: Plane): { N: Poly; D: Poly } {
  if (t.kind === 'delta') return { N: [1], D: [1] };
  if (plane === 's') {
    if (t.kind === 'exp') return { N: [1], D: [-t.p, 1] };
    const D = [t.p * t.p + t.w * t.w, -2 * t.p, 1];
    return { N: t.kind === 'cos' ? [-t.p, 1] : [t.w], D };
  }
  if (t.kind === 'exp') return { N: [0, 1], D: [-t.p, 1] };
  const D = [t.p * t.p, -2 * t.p * Math.cos(t.w), 1];
  return { N: t.kind === 'cos' ? [0, -t.p * Math.cos(t.w), 1] : [0, t.p * Math.sin(t.w)], D };
}

/** Position of a pole that matters for the ROC: real part in s, magnitude in z. */
export const reach = (p: number, plane: Plane): number => (plane === 's' ? p : Math.abs(p));

export interface Roc {
  lo: number;
  hi: number;
  exists: boolean;
  /** Does it contain the j-omega axis or the unit circle? */
  fourier: boolean;
}

export function rocOf(terms: Term[], plane: Plane): Roc {
  const live = merge(terms).filter((t) => t.kind !== 'delta');
  const lo = Math.max(plane === 's' ? -Infinity : 0, ...live.filter((t) => t.side === 'R').map((t) => reach(t.p, plane)));
  const hi = Math.min(Infinity, ...live.filter((t) => t.side === 'L').map((t) => reach(t.p, plane)));
  const exists = lo < hi;
  const edge = plane === 's' ? 0 : 1;
  return { lo, hi, exists, fourier: exists && lo < edge && edge < hi };
}

/** Add coefficients of identical pieces, so that cancelled poles disappear. */
export function merge(terms: Term[]): Term[] {
  const out: Term[] = [];
  for (const t of terms) {
    const same = out.find((o) => o.kind === t.kind && (t.kind === 'delta' || (o.side === t.side && o.p === t.p && (t.kind === 'exp' || o.w === t.w))));
    if (same) same.c += t.c;
    else out.push({ ...t });
  }
  return out.filter((t) => Math.abs(t.c) > 1e-12);
}

export interface Transform {
  N: Poly;
  D: Poly;
  zeros: C[];
  poles: C[];
  roc: Roc;
}

export function forward(terms: Term[], plane: Plane): Transform {
  const list = merge(terms);
  let N: Poly = [0];
  let D: Poly = [1];
  for (const t of list) {
    const b = basic(t, plane);
    // A left-sided piece is minus the matching right-sided one, with the ROC on the other side of the pole.
    const k = t.kind !== 'delta' && t.side === 'L' ? -t.c : t.c;
    const gone = divPoly(D, b.D);
    if (b.D.length > 1 && gone.r.every((v) => Math.abs(v) < 1e-9)) N = addPoly(N, scalePoly(mulPoly(b.N, gone.q), k)); // same pole already present
    else {
      N = addPoly(mulPoly(N, b.D), scalePoly(mulPoly(b.N, D), k));
      D = mulPoly(D, b.D);
    }
  }
  N = trimPoly(N);
  D = trimPoly(D);
  return { N, D, zeros: N.length === 1 && N[0] === 0 ? [] : roots(N), poles: roots(D), roc: rocOf(terms, plane) };
}

export const termAt = (t: Term, plane: Plane, x: number): number => {
  if (t.kind === 'delta') return plane === 'z' && x === 0 ? t.c : 0;
  const on = plane === 's' ? (t.side === 'R' ? x >= 0 : x < 0) : t.side === 'R' ? x >= 0 : x <= -1;
  if (!on) return 0;
  const env = plane === 's' ? Math.exp(t.p * x) : t.p ** x;
  return t.c * env * (t.kind === 'cos' ? Math.cos(t.w * x) : t.kind === 'sin' ? Math.sin(t.w * x) : 1);
};
export const signalAt = (terms: Term[], plane: Plane, x: number): number => terms.reduce((s, t) => s + termAt(t, plane, x), 0);

// --------------------------------------------------------------- inverse: partial fractions

export interface Expansion {
  /** Impulse part: quotient of the long division (s) or the pole at 0 of X(z)/z (z). */
  direct: number;
  parts: { pole: number; residue: number }[];
  /** Set when the input cannot be handled here. */
  error: string | null;
}

/**
 * Distinct real poles only, which is all the lectures use.
 *  s: X(s) = direct + sum of A/(s - p)
 *  z: X(z)/z is expanded, so X(z) = direct + sum of A z/(z - p)
 */
export function expand(N: Poly, poles: number[], plane: Plane): Expansion {
  const fail = (error: string): Expansion => ({ direct: 0, parts: [], error });
  if (new Set(poles).size !== poles.length) return fail('Two poles are equal. Move one of them.');
  const D = poles.reduce<Poly>((d, p) => mulPoly(d, [-p, 1]), [1]);
  const n = trimPoly(N);
  if (n.length > D.length) return fail('The numerator has a higher power than the denominator.');
  const others = (p: number) => poles.filter((q) => q !== p).reduce((m, q) => m * (p - q), 1);
  if (plane === 's') {
    const { q, r } = divPoly(n, D);
    return { direct: q[0], parts: poles.map((p) => ({ pole: p, residue: evalPoly(r, p) / others(p) })), error: null };
  }
  if (poles.includes(0)) return fail('Use non-zero poles.');
  return { direct: evalPoly(n, 0) / evalPoly(D, 0), parts: poles.map((p) => ({ pole: p, residue: evalPoly(n, p) / (p * others(p)) })), error: null };
}

/** Every ROC that the poles allow, from the left (or inside) to the right (or outside). */
export function possibleRocs(poles: number[], plane: Plane): Roc[] {
  const r = [...new Set(poles.map((p) => reach(p, plane)))].sort((a, b) => a - b);
  const edges = [plane === 's' ? -Infinity : 0, ...r, Infinity];
  const edge = plane === 's' ? 0 : 1;
  return edges.slice(0, -1).map((lo, i) => ({ lo, hi: edges[i + 1], exists: true, fourier: lo < edge && edge < edges[i + 1] }));
}

/** A pole inside (or left of) the ROC gives a right-sided piece, otherwise a left-sided one. */
export function invert(e: Expansion, roc: Roc, plane: Plane): Term[] {
  const terms: Term[] = e.parts.map(({ pole, residue }) => {
    const right = reach(pole, plane) <= roc.lo;
    return { kind: 'exp', p: pole, w: 0, side: right ? 'R' : 'L', c: right ? residue : -residue };
  });
  return merge([{ kind: 'delta', c: e.direct, p: 0, w: 0, side: 'R' }, ...terms]);
}

// --------------------------------------------------------------- printing

export function texPoly(p: Poly, v: string): string {
  const parts = p
    .map((c, i) => ({ c, i }))
    .filter((x) => Math.abs(x.c) > 1e-10)
    .reverse()
    .map(({ c, i }) => (i === 0 ? tex(c) : `${texCoef(c)}${i === 1 ? v : `${v}^{${i}}`}`));
  return joinTerms(parts);
}

/** (s + 2)(s - 1), with complex pairs left as quadratics. */
export function texFactors(rs: C[], v: string): string {
  const used = new Set<number>();
  const out: string[] = [];
  rs.forEach((r, i) => {
    if (used.has(i)) return;
    if (r.im === 0) {
      const same = rs.map((q, j) => (j >= i && q.im === 0 && q.re === r.re ? j : -1)).filter((j) => j >= 0);
      same.forEach((j) => used.add(j));
      const base = r.re === 0 ? v : `(${v}${r.re < 0 ? '+' : '-'}${tex(Math.abs(r.re))})`;
      out.push(same.length > 1 ? `${base}^{${same.length}}` : base);
    } else {
      const j = rs.findIndex((q, k) => k > i && !used.has(k) && Math.abs(q.re - r.re) < 1e-6 && Math.abs(q.im + r.im) < 1e-6);
      used.add(i);
      if (j >= 0) used.add(j);
      out.push(`(${texPoly([r.re ** 2 + r.im ** 2, -2 * r.re, 1], v)})`);
    }
  });
  return out.join('');
}

export function texRational(t: Transform, v: string): string {
  if (t.N.length === 1 && t.N[0] === 0) return '0';
  const lead = t.N[t.N.length - 1] / t.D[t.D.length - 1];
  // A single bracket on its own needs no brackets.
  const bare = (f: string) => (/^\([^()]*\)$/.test(f) ? f.slice(1, -1) : f);
  // Zeros that are not simple numbers read better as the original polynomial.
  const neat = t.zeros.every((z) => approx(z.re, 24) && approx(z.im, 24));
  const whole = Number.isInteger(Number(lead.toFixed(9)));
  const c = whole ? texCoef(lead) : '';
  const front = whole || !neat ? '' : `${tex(lead)}\\,`;
  const top = !t.zeros.length ? (whole || !t.poles.length ? tex(lead) : '1') : !neat ? texPoly(t.N, v) : c === '' ? bare(texFactors(t.zeros, v)) : `${c}${texFactors(t.zeros, v)}`;
  return t.poles.length ? `${!t.zeros.length && whole ? '' : front}\\dfrac{${top}}{${bare(texFactors(t.poles, v))}}` : `${t.zeros.length ? front : ''}${top}`;
}

export function texTerm(t: Term, plane: Plane): string {
  if (t.kind === 'delta') return `${texCoef(t.c)}${plane === 's' ? '\\delta(t)' : '\\delta[n]'}`;
  const step = plane === 's' ? (t.side === 'R' ? 'u(t)' : 'u(-t)') : t.side === 'R' ? 'u[n]' : 'u[-n-1]';
  const env = plane === 's' ? (t.p === 0 ? '' : `e^{${texCoef(t.p)}t}`) : t.p === 1 ? '' : `${texBase(t.p)}^{n}`;
  const osc = t.kind === 'exp' ? '' : `\\${t.kind}(${texCoef(Number(t.w.toFixed(6)))}${plane === 's' ? 't' : 'n'})`;
  // Keep 5·2^n readable: a number next to a bare base needs a dot.
  const c = texCoef(t.c);
  const dot = plane === 'z' && env && /\d$|\}$/.test(c) && /^\d/.test(env) ? '\\cdot ' : '';
  return `${c}${dot}${env}${osc}\\,${step}`;
}
export const texSignal = (terms: Term[], plane: Plane): string => joinTerms(terms.map((t) => texTerm(t, plane)));

export function texRoc(r: Roc, plane: Plane): string {
  if (!r.exists) return '\\text{no ROC}';
  const v = plane === 's' ? '\\mathrm{Re}\\{s\\}' : '|z|';
  const low = r.lo !== -Infinity && !(plane === 'z' && r.lo === 0);
  const high = r.hi !== Infinity;
  if (low && high) return `${tex(r.lo)}<${v}<${tex(r.hi)}`;
  if (low) return `${v}>${tex(r.lo)}`;
  if (high) return `${v}<${tex(r.hi)}`;
  return `\\text{all } ${plane}`;
}
export const plainRoc = (r: Roc, plane: Plane): string => {
  if (!r.exists) return 'no ROC';
  const v = plane === 's' ? 'Re{s}' : '|z|';
  const low = r.lo !== -Infinity && !(plane === 'z' && r.lo === 0);
  const high = r.hi !== Infinity;
  return low && high ? `${num(r.lo)} < ${v} < ${num(r.hi)}` : low ? `${v} > ${num(r.lo)}` : high ? `${v} < ${num(r.hi)}` : `all ${plane}`;
};

// --------------------------------------------------------------- finite sequences

/** X(z) of a finite sequence as LaTeX, and which of z = 0 and z = infinity are excluded. */
export function finiteZ(start: number, values: number[]) {
  const terms = values.map((c, i) => ({ c, n: start + i })).filter((t) => t.c !== 0);
  const text = joinTerms(terms.map(({ c, n }) => (n === 0 ? tex(c) : `${texCoef(c)}z${n === -1 ? '' : `^{${-n}}`}`)));
  const excludesZero = terms.some((t) => t.n > 0);
  const excludesInfinity = terms.some((t) => t.n < 0);
  const roc = excludesZero && excludesInfinity ? '0<|z|<\\infty' : excludesZero ? '|z|>0' : excludesInfinity ? '|z|<\\infty' : '\\text{all } z';
  return { text, excludesZero, excludesInfinity, roc };
}
