// Signal Processing functions: FFT, convolution, filtering, partial fractions, pulse shapes,
// impulse and frequency responses of discrete systems.
import { def } from '../interp';
import { type Mat, type Value, MError, col, err, isChar, mat, num, row, scalarOf, tidy, toMat, toStr } from '../values';
import { convReal, roots, solve as linSolve, polyFromRoots } from '../linalg';
import { filterDE } from './control';
import { V, fn as sfn, sym } from '../sym';

// ---- FFT: radix-2 for powers of two, Bluestein's algorithm otherwise ----
/** e^{-2 pi i k / n} with exact values at quarter turns */
function tw(k: number, n: number, inv: boolean): [number, number] {
  k = ((k % n) + n) % n;
  if ((4 * k) % n === 0) {
    const q = (4 * k) / n;
    const c = [1, 0, -1, 0][q], s = [0, -1, 0, 1][q];
    return [c, inv ? -s : s];
  }
  const a = (2 * Math.PI * k) / n;
  return [Math.cos(a), inv ? Math.sin(a) : -Math.sin(a)];
}
function fft2(re: Float64Array, im: Float64Array, inv: boolean) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len / 2;
    const tr = new Float64Array(half), ti = new Float64Array(half);
    for (let k = 0; k < half; k++) { const [c, s] = tw(k, len, inv); tr[k] = c; ti[k] = s; }
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const cr = tr[k], ci = ti[k];
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi;
        re[a] += xr; im[a] += xi;
      }
    }
  }
}
export function dft(reIn: ArrayLike<number>, imIn: ArrayLike<number> | null, inv = false): [Float64Array, Float64Array] {
  const n = reIn.length;
  const re = Float64Array.from(reIn), im = imIn ? Float64Array.from(imIn) : new Float64Array(n);
  if (n <= 1) return [re, im];
  if ((n & (n - 1)) === 0) { fft2(re, im, inv); return [re, im]; }
  if (n <= 1024) {
    // direct sum with exact twiddles: impulses and constants come out exact
    const R = new Float64Array(n), I = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      let sr = 0, si = 0;
      for (let j = 0; j < n; j++) {
        if (re[j] === 0 && im[j] === 0) continue;
        const [c, s] = tw(j * k, n, inv);
        sr += re[j] * c - im[j] * s; si += re[j] * s + im[j] * c;
      }
      R[k] = sr; I[k] = si;
    }
    return [R, I];
  }
  // Bluestein: express the DFT as a convolution with a chirp
  let m = 1;
  while (m < 2 * n - 1) m <<= 1;
  const s = inv ? 1 : -1;
  const wr = new Float64Array(n), wi = new Float64Array(n);
  for (let k = 0; k < n; k++) { const a = (Math.PI * ((k * k) % (2 * n))) / n; wr[k] = Math.cos(a); wi[k] = s * Math.sin(a); }
  const ar = new Float64Array(m), ai = new Float64Array(m), br = new Float64Array(m), bi = new Float64Array(m);
  for (let k = 0; k < n; k++) { ar[k] = re[k] * wr[k] - im[k] * wi[k]; ai[k] = re[k] * wi[k] + im[k] * wr[k]; }
  br[0] = wr[0]; bi[0] = -wi[0];
  for (let k = 1; k < n; k++) { br[k] = br[m - k] = wr[k]; bi[k] = bi[m - k] = -wi[k]; }
  fft2(ar, ai, false); fft2(br, bi, false);
  for (let k = 0; k < m; k++) { const t = ar[k] * br[k] - ai[k] * bi[k]; ai[k] = ar[k] * bi[k] + ai[k] * br[k]; ar[k] = t; }
  fft2(ar, ai, true);
  for (let k = 0; k < n; k++) {
    const xr = ar[k] / m, xi = ai[k] / m;
    re[k] = xr * wr[k] - xi * wi[k]; im[k] = xr * wi[k] + xi * wr[k];
  }
  return [re, im];
}
function fftCommon(args: Value[], inv: boolean, name: string): Mat {
  const x = toMat(args[0], name);
  const symmetric = args.some((a) => isChar(a) && toStr(a) === 'symmetric');
  const nArg = args[1] && !isChar(args[1]) && !(args[1].k === 'mat' && args[1].r * args[1].c === 0) ? scalarOf(args[1], name) : null;
  const vecIn = x.r === 1 || x.c === 1;
  const cols = vecIn ? 1 : x.c, len = vecIn ? x.r * x.c : x.r;
  const N = nArg ?? len;
  const out = vecIn ? (x.r === 1 ? mat(1, N) : mat(N, 1)) : mat(N, cols);
  out.im = new Float64Array(N * cols);
  for (let c = 0; c < cols; c++) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let k = 0; k < Math.min(N, len); k++) { re[k] = x.re[c * len + k]; im[k] = x.im ? x.im[c * len + k] : 0; }
    const [R, I] = dft(re, im, inv);
    // rounding noise far below the signal level is set to zero
    let level = 0;
    for (let k = 0; k < N; k++) level += Math.abs(re[k]) + Math.abs(im[k]);
    const floor = 64 * 2.220446049250313e-16 * level;
    for (let k = 0; k < N; k++) {
      const a = Math.abs(R[k]) < floor ? 0 : R[k], b = Math.abs(I[k]) < floor ? 0 : I[k];
      out.re[c * N + k] = inv ? a / N : a; out.im[c * N + k] = inv ? b / N : b;
    }
  }
  if (symmetric) out.im = null;
  return tidy(out);
}
def('fft', (args) => [fftCommon(args, false, 'fft')]);
def('ifft', (args) => [fftCommon(args, true, 'ifft')]);
function shift(m: Mat, inverse: boolean): Mat {
  const out = mat(m.r, m.c, undefined, m.im ? new Float64Array(m.re.length) : null, m.cls);
  const sr = inverse ? Math.ceil(m.r / 2) : Math.floor(m.r / 2), sc = inverse ? Math.ceil(m.c / 2) : Math.floor(m.c / 2);
  for (let i = 0; i < m.r; i++) for (let j = 0; j < m.c; j++) {
    const ti = (i + sr) % m.r, tj = (j + sc) % m.c;
    out.re[ti + tj * m.r] = m.re[i + j * m.r];
    if (m.im) out.im![ti + tj * m.r] = m.im[i + j * m.r];
  }
  return out;
}
def('fftshift', (args) => [shift(toMat(args[0], 'fftshift'), false)]);
def('ifftshift', (args) => [shift(toMat(args[0], 'ifftshift'), true)]);

