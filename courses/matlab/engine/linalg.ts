// Linear algebra: solving, inverse, determinant, eigenvalues (balanced Hessenberg QR, as in
// EISPACK's hqr), the matrix exponential (Pade with scaling and squaring), roots and poly.
import { type Mat, err, mat, tidy } from './values';

let warnHook: (msg: string) => void = () => {};
export const setWarnHook = (f: (msg: string) => void) => { warnHook = f; };
export const warn = (msg: string) => warnHook(msg);

/** A \ B for numeric arrays (complex allowed). Square: LU with partial pivoting; otherwise least squares. */
export function solve(A: Mat, B: Mat): Mat {
  const n = A.r, m = A.c, k = B.c;
  if (n !== B.r) return err('Matrix dimensions must agree.', 'mldivide');
  if (n !== m) return lstsq(A, B);
  const ar = Float64Array.from(A.re), ai = A.im ? Float64Array.from(A.im) : new Float64Array(n * n);
  const br = Float64Array.from(B.re), bi = B.im ? Float64Array.from(B.im) : new Float64Array(n * k);
  const at = (i: number, j: number) => i + j * n;
  let maxPiv = 0, minPiv = Infinity, singular = false;
  for (let c = 0; c < n; c++) {
    let p = c, best = -1;
    for (let i = c; i < n; i++) { const v = Math.hypot(ar[at(i, c)], ai[at(i, c)]); if (v > best) { best = v; p = i; } }
    if (best === 0) { singular = true; continue; }
    maxPiv = Math.max(maxPiv, best); minPiv = Math.min(minPiv, best);
    if (p !== c) {
      for (let j = 0; j < n; j++) { swap(ar, at(p, j), at(c, j)); swap(ai, at(p, j), at(c, j)); }
      for (let j = 0; j < k; j++) { swap(br, p + j * n, c + j * n); swap(bi, p + j * n, c + j * n); }
    }
    const pr = ar[at(c, c)], pi = ai[at(c, c)], d = pr * pr + pi * pi;
    for (let i = c + 1; i < n; i++) {
      const xr = ar[at(i, c)], xi = ai[at(i, c)];
      if (xr === 0 && xi === 0) continue;
      const fr = (xr * pr + xi * pi) / d, fi = (xi * pr - xr * pi) / d;
      for (let j = c + 1; j < n; j++) {
        const yr = ar[at(c, j)], yi = ai[at(c, j)];
        ar[at(i, j)] -= fr * yr - fi * yi;
        ai[at(i, j)] -= fr * yi + fi * yr;
      }
      for (let j = 0; j < k; j++) {
        const yr = br[c + j * n], yi = bi[c + j * n];
        br[i + j * n] -= fr * yr - fi * yi;
        bi[i + j * n] -= fr * yi + fi * yr;
      }
      ar[at(i, c)] = 0; ai[at(i, c)] = 0;
    }
  }
  if (singular) warn('Matrix is singular to working precision.');
  else if (n > 1 && minPiv / maxPiv < 1e-15) warn(`Matrix is close to singular or badly scaled. Results may be inaccurate. RCOND = ${(minPiv / maxPiv).toExponential(6)}.`);
  const xr = new Float64Array(n * k), xi = new Float64Array(n * k);
  for (let j = 0; j < k; j++) for (let i = n - 1; i >= 0; i--) {
    let sr = br[i + j * n], si = bi[i + j * n];
    for (let q = i + 1; q < n; q++) {
      const a1 = ar[at(i, q)], a2 = ai[at(i, q)], x1 = xr[q + j * n], x2 = xi[q + j * n];
      sr -= a1 * x1 - a2 * x2; si -= a1 * x2 + a2 * x1;
    }
    const pr = ar[at(i, i)], pi = ai[at(i, i)], d = pr * pr + pi * pi;
    if (d === 0) { xr[i + j * n] = sr === 0 ? NaN : sr / 0; xi[i + j * n] = si === 0 ? 0 : si / 0; }
    else { xr[i + j * n] = (sr * pr + si * pi) / d; xi[i + j * n] = (si * pr - sr * pi) / d; }
  }
  const out = mat(n, k, xr, xi);
  return tidy(out);
}
function swap(a: Float64Array, i: number, j: number) { const t = a[i]; a[i] = a[j]; a[j] = t; }

