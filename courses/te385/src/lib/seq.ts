import { parseNum } from './num';

/** Finite discrete-time sequences: values[0] sits at n = start. */
export interface Seq {
  start: number;
  values: number[];
}
export const val = (s: Seq, n: number): number => s.values[n - s.start] ?? 0;
export const end = (s: Seq): number => s.start + s.values.length - 1;

export function parseSeq(text: string, max = 12): { ok: true; values: number[] } | { ok: false; error: string } {
  const parts = text.replace(/[{}[\]]/g, '').replace(/−/g, '-').split(/[,\s]+/).filter(Boolean);
  if (!parts.length) return { ok: false, error: 'Type values such as 1, 2, -1' };
  if (parts.length > max) return { ok: false, error: `Use at most ${max} values` };
  const values = parts.map((p) => parseNum(p) ?? NaN);
  const bad = parts.find((_, i) => !Number.isFinite(values[i]));
  if (bad) return { ok: false, error: `${bad} is not a number` };
  if (values.some((v) => Math.abs(v) > 1000)) return { ok: false, error: 'Keep values between −1000 and 1000' };
  return { ok: true, values };
}

export interface ConvStep {
  n: number;
  terms: { k: number; x: number; h: number; product: number }[];
  y: number;
}

/** y[n] = sum over k of x[k] h[n - k], one n at a time. */
export function convolve(x: Seq, h: Seq): { y: Seq; steps: ConvStep[] } {
  const start = x.start + h.start;
  const steps: ConvStep[] = [];
  for (let n = start; n <= end(x) + end(h); n++) {
    const terms = [];
    for (let k = x.start; k <= end(x); k++) {
      const j = n - k;
      if (j < h.start || j > end(h)) continue;
      terms.push({ k, x: val(x, k), h: val(h, j), product: val(x, k) * val(h, j) });
    }
    steps.push({ n, terms, y: terms.reduce((s, t) => s + t.product, 0) });
  }
  return { y: { start, values: steps.map((s) => s.y) }, steps };
}

export function evenOdd(s: Seq): { even: Seq; odd: Seq } {
  const m = Math.max(Math.abs(s.start), Math.abs(end(s)));
  const idx = Array.from({ length: 2 * m + 1 }, (_, i) => i - m);
  return {
    even: { start: -m, values: idx.map((n) => (val(s, n) + val(s, -n)) / 2) },
    odd: { start: -m, values: idx.map((n) => (val(s, n) - val(s, -n)) / 2) },
  };
}

// ------------------------------------------------------- continuous convolution

export type Shape = { kind: 'pulse'; A: number; from: number; width: number } | { kind: 'exp'; A: number; a: number } | { kind: 'ramp'; A: number; width: number };

export const shapeAt = (s: Shape, t: number): number =>
  s.kind === 'pulse' ? (t >= s.from && t <= s.from + s.width ? s.A : 0) : s.kind === 'exp' ? (t >= 0 ? s.A * Math.exp(-s.a * t) : 0) : t >= 0 && t <= s.width ? (s.A * t) / s.width : 0;

/** Where the shape is non-zero. An exponential is cut where it falls below 0.1% of its start. */
export const shapeSpan = (s: Shape): [number, number] => (s.kind === 'pulse' ? [s.from, s.from + s.width] : s.kind === 'exp' ? [0, 7 / s.a] : [0, s.width]);

/** Integral of x(tau) h(t - tau) by Simpson's rule on the exact overlap, so pulses come out exact. */
export function convolveAt(x: Shape, h: Shape, t: number): { y: number; from: number; to: number } {
  const [a0, a1] = shapeSpan(x);
  const [b0, b1] = shapeSpan(h);
  const from = Math.max(a0, t - b1);
  const to = Math.min(a1, t - b0);
  if (to <= from) return { y: 0, from: 0, to: 0 };
  const N = 200;
  const w = (to - from) / N;
  // step inside by a hair so that edge samples use the value inside the overlap
  const f = (u: number) => {
    const v = Math.min(to - 1e-12, Math.max(from + 1e-12, u));
    return shapeAt(x, v) * shapeAt(h, t - v);
  };
  let s = f(from) + f(to);
  for (let i = 1; i < N; i++) s += f(from + i * w) * (i % 2 ? 4 : 2);
  return { y: (s * w) / 3, from, to };
}