// ---- convolution and polynomial division ----
def('conv', (args) => {
  const u = toMat(args[0], 'conv'), v = toMat(args[1], 'conv');
  const shape = args.length > 2 ? toStr(args[2]).toLowerCase() : 'full';
  if ((u.r !== 1 && u.c !== 1) || (v.r !== 1 && v.c !== 1)) if (u.r * u.c > 1 && v.r * v.c > 1) err('A and B must be vectors.', 'conv');
  const nu = u.r * u.c, nv = v.r * v.c;
  if (!nu || !nv) return [mat(1, 0)];
  const n = nu + nv - 1;
  const re = new Float64Array(n), im = u.im || v.im ? new Float64Array(n) : null;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const ar = u.re[i], ai = u.im ? u.im[i] : 0, br = v.re[j], bi = v.im ? v.im[j] : 0;
    re[i + j] += ar * br - ai * bi;
    if (im) im[i + j] += ar * bi + ai * br;
  }
  let a = 0, b = n;
  if (shape === 'same') { a = Math.floor(nv / 2) - (nv % 2 === 0 ? 0 : 0); a = Math.ceil((nv - 1) / 2); b = a + nu; }
  else if (shape === 'valid') { a = nv - 1; b = nu; if (b < a) b = a; }
  const outRe = re.slice(a, b), outIm = im ? im.slice(a, b) : null;
  const asCol = (u.c === 1 && u.r > 1) || (nu === 1 && v.c === 1 && v.r > 1);
  return [tidy(asCol ? col(outRe, outIm) : row(outRe, outIm))];
});
def('deconv', (args, nargout) => {
  const b = Array.from(toMat(args[0], 'deconv').re), a = Array.from(toMat(args[1], 'deconv').re);
  if (!a.length || a[0] === 0) err('First coefficient of A must be non-zero.', 'deconv');
  if (b.length < a.length) return nargout > 1 ? [num(0), row(b)] : [num(0)];
  const q = new Array(b.length - a.length + 1).fill(0);
  const r = b.slice();
  for (let i = 0; i < q.length; i++) {
    q[i] = r[i] / a[0];
    for (let j = 0; j < a.length; j++) r[i + j] -= q[i] * a[j];
  }
  for (let i = 0; i < q.length; i++) r[i] = 0;
  const scale = Math.max(1, ...b.map(Math.abs));
  return nargout > 1 ? [row(q), row(r.map((x) => (Math.abs(x) < 1e-13 * scale ? 0 : x)))] : [row(q)];
});