/** least squares through the normal equations (A'A) x = A'b; minimum norm when underdetermined */
function lstsq(A: Mat, B: Mat): Mat {
  const At = ctrans(A);
  if (A.r >= A.c) return solve(mul(At, A), mul(At, B));
  return mul(At, solve(mul(A, At), B));
}
function ctrans(a: Mat): Mat {
  const out = mat(a.c, a.r);
  if (a.im) out.im = new Float64Array(a.re.length);
  for (let i = 0; i < a.r; i++) for (let j = 0; j < a.c; j++) {
    out.re[j + i * a.c] = a.re[i + j * a.r];
    if (a.im) out.im![j + i * a.c] = -a.im[i + j * a.r];
  }
  return out;
}
function mul(a: Mat, b: Mat): Mat {
  const out = mat(a.r, b.c);
  const cx = !!(a.im || b.im);
  if (cx) out.im = new Float64Array(a.r * b.c);
  for (let j = 0; j < b.c; j++) for (let q = 0; q < a.c; q++) {
    const br = b.re[q + j * b.r], bi = b.im ? b.im[q + j * b.r] : 0;
    for (let i = 0; i < a.r; i++) {
      const ar = a.re[i + q * a.r], ai = a.im ? a.im[i + q * a.r] : 0;
      out.re[i + j * a.r] += ar * br - ai * bi;
      if (cx) out.im![i + j * a.r] += ar * bi + ai * br;
    }
  }
  return out;
}

export function det(A: Mat): [number, number] {
  const n = A.r;
  if (n !== A.c) return err('Matrix must be square.', 'det');
  if (n === 0) return [1, 0];
  const ar = Float64Array.from(A.re), ai = A.im ? Float64Array.from(A.im) : new Float64Array(n * n);
  let dr = 1, di = 0;
  for (let c = 0; c < n; c++) {
    let p = c, best = -1;
    for (let i = c; i < n; i++) { const v = Math.hypot(ar[i + c * n], ai[i + c * n]); if (v > best) { best = v; p = i; } }
    if (best === 0) return [0, 0];
    if (p !== c) { for (let j = 0; j < n; j++) { swap(ar, p + j * n, c + j * n); swap(ai, p + j * n, c + j * n); } dr = -dr; di = -di; }
    const pr = ar[c + c * n], pi = ai[c + c * n], d = pr * pr + pi * pi;
    const t = dr * pr - di * pi; di = dr * pi + di * pr; dr = t;
    for (let i = c + 1; i < n; i++) {
      const xr = ar[i + c * n], xi = ai[i + c * n];
      const fr = (xr * pr + xi * pi) / d, fi = (xi * pr - xr * pi) / d;
      for (let j = c + 1; j < n; j++) {
        const yr = ar[c + j * n], yi = ai[c + j * n];
        ar[i + j * n] -= fr * yr - fi * yi;
        ai[i + j * n] -= fr * yi + fi * yr;
      }
    }
  }
  return [dr, di];
}

// ---- real matrices as arrays of rows ----
export type RM = number[][];
export const zerosRM = (n: number, m = n): RM => Array.from({ length: n }, () => new Array(m).fill(0));
export const eyeRM = (n: number): RM => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export function mulRM(a: RM, b: RM): RM {
  const n = a.length, m = b[0]?.length ?? 0, q = b.length;
  const out = zerosRM(n, m);
  for (let i = 0; i < n; i++) for (let k = 0; k < q; k++) { const x = a[i][k]; if (x) for (let j = 0; j < m; j++) out[i][j] += x * b[k][j]; }
  return out;
}
export function toRM(m: Mat): RM {
  return Array.from({ length: m.r }, (_, i) => Array.from({ length: m.c }, (_, j) => m.re[i + j * m.r]));
}
export function fromRM(a: RM): Mat {
  const r = a.length, c = a[0]?.length ?? 0;
  const out = mat(r, c);
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) out.re[i + j * r] = a[i][j];
  return out;
}
function solveRM(a: RM, b: RM): RM {
  return toRM(solve(fromRM(a), fromRM(b)));
}

