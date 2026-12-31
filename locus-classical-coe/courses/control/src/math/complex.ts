// Minimal complex arithmetic used throughout the engine.
export interface C {
  re: number;
  im: number;
}

export const cx = (re: number, im = 0): C => ({ re, im });
export const ZERO: C = { re: 0, im: 0 };
export const ONE: C = { re: 1, im: 0 };

export const add = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im });
export const sub = (a: C, b: C): C => ({ re: a.re - b.re, im: a.im - b.im });
export const mul = (a: C, b: C): C => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const scale = (a: C, k: number): C => ({ re: a.re * k, im: a.im * k });
export const neg = (a: C): C => ({ re: -a.re, im: -a.im });
export const conj = (a: C): C => ({ re: a.re, im: -a.im });
export const abs = (a: C): number => Math.hypot(a.re, a.im);
export const arg = (a: C): number => Math.atan2(a.im, a.re);

export function div(a: C, b: C): C {
  // Smith's algorithm: avoids overflow / underflow for very different magnitudes.
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    if (b.re === 0) return { re: a.re === 0 && a.im === 0 ? NaN : Infinity, im: NaN };
    const r = b.im / b.re;
    const d = b.re + b.im * r;
    return { re: (a.re + a.im * r) / d, im: (a.im - a.re * r) / d };
  }
  const r = b.re / b.im;
  const d = b.re * r + b.im;
  return { re: (a.re * r + a.im) / d, im: (a.im * r - a.re) / d };
}

export const inv = (a: C): C => div(ONE, a);

export function exp(a: C): C {
  const m = Math.exp(a.re);
  return { re: m * Math.cos(a.im), im: m * Math.sin(a.im) };
}

export function sqrt(a: C): C {
  const r = abs(a);
  if (r === 0) return { re: 0, im: 0 };
  const re = Math.sqrt((r + a.re) / 2);
  const im = Math.sqrt(Math.max(0, (r - a.re) / 2));
  return { re, im: a.im < 0 ? -im : im };
}

export function powi(a: C, n: number): C {
  let r = ONE;
  for (let i = 0; i < n; i++) r = mul(r, a);
  return r;
}

export const isFiniteC = (a: C) => Number.isFinite(a.re) && Number.isFinite(a.im);
export const approxEq = (a: C, b: C, tol = 1e-9) => abs(sub(a, b)) <= tol * Math.max(1, abs(a), abs(b));
