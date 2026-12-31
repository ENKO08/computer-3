/* Checks the math engine against worked examples from the lecture notes. Run: npm test */
import { cx } from '../src/math/complex';
import { roots, fromRoots } from '../src/math/poly';
import {
  makeTF, simulate, stepInfo, secondOrderSpecs, zetaFromOS, stdSecondOrderStep, dcGain, classify,
  errorConstants, steadyStateErrors, feedback, closedLoopK, autoHorizon, polesOf,
} from '../src/math/controlMath';
import { routh, stableKIntervals } from '../src/math/routh';
import { computeLocus } from '../src/math/rootLocus';
import { mason, symTeX, SFG, evalSym } from '../src/math/mason';
import { partialFractions, pfTime } from '../src/math/partialFractions';
import { pfTeX, timeTeX, polyTeX, factoredTeX } from '../src/math/format';
import { exprEquivalent, prepareExpr, exprToTeX, evaluate } from '../src/math/expr';
import { PROBLEMS, TOPICS, ExprField } from '../src/lab/problems';
import { BD, WALKS } from '../src/lab/bdData';
import { LESSONS } from '../src/lessons';
import { VIDEOS } from '../src/lessons/videos';
import { presetById } from '../src/presets';
import { CONTROL_EXAMPLES } from '../../matlab/examples/control';
const BDVARS = ['G1', 'G2', 'G3', 'H', 'H1', 'H2', 'H3'];

let pass = 0, fail = 0;
function near(name: string, got: number, want: number, tol = 0.01) {
  const ok = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want));
  ok ? pass++ : fail++;
  console.log(`${ok ? '✓' : '✗'} ${name}: got ${+got.toFixed(5)} want ${want}`);
}
function eq(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? '✓' : '✗'} ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
}

// ---- Roots
{
  const r = roots([1, 6, 12, 8]); // (s+2)^3
  near('triple root ~ -2', r[0].re, -2, 1e-3);
  const r2 = roots([1, 2, 5]);
  near('complex root re', r2[0].re, -1, 1e-9);
  near('complex root im', Math.abs(r2[0].im), 2, 1e-9);
  const p = fromRoots([cx(-1, 2), cx(-1, -2), cx(-3)]);
  eq('fromRoots', p.map((x) => +x.toFixed(9)), [1, 5, 11, 15]);
}

// ---- Second-order specs (Time Domain Analysis, Example #5: ζ=0.6, ωn=5)
{
  const s = secondOrderSpecs(0.6, 5);
  near('Ex5 tr = 0.55 s', s.tr, 0.55, 0.01);
  near('Ex5 tp = 0.785 s', s.tp, 0.785, 0.005);
  near('Ex5 Mp = 9.5 %', s.os, 9.48, 0.01);
  near('Ex5 ts(2%) = 1.33 s', s.ts2, 1.333, 0.005);
  near('Ex5 ts(5%) = 1 s', s.ts5, 1.0, 0.005);
  // measured from the simulated response must agree with the exact formulas for tp and %OS
  const G = makeTF([25], [1, 6, 25]);
  const T = autoHorizon(polesOf(G));
  const r = simulate(G, 'step', T, 4001);
  const info = stepInfo(r.t, r.y, dcGain(G));
  near('Ex5 measured tp', info.tp!, 0.785, 0.003);
  near('Ex5 measured %OS', info.os, 9.48, 0.005);
  near('Ex5 measured tr(0-100)', info.tr0100!, 0.5536, 0.003);
  console.log('   measured ts2 =', info.ts2, ' (envelope formula 1.333)');
}
// Lecture 4 Example 3: 100/(s²+15s+100) → ωn=10, ζ=0.75, Ts=0.533, %OS=2.838, Tp=0.475
{
  const s = secondOrderSpecs(0.75, 10);
  near('Ex3 Ts', s.ts2, 0.533, 0.002);
  near('Ex3 %OS', s.os, 2.838, 0.002);
  near('Ex3 Tp', s.tp, 0.475, 0.002);
}
// Example 6: Mp = 0.2, tp = 1 → ζ = 0.456, ωn = 3.53, K = 12.5, Kh = 0.178
{
  const z = zetaFromOS(20);
  near('Ex6 ζ', z, 0.456, 0.003);
  const wn = Math.PI / Math.sqrt(1 - z * z);
  near('Ex6 ωn', wn, 3.53, 0.003);
  const K = wn * wn;
  near('Ex6 K', K, 12.5, 0.01);
  near('Ex6 Kh', (2 * z * wn - 1) / K, 0.178, 0.01);
  const s = secondOrderSpecs(z, wn);
  near('Ex6 tr', s.tr, 0.65, 0.01);
  near('Ex6 ts2', s.ts2, 2.48, 0.01);
  near('Ex6 ts5', s.ts5, 1.86, 0.01);
}
// Example 9 torsional: ζ=0.456 → J = 0.26, D = 1.04 (K=5)
{
  const z = zetaFromOS(20);
  const J = 5 * (z / 2) ** 2;
  near('Ex9 J', J, 0.26, 0.01);
  near('Ex9 D', 4 * J, 1.04, 0.01);
}
// Slide 47 design problem: Mp ≤ 4.6 %, ts = 1.43 s → ζ = 0.7, K ≈ 16, k ≈ 0.225
{
  const z = zetaFromOS(4.6);
  near('Slide47 ζ', z, 0.7, 0.005);
  const wn = 4 / (z * 1.43);
  near('Slide47 K = ωn²', wn * wn, 16, 0.01);
  near('Slide47 k', (2 * z * wn - 2) / (wn * wn), 0.2246, 0.01);
}

