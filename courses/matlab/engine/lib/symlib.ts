// Symbolic Math functions for the Signals and Control courses: syms, subs, diff, int,
// laplace/ilaplace, ztrans/iztrans, fourier, partfrac, numden, sym2poly, matlabFunction, …
import { def } from '../interp';
import { type Value, MError, cell, err, isChar, mat, num, row, scalarOf, toMat, toStr } from '../values';
import {
  type SymNode, N, V, ONE, ZERO, add, defaultVar, diff, evalC, fn, freeVars, mul, neg, numText, pow, rat, sub, substitute, sym, symDouble, symText, toSym,
} from '../sym';
import { partialFractions } from './signal';
import { roots } from '../linalg';
import { parseExpression } from '../parser';

const isNum = (e: SymNode): e is { t: 'n'; v: number } => e.t === 'n';
const S = (v: Value, fnm: string): SymNode => {
  if (v.k === 'sym') return v.e;
  if (v.k === 'mat' && v.cls !== 'char' && v.r * v.c === 1) return toSym(v);
  if (isChar(v)) return V(toStr(v));
  return err(`${fnm} needs a symbolic expression. Create the variable first with syms t.`, fnm);
};
const varName = (v: Value | undefined, fallback: string): string => {
  if (!v) return fallback;
  if (v.k === 'sym' && v.e.t === 'v') return v.e.name;
  if (isChar(v)) return toStr(v);
  return fallback;
};

// ---- creating symbols ----
def('syms', (args, _n, ip) => {
  const flags = new Set(['real', 'positive', 'integer', 'rational', 'clear', 'nonnegative']);
  for (const a of args) {
    const name = toStr(a, 'syms');
    if (flags.has(name)) continue;
    if (name.includes('(')) {
      const e = new MError('Symbolic functions such as f(t) are not supported in this lab.');
      e.hint = 'Write the expression directly: syms t; f = exp(-2*t)*cos(3*t); then subs(f, t, 2) or fplot(f, [0 5]).';
      throw e;
    }
    if (!/^[A-Za-z]\w*$/.test(name)) err(`'${name}' is not a valid variable name.`, 'syms');
    ip.setVar(name, sym(V(name)));
  }
  return [];
});
def('sym', (args) => {
  const a = args[0];
  if (isChar(a)) {
    const s = toStr(a);
    if (/^[A-Za-z]\w*$/.test(s)) return [sym(V(s))];
    const x = Number(s.includes('/') ? s.split('/').reduce((p, q, i) => (i ? p / Number(q) : Number(q)), 0) : s);
    if (Number.isFinite(x)) return [sym(N(x))];
    return err('sym takes a name or a number in this lab: sym(\'t\') or sym(1/3).', 'sym');
  }
  if (a.k === 'sym') return [a];
  const m = toMat(a, 'sym');
  if (m.r * m.c !== 1) err('Symbolic arrays are not supported in this lab; keep one expression per variable.', 'sym');
  return [sym(toSym(m))];
});

// ---- substitution and evaluation ----
def('subs', (args, _n, ip) => {
  const f = S(args[0], 'subs');
  if (args.length === 1) {
    let e = f;
    for (const v of freeVars(f)) {
      const w = ip.getVar(v);
      if (w && w.k === 'mat' && w.cls !== 'char' && w.r * w.c === 1) e = substitute(e, v, toSym(w));
    }
    return [sym(e)];
  }
  let olds: string[], news: Value[];
  if (args.length === 2) { olds = [defaultVar(f) ?? 'x']; news = [args[1]]; }
  else if (args[1].k === 'cell') { olds = args[1].v.map((v) => varName(v, 'x')); news = (args[2] as { v: Value[] }).v; }
  else { olds = [varName(args[1], defaultVar(f) ?? 'x')]; news = [args[2]]; }
  // an array of numbers: evaluate point by point and give numbers back
  const arrayIdx = news.findIndex((v) => v.k === 'mat' && v.cls !== 'char' && v.r * v.c !== 1);
  if (arrayIdx >= 0) {
    const arr = toMat(news[arrayIdx]);
    let e = f;
    olds.forEach((o, i) => { if (i !== arrayIdx) e = substitute(e, o, S(news[i], 'subs')); });
    const out = mat(arr.r, arr.c);
    const name = olds[arrayIdx];
    let cx: Float64Array | null = null;
    const rest = [...freeVars(e)].filter((v) => v !== name);
    if (rest.length) {
      const x = new MError(`The result would still contain ${rest.join(', ')}. Substitute every variable to get numbers.`, 'subs');
      throw x;
    }
    for (let k = 0; k < out.re.length; k++) {
      const [re, im] = evalC(e, { [name]: arr.re[k] });
      out.re[k] = re;
      if (Math.abs(im) > 1e-12 * Math.max(1, Math.abs(re))) { cx = cx ?? new Float64Array(out.re.length); cx[k] = im; }
    }
    out.im = cx;
    return [out];
  }
  let e = f;
  olds.forEach((o, i) => { e = substitute(e, o, S(news[i], 'subs')); });
  return [sym(e)];
});
def('__symdiff', (args) => {
  const f = S(args[0], 'diff');
  let v = defaultVar(f) ?? 'x', n = 1;
  for (const a of args.slice(1)) {
    if (a.k === 'sym' || isChar(a)) v = varName(a, v);
    else n = scalarOf(a, 'diff');
  }
  let e = f;
  for (let k = 0; k < n; k++) e = diff(e, v);
  return [sym(e)];
});
def('pretty', (args, _n, ip) => { ip.print(`  ${symText(S(args[0], 'pretty'))}\n`); return []; });
def('symvar', (args) => {
  const vs = [...freeVars(S(args[0], 'symvar'))].sort();
  return [vs.length === 1 ? sym(V(vs[0])) : cell(1, vs.length, vs.map((v) => sym(V(v))))];
});
def('matlabFunction', (args, _n, ip) => {
  const f = S(args[0], 'matlabFunction');
  let vars = [...freeVars(f)].sort();
  for (let k = 1; k + 1 < args.length; k++) if (isChar(args[k]) && toStr(args[k]).toLowerCase() === 'vars') {
    const v = args[k + 1];
    vars = v.k === 'cell' ? v.v.map((x) => varName(x, 'x')) : [varName(v, 'x')];
  }
  const code = codeOf(f);
  const text = `@(${vars.join(',')})${code}`;
  return [ip.evalSingle(parseExpression(text))];
});
/** MATLAB code for an expression, vectorized with .* ./ .^ */
function codeOf(e: SymNode): string {
  switch (e.t) {
    case 'n': return Number.isInteger(e.v) ? String(e.v) : Math.abs(e.v / Math.PI - Math.round(e.v / Math.PI)) < 1e-12 && Math.round(e.v / Math.PI) !== 0 ? `${Math.round(e.v / Math.PI)}.*pi` : String(e.v);
    case 'c': return `(${e.re}+${e.im}i)`;
    case 'v': return e.name;
    case '+': return `(${e.a.map(codeOf).join('+')})`.replace(/\+-/g, '-');
    case '*': return e.a.map((x) => (x.t === '+' ? codeOf(x) : codeOf(x))).join('.*');
    case '^': return `${e.b.t === 'v' || (e.b.t === 'n' && e.b.v >= 0) ? codeOf(e.b) : `(${codeOf(e.b)})`}.^${isNum(e.e) && e.e.v >= 0 ? codeOf(e.e) : `(${codeOf(e.e)})`}`;
    case 'f': {
      const name = e.name === 'rectangularPulse' ? 'rectangularPulse' : e.name === 'triangularPulse' ? 'triangularPulse' : e.name;
      return `${name}(${e.a.map(codeOf).join(',')})`;
    }
  }
}

