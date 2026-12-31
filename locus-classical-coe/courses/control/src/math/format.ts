// Number and LaTeX formatting helpers.
import { C } from './complex';
import { Poly, trim, groupRoots } from './poly';
import { PFResult, displayTerms } from './partialFractions';

/** Compact human number: 3 significant figures, trailing zeros removed. */
export function fmt(x: number, sig = 3): string {
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '−∞';
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e5 || ax < 1e-3) {
    const e = Math.floor(Math.log10(ax));
    const m = x / Math.pow(10, e);
    return `${trimZeros(m.toFixed(sig - 1))}×10^${e}`.replace('-', '−');
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(ax)));
  return trimZeros(x.toFixed(Math.min(6, digits))).replace('-', '−');
}

/** Same as fmt but LaTeX-safe (uses \times 10^{e}). */
export function fmtTeX(x: number, sig = 3): string {
  if (x === Infinity) return '\\infty';
  if (x === -Infinity) return '-\\infty';
  if (!Number.isFinite(x)) return '\\text{—}';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e5 || ax < 1e-3) {
    const e = Math.floor(Math.log10(ax));
    const m = x / Math.pow(10, e);
    return `${trimZeros(m.toFixed(sig - 1))}\\times10^{${e}}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(ax)));
  return trimZeros(x.toFixed(Math.min(6, digits)));
}

function trimZeros(s: string) {
  if (!s.includes('.')) return s;
  return s.replace(/0+$/, '').replace(/\.$/, '');
}

/** Best rational approximation p/q with q ≤ maxDen, if it matches to tolerance. */
export function toFraction(x: number, maxDen = 200, tol = 1e-9): [number, number] | null {
  if (!Number.isFinite(x)) return null;
  const sign = x < 0 ? -1 : 1;
  let a = Math.abs(x);
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1;
  for (let i = 0; i < 30; i++) {
    const ai = Math.floor(a);
    const h2 = ai * h1 + h0, k2 = ai * k1 + k0;
    if (k2 > maxDen) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(Math.abs(x) - h1 / k1) <= tol * Math.max(1, Math.abs(x))) return [sign * h1, k1];
    const frac = a - ai;
    if (frac < 1e-15) break;
    a = 1 / frac;
  }
  return null;
}

/** Number as LaTeX, preferring an exact small fraction. */
export function numTeX(x: number, sig = 4, maxDen = 120): string {
  if (Math.abs(x - Math.round(x)) < 1e-7 * Math.max(1, Math.abs(x))) return String(Math.round(x));
  const f = toFraction(x, maxDen, 1e-7);
  if (f) {
    const [p, q] = f;
    if (q === 1) return String(p);
    return `${p < 0 ? '-' : ''}\\tfrac{${Math.abs(p)}}{${q}}`;
  }
  return fmtTeX(x, sig);
}

/** Polynomial in `v` as LaTeX, e.g. s^{2}+4.2s+36. */
export function polyTeX(p: Poly, v = 's', sig = 4, frac = false): string {
  const t = trim(p);
  const n = t.length - 1;
  const parts: string[] = [];
  t.forEach((c, i) => {
    const k = n - i;
    if (Math.abs(c) < 1e-12) return;
    const ac = Math.abs(c);
    const coef = k > 0 && Math.abs(ac - 1) < 1e-9 ? '' : frac ? numTeX(ac, sig, 20) : numPlain(ac, sig);
    const pw = k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`;
    parts.push(`${c < 0 ? '-' : '+'}${coef}${pw}`);
  });
  if (!parts.length) return '0';
  let s = parts.join('');
  if (s.startsWith('+')) s = s.slice(1);
  return s.replace(/([+-])/g, ' $1 ').trim().replace(/^- /, '-');
}

function numPlain(x: number, sig: number) {
  if (Math.abs(x - Math.round(x)) < 1e-7 * Math.max(1, Math.abs(x))) return String(Math.round(x));
  return fmtTeX(x, sig);
}

/** Factored form from roots: (s+2)(s^{2}+2s+5). Real roots → linear, complex pairs → quadratic. */
export function factoredTeX(rs: C[], v = 's', sig = 3): string {
  const g = groupRoots(rs, 1e-6);
  const parts: string[] = [];
  for (const { r, m } of g) {
    if (r.im < -1e-9) continue;
    let f: string;
    if (Math.abs(r.im) <= 1e-9) {
      f = Math.abs(r.re) < 1e-12 ? v : `(${v}${r.re > 0 ? '-' : '+'}${numPlain(Math.abs(r.re), sig)})`;
    } else {
      const b = -2 * r.re, c = r.re * r.re + r.im * r.im;
      f = `(${polyTeX([1, b, c], v, sig)})`;
    }
    parts.push(m > 1 ? `${f}^{${m}}` : f);
  }
  return parts.join('') || '1';
}

export function tfTeX(num: Poly, den: Poly, v = 's'): string {
  return `\\dfrac{${polyTeX(num, v)}}{${polyTeX(den, v)}}`;
}

