// Lecture 2.1: Jacobi, Gauss–Seidel and SOR, their iteration matrices, diagonal dominance and the
// spectral-radius test for convergence.
import { type Mat, type Vec, eye, matMul, matVec, zeros, forwardSub } from './linalg';

export type Method = 'jacobi' | 'gs' | 'sor';

export interface IterRow {
  k: number;
  x: Vec;
  /** absolute relative approximate error of each unknown, in % (Infinity when the new value is 0) */
  err: number[];
  maxErr: number;
}

/** |(new − old)/new| × 100, the notes' stopping measure. */
export const relErr = (xNew: number, xOld: number): number => (xNew === 0 ? (xOld === 0 ? 0 : Infinity) : Math.abs((xNew - xOld) / xNew) * 100);

/** One sweep of the chosen method. Gauss–Seidel and SOR use each new value as soon as it exists. */
export function sweep(A: Mat, b: Vec, x: Vec, method: Method, omega = 1): Vec {
  const n = A.length;
  const out = x.slice();
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < n; j++) if (j !== i) s -= A[i][j] * (method === 'jacobi' ? x[j] : out[j]);
    const gs = s / A[i][i];
    out[i] = method === 'sor' ? omega * gs + (1 - omega) * x[i] : gs;
  }
  return out;
}

/** Run up to maxIter sweeps from x0; stop early when every error is below tol (in %). */
export function iterate(A: Mat, b: Vec, x0: Vec, method: Method, opt: { maxIter?: number; tol?: number; omega?: number } = {}): IterRow[] {
  const { maxIter = 25, tol = 0, omega = 1 } = opt;
  const rows: IterRow[] = [{ k: 0, x: x0.slice(), err: x0.map(() => NaN), maxErr: NaN }];
  let x = x0.slice();
  for (let k = 1; k <= maxIter; k++) {
    const nx = sweep(A, b, x, method, omega);
    const err = nx.map((v, i) => relErr(v, x[i]));
    const maxErr = Math.max(...err);
    rows.push({ k, x: nx, err, maxErr });
    x = nx;
    if (!Number.isFinite(maxErr) && nx.some((v) => !Number.isFinite(v))) break;
    if (tol > 0 && maxErr < tol) break;
    if (nx.some((v) => Math.abs(v) > 1e15)) break;
  }
  return rows;
}

/** Sweeps needed to bring the largest error below tol %, or null if it never does within cap. */
export function sweepsToConverge(A: Mat, b: Vec, x0: Vec, method: Method, tol = 0.05, omega = 1, cap = 500): number | null {
  let x = x0.slice();
  for (let k = 1; k <= cap; k++) {
    const nx = sweep(A, b, x, method, omega);
    const err = Math.max(...nx.map((v, i) => relErr(v, x[i])));
    if (nx.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e12)) return null;
    x = nx;
    if (err < tol) return k;
  }
  return null;
}

// ------------------------------------------------------------------------------------------ matrix form

/** A = L + D + U (strictly lower, diagonal, strictly upper). */
export function split(A: Mat): { L: Mat; D: Mat; U: Mat } {
  const n = A.length;
  const L = zeros(n), D = zeros(n), U = zeros(n);
  A.forEach((row, i) => row.forEach((v, j) => ((i > j ? L : i === j ? D : U)[i][j] = v)));
  return { L, D, U };
}

/** Inverse of a lower triangular matrix by forward substitution on each column of I. */
function lowerInverse(M: Mat): Mat {
  const n = M.length;
  const cols = eye(n).map((e) => forwardSub(M, e));
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
}

