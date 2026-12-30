import { div, frac, type Frac, gcdFrac, lcmFrac, value } from './frac';

/** omega = n/d, times pi when `pi` is true. Kept exact so that "is the ratio rational?" has a real answer. */
export interface Freq {
  n: number;
  d: number;
  pi: boolean;
}
export interface Tone {
  amp: number;
  kind: 'cos' | 'sin';
  w: Freq;
  phaseDeg: number;
}

export const rad = (w: Freq): number => (w.n / w.d) * (w.pi ? Math.PI : 1);
export const toneAt = (x: Tone, t: number): number => x.amp * Math[x.kind](rad(x.w) * t + (x.phaseDeg * Math.PI) / 180);
export const sumAt = (dc: number, tones: Tone[], t: number): number => tones.reduce((s, x) => s + toneAt(x, t), dc);

/** T = 2 pi / omega as an exact multiple of 1 or of pi. */
export interface Period {
  f: Frac;
  /** True when the value is f times pi (omega had no pi in it). */
  pi: boolean;
}
export const periodOf = (w: Freq): Period => ({ f: div(frac(2), frac(w.n, w.d)), pi: !w.pi });
export const periodValue = (p: Period): number => value(p.f) * (p.pi ? Math.PI : 1);

export interface Line {
  /** Harmonic number, or null when the sum is not periodic. */
  k: number | null;
  w: number;
  /** Complex coefficient X_k. */
  re: number;
  im: number;
  mag: number;
  deg: number;
}

export interface ToneSum {
  periods: Period[];
  periodic: boolean;
  T0: Period | null;
  /** omega_0 as an exact Freq. */
  w0: Freq | null;
  /** Tones after merging equal frequencies: A cos(wt + phase). */
  merged: { w: Freq; amp: number; deg: number }[];
  lines: Line[];
  power: number;
}

export function analyse(dc: number, tones: Tone[]): ToneSum {
  const live = tones.filter((x) => x.amp !== 0);
  const periods = live.map((x) => periodOf(x.w));
  const periodic = live.length > 0 && live.every((x) => x.w.pi === live[0].w.pi);
  const T0 = periodic ? { f: periods.map((p) => p.f).reduce(lcmFrac), pi: periods[0].pi } : null;
  const g = periodic ? live.map((x) => frac(x.w.n, x.w.d)).reduce(gcdFrac) : null;
  const w0 = g ? { n: g.n, d: g.d, pi: live[0].w.pi } : null;

  // Equal frequencies add as phasors before anything is squared.
  const groups = new Map<string, { w: Freq; re: number; im: number }>();
  for (const x of live) {
    const f = frac(x.w.n, x.w.d);
    const key = `${f.n}/${f.d}${x.w.pi}`;
    const ph = ((x.phaseDeg - (x.kind === 'sin' ? 90 : 0)) * Math.PI) / 180;
    const old = groups.get(key) ?? { w: { ...f, pi: x.w.pi }, re: 0, im: 0 };
    groups.set(key, { w: old.w, re: old.re + x.amp * Math.cos(ph), im: old.im + x.amp * Math.sin(ph) });
  }
  const parts = [...groups.values()].sort((a, b) => rad(a.w) - rad(b.w));
  const merged = parts.map((p) => ({ w: p.w, amp: Math.hypot(p.re, p.im), deg: (Math.atan2(clean(p.im), clean(p.re)) * 180) / Math.PI }));
  const lines: Line[] = parts.map((p) => {
    const re = clean(p.re / 2);
    const im = clean(p.im / 2);
    const k = g ? value(div(frac(p.w.n, p.w.d), g)) : null;
    return { k, w: rad(p.w), re, im, mag: Math.hypot(re, im), deg: (Math.atan2(im, re) * 180) / Math.PI };
  });
  return { periods, periodic, T0, w0, merged, lines, power: dc * dc + merged.reduce((s, m) => s + (m.amp * m.amp) / 2, 0) };
}
const clean = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);

/** x[n] = cos(Omega n) repeats only if Omega / 2 pi is a ratio of integers k/N. */
export function discretePeriod(w: Freq): { ratio: Frac; N: number } | null {
  if (!w.pi) return null;
  const ratio = frac(w.n, 2 * w.d);
  return { ratio, N: ratio.d };
}

/** LaTeX for a frequency such as 4 pi / 3. */
export function texFreq(w: Freq): string {
  const f = frac(w.n, w.d);
  const top = w.pi ? (f.n === 1 ? '\\pi' : `${f.n}\\pi`) : String(f.n);
  return f.d === 1 ? top : `\\tfrac{${top}}{${f.d}}`;
}
export const texPeriod = (p: Period): string => texFreq({ ...p.f, pi: p.pi });
