// A small symbolic layer for `syms t s n z`: expression trees with light simplification,
// printed the way MATLAB's Symbolic Math Toolbox prints them (exp(-2*t)*cos(3*t), (s + 2)/(s^2 + 9)).
import { type Mat, type Sym, type Value, MError, err, mat, toMat } from './values';

export type SymNode =
  | { t: 'n'; v: number }
  | { t: 'c'; re: number; im: number }
  | { t: 'v'; name: string }
  | { t: '+'; a: SymNode[] }
  | { t: '*'; a: SymNode[] }
  | { t: '^'; b: SymNode; e: SymNode }
  | { t: 'f'; name: string; a: SymNode[] };

export const N = (v: number): SymNode => ({ t: 'n', v });
export const V = (name: string): SymNode => ({ t: 'v', name });
export const ZERO = N(0), ONE = N(1);
export const sym = (e: SymNode): Sym => ({ k: 'sym', e });
const isNum = (e: SymNode): e is { t: 'n'; v: number } => e.t === 'n';

export const SYM_FUNCS = new Set(['exp', 'log', 'sin', 'cos', 'tan', 'sinh', 'cosh', 'tanh', 'asin', 'acos', 'atan', 'heaviside', 'dirac', 'abs', 'sign', 'kroneckerDelta', 'sec', 'csc', 'cot', 'rectangularPulse', 'triangularPulse', 'sinc', 'log10', 'log2', 'real', 'imag', 'conj', 'floor', 'ceil', 'round']);

// ---- canonical construction ----
/** a structural key for collecting like terms */
export function key(e: SymNode): string {
  switch (e.t) {
    case 'n': return `#${e.v}`;
    case 'c': return `#${e.re},${e.im}`;
    case 'v': return e.name;
    case '+': return `(+ ${e.a.map(key).join(' ')})`;
    case '*': return `(* ${e.a.map(key).join(' ')})`;
    case '^': return `(^ ${key(e.b)} ${key(e.e)})`;
    case 'f': return `${e.name}(${e.a.map(key).join(',')})`;
  }
}

/** split a term into numeric coefficient and the rest */
function coefOf(e: SymNode): [number, SymNode | null] {
  if (isNum(e)) return [e.v, null];
  if (e.t === '*' && isNum(e.a[0])) {
    const rest = e.a.slice(1);
    return [e.a[0].v, rest.length === 1 ? rest[0] : { t: '*', a: rest }];
  }
  return [1, e];
}

export function add(...terms: SymNode[]): SymNode {
  const flat: SymNode[] = [];
  for (const t of terms) { if (t.t === '+') flat.push(...t.a); else flat.push(t); }
  let cre = 0, cim = 0;
  const order: string[] = [];
  const groups = new Map<string, { c: number; e: SymNode }>();
  // where the constant term first appeared, so it keeps its place
  let constAt = -1;
  for (const t of flat) {
    if (t.t === 'n' || t.t === 'c') { if (constAt < 0) constAt = order.length; }
    if (t.t === 'n') { cre += t.v; continue; }
    if (t.t === 'c') { cre += t.re; cim += t.im; continue; }
    const [c, rest] = coefOf(t);
    const k = key(rest!);
    const g = groups.get(k);
    if (g) g.c += c;
    else { groups.set(k, { c, e: rest! }); order.push(k); }
  }
  const out: SymNode[] = [];
  let constPos = -1;
  order.forEach((k, i) => {
    if (i === constAt) constPos = out.length;
    const g = groups.get(k)!;
    if (Math.abs(g.c) < 1e-15) return;
    out.push(g.c === 1 ? g.e : mul(N(g.c), g.e));
  });
  if (constPos < 0) constPos = out.length;
  if (Math.abs(cre) > 1e-300 || Math.abs(cim) > 1e-300) out.splice(constPos, 0, cim ? { t: 'c', re: cre, im: cim } : N(cre));
  if (!out.length) return ZERO;
  if (out.length === 1) return out[0];
  return { t: '+', a: out };
}

function baseExp(e: SymNode): [SymNode, SymNode] {
  if (e.t === '^') return [e.b, e.e];
  return [e, ONE];
}

