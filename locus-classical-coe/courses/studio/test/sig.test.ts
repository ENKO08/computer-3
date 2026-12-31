// TE 385: recompute every Mastery Lab answer with the engine (integrals, Fourier coefficients,
// convolution, recursions, partial fractions, transforms summed term by term) instead of trusting the
// typed numbers, check every symbolic answer against the engine, and re-derive lesson numbers.
import { SIG } from '../src/courses/signals';
import { analyse, discretePeriod, periodValue, sumAt, type Tone } from '../src/courses/signals/engine/tones';
import { integrate, energyOn, WAVES, numericCoef, partial, waveAt, powerShare, FT, sampledZ, zSum, sincPi } from '../src/courses/signals/engine/sig';
import { convolve, convolveAt, recurse, runFilter, evenOdd, val, type Shape, type Filter } from '../src/courses/signals/engine/seq';
import { stepRamp, transform, support, at, type Pw } from '../src/courses/signals/engine/pw';
import { SYSTEMS, testSystem } from '../src/courses/signals/engine/systems';
import { forward, expand, possibleRocs, invert, signalAt, rocOf, evalPoly, type Term } from '../src/courses/signals/engine/pz';
import { structure, ok } from './check';
import { evaluate } from '../src/kit/math/expr';
import { isExprField, isTextField } from '../src/kit/types';
import type { Field, NumField, TextField } from '../src/kit/types';

const close = (a: number, b: number, rel = 1e-6, abs = 1e-9) => Math.abs(a - b) <= Math.max(abs, rel * Math.abs(b));
const PI = Math.PI;