/** matrix exponential: Pade(6) with scaling and squaring (Golub & Van Loan, alg. 11.3.1) */
export function expm(A: RM): RM {
  const n = A.length;
  let norm = 0;
  for (const r of A) norm = Math.max(norm, r.reduce((s, x) => s + Math.abs(x), 0));
  const s = norm > 0 ? Math.max(0, Math.ceil(Math.log2(norm)) + 1) : 0;
  const sc = Math.pow(2, -s);
  const As = A.map((r) => r.map((x) => x * sc));
  const q = 6;
  let c = 0.5;
  let X = As.map((r) => r.slice());
  const E = eyeRM(n), D = eyeRM(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { E[i][j] += c * As[i][j]; D[i][j] -= c * As[i][j]; }
  let plus = true;
  for (let k = 2; k <= q; k++) {
    c = (c * (q - k + 1)) / (k * (2 * q - k + 1));
    X = mulRM(As, X);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { E[i][j] += c * X[i][j]; D[i][j] += (plus ? c : -c) * X[i][j]; }
    plus = !plus;
  }
  let R = solveRM(D, E);
  for (let k = 0; k < s; k++) R = mulRM(R, R);
  return R;
}

// ---- eigenvalues of a real matrix ----
/** 1-based copy for the EISPACK-style routines */
function oneBased(A: RM): number[][] {
  const n = A.length;
  const a = zerosRM(n + 1);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a[i + 1][j + 1] = A[i][j];
  return a;
}
function balance(a: number[][], n: number) {
  const RADIX = 2, sq = 4;
  let done = false;
  while (!done) {
    done = true;
    for (let i = 1; i <= n; i++) {
      let r = 0, c = 0;
      for (let j = 1; j <= n; j++) if (j !== i) { c += Math.abs(a[j][i]); r += Math.abs(a[i][j]); }
      if (c && r) {
        let g = r / RADIX, f = 1;
        const s = c + r;
        while (c < g) { f *= RADIX; c *= sq; }
        g = r * RADIX;
        while (c > g) { f /= RADIX; c /= sq; }
        if ((c + r) / f < 0.95 * s) {
          done = false;
          g = 1 / f;
          for (let j = 1; j <= n; j++) a[i][j] *= g;
          for (let j = 1; j <= n; j++) a[j][i] *= f;
        }
      }
    }
  }
}
function hessenberg(a: number[][], n: number) {
  for (let m = 2; m < n; m++) {
    let x = 0, i = m;
    for (let j = m; j <= n; j++) if (Math.abs(a[j][m - 1]) > Math.abs(x)) { x = a[j][m - 1]; i = j; }
    if (i !== m) {
      for (let j = m - 1; j <= n; j++) { const t = a[i][j]; a[i][j] = a[m][j]; a[m][j] = t; }
      for (let j = 1; j <= n; j++) { const t = a[j][i]; a[j][i] = a[j][m]; a[j][m] = t; }
    }
    if (x) {
      for (i = m + 1; i <= n; i++) {
        let y = a[i][m - 1];
        if (y !== 0) {
          y /= x;
          a[i][m - 1] = y;
          for (let j = m; j <= n; j++) a[i][j] -= y * a[m][j];
          for (let j = 1; j <= n; j++) a[j][m] += y * a[j][i];
        }
      }
    }
  }
}
const SIGN = (a: number, b: number) => (b >= 0 ? Math.abs(a) : -Math.abs(a));
/** eigenvalues of an upper Hessenberg matrix (1-based), by the shifted QR algorithm */
function hqr(a: number[][], n: number): { wr: number[]; wi: number[] } {
  const wr = new Array(n + 1).fill(0), wi = new Array(n + 1).fill(0);
  let anorm = 0;
  for (let i = 1; i <= n; i++) for (let j = Math.max(i - 1, 1); j <= n; j++) anorm += Math.abs(a[i][j]);
  let nn = n, t = 0;
  let p = 0, q = 0, r = 0, s = 0, w = 0, x = 0, y = 0, z = 0;
  while (nn >= 1) {
    let its = 0, l = 0;
    do {
      for (l = nn; l >= 2; l--) {
        s = Math.abs(a[l - 1][l - 1]) + Math.abs(a[l][l]);
        if (s === 0) s = anorm;
        if (Math.abs(a[l][l - 1]) + s === s) { a[l][l - 1] = 0; break; }
      }
      x = a[nn][nn];
      if (l === nn) {
        wr[nn] = x + t; wi[nn--] = 0;
      } else {
        y = a[nn - 1][nn - 1];
        w = a[nn][nn - 1] * a[nn - 1][nn];
        if (l === nn - 1) {
          p = 0.5 * (y - x);
          q = p * p + w;
          z = Math.sqrt(Math.abs(q));
          x += t;
          if (q >= 0) {
            z = p + SIGN(z, p);
            wr[nn - 1] = wr[nn] = x + z;
            if (z) wr[nn] = x - w / z;
            wi[nn - 1] = wi[nn] = 0;
          } else {
            wr[nn - 1] = wr[nn] = x + p;
            wi[nn - 1] = -(wi[nn] = z);
          }
          nn -= 2;
        } else {
          if (its === 60) return err('The eigenvalue iteration did not converge.', 'eig');
          if (its % 10 === 0 && its > 0) {
            t += x;
            for (let i = 1; i <= nn; i++) a[i][i] -= x;
            s = Math.abs(a[nn][nn - 1]) + Math.abs(a[nn - 1][nn - 2]);
            y = x = 0.75 * s;
            w = -0.4375 * s * s;
          }
          ++its;
          let m = nn - 2;
          for (; m >= l; m--) {
            z = a[m][m];
            r = x - z;
            s = y - z;
            p = (r * s - w) / a[m + 1][m] + a[m][m + 1];
            q = a[m + 1][m + 1] - z - r - s;
            r = a[m + 2][m + 1];
            s = Math.abs(p) + Math.abs(q) + Math.abs(r);
            p /= s; q /= s; r /= s;
            if (m === l) break;
            const u = Math.abs(a[m][m - 1]) * (Math.abs(q) + Math.abs(r));
            const v = Math.abs(p) * (Math.abs(a[m - 1][m - 1]) + Math.abs(z) + Math.abs(a[m + 1][m + 1]));
            if (u + v === v) break;
          }
          for (let i = m + 2; i <= nn; i++) {
            a[i][i - 2] = 0;
            if (i !== m + 2) a[i][i - 3] = 0;
          }
          for (let k = m; k <= nn - 1; k++) {
            if (k !== m) {
              p = a[k][k - 1];
              q = a[k + 1][k - 1];
              r = 0;
              if (k !== nn - 1) r = a[k + 2][k - 1];
              if ((x = Math.abs(p) + Math.abs(q) + Math.abs(r)) !== 0) { p /= x; q /= x; r /= x; }
            }
            if ((s = SIGN(Math.sqrt(p * p + q * q + r * r), p)) !== 0) {
              if (k === m) { if (l !== m) a[k][k - 1] = -a[k][k - 1]; }
              else a[k][k - 1] = -s * x;
              p += s;
              x = p / s; y = q / s; z = r / s;
              q /= p; r /= p;
              for (let j = k; j <= nn; j++) {
                p = a[k][j] + q * a[k + 1][j];
                if (k !== nn - 1) { p += r * a[k + 2][j]; a[k + 2][j] -= p * z; }
                a[k + 1][j] -= p * y;
                a[k][j] -= p * x;
              }
              const mmin = nn < k + 3 ? nn : k + 3;
              for (let i = l; i <= mmin; i++) {
                p = x * a[i][k] + y * a[i][k + 1];
                if (k !== nn - 1) { p += z * a[i][k + 2]; a[i][k + 2] -= p * r; }
                a[i][k + 1] -= p * q;
                a[i][k] -= p;
              }
            }
          }
        }
      }
    } while (l < nn - 1);
  }
  return { wr: wr.slice(1), wi: wi.slice(1) };
}

/** eigenvalues of a real square matrix; complex pairs come with the positive imaginary part first */
export function eigvals(A: RM, hess = false): { re: number[]; im: number[] } {
  const n = A.length;
  if (n === 0) return { re: [], im: [] };
  for (const r of A) for (const v of r) if (!Number.isFinite(v)) err('Input to EIG must not contain NaN or Inf.', 'eig');
  const a = oneBased(A);
  balance(a, n);
  if (!hess) hessenberg(a, n);
  const { wr, wi } = hqr(a, n);
  for (let i = 0; i + 1 < n; i++) {
    if (wi[i] !== 0 && wi[i] < 0 && wi[i + 1] === -wi[i]) {
      const t = wi[i]; wi[i] = wi[i + 1]; wi[i + 1] = t;
      i++;
    } else if (wi[i] !== 0) i++;
  }
  return { re: wr, im: wi };
}

export function isSymmetric(A: RM): boolean {
  const n = A.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.abs(A[i][j] - A[j][i]) > 1e-12 * (Math.abs(A[i][j]) + Math.abs(A[j][i]) + 1e-300)) return false;
  return true;
}