// ---- Analytic vs RK4 cross-check
{
  const z = 0.3, wn = 2;
  const G2 = makeTF([wn * wn], [1, 2 * z * wn, wn * wn]);
  const r2 = simulate(G2, 'step', 10, 501);
  let maxErr = 0;
  for (let i = 0; i < r2.t.length; i++) maxErr = Math.max(maxErr, Math.abs(r2.y[i] - stdSecondOrderStep(z, wn, r2.t[i])));
  near('analytic 2nd order = notes formula', maxErr, 0, 1e-9);
  // third order with a far pole: RK4
  const G3 = makeTF([wn * wn * 50], [1, 2 * z * wn + 50, wn * wn + 100 * z * wn, 50 * wn * wn]);
  const r3 = simulate(G3, 'step', 10, 501);
  const pf3 = partialFractions(G3.num, [...G3.den, 0]);
  let e3 = 0;
  for (let i = 0; i < r3.t.length; i++) e3 = Math.max(e3, Math.abs(r3.y[i] - pfTime(pf3, r3.t[i])));
  console.log('   method:', r3.method);
  near('RK4 (order 3) vs exact partial fractions', e3, 0, 1e-7);
  // critical damping analytic
  const Gc = makeTF([9], [1, 6, 9]);
  const rc = simulate(Gc, 'step', 3, 301);
  near('critical damping c(1)', rc.y[100], 1 - Math.exp(-3) * (1 + 3), 1e-9);
  // RK4 vs analytic: run a 2nd-order system through rk4 by multiplying by (s+1000)/1000 ... compare third order exact
  const G4 = makeTF([6], [1, 6, 11, 6]); // poles -1,-2,-3, DC 1
  const r4 = simulate(G4, 'step', 5, 501);
  const exact = (t: number) => 1 - 3 * Math.exp(-t) + 3 * Math.exp(-2 * t) - Math.exp(-3 * t);
  let e4 = 0;
  for (let i = 0; i < r4.t.length; i++) e4 = Math.max(e4, Math.abs(r4.y[i] - exact(r4.t[i])));
  near('RK4 vs exact (poles -1,-2,-3)', e4, 0, 1e-7);
  // impulse of 5/(s+2) = 5e^{-2t}
  const r5 = simulate(makeTF([5], [1, 2]), 'impulse', 3, 301);
  near('impulse 5/(s+2) at t=1', r5.y[100], 5 * Math.exp(-2), 1e-9);
  near('step 5/(s+2) final', simulate(makeTF([5], [1, 2]), 'step', 6, 301).y[300], 2.5, 1e-4);
  // ramp of 1/(s(s+1)) under unity feedback: Kv = 1 → ess = 1
  const T = feedback(makeTF([1], [1, 1, 0]));
  const rr = simulate(T, 'ramp', 30, 3001);
  near('ramp error type 1 (Kv=1)', 30 - rr.y[3000], 1, 0.002);
}

// ---- First-order identification (1st & 2nd order Example 1): final 0.72, τ = 0.13 → G = 5.54/(s+7.7)
{
  const G = makeTF([5.54], [1, 7.7]);
  const r = simulate(G, 'step', 1, 1001);
  const info = stepInfo(r.t, r.y, dcGain(G));
  near('first-order final 0.72', dcGain(G), 0.72, 0.01);
  near('first-order tr = 2.2/a', info.tr1090!, 2.2 / 7.7, 0.01);
  near('first-order ts = 4/a', info.ts2!, 3.912 / 7.7, 0.01);
}