def('filter', (args, nargout) => {
  const b = Array.from(toMat(args[0], 'filter').re), a = Array.from(toMat(args[1], 'filter').re);
  const x = toMat(args[2], 'filter');
  if (x.im) err('Complex inputs to filter are not supported in this lab.', 'filter');
  let zi: number[] | null = null;
  if (args[3] && !(args[3].k === 'mat' && args[3].r * args[3].c === 0)) zi = Array.from(toMat(args[3], 'filter').re);
  const xs = Array.from(x.re);
  let y: number[], zf: number[] = [];
  if (zi) {
    const a0 = a[0];
    const B = b.map((v) => v / a0), A = a.map((v) => v / a0);
    const n = Math.max(B.length, A.length);
    while (B.length < n) B.push(0);
    while (A.length < n) A.push(0);
    const z = [...zi, 0];
    while (z.length < n) z.push(0);
    y = xs.map((xk) => {
      const yk = B[0] * xk + z[0];
      for (let i = 1; i < n; i++) z[i - 1] = B[i] * xk + z[i] - A[i] * yk;
      return yk;
    });
    zf = z.slice(0, n - 1);
  } else y = filterDE(b, a, xs);
  const out = mat(x.r, x.c, Float64Array.from(y));
  return nargout > 1 ? [out, col(zf)] : [out];
});
def('filtfilt', (args) => {
  const b = Array.from(toMat(args[0], 'filtfilt').re), a = Array.from(toMat(args[1], 'filtfilt').re);
  const x = toMat(args[2], 'filtfilt');
  const fwd = filterDE(b, a, Array.from(x.re));
  const back = filterDE(b, a, fwd.reverse()).reverse();
  return [mat(x.r, x.c, Float64Array.from(back))];
});

// ---- partial fractions ----
interface Cluster { re: number; im: number; m: number }
function clusterRoots(r: { re: number[]; im: number[] }, tol = 1e-3): Cluster[] {
  const out: Cluster[] = [];
  const used = new Array(r.re.length).fill(false);
  for (let i = 0; i < r.re.length; i++) {
    if (used[i]) continue;
    const group = [i];
    used[i] = true;
    for (let j = i + 1; j < r.re.length; j++) {
      if (used[j]) continue;
      const scale = Math.max(1, Math.hypot(r.re[i], r.im[i]));
      if (Math.hypot(r.re[j] - r.re[i], r.im[j] - r.im[i]) < tol * scale) { group.push(j); used[j] = true; }
    }
    const re = group.reduce((s, k) => s + r.re[k], 0) / group.length, im = group.reduce((s, k) => s + r.im[k], 0) / group.length;
    out.push({ re, im: Math.abs(im) < 1e-12 * Math.max(1, Math.abs(re)) ? 0 : im, m: group.length });
  }
  return out;
}
type CP = { re: number[]; im: number[] };
function cconv(a: CP, b: CP): CP {
  const n = a.re.length + b.re.length - 1;
  const re = new Array(n).fill(0), im = new Array(n).fill(0);
  for (let i = 0; i < a.re.length; i++) for (let j = 0; j < b.re.length; j++) {
    re[i + j] += a.re[i] * b.re[j] - a.im[i] * b.im[j];
    im[i + j] += a.re[i] * b.im[j] + a.im[i] * b.re[j];
  }
  return { re, im };
}
/** residues of rem/(a0 * prod (x - p)^m) or, with z = true, of prod (1 - p w)^m in ascending powers of w */
function residues(rem: number[], a0: number, cl: Cluster[], z: boolean): { r: CP; p: CP } {
  const n = cl.reduce((s, c) => s + c.m, 0);
  // columns: one basis polynomial per unknown
  const lin = (c: Cluster): CP => (z ? { re: [1, -c.re], im: [0, -c.im] } : { re: [1, -c.re], im: [0, -c.im] });
  const basis: CP[] = [];
  const pr: number[] = [], pi: number[] = [];
  cl.forEach((c, i) => {
    for (let j = 1; j <= c.m; j++) {
      let poly: CP = { re: [a0], im: [0] };
      cl.forEach((d, l) => { if (l !== i) for (let q = 0; q < d.m; q++) poly = cconv(poly, lin(d)); });
      for (let q = 0; q < c.m - j; q++) poly = cconv(poly, lin(c));
      basis.push(poly);
      pr.push(c.re); pi.push(c.im);
    }
  });
  // descending powers for s, ascending powers of w for z; pad to n coefficients
  const A = mat(n, n);
  A.im = new Float64Array(n * n);
  basis.forEach((bp, col2) => {
    const len = bp.re.length;
    for (let k = 0; k < len; k++) {
      const row2 = z ? k : n - len + k;
      if (row2 < 0 || row2 >= n) continue;
      // s: descending powers, right-aligned; w: ascending powers from the constant term
      A.re[row2 + col2 * n] = bp.re[k];
      A.im![row2 + col2 * n] = bp.im[k];
    }
  });
  const B = mat(n, 1);
  for (let k = 0; k < n; k++) {
    if (z) B.re[k] = rem[k] ?? 0;
    else B.re[k] = rem[rem.length - n + k] ?? 0;
  }
  const x = linSolve(A, B);
  const re = Array.from(x.re), im = x.im ? Array.from(x.im) : re.map(() => 0);
  return { r: { re, im }, p: { re: pr, im: pi } };
}
const clean = (v: number[], scale: number) => v.map((x) => (Math.abs(x) < 1e-10 * scale ? 0 : x));