export function mul(...factors: SymNode[]): SymNode {
  const flat: SymNode[] = [];
  for (const f of factors) { if (f.t === '*') flat.push(...f.a); else flat.push(f); }
  let cre = 1, cim = 0;
  const order: string[] = [];
  const groups = new Map<string, { b: SymNode; e: SymNode[] }>();
  for (const f of flat) {
    if (f.t === 'n') { cre *= f.v; cim *= f.v; continue; }
    if (f.t === 'c') { const r = cre * f.re - cim * f.im; cim = cre * f.im + cim * f.re; cre = r; continue; }
    const [b, e] = baseExp(f);
    const k = key(b);
    const g = groups.get(k);
    if (g) g.e.push(e);
    else { groups.set(k, { b, e: [e] }); order.push(k); }
  }
  if (cre === 0 && cim === 0) return ZERO;
  const out: SymNode[] = [];
  for (const k of order) {
    const g = groups.get(k)!;
    const e = g.e.length === 1 ? g.e[0] : add(...g.e);
    const p = pow(g.b, e);
    if (isNum(p)) { cre *= p.v; cim *= p.v; continue; }
    if (p.t === '*') {
      // a power that split into a coefficient and a factor
      for (const q of p.a) { if (isNum(q)) { cre *= q.v; cim *= q.v; } else out.push(q); }
      continue;
    }
    out.push(p);
  }
  // exp(a)*exp(b) = exp(a + b), kept where the first exp stood
  let rest = out;
  const exps = out.filter((f) => f.t === 'f' && f.name === 'exp');
  if (exps.length > 1) {
    const ex = fn('exp', [add(...exps.map((x) => (x as { a: SymNode[] }).a[0]))]);
    const at = out.indexOf(exps[0]);
    rest = out.filter((f) => !exps.includes(f));
    if (isNum(ex)) { cre *= ex.v; cim *= ex.v; } else rest.splice(Math.min(at, rest.length), 0, ex);
  }
  if (cre === 0 && cim === 0) return ZERO;
  // a number times a single sum is multiplied out, as MATLAB does: 2*(a + b) = 2*a + 2*b
  if (!cim && cre !== 1 && rest.length === 1 && rest[0].t === '+') return add(...(rest[0] as { a: SymNode[] }).a.map((x) => mul(N(cre), x)));
  const coef: SymNode | null = cim ? { t: 'c', re: cre, im: cim } : cre === 1 ? null : N(cre);
  const all = coef ? [coef, ...rest] : rest;
  if (!all.length) return ONE;
  if (all.length === 1) return all[0];
  return { t: '*', a: all };
}

/** numbers that print exactly: integers and simple fractions */
function niceRational(v: number): boolean {
  if (!Number.isFinite(v)) return false;
  const r = rat(v, 1000);
  return !!r && Math.abs(r[0] / r[1] - v) <= 1e-13 * Math.max(1, Math.abs(v));
}

export function pow(b: SymNode, e: SymNode): SymNode {
  if (isNum(e) && e.v === 0) return ONE;
  if (isNum(e) && e.v === 1) return b;
  if (isNum(b) && b.v === 1) return ONE;
  if (isNum(b) && isNum(e)) {
    const r = Math.pow(b.v, e.v);
    if (Number.isInteger(e.v) || (b.v > 0 && niceRational(r) && Math.abs(Math.round(r * 1e6) - r * 1e6) < 1e-6)) {
      if (Number.isFinite(r)) return N(r);
    }
    if (b.v < 0 && !Number.isInteger(e.v)) return { t: '^', b, e };
    return { t: '^', b, e };
  }
  if (b.t === 'c' && isNum(e) && Number.isInteger(e.v)) {
    let rr = 1, ri = 0;
    for (let k = 0; k < Math.abs(e.v); k++) { const t = rr * b.re - ri * b.im; ri = rr * b.im + ri * b.re; rr = t; }
    if (e.v < 0) { const d = rr * rr + ri * ri; rr /= d; ri = -ri / d; }
    return ri ? { t: 'c', re: rr, im: ri } : N(rr);
  }
  if (b.t === '^' && isNum(e) && Number.isInteger(e.v)) return pow(b.b, mul(b.e, e));
  if (b.t === '*' && isNum(e) && Number.isInteger(e.v)) return mul(...b.a.map((f) => pow(f, e)));
  if (b.t === 'f' && b.name === 'exp' && isNum(e)) return fn('exp', [mul(e, b.a[0])]);
  return { t: '^', b, e };
}