export function sigTests() {
  structure(SIG);
  const P = Object.fromEntries(SIG.problems.map((p) => [p.id, p]));
  const f = (id: string, k: number): Field => {
    const p = P[id];
    if (!p) throw new Error(`no problem ${id}`);
    return p.fields![k];
  };
  const n = (id: string, k = 0) => (f(id, k) as NumField).answer;
  const yn = (id: string, k: number) => { const t = (f(id, k) as TextField).text; return (Array.isArray(t) ? t[0] : t) === 'yes'; };
  const want = (id: string, k: number, value: number, msg: string, rel = 1e-6) => ok(close(n(id, k), value, rel, 1e-6), `${id} field ${k} (${msg}): typed ${n(id, k)}, engine ${value}`);
  const exprAt = (id: string, k: number, vars: Record<string, number>) => { const e = f(id, k); if (!isExprField(e)) throw new Error(`${id} ${k} not expr`); return evaluate(e.expr, vars); };

  // ------------------------------------------------------------------ every field is well formed
  for (const p of SIG.problems) for (const fl of p.fields ?? []) {
    if (isExprField(fl)) {
      const mid = Object.fromEntries(fl.vars.map((v) => [v, ((fl.ranges?.[v]?.[0] ?? 1) + (fl.ranges?.[v]?.[1] ?? 2)) / 2]));
      let v = NaN; try { v = evaluate(fl.expr, mid); } catch { /* reported below */ }
      ok(Number.isFinite(v), `${p.id}: expression "${fl.expr}" evaluates`);
    } else if (isTextField(fl)) ok(true, '');
  }
  ok(SIG.problems.length >= 90, `at least 90 problems (${SIG.problems.length})`);
  for (const s of SIG.sources ?? []) ok(SIG.problems.some((p) => p.source.includes(s.match)), `source filter "${s.label}" matches some problem`);

  // ------------------------------------------------------------------ classification
  const eo = evenOdd({ start: -2, values: [2, 1, 0, 4, 3] });
  want('sig-eo-seq', 0, val(eo.even, 1), 'even part at 1');
  want('sig-eo-seq', 1, val(eo.odd, -2), 'odd part at −2');
  const ex = (t: number) => (t >= 0 ? Math.exp(-t) : 0);
  want('sig-eo-exp', 0, (ex(1) + ex(-1)) / 2, 'xe(1)');
  want('sig-eo-exp', 1, (ex(-1) - ex(1)) / 2, 'xo(−1)');
  ok(Math.abs(integrate((t) => t ** 3 * Math.cos(t), -PI, PI, 20000)) < 1e-9, 'sig-sym-int (a) is 0');
  want('sig-sym-int', 1, integrate((t) => t * t + t, -1, 1, 20000), '(b)', 1e-6);

  // ------------------------------------------------------------------ periodicity
  const tone = (amp: number, kind: 'cos' | 'sin', nn: number, d = 1, pi = true, ph = 0): Tone => ({ amp, kind, w: { n: nn, d, pi }, phaseDeg: ph });
  const T0 = (dc: number, ts: Tone[]) => { const a = analyse(dc, ts); return a.periodic && a.T0 ? periodValue(a.T0) : null; };
  const checkPeriod = (dc: number, ts: Tone[], T: number, msg: string) => {
    const x = (t: number) => sumAt(dc, ts, t);
    const pts = Array.from({ length: 40 }, (_, i) => 0.137 + i * 0.731);
    ok(pts.every((t) => Math.abs(x(t + T) - x(t)) < 1e-9), `${msg}: x(t + T0) = x(t)`);
    for (let k = 2; k <= 12; k++) ok(!pts.every((t) => Math.abs(x(t + T / k) - x(t)) < 1e-9), `${msg}: T0/${k} is not a period`);
  };
  const cases: [string, number, number, Tone[]][] = [
    ['sig-l1-ex', 1, 0, [tone(1, 'cos', 2, 1, true, 45), tone(1, 'sin', 7)]],
    ['sig-pa2b-1', 0, 0, [tone(2, 'cos', 3, 1, false, 60)]],
    ['sig-pa2b-2', 0, 0.5, [tone(0.5, 'cos', 4, 1, false, -120)]],
    ['sig-pa2b-4', 0, 0, [tone(1, 'cos', 2), tone(1, 'sin', 10)]],
    ['sig-pa2b-6', 0, 0, [tone(0.5, 'sin', 5, 1, false), tone(0.5, 'sin', 1, 1, false)]],
    ['sig-pb2b-1', 0, 0, [tone(1, 'cos', 1, 1, false, 45)]],
    ['sig-pb2b-2', 2, 0, [tone(1, 'cos', 1, 3), tone(1, 'sin', 1, 4)]],
    ['sig-pb2b-3', 0, 0.5, [tone(-0.5, 'cos', 2, 1, false)]],
    ['sig-pb2b-6', 0, 0, [tone(1, 'sin', 2, 3)]],
    ['sig-per-tr', 0, 0, [tone(1, 'cos', 4, 3), tone(1, 'sin', 1, 2)]],
  ];
  for (const [id, k, dc, ts] of cases) {
    const T = T0(dc, ts);
    ok(T !== null, `${id}: periodic`);
    if (T !== null) { want(id, k, T, 'fundamental period'); checkPeriod(dc, ts, T, id); }
  }
  want('sig-l1-ex', 0, 1 / (2 / 7), 'T1/T2');
  want('sig-pb2b-2', 0, 6, 'T1'); want('sig-pb2b-2', 1, 8, 'T2');
  // the identities the past-paper parts rely on
  for (const t of [0.3, 1.1, 2.7]) {
    ok(close(Math.cos(2 * t) * Math.sin(3 * t), 0.5 * Math.sin(5 * t) + 0.5 * Math.sin(t)), 'cos2t sin3t = ½ sin5t + ½ sin t');
    ok(close(Math.cos(2 * t - PI / 3) ** 2, 0.5 + 0.5 * Math.cos(4 * t - (2 * PI) / 3)), 'cos² identity for Q2(b)(ii)');
    ok(close(Math.sin(t) ** 2, 0.5 - 0.5 * Math.cos(2 * t)), 'sin² t identity');
  }
  ok(T0(0, [tone(1, 'sin', 1), tone(1, 'sin', 1, 1, false)]) === null && !yn('sig-l1-ap', 0), 'sig-l1-ap: sin πt + sin t is not periodic');
  ok(!yn('sig-pb2b-4', 0) && !Number.isInteger(Math.SQRT2), 'sig-pb2b-4: ratio √2 is irrational');
  want('sig-dt-87', 0, (2 * PI) / ((8 * PI) / 7), 'period of x(t)');
  want('sig-dt-87', 1, discretePeriod({ n: 8, d: 7, pi: true })!.N, 'N');
  ok(discretePeriod({ n: 1, d: 2, pi: false }) === null, 'cos(n/2) is not periodic');
  want('sig-mid-q2a', 1, (2 * PI) / 5, '6 sin 5x period');
  ok(close(exprAt('sig-mid-q2a', 2, { n: 3 }), (2 * PI) / 3), 'sig-mid-q2a: 2π/n');
  want('sig-mid-q2b', 2, (2 * PI) / 2, 'period of 2 sin 2x');
  want('sig-pq1b', 1, 1 / (12e-6) / 1000, 'f in kHz'); want('sig-pq1b', 2, (14 - -10) / 12, 'cycles');

  // ------------------------------------------------------------------ energy and power
  want('sig-pa1c', 0, energyOn(ex, 60, 200000), 'E of e^{-t}u(t)', 1e-4);
  want('sig-pb1c', 0, energyOn((t) => (t >= 0 && t <= 2 ? t : t > 2 && t <= 4 ? 4 - t : 0), 5, 100000), 'E of the triangle', 1e-4);
  want('sig-l1-e', 0, energyOn((t) => (Math.abs(t) <= 3 ? Math.cos(3 * PI * t) : 0), 4, 200000), 'E of the finite cosine', 1e-4);
  const powerOf = (x: (t: number) => number, T: number) => integrate((t) => x(t) ** 2, 0, T, 100000) / T;
  want('sig-l1-p', 0, powerOf((t) => 3 * Math.sin(t) + 4 * Math.sin(2 * t), 2 * PI), 'P of 3 sin + 4 sin 2', 1e-6);
  want('sig-pow-mix', 0, powerOf((t) => 2 + 3 * Math.cos(t) + 4 * Math.cos(t) + 2 * Math.sin(3 * t), 2 * PI), 'P with equal frequencies', 1e-6);
  const g = (t: number) => Math.exp(-t * t);
  const Ex = energyOn(g, 10, 100000), Ey = energyOn((t) => 2 * g(3 * t - 1), 10, 100000);
  want('sig-en-scale', 0, (6 * Ey) / Ex, 'E scales by A²/|a|', 1e-5);
  let Edt = 0; for (let k = 0; k < 200; k++) Edt += 0.25 ** k;
  want('sig-en-dt', 0, Edt, 'sum of (1/4)^n');

  // ------------------------------------------------------------------ impulse, step, ramp
  const eps = 1e-4; // a narrow unit-area pulse stands in for δ
  const delta = (t: number) => (Math.abs(t) < eps / 2 ? 1 / eps : 0);
  const sift = (fn: (t: number) => number, t0: number, a: number, b: number) => integrate((t) => fn(t) * delta(t - t0), a, b, 2000000);
  ok(Math.abs(sift((t) => t * t + 3 * t + 2, 2, -1, 1)) < 1e-9, 'sig-imp-int: impulse outside the limits gives 0');
  want('sig-imp-int', 1, integrate((t) => 3 * delta(4 * t), -0.01, 0.01, 400000), '∫3δ(4t)', 1e-3);
  want('sig-imp-sift', 0, sift((t) => Math.exp(-2 * t), 1, 0, 2), 'sifting e^{-2t}', 1e-3);
  want('sig-imp-sift', 1, sift((t) => Math.cos(PI * t), 2, 0, 5), 'sifting cos πt', 1e-3);
  want('sig-imp-prod', 0, 2 * 2 + 1, 'f(2)');
  const sr = [{ kind: 'u' as const, c: 2, d: -1 }, { kind: 'u' as const, c: -3, d: 2 }, { kind: 'r' as const, c: 1, d: 3 }];
  want('sig-sr-read', 0, stepRamp(sr, 0), 'x(0)'); want('sig-sr-read', 1, stepRamp(sr, 2.5), 'x(2.5)'); want('sig-sr-read', 2, stepRamp(sr, 5), 'x(5)');
  const pastA = (t: number) => (t >= 0 && t < 4 ? 0.75 * t : 0);
  const pastTerms = [{ kind: 'r' as const, c: 0.75, d: 0 }, { kind: 'r' as const, c: -0.75, d: 4 }, { kind: 'u' as const, c: -3, d: 4 }];
  ok([-1, 0.5, 2, 3.9, 4.5, 7].every((t) => close(stepRamp(pastTerms, t), pastA(t))), 'sig-sr-pastA: the steps-and-ramps form matches the signal');
  const triTerms = [{ kind: 'r' as const, c: 1, d: 0 }, { kind: 'r' as const, c: -2, d: 2 }, { kind: 'r' as const, c: 1, d: 4 }];
  ok([-1, 1, 2, 3, 4, 6].every((t) => close(stepRamp(triTerms, t), t >= 0 && t <= 2 ? t : t > 2 && t <= 4 ? 4 - t : 0)), 'sig-sr-tri: ramps form matches the triangle');
  ok(P['sig-sr-pastA'].correct === 1 && P['sig-sr-tri'].correct === 1, 'steps-and-ramps MCQs point at the right options');

  // ------------------------------------------------------------------ operations (exact, piecewise)
  const sA: Pw = [{ t0: 0, t1: 4, v0: 0, v1: 3 }];
  const ends = (a: number, b: number) => support(transform(sA, 1, a, b));
  want('sig-pa2a-1', 0, ends(1, 2)[0], 'x(t+2) start'); want('sig-pa2a-1', 1, ends(1, 2)[1], 'x(t+2) end');
  want('sig-pa2a-2', 0, ends(2, -2)[0], 'x(2t−2) start'); want('sig-pa2a-2', 1, ends(2, -2)[1], 'x(2t−2) end');
  want('sig-pa2a-2', 2, at(transform(sA, 1, 2, -2), 2), 'x(2t−2) at 2');
  want('sig-pa2a-3', 0, ends(0.5, 0)[1], 'x(t/2) end'); want('sig-pa2a-3', 1, at(transform(sA, 1, 0.5, 0), 4), 'x(t/2) at 4');
  const rev = transform(sA, 1, -1, 0);
  want('sig-pa2a-4', 0, rev.find((s) => Math.abs(s.v0 - 3) < 1e-9 || Math.abs(s.v1 - 3) < 1e-9)!.t0, 'x(−t) peak'); want('sig-pa2a-4', 1, at(rev, -1), 'x(−t) at −1');
  want('sig-pb2a', 0, ends(1, -2)[0], 'x(t−2) start'); want('sig-pb2a', 1, ends(1, -2)[1], 'x(t−2) end'); want('sig-pb2a', 2, ends(2, 0)[1], 'x(2t) end');
  const p1: Pw = [{ t0: 0, t1: 1, v0: 1, v1: 1 }], p2: Pw = [{ t0: 0, t1: 2, v0: 2, v1: 2 }], p4: Pw = [{ t0: 0, t1: 4, v0: 1, v1: 1 }];
  want('sig-l2-shift', 0, support(transform(p1, 1, 1, -2))[0], 'delay start'); want('sig-l2-shift', 1, support(transform(p1, 1, 1, -2))[1], 'delay end');
  want('sig-l2-shift', 2, support(transform(p1, 1, 1, 2))[0], 'advance start'); want('sig-l2-shift', 3, support(transform(p1, 1, 1, 2))[1], 'advance end');
  want('sig-l2-scale', 0, support(transform(p2, 1, 2, 0))[1], 'x(2t) end'); want('sig-l2-scale', 1, support(transform(p2, 1, 0.5, 0))[1], 'x(0.5t) end');
  want('sig-l2-scale', 2, at(transform(p2, 2, 1, 0), 1), '2x height'); want('sig-l2-scale', 3, at(transform(p2, 0.5, 1, 0), 1), '0.5x height');
  want('sig-ops-ex', 0, support(transform(p4, 1, -2, 6))[0], 'x(6−2t) start'); want('sig-ops-ex', 1, support(transform(p4, 1, -2, 6))[1], 'x(6−2t) end');

  // ------------------------------------------------------------------ system properties by experiment
  const props = (id: string) => testSystem(SYSTEMS.find((s) => s.id === id)!.op);
  const sysCheck = (pid: string, sid: string) => {
    const r = props(sid);
    ok(yn(pid, 0) === r.linear && yn(pid, 1) === r.timeInvariant && yn(pid, 2) === r.causal && yn(pid, 3) === r.memoryless, `${pid}: yes/no answers agree with the experiment on ${sid}`);
  };
  sysCheck('sig-sys-offset', 'offset'); sysCheck('sig-sys-nx', 'times-t'); sysCheck('sig-sys-exp', 'expand'); sysCheck('sig-sys-int', 'integral');
  const mod = props('modulate'); ok(mod.linear && !mod.timeInvariant, 'sig-sys-lin: modulation is linear and time-variant');
  ok(props('lateintegral').causal && !props('expand').causal && !props('reverse').causal && !props('advance').causal, 'sig-sys-causal: only the late integral is causal');

  // ------------------------------------------------------------------ convolution
  const c1 = convolve({ start: 0, values: [1, 2, -1] }, { start: -1, values: [3, 1, 2] }).y;
  want('sig-dconv-tr', 0, val(c1, 0), 'y[0]'); want('sig-dconv-tr', 1, val(c1, 1), 'y[1]'); want('sig-dconv-tr', 2, c1.start + c1.values.length - 1, 'last n');
  ok(JSON.stringify(c1.values) === JSON.stringify([3, 7, 1, 3, -2]) && c1.start === -1, 'lesson: y = {3, 7, 1, 3, −2} from n = −1');
  const c2 = convolve({ start: 0, values: [1, 1, 1, 1] }, { start: 0, values: [1, 1, 1] }).y;
  want('sig-dconv-box', 0, val(c2, 2), 'y[2]'); want('sig-dconv-box', 1, c2.values.length, 'length');
  const c3 = convolve({ start: 0, values: [1, 1, 1] }, { start: 0, values: Array.from({ length: 30 }, (_, k) => 0.5 ** k) }).y;
  want('sig-dconv-u', 0, val(c3, 2), 'y[2]'); want('sig-dconv-u', 1, val(c3, 4), 'y[4]');
  const pulse = (A: number, from: number, width: number): Shape => ({ kind: 'pulse', A, from, width });
  const cp = (t: number) => convolveAt(pulse(1, 0, 2), pulse(2, 0, 3), t).y;
  want('sig-cconv-pulse', 0, cp(1), 'y(1)', 1e-4); want('sig-cconv-pulse', 1, cp(2.5), 'y(2.5)', 1e-4); want('sig-cconv-pulse', 2, cp(4), 'y(4)', 1e-4);
  ok(cp(5.01) === 0 && cp(4.99) > 0, 'sig-cconv-pulse: zero after t = 5');
  const ce = (t: number) => integrate((u) => Math.exp(-u) * Math.exp(-2 * (t - u)), 0, t, 20000);
  ok([0.5, 1, 2.2].every((t) => close(exprAt('sig-cconv-exp', 0, { t }), ce(t), 1e-6)), 'sig-cconv-exp: closed form matches the integral');
  want('sig-cconv-exp', 1, ce(1), 'y(1)', 1e-6);
  const crc = (t: number) => integrate((u) => (u >= 0 && u <= 2 ? 1 : 0) * Math.exp(-(t - u)), 0, Math.min(2, t), 20000);
  want('sig-cconv-rc', 0, crc(1), 'y(1)', 1e-6); want('sig-cconv-rc', 1, crc(3), 'y(3)', 1e-6);

  // ------------------------------------------------------------------ difference equations
  const r3 = recurse([0, 1, -1], [1, 0], 'k', 3);
  want('sig-l7-ex3', 0, r3[1], 'x[1]'); want('sig-l7-ex3', 1, r3[2], 'x[2]'); want('sig-l7-ex3', 2, r3[3], 'x[3]');
  const r4 = recurse([2, -1, 1], [1, 3], '-k2', 4);
  want('sig-l7-ex4', 0, r4[2], 'x[2]'); want('sig-l7-ex4', 1, r4[3], 'x[3]'); want('sig-l7-ex4', 2, r4[4], 'x[4]');
  const r5 = recurse([3, -1, 2], [1, 2], 'k', 4);
  ok(Math.abs(r5[2]) < 1e-12, 'sig-de-ext x[2] = 0'); want('sig-de-ext', 1, r5[3], 'x[3]'); want('sig-de-ext', 2, r5[4], 'x[4]');
  const imp = (fl: Filter, count = 8) => runFilter(fl, (k) => (k === 0 ? 1 : 0), count).map((s) => s.y);
  const h1 = imp({ a: [0.5, 0], b: [1, 2, 0] });
  want('sig-de-h', 0, h1[0], 'h[0]'); want('sig-de-h', 1, h1[1], 'h[1]'); want('sig-de-h', 2, h1[3], 'h[3]');
  const h2 = imp({ a: [0.75, -0.125], b: [1, 0, 0] });
  want('sig-de-ex2', 1, h2[1], 'h[1]'); want('sig-de-ex2', 2, h2[2], 'h[2]');
  // the exercise: the q[n] structure equals y[n] = A y[n−1] + x[n] + B x[n−1] with the typed A and B
  const hq = imp({ a: [2, 0], b: [1, 3, 0] });
  const A = n('sig-l7-exer', 0), B = n('sig-l7-exer', 1);
  const hd: number[] = []; for (let k = 0; k < 8; k++) hd.push((k ? A * hd[k - 1] : 0) + (k === 0 ? 1 : 0) + (k === 1 ? B : 0));
  ok(hq.every((v, k) => close(v, hd[k])), 'sig-l7-exer: the diagram and the equation have the same impulse response');

  // ------------------------------------------------------------------ Fourier series
  for (const w of Object.values(WAVES)) {
    const c0 = numericCoef(w.f, w.T, 0).a;
    ok(close(c0, w.a0, 1e-3, 1e-4), `${w.key}: a0 = ${w.a0} (numeric ${c0})`);
    for (let k = 1; k <= 8; k++) {
      const c = numericCoef(w.f, w.T, k);
      ok(close(c.a, w.an(k), 1e-3, 2e-4) && close(c.b, w.bn(k), 1e-3, 2e-4), `${w.key}: a${k}, b${k} match numerical integration`);
    }
    ok(Math.abs(partial(w, 400, w.T / 7) - waveAt(w, w.T / 7)) < 0.02, `${w.key}: the series converges to the wave away from jumps`);
  }
  const W = WAVES;
  want('sig-l3-ex1', 0, W.square01.a0, 'a0'); want('sig-l3-ex1', 1, W.square01.bn(1), 'b1'); want('sig-l3-ex1', 3, W.square01.bn(3), 'b3');
  want('sig-mid-q3', 0, W.midsem.a0, 'a0'); want('sig-mid-q3', 1, W.midsem.an(1), 'a1'); want('sig-mid-q3', 3, W.midsem.an(3), 'a3');
  ok(Math.abs(W.midsem.an(2)) < 1e-12 && Math.abs(W.midsem.bn(1)) < 1e-12, 'midsem: a2 = b1 = 0');
  want('sig-pa1a', 0, W.tri.a0, 'a0'); want('sig-pa1a', 1, W.tri.an(1), 'a1'); want('sig-pa1a', 3, W.tri.an(3), 'a3');
  for (const Av of [0.7, 2.5]) {
    ok(close(exprAt('sig-pb1a', 0, { A: Av }), Av * W.oddsq.bn(1)), 'sig-pb1a: b1 = 4A/π');
    ok(close(exprAt('sig-pb1a', 2, { A: Av }), Av * W.oddsq.bn(3)), 'sig-pb1a: b3 = 4A/3π');
  }
  want('sig-fs-24', 0, W.step24.a0, 'a0'); want('sig-fs-24', 1, W.step24.bn(3), 'b3');
  want('sig-fs-saw', 0, W.saw.bn(1), 'b1'); want('sig-fs-saw', 1, W.saw.bn(2), 'b2'); want('sig-fs-saw', 2, W.saw.bn(3), 'b3');
  const ps = powerShare(W.oddsq, 1);
  want('sig-fs-power', 0, ps.kept / ps.total, 'share of power in the fundamental', 1e-3);

  // ------------------------------------------------------------------ line spectra (complex coefficients by integration)
  const Xn = (x: (t: number) => number, T: number, k: number) => {
    const w0 = (2 * PI) / T;
    return { re: integrate((t) => x(t) * Math.cos(k * w0 * t), -T / 2, T / 2, 40000) / T, im: -integrate((t) => x(t) * Math.sin(k * w0 * t), -T / 2, T / 2, 40000) / T };
  };
  const train = (t: number) => (Math.abs(t) <= 0.5 ? 1 : 0);
  want('sig-l3-ex2', 0, Xn(train, 4, 0).re, 'X0', 1e-3); want('sig-l3-ex2', 1, Xn(train, 4, 1).re, 'X1', 1e-3);
  ok(Math.abs(Xn(train, 4, 4).re) < 1e-3, 'sig-l3-ex2: X4 = 0');
  ok(close(n('sig-l3-ex2', 1), 0.25 * sincPi(0.25)), 'sig-l3-ex2: X1 = ¼ sinc(¼)');
  const xt = (t: number) => 2 + 4 * Math.cos(3 * PI * t) + 6 * Math.sin(5 * PI * t);
  want('sig-sp-trig', 1, Xn(xt, 2, 3).re, 'X3', 1e-4);
  const x5 = Xn(xt, 2, 5); want('sig-sp-trig', 2, Math.hypot(x5.re, x5.im), '|X5|', 1e-4);
  want('sig-sp-parseval', 0, powerOf(xt, 2), 'power', 1e-6);
  want('sig-sp-null', 2, 2 * Math.ceil(0.01 / 0.002 - 1e-9) - 1, 'lines in the main lobe');

  // ------------------------------------------------------------------ Fourier transform (by integration)
  const FTnum = (x: (t: number) => number, a: number, b: number, w: number) => ({ re: integrate((t) => x(t) * Math.cos(w * t), a, b, 200000), im: -integrate((t) => x(t) * Math.sin(w * t), a, b, 200000) });
  const rect3 = (t: number) => (Math.abs(t) <= 2 ? 3 : 0);
  want('sig-l4-ex2', 0, FTnum(rect3, -2, 2, 0).re, 'F(0)', 1e-6);
  want('sig-l4-ex2', 1, FTnum(rect3, -2, 2, PI / 4).re, 'F(π/4)', 1e-5);
  ok(Math.abs(FT.rect(3, 4, n('sig-l4-ex2', 2))) < 1e-9, 'sig-l4-ex2: the first null is a zero of F');
  for (const [a, w] of [[1.3, 0.7], [0.6, 2.2]]) ok(close(exprAt('sig-mid-q1', 0, { a, w }), FTnum((t) => Math.exp(-a * Math.abs(t)), -40, 40, w).re, 1e-4), 'sig-mid-q1: 2a/(a²+ω²) matches the integral');
  want('sig-ft-5on3', 0, FT.rect(5, 6, 0), 'X(0)'); ok(Math.abs(FT.rect(5, 6, n('sig-ft-5on3', 1))) < 1e-9, 'sig-ft-5on3: first null');
  want('sig-ft-delay', 0, 10 * FT.expMag(3, 4), '|X(4)|');

  // ------------------------------------------------------------------ Laplace
  const R = (c: number, p: number, side: 'R' | 'L' = 'R'): Term => ({ kind: 'exp', c, p, w: 0, side });
  const lapAt = (terms: Term[], s: number) => { const tr = forward(terms, 's'); return evalPoly(tr.N, s) / evalPoly(tr.D, s); };
  const a1 = 1.5;
  const q3 = [
    { terms: [R(-1, -a1, 'L')], X: (s: number) => 1 / (s + a1), lo: -Infinity, hi: -a1 },
    { terms: [R(1, -a1, 'L')], X: (s: number) => -1 / (s + a1), lo: -Infinity, hi: -a1 },
    { terms: [R(-1, -a1)], X: (s: number) => -1 / (s + a1), lo: -a1, hi: Infinity },
    { terms: [R(1, -2, 'L'), R(1, -3)], X: (s: number) => -1 / ((s + 2) * (s + 3)), lo: -3, hi: -2 },
    { terms: [R(1, a1, 'L')], X: (s: number) => -1 / (s - a1), lo: -Infinity, hi: a1 },
  ];
  q3.forEach((c, i) => {
    const tr = forward(c.terms, 's');
    ok(close(lapAt(c.terms, 0.37), c.X(0.37)) && tr.roc.lo === c.lo && tr.roc.hi === c.hi, `sig-pb3a-${i + 1}: transform and ROC agree with the engine`);
  });
  // the integral itself, inside the ROC, for (i) and (iv)
  ok(close(integrate((t) => -Math.exp(-a1 * t) * Math.exp(-(-3) * t), -40, 0, 200000), 1 / (-3 + a1), 1e-5), 'sig-pb3a-1: the integral converges to 1/(s+a) at s = −3');
  ok(close(integrate((t) => Math.exp(-2 * t) * Math.exp(2.5 * t), -60, 0, 200000) + integrate((t) => Math.exp(-3 * t) * Math.exp(2.5 * t), 0, 60, 200000), -1 / ((-2.5 + 2) * (-2.5 + 3)), 1e-5), 'sig-pb3a-4: the integral matches at s = −2.5');
  const e3 = forward([R(3, -2), R(-2, -1)], 's');
  want('sig-l12-ex3', 0, e3.zeros[0].re, 'zero'); want('sig-l12-ex3', 1, e3.roc.lo, 'ROC edge');
  const q3i = forward([R(1, -2), R(1, -3)], 's');
  want('sig-l5-q3i', 0, q3i.zeros[0].re, 'zero'); want('sig-l5-q3i', 1, q3i.roc.lo, 'ROC edge');
  const q3ii = forward([R(1, -3), R(1, 2, 'L')], 's');
  want('sig-l5-q3ii', 0, q3ii.N[0] / q3ii.D[2], 'K'); want('sig-l5-q3ii', 1, q3ii.roc.lo, 'lower'); want('sig-l5-q3ii', 2, q3ii.roc.hi, 'upper');
  ok(!rocOf([R(1, 0), R(1, 0, 'L')], 's').exists, 'sig-l5-ex1: a constant for all t has no ROC');
  for (const [a, s] of [[1.5, 2], [0.8, 1.3]]) ok(close(exprAt('sig-l5-sin', 0, { a, s }), integrate((t) => Math.sin(a * t) * Math.exp(-s * t), 0, 80, 400000), 1e-5), 'sig-l5-sin: a/(s²+a²) matches the integral');
  for (const s of [1.2, 2.5]) {
    ok(close(exprAt('sig-lap-pair', 0, { s }), integrate((t) => t * t * Math.exp(-s * t), 0, 80, 400000), 1e-5), 'sig-lap-pair: 2/s³');
    ok(close(exprAt('sig-lap-pair', 1, { s }), integrate((t) => Math.exp(-2 * t) * Math.cos(3 * t) * Math.exp(-s * t), 0, 60, 400000), 1e-5), 'sig-lap-pair: damped cosine');
  }
  const gr = forward([R(5, -4), R(-2, 1)], 's').roc; ok(gr.lo === 1 && !gr.fourier && P['sig-lap-ft'].correct === 1, 'sig-lap-ft: ROC Re s > 1, no FT');

  // ------------------------------------------------------------------ inverse Laplace
  const ep = expand([7, 6, 1], [-1, -2], 's');
  const res = (e: typeof ep, p: number) => e.parts.find((q) => Math.abs(q.pole - p) < 1e-9)!.residue;
  want('sig-pq3b', 0, ep.direct, 'impulse'); want('sig-pq3b', 1, res(ep, -1), 'e^{-t}'); want('sig-pq3b', 2, res(ep, -2), 'e^{-2t}');
  const e5 = expand([5, 1], [-1, -4], 's');
  want('sig-l5-pfe', 0, res(e5, -1), 'A'); want('sig-l5-pfe', 1, res(e5, -4), 'B');
  const right = (e: typeof ep, poles: number[], plane: 's' | 'z') => invert(e, possibleRocs(poles, plane).slice(-1)[0], plane);
  want('sig-l5-pfe', 2, signalAt(right(e5, [-1, -4], 's'), 's', 1), 'x(1)');
  const e2 = expand([4, 2], [-1, -3], 's'); want('sig-l5-ex2', 2, res(e2, -1), 'A'); want('sig-l5-ex2', 3, res(e2, -3), 'B');
  const e1 = expand([1], [-1], 's');
  want('sig-l5-ex2ii', 0, signalAt(invert(e1, possibleRocs([-1], 's')[1], 's'), 's', 1), 'right-sided x(1)');
  want('sig-l5-ex2ii', 1, signalAt(invert(e1, possibleRocs([-1], 's')[0], 's'), 's', -1), 'left-sided x(−1)');
  const mid = invert(expand([1], [-1, -2], 's'), possibleRocs([-1, -2], 's')[1], 's');
  ok([-1.5, -0.3, 0.4, 2].every((t) => close(signalAt(mid, 's', t), t < 0 ? -Math.exp(-t) : -Math.exp(-2 * t))), 'sig-l12-3roc: the strip gives −e^{−t}u(−t) − e^{−2t}u(t)');
  const cplx: Term[] = [{ kind: 'cos', c: 1, p: -2, w: 3, side: 'R' }, { kind: 'sin', c: 1, p: -2, w: 3, side: 'R' }];
  const fc = forward(cplx, 's');
  ok([0.3, 1.7].every((s) => close(evalPoly(fc.N, s) / evalPoly(fc.D, s), (s + 5) / (s * s + 4 * s + 13))), 'sig-ilap-cplx: e^{−2t}(cos 3t + sin 3t) ↔ (s+5)/(s²+4s+13)');
  want('sig-ilap-cplx', 1, signalAt(cplx, 's', PI / 6), 'x(π/6)');
  ok(forward([R(1, -6)], 's').roc.lo === 3 * forward([R(1, -2)], 's').roc.lo, 'sig-ilap-scale: squeezing by 3 moves the ROC edge to 3 × (−2)');

  // ------------------------------------------------------------------ z-transform (sums inside the ROC)
  const z0 = 2.5, aa = 0.7, TT = 0.4;
  ok(close(exprAt('sig-pa3a-1', 0, { z: z0, a: aa, T: TT }), zSum((k) => Math.exp(-aa * k * TT), z0)) && close(sampledZ.exp(aa, TT, z0), zSum((k) => Math.exp(-aa * k * TT), z0)), 'sig-pa3a-1: closed form matches the sum');
  ok(close(exprAt('sig-pa3a-2', 0, { z: z0, T: TT }), zSum((k) => k * TT, z0)) && close(sampledZ.ramp(TT, z0), zSum((k) => k * TT, z0)), 'sig-pa3a-2: closed form matches the sum');
  ok(close(exprAt('sig-pa3a-3', 0, { z: z0, T: TT }), zSum((k) => Math.cos(k * TT), z0)) && close(sampledZ.cos(TT, z0), zSum((k) => Math.cos(k * TT), z0)), 'sig-pa3a-3: closed form matches the sum');
  const zx3 = forward([R(7, 1 / 3), R(-6, 1 / 2)], 'z');
  want('sig-l13-ex3', 0, Math.max(...zx3.zeros.map((q) => q.re)), 'non-zero zero'); want('sig-l13-ex3', 1, zx3.roc.lo, 'ROC radius');
  ok(close(exprAt('sig-l6-e1ii', 0, { a: 1.5, z: 0.3 }), zSum((m) => (1.5 * 0.3) ** m, 1, 1, 400)), 'sig-l6-e1ii: az/(1 − az) matches the sum');
  ok(close(exprAt('sig-l6-e1ii', 1, { a: 1.5 }), 1 / 1.5), 'sig-l6-e1ii: R = 1/a');
  const fin = [5, 3, -2, 0, 4, -3];
  want('sig-l6-fin', 0, fin[2 - -2], 'coefficient of z^{-2}'); want('sig-l6-fin', 1, fin.reduce((s, v) => s + v, 0), 'X(1)');
  const r2 = rocOf([R(1, 1 / 3), R(1, 1 / 2, 'L')], 'z'); want('sig-l6-e2', 0, r2.lo, 'r1'); want('sig-l6-e2', 1, r2.hi, 'r2');
  ok(!rocOf([R(1, 1 / 2), R(1, 1 / 3, 'L')], 'z').exists && !yn('sig-l6-e2', 2), 'sig-l6-e2 (iii): no ROC');
  ok(close(zSum(() => 1, 2), 2 / (2 - 1)) && P['sig-z-step'].correct === 1, 'sig-z-step: u[n] ↔ z/(z − 1) for |z| > 1');

  // ------------------------------------------------------------------ inverse z and systems
  const l13 = expand([0, -5 / 6, 3], [1 / 4, 1 / 3], 'z');
  const outer = invert(l13, possibleRocs([1 / 4, 1 / 3], 'z')[2], 'z');
  want('sig-l13-inv1', 0, signalAt(outer, 'z', 0), 'x[0]'); want('sig-l13-inv1', 1, signalAt(outer, 'z', 1), 'x[1]'); want('sig-l13-inv1', 2, signalAt(outer, 'z', 2), 'x[2]');
  const ring = invert(l13, possibleRocs([1 / 4, 1 / 3], 'z')[1], 'z');
  want('sig-l13-inv2', 0, signalAt(ring, 'z', -1), 'x[−1]'); want('sig-l13-inv2', 1, signalAt(ring, 'z', 0), 'x[0]'); want('sig-l13-inv2', 2, signalAt(ring, 'z', 1), 'x[1]');
  // and the expansion really reproduces X(z) on the ring (sum of the two-sided sequence)
  const zr = 0.29;
  const twoSided = zSum((k) => signalAt(ring, 'z', k), zr, 0, 400) + zSum((k) => signalAt(ring, 'z', -k), 1 / zr, 1, 400);
  ok(close(twoSided, (3 - (5 / 6) / zr) / ((1 - 0.25 / zr) * (1 - 1 / 3 / zr)), 1e-6), 'sig-l13-inv2: the sequence sums back to X(z) inside the ring');
  const l6 = right(expand([0, 1], [2, 3], 'z'), [2, 3], 'z');
  want('sig-l6-inv', 0, signalAt(l6, 'z', 2), 'x[2]'); want('sig-l6-inv', 1, signalAt(l6, 'z', 3), 'x[3]');
  const l6b = right(expand([5, 1], [-1, -4], 'z'), [-1, -4], 'z');
  ok(Math.abs(signalAt(l6b, 'z', 0)) < 1e-12, 'sig-l6-pfe x[0] = 0'); want('sig-l6-pfe', 1, signalAt(l6b, 'z', 1), 'x[1]'); want('sig-l6-pfe', 2, signalAt(l6b, 'z', 3), 'x[3]');
  const roc3 = invert(expand([0, 0, 1], [1 / 3, 2], 'z'), possibleRocs([1 / 3, 2], 'z')[1], 'z');
  ok(possibleRocs([1 / 3, 2], 'z')[1].fourier, 'roc3: the ring contains the unit circle');
  want('sig-roc3-ft', 0, signalAt(roc3, 'z', 0), 'x[0]'); want('sig-roc3-ft', 1, signalAt(roc3, 'z', 1), 'x[1]'); want('sig-roc3-ft', 2, signalAt(roc3, 'z', -1), 'x[−1]');
  const hl = imp({ a: [0.5, 0], b: [1, 1 / 3, 0] });
  want('sig-lccde-h', 1, hl[1], 'h[1]'); want('sig-lccde-h', 2, hl[2], 'h[2]');
  const hz = right(expand([1 / 3, 1], [1 / 2], 'z'), [1 / 2], 'z');
  ok(hl.every((v, k) => close(v, signalAt(hz, 'z', k))), 'sig-lccde-h: H(z) inverted equals the recursion');
  // the anti-causal version with both minus signs satisfies the equation
  const hac = (k: number) => (k <= -1 ? -(0.5 ** k) : 0) + (k <= 0 ? -(1 / 3) * 0.5 ** (k - 1) : 0);
  ok([-6, -3, -1, 0, 2].every((k) => close(hac(k) - 0.5 * hac(k - 1), (k === 0 ? 1 : 0) + (k === 1 ? 1 / 3 : 0), 1e-9, 1e-9)), 'lesson: the anti-causal h[n] satisfies the difference equation');
  ok(close(exprAt('sig-z-diff', 0, { z: 1.7 }), zSum((k) => k * 0.5 ** k, 1.7)), 'sig-z-diff: closed form matches the sum');
  want('sig-z-diff', 1, zSum((k) => k * 0.5 ** k, 1), 'X(1)');
  ok(close(exprAt('sig-z-unilat', 0, { a: 0.6, z: 2 }), zSum((k) => 0.6 ** (k + 1), 2)), 'sig-z-unilat: unilateral sum');
  want('sig-z-unilat', 1, zSum((k) => 0.5 ** (k + 1), 2, -1) - zSum((k) => 0.5 ** (k + 1), 2, 0), 'bilateral − unilateral');
}
