// Element-wise and matrix arithmetic on numeric arrays, with MATLAB's implicit expansion
// (a row combined with a column fills a matrix) and complex results where MATLAB gives them.
import { type Cls, type Mat, MError, err, mat, tidy } from './values';
import { solve } from './linalg';

const INCOMPATIBLE = 'Arrays have incompatible sizes for this operation.';

function outSize(a: Mat, b: Mat, op: string): [number, number] {
  const r = a.r === b.r ? a.r : a.r === 1 ? b.r : b.r === 1 ? a.r : -1;
  const c = a.c === b.c ? a.c : a.c === 1 ? b.c : b.c === 1 ? a.c : -1;
  if (r < 0 || c < 0) {
    const e = new MError(INCOMPATIBLE);
    void op;
    e.hint = `The two sides are ${a.r}×${a.c} and ${b.r}×${b.c}. Element-wise operations need equal sizes, or a size of 1 in each dimension where they differ.`;
    throw e;
  }
  return [r, c];
}

/** index maps for implicit expansion */
function idx(a: Mat, r: number, c: number): Int32Array | null {
  if (a.r === r && a.c === c) return null;
  const out = new Int32Array(r * c);
  for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) out[i + j * r] = (a.r === 1 ? 0 : i) + (a.c === 1 ? 0 : j) * a.r;
  return out;
}

type RF = (x: number, y: number) => number;
type CF = (ar: number, ai: number, br: number, bi: number, o: number[]) => void;

export function elementwise(a: Mat, b: Mat, op: string, fr: RF, fc: CF | null, cls: Cls = 'double', complex = false): Mat {
  const [r, c] = outSize(a, b, op);
  const n = r * c;
  const out = mat(r, c, undefined, null, cls);
  const ia = idx(a, r, c), ib = idx(b, r, c);
  const as = a.r * a.c === 1, bs = b.r * b.c === 1;
  if (!complex && !a.im && !b.im) {
    const A = a.re, B = b.re, O = out.re;
    if (as && bs) O[0] = fr(A[0], B[0]);
    else if (as) { const x = A[0]; for (let k = 0; k < n; k++) O[k] = fr(x, B[ib ? ib[k] : k]); }
    else if (bs) { const y = B[0]; for (let k = 0; k < n; k++) O[k] = fr(A[ia ? ia[k] : k], y); }
    else for (let k = 0; k < n; k++) O[k] = fr(A[ia ? ia[k] : k], B[ib ? ib[k] : k]);
    return out;
  }
  if (!fc) return err(`This operation does not accept complex numbers.`, op);
  const im = new Float64Array(n);
  const o = [0, 0];
  for (let k = 0; k < n; k++) {
    const ka = ia ? ia[k] : as ? 0 : k, kb = ib ? ib[k] : bs ? 0 : k;
    fc(a.re[ka], a.im ? a.im[ka] : 0, b.re[kb], b.im ? b.im[kb] : 0, o);
    out.re[k] = o[0];
    im[k] = o[1];
  }
  out.im = im;
  return cls === 'double' ? tidy(out) : out;
}

// ---- complex helpers ----
export function cdiv(ar: number, ai: number, br: number, bi: number, o: number[]) {
  if (bi === 0) { o[0] = ar / br; o[1] = ai / br; return; }
  if (br === 0) { o[0] = ai / bi; o[1] = -ar / bi; return; }
  if (Math.abs(br) >= Math.abs(bi)) {
    const r = bi / br, d = br + bi * r;
    o[0] = (ar + ai * r) / d; o[1] = (ai - ar * r) / d;
  } else {
    const r = br / bi, d = bi + br * r;
    o[0] = (ar * r + ai) / d; o[1] = (ai * r - ar) / d;
  }
}
export function cpow(ar: number, ai: number, br: number, bi: number, o: number[]) {
  if (bi === 0 && Number.isInteger(br) && Math.abs(br) <= 1024) {
    // integer powers by repeated squaring: (1i)^2 is exactly -1
    let n = Math.abs(br), xr = ar, xi = ai, rr = 1, ri = 0;
    while (n > 0) {
      if (n & 1) { const t = rr * xr - ri * xi; ri = rr * xi + ri * xr; rr = t; }
      const t = xr * xr - xi * xi; xi = 2 * xr * xi; xr = t;
      n >>= 1;
    }
    if (br < 0) cdiv(1, 0, rr, ri, o);
    else { o[0] = rr; o[1] = ri; }
    return;
  }
  if (ar === 0 && ai === 0) {
    if (br > 0) { o[0] = 0; o[1] = 0; } else if (br === 0 && bi === 0) { o[0] = 1; o[1] = 0; } else { o[0] = Infinity; o[1] = 0; }
    return;
  }
  const lr = Math.log(Math.hypot(ar, ai)), li = Math.atan2(ai, ar);
  const er = br * lr - bi * li, ei = br * li + bi * lr;
  const m = Math.exp(er);
  o[0] = m * Math.cos(ei); o[1] = m * Math.sin(ei);
}