// ---- rational functions in one variable ----
interface Rat { n: number[]; d: number[] }
const padTo = (a: number[], n: number) => new Array(Math.max(0, n - a.length)).fill(0).concat(a);
const pmul = (a: number[], b: number[]) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
const padd = (a: number[], b: number[]) => { const n = Math.max(a.length, b.length); const A = padTo(a, n), B = padTo(b, n); return A.map((x, i) => x + B[i]); };
function trimP(p: number[]): number[] {
  const s = Math.max(1e-300, ...p.map(Math.abs));
  let k = 0;
  while (k < p.length - 1 && Math.abs(p[k]) < 1e-13 * s) k++;
  return p.slice(k);
}
/** an expression as num(x)/den(x), or null if it is not rational in x */
export function toRational(e: SymNode, x: string): Rat | null {
  switch (e.t) {
    case 'n': return { n: [e.v], d: [1] };
    case 'c': return null;
    case 'v': return e.name === x ? { n: [1, 0], d: [1] } : e.name === 'pi' ? { n: [Math.PI], d: [1] } : null;
    case '+': {
      let acc: Rat = { n: [0], d: [1] };
      for (const t of e.a) {
        const r = toRational(t, x);
        if (!r) return null;
        acc = { n: padd(pmul(acc.n, r.d), pmul(r.n, acc.d)), d: pmul(acc.d, r.d) };
      }
      return acc;
    }
    case '*': {
      let acc: Rat = { n: [1], d: [1] };
      for (const t of e.a) {
        const r = toRational(t, x);
        if (!r) return null;
        acc = { n: pmul(acc.n, r.n), d: pmul(acc.d, r.d) };
      }
      return acc;
    }
    case '^': {
      if (!isNum(e.e) || !Number.isInteger(e.e.v)) {
        if (!freeVars(e).has(x)) { try { const v = symDouble(e).re[0]; return { n: [v], d: [1] }; } catch { return null; } }
        return null;
      }
      const b = toRational(e.b, x);
      if (!b) return null;
      let acc: Rat = { n: [1], d: [1] };
      for (let k = 0; k < Math.abs(e.e.v); k++) acc = { n: pmul(acc.n, b.n), d: pmul(acc.d, b.d) };
      return e.e.v < 0 ? { n: acc.d, d: acc.n } : acc;
    }
    case 'f':
      if (!freeVars(e).has(x)) { try { const v = symDouble(e).re[0]; return { n: [v], d: [1] }; } catch { return null; } }
      return null;
  }
}

/** snap a computed number to a nearby simple value: 1/2, 3^(1/2)/2, pi/3 … */
export function snap(x: number): number {
  if (!Number.isFinite(x)) return x;
  if (Math.abs(x) < 1e-10) return 0;
  const tol = 1e-8 * Math.max(1, Math.abs(x));
  const r = rat(x, 1000);
  const r2 = (() => { try { return roundRat(x, 1000); } catch { return null; } })();
  if (r && Math.abs(r[0] / r[1] - x) < tol) return r[0] / r[1];
  if (r2 && Math.abs(r2 - x) < tol) return r2;
  const sq = roundRat(x * x, 1000);
  if (sq !== null && Math.abs(Math.sign(x) * Math.sqrt(sq) - x) < tol) return Math.sign(x) * Math.sqrt(sq);
  const pi = roundRat(x / Math.PI, 100);
  if (pi !== null && Math.abs(pi * Math.PI - x) < tol) return pi * Math.PI;
  return x;
}
function roundRat(x: number, maxQ: number): number | null {
  for (let q = 1; q <= maxQ; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return p / q;
  }
  return null;
}
const sn = (x: number) => N(snap(x));

export function polySym(p: number[], x: string): SymNode {
  const q = trimP(p);
  const n = q.length - 1;
  return add(...q.map((c, i) => (c === 0 ? ZERO : mul(sn(c), pow(V(x), N(n - i))))));
}

/** a rational function shown the way MATLAB tends to: denominator in real factors */
export function ratSym(r: Rat, x: string): SymNode {
  const nn = trimP(r.n), dd = trimP(r.d);
  // cancel common roots
  const zr = nn.length > 1 ? roots(nn) : { re: [], im: [] };
  const pr = dd.length > 1 ? roots(dd) : { re: [], im: [] };
  const zl = zr.re.map((re, i) => [re, zr.im[i]]), pl = pr.re.map((re, i) => [re, pr.im[i]]);
  for (let i = 0; i < zl.length; i++) for (let j = 0; j < pl.length; j++) {
    if (Math.hypot(zl[i][0] - pl[j][0], zl[i][1] - pl[j][1]) < 1e-7 * Math.max(1, Math.hypot(pl[j][0], pl[j][1]))) { zl.splice(i, 1); pl.splice(j, 1); i--; break; }
  }
  const k = nn[0] / dd[0];
  const factor = (rs: number[][]): SymNode[] => {
    const out: SymNode[] = [];
    const used = rs.map(() => false);
    rs.forEach(([re, im], i) => {
      if (used[i]) return;
      used[i] = true;
      if (Math.abs(im) > 1e-9 * Math.max(1, Math.abs(re))) {
        const j = rs.findIndex(([r2, i2], q) => !used[q] && Math.abs(r2 - re) < 1e-7 * Math.max(1, Math.abs(re)) && Math.abs(i2 + im) < 1e-7 * Math.max(1, Math.abs(im)));
        if (j >= 0) used[j] = true;
        out.push(add(pow(V(x), N(2)), mul(sn(-2 * re), V(x)), sn(re * re + im * im)));
      } else out.push(snap(re) === 0 ? V(x) : add(V(x), sn(-re)));
    });
    return out;
  };
  const numF = factor(zl);
  // the numerator reads better expanded unless it is only powers of x
  let numPart: SymNode;
  const zerosAt0 = zl.filter(([re, im]) => Math.abs(re) < 1e-10 && Math.abs(im) < 1e-10).length;
  const restZ = zl.filter(([re, im]) => !(Math.abs(re) < 1e-10 && Math.abs(im) < 1e-10));
  if (restZ.length) {
    let p = [1];
    for (const [re, im] of restZ) p = pmul(p, Math.abs(im) > 1e-9 ? [1, -re, 0] : [1, -re]);
    // multiply the conjugate pairs properly
    const rr = restZ.map(([a]) => a), ii = restZ.map(([, b]) => b);
    p = realPoly(rr, ii);
    numPart = mul(pow(V(x), N(zerosAt0)), polySym(p.map((c) => c * k), x));
  } else numPart = mul(sn(k), ...numF);
  const den = factor(pl);
  return mul(numPart, ...den.map((f) => pow(f, N(-1))));
}
function realPoly(re: number[], im: number[]): number[] {
  let cr = [1], ci = [0];
  for (let k = 0; k < re.length; k++) {
    const nr = new Array(cr.length + 1).fill(0), ni = new Array(cr.length + 1).fill(0);
    for (let i = 0; i < cr.length; i++) {
      nr[i] += cr[i]; ni[i] += ci[i];
      nr[i + 1] -= cr[i] * re[k] - ci[i] * im[k];
      ni[i + 1] -= cr[i] * im[k] + ci[i] * re[k];
    }
    cr = nr; ci = ni;
  }
  return cr;
}

