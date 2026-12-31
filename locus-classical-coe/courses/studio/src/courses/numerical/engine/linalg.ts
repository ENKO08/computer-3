// MATH 351 linear algebra engine: Gaussian elimination (naive, partial and complete pivoting, with
// optional chopping to k significant digits, exactly as the notes do by hand), back and forward
// substitution, Doolittle LU, inverses, determinants, elimination in matrix form (P, M, Q),
// Cholesky and tridiagonal factorisations. Pure functions; every step is recorded for the widgets.

export type Mat = number[][];
export type Vec = number[];

export const clone = (A: Mat): Mat => A.map((r) => r.slice());
export const zeros = (n: number, m = n): Mat => Array.from({ length: n }, () => new Array<number>(m).fill(0));
export const eye = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const matVec = (A: Mat, x: Vec): Vec => A.map((r) => r.reduce((s, a, j) => s + a * x[j], 0));
export const matMul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, a, k) => s + a * B[k][j], 0)));
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));
export const normInf = (x: Vec): number => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/** The power of ten of the leading digit, robust to 1000 = 10^2.9999… in floating point. */
function lead(x: number): number {
  let e = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  if (Math.abs(x) >= 10 ** (e + 1)) e++;
  if (Math.abs(x) < 10 ** e) e--;
  return e;
}

/** Keep k significant digits by chopping (cutting off, toward zero), as in the notes' Examples 2–4. */
export function chop(x: number, k: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const p = 10 ** (k - 1 - lead(x));
  // the tiny factor stops 8.501 × 10^4 = 85009.999… from losing a digit it really has
  const v = Math.trunc(x * p * (1 + 1e-12)) / p;
  return Number(v.toPrecision(k));
}

/** Round to k significant digits (for comparison with chopping). */
export const roundSig = (x: number, k: number): number => (!Number.isFinite(x) || x === 0 ? x : Number(x.toPrecision(k)));

export type Arith = { digits?: number; mode?: 'chop' | 'round' };
const arith = (o: Arith) => (o.digits ? (o.mode === 'round' ? (x: number) => roundSig(x, o.digits!) : (x: number) => chop(x, o.digits!)) : (x: number) => x);

// ------------------------------------------------------------------------------------------ elimination

export type Pivot = 'none' | 'partial' | 'complete';

export interface ElimStep {
  kind: 'start' | 'scan' | 'swap' | 'row' | 'zero' | 'forward-done' | 'back' | 'done';
  /** elimination step (pivot column), counted from 0 */
  k: number;
  /** row changed or solved */
  i?: number;
  /** row swapped with k */
  p?: number;
  /** multiplier a_ik / a_kk */
  m?: number;
  /** the candidates |a_ik| looked at when pivoting */
  cand?: number[];
  A: Mat;
  b: Vec;
  /** unknowns found so far in back substitution (null = not yet) */
  x?: (number | null)[];
  note: string;
}

export interface ElimResult {
  steps: ElimStep[];
  U: Mat;
  c: Vec;
  x: Vec | null;
  /** multipliers below the diagonal, ones on it (the L of A = LU when no rows were swapped) */
  L: Mat;
  swaps: number;
  /** perm[i] = original row now in position i */
  perm: number[];
  det: number | null;
  failed: null | { k: number; reason: string };
}

const f = (v: number) => String(Number(v.toPrecision(6)));

