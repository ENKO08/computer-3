/**
 * Partial-fraction expansion of F(s) = N(s)/D(s) with real, repeated and complex poles,
 * including the polynomial part when the fraction is improper (the notes' long-division case).
 */
import { C, cx, add, mul, div, scale, sub, exp, abs, conj } from './complex';
import { Poly, trim, pdiv, roots, groupRoots, taylorAt, degree } from './poly';

export interface PFTerm {
  pole: C;
  power: number; // term coef/(s-p)^power
  coef: C;
}

export interface PFResult {
  direct: Poly;          // polynomial part (highest power first), [0] if proper
  remainder: Poly;
  terms: PFTerm[];
  den: Poly;
}

export function partialFractions(numIn: Poly, denIn: Poly): PFResult {
  const num = trim(numIn), den = trim(denIn);
  let direct: Poly = [0];
  let rem = num;
  if (degree(num) >= degree(den)) {
    const { q, r } = pdiv(num, den);
    direct = q;
    rem = r;
  }
  const lead = den[0];
  const groups = groupRoots(roots(den), 1e-4);
  const terms: PFTerm[] = [];
  for (let gi = 0; gi < groups.length; gi++) {
    const { r: p, m } = groups[gi];
    // φ(s) = N(s) / (lead · Π_{other q} (s-q)^{m_q}), Taylor-expanded at p up to order m-1
    const Nt = taylorAt(rem, p, m - 1); // lowest power first in h
    let series: C[] = [cx(1 / lead)];
    for (let gj = 0; gj < groups.length; gj++) {
      if (gj === gi) continue;
      const { r: q, m: mq } = groups[gj];
      const a = sub(p, q); // (s-q) = a + h → 1/(a+h) = (1/a) Σ (-h/a)^k
      const inv: C[] = [];
      let term = div(cx(1), a);
      for (let k = 0; k < m; k++) {
        inv.push(term);
        term = div(scale(term, -1), a);
      }
      for (let e = 0; e < mq; e++) series = seriesMul(series, inv, m);
    }
    const phi = seriesMul(Nt, series, m);
    for (let j = 1; j <= m; j++) {
      const c = phi[m - j] ?? cx(0);
      terms.push({ pole: p, power: j, coef: c });
    }
  }
  return { direct, remainder: rem, terms, den };
}

function seriesMul(a: C[], b: C[], n: number): C[] {
  const out: C[] = new Array(n).fill(null).map(() => cx(0));
  for (let i = 0; i < Math.min(n, a.length); i++)
    for (let j = 0; j < Math.min(n - i, b.length); j++) out[i + j] = add(out[i + j], mul(a[i], b[j]));
  return out;
}

/** f(t) from the expansion (impulse terms of the direct part are excluded; see `direct`). */
export function pfTime(pf: PFResult, t: number): number {
  let s = 0;
  for (const { pole, power, coef } of pf.terms) {
    const v = scale(mul(coef, exp(scale(pole, t))), Math.pow(t, power - 1) / factorial(power - 1));
    s += v.re;
  }
  return s;
}

/** A single term's contribution to f(t) (complex pairs combined when `pairWith` is used). */
export function termTime(term: PFTerm, t: number, combineConjugate: boolean): number {
  const v = scale(mul(term.coef, exp(scale(term.pole, t))), Math.pow(t, term.power - 1) / factorial(term.power - 1));
  return combineConjugate ? 2 * v.re : v.re;
}

function factorial(n: number) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Terms with the lower conjugate of each complex pair removed (they're shown combined). */
export function displayTerms(pf: PFResult): { term: PFTerm; pair: boolean }[] {
  const out: { term: PFTerm; pair: boolean }[] = [];
  for (const t of pf.terms) {
    if (t.pole.im < -1e-9) continue;
    out.push({ term: t, pair: t.pole.im > 1e-9 });
  }
  return out;
}

export { abs, conj };
