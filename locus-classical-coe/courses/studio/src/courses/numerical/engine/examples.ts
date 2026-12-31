// The linear systems used in the notes (and a few for practice), shared by widgets, lessons and tests.
import type { Mat, Vec } from './linalg';

export interface LinSys { id: string; label: string; A: Mat; b: Vec; exact?: Vec; digits?: number }

export const SYS: Record<string, LinSys> = {
  rocket: { id: 'rocket', label: 'Example 1 · rocket velocity (1.1)', A: [[25, 5, 1], [64, 8, 1], [144, 12, 1]], b: [106.8, 177.2, 279.2] },
  ex2: { id: 'ex2', label: 'Examples 2–4 · exact solution 1, 1, 1', A: [[20, 15, 10], [-3, -2.249, 7], [5, 1, 3]], b: [45, 1.751, 9], exact: [1, 1, 1] },
  div0: { id: 'div0', label: 'Zero pivot at step 1 (1.1)', A: [[0, 5, 6], [4, 5, 7], [9, 2, 3]], b: [11, 16, 15] },
  div0b: { id: 'div0b', label: 'Zero pivot at step 2 (1.1)', A: [[5, 6, 7], [10, 12, 3], [20, 17, 19]], b: [18, 25, 56], exact: [1, 1, 1] },
  det6: { id: 'det6', label: 'Example 6 · determinant by pivoting (1.2)', A: [[10, -7, 0], [-3, 2.099, 6], [5, -1, 5]], b: [7, 3.901, 6], exact: [0, -1, 1] },
  mid3: { id: 'mid3', label: 'Midsem style · 3-digit chopping', A: [[3.03, -12.1, 22], [-3.03, 12.1, -7], [6.11, -14.2, 28]], b: [-127, 128, -147], digits: 3 },
  lu3: { id: 'lu3', label: 'Example 3 of 1.3 · zero in the corner', A: [[0, 1, 1], [1, 2, 3], [1, 1, 1]], b: [2, 6, 3], exact: [1, 1, 1] },
  mrhs: { id: 'mrhs', label: 'Multiple right-hand sides (1.4)', A: [[1, 2, 4], [4, 5, 6], [7, 8, 9]], b: [1, 3, 5] },
  chol: { id: 'chol', label: 'Cholesky example (1.4)', A: [[1, 1, 1], [1, 5, 5], [1, 5, 14]], b: [3, 11, 20], exact: [1, 1, 1] },
  spd: { id: 'spd', label: 'Another positive definite matrix', A: [[4, 2, -2], [2, 10, 2], [-2, 2, 6]], b: [4, 14, 6], exact: [1, 1, 1] },
  notspd: { id: 'notspd', label: 'Symmetric but not positive definite', A: [[1, 2, 3], [2, 1, 4], [3, 4, 1]], b: [6, 7, 8], exact: [1, 1, 1] },
  inv3: { id: 'inv3', label: 'Midsem style · inverse of a 3 × 3', A: [[3, 4, 1], [1, 1, 1], [9, 3, 9]], b: [8, 3, 21], exact: [1, 1, 1] },
  dd: { id: 'dd', label: 'Diagonally dominant (2.1, Example 2)', A: [[12, 3, -5], [1, 5, 3], [3, 7, 13]], b: [1, 28, 76], exact: [1, 3, 4] },
  ddswap: { id: 'ddswap', label: 'Same system, rows 1 and 3 swapped (2.1, Example 3)', A: [[3, 7, 13], [1, 5, 3], [12, 3, -5]], b: [76, 28, 1], exact: [1, 3, 4] },
  five: { id: 'five', label: '5, 1, 1 system (2.1, matrix form)', A: [[5, 1, 1], [1, 5, 1], [1, 1, 5]], b: [7, 7, 7], exact: [1, 1, 1] },
  two: { id: 'two', label: '2 × 2 system (2.1, Examples 4 and SOR)', A: [[4, 2], [1, 1]], b: [1, 2], exact: [-1.5, 3.5] },
  lu4: { id: 'lu4', label: 'A 4 × 4 practice system', A: [[4, -1, 0, 1], [-1, 4, -1, 0], [0, -1, 4, -1], [1, 0, -1, 4]], b: [4, 2, 2, 4], exact: [1, 1, 1, 1] },
};

/** Exact solutions computed once, for the systems that do not list one. */
export const pick = (ids: string[]) => ids.map((id) => ({ v: id, label: SYS[id].label }));