/** Gaussian elimination with back substitution. pivot: none (naive) or partial; digits: chop/round every result. */
export function gauss(A0: Mat, b0: Vec, opt: { pivot?: 'none' | 'partial' } & Arith = {}): ElimResult {
  const r = arith(opt);
  const n = A0.length;
  const A = clone(A0).map((row) => row.map(r));
  const b = b0.map(r);
  const L = eye(n);
  const perm = Array.from({ length: n }, (_, i) => i);
  const steps: ElimStep[] = [{ kind: 'start', k: 0, A: clone(A), b: b.slice(), note: `${n} equations, so ${n - 1} steps of forward elimination, then back substitution.` }];
  let swaps = 0;
  let failed: ElimResult['failed'] = null;

  for (let k = 0; k < n - 1 && !failed; k++) {
    if (opt.pivot === 'partial') {
      const cand = A.slice(k).map((row) => Math.abs(row[k]));
      let p = k;
      for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      steps.push({ kind: 'scan', k, p, cand, A: clone(A), b: b.slice(), note: `Step ${k + 1}: the largest of ${cand.map(f).join(', ')} is ${f(cand[p - k])}, in row ${p + 1}.` });
      if (p !== k) {
        [A[k], A[p]] = [A[p], A[k]];
        [b[k], b[p]] = [b[p], b[k]];
        [perm[k], perm[p]] = [perm[p], perm[k]];
        for (let j = 0; j < k; j++) [L[k][j], L[p][j]] = [L[p][j], L[k][j]];
        swaps++;
        steps.push({ kind: 'swap', k, p, A: clone(A), b: b.slice(), note: `Switch rows ${k + 1} and ${p + 1}, so the pivot is ${f(A[k][k])}.` });
      }
    }
    if (A[k][k] === 0) {
      failed = { k, reason: `The pivot a${k + 1}${k + 1} is 0, so step ${k + 1} would divide by zero.` };
      steps.push({ kind: 'zero', k, A: clone(A), b: b.slice(), note: failed.reason + (opt.pivot === 'partial' ? ' Every candidate in the column is 0: the matrix is singular.' : ' Naive elimination cannot go on.') });
      break;
    }
    for (let i = k + 1; i < n; i++) {
      const m = r(A[i][k] / A[k][k]);
      L[i][k] = m;
      for (let j = k; j < n; j++) A[i][j] = j === k ? 0 : r(A[i][j] - r(m * A[k][j]));
      b[i] = r(b[i] - r(m * b[k]));
      steps.push({ kind: 'row', k, i, m, A: clone(A), b: b.slice(), note: `Row ${i + 1} − (${f(m)}) × Row ${k + 1}. The multiplier is a${i + 1}${k + 1}/a${k + 1}${k + 1} = ${f(m)}.` });
    }
  }
  if (!failed && A[n - 1][n - 1] === 0) {
    failed = { k: n - 1, reason: `The last pivot a${n}${n} is 0: back substitution would divide by zero (the matrix is singular).` };
    steps.push({ kind: 'zero', k: n - 1, A: clone(A), b: b.slice(), note: failed.reason });
  }
  let x: Vec | null = null;
  if (!failed) {
    steps.push({ kind: 'forward-done', k: n - 1, A: clone(A), b: b.slice(), note: 'Forward elimination is finished: the matrix is upper triangular.' });
    const xs: (number | null)[] = new Array(n).fill(null);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let j = i + 1; j < n; j++) s = r(s - r(A[i][j] * (xs[j] as number)));
      xs[i] = r(s / A[i][i]);
      steps.push({ kind: 'back', k: n - 1, i, A: clone(A), b: b.slice(), x: xs.slice(), note: `x${i + 1} = ${i === n - 1 ? `${f(b[i])} / ${f(A[i][i])}` : `(${f(b[i])} − known terms) / ${f(A[i][i])}`} = ${f(xs[i] as number)}.` });
    }
    x = xs as number[];
    steps.push({ kind: 'done', k: n - 1, A: clone(A), b: b.slice(), x: xs.slice(), note: `Solution: ${x.map((v, i) => `x${i + 1} = ${f(v)}`).join(', ')}.` });
  }
  const diag = A.reduce((p, row, i) => p * row[i], 1);
  return { steps, U: A, c: b, x, L, swaps, perm, det: failed && failed.k < n - 1 ? null : (swaps % 2 ? -1 : 1) * diag, failed };
}

/** Back substitution on an upper triangular system. */
export function backSub(U: Mat, c: Vec, o: Arith = {}): Vec {
  const r = arith(o);
  const n = U.length;
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = c[i];
    for (let j = i + 1; j < n; j++) s = r(s - r(U[i][j] * x[j]));
    x[i] = r(s / U[i][i]);
  }
  return x;
}

/** Forward substitution on a lower triangular system. */
export function forwardSub(L: Mat, b: Vec): Vec {
  const n = L.length;
  const z = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= L[i][j] * z[j];
    z[i] = s / L[i][i];
  }
  return z;
}

/** Determinant by forward elimination (Theorems 1–3 of Lecture 1.2): product of pivots, sign flipped per swap. */
export function det(A: Mat): number {
  const g = gauss(A, new Array(A.length).fill(0), { pivot: 'partial' });
  return g.det ?? 0;
}

// ------------------------------------------------------------------------------------------ LU

export interface LUResult { L: Mat; U: Mat; ok: boolean; failedAt: number | null; history: { k: number; A: Mat; L: Mat }[] }