const add: CF = (ar, ai, br, bi, o) => { o[0] = ar + br; o[1] = ai + bi; };
const sub: CF = (ar, ai, br, bi, o) => { o[0] = ar - br; o[1] = ai - bi; };
const mul: CF = (ar, ai, br, bi, o) => { o[0] = ar * br - ai * bi; o[1] = ar * bi + ai * br; };

export const plus = (a: Mat, b: Mat) => elementwise(a, b, 'plus', (x, y) => x + y, add);
export const minus = (a: Mat, b: Mat) => elementwise(a, b, 'minus', (x, y) => x - y, sub);
export const times = (a: Mat, b: Mat) => elementwise(a, b, 'times', (x, y) => x * y, mul);
export const rdivide = (a: Mat, b: Mat) => elementwise(a, b, 'rdivide', (x, y) => x / y, cdiv);
export const ldivide = (a: Mat, b: Mat) => elementwise(b, a, 'ldivide', (x, y) => x / y, cdiv);

export function power(a: Mat, b: Mat): Mat {
  // a negative base with a non-integer exponent gives a complex result, as in MATLAB: (-8)^(1/3)
  let complex = !!(a.im || b.im);
  if (!complex) {
    const [r, c] = outSize(a, b, 'power');
    const ia = idx(a, r, c), ib = idx(b, r, c);
    const as = a.r * a.c === 1, bs = b.r * b.c === 1;
    for (let k = 0; k < r * c && !complex; k++) {
      const x = a.re[ia ? ia[k] : as ? 0 : k], y = b.re[ib ? ib[k] : bs ? 0 : k];
      if (x < 0 && !Number.isInteger(y) && Number.isFinite(y)) complex = true;
    }
  }
  return elementwise(a, b, 'power', Math.pow, cpow, 'double', complex);
}

const cmpReal = (f: RF): CF => (ar, _ai, br, _bi, o) => { o[0] = f(ar, br); o[1] = 0; };
export const lt = (a: Mat, b: Mat) => elementwise(a, b, 'lt', (x, y) => (x < y ? 1 : 0), cmpReal((x, y) => (x < y ? 1 : 0)), 'logical');
export const le = (a: Mat, b: Mat) => elementwise(a, b, 'le', (x, y) => (x <= y ? 1 : 0), cmpReal((x, y) => (x <= y ? 1 : 0)), 'logical');
export const gt = (a: Mat, b: Mat) => elementwise(a, b, 'gt', (x, y) => (x > y ? 1 : 0), cmpReal((x, y) => (x > y ? 1 : 0)), 'logical');
export const ge = (a: Mat, b: Mat) => elementwise(a, b, 'ge', (x, y) => (x >= y ? 1 : 0), cmpReal((x, y) => (x >= y ? 1 : 0)), 'logical');
export const eq = (a: Mat, b: Mat) => elementwise(a, b, 'eq', (x, y) => (x === y ? 1 : 0), (ar, ai, br, bi, o) => { o[0] = ar === br && ai === bi ? 1 : 0; o[1] = 0; }, 'logical');
export const ne = (a: Mat, b: Mat) => elementwise(a, b, 'ne', (x, y) => (x !== y ? 1 : 0), (ar, ai, br, bi, o) => { o[0] = ar !== br || ai !== bi ? 1 : 0; o[1] = 0; }, 'logical');

function logicalOf(x: number, y = 0): number {
  if (Number.isNaN(x)) err("NaN's cannot be converted to logicals.");
  return x !== 0 || y !== 0 ? 1 : 0;
}
export const and = (a: Mat, b: Mat) => elementwise(a, b, 'and', (x, y) => logicalOf(x) & logicalOf(y), (ar, ai, br, bi, o) => { o[0] = logicalOf(ar, ai) & logicalOf(br, bi); o[1] = 0; }, 'logical');
export const or = (a: Mat, b: Mat) => elementwise(a, b, 'or', (x, y) => logicalOf(x) | logicalOf(y), (ar, ai, br, bi, o) => { o[0] = logicalOf(ar, ai) | logicalOf(br, bi); o[1] = 0; }, 'logical');
export const xor = (a: Mat, b: Mat) => elementwise(a, b, 'xor', (x, y) => logicalOf(x) ^ logicalOf(y), (ar, ai, br, bi, o) => { o[0] = logicalOf(ar, ai) ^ logicalOf(br, bi); o[1] = 0; }, 'logical');

