// Lecture 2.2: systems of non-linear equations. Fixed-point (functional) iteration, its Gauss–Seidel
// variant, and Newton's method with the Jacobian. The systems are the notes' examples and exercises.
import { type Mat, type Vec, gauss, normInf } from './linalg';

export interface NLSystem {
  id: string;
  label: string;
  /** equations as TeX, each "= 0" */
  tex: string[];
  vars: string[];
  F: (x: Vec) => Vec;
  J: (x: Vec) => Mat;
  /** a fixed-point form x = G(x), when the notes give one */
  G?: (x: Vec, gs?: boolean, partial?: Vec) => Vec;
  Gtex?: string[];
  start: Vec;
  /** a known root, for checks */
  root?: Vec;
  /** plotting window for 2-variable systems */
  win?: [number, number, number, number];
}

const PI = Math.PI;

export const SYSTEMS: Record<string, NLSystem> = {
  bf3: {
    id: 'bf3', label: 'Examples 1–3 (three unknowns)',
    tex: [String.raw`3x_1-\cos(x_2x_3)-\tfrac12`, String.raw`x_1^2-81(x_2+0.1)^2+\sin x_3+1.06`, String.raw`e^{-x_1x_2}+20x_3+\tfrac{10\pi-3}{3}`],
    vars: ['x_1', 'x_2', 'x_3'],
    F: ([a, b, c]) => [3 * a - Math.cos(b * c) - 0.5, a * a - 81 * (b + 0.1) ** 2 + Math.sin(c) + 1.06, Math.exp(-a * b) + 20 * c + (10 * PI - 3) / 3],
    J: ([a, b, c]) => [
      [3, c * Math.sin(b * c), b * Math.sin(b * c)],
      [2 * a, -162 * (b + 0.1), Math.cos(c)],
      [-b * Math.exp(-a * b), -a * Math.exp(-a * b), 20],
    ],
    G: (x) => [Math.cos(x[1] * x[2]) / 3 + 1 / 6, Math.sqrt(x[0] * x[0] + Math.sin(x[2]) + 1.06) / 9 - 0.1, -Math.exp(-x[0] * x[1]) / 20 - (10 * PI - 3) / 60],
    Gtex: [String.raw`x_1=\tfrac13\cos(x_2x_3)+\tfrac16`, String.raw`x_2=\tfrac19\sqrt{x_1^2+\sin x_3+1.06}-0.1`, String.raw`x_3=-\tfrac1{20}e^{-x_1x_2}-\tfrac{10\pi-3}{60}`],
    start: [0.1, 0.1, -0.1], root: [0.5, 0, -PI / 6],
  },
  ex1: {
    id: 'ex1', label: 'Exercise 1: x² − 10x + y² + 8 = 0',
    tex: [String.raw`x^2-10x+y^2+8`, String.raw`xy^2+x-10y+8`], vars: ['x', 'y'],
    F: ([x, y]) => [x * x - 10 * x + y * y + 8, x * y * y + x - 10 * y + 8],
    J: ([x, y]) => [[2 * x - 10, 2 * y], [y * y + 1, 2 * x * y - 10]],
    G: ([x, y]) => [(x * x + y * y + 8) / 10, (x * y * y + x + 8) / 10],
    Gtex: [String.raw`x=\dfrac{x^2+y^2+8}{10}`, String.raw`y=\dfrac{xy^2+x+8}{10}`],
    start: [0, 0], root: [1, 1], win: [-0.5, 3, -0.5, 3],
  },
  ex3: {
    id: 'ex3', label: 'Exercise 3: 2x² + y² = 4.32, x² − y² = 0',
    tex: [String.raw`2x^2+y^2-4.32`, String.raw`x^2-y^2`], vars: ['x', 'y'],
    F: ([x, y]) => [2 * x * x + y * y - 4.32, x * x - y * y],
    J: ([x, y]) => [[4 * x, 2 * y], [2 * x, -2 * y]],
    G: ([x, y]) => [Math.sqrt(Math.max(0, (4.32 - y * y) / 2)), Math.abs(x)],
    Gtex: [String.raw`x=\sqrt{(4.32-y^2)/2}`, String.raw`y=|x|`],
    start: [1, 1], root: [1.2, 1.2], win: [0, 2, 0, 2],
  },
  ex4: {
    id: 'ex4', label: 'Exercise 4: 2x + xy − 1 = 0, 2y − xy + 1 = 0',
    tex: [String.raw`2x+xy-1`, String.raw`2y-xy+1`], vars: ['x', 'y'],
    F: ([x, y]) => [2 * x + x * y - 1, 2 * y - x * y + 1],
    J: ([x, y]) => [[2 + y, x], [-y, 2 - x]],
    G: ([x, y]) => [(1 - x * y) / 2, (x * y - 1) / 2],
    Gtex: [String.raw`x=\dfrac{1-xy}{2}`, String.raw`y=\dfrac{xy-1}{2}`],
    start: [0, 0], root: [1, -1], win: [-0.5, 2, -2, 0.5],
  },
  ex5: {
    id: 'ex5', label: 'Exercise 5: x² − 2x − y + ½ = 0, x² + 4y² − 4 = 0',
    tex: [String.raw`x^2-2x-y+\tfrac12`, String.raw`x^2+4y^2-4`], vars: ['x', 'y'],
    F: ([x, y]) => [x * x - 2 * x - y + 0.5, x * x + 4 * y * y - 4],
    J: ([x, y]) => [[2 * x - 2, -1], [2 * x, 8 * y]],
    start: [2, 0.25], root: [1.90067672637, 0.311218565419], win: [-2.5, 2.5, -1.5, 1.5],
  },
  ex6: {
    id: 'ex6', label: 'Exercise 6: y eˣ = 2, x² + y² = 4',
    tex: [String.raw`ye^{x}-2`, String.raw`x^2+y^2-4`], vars: ['x', 'y'],
    F: ([x, y]) => [y * Math.exp(x) - 2, x * x + y * y - 4],
    J: ([x, y]) => [[y * Math.exp(x), Math.exp(x)], [2 * x, 2 * y]],
    start: [-0.6, 3.7], win: [-2.5, 2.5, -1, 4],
  },
  ex7: {
    id: 'ex7', label: 'Exercise 7: x² + y² + 0.6y − 0.16 = 0, x² − y² + x − 1.6y = 0',
    tex: [String.raw`x^2+y^2+0.6y-0.16`, String.raw`x^2-y^2+x-1.6y`], vars: ['x', 'y'],
    F: ([x, y]) => [x * x + y * y + 0.6 * y - 0.16, x * x - y * y + x - 1.6 * y],
    J: ([x, y]) => [[2 * x, 2 * y + 0.6], [2 * x + 1, -2 * y - 1.6]],
    start: [0.6, 0.25], win: [-1.2, 1.2, -1, 0.6],
  },
};

