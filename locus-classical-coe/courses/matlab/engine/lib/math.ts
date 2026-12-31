// Elementary maths, reductions, array construction and linear algebra.
import { def, hcat, vcat, type Interp } from '../interp';
import {
  type Mat, type Value, MError, bool, cell, col, empty, err, isChar, mat, num, row, scalarOf, str, tidy, toMat, toStr,
} from '../values';
import * as O from '../ops';
import { det, eigSym, eigvals, eigvecs, expm, fromRM, isSymmetric, polyFromRoots, roots, solve, toRM } from '../linalg';
import { V, fn as sfn, sym, toSym, symDouble } from '../sym';

type C = [number, number];
const M = (v: Value, f: string, what = 'input') => toMat(v, f, what);

// ---- complex helpers ----
const cexp = (r: number, i: number): C => { const m = Math.exp(r); return i === 0 ? [m, 0] : [m * Math.cos(i), m * Math.sin(i)]; };
const clog = (r: number, i: number): C => [Math.log(Math.hypot(r, i)), Math.atan2(i, r)];
const csqrt = (r: number, i: number): C => {
  if (i === 0) return r >= 0 ? [Math.sqrt(r), 0] : [0, Math.sqrt(-r)];
  const m = Math.hypot(r, i);
  const a = Math.sqrt((m + r) / 2), b = Math.sign(i) * Math.sqrt((m - r) / 2);
  return [a, b];
};
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a: C, b: C): C => { const o = [0, 0]; O.cdiv(a[0], a[1], b[0], b[1], o); return [o[0], o[1]]; };
const csin = (r: number, i: number): C => [Math.sin(r) * Math.cosh(i), Math.cos(r) * Math.sinh(i)];
const ccos = (r: number, i: number): C => [Math.cos(r) * Math.cosh(i), -Math.sin(r) * Math.sinh(i)];
// asin z = -i log(iz + sqrt(1 - z^2)); acos z = pi/2 - asin z
const casin = (r: number, i: number): C => {
  const z2 = cmul([r, i], [r, i]);
  const s = csqrt(1 - z2[0], -z2[1]);
  const l = clog(-i + s[0], r + s[1]);
  return [l[1], -l[0]];
};

/** apply a function element-wise; fc handles complex input (or real input that leaves the real line) */
function map(m: Mat, fr: (x: number) => number, fc: ((r: number, i: number) => C) | null, needsComplex?: (x: number) => boolean): Mat {
  const n = m.r * m.c;
  const out = mat(m.r, m.c);
  if (!m.im && !(needsComplex && fc && m.re.some(needsComplex))) {
    for (let k = 0; k < n; k++) out.re[k] = fr(m.re[k]);
    return out;
  }
  if (!fc) return err('This function does not accept complex numbers.');
  out.im = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const [a, b] = fc(m.re[k], m.im ? m.im[k] : 0);
    out.re[k] = a; out.im[k] = b;
  }
  return tidy(out);
}

/** define an element-wise maths function that also builds symbolic expressions */
function elem(name: string, fr: (x: number) => number, fc: ((r: number, i: number) => C) | null = null, needsComplex?: (x: number) => boolean) {
  def(name, (args) => {
    if (args.length < 1) err('Not enough input arguments.');
    if (args.length > 1) err('Too many input arguments.');
    const a = args[0];
    if (a.k === 'sym') return [sym(sfn(name, [a.e]))];
    if (a.k === 'lti') err(`${name} does not accept a model. To evaluate a model, use evalfr, freqresp or bode.`);
    if (a.k === 'fn') {
      const e = new MError(`Invalid argument: ${name} needs numbers, not a function handle.`);
      e.hint = `Call the function first, for example ${name}(f(t)), or build a new one: g = @(t) ${name}(f(t)).`;
      throw e;
    }
    return [map(M(a, name), fr, fc, needsComplex)];
  });
}

elem('exp', Math.exp, cexp);
elem('log', Math.log, clog, (x) => x < 0);
elem('log10', Math.log10, (r, i) => { const l = clog(r, i); return [l[0] / Math.LN10, l[1] / Math.LN10]; }, (x) => x < 0);
elem('log2', Math.log2, (r, i) => { const l = clog(r, i); return [l[0] / Math.LN2, l[1] / Math.LN2]; }, (x) => x < 0);
elem('log1p', Math.log1p);
elem('expm1', Math.expm1);
elem('sqrt', Math.sqrt, csqrt, (x) => x < 0);
elem('sin', Math.sin, csin);
elem('cos', Math.cos, ccos);
elem('tan', Math.tan, (r, i) => cdiv(csin(r, i), ccos(r, i)));
elem('sec', (x) => 1 / Math.cos(x));
elem('csc', (x) => 1 / Math.sin(x));
elem('cot', (x) => 1 / Math.tan(x));
elem('asin', Math.asin, casin, (x) => Math.abs(x) > 1);
elem('acos', Math.acos, (r, i) => { const a = casin(r, i); return [Math.PI / 2 - a[0], -a[1]]; }, (x) => Math.abs(x) > 1);
elem('atan', Math.atan);
elem('sinh', Math.sinh, (r, i) => [Math.sinh(r) * Math.cos(i), Math.cosh(r) * Math.sin(i)]);
elem('cosh', Math.cosh, (r, i) => [Math.cosh(r) * Math.cos(i), Math.sinh(r) * Math.sin(i)]);
elem('tanh', Math.tanh);
elem('asinh', Math.asinh);
elem('acosh', Math.acosh);
elem('atanh', Math.atanh);
elem('sind', (x) => (Number.isInteger(x / 180) ? 0 : Math.sin((x * Math.PI) / 180)));
elem('cosd', (x) => (Number.isInteger((x - 90) / 180) ? 0 : Math.cos((x * Math.PI) / 180)));
elem('tand', (x) => Math.tan((x * Math.PI) / 180));
elem('asind', (x) => (Math.asin(x) * 180) / Math.PI);
elem('acosd', (x) => (Math.acos(x) * 180) / Math.PI);
elem('atand', (x) => (Math.atan(x) * 180) / Math.PI);
elem('deg2rad', (x) => (x * Math.PI) / 180);
elem('rad2deg', (x) => (x * 180) / Math.PI);
elem('mag2db', (x) => 20 * Math.log10(x));
elem('db2mag', (x) => Math.pow(10, x / 20));
elem('pow2', (x) => Math.pow(2, x));
elem('gamma', gammaFn);
elem('factorial', (x) => {
  if (x < 0 || !Number.isInteger(x)) err('N must be an array of real non-negative integers.', 'factorial');
  let f = 1;
  for (let k = 2; k <= x; k++) f *= k;
  return f;
});
elem('fix', Math.trunc, (r, i) => [Math.trunc(r), Math.trunc(i)]);
elem('floor', Math.floor, (r, i) => [Math.floor(r), Math.floor(i)]);
elem('ceil', Math.ceil, (r, i) => [Math.ceil(r), Math.ceil(i)]);
elem('sign', Math.sign, (r, i) => { const m = Math.hypot(r, i); return m ? [r / m, i / m] : [0, 0]; });
elem('isprime', (x) => (isPrime(x) ? 1 : 0));