/** symmetric eigen-decomposition by cyclic Jacobi rotations; values ascending, as MATLAB returns them */
export function eigSym(A: RM): { values: number[]; vectors: RM } {
  const n = A.length;
  const a = A.map((r) => r.slice());
  const V = eyeRM(n);
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = SIGN(1, theta) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = a[k][p], akq = a[k][q];
        a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = a[p][k], aqk = a[q][k];
        a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < n; k++) {
        const vkp = V[k][p], vkq = V[k][q];
        V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  // rotations leave a few ulps of error; whole numbers within that come out exact, as LAPACK gives them
  const values = order.map((i) => { const v = a[i][i]; const r = Math.round(v); return Math.abs(v - r) <= 8 * 2.220446049250313e-16 * Math.max(1, Math.abs(v)) ? r : v; });
  const vectors = zerosRM(n);
  order.forEach((src, dst) => {
    // the sign of an eigenvector is arbitrary; make the last non-zero component positive, as LAPACK usually does
    let sgn = 1;
    for (let k = n - 1; k >= 0; k--) if (Math.abs(V[k][src]) > 1e-12) { sgn = V[k][src] < 0 ? -1 : 1; break; }
    for (let k = 0; k < n; k++) vectors[k][dst] = sgn * V[k][src];
  });
  return { values, vectors };
}