export const neg = (a: SymNode) => mul(N(-1), a);
export const sub = (a: SymNode, b: SymNode) => add(a, neg(b));
export const div = (a: SymNode, b: SymNode) => mul(a, pow(b, N(-1)));

export function fn(name: string, a: SymNode[]): SymNode {
  const x = a[0];
  if (a.length === 1 && isNum(x)) {
    const v = x.v;
    switch (name) {
      case 'exp': if (v === 0) return ONE; break;
      case 'log': if (v === 1) return ZERO; break;
      case 'sin': case 'tan': case 'sinh': case 'tanh': case 'asin': case 'atan': if (v === 0) return ZERO; break;
      case 'cos': case 'cosh': if (v === 0) return ONE; break;
      case 'heaviside': return N(v > 0 ? 1 : v < 0 ? 0 : 0.5);
      case 'dirac': if (v !== 0) return ZERO; break;
      case 'kroneckerDelta': return N(v === 0 ? 1 : 0);
      case 'abs': return N(Math.abs(v));
      case 'sign': return N(Math.sign(v));
      case 'floor': return N(Math.floor(v));
      case 'ceil': return N(Math.ceil(v));
      case 'round': return N(Math.round(v));
      case 'real': return x;
      case 'imag': return ZERO;
      case 'conj': return x;
    }
    // exact values at multiples of pi
    if ((name === 'sin' || name === 'cos') && Number.isFinite(v)) {
      const k = v / Math.PI;
      if (Math.abs(k * 2 - Math.round(k * 2)) < 1e-12) {
        const q = Math.round(k * 2) % 4;
        const qq = (q + 4) % 4;
        const s = [0, 1, 0, -1][qq], c = [1, 0, -1, 0][qq];
        return N(name === 'sin' ? s : c);
      }
    }
  }
  if (name === 'exp' && x.t === 'f' && x.name === 'log') return x.a[0];
  if (name === 'log' && x.t === 'f' && x.name === 'exp') return x.a[0];
  if ((name === 'cos' || name === 'cosh' || name === 'abs') && a.length === 1 && x.t === '*' && isNum(x.a[0]) && x.a[0].v < 0) return fn(name, [neg(x)]);
  if ((name === 'sin' || name === 'sinh' || name === 'tan' || name === 'tanh' || name === 'atan' || name === 'asin') && a.length === 1 && x.t === '*' && isNum(x.a[0]) && x.a[0].v < 0) return neg(fn(name, [neg(x)]));
  return { t: 'f', name, a };
}

// ---- free variables, substitution, evaluation ----
export function freeVars(e: SymNode, out = new Set<string>()): Set<string> {
  switch (e.t) {
    case 'v': if (e.name !== 'pi') out.add(e.name); break;
    case '+': case '*': e.a.forEach((x) => freeVars(x, out)); break;
    case '^': freeVars(e.b, out); freeVars(e.e, out); break;
    case 'f': e.a.forEach((x) => freeVars(x, out)); break;
  }
  return out;
}
/** MATLAB's symvar order: alphabetical; the default variable is the one closest to x */
export function defaultVar(e: SymNode): string | null {
  const vs = [...freeVars(e)];
  if (!vs.length) return null;
  if (vs.length === 1) return vs[0];
  const score = (v: string) => {
    const c = v.toLowerCase().charCodeAt(0);
    const d = c <= 120 ? 120 - c : c - 120 + 0.5;
    return d + (v.length > 1 ? 30 : 0);
  };
  return vs.sort((a, b) => score(a) - score(b) || a.localeCompare(b))[0];
}