function gammaFn(x: number): number {
  if (Number.isInteger(x)) {
    if (x <= 0) return Infinity;
    let f = 1;
    for (let k = 2; k < x; k++) f *= k;
    return f;
  }
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaFn(1 - x));
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a;
}
function isPrime(x: number) {
  if (x < 2 || !Number.isInteger(x)) return false;
  for (let k = 2; k * k <= x; k++) if (x % k === 0) return false;
  return true;
}

def('round', (args) => {
  const a = args[0];
  if (a.k === 'sym') return [sym(sfn('round', [a.e]))];
  const m = M(a, 'round');
  const d = args.length > 1 ? scalarOf(args[1], 'round') : 0;
  const f = Math.pow(10, d);
  // MATLAB rounds halves away from zero
  const r = (x: number) => (Math.sign(x) * Math.round(Math.abs(x) * f)) / f;
  return [map(m, r, (re, im) => [r(re), r(im)])];
});
def('abs', (args) => {
  const a = args[0];
  if (a.k === 'sym') return [sym(sfn('abs', [a.e]))];
  const m = M(a, 'abs');
  const out = mat(m.r, m.c);
  for (let k = 0; k < out.re.length; k++) out.re[k] = m.im ? Math.hypot(m.re[k], m.im[k]) : Math.abs(m.re[k]);
  return [out];
});
def('angle', (args) => {
  const m = M(args[0], 'angle');
  const out = mat(m.r, m.c);
  for (let k = 0; k < out.re.length; k++) out.re[k] = Math.atan2(m.im ? m.im[k] : 0, m.re[k]);
  return [out];
});
def('real', (args) => {
  if (args[0].k === 'sym') return [sym(sfn('real', [args[0].e]))];
  const m = M(args[0], 'real'); return [mat(m.r, m.c, m.re.slice())];
});
def('imag', (args) => {
  if (args[0].k === 'sym') return [sym(sfn('imag', [args[0].e]))];
  const m = M(args[0], 'imag'); return [mat(m.r, m.c, m.im ? m.im.slice() : new Float64Array(m.r * m.c))];
});
def('conj', (args) => {
  if (args[0].k === 'sym') return [sym(sfn('conj', [args[0].e]))];
  const m = M(args[0], 'conj');
  return [tidy(mat(m.r, m.c, m.re.slice(), m.im ? m.im.map((x) => -x) : null))];
});
def('complex', (args) => {
  const a = M(args[0], 'complex'), b = args[1] ? M(args[1], 'complex') : mat(a.r, a.c);
  const out = O.plus(a, O.times(b, { k: 'mat', r: 1, c: 1, re: Float64Array.of(0), im: Float64Array.of(1), cls: 'double' }));
  if (!out.im) out.im = new Float64Array(out.re.length);
  return [out];
});
def('isreal', (args) => [bool(args[0].k === 'mat' && !args[0].im)]);

function binaryElem(name: string, f: (x: number, y: number) => number) {
  def(name, (args) => {
    if (args.length < 2) err('Not enough input arguments.');
    return [O.elementwise(M(args[0], name), M(args[1], name), name, f, null)];
  });
}
binaryElem('mod', (a, b) => (b === 0 ? a : a - Math.floor(a / b) * b));
binaryElem('rem', (a, b) => (b === 0 ? NaN : a - Math.trunc(a / b) * b));
binaryElem('atan2', Math.atan2);
binaryElem('hypot', Math.hypot);
binaryElem('nthroot', (x, n) => (x < 0 && n % 2 === 1 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n)));
binaryElem('gcd', (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; });
binaryElem('lcm', (a, b) => { let x = Math.abs(a), y = Math.abs(b); const p = x * y; while (y) [x, y] = [y, x % y]; return x ? p / x : 0; });
binaryElem('nchoosek', (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); });

// function forms of the operators
const opFn = (name: string, f: (a: Mat, b: Mat) => Mat, op: string) => def(name, (args, _n, ip) => {
  if (args.length < 2) err('Not enough input arguments.');
  return [args[0].k === 'mat' && args[1].k === 'mat' ? f(args[0], args[1]) : ip.binop(op, args[0], args[1])];
});
opFn('plus', O.plus, '+'); opFn('minus', O.minus, '-'); opFn('times', O.times, '.*'); opFn('rdivide', O.rdivide, './');
opFn('ldivide', O.ldivide, '.\\'); opFn('power', O.power, '.^'); opFn('mtimes', O.mtimes, '*'); opFn('mrdivide', O.mrdivide, '/');
opFn('mldivide', O.mldivide, '\\'); opFn('mpower', O.mpower, '^'); opFn('eq', O.eq, '=='); opFn('ne', O.ne, '~=');
opFn('lt', O.lt, '<'); opFn('le', O.le, '<='); opFn('gt', O.gt, '>'); opFn('ge', O.ge, '>='); opFn('and', O.and, '&'); opFn('or', O.or, '|');
def('xor', (args) => [O.xor(M(args[0], 'xor'), M(args[1], 'xor'))]);
def('not', (args) => [O.not(M(args[0], 'not'))]);
def('uminus', (args) => [O.neg(M(args[0], 'uminus'))]);
def('transpose', (args) => [O.transpose(M(args[0], 'transpose'), false)]);
def('ctranspose', (args) => [O.transpose(M(args[0], 'ctranspose'), true)]);

// ---- predicates ----
const pred = (name: string, f: (x: number, i: number) => boolean) => def(name, (args) => {
  const m = M(args[0], name);
  const out = mat(m.r, m.c, undefined, null, 'logical');
  for (let k = 0; k < out.re.length; k++) out.re[k] = f(m.re[k], m.im ? m.im[k] : 0) ? 1 : 0;
  return [out];
});
pred('isnan', (x, i) => Number.isNaN(x) || Number.isNaN(i));
pred('isinf', (x, i) => (!Number.isFinite(x) && !Number.isNaN(x)) || (!Number.isFinite(i) && !Number.isNaN(i)));
pred('isfinite', (x, i) => Number.isFinite(x) && Number.isFinite(i));

// ---- constants ----
const constant = (name: string, v: number) => def(name, (args) => {
  if (!args.length) return [num(v)];
  return [fill(args, v, name)];
});
constant('pi', Math.PI);
constant('Inf', Infinity); constant('inf', Infinity);
constant('NaN', NaN); constant('nan', NaN);
constant('eps', 2.220446049250313e-16);
constant('realmax', Number.MAX_VALUE);
constant('realmin', 2.2250738585072014e-308);
constant('intmax', 2147483647);
def(['i', 'j', '1i'], () => [{ k: 'mat', r: 1, c: 1, re: Float64Array.of(0), im: Float64Array.of(1), cls: 'double' }]);
def('true', (args) => [args.length ? { ...fill(args, 1, 'true'), cls: 'logical' } : bool(true)]);
def('false', (args) => [args.length ? { ...fill(args, 0, 'false'), cls: 'logical' } : bool(false)]);

