/** Continuous-time signals made of straight pieces. Everything here is exact, not sampled. */
export interface Seg {
  t0: number;
  t1: number;
  v0: number;
  v1: number;
}
export type Pw = Seg[];

export function at(s: Pw, t: number): number {
  const g = s.find((x) => t >= x.t0 && t <= x.t1);
  return g ? g.v0 + ((g.v1 - g.v0) * (t - g.t0)) / (g.t1 - g.t0) : 0;
}

export const support = (s: Pw): [number, number] => [Math.min(...s.map((g) => g.t0)), Math.max(...s.map((g) => g.t1))];
export const area = (s: Pw): number => s.reduce((a, g) => a + ((g.t1 - g.t0) * (g.v0 + g.v1)) / 2, 0);
export const energy = (s: Pw): number => s.reduce((a, g) => a + ((g.t1 - g.t0) * (g.v0 ** 2 + g.v0 * g.v1 + g.v1 ** 2)) / 3, 0);
export const breaks = (s: Pw): number[] => [...new Set(s.flatMap((g) => [g.t0, g.t1]))].sort((a, b) => a - b);

/** y(t) = A x(alpha t + beta). A point at tau in x lands at t = (tau - beta) / alpha. */
export function transform(s: Pw, A: number, alpha: number, beta: number): Pw {
  if (alpha === 0) throw new Error('alpha must not be 0');
  const move = (tau: number) => (tau - beta) / alpha + 0;
  return s
    .map((g) => (alpha > 0 ? { t0: move(g.t0), t1: move(g.t1), v0: A * g.v0, v1: A * g.v1 } : { t0: move(g.t1), t1: move(g.t0), v0: A * g.v1, v1: A * g.v0 }))
    .sort((a, b) => a.t0 - b.t0);
}

export const SHAPES: Record<string, { name: string; tex: string; s: Pw }> = {
  pulse1: { name: 'Pulse, 0 to 1', tex: 'x(t)=1,\\ 0\\le t\\le 1', s: [{ t0: 0, t1: 1, v0: 1, v1: 1 }] },
  pulse2: { name: 'Pulse of height 2, 0 to 2', tex: 'x(t)=2,\\ 0\\le t\\le 2', s: [{ t0: 0, t1: 2, v0: 2, v1: 2 }] },
  pulse4: { name: 'Pulse, 0 to 4', tex: 'x(t)=1,\\ 0\\le t\\le 4', s: [{ t0: 0, t1: 4, v0: 1, v1: 1 }] },
  saw: { name: 'Sloping signal, −1 to 1', tex: 'x(t)=t,\\ -1\\le t\\le 1', s: [{ t0: -1, t1: 1, v0: -1, v1: 1 }] },
  wedge: { name: 'Wedge, 0 to 2', tex: 'x(t)=t,\\ 0\\le t\\le 2', s: [{ t0: 0, t1: 2, v0: 0, v1: 2 }] },
  house: {
    name: 'Step then slope, −1 to 3',
    tex: 'x(t)=1\\ (-1\\le t\\le 1),\\ \\ \\tfrac{3-t}{2}\\ (1\\le t\\le 3)',
    s: [
      { t0: -1, t1: 1, v0: 1, v1: 1 },
      { t0: 1, t1: 3, v0: 1, v1: 0 },
    ],
  },
};

/** Sum of steps and ramps: c u(t - d) or c r(t - d). */
export interface StepRamp {
  kind: 'u' | 'r';
  c: number;
  d: number;
}
export const stepRamp = (terms: StepRamp[], t: number): number => terms.reduce((s, x) => s + (t < x.d ? 0 : x.kind === 'u' ? x.c : x.c * (t - x.d)), 0);
/** Final slope and level: both 0 means the signal is finite in length. */
export const tail = (terms: StepRamp[]) => ({
  slope: terms.filter((x) => x.kind === 'r').reduce((s, x) => s + x.c, 0),
  level: terms.reduce((s, x) => s + (x.kind === 'u' ? x.c : -x.c * x.d), 0),
});