export function substitute(e: SymNode, name: string, by: SymNode): SymNode {
  switch (e.t) {
    case 'n': case 'c': return e;
    case 'v': return e.name === name ? by : e;
    case '+': return add(...e.a.map((x) => substitute(x, name, by)));
    case '*': return mul(...e.a.map((x) => substitute(x, name, by)));
    case '^': return pow(substitute(e.b, name, by), substitute(e.e, name, by));
    case 'f': return fn(e.name, e.a.map((x) => substitute(x, name, by)));
  }
}

type C = [number, number];
const cexp = (a: C): C => { const m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; };
const clog = (a: C): C => [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

/** numeric value of an expression with every variable given (complex arithmetic) */
export function evalC(e: SymNode, env: Record<string, number>): C {
  switch (e.t) {
    case 'n': return [e.v, 0];
    case 'c': return [e.re, e.im];
    case 'v': {
      if (e.name === 'pi') return [Math.PI, 0];
      const v = env[e.name];
      if (v === undefined) throw new MError(`The expression still contains the symbolic variable ${e.name}.`);
      return [v, 0];
    }
    case '+': { let r = 0, i = 0; for (const x of e.a) { const v = evalC(x, env); r += v[0]; i += v[1]; } return [r, i]; }
    case '*': { let acc: C = [1, 0]; for (const x of e.a) acc = cmul(acc, evalC(x, env)); return acc; }
    case '^': {
      const b = evalC(e.b, env), p = evalC(e.e, env);
      if (b[1] === 0 && p[1] === 0 && (b[0] >= 0 || Number.isInteger(p[0]))) return [Math.pow(b[0], p[0]), 0];
      if (b[0] === 0 && b[1] === 0) return [p[0] > 0 ? 0 : Infinity, 0];
      return cexp(cmul(p, clog(b)));
    }
    case 'f': {
      const a = e.a.map((x) => evalC(x, env));
      const x = a[0];
      const real = x[1] === 0;
      switch (e.name) {
        case 'exp': return cexp(x);
        case 'log': return clog(x);
        case 'log10': { const l = clog(x); return [l[0] / Math.LN10, l[1] / Math.LN10]; }
        case 'log2': { const l = clog(x); return [l[0] / Math.LN2, l[1] / Math.LN2]; }
        case 'sin': return [Math.sin(x[0]) * Math.cosh(x[1]), Math.cos(x[0]) * Math.sinh(x[1])];
        case 'cos': return [Math.cos(x[0]) * Math.cosh(x[1]), -Math.sin(x[0]) * Math.sinh(x[1])];
        case 'tan': if (real) return [Math.tan(x[0]), 0]; break;
        case 'sec': if (real) return [1 / Math.cos(x[0]), 0]; break;
        case 'csc': if (real) return [1 / Math.sin(x[0]), 0]; break;
        case 'cot': if (real) return [1 / Math.tan(x[0]), 0]; break;
        case 'sinh': return [Math.sinh(x[0]) * Math.cos(x[1]), Math.cosh(x[0]) * Math.sin(x[1])];
        case 'cosh': return [Math.cosh(x[0]) * Math.cos(x[1]), Math.sinh(x[0]) * Math.sin(x[1])];
        case 'tanh': if (real) return [Math.tanh(x[0]), 0]; break;
        case 'asin': if (real && Math.abs(x[0]) <= 1) return [Math.asin(x[0]), 0]; break;
        case 'acos': if (real && Math.abs(x[0]) <= 1) return [Math.acos(x[0]), 0]; break;
        case 'atan': if (real) return [Math.atan(x[0]), 0]; break;
        case 'abs': return [Math.hypot(x[0], x[1]), 0];
        case 'sign': return [Math.sign(x[0]), 0];
        case 'real': return [x[0], 0];
        case 'imag': return [x[1], 0];
        case 'conj': return [x[0], -x[1]];
        case 'floor': return [Math.floor(x[0]), 0];
        case 'ceil': return [Math.ceil(x[0]), 0];
        case 'round': return [Math.round(x[0]), 0];
        case 'heaviside': return [x[0] > 0 ? 1 : x[0] < 0 ? 0 : 0.5, 0];
        case 'dirac': {
          const v = a.length === 2 ? a[1][0] : x[0];
          return [v === 0 ? Infinity : 0, 0];
        }
        case 'kroneckerDelta': {
          const d = a.length === 2 ? x[0] - a[1][0] : x[0];
          return [d === 0 ? 1 : 0, 0];
        }
        case 'sinc': return [x[0] === 0 ? 1 : Math.sin(Math.PI * x[0]) / (Math.PI * x[0]), 0];
        case 'rectangularPulse': {
          // rectangularPulse(t) on (-1/2, 1/2); rectangularPulse(a, b, t) on (a, b); half at the edges
          const [lo, hi, t] = a.length === 1 ? [-0.5, 0.5, x[0]] : a.length === 2 ? [-a[0][0] / 2 + 0, a[0][0] / 2, a[1][0]] : [a[0][0], a[1][0], a[2][0]];
          return [t > lo && t < hi ? 1 : t === lo || t === hi ? 0.5 : 0, 0];
        }
        case 'triangularPulse': {
          const [lo, mid, hi, t] = a.length === 1 ? [-1, 0, 1, x[0]] : a.length === 3 ? [a[0][0], (a[0][0] + a[1][0]) / 2, a[1][0], a[2][0]] : [a[0][0], a[1][0], a[2][0], a[3][0]];
          const v = t <= lo || t >= hi ? 0 : t <= mid ? (t - lo) / (mid - lo) : (hi - t) / (hi - mid);
          return [v, 0];
        }
      }
      throw new MError(`Cannot evaluate ${e.name} of a complex number here.`);
    }
  }
}

/** evaluate an expression in one variable at many points; complex results with a real value keep it */
export function evalOnGrid(e: SymNode, name: string | null, xs: ArrayLike<number>): Float64Array {
  const out = new Float64Array(xs.length);
  const env: Record<string, number> = {};
  for (let k = 0; k < xs.length; k++) {
    if (name) env[name] = xs[k];
    let v: C;
    try { v = evalC(e, env); } catch { v = [NaN, 0]; }
    out[k] = Math.abs(v[1]) <= 1e-9 * Math.max(1, Math.abs(v[0])) ? v[0] : NaN;
  }
  return out;
}

export function diff(e: SymNode, x: string): SymNode {
  switch (e.t) {
    case 'n': case 'c': return ZERO;
    case 'v': return e.name === x ? ONE : ZERO;
    case '+': return add(...e.a.map((t) => diff(t, x)));
    case '*': {
      const terms: SymNode[] = [];
      e.a.forEach((f, i) => {
        const d = diff(f, x);
        if (isNum(d) && d.v === 0) return;
        terms.push(mul(...e.a.map((g, j) => (j === i ? d : g))));
      });
      return add(...terms);
    }
    case '^': {
      const db = diff(e.b, x), de = diff(e.e, x);
      const eConst = isNum(de) && de.v === 0, bConst = isNum(db) && db.v === 0;
      if (eConst) return mul(e.e, pow(e.b, add(e.e, N(-1))), db);
      if (bConst) return mul(e, fn('log', [e.b]), de);
      return mul(e, add(mul(de, fn('log', [e.b])), mul(e.e, db, pow(e.b, N(-1)))));
    }
    case 'f': {
      const u = e.a[e.a.length - 1];
      const du = diff(u, x);
      if (isNum(du) && du.v === 0) return ZERO;
      const one = (d: SymNode) => mul(d, du);
      switch (e.name) {
        case 'exp': return one(e);
        case 'log': return one(pow(u, N(-1)));
        case 'sin': return one(fn('cos', [u]));
        case 'cos': return one(neg(fn('sin', [u])));
        case 'tan': return one(add(pow(fn('tan', [u]), N(2)), ONE));
        case 'sinh': return one(fn('cosh', [u]));
        case 'cosh': return one(fn('sinh', [u]));
        case 'tanh': return one(sub(ONE, pow(fn('tanh', [u]), N(2))));
        case 'atan': return one(pow(add(pow(u, N(2)), ONE), N(-1)));
        case 'asin': return one(pow(sub(ONE, pow(u, N(2))), N(-0.5)));
        case 'acos': return one(neg(pow(sub(ONE, pow(u, N(2))), N(-0.5))));
        case 'heaviside': return one(fn('dirac', [u]));
        case 'dirac': {
          const k = e.a.length === 2 ? (e.a[0] as { v: number }).v : 0;
          return one(fn('dirac', [N(k + 1), u]));
        }
        case 'abs': return one(fn('sign', [u]));
        case 'sign': return one(mul(N(2), fn('dirac', [u])));
        case 'log10': return one(pow(mul(u, N(Math.LN10)), N(-1)));
      }
      return err(`diff does not know the derivative of ${e.name} in this lab.`);
    }
  }
}

// ---- printing ----
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** best rational p/q with q <= maxQ, by continued fractions */
export function rat(v: number, maxQ = 10000): [number, number] | null {
  if (!Number.isFinite(v)) return null;
  if (Number.isInteger(v)) return [v, 1];
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0;
  let x = v;
  for (let it = 0; it < 40; it++) {
    const a = Math.floor(x);
    const h2 = a * h1 + h0, k2 = a * k1 + k0;
    if (k2 > maxQ) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(h1 / k1 - v) <= 1e-12 * Math.max(1, Math.abs(v))) return [h1, k1];
    const f = x - a;
    if (f < 1e-15) break;
    x = 1 / f;
  }
  return Math.abs(h1 / k1 - v) <= 1e-12 * Math.max(1, Math.abs(v)) && k1 > 0 ? [h1, k1] : null;
}

