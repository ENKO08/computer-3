// STAT 392: recompute every Mastery Lab answer with the engine (sums, integrals, the named
// distributions, derivatives of MGFs) rather than trusting the typed numbers, check every symbolic
// answer against the engine's own functions, and re-derive the numbers quoted in the lessons.
import { PS } from '../src/courses/probstats';
import * as D from '../src/courses/probstats/engine/prob';
import { PMFS, PDFS, CONSTANTS } from '../src/courses/probstats/engine/data';
import { BAYES } from '../src/courses/probstats/widgets/BayesLab';
import { MGFS } from '../src/courses/probstats/widgets/MgfLab';
import { structure, ok } from './check';
import { checkField } from '../src/kit/answers';
import { evaluate } from '../src/kit/math/expr';
import { isExprField, isTextField } from '../src/kit/types';
import type { Field, NumField } from '../src/kit/types';

const close = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= Math.max(1e-9, rel * Math.abs(b));

export function psTests() {
  structure(PS);
  const P = Object.fromEntries(PS.problems.map((p) => [p.id, p]));
  const isPmf = (d: D.Pmf) => d.ps.every((p) => p >= -1e-12) && close(D.total(d), 1, 1e-9);
  const yn = (b: boolean) => (b ? 'yes' : 'no');
  const area = (k: string, a: number, b: number) => { const d = PDFS[k]; return D.area(d, a, b, 20000); };
  const F = (k: string, x: number) => PDFS[k].F!(x);
  const Fd = (k: string, x: number) => D.cdfAt(PMFS[k].d, x);
  const bayes = (k: string) => { const c = BAYES[k]; return { PD: D.totalProb(c.pri, c.lik), post: D.posterior(c.pri, c.lik, c.ask) }; };
  const mom = (M: (t: number) => number) => { const { d1, d2 } = D.derivs(M, 0, 1e-4); return { mean: d1, v: d2 - d1 * d1 }; };
  const disc = (pairs: [number, number][]) => D.pmf(pairs);

  // ------------------------------------------------------------------ the engine against known values
  ok(D.comb(30, 5) === 142506 && D.comb(20, 4) === 4845 && D.comb(9000, 2) === 40495500, 'comb: exact values');
  ok(close(D.simpson((x) => x * x, 0, 3), 9), 'simpson: ∫x² over [0,3] = 9');
  ok(close(D.total(D.binom(17, 0.37)), 1, 1e-9), 'binomial PMF sums to 1');
  ok(close(D.total(D.hyper(30, 10, 5)), 1, 1e-9), 'hypergeometric PMF sums to 1');
  ok(close(D.total(D.pois(4, 60)), 1, 1e-9), 'Poisson PMF sums to 1');
  ok(close(D.mean(D.binom(12, 0.6)), 7.2, 1e-9) && close(D.variance(D.binom(12, 0.6)), 2.88, 1e-9), 'binomial mean and variance');
  ok(close(D.mean(D.hyper(30, 10, 5)), 5 / 3, 1e-9) && close(D.variance(D.hyper(30, 10, 5)), 250 / 261, 1e-9), 'hypergeometric mean and variance');
  let nbSum = 0; for (let x = 4; x < 400; x++) nbSum += D.nbPmf(0.3, 4, x);
  ok(close(nbSum, 1, 1e-9), 'negative binomial PMF sums to 1');
  for (const [k, d] of Object.entries(PDFS)) {
    const far = Number.isFinite(d.hi) ? d.hi : d.lo + (d.tail ?? 200);
    // heavy tails (1/x³) are cut off at "far"; add back the exact tail from the CDF
    const tot = D.area(d, d.lo, far, 40000) + (d.F && !Number.isFinite(d.hi) ? 1 - d.F(far) : 0);
    ok(close(tot, 1, 1e-5), `PDF ${k}: total area is 1 (got ${tot})`);
    if (d.F) for (const x of [d.lo + (far - d.lo) * 0.13, d.lo + (far - d.lo) * 0.41, (d.a + d.b) / 2]) {
      if (x < d.xr[0] || x > d.xr[1]) continue;
      ok(close(D.area(d, d.lo, x, 20000), d.F(x), 5e-4) || Math.abs(D.area(d, d.lo, x, 20000) - d.F(x)) < 2e-4, `PDF ${k}: F(${x.toFixed(3)}) matches the area`);
    }
  }
  for (const [k, c] of Object.entries(CONSTANTS)) {
    const far = Number.isFinite(c.hi) ? c.hi : c.lo + (c.tail ?? 100);
    ok(close(D.simpson((x) => c.fc(c.c, x), c.lo, far, 40000), 1, 5e-4), `constant ${k}: the stated constant gives area 1`);
  }
  for (const [k, p] of Object.entries(PMFS)) if (!['ex1a', 'ex1c', 'try1a', 't2p3a', 't2p5b', 't2p5c', 'try3'].includes(k) && !p.infinite) ok(isPmf(p.d), `PMF preset ${k} is a PMF`);
  for (const [k, m] of Object.entries(MGFS)) {
    const { mean, v } = mom(m.M);
    ok(close(mean, m.mean, 1e-4) && close(v + mean * mean, m.ex2, 1e-3), `MGF ${k}: stated moments match the derivatives`);
    ok(close(m.M(0), 1, 1e-12), `MGF ${k}: M(0) = 1`);
  }

  // ------------------------------------------------------------------ every problem, recomputed
  const W: Record<string, (number | string)[]> = {
    'ps-t2b1': [bayes('george').PD, bayes('george').post],
    'ps-t2b2': [bayes('machines').PD, bayes('machines').post],
    'ps-t2b3': [bayes('hotels').PD, bayes('hotels').post],
    'ps-t2b4': [bayes('accounts').PD, bayes('accounts').post],
    'ps-t2b5': [bayes('nails').PD * 100, bayes('nails').post],
    'ps-x-venn': [0.5 + 0.4 - 0.15, 0.15 / 0.4, 1 - (0.5 + 0.4 - 0.15), yn(close(0.5 * 0.4, 0.15))],
    'ps-x-flag': [D.totalProb([0.04, 0.96], [0.95, 0.02]), D.posterior([0.04, 0.96], [0.95, 0.02], 0), D.posterior([0.04, 0.96], [0.05, 0.98], 0)],
    'ps-t2p1': ['continuous', 'discrete', 'continuous', 'continuous'],
    'ps-rv-ex1': [yn(isPmf(PMFS.ex1a.d)), yn(isPmf(PMFS.ex1b.d)), yn(isPmf(PMFS.ex1c.d))],
    'ps-rv-ex2': [1 - (0.25 + 0.5 + 0.125), D.prob(PMFS.ex2.d, (y) => y > 0 && y < 2), D.prob(PMFS.ex2.d, (y) => y >= 2)],
    'ps-rv-try1': [yn(isPmf(PMFS.try1a.d)), 'yes', 1 / (1 / (1 - 1 / 3)), (2 / 3) * (1 / 3) ** 2],
    'ps-t2p2': [1 / (1 + 2 + 3 + 4), D.prob(PMFS.t2p2.d, (x) => x >= 0 && x < 2), D.prob(PMFS.t2p2.d, (x) => x > 1)],
    'ps-t2p3': [yn(isPmf(PMFS.t2p3a.d)), yn(isPmf(PMFS.t2p3b.d)), yn(isPmf(PMFS.t2p3c.d))],
    'ps-t2p4': [D.prob(PMFS.t2p4.d, (x) => x >= -2 && x < 4), D.prob(PMFS.t2p4.d, (x) => x > 0), D.prob(PMFS.t2p4.d, (x) => x <= 4)],
    'ps-t2p5': [yn(isPmf(PMFS.t2p5a.d)), yn(isPmf(PMFS.t2p5b.d)), yn(isPmf(PMFS.t2p5c.d)), 'yes'],
    'ps-t2p6': [D.prob(PMFS.dice.d, (x) => x === 4), D.prob(PMFS.dice.d, (x) => x === 7), D.prob(PMFS.dice.d, (x) => x > 8), D.prob(PMFS.dice.d, (x) => x > 3 && x < 11)],
    'ps-t2p7': [D.prob(PMFS.t2p7.d, (x) => x === 0), D.prob(PMFS.t2p7.d, (x) => x === 1.5), D.prob(PMFS.t2p7.d, (x) => x > 0.5 && x < 2.7), D.prob(PMFS.t2p7.d, (x) => x > 3), D.prob(PMFS.t2p7.d, (x) => x >= 0 && x < 2)],
    'ps-t2p8': [1 / [0, 1, 2, 3].reduce((s, x) => s + x * x + 4, 0), 1 / [0, 1, 2].reduce((s, x) => s + D.comb(2, x) * D.comb(3, 3 - x), 0)],
    'ps-rv-ex3': [area('ex3', 0, 3), area('ex3', 1, 3)],
    'ps-rv-ex4': [1 / D.simpson(Math.sqrt, 0, 1, 40000), area('ex4', 0, 0.25)],
    'ps-rv-try2': [area('call', 0, 160), area('call', 0, 7), area('call', 7, 160), area('call', 7, 7)],
    'ps-t2d1': [1 / D.simpson((x) => Math.exp(-4 * x), 0, 12, 20000), 1 / D.simpson((x) => x * x, -1, 10), 1 / D.simpson((x) => 1 + 2 * x, 0, 2), 0.5],
    'ps-t2d2': [area('rain', 0, 1), area('rain', 1.5, 2), 0, area('rain', 0, 1)],
    'ps-t2d3': [area('vee', -0.5, -0.3), area('vee', -0.5, 0.3), area('vee', -0.2, 0.2)],
    'ps-t2d4': [area('valve', 0, 2), area('valve', 2, 3), area('valve', 1.5, 2.5)],
    'ps-t2d6': [area('t2d6', 2, 4), area('t2d6', 3, 4)],
    'ps-t2d7': [area('mail', 0, 0.8), area('mail', 0.25, 0.5)],
    'ps-t2d8': [area('u13', 1, 3), area('u13', 2, 2.5), area('u13', 1, 1.6)],
    'ps-t2d9': [area('hinge', 74.6, 74.8), area('hinge', 74.7, 75.3)],
    'ps-t2d10': [1 - area('rod', 2.25, 2.75)],
    'ps-t2d11': [area('assembly', 35, 40), 40 - 0.9 / 0.1],
    'ps-t2d12': ['no', 'yes', 'no', yn(close(area('twoblock', 0, 3), 1, 1e-4))],
    'ps-t2d13': [area('u030', 25, 30) / area('u030', 15, 30), area('u030', 15, 20) / area('u030', 15, 30), area('u030', 15, 22) / area('u030', 0, 22), area('u030', 0, 13) / area('u030', 0, 18)],
    'ps-rv-ex5': [Fd('ex5', 0.5), Fd('ex5', 1.5), Fd('ex5', 3), Fd('ex5', 6)],
    'ps-rv-ex6': D.pmfFromCdf([[-2, 0.2], [0, 0.7], [2, 1]]).ps,
    'ps-rv-try3': [D.total(PMFS.try3.d), yn(isPmf(PMFS.try3.d)), Fd('t3c4', -3), Fd('t3c4', -0.5), Fd('t3c4', 3), Fd('t3c4', 8)],
    'ps-rv-ex7': [NaN, F('ex7', 1)],
    'ps-rv-ex8': [NaN, NaN],
    'ps-rv-try4c': [PDFS.try4.f(1), NaN, F('try4', 3) - F('try4', 1), F('try4', 3), (1 - F('try4', 2)) / (1 - F('try4', 2))],
    'ps-t3c2': [Fd('t3c2', 4), Fd('t3c2', 4) - Fd('t3c2', -5), D.prob(PMFS.t3c2.d, (x) => x === 4), ...PMFS.t3c2.d.ps],
    'ps-t3c3': [Fd('t3c3', 3), Fd('t3c3', 4), Fd('t3c3', 5.2) - Fd('t3c3', 1.5), ...PMFS.t3c3.d.ps],
    'ps-t3c5': [F('sq', -1), F('sq', 0.5), 1 - F('sq', 0.4), F('sq', 0.5) - F('sq', 0.2), (1 - F('sq', 0.4)) / (1 - F('sq', 0.2))],
    'ps-t3c6': [NaN, 1 - F('motor', 5), F('motor', 10), F('motor', 7) - F('motor', 5)],
    'ps-t3c7': [F('profit', 2), 1 - F('profit', 0.5)],
    'ps-t3c8': [1 / D.simpson((x) => x, 1, 5), F('kx', 4), F('kx', 3) - F('kx', 2), 1 - F('kx', 7), (1 - F('kx', 4)) / (1 - F('kx', 2)), NaN, 'yes'],
    'ps-t3c9': [9, F('inv9', 4), F('inv9', 5) - F('inv9', 4), 1 - F('inv9', 6), NaN],
    'ps-t3c10': ['no', 'yes', 'no', 'no'],
    'ps-t3c11': [NaN, F('react', 200)],
    'ps-t3c12': [PDFS.u22.f(0), F('u22', 1.8), 1 - F('u22', -1.5), F('u22', -2), (1 - F('u22', 1)) / (1 - F('u22', 0.5))],
    'ps-t3c13': [1 / D.simpson((x) => Math.exp(-x), 0, 60, 40000), NaN, (1 - F('exp1', 8)) / (1 - F('exp1', 3)), (F('exp1', 4) - F('exp1', 1)) / F('exp1', 4)],
    'ps-t3c15': [area('shelf', 200, 20000) + 10000 / 20100 ** 2, F('shelf', 120) - F('shelf', 80)],
    'ps-t3c17': [NaN, F('half', 2), (F('half', 2) - F('half', 1)) / (F('half', 3) - F('half', 1))],
    'ps-rv-ex9': [D.mean(PMFS.ex9.d)],
    'ps-rv-ex10': [D.pdfMean(PDFS.cube), 2 * D.pdfMean(PDFS.cube) + 4],
    'ps-rv-try4e': [D.expect(PMFS.try4.d, (y) => y * y), D.expect(PMFS.try4.d, Math.sqrt), 2 * D.expect(PMFS.try4.d, Math.sqrt), D.pdfExpect(PDFS.dome, (z) => z * z), D.pdfExpect(PDFS.dome, (z) => z - 1), D.pdfExpect(PDFS.dome, Math.abs)],
    'ps-rv-ex11': [D.variance(PMFS.ex9.d), Math.sqrt(D.variance(PMFS.ex9.d))],
    'ps-rv-ex12': [D.pdfVar(PDFS.cube), 4 * D.pdfVar(PDFS.cube)],
    'ps-rv-try5': [Math.sqrt(4 * D.variance(PMFS.try5.d)), D.pdfVar(PDFS.dome), 9 * D.pdfVar(PDFS.dome)],
    'ps-t3m1': [5 - 1, 9 * 4],
    'ps-t3m2': [D.variance(PMFS.t3m2a.d), D.pdfVar(PDFS.gaps)],
    'ps-t3m4': [D.pdfMean(PDFS.pepsi), D.pdfVar(PDFS.pepsi)],
    'ps-t3m5': [4 * D.pdfMean(PDFS.ex7) + 3, 16 * D.pdfVar(PDFS.ex7)],
    'ps-t3m6': [3 * D.pdfMean(PDFS.clear) - 2, 9 * D.pdfVar(PDFS.clear)],
    'ps-t3m7': [D.expect(PMFS.try5.d, (x) => (2 * x + 1) ** 2), Math.sqrt(D.variance(disc(PMFS.try5.d.xs.map((x, i) => [(2 * x + 1) ** 2, PMFS.try5.d.ps[i]]))))],
    'ps-rv-ex13': [NaN, 3],
    'ps-rv-ex14': [NaN],
    'ps-rv-ex15': [mom(MGFS.exp3.M).mean, mom(MGFS.exp3.M).v],
    'ps-rv-ex16': [mom(MGFS.bin12.M).mean, mom(MGFS.bin12.M).v],
    'ps-rv-try6': [NaN, NaN, D.pdfMean(PDFS.gam), D.pdfVar(PDFS.gam)],
    'ps-x-mgfrules': [NaN, 2 * D.mean(D.binom(6, 0.6)) + 3, 4 * D.variance(D.binom(6, 0.6))],
    'ps-dd-uniform': [5 * D.mean(PMFS.digits.d), 25 * D.variance(PMFS.digits.d), 5 * Math.sqrt(D.variance(PMFS.digits.d))],
    'ps-dd-bern': [D.prob(PMFS.bern.d, (w) => w === 1), D.mean(PMFS.bern.d), D.variance(PMFS.bern.d)],
    'ps-dd-coins': [D.binomPmf(4, 0.5, 2), D.mean(D.binom(4, 0.5)), D.variance(D.binom(4, 0.5))],
    'ps-dd-defect': [D.prob(D.binom(3, 0.1), (x) => x <= 1)],
    'ps-dd-mgf': ['binomial', 6, 0.6, 1 - D.binomPmf(6, 0.6, 0)],
    'ps-x-guess': [D.mean(D.binom(10, 0.25)), D.variance(D.binom(10, 0.25)), D.prob(D.binom(10, 0.25), (x) => x >= 5)],
    'ps-dd-multi': [D.multinomPmf([5, 2, 3], [0.6, 0.3, 0.1]), 6, 2.4, 3, 2.1, 10 * 0.1, 10 * 0.1 * 0.9],
    'ps-dd-hyper': [D.hyperPmf(30, 10, 5, 1), 1 - D.hyperPmf(30, 10, 5, 0), D.hyperPmf(30, 10, 5, 5), D.mean(D.hyper(30, 10, 5))],
    'ps-x-committee': [D.hyperPmf(10, 4, 4, 2), D.mean(D.hyper(10, 4, 4)), 1 - D.hyperPmf(10, 4, 4, 0)],
    'ps-dd-geo1': [[1, 2, 3].reduce((s, x) => s + D.geomPmf(0.1, x), 0)],
    'ps-dd-geo2': [1 - Array.from({ length: 20 }, (_, i) => D.geomPmf(1 / 6, i + 1)).reduce((a, b) => a + b, 0)],
    'ps-dd-nb': [D.nbPmf(0.3, 4, 8), 5 / 0.3, (5 * 0.7) / 0.09],
    'ps-x-memory': [1 / 0.2, (1 - [1, 2, 3, 4, 5].reduce((s, x) => s + D.geomPmf(0.2, x), 0)) / (1 - [1, 2].reduce((s, x) => s + D.geomPmf(0.2, x), 0)), 0.8 / 0.2],
    'ps-dd-pois': [D.poisPmf(2, 0) + D.poisPmf(2, 1), 1 - [0, 1, 2, 3].reduce((s, x) => s + D.poisPmf(2, x), 0)],
    'ps-dd-taxes': [9000 * 0.001, [0, 1, 2].reduce((s, x) => s + D.poisPmf(9, x), 0)],
    'ps-x-typist': [D.poisPmf(6, 0), [0, 1, 2].reduce((s, x) => s + D.poisPmf(6, x), 0), 6, 6],
    'ps-x-atm': [D.poisPmf(2, 3), D.binomPmf(50, 0.02, 0), 1 / 0.02, 0.98 ** 30],
  };
  // symbolic answers, checked against the engine's functions at several points
  const E: Record<string, Record<number, (x: number) => number>> = {
    'ps-rv-ex7': { 0: (y) => F('ex7', y) },
    'ps-rv-ex8': { 0: (x) => PDFS.tri.f(x), 1: (x) => PDFS.tri.f(x) },
    'ps-rv-try4c': { 1: (z) => PDFS.try4.f(z) },
    'ps-t3c6': { 0: (x) => PDFS.motor.f(x) },
    'ps-t3c8': { 5: (x) => F('kx', x) },
    'ps-t3c9': { 4: (x) => PDFS.inv9.f(x) },
    'ps-t3c11': { 0: (x) => PDFS.react.f(x) },
    'ps-t3c13': { 1: (x) => F('exp1', x) },
    'ps-t3c17': { 0: (x) => F('half', x) },
    'ps-rv-ex13': { 0: (t) => D.simpson((y) => Math.exp(t * y) * PDFS.exp3.f(y), 0, 30, 30000) },
    'ps-rv-ex14': { 0: D.mgfOfPmf(D.binom(12, 0.6)) },
    'ps-rv-try6': { 0: D.mgfOfPmf(PMFS.try6a.d), 1: (t) => D.simpson((z) => Math.exp(t * z) * PDFS.gam.f(z), 0, 80, 40000) },
    'ps-x-mgfrules': { 0: (t) => Math.exp(3 * t) * D.mgfOfPmf(D.binom(6, 0.6))(2 * t) },
  };

  for (const p of PS.problems) {
    if (p.kind === 'mcq') continue;
    const want = W[p.id];
    ok(!!want, `${p.id}: has a recomputed answer`);
    if (!want) continue;
    const fs = p.fields ?? [];
    ok(want.length === fs.length, `${p.id}: ${fs.length} fields, ${want.length} recomputed values`);
    fs.forEach((f: Field, i) => {
      const w = want[i];
      if (isExprField(f)) {
        const g = E[p.id]?.[i];
        ok(!!g, `${p.id} field ${i + 1}: symbolic answer has an engine check`);
        if (!g) return;
        const [lo, hi] = f.ranges![f.vars[0]];
        for (const u of [0.17, 0.41, 0.68, 0.9]) {
          const x = lo + (hi - lo) * u;
          const got = evaluate(f.expr, { [f.vars[0]]: x }), exp = g(x);
          ok(close(got, exp, 2e-4) || Math.abs(got - exp) < 1e-6, `${p.id} field ${i + 1}: ${f.expr} at ${x.toFixed(3)} = ${got}, engine ${exp}`);
        }
        ok(checkField(f, f.expr) === true, `${p.id} field ${i + 1}: its own expression is accepted`);
      } else if (isTextField(f)) {
        ok(typeof w === 'string' && checkField(f, w) === true, `${p.id} field ${i + 1}: "${w}" is accepted`);
        const wrong = w === 'yes' ? 'no' : w === 'no' ? 'yes' : w === 'continuous' ? 'discrete' : w === 'discrete' ? 'continuous' : 'poisson';
        ok(checkField(f, wrong) === false, `${p.id} field ${i + 1}: "${wrong}" is rejected`);
      } else {
        const a = (f as NumField).answer;
        ok(typeof w === 'number' && close(a, w, 1e-4), `${p.id} field ${i + 1}: answer ${a}, engine ${w}`);
        ok(checkField(f, String(+a.toPrecision(6))) === true, `${p.id} field ${i + 1}: a 6-figure answer is accepted`);
      }
    });
  }

  // ------------------------------------------------------------------ every source question is covered
  const sources = PS.problems.map((p) => p.source).join(' | ');
  const need = [
    ...[1, 2, 3, 4, 5].map((q) => `Tutorial Set 2 · Bayes Q${q}`),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((q) => `Tutorial Set 2 · PMF Q${q}`),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((q) => `Tutorial Set 2 · PDF Q${q}`),
    ...Array.from({ length: 17 }, (_, i) => `Tutorial Set 3 · CDF Q${i + 1}`),
    ...[1, 2, 3, 4, 5, 6, 7].map((q) => `Tutorial Set 3 · Mean & Variance Q${q}`),
    ...Array.from({ length: 16 }, (_, i) => `Slides: Random Variables · Example ${i + 1}`),
    ...[1, 2, 3, 4, 5, 6].map((t) => `Slides: Random Variables · Try ${t}`),
    'Discrete uniform example', 'Bernoulli example', 'Binomial example 1', 'Binomial example 2', 'Binomial example 3', 'Multinomial example',
    'Hypergeometric example', 'Geometric example 1', 'Geometric example 2', 'Negative binomial example', 'Poisson example', 'Poisson approximation example',
  ];
  for (const s of need) {
    // "Q1" must not be satisfied by "Q10"–"Q17": match the label followed by a non-digit
    const re = new RegExp(s.replace(/[.*+?^()|[\]\\]/g, '\\$&') + '(?!\\d)');
    ok(re.test(sources), `every source question is in the lab: ${s}`);
  }
  // Try 4 appears twice in the slides (CDF and expectation)
  ok(sources.includes('Try 4 (CDF)') && sources.includes('Try 4 (expectation)'), 'both Try 4 boxes are in the lab');

  // ------------------------------------------------------------------ numbers quoted in the lessons
  ok(close(D.binomPmf(8, 0.15, 2), 0.2376, 1e-3) && close(1 - D.binomPmf(8, 0.15, 0) - D.binomPmf(8, 0.15, 1), 0.3428, 1e-3), 'binomial lesson: bags 0.2376 and 0.3428');
  ok(close(D.hyperPmf(12, 3, 4, 0), 0.2545, 1e-3) && close(D.hyperPmf(12, 3, 4, 2), 0.2182, 1e-3) && close(D.variance(D.hyper(12, 3, 4)), 0.5455, 1e-3), 'sampling lesson: fuses');
  ok(close(D.poisPmf(4.5, 3), 0.1687, 1e-3) && close(1 - D.poisPmf(0.9, 0) - D.poisPmf(0.9, 1), 0.2275, 1e-3) && close(4 * Math.exp(-3), 0.1991, 1e-3), 'Poisson lesson: call centre');
  ok(close(D.geomPmf(0.08, 5), 0.0573, 1e-3) && close(0.92 ** 10, 0.4344, 1e-3) && close(D.nbPmf(0.08, 2, 10), 0.0296, 2e-3), 'geometric lesson: circuit boards');
  ok(close(Math.exp(-1.5), 0.2231, 1e-3) && close(D.prob(D.binom(20, 0.05), (x) => x <= 1), 0.7358, 1e-3) && close(D.hyperPmf(15, 4, 3, 1), 0.4835, 1e-3), 'choosing lesson: the print unit');
  const tech = D.pmf([[0, 0.1], [1, 0.3], [2, 0.4], [3, 0.2]]);
  ok(close(D.mean(tech), 1.7) && close(D.expect(tech, (x) => x * x), 3.7) && close(D.variance(tech), 0.81), 'expectation lesson: the technician');
  ok(close(1 - 0.92 ** 3, 0.2213, 1e-3) && close(0.02 / 0.05, 0.4), 'intro lesson: scratches and dents');
  ok(close(D.binomPmf(10, 0.25, 0) + D.binomPmf(10, 0.25, 1), 0.0563 + 0.1877, 1e-3), 'guessing problem: first two terms');
  let exact = 0; for (let x = 0; x < 3; x++) exact += D.binomPmf(9000, 0.001, x);
  ok(Math.abs(exact - 0.00622) < 5e-5, `Poisson lesson: exact binomial for the tax forms is 0.00622 (got ${exact})`);
  ok(close(PDFS.profit.F!(0.2), 0.488, 1e-6), 'Tutorial 3 Q7: the GH¢200 reading gives 0.488');
}