export function complexTeX(z: C, sig = 3): string {
  if (Math.abs(z.im) < 1e-9) return fmtTeX(z.re, sig);
  const re = Math.abs(z.re) < 1e-9 ? '' : fmtTeX(z.re, sig);
  const im = fmtTeX(Math.abs(z.im), sig);
  return `${re}${re ? (z.im < 0 ? ' - ' : ' + ') : z.im < 0 ? '-' : ''}j${im}`;
}

export function complexText(z: C, sig = 3): string {
  if (Math.abs(z.im) < 1e-9) return fmt(z.re, sig);
  const re = Math.abs(z.re) < 1e-9 ? '' : fmt(z.re, sig);
  return `${re}${re ? (z.im < 0 ? ' − ' : ' + ') : z.im < 0 ? '−' : ''}j${fmt(Math.abs(z.im), sig)}`;
}

/** LaTeX for the expansion: Σ A/(s-p)^k. */
export function pfTeX(pf: PFResult): string {
  const parts: string[] = [];
  const d = trim(pf.direct);
  if (!(d.length === 1 && d[0] === 0)) parts.push(polyTeX(d));
  for (const { term, pair } of displayTerms(pf)) {
    const { pole, power, coef } = term;
    if (pair) {
      // combine conjugates: (A s + B)/((s-σ)^2+ω^2) for power 1
      if (power === 1) {
        let A = 2 * coef.re;
        let B = -2 * (coef.re * pole.re + coef.im * pole.im);
        const den = polyTeX([1, -2 * pole.re, pole.re * pole.re + pole.im * pole.im]);
        const negate = A < -1e-12 || (Math.abs(A) <= 1e-12 && B < 0);
        if (negate) { A = -A; B = -B; }
        parts.push(`${negate ? '-' : ''}\\dfrac{${polyTeX([A, B], 's', 4, true)}}{${den}}`);
      } else {
        parts.push(`\\dfrac{${complexTeX(coef)}}{(s-(${complexTeX(pole)}))^{${power}}} + \\text{c.c.}`);
      }
      continue;
    }
    if (Math.abs(coef.re) < 1e-12) continue;
    const base = Math.abs(pole.re) < 1e-12 ? 's' : `(s${pole.re > 0 ? '-' : '+'}${numPlain(Math.abs(pole.re), 4)})`;
    const den = power > 1 ? `${base}^{${power}}` : base.replace(/^\((.*)\)$/, '$1');
    parts.push(`${coef.re < 0 ? '-' : ''}\\dfrac{${numTeX(Math.abs(coef.re))}}{${den}}`);
  }
  return parts.join(' + ').replace(/\+ -/g, '- ');
}

/** LaTeX for f(t) built from the expansion. */
export function timeTeX(pf: PFResult): string {
  const parts: string[] = [];
  const d = trim(pf.direct);
  if (!(d.length === 1 && d[0] === 0)) {
    const n = d.length - 1;
    d.forEach((c, i) => {
      const k = n - i;
      if (Math.abs(c) < 1e-12) return;
      const dd = k === 0 ? '\\delta(t)' : k === 1 ? "\\delta'(t)" : `\\delta^{(${k})}(t)`;
      parts.push(`${coefTeX(c, true)}${dd}`);
    });
  }
  for (const { term, pair } of displayTerms(pf)) {
    const { pole, power, coef } = term;
    const tp = power === 1 ? '' : power === 2 ? 't' : `\\tfrac{t^{${power - 1}}}{${fact(power - 1)}}`;
    const e = Math.abs(pole.re) < 1e-12 ? '' : `e^{${numPlain(pole.re, 4) === '1' ? '' : numTeX(pole.re)}t}`.replace('e^{-1t}', 'e^{-t}').replace('e^{1t}', 'e^{t}');
    if (pair) {
      const w = Math.abs(pole.im);
      const A = 2 * coef.re, B = -2 * coef.im; // 2Re(c e^{jωt}) = 2Re(c) cos ωt − 2Im(c) sin ωt
      const wt = `${numPlain(w, 4) === '1' ? '' : numTeX(w)}t`;
      let lead: number, inner: string;
      if (Math.abs(A) > 1e-12 && Math.abs(B) > 1e-12) {
        lead = A;
        const r = B / A;
        inner = `(\\cos ${wt} ${r < 0 ? '-' : '+'} ${coefTeX(Math.abs(r), true)}\\sin ${wt})`;
      } else if (Math.abs(A) > 1e-12) { lead = A; inner = `\\cos ${wt}`; }
      else { lead = B; inner = `\\sin ${wt}`; }
      parts.push(`${coefTeX(lead, false)}${tp}${e}${inner}`);
      continue;
    }
    if (Math.abs(coef.re) < 1e-12) continue;
    const body = `${tp}${e}`;
    parts.push(body ? `${coefTeX(coef.re, false)}${body}` : numTeX(coef.re));
  }
  if (!parts.length) return '0';
  return parts.join(' + ').replace(/\+ -/g, '- ');
}

function coefTeX(c: number, keepOne: boolean) {
  if (Math.abs(c - 1) < 1e-12) return keepOne ? '' : '';
  if (Math.abs(c + 1) < 1e-12) return '-';
  return numTeX(c);
}

function fact(n: number) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
