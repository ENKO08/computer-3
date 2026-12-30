// MATH 351: recompute the worked examples of the notes with the engine, then recompute every
// numeric Mastery Lab answer instead of trusting the typed numbers, and check that every field
// accepts its own answer.
import { NUM } from '../src/courses/numerical';
import { gauss, luDoolittle, luSolve, inverseLU, matrixForm, cholesky, choleskySolve, tridiagSolve, det, chop } from '../src/courses/numerical/engine/linalg';
import { iterate, iterationMatrix, spectralRadius, sweepsToConverge } from '../src/courses/numerical/engine/iterate';
import { SYSTEMS, fixedPoint, newtonSystem } from '../src/courses/numerical/engine/nonlinear';
import { ROCKET, pickPoints, directCoeffs, polyEval, polyDeriv, polyIntegral, lagrangeWeights, lagrangeEval, lagrangeWeightDerivs, dividedDiffs, newtonEval } from '../src/courses/numerical/engine/interp';
import { INTEGRANDS, trapezium, simpson13, simpson38, mixedSimpson } from '../src/courses/numerical/engine/quad';
import { SYS } from '../src/courses/numerical/engine/examples';
import { checkField } from '../src/kit/answers';
import { isExprField, isTextField } from '../src/kit/types';
import type { NumField } from '../src/kit/types';
import { structure, ok } from './check';
import { ACC } from '../src/courses/numerical/widgets/common';

const close = (a: number, b: number, abs: number) => Math.abs(a - b) <= abs;
const pct = (now: number, before: number) => Math.abs((now - before) / now) * 100;