/** Doolittle LU (ones on L's diagonal) from naive elimination: U is the eliminated matrix, L holds the multipliers. */
export function luDoolittle(A0: Mat): LUResult {
  const n = A0.length;
  const U = clone(A0);
  const L = eye(n);
  const history: LUResult['history'] = [{ k: -1, A: clone(U), L: clone(L) }];
  for (let k = 0; k < n - 1; k++) {
    if (U[k][k] === 0) return { L, U, ok: false, failedAt: k, history };
    for (let i = k + 1; i < n; i++) {
      const m = U[i][k] / U[k][k];
      L[i][k] = m;
      for (let j = k; j < n; j++) U[i][j] = j === k ? 0 : U[i][j] - m * U[k][j];
    }
    history.push({ k, A: clone(U), L: clone(L) });
  }
  return { L, U, ok: U[n - 1][n - 1] !== 0, failedAt: U[n - 1][n - 1] === 0 ? n - 1 : null, history };
}

/** Solve Ax = b given A = LU: Lz = b by forward substitution, then Ux = z by back substitution. */
export function luSolve(L: Mat, U: Mat, b: Vec): { z: Vec; x: Vec } {
  const z = forwardSub(L, b);
  return { z, x: backSub(U, z) };
}

/** The inverse, one column at a time: A b_j = e_j, each solved with the same L and U. */
export function inverseLU(A: Mat): { L: Mat; U: Mat; cols: { e: Vec; z: Vec; x: Vec }[]; inv: Mat } | null {
  const lu = luDoolittle(A);
  if (!lu.ok) return null;
  const n = A.length;
  const cols = Array.from({ length: n }, (_, j) => {
    const e = eye(n)[j];
    const { z, x } = luSolve(lu.L, lu.U, e);
    return { e, z, x };
  });
  const inv = Array.from({ length: n }, (_, i) => cols.map((c) => c.x[i]));
  return { L: lu.L, U: lu.U, cols, inv };
}

// ------------------------------------------------------------------------------------------ matrix form

export interface MatrixFormStep { k: number; P: Mat; Q: Mat | null; M: Mat; before: Mat; pivoted: Mat; after: Mat; bBefore: Vec; bAfter: Vec; pivotAt: [number, number] }

/**
 * Elimination written as matrices (Lecture 1.3, §1.2): A^(k) = M_k P_k A^(k−1) Q_k. Partial pivoting
 * uses row swaps P only; complete pivoting also swaps columns with Q, which reorders the unknowns.
 */
export function matrixForm(A0: Mat, b0: Vec, pivot: 'partial' | 'complete') {
  const n = A0.length;
  let A = clone(A0);
  let b = b0.slice();
  const order = Array.from({ length: n }, (_, j) => j); // unknown in each column
  const steps: MatrixFormStep[] = [];
  let r = 0, s = 0;
  for (let k = 0; k < n - 1; k++) {
    let pi = k, pj = k;
    for (let i = k; i < n; i++)
      for (let j = pivot === 'complete' ? k : k; j < (pivot === 'complete' ? n : k + 1); j++)
        if (Math.abs(A[i][j]) > Math.abs(A[pi][pj]) + 1e-15) { pi = i; pj = j; }
    const P = eye(n);
    if (pi !== k) { [P[k], P[pi]] = [P[pi], P[k]]; r++; }
    let Q: Mat | null = null;
    if (pivot === 'complete') {
      Q = eye(n);
      if (pj !== k) { for (const row of Q) [row[k], row[pj]] = [row[pj], row[k]]; s++; [order[k], order[pj]] = [order[pj], order[k]]; }
    }
    const before = clone(A), bBefore = b.slice();
    A = matMul(P, A);
    if (Q) A = matMul(A, Q);
    b = matVec(P, b);
    const pivoted = clone(A);
    const M = eye(n);
    for (let i = k + 1; i < n; i++) M[i][k] = -A[i][k] / A[k][k];
    A = matMul(M, A);
    for (let i = k + 1; i < n; i++) A[i][k] = 0;
    b = matVec(M, b);
    steps.push({ k, P, Q, M, before, pivoted, after: clone(A), bBefore, bAfter: b.slice(), pivotAt: [pi, pj] });
  }
  const y = backSub(A, b);
  const x = new Array<number>(n).fill(0);
  order.forEach((orig, col) => (x[orig] = y[col]));
  const detU = A.reduce((p, row, i) => p * row[i], 1);
  return { steps, U: A, bBar: b, y, x, order, r, s, det: (-1) ** (r + s) * detU };
}