export function not(a: Mat): Mat {
  const out = mat(a.r, a.c, undefined, null, 'logical');
  for (let k = 0; k < a.re.length; k++) out.re[k] = logicalOf(a.re[k], a.im ? a.im[k] : 0) ? 0 : 1;
  return out;
}
export function neg(a: Mat): Mat {
  const out = mat(a.r, a.c);
  for (let k = 0; k < a.re.length; k++) out.re[k] = -a.re[k];
  if (a.im) { out.im = new Float64Array(a.im.length); for (let k = 0; k < a.im.length; k++) out.im[k] = -a.im[k]; }
  return out;
}
export function uplus(a: Mat): Mat {
  return { k: 'mat', r: a.r, c: a.c, re: a.re.slice(), im: a.im ? a.im.slice() : null, cls: a.cls === 'logical' || a.cls === 'char' ? 'double' : a.cls };
}

export function transpose(a: Mat, conj: boolean): Mat {
  const out: Mat = { k: 'mat', r: a.c, c: a.r, re: new Float64Array(a.re.length), im: a.im ? new Float64Array(a.re.length) : null, cls: a.cls };
  for (let i = 0; i < a.r; i++) for (let j = 0; j < a.c; j++) {
    out.re[j + i * a.c] = a.re[i + j * a.r];
    if (a.im) out.im![j + i * a.c] = conj ? -a.im[i + j * a.r] : a.im[i + j * a.r];
  }
  return out;
}

export function mtimes(a: Mat, b: Mat): Mat {
  if (a.r * a.c === 1 || b.r * b.c === 1) return times(a, b);
  if (a.c !== b.r) {
    return err('Incorrect dimensions for matrix multiplication. Check that the number of columns in the first matrix matches the number of rows in the second matrix. To operate on each element of the matrix individually, use TIMES (.*) for elementwise multiplication.', '*');
  }
  const r = a.r, c = b.c, n = a.c;
  const out = mat(r, c);
  const cx = !!(a.im || b.im);
  const im = cx ? new Float64Array(r * c) : null;
  for (let j = 0; j < c; j++) for (let k = 0; k < n; k++) {
    const br = b.re[k + j * n], bi = b.im ? b.im[k + j * n] : 0;
    if (br === 0 && bi === 0) continue;
    for (let i = 0; i < r; i++) {
      const ar = a.re[i + k * r], ai = a.im ? a.im[i + k * r] : 0;
      out.re[i + j * r] += ar * br - ai * bi;
      if (im) im[i + j * r] += ar * bi + ai * br;
    }
  }
  out.im = im;
  return tidy(out);
}

export function mldivide(a: Mat, b: Mat): Mat {
  if (a.r * a.c === 1) return ldivide(a, b);
  if (a.r !== b.r) return err('Matrix dimensions must agree.', '\\');
  return solve(a, b);
}
export function mrdivide(a: Mat, b: Mat): Mat {
  if (b.r * b.c === 1) return rdivide(a, b);
  if (a.c !== b.c) return err('Matrix dimensions must agree.', '/');
  // a/b = (b' \ a')'
  return transpose(solve(transpose(b, false), transpose(a, false)), false);
}

export function identity(n: number): Mat {
  const m = mat(n, n);
  for (let i = 0; i < n; i++) m.re[i + i * n] = 1;
  return m;
}

export function mpower(a: Mat, b: Mat): Mat {
  if (a.r * a.c === 1 && b.r * b.c === 1) return power(a, b);
  if (a.r === a.c && b.r * b.c === 1 && !b.im && Number.isInteger(b.re[0])) {
    let n = Math.abs(b.re[0]);
    let x = a, res = identity(a.r);
    while (n > 0) {
      if (n & 1) res = mtimes(res, x);
      x = mtimes(x, x);
      n >>= 1;
    }
    return b.re[0] < 0 ? solve(res, identity(a.r)) : res;
  }
  return err('Incorrect dimensions for raising a matrix to a power. Check that the matrix is square and the power is a scalar. To operate on each element of the matrix individually, use POWER (.^) for elementwise power.', '^');
}