export interface PFTerm { p: [number, number]; m: number; r: [number, number][] }
/** partial fractions of b(x)/a(x) (descending powers): direct polynomial k and, per distinct pole, residues for 1/(x-p)^j */
export function partialFractions(b0: number[], a0: number[], zDomain = false): { k: number[]; terms: PFTerm[] } {
  let ai = 0; while (ai < a0.length - 1 && a0[ai] === 0) ai++;
  let bi = 0; while (bi < b0.length - 1 && b0[bi] === 0) bi++;
  const a = a0.slice(ai), b = b0.slice(bi);
  let k: number[] = [], rem = b;
  if (b.length >= a.length) {
    const q = new Array(b.length - a.length + 1).fill(0);
    rem = b.slice();
    for (let i = 0; i < q.length; i++) { q[i] = rem[i] / a[0]; for (let j = 0; j < a.length; j++) rem[i + j] -= q[i] * a[j]; }
    k = q;
    rem = rem.slice(q.length);
  }
  if (a.length < 2) return { k, terms: [] };
  const cl = clusterRoots(roots(a));
  const { r } = residues(rem, a[0], cl, false);
  const terms: PFTerm[] = [];
  let at = 0;
  for (const c of cl) {
    const rs: [number, number][] = [];
    for (let j = 0; j < c.m; j++) { rs.push([r.re[at], r.im[at]]); at++; }
    terms.push({ p: [c.re, c.im], m: c.m, r: rs });
  }
  void zDomain;
  return { k, terms };
}
def('residue', (args, nargout) => {
  if (args.length === 3) {
    // [b, a] = residue(r, p, k)
    const r = toMat(args[0], 'residue'), p = toMat(args[1], 'residue'), k = Array.from(toMat(args[2], 'residue').re);
    let num2: CP = { re: [0], im: [0] };
    let den: CP = { re: [1], im: [0] };
    const n = r.r * r.c;
    for (let i = 0; i < n; i++) den = cconv(den, { re: [1, -p.re[i]], im: [0, -(p.im ? p.im[i] : 0)] });
    for (let i = 0; i < n; i++) {
      let t: CP = { re: [r.re[i]], im: [r.im ? r.im[i] : 0] };
      for (let j = 0; j < n; j++) if (j !== i) t = cconv(t, { re: [1, -p.re[j]], im: [0, -(p.im ? p.im[j] : 0)] });
      const len = Math.max(num2.re.length, t.re.length);
      const pad = (c: CP) => ({ re: new Array(len - c.re.length).fill(0).concat(c.re), im: new Array(len - c.im.length).fill(0).concat(c.im) });
      const A = pad(num2), B = pad(t);
      num2 = { re: A.re.map((x, q) => x + B.re[q]), im: A.im.map((x, q) => x + B.im[q]) };
    }
    let b = num2.re;
    if (k.length) b = addPolyR(b, convReal(k, den.re));
    return [row(clean(b, 1)), row(clean(den.re, 1))];
  }
  const b0 = Array.from(toMat(args[0], 'residue').re), a0 = Array.from(toMat(args[1], 'residue').re);
  let ai = 0; while (ai < a0.length - 1 && a0[ai] === 0) ai++;
  let bi = 0; while (bi < b0.length - 1 && b0[bi] === 0) bi++;
  const a = a0.slice(ai), b = b0.slice(bi);
  if (a.length < 2) err('The denominator must have degree 1 or more.', 'residue');
  let k: number[] = [], rem = b;
  if (b.length >= a.length) {
    const q = new Array(b.length - a.length + 1).fill(0);
    rem = b.slice();
    for (let i = 0; i < q.length; i++) { q[i] = rem[i] / a[0]; for (let j = 0; j < a.length; j++) rem[i + j] -= q[i] * a[j]; }
    k = q;
    rem = rem.slice(q.length);
  }
  const cl = clusterRoots(roots(a));
  const { r, p } = residues(rem, a[0], cl, false);
  const scale = Math.max(1, ...r.re.map(Math.abs), ...r.im.map(Math.abs));
  const rr = clean(r.re, scale), ri = clean(r.im, scale);
  const out: Value[] = [col(rr, ri.some((x) => x) ? ri : null), col(p.re, p.im.some((x) => x) ? p.im : null), k.length ? row(k) : mat(0, 0)];
  return out.slice(0, Math.max(1, nargout));
});
function addPolyR(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array(n).fill(0);
  a.forEach((x, i) => { out[n - a.length + i] += x; });
  b.forEach((x, i) => { out[n - b.length + i] += x; });
  return out;
}
def('residuez', (args, nargout) => {
  const b = Array.from(toMat(args[0], 'residuez').re), a = Array.from(toMat(args[1], 'residuez').re);
  if (a[0] === 0) err('The first denominator coefficient must be non-zero.', 'residuez');
  let k: number[] = [];
  let rem = b.slice();
  if (b.length >= a.length) {
    // divide in powers of z^-1: reverse, long-divide, reverse back
    const bd = b.slice().reverse(), ad = a.slice().reverse();
    let s = 0; while (s < ad.length - 1 && ad[s] === 0) s++;
    const adt = ad.slice(s);
    const q = new Array(bd.length - adt.length + 1).fill(0);
    const r = bd.slice();
    for (let i = 0; i < q.length; i++) { q[i] = r[i] / adt[0]; for (let j = 0; j < adt.length; j++) r[i + j] -= q[i] * adt[j]; }
    k = q.reverse();
    rem = r.slice(q.length).reverse();
  }
  const cl = clusterRoots(roots(a));
  const { r, p } = residues(rem, a[0], cl, true);
  const scale = Math.max(1, ...r.re.map(Math.abs), ...r.im.map(Math.abs));
  const rr = clean(r.re, scale), ri = clean(r.im, scale);
  const out: Value[] = [col(rr, ri.some((x) => x) ? ri : null), col(p.re, p.im.some((x) => x) ? p.im : null), k.length ? row(k) : mat(0, 0)];
  return out.slice(0, Math.max(1, nargout));
});