/** The iteration matrix T and vector c of x^(k) = T x^(k−1) + c. */
export function iterationMatrix(A: Mat, b: Vec, method: Method, omega = 1): { T: Mat; c: Vec } {
  const { L, D, U } = split(A);
  if (method === 'jacobi') {
    const T = A.map((row, i) => row.map((v, j) => (i === j ? 0 : -v / A[i][i])));
    return { T, c: b.map((v, i) => v / A[i][i]) };
  }
  const w = method === 'gs' ? 1 : omega;
  // (D + ωL) x^(k) = ((1 − ω)D − ωU) x^(k−1) + ω b
  const left = D.map((row, i) => row.map((v, j) => v + w * L[i][j]));
  const right = D.map((row, i) => row.map((v, j) => (1 - w) * v - w * U[i][j]));
  const inv = lowerInverse(left);
  return { T: matMul(inv, right), c: matVec(inv, b.map((v) => w * v)) };
}

// ------------------------------------------------------------------------------------------ spectral radius

/** Moduli of the eigenvalues of a 1×1, 2×2 or 3×3 matrix from its characteristic polynomial. */
export function eigenModuli(T: Mat): number[] {
  const n = T.length;
  if (n === 1) return [Math.abs(T[0][0])];
  if (n === 2) {
    const tr = T[0][0] + T[1][1], dt = T[0][0] * T[1][1] - T[0][1] * T[1][0];
    const disc = tr * tr - 4 * dt;
    if (disc >= 0) return [Math.abs((tr + Math.sqrt(disc)) / 2), Math.abs((tr - Math.sqrt(disc)) / 2)];
    return [Math.sqrt(dt), Math.sqrt(dt)];
  }
  if (n === 3) {
    const [[a, b, c], [d, e, f], [g, h, i]] = T;
    const tr = a + e + i;
    const m2 = a * e - b * d + a * i - c * g + e * i - f * h;
    const dt = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    // λ³ − tr λ² + m2 λ − dt = 0: one real root by bisection, then the quadratic that is left
    const p = (x: number) => ((x - tr) * x + m2) * x - dt;
    const R = 1 + Math.max(Math.abs(tr), Math.abs(m2), Math.abs(dt));
    let lo = -R, hi = R;
    for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (p(lo) * p(mid) <= 0) hi = mid; else lo = mid; }
    const r1 = (lo + hi) / 2;
    // λ² + (r1 − tr) λ + (m2 + r1(r1 − tr)) = 0
    const B = r1 - tr, C = m2 + r1 * (r1 - tr);
    const disc = B * B - 4 * C;
    const rest = disc >= 0 ? [Math.abs((-B + Math.sqrt(disc)) / 2), Math.abs((-B - Math.sqrt(disc)) / 2)] : [Math.sqrt(Math.max(0, C)), Math.sqrt(Math.max(0, C))];
    return [Math.abs(r1), ...rest];
  }
  // larger: ρ ≈ ‖T^k‖^(1/k) by repeated squaring
  let M = T.map((r) => r.slice());
  let logScale = 0;
  for (let s = 0; s < 10; s++) {
    const nrm = Math.max(...M.map((r) => r.reduce((t, v) => t + Math.abs(v), 0))) || 1e-300;
    M = M.map((r) => r.map((v) => v / nrm));
    logScale = 2 * (logScale + Math.log(nrm));
    M = matMul(M, M);
  }
  const nrm = Math.max(...M.map((r) => r.reduce((t, v) => t + Math.abs(v), 0))) || 1e-300;
  return [Math.exp((logScale + Math.log(nrm)) / 1024)];
}

export const spectralRadius = (T: Mat): number => Math.max(...eigenModuli(T));

// ------------------------------------------------------------------------------------------ diagonal dominance

export interface DDRow { i: number; diag: number; off: number; strict: boolean; ok: boolean }

/** |a_ii| ≥ Σ|a_ij| in every row, and > in at least one (the notes' definition). */
export function diagDominance(A: Mat): { rows: DDRow[]; dominant: boolean } {
  const rows = A.map((row, i) => {
    const diag = Math.abs(row[i]);
    const off = row.reduce((s, v, j) => (j === i ? s : s + Math.abs(v)), 0);
    return { i, diag, off, strict: diag > off, ok: diag >= off };
  });
  return { rows, dominant: rows.every((r) => r.ok) && rows.some((r) => r.strict) };
}