def('numden', (args, nargout) => {
  const f = S(args[0], 'numden');
  const x = defaultVar(f) ?? 'x';
  const r = toRational(f, x);
  if (!r) err('numden needs a rational expression, such as (s + 2)/(s^2 + 3*s + 2).', 'numden');
  // clear fractions so both polynomials have integer-looking coefficients where possible
  let scale = 1;
  for (const c of [...r!.n, ...r!.d]) { const q = rat(c / (r!.d[0] || 1), 1000); if (q) scale = lcm(scale, q[1]); }
  const lead = r!.d[0];
  const nN = r!.n.map((c) => (c / lead) * scale), dN = r!.d.map((c) => (c / lead) * scale);
  return nargout > 1 ? [sym(polySym(nN, x)), sym(polySym(dN, x))] : [sym(polySym(nN, x))];
});
const lcm = (a: number, b: number) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return (a / x) * b; };
def('sym2poly', (args) => {
  const f = S(args[0], 'sym2poly');
  const x = defaultVar(f) ?? 'x';
  const r = toRational(f, x);
  if (!r || trimP(r.d).length !== 1) err('sym2poly needs a polynomial, such as s^2 + 3*s + 2.', 'sym2poly');
  return [row(trimP(r!.n).map((c) => snap(c / r!.d[0])))];
});
def('poly2sym', (args) => {
  const c = Array.from(toMat(args[0], 'poly2sym').re);
  return [sym(polySym(c, varName(args[1], 'x')))];
});
def(['simplify', 'simplifyFraction'], (args) => {
  const f = S(args[0], 'simplify');
  const x = defaultVar(f);
  if (x) {
    const r = toRational(f, x);
    if (r && f.t !== 'v') return [sym(ratSym(r, x))];
  }
  return [sym(f)];
});
function expandNode(e: SymNode): SymNode {
  switch (e.t) {
    case '+': return add(...e.a.map(expandNode));
    case '*': {
      let terms: SymNode[] = [ONE];
      for (const f of e.a) {
        const fe = expandNode(f);
        const parts = fe.t === '+' ? fe.a : [fe];
        const next: SymNode[] = [];
        for (const a of terms) for (const b of parts) next.push(mul(a, b));
        terms = next;
      }
      return add(...terms);
    }
    case '^': {
      if (e.b.t === '+' && isNum(e.e) && Number.isInteger(e.e.v) && e.e.v > 1 && e.e.v <= 12) {
        // multiply the sum out factor by factor (a raw product, so mul does not fold it back into a power)
        return expandNode({ t: '*', a: new Array(e.e.v).fill(e.b) });
      }
      return pow(expandNode(e.b), e.e);
    }
    case 'f': return fn(e.name, e.a.map(expandNode));
    default: return e;
  }
}
def(['expand', 'collect'], (args) => [sym(expandNode(S(args[0], 'expand')))]);
def('factor', (args) => {
  const f = S(args[0], 'factor');
  if (f.t === 'n' && Number.isInteger(f.v)) {
    const out: number[] = [];
    let x = Math.abs(f.v);
    for (let p = 2; p * p <= x; p++) while (x % p === 0) { out.push(p); x /= p; }
    if (x > 1) out.push(x);
    return [row(out)];
  }
  const x = defaultVar(f) ?? 'x';
  const r = toRational(f, x);
  if (!r) return [sym(f)];
  return [sym(factorPoly(r, x))];
});
function factorPoly(r: Rat, x: string): SymNode {
  const nn = trimP(r.n), dd = trimP(r.d);
  const fac = (p: number[]): SymNode => {
    if (p.length < 2) return sn(p[0]);
    const rt = roots(p);
    const parts: SymNode[] = [sn(p[0])];
    const used = rt.re.map(() => false);
    rt.re.forEach((re, i) => {
      if (used[i]) return;
      used[i] = true;
      const im = rt.im[i];
      if (Math.abs(im) > 1e-9) {
        const j = rt.re.findIndex((r2, q) => !used[q] && Math.abs(r2 - re) < 1e-7 && Math.abs(rt.im[q] + im) < 1e-7);
        if (j >= 0) used[j] = true;
        parts.push(add(pow(V(x), N(2)), mul(sn(-2 * re), V(x)), sn(re * re + im * im)));
      } else parts.push(snap(re) === 0 ? V(x) : add(V(x), sn(-re)));
    });
    return mul(...parts);
  };
  return mul(fac(nn), pow(fac(dd), N(-1)));
}

