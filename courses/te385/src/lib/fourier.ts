/** Fourier series and Fourier transform of the lecture signals. */
export interface C {
  re: number;
  im: number;
}
export const cAbs = (c: C): number => Math.hypot(c.re, c.im);
export const cArg = (c: C): number => Math.atan2(Math.abs(c.im) < 1e-12 ? 0 : c.im, Math.abs(c.re) < 1e-12 ? 0 : c.re);
export const cMul = (a: C, b: C): C => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const expj = (th: number): C => ({ re: Math.cos(th), im: Math.sin(th) });

/** Two definitions are in use: Lecture 3 has sin(pi x)/(pi x), Lecture 4 has sin(x)/x. */
export const sincPi = (x: number): number => (Math.abs(x) < 1e-12 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
export const sinc = (x: number): number => (Math.abs(x) < 1e-12 ? 1 : Math.sin(x) / x);

export type Wave =
  /** `hi` while within width/2 of `centre`, otherwise `lo`. */
  | { kind: 'rect'; T: number; lo: number; hi: number; width: number; centre: number }
  | { kind: 'saw'; T: number; A: number }
  | { kind: 'tri'; T: number; A: number };

export function waveAt(w: Wave, t: number): number {
  const wrap = (u: number) => u - w.T * Math.round(u / w.T); // into [-T/2, T/2]
  if (w.kind === 'rect') {
    const u = Math.abs(wrap(t - w.centre));
    return u < w.width / 2 - 1e-12 ? w.hi : u > w.width / 2 + 1e-12 ? w.lo : (w.hi + w.lo) / 2;
  }
  const u = wrap(t);
  if (w.kind === 'saw') return Math.abs(Math.abs(u) - w.T / 2) < 1e-12 ? 0 : (2 * w.A * u) / w.T;
  return w.A * (1 - (4 * Math.abs(u)) / w.T);
}

/** X_n = (1/T) times the integral over one period of x(t) e^(-j n w0 t). */
export function coefficient(w: Wave, n: number): C {
  if (w.kind === 'rect') {
    const duty = w.width / w.T;
    if (n === 0) return { re: w.lo + (w.hi - w.lo) * duty, im: 0 };
    const m = (w.hi - w.lo) * duty * sincPi(n * duty);
    return cMul({ re: m, im: 0 }, expj((-2 * Math.PI * n * w.centre) / w.T));
  }
  if (n === 0) return { re: 0, im: 0 };
  if (w.kind === 'saw') return { re: 0, im: (w.A * (n % 2 ? -1 : 1)) / (n * Math.PI) }; // x is odd, so X_n is imaginary
  return { re: n % 2 ? (4 * w.A) / (n * n * Math.PI ** 2) : 0, im: 0 };
}
export const a0 = (w: Wave): number => coefficient(w, 0).re;
export const an = (w: Wave, n: number): number => 2 * coefficient(w, n).re;
export const bn = (w: Wave, n: number): number => -2 * coefficient(w, n).im;

export function partialSum(w: Wave, N: number, t: number): number {
  const w0 = (2 * Math.PI) / w.T;
  let s = a0(w);
  for (let n = 1; n <= N; n++) s += an(w, n) * Math.cos(n * w0 * t) + bn(w, n) * Math.sin(n * w0 * t);
  return s;
}

/** Aperiodic signals: A over a width, or A e^(-at) u(t), then delayed by t0 and multiplied by e^(j w0 t). */
export type Aperiodic = ({ kind: 'pulse'; A: number; width: number } | { kind: 'exp'; A: number; a: number }) & { t0: number; w0: number };

export function ft(x: Aperiodic, w: number): C {
  const v = w - x.w0; // frequency shift
  const base: C = x.kind === 'pulse' ? { re: x.A * x.width * sinc((v * x.width) / 2), im: 0 } : { re: (x.A * x.a) / (x.a ** 2 + v ** 2), im: (-x.A * v) / (x.a ** 2 + v ** 2) };
  return cMul(base, expj(-v * x.t0)); // time shift
}
/** Envelope |x(t)|, which the frequency shift does not touch. */
export const envelope = (x: Aperiodic, t: number): number => {
  const u = t - x.t0;
  return x.kind === 'pulse' ? (Math.abs(u) <= x.width / 2 ? x.A : 0) : u >= 0 ? x.A * Math.exp(-x.a * u) : 0;
};