// ---- Stability: Routh examples (Unit 3)
{
  eq('Ex1 s³+6s²+12s+8 stable', routh([1, 6, 12, 8]).verdict, 'stable');
  eq('Ex2 s³+s²+2s+24 → 2 RHP', routh([1, 1, 2, 24]).rhp, 2);
  eq('Ex4 s³+10s²+31s+1030 → 2 RHP', routh([1, 10, 31, 1030]).rhp, 2);
  eq('Ex5 2s⁴+s³+3s²+5s+10 → 2 RHP', routh([2, 1, 3, 5, 10]).rhp, 2);
  const e6 = routh([1, 2, 2, 4, 11, 10]);
  eq('Ex6 ε case → 2 RHP', [e6.rhp, e6.epsilonRows], [2, [3]]);
  near('Ex6 c1 ≈ -12/ε', e6.rows[3].cells[0] * e6.epsilon, -12, 0.01);
  const e8 = routh([1, 2, 3, 6, 5, 3]);
  eq('Ex8 ε → 2 RHP', e8.rhp, 2);
  eq('Ex9 reversed coefficients → 2 RHP', routh([3, 5, 6, 3, 2, 1]).rhp, 2);
  const e10 = routh([1, 2, 4, 8]);
  eq('Ex10 K=8 row of zeros → marginal', [e10.verdict, e10.jw, e10.aux.length], ['marginal', 2, 1]);
  const e11 = routh([1, 1, 4, 24, 3, 63]);
  eq('Ex11 Case IV-type: 2 RHP, 2 jω, 1 LHP', [e11.rhp, e11.jw, e11.lhp], [2, 2, 1]);
  const sa = routh([3, 9, 6, 4, 7, 8, 2, 6]);
  eq('Skill Assessment 3: 4 RHP, 3 LHP', [sa.rhp, sa.lhp], [4, 3]);
  const k1 = stableKIntervals([1, 3, 3, 1], [0, 0, 0, 1], -5, 20);
  near('Ex3 K range lower -1', k1[0][0], -1, 0.01);
  near('Ex3 K range upper 8', k1[0][1], 8, 0.01);
  const k2 = stableKIntervals([1, 3, 3, 2, 0], [0, 0, 0, 0, 1], 0.0001, 5);
  near('Lect4 Ex2 upper 14/9', k2[0][1], 14 / 9, 0.01);
  const l4 = routh([1, 2, 11, 18, 18]);
  eq('Lect4 Ex4 zero row: aux 2s²+18', [l4.aux[0].poly, l4.jw], [[2, 0, 18], 2]);
  const l3 = routh([1, 1, 2, 2, 5]);
  eq('Lect4 Ex3 ε → 2 RHP', l3.rhp, 2);
  eq('Ex7 s⁴+s³+s²+s+K unstable for K=1', routh([1, 1, 1, 1, 1]).verdict, 'unstable');
}

// ---- Steady-state error (Lect 7)
{
  near('T=5/(s²+7s+10) step error 1/2', 1 - dcGain(makeTF([5], [1, 7, 10])), 0.5, 1e-9);
  const G1 = makeTF([120, 240], [1, 7, 12]);
  near('120(s+2)/((s+3)(s+4)) Kp = 20', errorConstants(G1).Kp, 20, 1e-9);
  near('5u(t) error = 5/21', 5 * steadyStateErrors(G1).step, 5 / 21, 1e-9);
  const G2 = makeTF(fromRoots([cx(-2), cx(-6)], 100), fromRoots([cx(0), cx(-3), cx(-4)]));
  near('100(s+2)(s+6)/(s(s+3)(s+4)) Kv=100', errorConstants(G2).Kv, 100, 1e-9);
  const Ga = makeTF(fromRoots([cx(-2), cx(-5)], 500), fromRoots([cx(-8), cx(-10), cx(-12)]));
  near('(a) Kp = 5.208', errorConstants(Ga).Kp, 5.208, 0.001);
  near('(a) step error 0.161', steadyStateErrors(Ga).step, 0.161, 0.003);
  const Gb = makeTF(fromRoots([cx(-2), cx(-5), cx(-6)], 500), fromRoots([cx(0), cx(-8), cx(-10), cx(-12)]));
  near('(b) Kv = 31.25', errorConstants(Gb).Kv, 31.25, 1e-6);
  const Gc = makeTF(fromRoots([cx(-2), cx(-4), cx(-5), cx(-6), cx(-7)], 500), fromRoots([cx(0), cx(0), cx(-8), cx(-10), cx(-12)]));
  near('(c) Ka = 875', errorConstants(Gc).Ka, 875, 1e-6);
  const Gt2 = makeTF([5, 5], [1, 12, 0, 0]);
  eq('5(s+1)/(s²(s+12)) type 2', errorConstants(Gt2).type, 2);
  near('parabola error 12/5', steadyStateErrors(Gt2).parabola, 2.4, 1e-9);
  const cl = polesOf(feedback(Gt2));
  console.log('   closed-loop poles', cl.map((p) => `${p.re.toFixed(4)}${p.im >= 0 ? '+' : ''}${p.im.toFixed(4)}j`).join(', '));
  // K for 10% ramp error
  const K = 10 * (6 * 7 * 8) / 5;
  near('K = 672', K, 672, 1e-9);
  eq('K=672 closed loop stable', classify(polesOf(feedback(makeTF([672, 3360], fromRoots([cx(0), cx(-6), cx(-7), cx(-8)]))))).kind, 'stable');
  // nonunity: G=100/(s(s+10)), H=1/(s+5) → Ge = G/(1+GH-G), Kp=-5/4, e=-4
  const Ge = makeTF([100, 500], [1, 15, -50, -400]);
  near('nonunity Kp = -5/4', errorConstants(Ge).Kp, -1.25, 1e-9);
  near('nonunity e(∞) = -4', steadyStateErrors(Ge).step, -4, 1e-9);
}