/** a number as MATLAB's sym would show it: 1/2, (3*pi)/2, 2^(1/2), or a decimal */
export function numText(v: number): { s: string; atomic: boolean; neg: boolean; num: string; den: string } {
  const negv = v < 0;
  const a = Math.abs(v);
  const mk = (num: string, den: string) => ({ s: (negv ? '-' : '') + (den ? `${num.includes('*') ? `(${num})` : num}/${den}` : num), atomic: !den && !num.includes('*') && !num.includes('^'), neg: negv, num, den });
  if (!Number.isFinite(v)) return mk(Number.isNaN(v) ? 'NaN' : 'Inf', '');
  const r = rat(a, 10000);
  if (r && r[1] <= 10000 && (r[1] === 1 || r[0] < 1e7)) return mk(String(r[0]), r[1] === 1 ? '' : String(r[1]));
  const rp = rat(a / Math.PI, 100);
  if (rp) return mk(rp[0] === 1 ? 'pi' : `${rp[0]}*pi`, rp[1] === 1 ? '' : String(rp[1]));
  const sq = rat(a * a, 1000);
  if (sq && sq[0] < 10000) {
    // a = sqrt(p/q) = sqrt(p*q)/q; pull square factors out of p*q
    let inside = sq[0] * sq[1], outside = 1;
    for (let f = 2; f * f <= inside; f++) while (inside % (f * f) === 0) { inside /= f * f; outside *= f; }
    const g = gcd(outside, sq[1]);
    const on = outside / g, den = sq[1] / g;
    if (inside > 1) return mk(on === 1 ? `${inside}^(1/2)` : `${on}*${inside}^(1/2)`, den === 1 ? '' : String(den));
  }
  let s = a.toPrecision(15).replace(/0+$/, '').replace(/\.$/, '');
  if (s.includes('e')) s = a.toExponential(12).replace(/0+e/, 'e').replace(/\.e/, 'e');
  return mk(s, '');
}