/** sizes from zeros(n), zeros(r, c), zeros([r c]) */
export function sizeArgs(args: Value[], name: string): [number, number] {
  const nums = args.filter((a) => !(a.k === 'mat' && a.cls === 'char'));
  if (!nums.length) return [1, 1];
  const toN = (v: Value) => {
    const x = scalarOf(v, name, 'size');
    if (!Number.isFinite(x) || x < 0) err('Size inputs must be finite non-negative integers.', name);
    return Math.floor(x);
  };
  if (nums.length === 1) {
    const m = M(nums[0], name, 'size');
    if (m.r * m.c === 1) { const n = toN(m); return [n, n]; }
    if (m.r * m.c >= 2) return [Math.max(0, Math.floor(m.re[0])), Math.max(0, Math.floor(m.re[1]))];
  }
  return [toN(nums[0]), toN(nums[1])];
}
function fill(args: Value[], v: number, name: string): Mat {
  const [r, c] = sizeArgs(args, name);
  const m = mat(r, c);
  if (v !== 0) m.re.fill(v);
  return m;
}
def('zeros', (args) => [fill(args, 0, 'zeros')]);
def('ones', (args) => [fill(args, 1, 'ones')]);
def('magic', (args) => {
  const n = Math.round(scalarOf(args[0], 'magic'));
  const M = mat(n, n);
  const set = (i: number, j: number, v: number) => { M.re[i + j * n] = v; };
  if (n < 1) return [mat(0, 0)];
  if (n === 2) { set(0, 0, 4); set(0, 1, 3); set(1, 0, 1); set(1, 1, 2); return [M]; }
  if (n % 2 === 1) {
    // the arrangement MATLAB's magic uses for odd n
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) {
      const A = ((i + j - (n + 3) / 2) % n + n) % n, B = ((i + 2 * j - 2) % n + n) % n;
      set(i - 1, j - 1, n * A + B + 1);
    }
    return [M];
  }
  if (n % 4 === 0) {
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) {
      const v = (i - 1) * n + j;
      const keep = Math.floor((i % 4) / 2) === Math.floor((j % 4) / 2);
      set(i - 1, j - 1, keep ? n * n + 1 - v : v);
    }
    return [M];
  }
  // singly even: LUX method through four odd squares
  const p = n / 2;
  const sub: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 1; i <= p; i++) for (let j = 1; j <= p; j++) {
    const A = ((i + j - (p + 3) / 2) % p + p) % p, B = ((i + 2 * j - 2) % p + p) % p;
    sub[i - 1][j - 1] = p * A + B + 1;
  }
  const add = [0, 2, 3, 1].map((k) => k * p * p);
  for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) {
    set(i, j, sub[i][j] + add[0]); set(i + p, j + p, sub[i][j] + add[3]);
    set(i, j + p, sub[i][j] + add[1]); set(i + p, j, sub[i][j] + add[2]);
  }
  const k = (n - 2) / 4;
  for (let i = 0; i < p; i++) {
    const cols = [...Array.from({ length: k }, (_, q) => q), ...Array.from({ length: k - 1 }, (_, q) => n - 1 - q)];
    for (const j0 of cols) {
      let j = j0;
      if (i === Math.floor(p / 2) && j0 < k) j = j0 + 1;
      const a = M.re[i + j * n]; M.re[i + j * n] = M.re[i + p + j * n]; M.re[i + p + j * n] = a;
    }
  }
  return [M];
});
def('eye', (args) => {
  const [r, c] = sizeArgs(args, 'eye');
  const m = mat(r, c);
  for (let k = 0; k < Math.min(r, c); k++) m.re[k + k * r] = 1;
  return [m];
});
def('cell', (args) => { const [r, c] = sizeArgs(args, 'cell'); return [cell(r, c)]; });