// ---- Root locus (Root Locus Method 2)
{
  const L1 = computeLocus([1], [1, 57.47, 0], 60);
  near('Ex1 breakaway -28.74', L1.breaks[0].s.re, -28.735, 0.001);
  const L2 = computeLocus([1, 80], [1, 57.47, 0], 140);
  const b2 = L2.breaks.map((b) => b.s.re).sort((a, b) => a - b);
  near('Ex2 break-in -122.4', b2[0], -122.43, 0.001);
  near('Ex2 breakaway -37.6', b2[1], -37.57, 0.002);
  const D3 = fromRoots([cx(0), cx(-4), cx(-2, 4), cx(-2, -4)]);
  const L3 = computeLocus([1], D3, 6);
  near('Ex3 centroid -2', L3.centroid!, -2, 1e-9);
  eq('Ex3 asymptote angles (deg)', L3.angles.map((a) => Math.round((a * 180) / Math.PI)), [45, 135, 225, 315]);
  const cr3 = L3.crossings.find((c) => c.w > 0.1)!;
  near('Ex3 jω crossing K = 260', cr3.K, 260, 1e-6);
  near('Ex3 jω crossing ω = 3.16', cr3.w, Math.sqrt(10), 1e-6);
  const dep = L3.departures.find((d) => d.at.im > 0)!;
  near('Ex3 departure angle -90°', dep.deg, -90, 1e-6);
  console.log('   Ex3 breaks:', L3.breaks.map((b) => `${b.s.re.toFixed(3)}${b.s.im >= 0 ? '+' : ''}${b.s.im.toFixed(3)}j (K=${b.K.toFixed(2)})`).join(', '));
  const D4 = fromRoots([cx(-2), cx(-1, 5), cx(-1, -5)]);
  const N4 = [1, 2, 101];
  const L4 = computeLocus(N4, D4, 12);
  const ks = L4.crossings.map((c) => c.K).filter((k) => k > 0.01);
  near('Ex4 crossing K = 1.1', ks[0], 1.12, 0.01);
  near('Ex4 crossing K = 30.4', ks[1], 30.38, 0.01);
  const dp4 = L4.departures.find((d) => d.at.im > 0)!;
  near('Ex4 departure 11°', dp4.deg, 11.31, 0.01);
  const ar4 = L4.arrivals.find((d) => d.at.im > 0)!;
  console.log('   Ex4 arrival at -1+10j:', ar4.deg.toFixed(2), '(notes: −6°)');
  console.log('   branches:', L4.branches.length, 'samples', L4.ks.length);
  // compensation: K/(s(s+1)) plus zero at -3: breakaway / break-in
  const Lz = computeLocus([1, 3], [1, 1, 0], 8);
  console.log('   K(s+3)/(s(s+1)) break points:', Lz.breaks.map((b) => b.s.re.toFixed(3)).join(', '));
  // closed-loop at K: DC motor Ex1 with Kp giving ζ=0.707
  const Kp = (57.47 / (2 * 0.7071)) ** 2 / 27.58;
  near('Ex1 design Kp (ζ=0.707) ≈ 59.9', Kp, 59.9, 0.01);
  const T = closedLoopK(makeTF([27.58], [1, 57.47, 0]), Kp);
  const r = simulate(T, 'step', 0.4, 2001);
  near('Ex1 %OS at ζ=0.707 ≈ 4.32 %', stepInfo(r.t, r.y, dcGain(T)).os, 4.32, 0.01);
}