// ---- pulse shapes ----
const symOr = (name: string, f: (x: number, args: number[]) => number, symName = name) => def(name, (args) => {
  const a = args[0];
  if (!a) err('Not enough input arguments.', name);
  if (a.k === 'sym') return [sym(sfn(symName, [a.e]))];
  const m = toMat(a, name);
  const extra = args.slice(1).filter((v) => !isChar(v)).map((v) => scalarOf(v, name));
  const out = mat(m.r, m.c);
  for (let k = 0; k < out.re.length; k++) out.re[k] = f(m.re[k], extra);
  return [out];
});
symOr('heaviside', (x) => (x > 0 ? 1 : x < 0 ? 0 : Number.isNaN(x) ? NaN : 0.5));
symOr('dirac', (x) => (x === 0 ? Infinity : Number.isNaN(x) ? NaN : 0));
symOr('kroneckerDelta', (x, e) => (x === (e[0] ?? 0) ? 1 : 0));
symOr('rectpuls', (t, e) => { const w = e[0] ?? 1; return t >= -w / 2 && t < w / 2 ? 1 : 0; }, 'rectangularPulse');
symOr('tripuls', (t, e) => {
  const w = e[0] ?? 1, s = e[1] ?? 0;
  const peak = (s * w) / 2;
  if (t <= -w / 2 || t >= w / 2) return 0;
  return t < peak ? (t + w / 2) / (peak + w / 2) : (w / 2 - t) / (w / 2 - peak);
}, 'triangularPulse');
symOr('sinc', (x) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)));
symOr('square', (t, e) => {
  const duty = e[0] ?? 50;
  const ph = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return ph < (2 * Math.PI * duty) / 100 ? 1 : -1;
});
symOr('sawtooth', (t, e) => {
  const w = e[0] ?? 1;
  const ph = (((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
  if (w === 1) return -1 + 2 * ph;
  if (w === 0) return 1 - 2 * ph;
  return ph < w ? -1 + (2 * ph) / w : 1 - (2 * (ph - w)) / (1 - w);
});
def('rectangularPulse', (args, n, ip) => {
  if (args.length === 3) {
    const [a, b] = [scalarOf(args[0], 'rectangularPulse'), scalarOf(args[1], 'rectangularPulse')];
    const x = args[2];
    if (x.k === 'sym') return [sym(sfn('rectangularPulse', [{ t: 'n', v: a }, { t: 'n', v: b }, x.e]))];
    const m = toMat(x, 'rectangularPulse');
    return [mat(m.r, m.c, m.re.map((t) => (t > a && t < b ? 1 : t === a || t === b ? 0.5 : 0)))];
  }
  const x = args[0];
  if (x.k === 'sym') return [sym(sfn('rectangularPulse', [x.e]))];
  const m = toMat(x, 'rectangularPulse');
  void n; void ip;
  return [mat(m.r, m.c, m.re.map((t) => (Math.abs(t) < 0.5 ? 1 : Math.abs(t) === 0.5 ? 0.5 : 0)))];
});
def('triangularPulse', (args) => {
  const x = args[args.length - 1];
  const [a, b, c] = args.length === 4 ? [0, 1, 2].map((k) => scalarOf(args[k], 'triangularPulse')) : args.length === 3 ? [scalarOf(args[0], 'triangularPulse'), (scalarOf(args[0], 'triangularPulse') + scalarOf(args[1], 'triangularPulse')) / 2, scalarOf(args[1], 'triangularPulse')] : [-1, 0, 1];
  if (x.k === 'sym') return [sym(sfn('triangularPulse', [{ t: 'n', v: a }, { t: 'n', v: b }, { t: 'n', v: c }, x.e]))];
  const m = toMat(x, 'triangularPulse');
  return [mat(m.r, m.c, m.re.map((t) => (t <= a || t >= c ? 0 : t <= b ? (t - a) / (b - a) : (c - t) / (c - b))))];
});
def('chirp', (args) => {
  const t = toMat(args[0], 'chirp');
  const f0 = args[1] ? scalarOf(args[1], 'chirp') : 0, t1 = args[2] ? scalarOf(args[2], 'chirp') : 1, f1 = args[3] ? scalarOf(args[3], 'chirp') : 100;
  const beta = (f1 - f0) / t1;
  return [mat(t.r, t.c, t.re.map((x) => Math.cos(2 * Math.PI * (f0 * x + (beta / 2) * x * x))))];
});
def('gauspuls', (args) => {
  const t = toMat(args[0], 'gauspuls');
  const fc = args[1] ? scalarOf(args[1], 'gauspuls') : 1000, bw = args[2] ? scalarOf(args[2], 'gauspuls') : 0.5;
  const a = -((Math.PI * fc * bw) ** 2) / (4 * Math.log(Math.pow(10, -6 / 20)));
  return [mat(t.r, t.c, t.re.map((x) => Math.exp(-a * x * x) * Math.cos(2 * Math.PI * fc * x)))];
});
def('unwrap', (args) => {
  const m = toMat(args[0], 'unwrap');
  const tol = args[1] ? scalarOf(args[1], 'unwrap') : Math.PI;
  const out = mat(m.r, m.c, m.re.slice());
  const cols = m.r === 1 ? 1 : m.c, len = m.r === 1 ? m.c : m.r;
  for (let c = 0; c < cols; c++) {
    let off = 0;
    for (let k = 1; k < len; k++) {
      const d = m.re[c * len + k] - m.re[c * len + k - 1];
      if (d > tol) off -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      else if (d < -tol) off += 2 * Math.PI * Math.round(-d / (2 * Math.PI));
      out.re[c * len + k] = m.re[c * len + k] + off;
    }
  }
  return [out];
});
def('upsample', (args) => {
  const x = toMat(args[0], 'upsample'), n = scalarOf(args[1], 'upsample');
  const len = x.r * x.c;
  const out = x.r === 1 ? mat(1, len * n) : mat(len * n, 1);
  for (let k = 0; k < len; k++) out.re[k * n] = x.re[k];
  return [out];
});
def('downsample', (args) => {
  const x = toMat(args[0], 'downsample'), n = scalarOf(args[1], 'downsample');
  const vals: number[] = [];
  for (let k = 0; k < x.r * x.c; k += n) vals.push(x.re[k]);
  return [x.r === 1 ? row(vals) : col(vals)];
});
def('xcorr', (args, nargout) => {
  const x = Array.from(toMat(args[0], 'xcorr').re);
  const y = args[1] && !isChar(args[1]) ? Array.from(toMat(args[1], 'xcorr').re) : x;
  const N = Math.max(x.length, y.length);
  const r: number[] = [], lags: number[] = [];
  for (let l = -(N - 1); l <= N - 1; l++) {
    let s = 0;
    for (let n = 0; n < N; n++) { const m = n - l; if (n < x.length && m >= 0 && m < y.length) s += x[n] * y[m]; }
    r.push(s); lags.push(l);
  }
  return nargout > 1 ? [row(r), row(lags)] : [row(r)];
});

// ---- discrete-time responses and plots ----
def('impz', (args, nargout, ip) => {
  const b = Array.from(toMat(args[0], 'impz').re), a = args[1] && !isChar(args[1]) ? Array.from(toMat(args[1], 'impz').re) : [1];
  let n: number;
  if (args[2]) n = Math.round(scalarOf(args[2], 'impz'));
  else if (a.length === 1) n = b.length;
  else {
    const p = roots(a);
    const pm = Math.max(...p.re.map((x, k) => Math.hypot(x, p.im[k])));
    n = pm < 1 ? Math.min(400, Math.max(b.length, 10, Math.ceil(Math.log(5e-5) / Math.log(pm)))) : 30;
  }
  const x = new Array(n).fill(0);
  x[0] = 1;
  const h = filterDE(b, a, x);
  const k = h.map((_, i) => i);
  if (nargout) return [col(h), col(k)];
  const ax = ip.plot.prepare();
  ax.kind = 'impz';
  ip.plot.add(ax, { type: 'stem', x: k, y: h, color: ip.plot.nextColor(ax), lineStyle: '-', lineWidth: 0.5, marker: 'o', markerSize: 6, markerFace: 'none', base: 0, legend: true });
  ax.title = ['Impulse Response'];
  ax.xlabel = 'n (samples)';
  ax.ylabel = 'Amplitude';
  ax.gridOn = true;
  ax.tipLabels = ['n', 'Amplitude'];
  return [];
});
function freqzCore(b: number[], a: number[], w: number[]): { re: number[]; im: number[] } {
  const re: number[] = [], im: number[] = [];
  for (const x of w) {
    let br = 0, bi = 0, ar = 0, ai = 0;
    b.forEach((c, k) => { br += c * Math.cos(-x * k); bi += c * Math.sin(-x * k); });
    a.forEach((c, k) => { ar += c * Math.cos(-x * k); ai += c * Math.sin(-x * k); });
    const d = ar * ar + ai * ai;
    re.push((br * ar + bi * ai) / d);
    im.push((bi * ar - br * ai) / d);
  }
  return { re, im };
}
def('freqz', (args, nargout, ip) => {
  const b = Array.from(toMat(args[0], 'freqz').re);
  const a = args[1] && !isChar(args[1]) ? Array.from(toMat(args[1], 'freqz').re) : [1];
  let w: number[];
  let fs: number | null = null;
  const third = args[2];
  if (third && !isChar(third) && toMat(third).r * toMat(third).c > 1) w = Array.from(toMat(third).re);
  else {
    const n = third && !isChar(third) ? Math.round(scalarOf(third, 'freqz')) : 512;
    w = Array.from({ length: n }, (_, k) => (k * Math.PI) / n);
  }
  if (args[3] && !isChar(args[3])) {
    fs = scalarOf(args[3], 'freqz');
    if (third && !isChar(third) && toMat(third).r * toMat(third).c > 1) w = w.map((f) => (2 * Math.PI * f) / fs!);
  }
  const H = freqzCore(b, a, w);
  if (nargout) {
    const h = col(H.re, H.im);
    return [tidy(h), col(fs ? w.map((x) => (x * fs!) / (2 * Math.PI)) : w)];
  }
  const xs = fs ? w.map((x) => (x * fs!) / (2 * Math.PI)) : w.map((x) => x / Math.PI);
  const magDb = H.re.map((r, k) => 20 * Math.log10(Math.hypot(r, H.im[k])));
  let prev: number | null = null;
  const phase = H.re.map((r, k) => {
    let p = (Math.atan2(H.im[k], r) * 180) / Math.PI;
    if (prev !== null) { while (p - prev > 180) p -= 360; while (p - prev < -180) p += 360; }
    prev = p;
    return p;
  });
  ip.plot.clf();
  const top = ip.plot.subplot(2, 1, [1]), bot = ip.plot.subplot(2, 1, [2]);
  const xl = fs ? 'Frequency (Hz)' : 'Normalized Frequency (\\times\\pi rad/sample)';
  top.kind = 'freqz-mag'; bot.kind = 'freqz-phase';
  ip.plot.add(top, { type: 'line', x: xs, y: magDb, color: '#0072BD', lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', legend: true });
  ip.plot.add(bot, { type: 'line', x: xs, y: phase, color: '#0072BD', lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', legend: true });
  top.xlabel = xl; bot.xlabel = xl;
  top.ylabel = 'Magnitude (dB)'; bot.ylabel = 'Phase (degrees)';
  top.gridOn = bot.gridOn = true;
  top.xlim = bot.xlim = [xs[0], fs ? fs / 2 : 1];
  top.tipLabels = [fs ? 'Frequency (Hz)' : 'Normalized Frequency', 'Magnitude (dB)'];
  bot.tipLabels = [fs ? 'Frequency (Hz)' : 'Normalized Frequency', 'Phase (degrees)'];
  return [];
});
def('freqs', (args, nargout, ip) => {
  const b = Array.from(toMat(args[0], 'freqs').re), a = Array.from(toMat(args[1], 'freqs').re);
  let w: number[];
  if (args[2] && toMat(args[2]).r * toMat(args[2]).c > 1) w = Array.from(toMat(args[2]).re);
  else {
    const n = args[2] ? Math.round(scalarOf(args[2], 'freqs')) : 200;
    const br = [...roots(a).re.map((x, k) => Math.hypot(x, roots(a).im[k])), ...(b.length > 1 ? roots(b).re : [])].map(Math.abs).filter((x) => x > 0);
    const lo = br.length ? Math.floor(Math.log10(Math.min(...br))) - 1 : -1, hi = br.length ? Math.ceil(Math.log10(Math.max(...br))) + 1 : 1;
    w = Array.from({ length: n }, (_, k) => Math.pow(10, lo + ((hi - lo) * k) / (n - 1)));
  }
  const evalP = (p: number[], x: number): [number, number] => {
    let r = 0, i = 0;
    for (const c of p) { const t = -i * x + c; i = r * x; r = t; }
    return [r, i];
  };
  const re: number[] = [], im: number[] = [];
  for (const x of w) {
    const [nr, ni] = evalP(b, x), [dr, di] = evalP(a, x);
    const d = dr * dr + di * di;
    re.push((nr * dr + ni * di) / d); im.push((ni * dr - nr * di) / d);
  }
  if (nargout) return [col(re, im), col(w)];
  ip.plot.clf();
  const top = ip.plot.subplot(2, 1, [1]), bot = ip.plot.subplot(2, 1, [2]);
  ip.plot.add(top, { type: 'line', x: w, y: re.map((r, k) => Math.hypot(r, im[k])), color: '#0072BD', lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', legend: true });
  let prev: number | null = null;
  ip.plot.add(bot, {
    type: 'line', x: w, y: re.map((r, k) => { let p = (Math.atan2(im[k], r) * 180) / Math.PI; if (prev !== null) { while (p - prev > 180) p -= 360; while (p - prev < -180) p += 360; } prev = p; return p; }),
    color: '#0072BD', lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', legend: true,
  });
  top.xscale = bot.xscale = 'log'; top.yscale = 'log';
  top.xlabel = bot.xlabel = 'Frequency (rad/s)';
  top.ylabel = 'Magnitude'; bot.ylabel = 'Phase (degrees)';
  top.gridOn = bot.gridOn = true;
  return [];
});
def('zplane', (args, _n, ip) => {
  const A = toMat(args[0], 'zplane'), B = args[1] ? toMat(args[1], 'zplane') : mat(0, 0);
  let z: { re: number[]; im: number[] }, p: { re: number[]; im: number[] };
  if ((A.c === 1 && A.r > 1) || (B.c === 1 && B.r > 1)) {
    z = { re: Array.from(A.re), im: A.im ? Array.from(A.im) : Array.from(A.re, () => 0) };
    p = { re: Array.from(B.re), im: B.im ? Array.from(B.im) : Array.from(B.re, () => 0) };
  } else {
    const b = Array.from(A.re), a = B.r * B.c ? Array.from(B.re) : [1];
    z = b.length > 1 ? roots(b) : { re: [], im: [] };
    p = a.length > 1 ? roots(a) : { re: [], im: [] };
    for (let k = 0; k < a.length - b.length; k++) { z.re.push(0); z.im.push(0); }
    for (let k = 0; k < b.length - a.length; k++) { p.re.push(0); p.im.push(0); }
  }
  const ax = ip.plot.prepare();
  ax.kind = 'zplane';
  ax.unitCircle = true;
  ax.originLines = true;
  ax.equal = true;
  ax.xlabel = 'Real Part';
  ax.ylabel = 'Imaginary Part';
  ax.gridOn = false;
  if (z.re.length) ip.plot.add(ax, { type: 'line', x: z.re, y: z.im, color: '#0072BD', lineStyle: 'none', lineWidth: 1, marker: 'o', markerSize: 7, markerFace: 'none', legend: true, name: 'Zero' });
  if (p.re.length) ip.plot.add(ax, { type: 'line', x: p.re, y: p.im, color: '#0072BD', lineStyle: 'none', lineWidth: 1, marker: 'x', markerSize: 8, markerFace: 'none', legend: true, name: 'Pole' });
  // multiplicities
  for (const r of [z, p]) {
    const seen = new Map<string, { x: number; y: number; n: number }>();
    r.re.forEach((x, k) => { const key = `${x.toFixed(6)},${r.im[k].toFixed(6)}`; const e = seen.get(key); if (e) e.n++; else seen.set(key, { x, y: r.im[k], n: 1 }); });
    for (const e of seen.values()) if (e.n > 1) ax.texts.push({ x: e.x, y: e.y, s: `  ${e.n}`, size: 9 });
  }
  const ext = Math.max(1, ...z.re.map(Math.abs), ...z.im.map(Math.abs), ...p.re.map(Math.abs), ...p.im.map(Math.abs)) * 1.15;
  ax.xlim = [-ext, ext];
  ax.ylim = [-ext, ext];
  return [];
});
// zp2sos and friends are outside this lab
void V; void polyFromRoots; void MError;