// ------------------------------------------------------------------------------------------ Cholesky

export interface CholStep { k: number; i: number; value: number; formula: string; ok: boolean }

/** Cholesky A = H Hᵀ, row by row (the notes' algorithm). Stops if a diagonal square would not be positive. */
export function cholesky(A: Mat): { H: Mat; steps: CholStep[]; ok: boolean; symmetric: boolean } {
  const n = A.length;
  const H = zeros(n);
  const steps: CholStep[] = [];
  const symmetric = A.every((row, i) => row.every((v, j) => Math.abs(v - A[j][i]) < 1e-12));
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < k; i++) {
      let s = A[k][i];
      for (let j = 0; j < i; j++) s -= H[i][j] * H[k][j];
      H[k][i] = s / H[i][i];
      steps.push({ k, i, value: H[k][i], formula: `h${k + 1}${i + 1} = (a${k + 1}${i + 1}${i ? ` − Σ h${i + 1}j·h${k + 1}j` : ''}) / h${i + 1}${i + 1}`, ok: true });
    }
    let d = A[k][k];
    for (let j = 0; j < k; j++) d -= H[k][j] ** 2;
    if (!(d > 0)) {
      steps.push({ k, i: k, value: d, formula: `h${k + 1}${k + 1}² = a${k + 1}${k + 1}${k ? ' − Σ h' + (k + 1) + 'j²' : ''} = ${f(d)} ≤ 0`, ok: false });
      return { H, steps, ok: false, symmetric };
    }
    H[k][k] = Math.sqrt(d);
    steps.push({ k, i: k, value: H[k][k], formula: `h${k + 1}${k + 1} = √(a${k + 1}${k + 1}${k ? ` − Σ h${k + 1}j²` : ''}) = √${f(d)}`, ok: true });
  }
  return { H, steps, ok: true, symmetric };
}

/** Solve Ax = b with A = HHᵀ: Hy = b, then Hᵀx = y. */
export function choleskySolve(H: Mat, b: Vec): { y: Vec; x: Vec } {
  const y = forwardSub(H, b);
  return { y, x: backSub(transpose(H), y) };
}

// ------------------------------------------------------------------------------------------ tridiagonal

/**
 * T has diagonal a1..an, superdiagonal b1..b(n−1) and subdiagonal c2..cn (the notes' names; c[0] unused).
 * T = LU with L unit lower bidiagonal (l2..ln) and U upper bidiagonal (u1..un, superdiagonal b).
 */
export function tridiagLU(a: Vec, b: Vec, c: Vec): { l: Vec; u: Vec; ok: boolean } {
  const n = a.length;
  const u = new Array<number>(n).fill(0);
  const l = new Array<number>(n).fill(0);
  u[0] = a[0];
  for (let i = 1; i < n; i++) {
    if (u[i - 1] === 0) return { l, u, ok: false };
    l[i] = c[i] / u[i - 1];
    u[i] = a[i] - l[i] * b[i - 1];
  }
  return { l, u, ok: u.every((v) => v !== 0) };
}

export function tridiagSolve(a: Vec, b: Vec, c: Vec, rhs: Vec): { l: Vec; u: Vec; y: Vec; x: Vec } {
  const { l, u } = tridiagLU(a, b, c);
  const n = a.length;
  const y = new Array<number>(n).fill(0);
  y[0] = rhs[0];
  for (let i = 1; i < n; i++) y[i] = rhs[i] - l[i] * y[i - 1];
  const x = new Array<number>(n).fill(0);
  x[n - 1] = y[n - 1] / u[n - 1];
  for (let i = n - 2; i >= 0; i--) x[i] = (y[i] - b[i] * x[i + 1]) / u[i];
  return { l, u, y, x };
}

export const tridiagToMat = (a: Vec, b: Vec, c: Vec): Mat => a.map((_, i) => a.map((_, j) => (i === j ? a[i] : j === i + 1 ? b[i] : j === i - 1 ? c[i] : 0)));

// ------------------------------------------------------------------------------------------ operation counts

/** Rough operation counts from Lecture 1.3 (leading terms). */
export const cost = {
  gaussSolve: (n: number) => n ** 3 / 3 + n ** 2 / 2,
  luSolve: (n: number) => n ** 3 / 3 + n ** 2,
  luInverse: (n: number) => (4 * n ** 3) / 3,
  gaussInverse: (n: number) => n ** 4 / 3 + n ** 3 / 2,
  tridiag: (n: number) => 4 * n - 4,
};