/** eigenvectors of a general real matrix by inverse iteration, one per eigenvalue (unit 2-norm) */
export function eigvecs(A: RM, lam: { re: number[]; im: number[] }): { re: RM; im: RM } {
  const n = A.length;
  const VR = zerosRM(n), VI = zerosRM(n);
  let scale = 0;
  for (const r of A) for (const v of r) scale = Math.max(scale, Math.abs(v));
  const shiftEps = (scale || 1) * 1e-10;
  for (let k = 0; k < n; k++) {
    const M = mat(n, n);
    M.im = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      M.re[i + j * n] = A[i][j] - (i === j ? lam.re[k] + shiftEps : 0);
      M.im[i + j * n] = i === j ? -lam.im[k] : 0;
    }
    let x = mat(n, 1);
    x.im = new Float64Array(n);
    for (let i = 0; i < n; i++) x.re[i] = 1 / Math.sqrt(n) + i * 1e-3;
    const saved = warnHook;
    warnHook = () => {};
    try {
      for (let it = 0; it < 3; it++) {
        const y = solve(M, x);
        let nrm = 0;
        for (let i = 0; i < n; i++) nrm += y.re[i] ** 2 + (y.im ? y.im[i] ** 2 : 0);
        nrm = Math.sqrt(nrm) || 1;
        x = mat(n, 1, y.re.map((v) => v / nrm), y.im ? y.im.map((v) => v / nrm) : new Float64Array(n));
      }
    } finally { warnHook = saved; }
    // rotate so the largest component is real and positive
    let bi = 0, bm = -1;
    for (let i = 0; i < n; i++) { const m2 = Math.hypot(x.re[i], x.im ? x.im[i] : 0); if (m2 > bm) { bm = m2; bi = i; } }
    const pr = x.re[bi] / bm, pi = (x.im ? x.im[bi] : 0) / bm;
    for (let i = 0; i < n; i++) {
      const xr = x.re[i], xi = x.im ? x.im[i] : 0;
      VR[i][k] = xr * pr + xi * pi;
      VI[i][k] = lam.im[k] === 0 ? 0 : xi * pr - xr * pi;
    }
  }
  return { re: VR, im: VI };
}