// ---- Mason
{
  const g: SFG = {
    nodes: ['y1', 'y2', 'y3', 'y4', 'y5', 'y6', 'y7'],
    branches: [
      { from: 'y1', to: 'y2', gain: '1' }, { from: 'y2', to: 'y3', gain: 'G_1' }, { from: 'y3', to: 'y2', gain: '-H_1' },
      { from: 'y3', to: 'y4', gain: 'G_2' }, { from: 'y4', to: 'y5', gain: 'G_3' }, { from: 'y5', to: 'y4', gain: '-H_2' },
      { from: 'y5', to: 'y6', gain: 'G_4' }, { from: 'y6', to: 'y6', gain: '-H_4' }, { from: 'y6', to: 'y7', gain: '1' },
      { from: 'y3', to: 'y6', gain: 'G_5' }, { from: 'y5', to: 'y2', gain: '-H_3' },
    ],
  };
  const m = mason(g, 'y1', 'y7');
  console.log('   Δ =', symTeX(m.Delta));
  console.log('   num =', symTeX(m.numerator));
  eq('Fig 3-33: 2 forward paths, 4 loops', [m.paths.length, m.loops.length], [2, 4]);
  const vals = { G_1: 1.3, G_2: 0.7, G_3: 2.1, G_4: 0.4, G_5: 1.7, H_1: 0.3, H_2: 0.9, H_3: 0.2, H_4: 0.6 };
  const v = vals;
  const want = (v.G_1 * v.G_2 * v.G_3 * v.G_4 + v.G_1 * v.G_5 * (1 + v.G_3 * v.H_2)) /
    (1 + v.G_1 * v.H_1 + v.G_3 * v.H_2 + v.G_1 * v.G_2 * v.G_3 * v.H_3 + v.H_4 + v.G_1 * v.G_3 * v.H_1 * v.H_2 + v.G_1 * v.H_1 * v.H_4 + v.G_3 * v.H_2 * v.H_4 + v.G_1 * v.G_2 * v.G_3 * v.H_3 * v.H_4 + v.G_1 * v.G_3 * v.H_1 * v.H_2 * v.H_4);
  near('Fig 3-33 y7/y1 (eq. 3-67)', evalSym(m.numerator, vals) / evalSym(m.Delta, vals), want, 1e-12);
  const bd: SFG = {
    nodes: ['R', 'E', 'y3', 'y2', 'y1', 'Y', 'Yo'],
    branches: [
      { from: 'R', to: 'E', gain: '1' }, { from: 'E', to: 'y3', gain: '1' }, { from: 'y3', to: 'y2', gain: 'G_1' },
      { from: 'y2', to: 'y1', gain: 'G_2' }, { from: 'y1', to: 'Y', gain: 'G_3' }, { from: 'Y', to: 'Yo', gain: '1' },
      { from: 'y2', to: 'Y', gain: 'G_4' }, { from: 'y1', to: 'y3', gain: '-H_1' }, { from: 'Y', to: 'y2', gain: '-H_2' },
      { from: 'Y', to: 'E', gain: '-1' },
    ],
  };
  const mb = mason(bd, 'R', 'Yo');
  console.log('   Fig 3-34 Δ =', symTeX(mb.Delta), '  num =', symTeX(mb.numerator));
  eq('Fig 3-34 loops', mb.loops.length, 5);
}

// ---- Partial fractions (Lecture 2)
{
  const a = partialFractions([2], [1, 3, 2]);
  console.log('   2/((s+1)(s+2)) =', pfTeX(a), '→ f(t) =', timeTeX(a));
  near('case 1 f(1)', pfTime(a, 1), 2 * Math.exp(-1) - 2 * Math.exp(-2), 1e-9);
  const b = partialFractions([2], fromRoots([cx(-1), cx(-2), cx(-2)]));
  console.log('   2/((s+1)(s+2)²) =', pfTeX(b), '→', timeTeX(b));
  near('case 2 f(1)', pfTime(b, 1), 2 * Math.exp(-1) - 2 * Math.exp(-2) - 2 * Math.exp(-2), 1e-6);
  const c = partialFractions([3], [1, 2, 5, 0]);
  console.log('   3/(s(s²+2s+5)) =', pfTeX(c), '→', timeTeX(c));
  near('case 3 f(1)', pfTime(c, 1), 0.6 - 0.6 * Math.exp(-1) * (Math.cos(2) + 0.5 * Math.sin(2)), 1e-9);
  const d = partialFractions([1, 2, 6, 7], [1, 1, 5]);
  console.log('   improper:', pfTeX(d), '→', timeTeX(d));
  const e = partialFractions([9, 10], [1, 2, 0]);
  console.log('   (9s+10)/(s(s+2)) =', pfTeX(e), '→', timeTeX(e));
}

