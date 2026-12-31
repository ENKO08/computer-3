/**
 * Routh–Hurwitz table with the special cases from the notes:
 *  Case II  — a zero only in the first column → replace it by ε (small positive),
 *  Case III — an entire row of zeros → auxiliary polynomial U(s) from the row above, use U'(s),
 *  Case IV  — repeated jω roots (detected from the roots of U(s)).
 */
import { C, abs } from './complex';
import { Poly, trim, roots, groupRoots } from './poly';

export interface RouthRow {
  power: number;
  cells: number[];
  kind: 'given' | 'computed' | 'epsilon' | 'aux-derivative';
}

export interface RouthResult {
  coeffs: Poly;
  rows: RouthRow[];
  firstColumn: number[];
  signChanges: number;
  rhp: number;
  jw: number;
  lhp: number;
  epsilonRows: number[];          // powers where ε replaced a zero
  aux: { power: number; poly: Poly; roots: C[]; repeated: boolean }[];
  verdict: 'stable' | 'marginal' | 'unstable';
  originRoots: number;
  epsilon: number;
  missingCoefficient: boolean;    // a zero/negative coefficient → necessary condition fails
}

export function routh(input: Poly, epsilonRel = 1e-6): RouthResult {
  let p = trim(input);
  if (p[0] < 0) p = p.map((c) => -c);
  // roots at the origin (trailing zero coefficients) are counted separately
  let originRoots = 0;
  while (p.length > 1 && p[p.length - 1] === 0) { p = p.slice(0, -1); originRoots++; }
  const n = p.length - 1;
  const width = Math.floor(n / 2) + 1;
  const scaleAll = Math.max(...p.map(Math.abs));
  const eps = epsilonRel * scaleAll;
  const tol = 1e-10 * scaleAll;
  const rows: RouthRow[] = [];
  const r0 = new Array(width).fill(0), r1 = new Array(width).fill(0);
  for (let i = 0; i <= n; i++) (i % 2 === 0 ? r0 : r1)[Math.floor(i / 2)] = p[i];
  rows.push({ power: n, cells: r0, kind: 'given' });
  if (n >= 1) rows.push({ power: n - 1, cells: r1, kind: 'given' });
  const epsilonRows: number[] = [];
  const aux: RouthResult['aux'] = [];

  const fixRow = (row: RouthRow, above: RouthRow) => {
    const isZeroRow = row.cells.every((c) => Math.abs(c) <= tol);
    if (isZeroRow && row.power >= 0) {
      // Case III: auxiliary polynomial from the row above (powers above.power, above.power-2, ...)
      const ap = above.power;
      const U: number[] = [];
      for (let k = ap; k >= 0; k--) U.push(0);
      above.cells.forEach((c, j) => {
        const pw = ap - 2 * j;
        if (pw >= 0) U[ap - pw] = c;
      });
      const Ut = trim(U);
      const ur = roots(Ut);
      const repeated = groupRoots(ur, 1e-5).some((g) => g.m > 1 && Math.abs(g.r.re) < 1e-6 * Math.max(1, abs(g.r)));
      aux.push({ power: ap, poly: Ut, roots: ur, repeated });
      // derivative coefficients replace the zero row
      const cells = new Array(width).fill(0);
      above.cells.forEach((c, j) => {
        const pw = ap - 2 * j;
        if (pw - 1 >= 0) cells[j] = c * pw;
      });
      row.cells = cells;
      row.kind = 'aux-derivative';
    }
    if (Math.abs(row.cells[0]) <= tol && row.cells.some((c) => Math.abs(c) > tol)) {
      // Case II: zero only in the first column
      row.cells[0] = eps;
      row.kind = 'epsilon';
      epsilonRows.push(row.power);
    } else if (Math.abs(row.cells[0]) <= tol && row.power === 0) {
      row.cells[0] = eps;
      row.kind = 'epsilon';
      epsilonRows.push(row.power);
    }
  };

  if (n >= 1) fixRow(rows[1], rows[0]);
  for (let pw = n - 2; pw >= 0; pw--) {
    const a = rows[rows.length - 2], b = rows[rows.length - 1];
    const cells = new Array(width).fill(0);
    for (let j = 0; j < width - 1; j++) {
      cells[j] = (b.cells[0] * a.cells[j + 1] - a.cells[0] * b.cells[j + 1]) / b.cells[0];
      if (Math.abs(cells[j]) < 1e-13 * scaleAll) cells[j] = 0;
    }
    const row: RouthRow = { power: pw, cells, kind: 'computed' };
    fixRow(row, b);
    rows.push(row);
  }

  const firstColumn = rows.map((r) => r.cells[0]);
  let signChanges = 0;
  for (let i = 1; i < firstColumn.length; i++) if (Math.sign(firstColumn[i]) !== Math.sign(firstColumn[i - 1])) signChanges++;

  // Distribution of the n non-origin roots
  let jw = 0;
  let repeatedJw = false;
  for (const a of aux) {
    jw += a.roots.filter((r) => Math.abs(r.re) <= 1e-6 * Math.max(1, abs(r))).length;
    if (a.repeated) repeatedJw = true;
  }
  // An ε that stays in the first column at s^0 means a root at the origin – handled by originRoots.
  const rhp = signChanges;
  const lhp = n - rhp - jw;
  const totalJw = jw + originRoots;
  const missingCoefficient = p.some((c) => c <= 0) || originRoots > 0;
  let verdict: RouthResult['verdict'] = 'stable';
  if (rhp > 0 || repeatedJw || originRoots > 1) verdict = 'unstable';
  else if (totalJw > 0) verdict = 'marginal';
  return {
    coeffs: input, rows, firstColumn, signChanges, rhp, jw: totalJw, lhp, epsilonRows, aux, verdict,
    originRoots, epsilon: eps, missingCoefficient,
  };
}

/** The polynomial with reciprocal roots (coefficients reversed): Phillips' method for Case II. */
export const reversed = (p: Poly) => trim(p).slice().reverse();

/**
 * Stable gain intervals for a characteristic polynomial affine in K: P(s;K) = A(s) + K·B(s).
 * Found by scanning the number of right-half-plane roots and refining each transition.
 */
export function stableKIntervals(A: Poly, B: Poly, kMin: number, kMax: number, samples = 600): [number, number][] {
  const count = (K: number) => {
    const P = addK(A, B, K);
    const rs = roots(P);
    return rs.filter((r) => r.re > -1e-9 * Math.max(1, abs(r))).length;
  };
  const ks: number[] = [];
  for (let i = 0; i <= samples; i++) ks.push(kMin + ((kMax - kMin) * i) / samples);
  const stable = ks.map((k) => count(k) === 0);
  const out: [number, number][] = [];
  let start: number | null = null;
  const refine = (a: number, b: number, sa: boolean) => {
    for (let i = 0; i < 50; i++) {
      const m = (a + b) / 2;
      if ((count(m) === 0) === sa) a = m; else b = m;
    }
    return (a + b) / 2;
  };
  for (let i = 0; i < ks.length; i++) {
    if (stable[i] && start === null) start = i === 0 ? ks[0] : refine(ks[i - 1], ks[i], false);
    if (!stable[i] && start !== null) {
      out.push([start, refine(ks[i - 1], ks[i], true)]);
      start = null;
    }
  }
  if (start !== null) out.push([start, kMax]);
  return out;
}

export function addK(A: Poly, B: Poly, K: number): Poly {
  const n = Math.max(A.length, B.length);
  const a = new Array(n - A.length).fill(0).concat(A);
  const b = new Array(n - B.length).fill(0).concat(B);
  return trim(a.map((x, i) => x + K * b[i]));
}