// ---- integrals ----
const GK_X = [0.991455371120813, 0.949107912342759, 0.864864423359769, 0.741531185599394, 0.586087235467691, 0.405845151377397, 0.207784955007898, 0];
const GK_W = [0.022935322010529, 0.063092092629979, 0.104790010322250, 0.140653259715525, 0.169004726639267, 0.190350578064785, 0.204432940075298, 0.209482141084728];
const G_W = [0.129484966168870, 0.279705391489277, 0.381830050505119, 0.417959183673469];
/** adaptive Gauss–Kronrod (7, 15) on [a, b]; infinite limits by a change of variable */
export function quadgk(f: (x: number) => number, a: number, b: number, tol = 1e-10): number {
  if (a === b) return 0;
  if (a > b) return -quadgk(f, b, a, tol);
  if (!Number.isFinite(a) && !Number.isFinite(b)) return quadgk((t) => { const x = t / (1 - t * t); return f(x) * (1 + t * t) / (1 - t * t) ** 2; }, -1, 1, tol);
  if (!Number.isFinite(b)) return quadgk((t) => { const x = a + t / (1 - t); return f(x) / (1 - t) ** 2; }, 0, 1, tol);
  if (!Number.isFinite(a)) return quadgk((t) => { const x = b - (1 - t) / t; return f(x) / (t * t); }, 0, 1, tol);
  let evals = 0;
  const seg = (lo: number, hi: number): [number, number] => {
    const c = (lo + hi) / 2, h = (hi - lo) / 2;
    let k = 0, g = 0;
    for (let i = 0; i < 8; i++) {
      const x = GK_X[i];
      const f1 = f(c - h * x), f2 = i === 7 ? 0 : f(c + h * x);
      evals += 2;
      const fs = i === 7 ? f1 : f1 + f2;
      const v1 = Number.isFinite(fs) ? fs : 0;
      k += GK_W[i] * v1;
      if (i % 2 === 1) g += G_W[(i - 1) / 2] * v1;
      if (i === 7) g += G_W[3] * v1;
    }
    return [k * h, Math.abs((k - g) * h)];
  };
  const stack: [number, number, number][] = [];
  let total = 0;
  const [v0, e0] = seg(a, b);
  stack.push([a, b, e0]);
  let est = v0;
  let guard = 0;
  const parts = new Map<string, number>();
  parts.set(`${a},${b}`, v0);
  while (stack.length && guard++ < 4000) {
    stack.sort((p, q) => p[2] - q[2]);
    const [lo, hi, e] = stack[stack.length - 1];
    if (e <= tol * Math.max(1, Math.abs(est)) || hi - lo < 1e-14 * Math.max(1, Math.abs(lo))) break;
    stack.pop();
    est -= parts.get(`${lo},${hi}`)!;
    const mid = (lo + hi) / 2;
    const [v1, e1] = seg(lo, mid), [v2, e2] = seg(mid, hi);
    parts.set(`${lo},${mid}`, v1); parts.set(`${mid},${hi}`, v2);
    est += v1 + v2;
    stack.push([lo, mid, e1], [mid, hi, e2]);
    if (evals > 200000) break;
  }
  total = est;
  return total;
}
def('int', (args) => {
  const f = S(args[0], 'int');
  let v = defaultVar(f) ?? 'x';
  let lims: Value[] = [];
  const rest = args.slice(1);
  if (rest.length === 1 || rest.length === 3) { v = varName(rest[0], v); lims = rest.slice(1); }
  else if (rest.length === 2) lims = rest;
  if (lims.length === 2) {
    const a = scalarOf(lims[0].k === 'sym' ? symDouble(lims[0].e) : lims[0], 'int'), b = scalarOf(lims[1].k === 'sym' ? symDouble(lims[1].e) : lims[1], 'int');
    const others = [...freeVars(f)].filter((x) => x !== v);
    if (others.length) err(`This lab integrates expressions in one variable; ${others.join(', ')} is still unknown.`, 'int');
    const anti = antiderivative(f, v);
    if (anti && Number.isFinite(a) && Number.isFinite(b)) {
      const val = symDouble(substitute(anti, v, N(b))).re[0] - symDouble(substitute(anti, v, N(a))).re[0];
      return [sym(sn(val))];
    }
    const val = quadgk((x) => evalC(f, { [v]: x })[0], a, b, 1e-11);
    return [sym(sn(val))];
  }
  const anti = antiderivative(f, v);
  if (!anti) {
    const e = new MError('int could not find an antiderivative of this expression in this lab.', 'int');
    e.hint = 'Give limits for a definite integral, such as int(f, t, 0, Inf), or use integral(@(t) …, a, b) for numbers.';
    throw e;
  }
  return [sym(anti)];
});
/** linear argument a*x + b, or null */
function linear(e: SymNode, x: string): [number, number] | null {
  const r = toRational(e, x);
  if (!r || trimP(r.d).length !== 1) return null;
  const n = trimP(r.n).map((c) => c / r.d[0]);
  if (n.length > 2) return null;
  return n.length === 2 ? [n[0], n[1]] : [0, n[0]];
}
function antiderivative(e: SymNode, x: string): SymNode | null {
  if (!freeVars(e).has(x)) return mul(e, V(x));
  if (e.t === '+') {
    const parts = e.a.map((t) => antiderivative(t, x));
    return parts.every(Boolean) ? add(...(parts as SymNode[])) : null;
  }
  const factors = e.t === '*' ? e.a : [e];
  const consts = factors.filter((f) => !freeVars(f).has(x));
  const vars = factors.filter((f) => freeVars(f).has(x));
  const c = mul(...consts);
  let n = 0;
  const others: SymNode[] = [];
  for (const f of vars) {
    if (f.t === 'v' && f.name === x) n += 1;
    else if (f.t === '^' && f.b.t === 'v' && f.b.name === x && isNum(f.e)) n += f.e.v;
    else others.push(f);
  }
  const X = V(x);
  if (!others.length) {
    if (n === -1) return mul(c, fn('log', [X]));
    return mul(c, pow(X, N(n + 1)), N(1 / (n + 1)));
  }
  if (others.length !== 1 || !Number.isInteger(n) || n < 0 || n > 8) {
    // 1/(a x + b)
    if (others.length === 1 && n === 0 && others[0].t === '^' && isNum(others[0].e) && others[0].e.v === -1) {
      const l = linear(others[0].b, x);
      if (l && l[0]) return mul(c, N(1 / l[0]), fn('log', [others[0].b]));
    }
    return null;
  }
  const g = others[0];
  if (g.t !== 'f') return null;
  const l = linear(g.a[0], x);
  if (!l || !l[0]) return null;
  const [a] = l;
  const u = g.a[0];
  // integrate x^n * g(u) by parts, step by step
  const base = (k: number): SymNode | null => {
    if (k === 0) {
      switch (g.name) {
        case 'exp': return mul(N(1 / a), fn('exp', [u]));
        case 'sin': return mul(N(-1 / a), fn('cos', [u]));
        case 'cos': return mul(N(1 / a), fn('sin', [u]));
        case 'sinh': return mul(N(1 / a), fn('cosh', [u]));
        case 'cosh': return mul(N(1 / a), fn('sinh', [u]));
        default: return null;
      }
    }
    return null;
  };
  if (g.name === 'exp') {
    // ∫ x^n e^u = e^u Σ (-1)^k n!/(n-k)! x^(n-k) / a^(k+1)
    let s: SymNode = ZERO;
    let fact = 1;
    for (let k = 0; k <= n; k++) {
      if (k > 0) fact *= n - k + 1;
      s = add(s, mul(N(((k % 2 ? -1 : 1) * fact) / Math.pow(a, k + 1)), pow(X, N(n - k))));
    }
    return mul(c, fn('exp', [u]), s);
  }
  if (g.name === 'sin' || g.name === 'cos') {
    // repeated parts: ∫ x^n sin u, ∫ x^n cos u
    const go = (k: number, kind: 'sin' | 'cos'): SymNode => {
      if (k === 0) return base(0) !== null ? (kind === 'sin' ? mul(N(-1 / a), fn('cos', [u])) : mul(N(1 / a), fn('sin', [u]))) : ZERO;
      const first = kind === 'sin' ? mul(N(-1 / a), pow(X, N(k)), fn('cos', [u])) : mul(N(1 / a), pow(X, N(k)), fn('sin', [u]));
      const rest = mul(N(kind === 'sin' ? k / a : -k / a), go(k - 1, kind === 'sin' ? 'cos' : 'sin'));
      return add(first, rest);
    };
    return mul(c, go(n, g.name));
  }
  return n === 0 ? (base(0) ? mul(c, base(0)!) : null) : null;
}
def(['integral', 'quad', 'quadgk', 'quadl'], (args, _n, ip) => {
  const f = args[0];
  const a = scalarOf(args[1], 'integral'), b = scalarOf(args[2], 'integral');
  let vectorized = true;
  const g = (x: number): number => {
    const v = toMat(ip.apply(f, [num(x)]), 'integral');
    return v.re[0];
  };
  // check the function works on arrays, as MATLAB's integral requires
  try { const v = toMat(ip.apply(f, [row([a === -Infinity ? -1 : a, b === Infinity ? 1 : b])]), 'integral'); if (v.r * v.c !== 2) vectorized = false; } catch { vectorized = false; }
  if (!vectorized) ip.warn('The integrand function should return an output the same size as its input (use .* ./ .^). The lab evaluated it one point at a time.');
  return [num(quadgk(g, a, b, 1e-10))];
});
def('fzero', (args, _n, ip) => {
  const f = (x: number) => toMat(ip.apply(args[0], [num(x)]), 'fzero').re[0];
  const x0 = toMat(args[1], 'fzero');
  let a: number, b: number;
  if (x0.r * x0.c >= 2) { a = x0.re[0]; b = x0.re[1]; }
  else {
    const s = x0.re[0];
    let d = Math.max(Math.abs(s) * 0.02, 0.02);
    a = s; b = s;
    let fa = f(a), fb = fa;
    for (let k = 0; k < 60 && fa * fb > 0; k++) { a = s - d; b = s + d; fa = f(a); fb = f(b); d *= 1.6; }
    if (fa * fb > 0) err('fzero could not find a sign change near the starting point. Try a bracket [a b] where the function changes sign.', 'fzero');
  }
  let fa = f(a), fb = f(b);
  if (fa === 0) return [num(a)];
  if (fb === 0) return [num(b)];
  if (fa * fb > 0) err('The function values at the interval endpoints must differ in sign.', 'fzero');
  for (let k = 0; k < 200; k++) {
    const m = (a + b) / 2, fm = f(m);
    if (fm === 0 || (b - a) / 2 < 1e-15 * Math.max(1, Math.abs(m))) return [num(m)];
    if (fa * fm < 0) { b = m; fb = fm; } else { a = m; fa = fm; }
  }
  void fb;
  return [num((a + b) / 2)];
});
def('limit', (args) => {
  const f = S(args[0], 'limit');
  const v = varName(args[1], defaultVar(f) ?? 'x');
  const at = args[2] ? scalarOf(args[2].k === 'sym' ? symDouble(args[2].e) : args[2], 'limit') : 0;
  const side = args[3] ? toStr(args[3]) : '';
  const ev = (x: number) => evalC(f, { [v]: x })[0];
  if (!Number.isFinite(at)) {
    const s = Math.sign(at);
    const y1 = ev(s * 1e6), y2 = ev(s * 1e9);
    if (Math.abs(y2) > 1e12) return [sym(N(y2 > 0 ? Infinity : -Infinity))];
    return [sym(sn(Math.abs(y1 - y2) < 1e-6 * Math.max(1, Math.abs(y2)) ? y2 : y2))];
  }
  const hs = [1e-4, 1e-6, 1e-8];
  const left = hs.map((h) => ev(at - h)), right = hs.map((h) => ev(at + h));
  const l = left[2], r = right[2];
  if (side === 'left') return [sym(sn(l))];
  if (side === 'right') return [sym(sn(r))];
  if (Math.abs(l - r) > 1e-4 * Math.max(1, Math.abs(l))) return [sym(N(NaN))];
  return [sym(sn((l + r) / 2))];
});