// ---- formatting
console.log('   polyTeX', polyTeX([1, 4.2, 36]), '| factored', factoredTeX(roots([1, 3, 4, 2])));

// ---- typed expressions (Mastery Lab symbolic answers)
{
  const V = ['G1', 'G2', 'G3', 'H', 'H1', 'H2', 'H3'];
  const ok = (a: string, b: string, vars = V, opts = {}) => exprEquivalent(a, b, vars, opts).ok;
  eq('expr: implicit products G1G2/(1+G1G2H)', ok('G1G2/(1+G1G2H)', 'G1*G2/(1+G1*G2*H)'), true);
  eq('expr: subscripts and reordering', ok('G_2 G_1/(G_1 G_2 H+1)', 'G1*G2/(1+G1*G2*H)'), true);
  eq('expr: braces as brackets', ok('G1G2/{1+G1H1+G1G2}', 'G1*G2/(1+G1*H1+G1*G2)'), true);
  eq('expr: wrong sign rejected', ok('G1G2/(1+G2H1+G1G2)', 'G1*G2/(1-G2*H1+G1*G2)'), false);
  eq('expr: missing term rejected', ok('G1G2G3/(1+G2G3H1)', 'G1*G2*G3/(1+G2*G3*H1+G1*G2*H2)'), false);
  eq('expr: unknown name is unreadable', ok('G1G4/(1+G1G4)', 'G1*G2/(1+G1*G2)'), null);
  eq('expr: rational in s', ok('5/(s^2+2s+5)', '5/(s^2+2*s+5)', ['s']), true);
  eq('expr: rational in s, scaled form', ok('1/(0.2s^2+0.4s+1)', '5/(s^2+2*s+5)', ['s']), true);
  eq('expr: RLC symbols', ok('(1/(L C))/(s^2+R/L s+1/(L C))', '1/(L*C*s^2+R*C*s+1)', ['R', 'L', 'C', 's']), true);
  eq('expr: c(t) with e^ and rounding', ok('1 - e^(-3t)(cos(4t) + 0.75 sin(4t))', '1 - exp(-3*t)*(cos(4*t) + 0.75*sin(4*t))', ['t'], { tol: 0.01 }), true);
  eq('expr: c(t) amplitude-phase form', ok('1-1.25e^(-3t)sin(4t+0.9273)', '1 - exp(-3*t)*(cos(4*t) + 0.75*sin(4*t))', ['t'], { tol: 0.01 }), true);
  eq('expr: c(t) wrong frequency rejected', ok('1 - e^(-3t)(cos(5t) + 0.75 sin(5t))', '1 - exp(-3*t)*(cos(4*t) + 0.75*sin(4*t))', ['t'], { tol: 0.01 }), false);
  eq('expr: Kts splits into Kt*s', prepareExpr('Kts', ['s', 'Kt']), 'Kt*s');
  eq('expr: rate-feedback T(s)', ok('10/(s^2+(1+10Kt)s+10)', '10/(s^2+(1+10*Kt)*s+10)', ['s', 'Kt']), true);
  eq('expr: lowercase g1 accepted', ok('g1g2/(1+g1g2h)', 'G1*G2/(1+G1*G2*H)'), true);
  console.log('   TeX preview:', exprToTeX('G1G2/(1+G1H1+G1G2)', V), '|', exprToTeX('1-e^(-3t)(cos(4t)+0.75sin(4t))', ['t']));
}