function sortTerms(terms: SymNode[], mainVar: string | null): SymNode[] {
  // polynomials read from the highest power down; other sums keep the order they were built in
  const monomial = (t: SymNode) => {
    const [, rest] = coefOf(t);
    if (!rest) return true;
    const f = rest.t === '*' ? rest.a : [rest];
    return f.every((x) => { const [b, e] = baseExp(x); return b.t === 'v' && b.name === mainVar && isNum(e) && e.v > 0; });
  };
  if (!terms.every(monomial)) return terms;
  const deg = (t: SymNode): number => {
    const [, rest] = coefOf(t);
    if (!rest) return -1;
    const f = rest.t === '*' ? rest.a : [rest];
    let d = 0, other = false;
    for (const x of f) {
      const [b, e] = baseExp(x);
      if (b.t === 'v' && b.name === mainVar && isNum(e)) d += e.v;
      else other = true;
    }
    return other ? (d > 0 ? d : 0.5) : d;
  };
  return terms.map((t, i) => ({ t, i, d: deg(t) })).sort((a, b) => b.d - a.d || a.i - b.i).map((x) => x.t);
}

export function symText(e: SymNode): string {
  return pr(e, 0, defaultVar(e));
}

/** precedence: 0 top, 1 sum, 2 product, 3 power base */
function pr(e: SymNode, prec: number, mv: string | null): string {
  switch (e.t) {
    case 'n': {
      const t = numText(e.v);
      return (prec >= 2 && (t.neg || !t.atomic)) || (prec >= 3 && t.den) ? `(${t.s})` : t.s;
    }
    case 'c': {
      const im = numText(Math.abs(e.im));
      const imS = `${im.atomic ? im.s : `(${im.s})`}i`.replace(/^1i$/, '1i');
      if (e.re === 0) { const s = (e.im < 0 ? '-' : '') + imS; return prec >= 2 && e.im < 0 ? `(${s})` : s; }
      const s = `${numText(e.re).s} ${e.im < 0 ? '-' : '+'} ${imS}`;
      return prec >= 1 ? `(${s})` : s;
    }
    case 'v': return e.name;
    case '+': {
      const ts = sortTerms(e.a, mv);
      // MATLAB avoids a leading minus: 1 - exp(-t) rather than -exp(-t) + 1
      const isNeg = (t: SymNode) => { const [c] = coefOf(t); return c < 0 || (t.t === 'n' && t.v < 0); };
      if (ts.length > 1 && isNeg(ts[0])) {
        const k = ts.findIndex((t) => !isNeg(t) && !(t.t === 'c'));
        if (k > 0) ts.unshift(...ts.splice(k, 1));
      }
      let s = '';
      ts.forEach((t, i) => {
        const [c] = coefOf(t);
        const negT = c < 0 || (t.t === 'c' && t.re === 0 && t.im < 0) || (t.t === 'n' && t.v < 0);
        const body = pr(negT ? neg(t) : t, 1, mv);
        s += i === 0 ? (negT ? `-${body}` : body) : negT ? ` - ${body}` : ` + ${body}`;
      });
      return prec >= 1 ? `(${s})` : s;
    }
    case '*': {
      let c = 1;
      let cplx: SymNode | null = null;
      const numF: SymNode[] = [], denF: SymNode[] = [];
      for (const f0 of e.a) {
        let f = f0;
        // a sum of only negative terms reads better with the minus outside: -exp(-t)*(t + 1)
        if (f.t === '+' && f.a.every((t) => coefOf(t)[0] < 0)) { f = add(...f.a.map(neg)); c = -c; }
        if (isNum(f)) { c *= f.v; continue; }
        if (f.t === 'c') {
          // -1i*w prints as -w*1i
          if (f.re === 0 && f.im < 0) { c = -c; cplx = { t: 'c', re: 0, im: -f.im }; } else cplx = f;
          continue;
        }
        const [b, ex] = baseExp(f);
        if (isNum(ex) && ex.v < 0) denF.push(ex.v === -1 ? b : pow(b, N(-ex.v)));
        else numF.push(f);
      }
      const negC = c < 0;
      const ct = numText(Math.abs(c));
      const numParts: string[] = [];
      if (ct.num !== '1' || (!numF.length && !cplx)) numParts.push(ct.num);
      for (const f of numF) numParts.push(pr(f, 2, mv));
      if (cplx) numParts.push(pr(cplx, 2, mv));
      const dens: string[] = [];
      if (ct.den) dens.push(ct.den);
      for (const f of denF) dens.push(pr(f, 2, mv));
      let s: string;
      const numS = numParts.join('*');
      if (dens.length) {
        const denS = dens.length > 1 ? `(${dens.join('*')})` : dens[0];
        s = `${numParts.length > 1 ? `(${numS})` : numS}/${denS}`;
      } else s = numS;
      if (negC) s = '-' + s;
      return (prec >= 2 && (negC || dens.length)) || (prec >= 3) ? `(${s})` : s;
    }
    case '^': {
      // x^-2 prints as 1/x^2
      if (isNum(e.e) && e.e.v < 0) return pr({ t: '*', a: [e] }, prec, mv);
      const base = pr(e.b, 3, mv);
      let ex: string;
      if (isNum(e.e) && Number.isInteger(e.e.v) && e.e.v >= 0) ex = String(e.e.v);
      else if (e.e.t === 'v') ex = e.e.name;
      else ex = `(${pr(e.e, 0, mv)})`;
      return `${base}^${ex}`;
    }
    case 'f': {
      if (e.name === 'dirac' && e.a.length === 2) return `dirac(${pr(e.a[0], 0, mv)}, ${pr(e.a[1], 0, mv)})`;
      return `${e.name}(${e.a.map((x) => pr(x, 0, mv)).join(', ')})`;
    }
  }
}