// ---- Laplace transform ----
const factorial = (n: number) => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
function terms(e: SymNode): SymNode[] { return e.t === '+' ? e.a : [e]; }
/** split a product into its numeric coefficient and the other factors */
function factorsOf(e: SymNode): { c: number; fs: SymNode[] } {
  if (e.t === 'n') return { c: e.v, fs: [] };
  const fs = e.t === '*' ? e.a : [e];
  let c = 1;
  const out: SymNode[] = [];
  for (const f of fs) { if (f.t === 'n') c *= f.v; else out.push(f); }
  return { c, fs: out };
}
const LAPLACE_HELP = 'This lab transforms sums of terms like t^n·exp(a*t)·sin(b*t) or cos(b*t), including heaviside(t - c) and dirac(t - c) shifts.';
function rewritePulses(e: SymNode, t: string): SymNode {
  switch (e.t) {
    case '+': return add(...e.a.map((x) => rewritePulses(x, t)));
    case '*': return mul(...e.a.map((x) => rewritePulses(x, t)));
    case '^': return pow(rewritePulses(e.b, t), e.e);
    case 'f':
      if (e.name === 'rectangularPulse') {
        const [a, b, x] = e.a.length === 3 ? e.a : e.a.length === 1 ? [N(-0.5), N(0.5), e.a[0]] : [N(-0.5), N(0.5), e.a[e.a.length - 1]];
        return sub(fn('heaviside', [sub(x, a)]), fn('heaviside', [sub(x, b)]));
      }
      return e;
    default: return e;
  }
}

export function laplaceOf(f: SymNode, t: string, s: SymNode): SymNode {
  const out: SymNode[] = [];
  for (const term of terms(rewritePulses(f, t))) {
    // a shifted term keeps its other factors together, so (t - 1)*heaviside(t - 1) becomes exp(-s)/s^2
    const fs = term.t === '*' ? term.a : [term];
    const shifted = fs.some((x) => x.t === 'f' && (x.name === 'heaviside' || x.name === 'dirac'));
    if (shifted) out.push(laplaceTerm(term, t, s));
    else for (const x of terms(expandNode(term))) out.push(laplaceTerm(x, t, s));
  }
  return add(...out);
}
function laplaceTerm(term: SymNode, t: string, s: SymNode): SymNode {
  const { c, fs } = factorsOf(term);
  const consts: SymNode[] = [], deltas: Extract<SymNode, { t: 'f' }>[] = [], steps: number[] = [], rest: SymNode[] = [];
  for (const f of fs) {
    if (!freeVars(f).has(t)) { consts.push(f); continue; }
    if (f.t === 'f' && f.name === 'dirac' && f.a.length === 1) { deltas.push(f); continue; }
    if (f.t === 'f' && f.name === 'heaviside') {
      const l = linear(f.a[0], t);
      if (!l || l[0] <= 0) err(`laplace: heaviside(${symText(f.a[0])}) is not supported. ${LAPLACE_HELP}`, 'laplace');
      steps.push(-l![1] / l![0]);
      continue;
    }
    rest.push(f);
  }
  const k = mul(N(c), ...consts);
  if (deltas.length) {
    if (deltas.length > 1) err('laplace: a product of two dirac terms is not defined.', 'laplace');
    const l = linear(deltas[0].a[0], t);
    if (!l || !l[0]) err(`laplace: dirac(${symText(deltas[0].a[0])}) is not supported. ${LAPLACE_HELP}`, 'laplace');
    const tau = -l![1] / l![0];
    if (tau < 0) return ZERO;
    const g = substitute(mul(...rest, ...steps.map((st) => fn('heaviside', [sub(V(t), N(st))]))), t, N(tau));
    return mul(k, N(1 / Math.abs(l![0])), g, tau ? fn('exp', [mul(N(-tau), s)]) : ONE);
  }
  const tau = steps.length ? Math.max(...steps) : 0;
  if (tau > 0) {
    // f(t) u(t - tau) = shift of f(t + tau)
    const shifted = expandNode(substitute(mul(...rest), t, add(V(t), N(tau))));
    const inner = add(...terms(shifted).map((x) => basicLaplace(x, t, s)));
    const delay = fn('exp', [mul(N(-tau), s)]);
    return add(...terms(inner).map((x) => mul(k, delay, x)));
  }
  return add(...terms(expandNode(mul(...rest))).map((x) => mul(k, basicLaplace(x, t, s))));
}
function basicLaplace(term: SymNode, t: string, s: SymNode): SymNode {
  const { c, fs } = factorsOf(term);
  let n = 0, alpha = 0, cst = c;
  const trig: { name: string; w: number; ph: number }[] = [];
  for (const f of fs) {
    if (!freeVars(f).has(t)) { const v = evalC(f, {}); if (Math.abs(v[1]) > 1e-12) err('laplace: complex coefficients are not supported here.', 'laplace'); cst *= v[0]; continue; }
    if (f.t === 'v' && f.name === t) { n += 1; continue; }
    if (f.t === '^' && f.b.t === 'v' && f.b.name === t && isNum(f.e) && Number.isInteger(f.e.v) && f.e.v > 0) { n += f.e.v; continue; }
    if (f.t === '^' && isNum(f.e) && Number.isInteger(f.e.v) && f.e.v > 1 && f.b.t === 'f' && ['sin', 'cos'].includes(f.b.name)) {
      for (let q = 0; q < f.e.v; q++) { const l = linear(f.b.a[0], t); if (!l) err(LAPLACE_HELP, 'laplace'); trig.push({ name: f.b.name, w: l![0], ph: l![1] }); }
      continue;
    }
    if (f.t === 'f' && f.name === 'exp') { const l = linear(f.a[0], t); if (!l) err(`laplace: exp(${symText(f.a[0])}) is not supported. ${LAPLACE_HELP}`, 'laplace'); alpha += l![0]; cst *= Math.exp(l![1]); continue; }
    if (f.t === 'f' && ['sin', 'cos', 'sinh', 'cosh'].includes(f.name)) { const l = linear(f.a[0], t); if (!l) err(`laplace: ${f.name}(${symText(f.a[0])}) is not supported. ${LAPLACE_HELP}`, 'laplace'); trig.push({ name: f.name, w: l![0], ph: l![1] }); continue; }
    if (f.t === '^' && isNum(f.e) && f.b.t === 'n') { // a^t = exp(t log a)
      err(LAPLACE_HELP, 'laplace');
    }
    err(`laplace: the factor ${symText(f)} is not supported. ${LAPLACE_HELP}`, 'laplace');
  }
  // phases and products of trig functions become sums of single ones
  if (trig.some((g) => g.ph !== 0) || trig.length > 1) {
    const combos = expandTrig(trig);
    const tt = V(t);
    return add(...combos.map(({ coef, name, w }) => basicLaplace(mul(N(cst * coef), pow(tt, N(n)), alpha ? fn('exp', [mul(N(alpha), tt)]) : ONE, name === 'one' ? ONE : fn(name, [mul(N(w), tt)])), t, s)));
  }
  const sh = alpha ? add(s, N(-alpha)) : s;
  let F: SymNode;
  if (!trig.length) {
    F = mul(N(factorial(n)), pow(sh, N(-(n + 1))));
    return mul(N(cst), F);
  }
  const g = trig[0];
  const w = Math.abs(g.w), sgn = g.w < 0 && (g.name === 'sin' || g.name === 'sinh') ? -1 : 1;
  const S0 = V('__s');
  let base: SymNode;
  if (g.name === 'sin') base = mul(N(w), pow(add(pow(S0, N(2)), N(w * w)), N(-1)));
  else if (g.name === 'cos') base = mul(S0, pow(add(pow(S0, N(2)), N(w * w)), N(-1)));
  else if (g.name === 'sinh') base = mul(N(w), pow(add(pow(S0, N(2)), N(-w * w)), N(-1)));
  else base = mul(S0, pow(add(pow(S0, N(2)), N(-w * w)), N(-1)));
  for (let q = 0; q < n; q++) base = neg(diff(base, '__s'));
  F = substitute(base, '__s', sh);
  return mul(N(cst * sgn), F);
}
/** products and phase shifts of sin/cos as sums: cos(a)cos(b) = (cos(a-b) + cos(a+b))/2 … */
function expandTrig(list: { name: string; w: number; ph: number }[]): { coef: number; name: string; w: number }[] {
  type T = { coef: number; w: number; ph: number; kind: 'cos' | 'sin' };
  let acc: T[] = [{ coef: 1, w: 0, ph: 0, kind: 'cos' }];
  for (const g of list) {
    if (g.name !== 'sin' && g.name !== 'cos') err('laplace: products or phase shifts of sinh and cosh are not supported here.', 'laplace');
    const next: T[] = [];
    for (const a of acc) {
      const sum = { w: a.w + g.w, ph: a.ph + g.ph }, dif = { w: a.w - g.w, ph: a.ph - g.ph };
      const h = a.coef / 2;
      if (a.kind === 'cos' && g.name === 'cos') next.push({ coef: h, ...dif, kind: 'cos' }, { coef: h, ...sum, kind: 'cos' });
      else if (a.kind === 'sin' && g.name === 'sin') next.push({ coef: h, ...dif, kind: 'cos' }, { coef: -h, ...sum, kind: 'cos' });
      else if (a.kind === 'sin' && g.name === 'cos') next.push({ coef: h, ...sum, kind: 'sin' }, { coef: h, ...dif, kind: 'sin' });
      else next.push({ coef: h, ...sum, kind: 'sin' }, { coef: -h, ...dif, kind: 'sin' });
    }
    acc = next;
  }
  const out = new Map<string, { coef: number; name: string; w: number }>();
  const put = (name: string, w: number, coef: number) => {
    if (Math.abs(coef) < 1e-14) return;
    const key = `${name}:${w}`;
    const e = out.get(key);
    if (e) e.coef += coef; else out.set(key, { coef, name, w });
  };
  for (const x0 of acc) {
    const x = { ...x0 };
    if (x.w < 0) { x.w = -x.w; x.ph = -x.ph; if (x.kind === 'sin') x.coef = -x.coef; }
    const cp = Math.cos(x.ph), sp = Math.sin(x.ph);
    if (Math.abs(x.w) < 1e-15) { put('one', 0, x.coef * (x.kind === 'cos' ? cp : sp)); continue; }
    if (x.kind === 'cos') { put('cos', x.w, x.coef * cp); put('sin', x.w, -x.coef * sp); }
    else { put('sin', x.w, x.coef * cp); put('cos', x.w, x.coef * sp); }
  }
  return [...out.values()].filter((x) => Math.abs(x.coef) > 1e-14).map((x) => ({ ...x, coef: snap(x.coef) }));
}
def('laplace', (args) => {
  const f = S(args[0], 'laplace');
  const t = varName(args[1], freeVars(f).has('t') ? 't' : defaultVar(f) ?? 't');
  const s = args[2] ? S(args[2], 'laplace') : V(t === 's' ? 'z' : 's');
  return [sym(laplaceOf(f, t, s))];
});