// ---- midsem block diagrams: every reference answer against Mason's formula on its own graph
{
  const g = (branches: [string, string, string][]): SFG => ({ nodes: [...new Set(branches.flatMap((b) => [b[0], b[1]]))], branches: branches.map(([from, to, gain]) => ({ from, to, gain })) });
  const graphs: Record<string, SFG> = {
    mb1: g([['R', 'E', '1'], ['E', 'X', 'G1'], ['X', 'C', 'G2'], ['C', 'E', '-H']]),
    mb2: g([['R', 'E1', '1'], ['E1', 'E2', '1'], ['E2', 'A', 'G1'], ['A', 'E2', '-H1'], ['A', 'C', 'G2'], ['C', 'E1', '-1']]),
    mb3: g([['R', 'E1', '1'], ['E1', 'X1', 'G1'], ['X1', 'E2', '1'], ['E2', 'X2', 'G2'], ['X2', 'E3', '1'], ['E3', 'C', 'G3'], ['C', 'E3', '-H3'], ['C', 'E2', '-H2'], ['C', 'E1', '-H1']]),
    mb4: g([['R', 'E', '1'], ['E', 'C', 'G1'], ['E', 'C2', 'G2'], ['C2', 'C', '1'], ['C', 'E', '-H']]),
    mb5: g([['R', 'E1', '1'], ['E1', 'X1', 'G1'], ['X1', 'E2', '1'], ['E2', 'C', 'G2'], ['C', 'E2', 'H1'], ['C', 'E1', '-1']]),
    mb6: g([['R', 'E1', '1'], ['E1', 'X1', 'G1'], ['X1', 'E2', '1'], ['E2', 'A', 'G2'], ['A', 'C', 'G3'], ['C', 'E2', '-H1'], ['A', 'E1', '-H2']]),
    mb7: g([['R', 'E1', '1'], ['E1', 'X1', 'G1'], ['X1', 'E2', '1'], ['R', 'E2', 'G3'], ['E2', 'C', 'G2'], ['C', 'E1', '-H']]),
  };
  const vals = { G1: 0.7, G2: 1.9, G3: 1.3, H: 0.6, H1: 0.45, H2: 1.7, H3: 0.8 };
  for (const [id, sfg] of Object.entries(graphs)) {
    const m = mason(sfg, 'R', 'C');
    const viaMason = evalSym(m.numerator, vals) / evalSym(m.Delta, vals);
    const prob = PROBLEMS.find((p) => p.id === id)!;
    const f = prob.fields![0] as ExprField;
    near(`${id} reference = Mason`, evaluate(prepareExpr(f.expr, f.vars)!, vals), viaMason, 1e-9);
  }
  // mb8: C/R and C/D
  const d8 = g([['R', 'E1', '1'], ['E1', 'X1', 'G1'], ['X1', 'E2', '1'], ['D', 'E2', '1'], ['E2', 'C', 'G2'], ['C', 'E1', '-H']]);
  const m8r = mason(d8, 'R', 'C'), m8d = mason(d8, 'D', 'C');
  const p8 = PROBLEMS.find((p) => p.id === 'mb8')!;
  near('mb8 C/R = Mason', evaluate(prepareExpr((p8.fields![0] as ExprField).expr, BDVARS)!, vals), evalSym(m8r.numerator, vals) / evalSym(m8r.Delta, vals), 1e-9);
  near('mb8 C/D = Mason', evaluate(prepareExpr((p8.fields![1] as ExprField).expr, BDVARS)!, vals), evalSym(m8d.numerator, vals) / evalSym(m8d.Delta, vals), 1e-9);
}

// ---- midsem "find the time" and RLC answers, recomputed from the formulas
{
  const get = (id: string, i: number) => (PROBLEMS.find((p) => p.id === id)!.fields![i] as { answer: number }).answer;
  const sp = (z: number, w: number) => secondOrderSpecs(z, w);
  let s = sp(0.6, 5);
  near('mt1 tr', get('mt1', 2), s.tr, 1e-3); near('mt1 tp', get('mt1', 3), s.tp, 1e-3); near('mt1 %OS', get('mt1', 4), s.os, 1e-3); near('mt1 ts', get('mt1', 5), s.ts2, 1e-3);
  s = sp(1 / Math.SQRT2, Math.SQRT2);
  near('mt3 %OS', get('mt3', 3), s.os, 1e-3); near('mt3 tp', get('mt3', 4), s.tp, 1e-3); near('mt3 ts', get('mt3', 5), s.ts2, 1e-3);
  const z0 = 1 / (2 * Math.sqrt(10));
  near('mt4 zeta(a)', get('mt4', 0), z0, 1e-3); near('mt4 %OS(a)', get('mt4', 1), sp(z0, Math.sqrt(10)).os, 1e-3);
  near('mt4 Kt', get('mt4', 2), (Math.sqrt(10) - 1) / 10, 1e-3); near('mt4 %OS(b)', get('mt4', 3), sp(0.5, Math.sqrt(10)).os, 1e-3); near('mt4 ts(b)', get('mt4', 4), sp(0.5, Math.sqrt(10)).ts2, 1e-3);
  const z7 = 5 / (2 * Math.sqrt(10));
  near('mt5 zeta', get('mt5', 1), z7, 1e-3); near('mt5 %OS', get('mt5', 2), sp(z7, Math.sqrt(10)).os, 1e-3);
  near('mt6 tp', get('mt6', 1), sp(0.5, 4).tp, 1e-3);
  near('mr2 %OS', get('mr2', 0), sp(1 / Math.sqrt(5), Math.sqrt(5)).os, 1e-3);
  near('mr9 %OS', get('mr9', 2), sp(0.5 / Math.SQRT2, Math.SQRT2).os, 1e-3);
  near('mr11 R for 10 %', get('mr11', 1), 4 * zetaFromOS(10), 1e-3);
  // simulated step responses agree with the hand answers
  const T1 = simulate(makeTF([25], [1, 6, 25]), 'step', 3, 3001);
  const i1 = stepInfo(T1.t, T1.y, 1);
  near('mt1 simulated tp', i1.tp!, 0.7854, 0.01); near('mt1 simulated %OS', i1.os, 9.478, 0.01);
  const T2 = simulate(makeTF([4], [1, 2, 2]), 'step', 8, 4001);
  near('mt3 simulated final value', T2.y[T2.y.length - 1], 2, 0.01);
  // RLC impedance answers by direct evaluation at a test point s = 1.7
  const sv = 1.7, Z = 2 + sv + 5 / sv;
  const rlc = (id: string, i: number) => evaluate(prepareExpr((PROBLEMS.find((p) => p.id === id)!.fields![i] as ExprField).expr, ['s'])!, { s: sv });
  near('mr1 Vc/V', rlc('mr1', 0), (5 / sv) / Z, 1e-9); near('mr3 I/V', rlc('mr3', 0), 1 / Z, 1e-9);
  near('mr4 VR/V', rlc('mr4', 0), 2 / Z, 1e-9); near('mr4 VL/V', rlc('mr4', 1), sv / Z, 1e-9);
  near('mr8 parallel V/I', rlc('mr8', 0), 1 / (1 / 1 + 1 / (0.5 * sv) + 0.5 * sv), 1e-9);
  const Zp = 2 / (2 * 0.5 * sv + 1);
  near('mr9 L + R||C', rlc('mr9', 0), Zp / (sv + Zp), 1e-9);
}