// ---- random numbers: Mersenne Twister with MATLAB's default seed, so rand starts 0.8147, 0.9058, … ----
class MT {
  mt = new Uint32Array(624);
  idx = 625;
  gauss: number | null = null;
  constructor(seed: number) { this.seed(seed); }
  seed(s: number) {
    this.mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) {
      const prev = this.mt[i - 1] ^ (this.mt[i - 1] >>> 30);
      this.mt[i] = (Math.imul(1812433253, prev) + i) >>> 0;
    }
    this.idx = 624;
    this.gauss = null;
  }
  u32(): number {
    if (this.idx >= 624) {
      for (let i = 0; i < 624; i++) {
        const y = (this.mt[i] & 0x80000000) | (this.mt[(i + 1) % 624] & 0x7fffffff);
        this.mt[i] = this.mt[(i + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.idx = 0;
    }
    let y = this.mt[this.idx++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }
  next(): number {
    const a = this.u32() >>> 5, b = this.u32() >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  }
  normal(): number {
    if (this.gauss !== null) { const g = this.gauss; this.gauss = null; return g; }
    let u, v, s;
    do { u = 2 * this.next() - 1; v = 2 * this.next() - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    const f = Math.sqrt((-2 * Math.log(s)) / s);
    this.gauss = v * f;
    return u * f;
  }
}
const rngOf = (ip: Interp): MT => {
  if (!ip.rng) {
    const m = new MT(5489);
    ip.rng = { next: () => m.next(), reset: (s) => m.seed(s) };
    (ip.rng as unknown as { mt: MT }).mt = m;
  }
  return (ip.rng as unknown as { mt: MT }).mt;
};
def('rand', (args, _n, ip) => { const m = fill(args, 0, 'rand'); const g = rngOf(ip); for (let k = 0; k < m.re.length; k++) m.re[k] = g.next(); return [m]; });
def('randn', (args, _n, ip) => { const m = fill(args, 0, 'randn'); const g = rngOf(ip); for (let k = 0; k < m.re.length; k++) m.re[k] = g.normal(); return [m]; });
def('randi', (args, _n, ip) => {
  const lim = M(args[0], 'randi');
  const [lo, hi] = lim.r * lim.c >= 2 ? [lim.re[0], lim.re[1]] : [1, lim.re[0]];
  const m = fill(args.slice(1), 0, 'randi');
  const g = rngOf(ip);
  for (let k = 0; k < m.re.length; k++) m.re[k] = lo + Math.floor(g.next() * (hi - lo + 1));
  return [m];
});
def('rng', (args, _n, ip) => {
  const g = rngOf(ip);
  if (!args.length || (isChar(args[0]) && toStr(args[0]) === 'default')) { g.seed(5489); return []; }
  if (isChar(args[0]) && toStr(args[0]) === 'shuffle') { g.seed(Date.now() >>> 0); return []; }
  const s = scalarOf(args[0], 'rng');
  g.seed(s === 0 ? 5489 : s);
  return [];
});

// ---- ranges ----
def('linspace', (args) => {
  if (args.length < 2) err('Not enough input arguments.');
  const a = scalarOf(args[0], 'linspace'), b = scalarOf(args[1], 'linspace');
  const n = args.length > 2 ? Math.floor(scalarOf(args[2], 'linspace')) : 100;
  if (n < 1) return [mat(1, 0)];
  if (n > 4_000_000) err('Too many points for this lab.', 'linspace');
  const out = mat(1, n);
  for (let k = 0; k < n; k++) out.re[k] = n === 1 ? b : a + (k * (b - a)) / (n - 1);
  if (n > 1) out.re[n - 1] = b;
  return [out];
});
def('logspace', (args) => {
  const a = scalarOf(args[0], 'logspace');
  let b = scalarOf(args[1], 'logspace');
  const n = args.length > 2 ? Math.floor(scalarOf(args[2], 'logspace')) : 50;
  if (b === Math.PI) b = Math.log10(Math.PI);
  const out = mat(1, n);
  for (let k = 0; k < n; k++) out.re[k] = Math.pow(10, n === 1 ? b : a + (k * (b - a)) / (n - 1));
  return [out];
});
def('colon', (args) => {
  const a = scalarOf(args[0], 'colon');
  if (args.length === 2) return [colonOf(a, 1, scalarOf(args[1], 'colon'))];
  return [colonOf(a, scalarOf(args[1], 'colon'), scalarOf(args[2], 'colon'))];
});
import { colon as colonOf } from '../interp';

// ---- size and shape ----
def('size', (args, nargout) => {
  const v = args[0];
  const [r, c] = v.k === 'mat' || v.k === 'cell' ? [v.r, v.c] : [1, 1];
  if (args.length > 1) {
    const d = scalarOf(args[1], 'size');
    return [num(d === 1 ? r : d === 2 ? c : 1)];
  }
  if (nargout <= 1) return [row([r, c])];
  const out = [num(r), num(c)];
  for (let k = 2; k < nargout; k++) out.push(num(1));
  return out;
});
def('length', (args) => {
  const v = args[0];
  const [r, c] = v.k === 'mat' || v.k === 'cell' ? [v.r, v.c] : [1, 1];
  return [num(r * c === 0 ? 0 : Math.max(r, c))];
});
def('numel', (args) => { const v = args[0]; return [num(v.k === 'mat' || v.k === 'cell' ? v.r * v.c : 1)]; });
def('ndims', () => [num(2)]);
def('isempty', (args) => { const v = args[0]; return [bool((v.k === 'mat' || v.k === 'cell') && v.r * v.c === 0)]; });
const shapePred = (name: string, f: (r: number, c: number) => boolean) => def(name, (args) => {
  const v = args[0];
  const [r, c] = v.k === 'mat' || v.k === 'cell' ? [v.r, v.c] : [1, 1];
  return [bool(f(r, c))];
});
shapePred('isscalar', (r, c) => r === 1 && c === 1);
shapePred('isvector', (r, c) => (r === 1 || c === 1) && r * c >= 1);
shapePred('isrow', (r) => r === 1);
shapePred('iscolumn', (_r, c) => c === 1);
shapePred('ismatrix', () => true);
shapePred('issquare', (r, c) => r === c);

def('reshape', (args) => {
  const v = args[0];
  const [r0, c0] = args.length === 2 ? sizeArgs([args[1]], 'reshape') : [args[1], args[2]].map((a) => (a.k === 'mat' && a.r * a.c === 0 ? -1 : scalarOf(a, 'reshape')));
  const n = v.k === 'mat' || v.k === 'cell' ? v.r * v.c : 1;
  let r = r0, c = c0;
  if (r < 0) r = n / c;
  if (c < 0) c = n / r;
  if (r * c !== n || !Number.isInteger(r) || !Number.isInteger(c)) err(`Number of elements must not change. Use [] as one of the size inputs to automatically calculate the appropriate size for that dimension.`, 'reshape');
  if (v.k === 'cell') return [cell(r, c, v.v.slice())];
  const m = M(v, 'reshape');
  const out = mat(r, c, m.re.slice(), m.im ? m.im.slice() : null, m.cls);
  return [out];
});
def('repmat', (args) => {
  const m = M(args[0], 'repmat');
  const [a, b] = args.length === 2 ? sizeArgs([args[1]], 'repmat') : [scalarOf(args[1], 'repmat'), scalarOf(args[2], 'repmat')];
  const r = m.r * a, c = m.c * b;
  const out = mat(r, c, undefined, m.im ? new Float64Array(r * c) : null, m.cls);
  for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) {
    const s = (i % m.r) + (j % m.c) * m.r;
    out.re[i + j * r] = m.re[s];
    if (m.im) out.im![i + j * r] = m.im[s];
  }
  return [out];
});
def(['fliplr', 'flipud', 'flip'], (args, _n, ip) => {
  void ip;
  return [flipAny(M(args[0], 'flip'), args.length > 1 ? scalarOf(args[1], 'flip') : 0)];
});
// fliplr and flipud fix the direction
def('fliplr', (args) => [flipAny(M(args[0], 'fliplr'), 2)]);
def('flipud', (args) => [flipAny(M(args[0], 'flipud'), 1)]);
function flipAny(m: Mat, dim: number): Mat {
  const d = dim || (m.r === 1 ? 2 : 1);
  const out = mat(m.r, m.c, undefined, m.im ? new Float64Array(m.re.length) : null, m.cls);
  for (let i = 0; i < m.r; i++) for (let j = 0; j < m.c; j++) {
    const si = d === 1 ? m.r - 1 - i : i, sj = d === 2 ? m.c - 1 - j : j;
    out.re[i + j * m.r] = m.re[si + sj * m.r];
    if (m.im) out.im![i + j * m.r] = m.im[si + sj * m.r];
  }
  return out;
}
def('circshift', (args) => {
  const m = M(args[0], 'circshift');
  const k = Math.round(scalarOf(args[1], 'circshift'));
  const dim = args.length > 2 ? scalarOf(args[2], 'circshift') : m.r === 1 ? 2 : 1;
  const out = mat(m.r, m.c, undefined, m.im ? new Float64Array(m.re.length) : null, m.cls);
  for (let i = 0; i < m.r; i++) for (let j = 0; j < m.c; j++) {
    const ti = dim === 1 ? (((i + k) % m.r) + m.r) % m.r : i, tj = dim === 2 ? (((j + k) % m.c) + m.c) % m.c : j;
    out.re[ti + tj * m.r] = m.re[i + j * m.r];
    if (m.im) out.im![ti + tj * m.r] = m.im[i + j * m.r];
  }
  return [out];
});
def('horzcat', (args) => [hcat(args)]);
def('vertcat', (args) => [vcat(args)]);
def('cat', (args) => {
  const d = scalarOf(args[0], 'cat');
  return [d === 1 ? vcat(args.slice(1)) : hcat(args.slice(1))];
});
def('diag', (args) => {
  const m = M(args[0], 'diag');
  const k = args.length > 1 ? scalarOf(args[1], 'diag') : 0;
  if (m.r === 1 || m.c === 1) {
    const n = m.r * m.c, sz = n + Math.abs(k);
    const out = mat(sz, sz);
    for (let i = 0; i < n; i++) {
      const r = k >= 0 ? i : i - k, c = k >= 0 ? i + k : i;
      out.re[r + c * sz] = m.re[i];
    }
    return [out];
  }
  const vals: number[] = [];
  for (let i = 0; i < m.r; i++) { const j = i + k; if (j >= 0 && j < m.c) vals.push(m.re[i + j * m.r]); }
  return [col(vals)];
});
def('triu', (args) => [triPart(M(args[0], 'triu'), args.length > 1 ? scalarOf(args[1], 'triu') : 0, true)]);
def('tril', (args) => [triPart(M(args[0], 'tril'), args.length > 1 ? scalarOf(args[1], 'tril') : 0, false)]);
function triPart(m: Mat, k: number, upper: boolean): Mat {
  const out = mat(m.r, m.c);
  for (let i = 0; i < m.r; i++) for (let j = 0; j < m.c; j++) if (upper ? j - i >= k : j - i <= k) out.re[i + j * m.r] = m.re[i + j * m.r];
  return out;
}
def('meshgrid', (args, nargout) => {
  const x = M(args[0], 'meshgrid'), y = args.length > 1 ? M(args[1], 'meshgrid') : x;
  const nx = x.r * x.c, ny = y.r * y.c;
  const X = mat(ny, nx), Y = mat(ny, nx);
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { X.re[i + j * ny] = x.re[j]; Y.re[i + j * ny] = y.re[i]; }
  return nargout > 1 ? [X, Y] : [X];
});
def('kron', (args) => {
  const a = M(args[0], 'kron'), b = M(args[1], 'kron');
  const out = mat(a.r * b.r, a.c * b.c);
  for (let i = 0; i < a.r; i++) for (let j = 0; j < a.c; j++) for (let p = 0; p < b.r; p++) for (let q = 0; q < b.c; q++) {
    out.re[i * b.r + p + (j * b.c + q) * out.r] = a.re[i + j * a.r] * b.re[p + q * b.r];
  }
  return [out];
});

// ---- reductions ----
/** first non-singleton dimension */
const dimOf = (m: Mat, args: Value[], at: number): number => {
  const d = args[at];
  if (d && !(d.k === 'mat' && d.cls === 'char')) return scalarOf(d, 'dim');
  return m.r !== 1 ? 1 : 2;
};
function reduce(m: Mat, dim: number, f: (re: number[], im: number[] | null) => [number, number]): Mat {
  if (dim === 1) {
    const out = mat(m.r === 0 && m.c === 0 ? 1 : 1, m.c === 0 && m.r === 0 ? 1 : m.c);
    if (m.im) out.im = new Float64Array(out.re.length);
    const cols = m.r === 0 && m.c === 0 ? 1 : m.c;
    for (let j = 0; j < cols; j++) {
      const re = Array.from(m.re.slice(j * m.r, (j + 1) * m.r));
      const im = m.im ? Array.from(m.im.slice(j * m.r, (j + 1) * m.r)) : null;
      const [a, b] = f(re, im);
      out.re[j] = a;
      if (out.im) out.im[j] = b;
    }
    return tidy(out);
  }
  const out = mat(m.r, 1);
  if (m.im) out.im = new Float64Array(m.r);
  for (let i = 0; i < m.r; i++) {
    const re: number[] = [], im: number[] | null = m.im ? [] : null;
    for (let j = 0; j < m.c; j++) { re.push(m.re[i + j * m.r]); if (im) im.push(m.im![i + j * m.r]); }
    const [a, b] = f(re, im);
    out.re[i] = a;
    if (out.im) out.im[i] = b;
  }
  return tidy(out);
}
const sumF = (re: number[], im: number[] | null): [number, number] => [re.reduce((s, x) => s + x, 0), im ? im.reduce((s, x) => s + x, 0) : 0];
const isAll = (v: Value | undefined) => !!v && v.k === 'mat' && v.cls === 'char' && toStr(v) === 'all';
const reducer = (name: string, f: (re: number[], im: number[] | null) => [number, number], logical = false) => def(name, (args) => {
  if (!args.length) err('Not enough input arguments.');
  let m = M(args[0], name);
  if (isAll(args[1])) m = mat(m.r * m.c, 1, m.re, m.im);
  const out = m.r * m.c === 0 && m.r === 0 && m.c === 0 ? num(f([], null)[0]) : reduce(m, isAll(args[1]) ? 1 : dimOf(m, args, 1), f);
  if (logical) out.cls = 'logical';
  return [out];
});
reducer('sum', sumF);
reducer('prod', (re, im) => {
  let a = 1, b = 0;
  re.forEach((x, k) => { const y = im ? im[k] : 0; const t = a * x - b * y; b = a * y + b * x; a = t; });
  return [a, b];
});
reducer('mean', (re, im) => { const [a, b] = sumF(re, im); return [a / re.length, b / re.length]; });
reducer('median', (re) => {
  const s = re.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
  if (s.length < re.length) return [NaN, 0];
  const n = s.length;
  return [n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN, 0];
});
reducer('mode', (re) => {
  const counts = new Map<number, number>();
  for (const x of re) counts.set(x, (counts.get(x) ?? 0) + 1);
  let best = NaN, bc = 0;
  for (const [x, c] of counts) if (c > bc || (c === bc && x < best)) { best = x; bc = c; }
  return [best, 0];
});
const varF = (re: number[], w: number) => {
  const n = re.length;
  if (n === 1) return 0;
  const mu = re.reduce((s, x) => s + x, 0) / n;
  return re.reduce((s, x) => s + (x - mu) ** 2, 0) / (w === 1 ? n : n - 1);
};
def('var', (args) => {
  const m = M(args[0], 'var');
  const w = args.length > 1 && !(args[1].k === 'mat' && args[1].r * args[1].c === 0) ? scalarOf(args[1], 'var') : 0;
  return [reduce(m, dimOf(m, args, 2), (re) => [varF(re, w), 0])];
});
def('std', (args) => {
  const m = M(args[0], 'std');
  const w = args.length > 1 && !(args[1].k === 'mat' && args[1].r * args[1].c === 0) ? scalarOf(args[1], 'std') : 0;
  return [reduce(m, dimOf(m, args, 2), (re) => [Math.sqrt(varF(re, w)), 0])];
});
reducer('any', (re, im) => [re.some((x, k) => (x !== 0 && !Number.isNaN(x)) || (im ? im[k] !== 0 : false)) ? 1 : 0, 0], true);
reducer('all', (re, im) => [re.every((x, k) => x !== 0 || (im ? im[k] !== 0 : false)) ? 1 : 0, 0], true);
import { registry } from '../interp';

function cumulative(name: string, step: (acc: C, x: C) => C) {
  def(name, (args) => {
    const m = M(args[0], name);
    const dim = dimOf(m, args, 1);
    const out = mat(m.r, m.c);
    if (m.im) out.im = new Float64Array(m.re.length);
    const lines = dim === 1 ? m.c : m.r, len = dim === 1 ? m.r : m.c;
    for (let l = 0; l < lines; l++) {
      let acc: C | null = null;
      for (let k = 0; k < len; k++) {
        const at = dim === 1 ? k + l * m.r : l + k * m.r;
        const x: C = [m.re[at], m.im ? m.im[at] : 0];
        acc = acc ? step(acc, x) : x;
        out.re[at] = acc[0];
        if (out.im) out.im[at] = acc[1];
      }
    }
    return [tidy(out)];
  });
}
cumulative('cumsum', (a, x) => [a[0] + x[0], a[1] + x[1]]);
cumulative('cumprod', (a, x) => cmul(a, x));
cumulative('cummax', (a, x) => (x[0] > a[0] ? x : a));
cumulative('cummin', (a, x) => (x[0] < a[0] ? x : a));

function extreme(name: 'max' | 'min') {
  const better = name === 'max' ? (a: number, b: number) => a > b : (a: number, b: number) => a < b;
  def(name, (args, nargout) => {
    if (!args.length) err('Not enough input arguments.');
    if (args.length >= 2 && !(args[1].k === 'mat' && args[1].r * args[1].c === 0)) {
      // max(a, b): element-wise, NaN loses
      const a = M(args[0], name), b = M(args[1], name);
      return [O.elementwise(a, b, name, (x, y) => (Number.isNaN(x) ? y : Number.isNaN(y) ? x : better(x, y) || x === y ? x : y), null)];
    }
    let m = M(args[0], name);
    if (m.r * m.c === 0) return nargout > 1 ? [empty(), empty()] : [empty()];
    if (isAll(args[2])) m = mat(m.r * m.c, 1, m.re, m.im);
    const dim = isAll(args[2]) ? 1 : dimOf(m, args, 2);
    const mag = (k: number) => (m.im ? Math.hypot(m.re[k], m.im[k]) : m.re[k]);
    const lines = dim === 1 ? m.c : m.r, len = dim === 1 ? m.r : m.c;
    const vals = dim === 1 ? mat(1, lines) : mat(lines, 1);
    const idx = dim === 1 ? mat(1, lines) : mat(lines, 1);
    if (m.im) vals.im = new Float64Array(lines);
    for (let l = 0; l < lines; l++) {
      let best = -1;
      for (let k = 0; k < len; k++) {
        const at = dim === 1 ? k + l * m.r : l + k * m.r;
        const v = mag(at);
        if (Number.isNaN(v)) continue;
        if (best < 0 || better(v, mag(best))) best = at;
      }
      if (best < 0) { vals.re[l] = NaN; idx.re[l] = 1; continue; }
      vals.re[l] = m.re[best];
      if (vals.im) vals.im[l] = m.im![best];
      idx.re[l] = (dim === 1 ? best - l * m.r : (best - l) / m.r) + 1;
    }
    return nargout > 1 ? [tidy(vals), idx] : [tidy(vals)];
  });
}
extreme('max');
extreme('min');

def('sort', (args, nargout) => {
  const m = M(args[0], 'sort');
  let dim = m.r !== 1 ? 1 : 2, desc = false;
  for (const a of args.slice(1)) {
    if (a.k === 'mat' && a.cls === 'char') desc = toStr(a).toLowerCase() === 'descend';
    else dim = scalarOf(a, 'sort');
  }
  const out = mat(m.r, m.c, undefined, m.im ? new Float64Array(m.re.length) : null, m.cls);
  const idx = mat(m.r, m.c);
  const lines = dim === 1 ? m.c : m.r, len = dim === 1 ? m.r : m.c;
  const mag = (k: number) => (m.im ? Math.hypot(m.re[k], m.im[k]) : m.re[k]);
  for (let l = 0; l < lines; l++) {
    const pos = Array.from({ length: len }, (_, k) => (dim === 1 ? k + l * m.r : l + k * m.r));
    const order = pos.map((p, k) => ({ p, k })).sort((a, b) => {
      const x = mag(a.p), y = mag(b.p);
      if (Number.isNaN(x)) return Number.isNaN(y) ? a.k - b.k : 1;
      if (Number.isNaN(y)) return -1;
      const d = desc ? y - x : x - y;
      if (d) return d;
      if (m.im) { const ax = Math.atan2(m.im[a.p], m.re[a.p]), bx = Math.atan2(m.im[b.p], m.re[b.p]); if (ax !== bx) return desc ? bx - ax : ax - bx; }
      return a.k - b.k;
    });
    order.forEach((o, k) => {
      const at = pos[k];
      out.re[at] = m.re[o.p];
      if (m.im) out.im![at] = m.im[o.p];
      idx.re[at] = o.k + 1;
    });
  }
  return nargout > 1 ? [out, idx] : [out];
});

def('find', (args, nargout) => {
  const m = M(args[0], 'find');
  let limit = Infinity, last = false;
  if (args.length > 1) limit = scalarOf(args[1], 'find');
  if (args.length > 2) last = toStr(args[2]) === 'last';
  const hits: number[] = [];
  const n = m.r * m.c;
  if (!last) { for (let k = 0; k < n && hits.length < limit; k++) if (m.re[k] !== 0 || (m.im && m.im[k] !== 0)) hits.push(k); }
  else { for (let k = n - 1; k >= 0 && hits.length < limit; k--) if (m.re[k] !== 0 || (m.im && m.im[k] !== 0)) hits.unshift(k); }
  const shape = (xs: number[]) => (m.r === 1 && m.c !== 1 ? row(xs) : col(xs));
  if (nargout <= 1) return [shape(hits.map((k) => k + 1))];
  const r = hits.map((k) => (k % m.r) + 1), c = hits.map((k) => Math.floor(k / m.r) + 1);
  const outs: Value[] = [shape(r), shape(c)];
  if (nargout > 2) outs.push(shape(hits.map((k) => m.re[k])));
  return outs;
});

def('diff', (args) => {
  if (args[0].k === 'sym') return registry.get('__symdiff')!(args, 1, null as unknown as Interp);
  let m = M(args[0], 'diff');
  const times = args.length > 1 ? scalarOf(args[1], 'diff') : 1;
  for (let t = 0; t < times; t++) {
    const dim = m.r !== 1 ? 1 : 2;
    const out = dim === 1 ? mat(Math.max(0, m.r - 1), m.c) : mat(m.r, Math.max(0, m.c - 1));
    if (m.im) out.im = new Float64Array(out.re.length);
    for (let i = 0; i < out.r; i++) for (let j = 0; j < out.c; j++) {
      const a = i + j * m.r, b = dim === 1 ? i + 1 + j * m.r : i + (j + 1) * m.r;
      out.re[i + j * out.r] = m.re[b] - m.re[a];
      if (m.im) out.im![i + j * out.r] = m.im[b] - m.im[a];
    }
    m = out;
  }
  return [m];
});

def('trapz', (args) => {
  let x: Mat | null = null, y: Mat;
  if (args.length > 1) { x = M(args[0], 'trapz'); y = M(args[1], 'trapz'); } else y = M(args[0], 'trapz');
  const n = y.r * y.c;
  if (x && x.r * x.c !== n) err('Length of X and Y must be the same.', 'trapz');
  let s = 0, si = 0;
  for (let k = 1; k < n; k++) {
    const h = x ? x.re[k] - x.re[k - 1] : 1;
    s += (h * (y.re[k] + y.re[k - 1])) / 2;
    if (y.im) si += (h * (y.im[k] + y.im[k - 1])) / 2;
  }
  return [si ? { k: 'mat', r: 1, c: 1, re: Float64Array.of(s), im: Float64Array.of(si), cls: 'double' } : num(s)];
});
def('cumtrapz', (args) => {
  let x: Mat | null = null, y: Mat;
  if (args.length > 1) { x = M(args[0], 'cumtrapz'); y = M(args[1], 'cumtrapz'); } else y = M(args[0], 'cumtrapz');
  const n = y.r * y.c;
  const out = mat(y.r, y.c);
  let s = 0;
  for (let k = 1; k < n; k++) {
    const h = x ? x.re[k] - x.re[k - 1] : 1;
    s += (h * (y.re[k] + y.re[k - 1])) / 2;
    out.re[k] = s;
  }
  return [out];
});

def('dot', (args) => {
  const a = M(args[0], 'dot'), b = M(args[1], 'dot');
  if (a.r * a.c !== b.r * b.c) err('A and B must be same size.', 'dot');
  let s = 0;
  for (let k = 0; k < a.re.length; k++) s += a.re[k] * b.re[k] + (a.im && b.im ? a.im[k] * b.im[k] : 0);
  return [num(s)];
});
def('cross', (args) => {
  const a = M(args[0], 'cross'), b = M(args[1], 'cross');
  if (a.r * a.c !== 3 || b.r * b.c !== 3) err('A and B must be of length 3 in the dimension in which the cross product is taken.', 'cross');
  const [x1, y1, z1] = a.re, [x2, y2, z2] = b.re;
  const v = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2];
  return [a.r === 1 ? row(v) : col(v)];
});
def('norm', (args) => {
  const m = M(args[0], 'norm');
  const p = args.length > 1 ? (isChar(args[1]) ? toStr(args[1]) : scalarOf(args[1], 'norm')) : 2;
  const absK = (k: number) => (m.im ? Math.hypot(m.re[k], m.im[k]) : Math.abs(m.re[k]));
  const n = m.r * m.c;
  if (m.r === 1 || m.c === 1 || n === 0) {
    if (p === Infinity || p === 'inf' || p === 'Inf') return [num(Math.max(0, ...Array.from({ length: n }, (_, k) => absK(k))))];
    if (p === 1) return [num(Array.from({ length: n }, (_, k) => absK(k)).reduce((s, x) => s + x, 0))];
    if (p === 'fro' || p === 2) { let s = 0; for (let k = 0; k < n; k++) s += absK(k) ** 2; return [num(Math.sqrt(s))]; }
    const pp = p as number;
    let s = 0;
    for (let k = 0; k < n; k++) s += absK(k) ** pp;
    return [num(Math.pow(s, 1 / pp))];
  }
  if (p === 'fro') { let s = 0; for (let k = 0; k < n; k++) s += absK(k) ** 2; return [num(Math.sqrt(s))]; }
  if (p === 1) { let best = 0; for (let j = 0; j < m.c; j++) { let s = 0; for (let i = 0; i < m.r; i++) s += absK(i + j * m.r); best = Math.max(best, s); } return [num(best)]; }
  if (p === Infinity || p === 'inf') { let best = 0; for (let i = 0; i < m.r; i++) { let s = 0; for (let j = 0; j < m.c; j++) s += absK(i + j * m.r); best = Math.max(best, s); } return [num(best)]; }
  // 2-norm: square root of the largest eigenvalue of A'A
  const A = toRM(m);
  const AtA = A[0].map((_, i) => A[0].map((__, j) => A.reduce((s, r) => s + r[i] * r[j], 0)));
  const ev = eigSym(AtA).values;
  return [num(Math.sqrt(Math.max(0, ...ev)))];
});

// ---- linear algebra ----
def('inv', (args) => {
  const m = M(args[0], 'inv');
  if (m.r !== m.c) err('Matrix must be square.', 'inv');
  return [solve(m, O.identity(m.r))];
});
def('pinv', (args) => {
  const m = M(args[0], 'pinv');
  const t = O.transpose(m, true);
  return [m.r >= m.c ? O.mtimes(solve(O.mtimes(t, m), O.identity(m.c)), t) : O.mtimes(t, solve(O.mtimes(m, t), O.identity(m.r)))];
});
def('det', (args) => {
  const [r, i] = det(M(args[0], 'det'));
  return [i ? { k: 'mat', r: 1, c: 1, re: Float64Array.of(r), im: Float64Array.of(i), cls: 'double' } : num(r)];
});
def('trace', (args) => {
  const m = M(args[0], 'trace');
  let s = 0;
  for (let k = 0; k < Math.min(m.r, m.c); k++) s += m.re[k + k * m.r];
  return [num(s)];
});
def('rank', (args) => {
  const m = M(args[0], 'rank');
  const A = toRM(m);
  const r = A.length, c = A[0]?.length ?? 0;
  let rank = 0;
  const tol = Math.max(r, c) * 2.220446049250313e-16 * Math.max(1, ...A.flat().map(Math.abs));
  const B = A.map((x) => x.slice());
  for (let j = 0, i0 = 0; j < c && i0 < r; j++) {
    let p = i0;
    for (let i = i0; i < r; i++) if (Math.abs(B[i][j]) > Math.abs(B[p][j])) p = i;
    if (Math.abs(B[p][j]) <= tol * 10) continue;
    [B[i0], B[p]] = [B[p], B[i0]];
    for (let i = i0 + 1; i < r; i++) { const f = B[i][j] / B[i0][j]; for (let q = j; q < c; q++) B[i][q] -= f * B[i0][q]; }
    i0++;
    rank++;
  }
  return [num(rank)];
});
def('eig', (args, nargout) => {
  const m = M(args[0], 'eig');
  if (m.r !== m.c) err('Input matrix must be square.', 'eig');
  if (m.im) err('Eigenvalues of complex matrices are not supported in this lab.', 'eig');
  const A = toRM(m);
  if (isSymmetric(A)) {
    const { values, vectors } = eigSym(A);
    if (nargout < 2) return [col(values)];
    const D = mat(m.r, m.r);
    values.forEach((v, k) => { D.re[k + k * m.r] = v; });
    return [fromRM(vectors), D];
  }
  const e = eigvals(A);
  const vals = col(e.re, e.im.some((x) => x !== 0) ? e.im : null);
  if (nargout < 2) return [vals];
  const V = eigvecs(A, e);
  const Vm = fromRM(V.re);
  if (e.im.some((x) => x !== 0)) Vm.im = fromRM(V.im).re;
  const D = mat(m.r, m.r);
  if (vals.im) D.im = new Float64Array(m.r * m.r);
  e.re.forEach((v, k) => { D.re[k + k * m.r] = v; if (D.im) D.im[k + k * m.r] = e.im[k]; });
  return [tidy(Vm), D];
});
def('expm', (args) => {
  const m = M(args[0], 'expm');
  if (m.r !== m.c) err('Input matrix must be square.', 'expm');
  return [fromRM(expm(toRM(m)))];
});
def('linsolve', (args) => [solve(M(args[0], 'linsolve'), M(args[1], 'linsolve'))]);

// ---- polynomials ----
def('roots', (args) => {
  const m = M(args[0], 'roots');
  if (m.r !== 1 && m.c !== 1 && m.r * m.c > 0) err('Input must be a vector.', 'roots');
  if (m.im) err('Roots of polynomials with complex coefficients are not supported in this lab.', 'roots');
  const r = roots(Array.from(m.re));
  return [col(r.re, r.im.some((x) => x !== 0) ? r.im : null)];
});
def('poly', (args) => {
  const v = args[0];
  if (v.k === 'lti') err('poly takes roots or a square matrix. For a model, use pole(G) and zero(G).', 'poly');
  const m = M(v, 'poly');
  let re: number[], im: number[];
  if (m.r === m.c && m.r > 1) {
    const e = eigvals(toRM(m));
    re = e.re; im = e.im;
  } else { re = Array.from(m.re); im = m.im ? Array.from(m.im) : re.map(() => 0); }
  const p = polyFromRoots(re, im);
  return [row(p.re, p.im.some((x) => x !== 0) ? p.im : null)];
});
def('polyval', (args) => {
  const p = M(args[0], 'polyval'), x = M(args[1], 'polyval');
  const out = mat(x.r, x.c);
  const cx = !!(p.im || x.im);
  if (cx) out.im = new Float64Array(out.re.length);
  for (let k = 0; k < out.re.length; k++) {
    let yr = 0, yi = 0;
    const xr = x.re[k], xi = x.im ? x.im[k] : 0;
    for (let q = 0; q < p.re.length; q++) {
      const t = yr * xr - yi * xi + p.re[q];
      yi = yr * xi + yi * xr + (p.im ? p.im[q] : 0);
      yr = t;
    }
    out.re[k] = yr;
    if (cx) out.im![k] = yi;
  }
  return [tidy(out)];
});
def('polyfit', (args) => {
  const x = M(args[0], 'polyfit'), y = M(args[1], 'polyfit');
  const n = scalarOf(args[2], 'polyfit');
  const m = x.r * x.c;
  if (y.r * y.c !== m) err('The first two inputs must have the same number of elements.', 'polyfit');
  const V = mat(m, n + 1);
  for (let i = 0; i < m; i++) for (let j = 0; j <= n; j++) V.re[i + j * m] = Math.pow(x.re[i], n - j);
  const p = solve(V, col(Array.from(y.re)));
  return [row(Array.from(p.re))];
});
def('polyder', (args) => {
  const p = Array.from(M(args[0], 'polyder').re);
  const n = p.length - 1;
  const d = p.slice(0, n).map((c, i) => c * (n - i));
  return [row(d.length ? d : [0])];
});
def('polyint', (args) => {
  const p = Array.from(M(args[0], 'polyint').re);
  const k = args.length > 1 ? scalarOf(args[1], 'polyint') : 0;
  const n = p.length;
  return [row([...p.map((c, i) => c / (n - i)), k])];
});

// ---- interpolation, sets ----
def('interp1', (args) => {
  const x = Array.from(M(args[0], 'interp1').re), y = Array.from(M(args[1], 'interp1').re);
  const xi = M(args[2], 'interp1');
  const method = args.length > 3 && isChar(args[3]) ? toStr(args[3]).toLowerCase() : 'linear';
  const order = x.map((_, k) => k).sort((a, b) => x[a] - x[b]);
  const xs = order.map((k) => x[k]), ys = order.map((k) => y[k]);
  const out = mat(xi.r, xi.c);
  for (let k = 0; k < out.re.length; k++) {
    const v = xi.re[k];
    if (v < xs[0] || v > xs[xs.length - 1] || Number.isNaN(v)) { out.re[k] = NaN; continue; }
    let lo = 0, hi = xs.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] <= v) lo = mid; else hi = mid; }
    if (method === 'nearest') out.re[k] = v - xs[lo] < xs[hi] - v ? ys[lo] : ys[hi];
    else if (method === 'previous') out.re[k] = v === xs[hi] ? ys[hi] : ys[lo];
    else if (method === 'next') out.re[k] = v === xs[lo] ? ys[lo] : ys[hi];
    else out.re[k] = xs[hi] === xs[lo] ? ys[lo] : ys[lo] + ((ys[hi] - ys[lo]) * (v - xs[lo])) / (xs[hi] - xs[lo]);
  }
  return [out];
});
def('unique', (args, nargout) => {
  const m = M(args[0], 'unique');
  const vals = [...new Set(Array.from(m.re))].sort((a, b) => a - b);
  const out = m.r === 1 ? row(vals) : col(vals);
  if (m.cls === 'char') out.cls = 'char';
  if (nargout > 1) return [out, col(vals.map((v) => Array.from(m.re).lastIndexOf(v) + 1)), col(Array.from(m.re, (v) => vals.indexOf(v) + 1))];
  return [out];
});
def('ismember', (args) => {
  const a = M(args[0], 'ismember'), b = new Set(Array.from(M(args[1], 'ismember').re));
  const out = mat(a.r, a.c, undefined, null, 'logical');
  for (let k = 0; k < out.re.length; k++) out.re[k] = b.has(a.re[k]) ? 1 : 0;
  return [out];
});
def('primes', (args) => {
  const n = scalarOf(args[0], 'primes');
  const out: number[] = [];
  for (let k = 2; k <= n; k++) if (isPrime(k)) out.push(k);
  return [row(out)];
});
def('nextpow2', (args) => {
  const m = M(args[0], 'nextpow2');
  return [mat(m.r, m.c, m.re.map((x) => (x === 0 ? 0 : Math.ceil(Math.log2(Math.abs(x))))))];
});