// ---- inverse Laplace ----
function delayOf(term: SymNode, s: string): [number, SymNode] {
  const { c, fs } = factorsOf(term);
  let tau = 0;
  const rest: SymNode[] = [];
  for (const f of fs) {
    if (f.t === 'f' && f.name === 'exp') {
      const l = linear(f.a[0], s);
      if (l && l[1] === 0 && l[0] <= 0) { tau += -l[0]; continue; }
      if (l) { tau += -l[0]; rest.push(N(Math.exp(l[1]))); continue; }
    }
    rest.push(f);
  }
  return [tau, mul(N(c), ...rest)];
}
function timeFromRational(r: Rat, t: string, kind: 'laplace' | 'z'): SymNode {
  const { k, terms: pf } = partialFractions(trimP(r.n), trimP(r.d));
  const T = V(t);
  const out: SymNode[] = [];
  const reals = pf.filter((x) => Math.abs(x.p[1]) < 1e-9 * Math.max(1, Math.abs(x.p[0]))).sort((a, b) => b.p[0] - a.p[0]);
  const cplx = pf.filter((x) => x.p[1] > 1e-9 * Math.max(1, Math.abs(x.p[0]))).sort((a, b) => b.p[0] - a.p[0]);
  if (kind === 'laplace') {
    // direct terms: k(s) = k0 s^m + … → dirac derivatives
    const kk = k.map(snap);
    kk.forEach((c, i) => {
      const pw = kk.length - 1 - i;
      if (c !== 0) out.push(mul(N(c), pw === 0 ? fn('dirac', [T]) : fn('dirac', [N(pw), T])));
    });
    for (const term of reals) {
      const p = snap(term.p[0]);
      // the highest power of t first, as MATLAB writes it
      for (let j = term.r.length - 1; j >= 0; j--) {
        const c = snap(term.r[j][0] / factorial(j));
        if (c === 0) continue;
        out.push(mul(N(c), pow(T, N(j)), p === 0 ? ONE : fn('exp', [mul(N(p), T)])));
      }
    }
    for (const term of cplx) {
      const sg = snap(term.p[0]), w = snap(term.p[1]);
      term.r.forEach(([rr, ri], j) => {
        let A = snap((2 * rr) / factorial(j)), B = snap((-2 * ri) / factorial(j));
        // take a minus sign outside when the cosine part is negative: 1 - exp(-t)*(cos(3*t) + sin(3*t)/3)
        const flip = A < 0 || (A === 0 && B < 0) ? -1 : 1;
        A *= flip; B *= flip;
        const trig = add(A ? mul(N(A), fn('cos', [mul(N(w), T)])) : ZERO, B ? mul(N(B), fn('sin', [mul(N(w), T)])) : ZERO);
        if (trig.t === 'n' && trig.v === 0) return;
        out.push(mul(N(flip), pow(T, N(j)), sg === 0 ? ONE : fn('exp', [mul(N(sg), T)]), trig));
      });
    }
    return add(...out);
  }
  return ZERO;
}
def('ilaplace', (args) => {
  const F = S(args[0], 'ilaplace');
  const s = varName(args[1], freeVars(F).has('s') ? 's' : defaultVar(F) ?? 's');
  const t = args[2] ? varName(args[2], 't') : s === 't' ? 'x' : 't';
  const groups = new Map<number, SymNode[]>();
  for (const term of terms(F)) {
    const [tau, rest] = delayOf(term, s);
    const key = snap(tau);
    groups.set(key, [...(groups.get(key) ?? []), rest]);
  }
  const out: SymNode[] = [];
  for (const [tau, parts] of [...groups].sort((a, b) => a[0] - b[0])) {
    const r = toRational(add(...parts), s);
    if (!r) {
      const e = new MError('ilaplace in this lab handles rational functions of s, with exp(-a*s) delays.', 'ilaplace');
      e.hint = 'For example: ilaplace((s + 3)/(s^2 + 3*s + 2)) or ilaplace(exp(-2*s)/(s + 1)).';
      throw e;
    }
    let g = timeFromRational(r, t, 'laplace');
    if (tau > 0) g = mul(fn('heaviside', [sub(V(t), N(tau))]), substitute(g, t, sub(V(t), N(tau))));
    out.push(g);
  }
  return [sym(add(...out))];
});

