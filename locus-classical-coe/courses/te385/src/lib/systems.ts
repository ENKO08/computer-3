/** Systems from Lecture 7 and their properties, decided by experiment and not by a lookup table. */
export type Signal = (t: number) => number;
export type SystemOp = (x: Signal) => Signal;

export interface SystemDef {
  id: string;
  tex: string;
  op: SystemOp;
  /** One line on the property that people get wrong. */
  hint: string;
}

const integrate = (x: Signal, to: number): number => {
  const from = -12;
  if (to <= from) return 0;
  const N = 480;
  const w = (to - from) / N;
  let s = x(from) + x(to);
  for (let i = 1; i < N; i++) s += x(from + i * w) * (i % 2 ? 4 : 2);
  return (s * w) / 3;
};

export const SYSTEMS: SystemDef[] = [
  { id: 'gain', tex: '3x(t)', op: (x) => (t) => 3 * x(t), hint: 'The only kind of LTI system without memory is a plain gain.' },
  { id: 'offset', tex: '2x(t)+3', op: (x) => (t) => 2 * x(t) + 3, hint: 'The graph of 2x + 3 is a straight line, but the system is not linear: zero input gives 3.' },
  { id: 'delay', tex: 'x(t-2)', op: (x) => (t) => x(t - 2), hint: 'A pure delay is LTI, and it has memory.' },
  { id: 'advance', tex: 'x(t+1)', op: (x) => (t) => x(t + 1), hint: 'The output now needs the input one second from now.' },
  { id: 'echo', tex: 'x(t-2)+x(t-5)', op: (x) => (t) => x(t - 2) + x(t - 5), hint: 'Sums of delays stay linear and time-invariant.' },
  { id: 'times-t', tex: 't\\,x(t)', op: (x) => (t) => t * x(t), hint: 'The gain changes with time, so a delayed input is amplified differently.' },
  { id: 'modulate', tex: 'x(t)\\cos(5t)', op: (x) => (t) => x(t) * Math.cos(5 * t), hint: 'A modulator is linear, but the carrier does not wait for a delayed input.' },
  { id: 'fmlike', tex: '\\cos\\big(5t+x(t)\\big)', op: (x) => (t) => Math.cos(5 * t + x(t)), hint: 'Here x sits inside the cosine, so superposition fails.' },
  { id: 'square', tex: 'x^2(t)', op: (x) => (t) => x(t) ** 2, hint: 'Squaring creates cross terms, so additivity fails.' },
  { id: 'abs', tex: '|x(t)|', op: (x) => (t) => Math.abs(x(t)), hint: 'It passes for positive gains only. Try a negative one.' },
  { id: 'reverse', tex: 'x(-t)', op: (x) => (t) => x(-t), hint: 'At t = −2 the output is x(2), which has not happened yet.' },
  { id: 'compress', tex: 'x(2t)', op: (x) => (t) => x(2 * t), hint: 'At t = 1 the output is x(2). Scaling time also breaks time invariance.' },
  { id: 'expand', tex: 'x(t/2)', op: (x) => (t) => x(t / 2), hint: 'It looks safe for t > 0, but at t = −2 it needs x(−1), which is later.' },
  { id: 'tsquared', tex: 'x(t^2)', op: (x) => (t) => x(t * t), hint: 'At t = 2 it needs x(4).' },
  { id: 'integral', tex: '\\int_{-\\infty}^{t} x(\\tau)\\,d\\tau', op: (x) => (t) => integrate(x, t), hint: 'It adds up everything so far, so it has memory but never looks ahead.' },
  { id: 'lateintegral', tex: '\\int_{-\\infty}^{t-1} x(\\tau)\\,d\\tau', op: (x) => (t) => integrate(x, t - 1), hint: 'It stops one second before now, so it is causal.' },
  { id: 'ratio', tex: '\\dfrac{x^2(t)}{x(t-1)}', op: (x) => (t) => x(t) ** 2 / x(t - 1), hint: 'It passes the scaling test and still fails additivity. Both tests are needed.' },
];
export const systemById = (id: string): SystemDef => SYSTEMS.find((s) => s.id === id) ?? SYSTEMS[0];

/**
 * Test inputs. Always positive, so the ratio system is defined; dying away on both sides, so the
 * integrators are too; and unlike each other, so nothing cancels by luck.
 */
export const x1: Signal = (t) => Math.exp(-((t - 0.4) ** 2) / 3) * (1 + 0.3 * Math.sin(t));
export const x2: Signal = (t) => 0.9 * Math.exp(-((t + 1.2) ** 2) / 4) * (1 + 0.2 * Math.cos(1.3 * t));

export interface TestResult {
  pass: boolean;
  /** Time at which the two sides differ most. */
  t: number;
  left: number;
  right: number;
}

const GRID = Array.from({ length: 97 }, (_, i) => -4 + i / 12);
function compare(a: Signal, b: Signal): TestResult {
  let worst = { d: 0, t: 0, left: a(0), right: b(0) };
  for (const t of GRID) {
    const left = a(t);
    const right = b(t);
    const d = Math.abs(left - right);
    if (d > worst.d) worst = { d, t, left, right };
  }
  return { pass: worst.d < 1e-6, t: worst.t, left: worst.left, right: worst.right };
}

export const sides = {
  additivity: (op: SystemOp): [Signal, Signal] => [op((t) => x1(t) + x2(t)), (t) => op(x1)(t) + op(x2)(t)],
  scaling: (op: SystemOp, a: number): [Signal, Signal] => [op((t) => a * x1(t)), (t) => a * op(x1)(t)],
  shift: (op: SystemOp, d: number): [Signal, Signal] => [op((t) => x1(t - d)), (t) => op(x1)(t - d)],
};

export function testSystem(op: SystemOp) {
  const additive = compare(...sides.additivity(op));
  const scaled = [-2, 3].map((a) => compare(...sides.scaling(op, a)));
  const shifted = [0.7, 1.9].map((d) => compare(...sides.shift(op, d)));
  // Causal: change the input only AFTER t0 and see whether the output at t0 moves.
  // Memoryless: change it everywhere except at t0.
  let looksAhead: number | null = null;
  let remembers: number | null = null;
  for (const t0 of GRID.filter((_, i) => i % 3 === 0)) {
    const base = op(x1)(t0);
    const future = op((t) => x1(t) + (t > t0 + 1e-9 ? 0.5 * (t - t0) : 0))(t0);
    if (looksAhead === null && Math.abs(future - base) > 1e-6) looksAhead = t0;
    const other = op((t) => x1(t) + 0.5 * Math.min(1, Math.abs(t - t0)))(t0);
    if (remembers === null && Math.abs(other - base) > 1e-6) remembers = t0;
  }
  const scaling = scaled.find((r) => !r.pass) ?? scaled[0];
  const shift = shifted.find((r) => !r.pass) ?? shifted[0];
  return {
    additivity: additive,
    scaling,
    shift,
    linear: additive.pass && scaling.pass,
    timeInvariant: shift.pass,
    causal: looksAhead === null,
    looksAhead,
    memoryless: remembers === null,
  };
}