export function numTests() {
  structure(NUM);
  ok(ACC.toUpperCase() === NUM.accent.toUpperCase(), `widget accent ${ACC} matches the course accent ${NUM.accent}`);
  ok(NUM.lessons.length === 18, `18 lessons (${NUM.lessons.length})`);
  ok(NUM.problems.length >= 120, `at least 120 problems (${NUM.problems.length})`);

  // ------------------------------------------------------------------ the notes' worked examples
  const R = SYS.rocket;
  const g = gauss(R.A, R.b, { pivot: 'none' });
  ok(close(g.x![0], 0.290472, 5e-6) && close(g.x![1], 19.6905, 5e-5) && close(g.x![2], 1.08571, 5e-6), '1.1 Example 1: rocket coefficients');
  ok(close(g.det, -84, 1e-9), '1.2 Example 5: det of the rocket matrix is −84');
  const e2 = gauss(SYS.ex2.A, SYS.ex2.b, { pivot: 'none', digits: 6, mode: 'chop' });
  ok(close(e2.x![0], 0.9625, 1e-9) && close(e2.x![1], 1.05, 1e-9) && close(e2.x![2], 0.999995, 1e-9), '1.1 Example 2: six-digit chopping');
  const e3 = gauss(SYS.ex2.A, SYS.ex2.b, { pivot: 'none', digits: 5, mode: 'chop' });
  ok(close(e3.x![0], 0.625, 1e-9) && close(e3.x![1], 1.5, 1e-9) && close(e3.x![2], 0.99995, 1e-9), '1.1 Example 3: five-digit chopping');
  const e4 = gauss(SYS.ex2.A, SYS.ex2.b, { pivot: 'partial', digits: 5, mode: 'chop' });
  ok(e4.x!.every((v) => close(v, 1, 1e-9)), '1.2 Example 4: pivoting gives (1, 1, 1)');
  ok(close(gauss(SYS.det6.A, SYS.det6.b, { pivot: 'partial' }).det, -150.05, 1e-6), '1.2 Example 6: det −150.05');
  ok(chop(23377.75, 6) === 23377.7 && chop(23377.75, 5) === 23377 && chop(-0.0123456, 4) === -0.01234, 'chopping to k significant digits');
  const lu = luDoolittle(R.A);
  ok(close(lu.L[1][0], 2.56, 1e-12) && close(lu.L[2][0], 5.76, 1e-12) && close(lu.L[2][1], 3.5, 1e-12) && close(lu.U[2][2], 0.7, 1e-12), '1.3 Example 1: rocket L and U');
  const ls = luSolve(lu.L, lu.U, R.b);
  ok(close(ls.z[1], -96.208, 1e-9) && close(ls.z[2], 0.76, 1e-9), '1.3 Example 2: z = (106.8, −96.208, 0.76)');
  const inv = inverseLU(R.A)!.inv;
  ok(close(inv[0][0], 0.047619, 1e-6) && close(inv[2][1], -5, 1e-9) && close(inv[1][1], 1.416667, 1e-6), '1.3 Example 3: rocket inverse (0.04762 and −5.000, not 0.4762 and 5.050)');
  const mf = matrixForm(SYS.mrhs.A, [1, 3, 5], 'partial'), mf2 = matrixForm(SYS.mrhs.A, [2, 4, 6], 'partial');
  ok(close(mf.U[1][2], 19 / 7, 1e-12) && close(mf.U[2][2], -0.5, 1e-12) && close(mf.x[0], 1 / 3, 1e-9) && close(mf2.x[0], -2 / 3, 1e-9) && close(mf2.x[1], 4 / 3, 1e-9) && mf.r === 2, '1.4 multiple right-hand sides');
  const ch = cholesky(SYS.chol.A);
  ok(ch.ok && close(ch.H[1][1], 2, 1e-12) && close(ch.H[2][1], 2, 1e-12) && close(ch.H[2][2], 3, 1e-12), '1.4 Cholesky example');
  const cs = choleskySolve(ch.H, SYS.chol.b);
  ok(cs.y.every((v, i) => close(v, [3, 4, 3][i], 1e-12)) && cs.x.every((v) => close(v, 1, 1e-12)), '1.4 Cholesky solve: y = (3, 4, 3), x = (1, 1, 1)');
  ok(!cholesky(SYS.notspd.A).ok, 'notspd has no Cholesky factor');
  const tr = tridiagSolve([0.9, 0.5, 0.5], [0.1, 0.1], [0, 0.8, 0.1], [1, 1, 1]);
  ok(close(tr.l[1], 0.888889, 1e-6) && close(tr.u[1], 0.411111, 1e-6) && close(tr.l[2], 0.243243, 1e-6) && close(tr.u[2], 0.475676, 1e-6), '1.4 tridiagonal example (L₃₃ is 1, not 0.1)');
  ok(close(tr.x[0], 1.1364, 1e-4) && close(tr.x[1], -0.2273, 1e-4) && close(tr.x[2], 2.0455, 1e-4), 'tridiagonal worked example x');

  const jr = iterate(R.A, R.b, [1, 2, 5], 'jacobi', { maxIter: 2 });
  ok(close(jr[1].maxErr!, 95.5036, 1e-3) && close(jr[2].err![2], 126.999, 1e-2), '2.1 Jacobi Example 1: max error 95.50% (not 108.53%), x₃ error 127.0% (not 73.0%)');
  const jd = iterate(SYS.dd.A, SYS.dd.b, [1, 0, 1], 'jacobi', { maxIter: 2 });
  ok(close(jd[1].err![0], 100, 1e-9) && close(jd[2].x[0], 1.223077, 1e-6), '2.1 Jacobi Example 2: first error 100% and x₁⁽²⁾ = 1.2231');
  const gd = iterate(SYS.dd.A, SYS.dd.b, [1, 0, 1], 'gs', { maxIter: 6 });
  ok(close(gd[6].x[0], 0.999195, 1e-5) && close(gd[6].x[1], 3.000109, 1e-5), '2.1 Gauss–Seidel Example 2 converges to (1, 3, 4)');
  ok(sweepsToConverge(SYS.dd.A, SYS.dd.b, [1, 0, 1], 'jacobi', 0.05) === 13 && sweepsToConverge(SYS.dd.A, SYS.dd.b, [1, 0, 1], 'gs', 0.05) === 8, '13 Jacobi and 8 Gauss–Seidel sweeps to 0.05%');
  const gsw = iterate(SYS.ddswap.A, SYS.ddswap.b, [1, 0, 1], 'gs', { maxIter: 2 });
  ok(close(gsw[1].x[2], 50.68, 1e-9) && close(gsw[2].x[0], -196.146667, 1e-5), '2.1 Example 3: x₃⁽¹⁾ = 50.68 (not 5.0680)');
  const sor = iterate(SYS.two.A, SYS.two.b, [1, 1], 'sor', { maxIter: 2, omega: 1.2 });
  ok(close(sor[2].x[0], -1.28, 1e-12) && close(sor[2].x[1], 3.376, 1e-12), '2.1 SOR Example 1');
  ok(close(spectralRadius(iterationMatrix(SYS.dd.A, SYS.dd.b, 'jacobi').T), 0.5439, 1e-4) && close(spectralRadius(iterationMatrix(SYS.dd.A, SYS.dd.b, 'gs').T), 0.1861, 1e-4), 'spectral radii of Example 2');
  ok(close(spectralRadius(iterationMatrix(SYS.two.A, SYS.two.b, 'sor', 1.2).T), 0.2, 1e-6) && spectralRadius(iterationMatrix(R.A, R.b, 'gs').T) > 4, 'ρ(T_SOR) = 0.2 for the 2 × 2; the rocket matrix diverges');

  const fp = fixedPoint(SYSTEMS.bf3, [0.1, 0.1, -0.1], 5);
  ok(close(fp[0].g[1], 0.00944115, 1e-8) && close(fp[4].g[2], -0.52359877, 1e-8), '2.2 functional iteration table');
  const fpg = fixedPoint(SYSTEMS.bf3, [0.1, 0.1, -0.1], 4, true);
  ok(close(fpg[0].g[1], 0.02222979, 1e-8) && close(fpg[1].g[2], -0.52359807, 1e-8), '2.2 Gauss–Seidel variant table');
  const reach = (rows: { diff: number }[]) => rows.findIndex((r) => r.diff < 1e-5) + 1;
  ok(reach(fixedPoint(SYSTEMS.ex1, [0, 0], 40)) === 13 && reach(fixedPoint(SYSTEMS.ex1, [0, 0], 40, true)) === 11, 'Exercise 1: 13 against 11 iterations');
  const nb = newtonSystem(SYSTEMS.bf3, [0.1, 0.1, -0.1], 5);
  ok(close(nb[0].next![0], 0.49986967, 1e-8) && close(nb[1].next![0], 0.50001424, 1e-8) && close(nb[3].diff!, 1.244e-5, 1e-8), '2.2 Newton Example 1 (x₁ column corrected)');
  const n5 = newtonSystem(SYSTEMS.ex5, [2, 0.25], 3);
  ok(close(n5[1].F[1], 0.0244140625, 1e-12) && close(n5[1].next![0], 1.9006905, 1e-7) && close(n5[1].next![1], 0.3112125, 1e-7), 'Exercise 5: f₂ = 0.02441 (not −1.70312) and x⁽²⁾');
  const r5 = SYSTEMS.ex5.root!;
  ok(Math.max(...SYSTEMS.ex5.F(r5).map(Math.abs)) < 1e-10, 'Exercise 5 stored root satisfies F = 0');
  const n4 = newtonSystem(SYSTEMS.ex4, [0, 0], 5);
  ok(n4.every((r, k) => close(r.next![0], 1 - 0.5 ** (k + 1), 1e-12)), 'Exercise 4: Newton halves the error (double root)');

  // interpolation: the rocket at t = 16
  const at16 = (n: number) => { const idx = pickPoints(ROCKET.t, 16, n); return directCoeffs(idx.map((i) => ROCKET.t[i]), idx.map((i) => ROCKET.v[i])).a; };
  const v = [1, 2, 3, 4, 5].map((n) => polyEval(at16(n), 16));
  ok(close(v[0], 393.694, 1e-3) && close(v[1], 392.1876, 1e-4) && close(v[2], 392.0572, 1e-4), '3.1 v(16) by orders 1, 2, 3');
  ok(close(pct(v[1], v[0]), 0.38410, 1e-5) && close(pct(v[2], v[1]), 0.033269, 1e-5), '3.1 relative errors 0.38410% and 0.033269%');
  ok(close(polyIntegral(at16(3), 11, 16), 1605.0, 0.05) && close(polyEval(polyDeriv(at16(3)), 16), 29.6646, 1e-3), '3.1 distance 1605 m and acceleration 29.665 m/s²');
  const w3 = lagrangeWeights([10, 15, 20, 22.5], 16);
  ok([-0.0416, 0.832, 0.312, -0.1024].every((x, i) => close(w3[i], x, 1e-12)), '3.2 cubic Lagrange weights');
  const dd = dividedDiffs([10, 15, 20, 22.5], [227.04, 362.78, 517.35, 602.97]);
  ok(close(dd.b[3], 0.0054347, 1e-7) && close(dd.table[2][1], 0.44453, 1e-5), '3.3 b₃ = 5.4347×10⁻³ (not 5.5347)');

  // integration: the rocket distance
  const Q = INTEGRANDS.rocket;
  ok(close(Q.exact!, 11061.34, 0.005), 'rocket exact 11061.34');
  ok([[1, 11868], [2, 11266], [3, 11153], [4, 11113], [8, 11074]].every(([n, x]) => close(trapezium(Q.f, 8, 30, n), x, 0.5)), '4.1 Table 1');
  ok([[2, 11065.72], [4, 11061.64], [6, 11061.40], [8, 11061.35], [10, 11061.34]].every(([n, x]) => close(simpson13(Q.f, 8, 30, n), x, 0.006)), '4.2 Table 1');
  ok(close(simpson38(Q.f, 8, 30, 3), 11063.31, 0.005) && close(simpson38(Q.f, 8, 30, 6), 11061.47, 0.005), '4.3 Examples 1 and 2 (11,061.47, not 11,601.47)');
  const mx = mixedSimpson(Q.f, 8, 30, 4, 3);
  ok(close(mx.I1, 4364.12, 0.005) && close(mx.I2, 6697.27, 0.005) && close(mx.I, 11061.39, 0.005), '4.3 Example 3: mixed rule');
  ok(close(trapezium(INTEGRANDS.hump.f, 0, 10, 2), 50.537, 1e-3) && close(INTEGRANDS.hump.exact!, 246.59, 0.005), '4.1 Example 3');
  ok(close(trapezium(INTEGRANDS.rsqrt.f, 0, 2, 2), 1.3536, 1e-4), '4.1 Example 4');

  // ------------------------------------------------------------------ every Lab answer, recomputed
  const T = (A: number[][], b: number[], x0: number[], m: 'jacobi' | 'gs' | 'sor', k: number, omega = 1) => iterate(A, b, x0, m, { maxIter: k, omega })[k].x;
  const G = INTEGRANDS.gauss, H = INTEGRANDS.hump;
  const ln = Math.log;
  const lrocket = luSolve(lu.L, lu.U, R.b);
  const inv3 = inverseLU(SYS.inv3.A)!.inv;
  const lu4 = luDoolittle(SYS.lu4.A);
  const lup = luDoolittle([[1, 2, 3], [2, 5, 8], [3, 8, 14]]);
  const mid3 = gauss(SYS.mid3.A, SYS.mid3.b, { pivot: 'partial', digits: 3, mode: 'chop' });
  const div0 = gauss(SYS.div0.A, SYS.div0.b, { pivot: 'partial' });
  const d10 = gauss([[1, 2, 1], [3, 8, 1], [0, 4, 1]], [4, 12, 5], { pivot: 'partial' });
  const lu3c = matrixForm(SYS.lu3.A, SYS.lu3.b, 'complete');
  const c9 = cholesky([[9, 3, 3], [3, 5, 1], [3, 1, 5]]);
  const heat = tridiagSolve([2, 2, 2, 2, 2], [-1, -1, -1, -1], [0, -1, -1, -1, -1], [1, 0, 0, 0, 1]);
  const t234 = tridiagSolve([2, 3, 4], [1, 1], [0, 1, 1], [3, 5, 5]);
  const tn = tridiagSolve([0.9, 0.5, 0.5], [0.1, 0.1], [0, 0.8, 0.1], [1, 2, 3]);
  const P = [[4, -1], [1, 3]], pb = [7, 10];
  const fx = (sys: keyof typeof SYSTEMS, x0: number[], k: number, gs = false) => fixedPoint(SYSTEMS[sys], x0, k, gs)[k - 1].g;
  const nx = (sys: keyof typeof SYSTEMS, x0: number[], k: number, frozen = false) => newtonSystem(SYSTEMS[sys], x0, k, frozen)[k - 1].next!;
  const lnd = dividedDiffs([1, 2, 4, 5], [0, ln(2), ln(4), ln(5)]);
  const d5 = dividedDiffs([10, 15, 20, 22.5, 30], [227.04, 362.78, 517.35, 602.97, 901.67]);
  const q25 = directCoeffs([20, 22.5, 30], [517.35, 602.97, 901.67]).a;
  const wd = lagrangeWeightDerivs([10, 15, 20, 22.5], 16);
  const fbar = (((2000 * 2100) / (140000 - 2100 * 30) - (2000 * 2100) / (140000 - 2100 * 8)) / 22);

  const EXPECT: Record<string, number[]> = {
    'na-n-rocket': g.x!,
    'na-n-rocket-v': [6, 7.5, 9, 11].map((t) => 0.290472 * t * t + 19.6905 * t + 1.08571),
    'na-n-practice': gauss([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3], { pivot: 'none' }).x!,
    'na-n-backsub': gauss([[4, -1, 2], [0, 3, 1], [0, 0, 2]], [6, 8, 4], { pivot: 'none' }).x!,
    'na-n-four': gauss(SYS.lu4.A, SYS.lu4.b, { pivot: 'none' }).x!,
    'na-r-chop': [chop(2.37689, 4), Number((2.37689).toPrecision(4)), chop(-0.0123456, 4), Number((-0.0123456).toPrecision(4))],
    'na-r-ex2': e2.x!,
    'na-r-ex3': e3.x!,
    'na-r-classic': gauss([[0.0003, 1.566], [0.3454, -2.436]], [1.569, 1.018], { pivot: 'none', digits: 4, mode: 'chop' }).x!,
    'na-r-relerr': [1 - e3.x![0], (1 - e3.x![0]) * 100],
    'na-p-ex4': e4.x!,
    'na-p-ex5': [g.det],
    'na-p-ex6': [gauss(SYS.det6.A, SYS.det6.b, { pivot: 'partial' }).det],
    'na-p-ex7': [1 / det(R.A)],
    'na-p-div0': [...div0.x!, div0.det],
    'na-p-mid3': [mid3.U[1][1], mid3.c[1], ...mid3.x!],
    'na-p-det10': [d10.swaps, d10.det],
    'na-lu-rocket': [lu.L[1][0], lu.L[2][0], lu.L[2][1], lu.U[0][0], lu.U[1][1], lu.U[2][2]],
    'na-lu-z': [lrocket.z[1], lrocket.z[2], ...lrocket.x],
    'na-lu-practice': [lup.L[2][1], lup.U[2][2], ...luSolve(lup.L, lup.U, [5, 13, 23]).x],
    'na-lu-fwd': [6 / 3, (4 - 2) / 2, (3 + 2 * 2 - 1) / 4],
    'na-lu-four': [lu4.L[2][1], lu4.L[3][1], lu4.L[3][2], lu4.U[3][3]],
    'na-i-rocket': [inv[0][0], inv[1][0], inv[2][0]],
    'na-i-rocket23': [inv[1][1], inv[2][1], inv[2][2]],
    'na-i-mrhs': [mf.x[0], mf.x[1], mf2.x[0], mf2.x[1]],
    'na-i-det': [det(SYS.mrhs.A)],
    'na-i-complete': [lu3c.U[2][2], lu3c.det],
    'na-i-2x2': inverseLU([[2, 1], [4, 3]])!.inv.flat(),
    'na-i-inv3': [inv3[0][1], inv3[1][1], inv3[2][1]],
    'na-c-notes': [ch.H[1][1], ch.H[2][1], ch.H[2][2], cs.y[2], cs.x[0]],
    'na-c-practice': [c9.H[1][0], c9.H[2][1], c9.H[2][2], choleskySolve(c9.H, [15, 9, 9]).x[1], choleskySolve(c9.H, [15, 9, 9]).x[2]],
    'na-c-2x2': (() => { const h = cholesky([[4, 2], [2, 5]]).H; return [h[0][0], h[1][0], h[1][1]]; })(),
    'na-c-alpha': [1],
    'na-t-notes': [tn.l[1], tn.u[1], tn.l[2], tn.u[2]],
    'na-t-notes-solve': tn.x,
    'na-t-heat': [heat.u[2], heat.u[4]],
    'na-t-234': [t234.u[1], t234.u[2], ...t234.x],
    'na-t-cost': [4 * 100 - 4, 100 ** 3 / 3],
    'na-j-rocket1': [...jr[1].x, jr[1].maxErr!],
    'na-j-rocket2': [...jr[2].x, jr[2].err![2]],
    'na-j-dd': [...jd[1].x, ...jd[2].x],
    'na-j-matrix': [iterationMatrix(SYS.five.A, SYS.five.b, 'jacobi').T[0][1], T(SYS.five.A, SYS.five.b, [0, 0, 0], 'jacobi', 3)[0]],
    'na-j-2x2': [...T(P, pb, [0, 0], 'jacobi', 1), ...T(P, pb, [0, 0], 'jacobi', 2)],
    'na-j-error': [jd[2].err![1]],
    'na-g-rocket': T(R.A, R.b, [1, 2, 5], 'gs', 1),
    'na-g-dd': [...gd[1].x, ...gd[2].x],
    'na-g-ex4': [...T(SYS.two.A, SYS.two.b, [1, 1], 'gs', 1), ...T(SYS.two.A, SYS.two.b, [1, 1], 'gs', 2)],
    'na-g-matrix': [iterationMatrix(SYS.five.A, SYS.five.b, 'gs').T[1][1], ...T(SYS.five.A, SYS.five.b, [0, 0, 0], 'gs', 2)],
    'na-g-swap': gsw[1].x,
    'na-g-2x2': [...T(P, pb, [0, 0], 'gs', 1), ...T(P, pb, [0, 0], 'gs', 2)],
    'na-s-ex1': [...sor[1].x, ...sor[2].x],
    'na-s-125': T(P, pb, [0, 0], 'sor', 1, 1.25),
    'na-s-relax': [4 + 0.8 * 0.5, 4 + 1.6 * 0.5],
    'na-s-rho': [spectralRadius(iterationMatrix(SYS.two.A, SYS.two.b, 'jacobi').T), spectralRadius(iterationMatrix(P, pb, 'jacobi').T)],
    'na-s-wopt': [2 / (1 + Math.sqrt(1 - 0.36))],
    'na-f-bf3': fx('bf3', [0.1, 0.1, -0.1], 1),
    'na-f-bf3gs': fx('bf3', [0.1, 0.1, -0.1], 1, true).slice(1),
    'na-f-ex1': [...fx('ex1', [0, 0], 1), ...fx('ex1', [0, 0], 2)],
    'na-f-ex1gs': [fx('ex1', [0, 0], 1, true)[1], ...fx('ex1', [0, 0], 2, true), reach(fixedPoint(SYSTEMS.ex1, [0, 0], 40, true))],
    'na-f-ex3': [fx('ex3', [1, 1], 3)[0], fx('ex3', [1, 1], 5)[0]],
    'na-f-ex4': [fx('ex4', [0, 0], 3)[0]],
    'na-f-bound': [(0.843 ** 5 / (1 - 0.843)) * 0.423],
    'na-nw-ex5a': [det(newtonSystem(SYSTEMS.ex5, [2, 0.25], 1)[0].J), ...nx('ex5', [2, 0.25], 1)],
    'na-nw-ex5b': [n5[1].F[1], ...nx('ex5', [2, 0.25], 2)],
    'na-nw-ex6a': [...nx('ex6', [-0.6, 3.7], 1), ...nx('ex6', [-0.6, 3.7], 2)],
    'na-nw-ex6b': [...nx('ex6', [1.9, 0.4], 1), ...nx('ex6', [1.9, 0.4], 2)],
    'na-nw-ex7': [...nx('ex7', [0.6, 0.25], 1), ...nx('ex7', [0.6, 0.25], 3)],
    'na-nw-ex7m': [det(newtonSystem(SYSTEMS.ex7, [0.3, 0.1], 1)[0].J), ...nx('ex7', [0.3, 0.1], 1, true), ...nx('ex7', [0.3, 0.1], 2, true)],
    'na-nw-bf3': (() => { const r0 = nb[0]; return [r0.J[1][0], r0.J[1][1], r0.J[2][2], r0.next![0]]; })(),
    'na-d-lin': [...at16(1), v[0]],
    'na-d-quad': [...at16(2), v[1], pct(v[1], v[0])],
    'na-d-cubic': [at16(3)[0], at16(3)[3], v[2], pct(v[2], v[1])],
    'na-d-dist': [polyIntegral(at16(3), 11, 16), polyEval(polyDeriv(at16(3)), 16)],
    'na-d-practice': [...directCoeffs([0, 1, 2], [1, 3, 7]).a, polyEval(directCoeffs([0, 1, 2], [1, 3, 7]).a, 1.5)],
    'na-d-25': [polyEval(directCoeffs([22.5, 30], [602.97, 901.67]).a, 25), polyEval(q25, 25)],
    'na-lg-lin': [...lagrangeWeights([15, 20], 16), lagrangeEval([15, 20], [362.78, 517.35], 16)],
    'na-lg-quad': [...lagrangeWeights([10, 15, 20], 16), v[1]],
    'na-lg-cubic': [...w3, v[2]],
    'na-lg-accel': [wd[0], wd[1], wd.reduce((s, w, i) => s + w * [227.04, 362.78, 517.35, 602.97][i], 0)],
    'na-lg-ln3': [lagrangeEval([1, 2, 4], [0, ln(2), ln(4)], 3), ln(3) - lagrangeEval([1, 2, 4], [0, ln(2), ln(4)], 3)],
    'na-lg-12': [...lagrangeWeights([10, 15, 20], 12), lagrangeEval([10, 15, 20], [227.04, 362.78, 517.35], 12)],
    'na-dv-lin': [362.78, (517.35 - 362.78) / 5, v[0]],
    'na-dv-quad': [dd.b[1], dd.b[2], v[1]],
    'na-dv-cubic': [dd.table[1][2], dd.table[2][1], dd.b[3], newtonEval([10, 15, 20, 22.5], dd.b, 16).value],
    'na-dv-add': [d5.b[4], newtonEval([10, 15, 20, 22.5, 30], d5.b, 16).value],
    'na-dv-ln': [lnd.b[2], lnd.b[3], newtonEval([1, 2, 4, 5], lnd.b, 3).value],
    'na-tr-ex1': [trapezium(Q.f, 8, 30, 1), Q.exact! - trapezium(Q.f, 8, 30, 1), pct(Q.exact!, trapezium(Q.f, 8, 30, 1))],
    'na-tr-ex2': [trapezium(Q.f, 8, 30, 2), Q.exact! - trapezium(Q.f, 8, 30, 2)],
    'na-tr-n4': [trapezium(Q.f, 8, 30, 4), pct(Q.exact!, trapezium(Q.f, 8, 30, 4))],
    'na-tr-hump': [trapezium(H.f, 0, 10, 2), trapezium(H.f, 0, 10, 4)],
    'na-tr-rsqrt': [trapezium(INTEGRANDS.rsqrt.f, 0, 2, 2), trapezium(INTEGRANDS.rsqrt.f, 0, 2, 4)],
    'na-tr-gauss': [trapezium(G.f, 0, 1, 2)],
    'na-tr-n': [Math.ceil(Math.sqrt((22 ** 3 * fbar) / 12))],
    'na-sm-ex1': [simpson13(Q.f, 8, 30, 2), Q.exact! - simpson13(Q.f, 8, 30, 2)],
    'na-sm-ex2': [simpson13(Q.f, 8, 30, 4), Q.exact! - simpson13(Q.f, 8, 30, 4)],
    'na-sm-n6': [simpson13(Q.f, 8, 30, 6), Q.exact! - simpson13(Q.f, 8, 30, 6)],
    'na-sm-gauss': [simpson13(G.f, 0, 1, 2)],
    'na-sm-hump': [simpson13(H.f, 0, 10, 4)],
    'na-sm-cubic': [simpson13((x) => x ** 3, 0, 2, 2), simpson13((x) => x ** 4, 0, 2, 2)],
    'na-s38-ex1': [simpson38(Q.f, 8, 30, 3), Q.exact! - simpson38(Q.f, 8, 30, 3)],
    'na-s38-ex2': [simpson38(Q.f, 8, 30, 6)],
    'na-s38-mixed': [mx.h, mx.I1, mx.I2, mx.I],
    'na-s38-gauss': [simpson38(G.f, 0, 1, 3)],
    'na-s38-five': (() => { const m = mixedSimpson(G.f, 0, 1, 2, 3); return [m.I1, m.I2, m.I]; })(),
  };
  // the n for an error under 1 m really is the first such n
  ok(Math.abs(Q.exact! - trapezium(Q.f, 8, 30, 29)) < 1 && Math.abs(Q.exact! - trapezium(Q.f, 8, 30, 28)) > 1, 'trapezium: n = 29 is the first n with |E| < 1 m');

  for (const p of NUM.problems) {
    ok(p.hint.length > 5 && p.solution.length > 0 && (p.steps ?? []).length >= 1, `${p.id}: hint, steps and solution present`);
    if (p.kind !== 'num') continue;
    const fields = (p.fields ?? []).filter((f) => !isTextField(f) && !isExprField(f)) as NumField[];
    const want = EXPECT[p.id];
    ok(!!want, `${p.id}: has a recomputation`);
    if (!want) continue;
    ok(want.length === fields.length, `${p.id}: ${fields.length} fields, ${want.length} recomputed values`);
    fields.forEach((f, k) => {
      const tol = f.abs !== undefined ? f.abs : (f.tol ?? 0.02) * Math.abs(f.answer);
      ok(Number.isFinite(want[k]) && Math.abs(want[k] - f.answer) <= tol + 1e-12, `${p.id} field ${k} (${f.label}): answer ${f.answer}, engine ${want[k]}`);
      ok(checkField(f, String(f.answer)) === true, `${p.id} field ${k}: accepts its own answer`);
    });
  }
  ok(Object.keys(EXPECT).every((id) => NUM.problems.some((p) => p.id === id)), 'every recomputation belongs to a problem');

  // ------------------------------------------------------------------ videos
  const ids = Object.values(NUM.videos).flat().map((x) => x.id);
  ok(new Set(ids).size === ids.length, 'video ids are unique');
  for (const l of NUM.lessons) ok((NUM.videos[l.id] ?? []).length >= 2, `${l.id}: at least two videos`);
  const skan = NUM.lessons.filter((l) => (NUM.videos[l.id] ?? []).some((x) => x.channel === 'SkanCity Academy')).length;
  ok(skan >= 12, `SkanCity Academy on ${skan} of 18 lessons`);
}