// ---- Fourier transform: through the Laplace transform for (shifted) causal signals ----
def('fourier', (args) => {
  const f = S(args[0], 'fourier');
  const t = varName(args[1], freeVars(f).has('t') ? 't' : defaultVar(f) ?? 't');
  const w = args[2] ? S(args[2], 'fourier') : V('w');
  const jw = mul({ t: 'c', re: 0, im: 1 }, w);
  const e = expandNode(rewritePulses(f, t));
  const parts = terms(e).map((term) => {
    const { c, fs } = factorsOf(term);
    // exp(-a*abs(t)) = exp(-a t) u(t) + exp(a t) u(-t)
    const absExp = fs.find((x) => x.t === 'f' && x.name === 'exp' && freeVars(x).has(t) && JSON.stringify(x).includes('"abs"'));
    if (absExp) {
      const inner = (absExp as { a: SymNode[] }).a[0];
      const val = evalC(inner, { [t]: 1 })[0];
      const a = -val;
      if (!(a > 0)) err('fourier: exp(-a*abs(t)) needs a > 0.', 'fourier');
      return mul(N(c), ...fs.filter((x) => x !== absExp), N(2 * a), pow(add(pow(w, N(2)), N(a * a)), N(-1)));
    }
    const steps = fs.filter((x) => x.t === 'f' && x.name === 'heaviside');
    const deltas = fs.filter((x) => x.t === 'f' && x.name === 'dirac');
    if (!steps.length && !deltas.length) {
      const e2 = new MError('fourier in this lab handles signals that start at some time (written with heaviside), pulses, dirac and exp(-a*abs(t)).', 'fourier');
      e2.hint = 'For example: fourier(exp(-2*t)*heaviside(t)) or fourier(rectangularPulse(-1, 1, t)).';
      throw e2;
    }
    if (deltas.length) {
      const l = linear((deltas[0] as { a: SymNode[] }).a[0], t)!;
      const tau = -l[1] / l[0];
      const rest = fs.filter((x) => x !== deltas[0]);
      return mul(N(c), substitute(mul(...rest), t, N(tau)), tau ? fn('exp', [mul(N(-tau), jw)]) : ONE);
    }
    const st = steps.map((x) => { const l = linear((x as { a: SymNode[] }).a[0], t); if (!l || l[0] <= 0) err('fourier: heaviside(-t) terms are not supported here.', 'fourier'); return -l![1] / l![0]; });
    const tau = Math.max(...st);
    const rest = fs.filter((x) => !steps.includes(x));
    const shifted = expandNode(substitute(mul(...rest), t, add(V(t), N(tau))));
    const F = add(...terms(shifted).map((x) => basicLaplace(x, t, jw)));
    return mul(N(c), tau ? fn('exp', [mul(N(-tau), jw)]) : ONE, F);
  });
  return [sym(add(...parts))];
});