// ---- conversions ----
def('double', (args) => {
  const v = args[0];
  if (v.k === 'sym') return [symDouble(v.e)];
  const m = M(v, 'double');
  return [{ k: 'mat', r: m.r, c: m.c, re: m.re.slice(), im: m.im ? m.im.slice() : null, cls: 'double' }];
});
def(['single', 'int8', 'int16', 'int32', 'int64', 'uint8', 'uint16', 'uint32', 'uint64'], (args) => {
  const m = M(args[0], 'double');
  return [{ k: 'mat', r: m.r, c: m.c, re: m.re.map((x) => Math.round(x)), im: null, cls: 'double' }];
});
def('logical', (args) => {
  const m = M(args[0], 'logical');
  const out = mat(m.r, m.c, undefined, null, 'logical');
  for (let k = 0; k < out.re.length; k++) {
    if (Number.isNaN(m.re[k])) err("NaN's cannot be converted to logicals.", 'logical');
    out.re[k] = m.re[k] !== 0 ? 1 : 0;
  }
  return [out];
});
def('vpa', (args) => {
  const v = args[0];
  const x = v.k === 'sym' ? symDouble(v.e) : M(v, 'vpa');
  const digits = args.length > 1 ? scalarOf(args[1], 'vpa') : 32;
  // vpa shows a decimal; the lab keeps double precision, so digits past the 17th are not meaningful
  const text = x.re[0].toPrecision(Math.min(17, Math.max(1, digits))).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
  return [sym(V(text))];
});
void toSym; void str;