export interface FPRow { k: number; x: Vec; g: Vec; diff: number }

/**
 * Functional iteration x^(k) = G(x^(k−1)). In the Gauss–Seidel variant each new component is used
 * straight away in the components after it.
 */
export function fixedPoint(sys: NLSystem, x0: Vec, iters: number, gs = false): FPRow[] {
  const G = sys.G!;
  const rows: FPRow[] = [];
  let x = x0.slice();
  for (let k = 0; k < iters; k++) {
    let g: Vec;
    if (!gs) g = G(x);
    else {
      g = x.slice();
      for (let i = 0; i < x.length; i++) g[i] = G(g)[i];
    }
    const diff = normInf(g.map((v, i) => v - x[i]));
    rows.push({ k, x: x.slice(), g, diff });
    x = g;
    if (!x.every(Number.isFinite)) break;
  }
  return rows;
}

export interface NewtonRow { k: number; x: Vec; F: Vec; J: Mat; h: Vec | null; next: Vec | null; diff: number | null }

/** Newton's method: solve J(x) h = −F(x), then x ← x + h. */
export function newtonSystem(sys: NLSystem, x0: Vec, iters: number, frozenJ = false): NewtonRow[] {
  const rows: NewtonRow[] = [];
  let x = x0.slice();
  const J0 = sys.J(x0);
  for (let k = 0; k < iters; k++) {
    const F = sys.F(x);
    const J = frozenJ ? J0 : sys.J(x);
    const g = gauss(J, F.map((v) => -v), { pivot: 'partial' });
    if (!g.x) { rows.push({ k, x, F, J, h: null, next: null, diff: null }); break; }
    const next = x.map((v, i) => v + g.x![i]);
    rows.push({ k, x: x.slice(), F, J, h: g.x, next, diff: normInf(g.x) });
    x = next;
    if (!x.every(Number.isFinite)) break;
  }
  return rows;
}