// ---- polynomials (real coefficients, descending powers) ----
export function roots(p: number[]): { re: number[]; im: number[] } {
  for (const v of p) if (!Number.isFinite(v)) err('Input to ROOTS must not contain NaN or Inf.', 'roots');
  let a = 0;
  while (a < p.length && p[a] === 0) a++;
  let b = p.length;
  let zeros = 0;
  while (b > a && p[b - 1] === 0) { b--; zeros++; }
  const q = p.slice(a, b);
  const re: number[] = [], im: number[] = [];
  const n = q.length - 1;
  if (n >= 1) {
    if (n === 1) { re.push(-q[1] / q[0]); im.push(0); }
    else {
      const C = zerosRM(n);
      for (let j = 0; j < n; j++) C[0][j] = -q[j + 1] / q[0];
      for (let i = 1; i < n; i++) C[i][i - 1] = 1;
      const e = eigvals(C, true);
      re.push(...e.re); im.push(...e.im);
    }
  }
  for (let i = 0; i < zeros; i++) { re.push(0); im.push(0); }
  return { re, im };
}

/** polynomial with the given roots; real when the roots come in conjugate pairs */
export function polyFromRoots(re: number[], im: number[]): { re: number[]; im: number[] } {
  let cr = [1], ci = [0];
  for (let k = 0; k < re.length; k++) {
    const nr = new Array(cr.length + 1).fill(0), ni = new Array(cr.length + 1).fill(0);
    for (let i = 0; i < cr.length; i++) {
      nr[i] += cr[i]; ni[i] += ci[i];
      // minus root times coefficient
      nr[i + 1] -= cr[i] * re[k] - ci[i] * im[k];
      ni[i + 1] -= cr[i] * im[k] + ci[i] * re[k];
    }
    cr = nr; ci = ni;
  }
  // conjugate pairs give a real polynomial
  const imSum = im.reduce((s, v) => s + v, 0);
  const paired = Math.abs(imSum) < 1e-9 * (1 + im.reduce((s, v) => s + Math.abs(v), 0)) && isConjSet(re, im);
  if (paired) ci = ci.map(() => 0);
  return { re: cr, im: ci };
}
function isConjSet(re: number[], im: number[]): boolean {
  const used = new Array(re.length).fill(false);
  for (let i = 0; i < re.length; i++) {
    if (used[i]) continue;
    if (im[i] === 0) { used[i] = true; continue; }
    let found = -1;
    for (let j = 0; j < re.length; j++) {
      if (!used[j] && j !== i && Math.abs(re[j] - re[i]) <= 1e-9 * (1 + Math.abs(re[i])) && Math.abs(im[j] + im[i]) <= 1e-9 * (1 + Math.abs(im[i]))) { found = j; break; }
    }
    if (found < 0) return false;
    used[i] = used[found] = true;
  }
  return true;
}

export function convReal(a: number[], b: number[]): number[] {
  if (!a.length || !b.length) return [];
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
}
export function polyvalReal(p: number[], x: number): number {
  let y = 0;
  for (const c of p) y = y * x + c;
  return y;
}
/** p(x) for complex x */
export function polyvalC(p: number[], xr: number, xi: number): [number, number] {
  let yr = 0, yi = 0;
  for (const c of p) { const t = yr * xr - yi * xi + c; yi = yr * xi + yi * xr; yr = t; }
  return [yr, yi];
}
export function addPoly(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array(n).fill(0);
  for (let i = 0; i < a.length; i++) out[n - a.length + i] += a[i];
  for (let i = 0; i < b.length; i++) out[n - b.length + i] += b[i];
  return out;
}
export function trimPoly(p: number[]): number[] {
  let k = 0;
  while (k < p.length - 1 && p[k] === 0) k++;
  return p.slice(k);
}