// ---- operators on sym values ----
export function toSym(v: Value): SymNode {
  if (v.k === 'sym') return v.e;
  if (v.k === 'mat') {
    if (v.r * v.c !== 1) {
      const e = new MError('Arrays of symbolic expressions are not supported in this lab.');
      e.hint = 'To evaluate a symbolic expression on a time vector, use subs(f, t, tt) or fplot(f, [a b]).';
      throw e;
    }
    if (v.cls === 'char') return V(String.fromCharCode(v.re[0]));
    return v.im && v.im[0] !== 0 ? { t: 'c', re: v.re[0], im: v.im[0] } : N(v.re[0]);
  }
  return err(`A ${v.k === 'lti' ? 'model' : v.k} cannot be combined with a symbolic expression.`);
}

export function symBinop(op: string, a: Value, b: Value): Value {
  if (a.k === 'mat' && a.r * a.c !== 1 && b.k === 'sym') return symOverArray(op, a, b.e, true);
  if (b.k === 'mat' && b.r * b.c !== 1 && a.k === 'sym') return symOverArray(op, b, a.e, false);
  const x = toSym(a), y = toSym(b);
  switch (op) {
    case '+': return sym(add(x, y));
    case '-': return sym(sub(x, y));
    case '*': case '.*': return sym(mul(x, y));
    case '/': case './': {
      if (isNum(y) && y.v === 0) err('Division by zero.');
      return sym(div(x, y));
    }
    case '\\': case '.\\': return sym(div(y, x));
    case '^': case '.^': return sym(pow(x, y));
    case '==': case '~=': {
      const same = key(x) === key(y);
      return { k: 'mat', r: 1, c: 1, re: Float64Array.of((op === '==') === same ? 1 : 0), im: null, cls: 'logical' };
    }
  }
  return err(`Operator '${op}' is not supported for symbolic expressions in this lab.`);
}
function symOverArray(op: string, arr: Mat, s: SymNode, arrLeft: boolean): Value {
  const e = new MError('Arrays of symbolic expressions are not supported in this lab.');
  e.hint = `To get numbers, substitute first: y = subs(f, t, tt), or use matlabFunction(f) to make a function handle. (Operator '${op}' with a ${arr.r}×${arr.c} array ${arrLeft ? 'on the left' : 'on the right'}.)`;
  void s;
  throw e;
}
export function symUnary(op: string, a: Sym): Value {
  if (op === '-') return sym(neg(a.e));
  if (op === '+') return a;
  return err('Logical NOT of a symbolic expression is not supported.');
}

/** numbers from a symbolic expression with no variables left */
export function symDouble(e: SymNode): Mat {
  const fv = freeVars(e);
  if (fv.size) {
    const x = new MError(`Unable to convert expression containing symbolic variables into double array. Apply 'subs' function first to substitute values for variables.`);
    x.hint = `The expression still contains ${[...fv].join(', ')}.`;
    throw x;
  }
  const [re, im] = evalC(e, {});
  const m = mat(1, 1, Float64Array.of(re));
  if (Math.abs(im) > 1e-14 * Math.max(1, Math.abs(re))) m.im = Float64Array.of(im);
  return m;
}
export function numFromValue(v: Value): number {
  return toMat(v).re[0];
}