// ---- content integrity: widgets, presets, lessons, videos
{
  const bdKeys = new Set(Object.keys(BD));
  const texts: [string, string][] = [];
  for (const l of LESSONS) texts.push([`lesson ${l.id}`, l.body]);
  for (const p of PROBLEMS) texts.push([`problem ${p.id}`, [p.prompt, p.hint, p.solution, ...(p.steps ?? [])].join('\n')]);
  let bad = 0;
  for (const [where, t] of texts) {
    for (const m of t.matchAll(/@widget bd \| (\S+)/g)) if (!bdKeys.has(m[1])) { bad++; console.log(`   ✗ ${where}: unknown diagram ${m[1]}`); }
    for (const m of t.matchAll(/@widget bd-walk \| (\S+)/g)) if (!WALKS[m[1]]) { bad++; console.log(`   ✗ ${where}: unknown walk ${m[1]}`); }
    for (const m of t.matchAll(/@sim (\S+)/g)) if (!presetById(m[1])) { bad++; console.log(`   ✗ ${where}: unknown preset ${m[1]}`); }
  }
  for (const p of PROBLEMS) if (p.sim && !presetById(p.sim)) { bad++; console.log(`   ✗ ${p.id}: unknown preset ${p.sim}`); }
  for (const w of Object.values(WALKS)) for (const st of w) if (!bdKeys.has(st.bd)) { bad++; console.log(`   ✗ walk stage ${st.bd} missing`); }
  const ids = new Set(LESSONS.map((l) => l.id));
  for (const k of Object.keys(VIDEOS)) if (!ids.has(k)) { bad++; console.log(`   ✗ videos for unknown lesson ${k}`); }
  // MATLAB Lab examples: each one names a real lesson, so its "Try it in MATLAB" card appears
  for (const e of CONTROL_EXAMPLES) if (!ids.has(e.lesson)) { bad++; console.log(`   ✗ MATLAB example ${e.id}: unknown lesson ${e.lesson}`); }
  for (const l of LESSONS) {
    if (!VIDEOS[l.id]?.length) { bad++; console.log(`   ✗ no videos for ${l.id}`); }
    if (!l.plain) { bad++; console.log(`   ✗ no plain-words text for ${l.id}`); }
    for (const q of l.prereq ?? []) if (!ids.has(q)) { bad++; console.log(`   ✗ ${l.id}: unknown prerequisite ${q}`); }
  }
  for (const v of Object.values(VIDEOS).flat()) if (!/^[A-Za-z0-9_-]{11}$/.test(v.id)) { bad++; console.log(`   ✗ odd video id ${v.id}`); }
  for (const p of PROBLEMS) for (const f of p.fields ?? []) if ('expr' in f && prepareExpr(f.expr, f.vars) === null) { bad++; console.log(`   ✗ ${p.id}: reference does not parse`); }
  eq('content references all resolve', bad, 0);
  eq('every topic has problems', TOPICS.filter((t) => !PROBLEMS.some((p) => p.topic === t.id)).map((t) => t.id), []);
  console.log(`   ${LESSONS.length} lessons, ${PROBLEMS.length} problems, ${Object.values(VIDEOS).flat().length} video links`);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