// ---- z-transform ----
function stirling2(m: number, k: number): number {
  if (m === 0 && k === 0) return 1;
  if (m === 0 || k === 0) return 0;
  return k * stirling2(m - 1, k) + stirling2(m - 1, k - 1);
}
type CPoly = { re: number[]; im: number[] };
const cpmul = (a: CPoly, b: CPoly): CPoly => {
  const n = a.re.length + b.re.length - 1;
  const re = new Array(n).fill(0), im = new Array(n).fill(0);
  a.re.forEach((ar, i) => b.re.forEach((br, j) => { re[i + j] += ar * br - a.im[i] * b.im[j]; im[i + j] += ar * b.im[j] + a.im[i] * br; }));
  return { re, im };
};
const cpadd = (a: CPoly, b: CPoly): CPoly => {
  const n = Math.max(a.re.length, b.re.length);
  const A = { re: padTo(a.re, n), im: padTo(a.im, n) }, B = { re: padTo(b.re, n), im: padTo(b.im, n) };
  return { re: A.re.map((x, i) => x + B.re[i]), im: A.im.map((x, i) => x + B.im[i]) };
};
/** Z{c n^m r^n} as a rational function (complex coefficients) */
function zPower(c: [number, number], m: number, r: [number, number]): { n: CPoly; d: CPoly } {
  const lin: CPoly = { re: [1, -r[0]], im: [0, -r[1]] };
  let d: CPoly = { re: [1], im: [0] };
  for (let q = 0; q <= m; q++) d = cpmul(d, lin);
  let n: CPoly = { re: [0], im: [0] };
  let fact = 1;
  let rk: [number, number] = [1, 0];
  for (let k = 0; k <= m; k++) {
    if (k > 0) { fact *= k; rk = [rk[0] * r[0] - rk[1] * r[1], rk[0] * r[1] + rk[1] * r[0]]; }
    const s2 = stirling2(m, k) * fact;
    if (!s2) continue;
    let term: CPoly = { re: [s2 * rk[0], 0], im: [s2 * rk[1], 0] }; // s2 r^k z
    for (let q = 0; q < m - k; q++) term = cpmul(term, lin);
    n = cpadd(n, term);
  }
  n = cpmul(n, { re: [c[0]], im: [c[1]] });
  return { n, d };
}
function ztransTerm(term: SymNode, nv: string): Rat {
  const { c, fs } = factorsOf(term);
  let m = 0, cst = c;
  let rr = 1;
  let delta: number | null = null;
  const trig: { name: string; w: number; ph: number }[] = [];
  let shift = 0;
  for (const f of fs) {
    if (!freeVars(f).has(nv)) { cst *= evalC(f, {})[0]; continue; }
    if (f.t === 'v' && f.name === nv) { m += 1; continue; }
    if (f.t === '^' && f.b.t === 'v' && f.b.name === nv && isNum(f.e) && Number.isInteger(f.e.v) && f.e.v > 0) { m += f.e.v; continue; }
    if (f.t === '^' && !freeVars(f.b).has(nv)) {
      const l = linear(f.e, nv);
      if (!l) err('ztrans: only a^n style powers are supported.', 'ztrans');
      const b = evalC(f.b, {})[0];
      rr *= Math.pow(b, l![0]);
      cst *= Math.pow(b, l![1]);
      continue;
    }
    if (f.t === 'f' && f.name === 'exp') { const l = linear(f.a[0], nv); if (!l) err('ztrans: exp needs a linear argument in n.', 'ztrans'); rr *= Math.exp(l![0]); cst *= Math.exp(l![1]); continue; }
    if (f.t === 'f' && (f.name === 'sin' || f.name === 'cos')) { const l = linear(f.a[0], nv); if (!l) err('ztrans: sin and cos need a linear argument in n.', 'ztrans'); trig.push({ name: f.name, w: l![0], ph: l![1] }); continue; }
    if (f.t === 'f' && f.name === 'heaviside') {
      const l = linear(f.a[0], nv);
      if (!l || l[0] <= 0) err('ztrans: heaviside needs the form heaviside(n - k).', 'ztrans');
      shift = Math.max(shift, Math.ceil(-l![1] / l![0] - 1e-12));
      continue;
    }
    if (f.t === 'f' && f.name === 'kroneckerDelta') {
      const arg = f.a.length === 2 ? sub(f.a[0], f.a[1]) : f.a[0];
      const l = linear(arg, nv);
      if (!l) err('ztrans: kroneckerDelta needs the form kroneckerDelta(n - k, 0).', 'ztrans');
      delta = -l![1] / l![0];
      continue;
    }
    err(`ztrans: the factor ${symText(f)} is not supported. Use sums of terms like n^m·a^n·cos(w*n).`, 'ztrans');
  }
  if (delta !== null) {
    // c f(k) z^-k
    const kk = Math.round(delta);
    if (kk < 0) return { n: [0], d: [1] };
    let v = cst * Math.pow(rr, kk) * Math.pow(kk, m);
    for (const g of trig) v *= g.name === 'cos' ? Math.cos(g.w * kk + g.ph) : Math.sin(g.w * kk + g.ph);
    const d = [1, ...new Array(kk).fill(0)];
    return { n: [v], d };
  }
  // trig: write as complex exponentials and add conjugates
  type Part = { c: [number, number]; r: [number, number] };
  let parts: Part[] = [{ c: [cst, 0], r: [rr, 0] }];
  for (const g of trig) {
    const next: Part[] = [];
    for (const p of parts) {
      const e1: [number, number] = [Math.cos(g.ph), Math.sin(g.ph)], e2: [number, number] = [Math.cos(g.ph), -Math.sin(g.ph)];
      const k1: [number, number] = g.name === 'cos' ? [0.5, 0] : [0, -0.5], k2: [number, number] = g.name === 'cos' ? [0.5, 0] : [0, 0.5];
      const m2 = (a: [number, number], b: [number, number]): [number, number] => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
      const rot = (r: [number, number], w: number, sgn: number): [number, number] => m2(r, [Math.cos(w), sgn * Math.sin(w)]);
      next.push({ c: m2(m2(p.c, k1), e1), r: rot(p.r, g.w, 1) }, { c: m2(m2(p.c, k2), e2), r: rot(p.r, g.w, -1) });
    }
    parts = next;
  }
  let num2: CPoly = { re: [0], im: [0] }, den: CPoly = { re: [1], im: [0] };
  for (const p of parts) {
    const z = zPower(p.c, m, p.r);
    num2 = cpadd(cpmul(num2, z.d), cpmul(z.n, den));
    den = cpmul(den, z.d);
  }
  // shift by k samples: Z{f(n) u(n-k)} = z^-k Z{f(n+k) u(n)}; for heaviside(n - k) with the same f this lab
  // uses the plain definition sum_{n>=k} f(n) z^-n, computed as the tail of the full transform
  if (shift > 0) {
    let tail: CPoly = num2;
    let dd = den;
    // subtract the first k samples: f(j) z^-j = f(j) z^(K-j) / z^K
    for (let j = 0; j < shift; j++) {
      let v = 0;
      for (const p of parts) {
        const rj = [1, 0];
        for (let q = 0; q < j; q++) { const t0 = rj[0] * p.r[0] - rj[1] * p.r[1]; rj[1] = rj[0] * p.r[1] + rj[1] * p.r[0]; rj[0] = t0; }
        v += (p.c[0] * rj[0] - p.c[1] * rj[1]) * Math.pow(j, m);
      }
      // subtract v z^-j: num/den - v z^-j = (num z^j - v den) / (den z^j)
      const zj: CPoly = { re: [1, ...new Array(j).fill(0)], im: new Array(j + 1).fill(0) };
      tail = cpadd(cpmul(tail, zj), cpmul({ re: [-v], im: [0] }, dd));
      dd = cpmul(dd, zj);
    }
    num2 = tail; den = dd;
  }
  return { n: num2.re, d: den.re };
}
def('ztrans', (args) => {
  const f = S(args[0], 'ztrans');
  const n = varName(args[1], freeVars(f).has('n') ? 'n' : defaultVar(f) ?? 'n');
  const z = args[2] ? varName(args[2], 'z') : 'z';
  const e = expandNode(f);
  const parts = terms(e).map((term) => ratSym(ztransTerm(term, n), z));
  return [sym(add(...parts))];
});
def('iztrans', (args) => {
  const F = S(args[0], 'iztrans');
  const z = varName(args[1], freeVars(F).has('z') ? 'z' : defaultVar(F) ?? 'z');
  const nv = args[2] ? varName(args[2], 'n') : 'n';
  const r = toRational(F, z);
  if (!r) {
    const e = new MError('iztrans in this lab handles rational functions of z.', 'iztrans');
    e.hint = 'For example: iztrans(z/(z - 1/2)) or iztrans(2*z/((z - 1)*(z - 0.5))).';
    throw e;
  }
  // F(z)/z in partial fractions; each z/(z - p)^j term gives nchoosek(n, j-1) p^(n-j+1)
  const { k, terms: pf } = partialFractions(trimP(r.n), pmul(trimP(r.d), [1, 0]));
  if (k.some((x) => Math.abs(x) > 1e-12)) err('iztrans: the expression grows faster than z, so the sequence would start before n = 0.', 'iztrans');
  const Nn = V(nv);
  const out: SymNode[] = [];
  const reals = pf.filter((x) => Math.abs(x.p[1]) < 1e-9 * Math.max(1, Math.abs(x.p[0]))).sort((a, b) => Math.abs(b.p[0]) - Math.abs(a.p[0]));
  const cplx = pf.filter((x) => x.p[1] > 1e-9 * Math.max(1, Math.abs(x.p[0])));
  const falling = (j: number): SymNode => {
    // n(n-1)…(n-j+1)/j!
    let acc: SymNode = ONE;
    for (let q = 0; q < j; q++) acc = mul(acc, q === 0 ? Nn : add(Nn, N(-q)));
    return mul(N(1 / factorial(j)), acc);
  };
  for (const term of reals) {
    const p = snap(term.p[0]);
    term.r.forEach(([rr], j) => {
      const c = snap(rr);
      if (c === 0) return;
      if (p === 0) { out.push(mul(N(c), fn('kroneckerDelta', [j === 0 ? Nn : add(Nn, N(-j)), ZERO]))); return; }
      // z/(z-p)^(j+1) -> C(n, j) p^(n-j)
      out.push(mul(N(snap(c / Math.pow(p, j))), falling(j), p === 1 ? ONE : pow(N(p), Nn)));
    });
  }
  for (const term of cplx) {
    const rho = snap(Math.hypot(term.p[0], term.p[1])), om = snap(Math.atan2(term.p[1], term.p[0]));
    const [rr, ri] = term.r[0];
    const A = snap(2 * rr), B = snap(-2 * ri);
    const trig = add(A ? mul(N(A), fn('cos', [mul(N(om), Nn)])) : ZERO, B ? mul(N(B), fn('sin', [mul(N(om), Nn)])) : ZERO);
    out.push(mul(rho === 1 ? ONE : pow(N(rho), Nn), trig));
    if (term.m > 1) err('iztrans: repeated complex poles are not supported in this lab.', 'iztrans');
  }
  return [sym(add(...out))];
});
def('partfrac', (args) => {
  const F = S(args[0], 'partfrac');
  const s = varName(args[1], defaultVar(F) ?? 's');
  const r = toRational(F, s);
  if (!r) err('partfrac needs a rational function.', 'partfrac');
  const { k, terms: pf } = partialFractions(trimP(r!.n), trimP(r!.d));
  const X = V(s);
  const out: SymNode[] = [];
  if (k.length) out.push(polySym(k, s));
  for (const term of pf) {
    if (Math.abs(term.p[1]) < 1e-9 * Math.max(1, Math.abs(term.p[0]))) {
      const p = snap(term.p[0]);
      term.r.forEach(([rr], j) => { const c = snap(rr); if (c) out.push(mul(N(c), pow(p === 0 ? X : add(X, N(-p)), N(-(j + 1))))); });
    } else if (term.p[1] > 0) {
      // r/(s-p) + conj = (2 Re(r) s - 2 Re(r conj(p))) / (s^2 - 2 Re(p) s + |p|^2)
      const [rr, ri] = term.r[0], [pr, pi] = term.p;
      const a = snap(2 * rr), b = snap(-2 * (rr * pr + ri * pi));
      out.push(mul(add(mul(N(a), X), N(b)), pow(add(pow(X, N(2)), mul(N(snap(-2 * pr)), X), N(snap(pr * pr + pi * pi))), N(-1))));
    }
  }
  return [sym(add(...out))];
});
void numText; void row;