// ---------------------------------------------------------- difference equations

/** y[n] = a1 y[n-1] + a2 y[n-2] + b0 x[n] + b1 x[n-1] + b2 x[n-2], drawn as one shared delay line. */
export interface Filter {
  a: [number, number];
  b: [number, number, number];
}
export interface FilterStep {
  n: number;
  x: number;
  /** Output of the first summer (q[n] in the Lecture 7 exercise). */
  w: number;
  w1: number;
  w2: number;
  y: number;
}
export function runFilter(f: Filter, x: (n: number) => number, count: number): FilterStep[] {
  const out: FilterStep[] = [];
  let w1 = 0;
  let w2 = 0;
  for (let n = 0; n < count; n++) {
    const w = x(n) + f.a[0] * w1 + f.a[1] * w2;
    out.push({ n, x: x(n), w, w1, w2, y: f.b[0] * w + f.b[1] * w1 + f.b[2] * w2 });
    w2 = w1;
    w1 = w;
  }
  return out;
}

/** c2 x[k+2] + c1 x[k+1] + c0 x[k] = f(k). Order 1 when c2 = 0. */
export type Forcing = 'zero' | 'one' | 'k' | 'k2' | '-k2';
export const FORCING: Record<Forcing, { tex: string; f: (k: number) => number }> = {
  zero: { tex: '0', f: () => 0 },
  one: { tex: '1', f: () => 1 },
  k: { tex: 'k', f: (k) => k },
  k2: { tex: 'k^2', f: (k) => k * k },
  '-k2': { tex: '-k^2', f: (k) => -k * k },
};
export function recurse(c: [number, number, number], init: [number, number], force: Forcing, upto: number): number[] {
  const [c2, c1, c0] = c;
  const x = c2 !== 0 ? [...init] : [init[0]];
  for (let k = 0; x.length <= upto; k++) {
    const f = FORCING[force].f(k);
    x.push(c2 !== 0 ? (f - c1 * x[k + 1] - c0 * x[k]) / c2 : (f - c0 * x[k]) / c1);
  }
  return x;
}

/** The cases of a convolution integral: for each range of t, the limits of integration in LaTeX. */
export function cases(x: Shape, h: Shape): { from: number; to: number; lower: string | null; upper: string | null }[] {
  const ends = (s: Shape): [number, number] => (s.kind === 'exp' ? [0, Infinity] : shapeSpan(s));
  const [a0, a1] = ends(x);
  const [b0, b1] = ends(h);
  const cuts = [...new Set([a0 + b0, a0 + b1, a1 + b0, a1 + b1].filter(Number.isFinite))].sort((p, q) => p - q);
  const edges = [-Infinity, ...cuts, Infinity];
  const shifted = (b: number) => (b === 0 ? 't' : `t${b > 0 ? '-' : '+'}${Number(Math.abs(b).toFixed(3))}`);
  const text = (v: number) => String(Number(v.toFixed(3)));
  const out = edges.slice(0, -1).map((from, i) => {
    const to = edges[i + 1];
    const mid = from === -Infinity ? to - 1 : to === Infinity ? from + 1 : (from + to) / 2;
    const lo = Math.max(a0, mid - b1);
    const hi = Math.min(a1, mid - b0);
    if (hi <= lo) return { from, to, lower: null, upper: null };
    return { from, to, lower: lo === a0 ? text(a0) : shifted(b1), upper: hi === a1 ? text(a1) : shifted(b0) };
  });
  return out;
}
