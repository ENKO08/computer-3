// Control System Toolbox functions: models, responses, frequency plots, root locus, margins.
import { def, type Interp } from '../interp';
import {
  type Cell, type Lti, type Struct, type Value, MError, bool, cell, col, err, isChar, mat, num, row, scalarOf, str, toMat, toStr,
} from '../values';
import {
  feedback, g4, isStatic, ltiNames, makeSs, makeTf, makeZpk, minreal, ltiPlus, ltiTimes, rmMat, rootsCol, ss2tf, tf2ss, trim, zpkData,
} from '../lti';
import { type RM, expm, eigvals, polyvalC, roots, toRM, convReal, addPoly, polyFromRoots } from '../linalg';
import { type Axes, COLOR_ORDER, type LineSpec, type StepInfoMarks, parseLineSpec } from '../plotting';

const nameOf = (g: Lti, k: number) => ltiNames.get(g) ?? (k === 0 ? 'sys' : `sys${k + 1}`);

function asLti(v: Value, fn: string): Lti {
  if (v.k === 'lti') return v;
  if (v.k === 'mat' && v.r * v.c === 1 && v.cls !== 'char') return makeTf([v.re[0]], [1]);
  if (v.k === 'sym') {
    const e = new MError(`${fn} needs a model, not a symbolic expression.`, fn);
    e.hint = "Build the model with tf: s = tf('s'); G = 10/(s^2 + 2*s + 10);  or convert: [n, d] = numden(F); G = tf(sym2poly(n), sym2poly(d)).";
    throw e;
  }
  if (v.k === 'mat' && v.cls !== 'char') {
    const e = new MError(`${fn} needs a model such as G = tf(num, den), not a numeric array.`, fn);
    e.hint = `If these are coefficients, make the model first: G = tf(num, den); ${fn}(G).`;
    throw e;
  }
  return err(`${fn} needs a model such as G = tf(num, den).`, fn);
}
const vecOf = (v: Value, fn: string): number[] => {
  const m = toMat(v, fn);
  if (m.im) err('Model coefficients must be real.', fn);
  return Array.from(m.re);
};
const rootsOf = (v: Value, fn: string) => {
  const m = toMat(v, fn);
  return { re: Array.from(m.re), im: m.im ? Array.from(m.im) : Array.from(m.re, () => 0) };
};

export function polesOf(g: Lti) { return g.ss ? eigvals(g.ss.A) : trim(g.den).length > 1 ? roots(trim(g.den)) : { re: [], im: [] }; }
export function zerosOf(g: Lti) { const n = trim(g.num); return n.length > 1 && n.some((x) => x !== 0) ? roots(n) : { re: [], im: [] }; }

// ---- creating models ----
def('tf', (args, _n, ip) => {
  if (!args.length) err('Not enough input arguments.', 'tf');
  const a = args[0];
  if (isChar(a)) {
    const v = toStr(a);
    if (v === 's' || v === 'p') return [makeTf([1, 0], [1], 0, v)];
    if (v === 'z' || v === 'q') {
      const Ts = args.length > 1 ? scalarOf(args[1], 'tf') : -1;
      return [makeTf([1, 0], [1], Ts, v)];
    }
    return err(`The first input must be 's' or 'z' when it is text, as in s = tf('s').`, 'tf');
  }
  if (a.k === 'lti') return [{ ...makeTf(a.num, a.den, a.Ts, a.v) }];
  if (a.k === 'sym') return err("tf does not take symbolic expressions. Use [n, d] = numden(F); G = tf(sym2poly(n), sym2poly(d)).", 'tf');
  if (args.length === 1) return [makeTf([scalarOf(a, 'tf')], [1])];
  let Ts = 0;
  const rest = args.slice(2);
  if (rest.length && !isChar(rest[0])) Ts = scalarOf(rest[0], 'tf');
  for (let k = 0; k < rest.length; k++) if (isChar(rest[k]) && toStr(rest[k]).toLowerCase() === 'variable' && rest[k + 1]) {
    const g = makeTf(vecOf(a, 'tf'), vecOf(args[1], 'tf'), Ts, toStr(rest[k + 1]));
    return [g];
  }
  void ip;
  if (a.k === 'cell' || args[1].k === 'cell') {
    const n = a.k === 'cell' ? (a as Cell).v[0] : a, d = args[1].k === 'cell' ? (args[1] as Cell).v[0] : args[1];
    return [makeTf(vecOf(n, 'tf'), vecOf(d, 'tf'), Ts)];
  }
  return [makeTf(vecOf(a, 'tf'), vecOf(args[1], 'tf'), Ts)];
});
def('zpk', (args) => {
  const a = args[0];
  if (isChar(a)) {
    const v = toStr(a);
    return [makeZpk({ re: [0], im: [0] }, { re: [], im: [] }, 1, v === 'z' ? (args[1] ? scalarOf(args[1], 'zpk') : -1) : 0, v)];
  }
  if (a.k === 'lti') { const z = zpkData(a); return [makeZpk(z.z, z.p, z.k, a.Ts, a.v)]; }
  if (args.length === 1) return [makeZpk({ re: [], im: [] }, { re: [], im: [] }, scalarOf(a, 'zpk'))];
  if (args.length < 3) err('zpk needs zeros, poles and a gain: zpk(z, p, k).', 'zpk');
  const Ts = args.length > 3 ? scalarOf(args[3], 'zpk') : 0;
  return [makeZpk(rootsOf(a, 'zpk'), rootsOf(args[1], 'zpk'), scalarOf(args[2], 'zpk'), Ts)];
});
def('ss', (args) => {
  const a = args[0];
  if (a.k === 'lti') { const s = a.ss ?? tf2ss(a); return [makeSs(s.A, s.B, s.C, s.D, a.Ts)]; }
  if (args.length === 1) return [makeSs([], [], [], scalarOf(a, 'ss'))];
  if (args.length < 4) err('ss needs four matrices: ss(A, B, C, D).', 'ss');
  const A = toRM(toMat(a, 'ss')), B = Array.from(toMat(args[1], 'ss').re), C = Array.from(toMat(args[2], 'ss').re), D = scalarOf(args[3], 'ss');
  const n = A.length;
  if (A.some((r) => r.length !== n)) err('The A matrix must be square.', 'ss');
  if (B.length !== n || C.length !== n) err(`B must be ${n}×1 and C must be 1×${n} for this lab (one input, one output).`, 'ss');
  return [makeSs(A, B, C, D, args.length > 4 ? scalarOf(args[4], 'ss') : 0)];
});
def('pid', (args) => {
  const [Kp, Ki, Kd] = [0, 1, 2].map((k) => (args[k] ? scalarOf(args[k], 'pid') : 0));
  // C(s) = Kp + Ki/s + Kd s = (Kd s^2 + Kp s + Ki)/s
  return [Ki === 0 ? makeTf([Kd, Kp], [1]) : makeTf([Kd, Kp, Ki], [1, 0])];
});
def('ss2tf', (args, nargout) => {
  const A = toRM(toMat(args[0], 'ss2tf'));
  const { num: n, den: d } = ss2tf(A, Array.from(toMat(args[1], 'ss2tf').re), Array.from(toMat(args[2], 'ss2tf').re), scalarOf(args[3], 'ss2tf'));
  const pad = new Array(d.length - n.length).fill(0).concat(n);
  return nargout > 1 ? [row(pad), row(d)] : [row(pad)];
});
def('tf2ss', (args) => {
  const s = tf2ss(makeTf(vecOf(args[0], 'tf2ss'), vecOf(args[1], 'tf2ss')));
  return [rmMat(s.A), rmMat(s.B.map((b) => [b])), rmMat([s.C]), num(s.D)];
});
def('tf2zp', (args) => {
  const g = makeTf(vecOf(args[0], 'tf2zp'), vecOf(args[1], 'tf2zp'));
  const z = zpkData(g);
  return [rootsCol(z.z), rootsCol(z.p), num(z.k)];
});
def('zp2tf', (args) => {
  const z = rootsOf(args[0], 'zp2tf'), p = rootsOf(args[1], 'zp2tf'), k = scalarOf(args[2], 'zp2tf');
  const n = polyFromRoots(z.re, z.im).re.map((c) => c * k), d = polyFromRoots(p.re, p.im).re;
  return [row(new Array(Math.max(0, d.length - n.length)).fill(0).concat(n)), row(d)];
});
def('tfdata', (args, nargout) => {
  const g = asLti(args[0], 'tfdata');
  const v = args.length > 1 && isChar(args[1]) && toStr(args[1]) === 'v';
  const n = trim(g.num), d = trim(g.den);
  const len = Math.max(n.length, d.length);
  const np = new Array(len - n.length).fill(0).concat(n), dp = new Array(len - d.length).fill(0).concat(d);
  const outs: Value[] = v ? [row(np), row(dp)] : [cell(1, 1, [row(np)]), cell(1, 1, [row(dp)])];
  if (nargout > 2) outs.push(num(g.Ts));
  return outs;
});
def('zpkdata', (args, nargout) => {
  const g = asLti(args[0], 'zpkdata');
  const v = args.length > 1 && isChar(args[1]) && toStr(args[1]) === 'v';
  const z = zpkData(g);
  const outs: Value[] = v ? [rootsCol(z.z), rootsCol(z.p), num(z.k)] : [cell(1, 1, [rootsCol(z.z)]), cell(1, 1, [rootsCol(z.p)]), num(z.k)];
  if (nargout > 3) outs.push(num(g.Ts));
  return outs;
});
def('ssdata', (args) => {
  const g = asLti(args[0], 'ssdata');
  const s = g.ss ?? tf2ss(g);
  return [rmMat(s.A), rmMat(s.B.map((b) => [b])), rmMat([s.C]), num(s.D)];
});
def('pole', (args) => { const p = polesOf(asLti(args[0], 'pole')); return [rootsCol(p)]; });
def('zero', (args, nargout) => {
  const g = asLti(args[0], 'zero');
  const z = zerosOf(g);
  return nargout > 1 ? [rootsCol(z), num(zpkData(g).k)] : [rootsCol(z)];
});
export function dcgainOf(g: Lti): number {
  const n = trim(g.num), d = trim(g.den);
  const at = g.Ts !== 0 ? 1 : 0;
  const nv = polyvalC(n, at, 0)[0], dv = polyvalC(d, at, 0)[0];
  if (Math.abs(dv) < 1e-14 * Math.max(1, ...d.map(Math.abs))) return nv === 0 ? NaN : nv > 0 ? Infinity : -Infinity;
  return nv / dv;
}
def('dcgain', (args) => [num(dcgainOf(asLti(args[0], 'dcgain')))]);
def('order', (args) => [num(trim(asLti(args[0], 'order').den).length - 1)]);
def('isstable', (args) => {
  const g = asLti(args[0], 'isstable');
  const p = polesOf(g);
  return [bool(g.Ts !== 0 ? p.re.every((r, k) => Math.hypot(r, p.im[k]) < 1) : p.re.every((r) => r < 0))];
});
def('isproper', (args) => { const g = asLti(args[0], 'isproper'); return [bool(trim(g.num).length <= trim(g.den).length)]; });
def('evalfr', (args) => {
  const g = asLti(args[0], 'evalfr');
  const x = toMat(args[1], 'evalfr');
  const [nr, ni] = polyvalC(trim(g.num), x.re[0], x.im ? x.im[0] : 0);
  const [dr, di] = polyvalC(trim(g.den), x.re[0], x.im ? x.im[0] : 0);
  const d = dr * dr + di * di;
  const re = (nr * dr + ni * di) / d, im = (ni * dr - nr * di) / d;
  return [im ? { k: 'mat', r: 1, c: 1, re: Float64Array.of(re), im: Float64Array.of(im), cls: 'double' } : num(re)];
});
def('freqresp', (args) => {
  const g = asLti(args[0], 'freqresp');
  const w = Array.from(toMat(args[1], 'freqresp').re);
  const out = mat(w.length, 1);
  out.im = new Float64Array(w.length);
  w.forEach((x, k) => { const [a, b] = evalAt(g, x); out.re[k] = a; out.im![k] = b; });
  return [out];
});
def('feedback', (args) => {
  if (args.length < 2) err('feedback needs two systems: feedback(G, H). For unity feedback use feedback(G, 1).', 'feedback');
  const G = asLti(args[0], 'feedback'), H = asLti(args[1], 'feedback');
  const sign = args.length > 2 ? scalarOf(args[2], 'feedback') : -1;
  return [feedback(G, H, sign >= 0 ? 1 : -1)];
});
def('series', (args) => [ltiTimes(asLti(args[1], 'series'), asLti(args[0], 'series'))]);
def('parallel', (args) => [ltiPlus(asLti(args[0], 'parallel'), asLti(args[1], 'parallel'), args.length > 2 && toMat(args[2]).re[0] < 0 ? -1 : 1)]);
def('minreal', (args) => [minreal(asLti(args[0], 'minreal'), args.length > 1 ? scalarOf(args[1], 'minreal') : undefined)]);

def('damp', (args, nargout, ip) => {
  const g = asLti(args[0], 'damp');
  const p = polesOf(g);
  const rows = p.re.map((re, k) => {
    const im = p.im[k];
    let wn: number, z: number;
    if (g.Ts > 0) {
      // map the discrete pole to s = log(z)/Ts
      const sr = Math.log(Math.hypot(re, im)) / g.Ts, si = Math.atan2(im, re) / g.Ts;
      wn = Math.hypot(sr, si); z = wn ? -sr / wn : -1;
    } else { wn = Math.hypot(re, im); z = wn ? -re / wn : -1; }
    return { re, im, wn, z, tau: g.Ts > 0 ? 1 / Math.max(1e-300, wn * z) : re !== 0 ? 1 / -re : Infinity };
  }).sort((a, b) => a.wn - b.wn);
  if (nargout) return [col(rows.map((r) => r.wn)), col(rows.map((r) => r.z)), col(rows.map((r) => r.re), rows.some((r) => r.im) ? rows.map((r) => r.im) : null)];
  const e = (x: number) => (Number.isFinite(x) ? x.toExponential(2).replace(/e([+-])(\d)$/, 'e$10$2') : x > 0 ? 'Inf' : '-Inf').padStart(9);
  const lines = [
    '',
    '         Pole              Damping       Frequency      Time Constant  ',
    `                                       (rad/${g.Ts > 0 ? 'seconds' : 'seconds'})      (seconds)    `,
    '',
    ...rows.map((r) => `${r.im ? ` ${e(r.re)} ${r.im < 0 ? '-' : '+'} ${e(Math.abs(r.im)).trim()}i` : ` ${e(r.re)}               `}   ${e(r.z)}      ${e(r.wn)}         ${e(r.tau)}`),
    '',
  ];
  if (g.Ts > 0) lines.push(`Sample time: ${g4(g.Ts)} seconds`, '');
  ip.print(lines.join('\n') + '\n');
  return [];
});

// ---- time responses ----
export function evalAt(g: Lti, w: number): [number, number] {
  const [sr, si] = g.Ts > 0 ? [Math.cos(w * g.Ts), Math.sin(w * g.Ts)] : [0, w];
  const [nr, ni] = polyvalC(trim(g.num), sr, si);
  const [dr, di] = polyvalC(trim(g.den), sr, si);
  const d = dr * dr + di * di;
  return [(nr * dr + ni * di) / d, (ni * dr - nr * di) / d];
}

const niceUp = (x: number) => {
  if (!(x > 0) || !Number.isFinite(x)) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10]) if (m * p >= x * 0.999) return m * p;
  return 10 * p;
};

/** a final time that shows the response settle, as MATLAB picks one */
export function autoTime(gs: Lti[]): number {
  let T = 0;
  for (const g of gs) {
    const p = polesOf(g);
    if (g.Ts > 0) {
      // discrete: about 7 time constants of the slowest pole, in samples
      let slow = 0;
      p.re.forEach((r, k) => { slow = Math.max(slow, Math.hypot(r, p.im[k])); });
      const n = slow >= 1 ? 50 : slow > 0 ? Math.min(400, Math.max(10, Math.ceil(Math.log(0.002) / Math.log(slow)))) : 10;
      T = Math.max(T, n * g.Ts);
      continue;
    }
    let tauMax = 0, unstable = 0, wOsc = 0, marginal = false, fast = 0;
    p.re.forEach((r, k) => {
      const im = Math.abs(p.im[k]);
      const mag = Math.hypot(r, im);
      fast = Math.max(fast, mag);
      if (r > 1e-9 * Math.max(1, mag)) unstable = Math.max(unstable, r);
      else if (r < -1e-9 * Math.max(1, mag)) tauMax = Math.max(tauMax, 1 / -r);
      else { marginal = true; if (im > 0) wOsc = Math.max(wOsc, im); }
    });
    let t: number;
    if (unstable > 0) t = Math.max(5 / unstable, tauMax ? 2 * tauMax : 0);
    else if (marginal) t = Math.max(tauMax * 6.5, wOsc ? (8 * 2 * Math.PI) / wOsc : 0, 10 / Math.max(fast, 1e-3) < 1e5 ? Math.max(5, tauMax * 3) : 10);
    else t = tauMax ? 6.5 * tauMax : 1;
    T = Math.max(T, t);
  }
  return niceUp(T || 1);
}

/** state-space simulation with exact discretization (the input held over each step, or ramped for lsim) */
export function simulate(g: Lti, t: number[], kind: 'step' | 'impulse' | 'input', u?: number[]): number[] {
  const nT = t.length;
  if (g.Ts !== 0) {
    const Ts = g.Ts > 0 ? g.Ts : 1;
    const n = Math.round(t[nT - 1] / Ts) + 1;
    const input = Array.from({ length: n }, (_, k) => (kind === 'step' ? 1 : kind === 'impulse' ? (k === 0 ? 1 / Ts : 0) : u ? u[Math.min(k, u.length - 1)] : 0));
    const yk = filterDE(trim(g.num), trim(g.den), input);
    return t.map((tt) => yk[Math.min(yk.length - 1, Math.round(tt / Ts))]);
  }
  if (trim(g.num).length > trim(g.den).length) {
    const e = new MError('Cannot simulate the time response of models with more zeros than poles.');
    e.hint = 'Add poles (for example a fast filter 1/(0.01*s + 1)) to make the model proper.';
    throw e;
  }
  const { A, B, C, D } = g.ss ?? tf2ss(g);
  const n = A.length;
  if (n === 0) return t.map(() => (kind === 'step' ? D : kind === 'input' ? D * (u ? u[0] : 0) : 0));
  const dt = nT > 1 ? t[1] - t[0] : 1;
  const y = new Array(nT).fill(0);
  if (kind === 'input') {
    // first-order hold: [A B 0; 0 0 I; 0 0 0] * dt
    const M: RM = Array.from({ length: n + 2 }, () => new Array(n + 2).fill(0));
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = A[i][j] * dt; M[i][n] = B[i] * dt; }
    M[n][n + 1] = 1;
    const E = expm(M);
    let x = new Array(n).fill(0);
    for (let k = 0; k < nT; k++) {
      const uk = u![k], un = u![Math.min(k + 1, nT - 1)];
      y[k] = C.reduce((s, c, i) => s + c * x[i], 0) + D * uk;
      const nx = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let j = 0; j < n; j++) s += E[i][j] * x[j];
        nx[i] = s + E[i][n] * uk + E[i][n + 1] * (un - uk);
      }
      x = nx;
    }
    return y;
  }
  const M: RM = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = A[i][j] * dt; M[i][n] = B[i] * dt; }
  const E = expm(M);
  let x = kind === 'impulse' ? B.slice() : new Array(n).fill(0);
  if (t[0] !== 0 && kind === 'step') {
    const E0 = expm(M.map((r) => r.map((v) => (v * t[0]) / dt)));
    x = E0.slice(0, n).map((r) => r[n]);
  }
  for (let k = 0; k < nT; k++) {
    y[k] = C.reduce((s, c, i) => s + c * x[i], 0) + (kind === 'step' ? D : 0);
    const nx = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let s = kind === 'step' ? E[i][n] : 0;
      for (let j = 0; j < n; j++) s += E[i][j] * x[j];
      nx[i] = s;
    }
    x = nx;
  }
  return y;
}

/** difference equation a(1) y[n] + a(2) y[n-1] + … = b(1) x[n] + …, as filter() does */
export function filterDE(b: number[], a: number[], x: number[]): number[] {
  const a0 = a[0];
  if (a0 === 0) err('First denominator filter coefficient must be non-zero.', 'filter');
  const B = b.map((v) => v / a0), Aa = a.map((v) => v / a0);
  const n = Math.max(B.length, Aa.length);
  while (B.length < n) B.push(0);
  while (Aa.length < n) Aa.push(0);
  const z = new Array(n).fill(0);
  const y = new Array(x.length).fill(0);
  for (let k = 0; k < x.length; k++) {
    const yk = B[0] * x[k] + z[0];
    for (let i = 1; i < n; i++) z[i - 1] = B[i] * x[k] + (i < n ? z[i] : 0) - Aa[i] * yk;
    z[n - 1] = 0;
    y[k] = yk;
  }
  return y;
}

/** step response at any time t, exactly, for refining characteristics */
function stepAt(g: Lti): (t: number) => number {
  const { A, B, C, D } = g.ss ?? tf2ss(g);
  const n = A.length;
  return (t: number) => {
    if (n === 0) return D;
    const M: RM = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = A[i][j] * t; M[i][n] = B[i] * t; }
    const E = expm(M);
    return C.reduce((s, c, i) => s + c * E[i][n], 0) + D;
  };
}

function bisect(f: (t: number) => number, a: number, b: number): number {
  let fa = f(a);
  for (let k = 0; k < 50; k++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if ((fm >= 0) === (fa >= 0)) { a = m; fa = fm; } else b = m;
    if (b - a < 1e-12 * Math.max(1, b)) break;
  }
  return (a + b) / 2;
}
function golden(f: (t: number) => number, a: number, b: number, maximize: boolean): [number, number] {
  const g = (Math.sqrt(5) - 1) / 2;
  const s = maximize ? -1 : 1;
  let x1 = b - g * (b - a), x2 = a + g * (b - a);
  let f1 = s * f(x1), f2 = s * f(x2);
  for (let k = 0; k < 60; k++) {
    if (f1 < f2) { b = x2; x2 = x1; f2 = f1; x1 = b - g * (b - a); f1 = s * f(x1); }
    else { a = x1; x1 = x2; f1 = f2; x2 = a + g * (b - a); f2 = s * f(x2); }
    if (b - a < 1e-11 * Math.max(1, b)) break;
  }
  const x = (a + b) / 2;
  return [x, f(x)];
}

export interface StepInfo { RiseTime: number; TransientTime: number; SettlingTime: number; SettlingMin: number; SettlingMax: number; Overshoot: number; Undershoot: number; Peak: number; PeakTime: number }
const INFO_KEYS: (keyof StepInfo)[] = ['RiseTime', 'TransientTime', 'SettlingTime', 'SettlingMin', 'SettlingMax', 'Overshoot', 'Undershoot', 'Peak', 'PeakTime'];

/** stepinfo for data: yinit = 0, crossing times by linear interpolation; exact is an optional exact evaluator */
function infoFromData(t: number[], y: number[], yfinal: number, thr: number, rl: [number, number], exact?: (t: number) => number): StepInfo {
  const N = t.length;
  const interp = (k: number, level: number) => {
    // crossing of `level` between samples k-1 and k
    if (k <= 0) return t[0];
    if (exact) return bisect((x) => exact(x) - level, t[k - 1], t[k]);
    const y0 = y[k - 1], y1 = y[k];
    return t[k - 1] + ((level - y0) / (y1 - y0 || 1)) * (t[k] - t[k - 1]);
  };
  const sgn = yfinal >= 0 ? 1 : -1;
  // peak
  let kp = 0;
  for (let k = 1; k < N; k++) if (Math.abs(y[k]) > Math.abs(y[kp])) kp = k;
  let peakT = t[kp], peak = Math.abs(y[kp]);
  if (exact && kp > 0 && kp < N - 1) {
    const [tp, yp] = golden((x) => Math.abs(exact(x)), t[kp - 1], t[kp + 1], true);
    if (yp >= peak) { peakT = tp; peak = yp; }
  }
  // rise
  const lo = rl[0] * yfinal, hi = rl[1] * yfinal;
  let kl = -1, kh = -1;
  for (let k = 0; k < N; k++) {
    if (kl < 0 && sgn * (y[k] - lo) >= 0) kl = k;
    if (kh < 0 && sgn * (y[k] - hi) >= 0) { kh = k; break; }
  }
  const tl = kl >= 0 ? interp(kl, lo) : NaN, th = kh >= 0 ? interp(kh, hi) : NaN;
  const rise = th - tl;
  // settling: last time outside the band
  const settleFrom = (band: number) => {
    let last = -1;
    for (let k = 0; k < N; k++) if (Math.abs(y[k] - yfinal) > band) last = k;
    if (last < 0) return t[0];
    if (last === N - 1) return NaN;
    if (exact) return bisect((x) => Math.abs(exact(x) - yfinal) - band, t[last], t[last + 1]);
    const e0 = Math.abs(y[last] - yfinal), e1 = Math.abs(y[last + 1] - yfinal);
    return t[last] + ((e0 - band) / (e0 - e1 || 1)) * (t[last + 1] - t[last]);
  };
  const settle = settleFrom(thr * Math.abs(yfinal));
  let emax = 0;
  for (let k = 0; k < N; k++) emax = Math.max(emax, Math.abs(y[k] - yfinal));
  const transient = settleFrom(thr * emax);
  // min and max once the response has risen
  let smin = Infinity, smax = -Infinity, kmin = -1, kmax = -1;
  for (let k = Math.max(0, kh); k < N && kh >= 0; k++) {
    if (y[k] < smin) { smin = y[k]; kmin = k; }
    if (y[k] > smax) { smax = y[k]; kmax = k; }
  }
  if (exact && kmin > 0 && kmin < N - 1 && kmin > kh) smin = Math.min(smin, golden(exact, t[kmin - 1], t[kmin + 1], false)[1]);
  if (exact && kmax > 0 && kmax < N - 1) smax = Math.max(smax, golden(exact, t[kmax - 1], t[kmax + 1], true)[1]);
  if (exact && kh >= 0) { const v = exact(th); smin = Math.min(smin, v); smax = Math.max(smax, v); }
  let ymaxN = -Infinity, yminN = Infinity;
  for (let k = 0; k < N; k++) { const v = y[k] / yfinal; ymaxN = Math.max(ymaxN, v); yminN = Math.min(yminN, v); }
  if (exact && yfinal) {
    // the true peak sits between samples
    const pv = exact(peakT) / yfinal;
    ymaxN = Math.max(ymaxN, pv);
  }
  return {
    RiseTime: rise, TransientTime: transient, SettlingTime: settle,
    SettlingMin: kh >= 0 ? smin : NaN, SettlingMax: kh >= 0 ? smax : NaN,
    Overshoot: Math.max(0, 100 * (ymaxN - 1)), Undershoot: Math.max(0, -100 * yminN),
    Peak: peak, PeakTime: peakT,
  };
}

export function stepInfoOf(g: Lti, thr = 0.02, rl: [number, number] = [0.1, 0.9]): StepInfo {
  const p = polesOf(g);
  const unstable = g.Ts > 0 ? p.re.some((r, k) => Math.hypot(r, p.im[k]) >= 1 - 1e-12) : p.re.some((r, k) => r >= -1e-12 * Math.max(1, Math.hypot(r, p.im[k])));
  if (unstable) return { RiseTime: NaN, TransientTime: NaN, SettlingTime: NaN, SettlingMin: NaN, SettlingMax: NaN, Overshoot: NaN, Undershoot: NaN, Peak: Infinity, PeakTime: Infinity };
  const yfinal = dcgainOf(g);
  let T = autoTime([g]) * 2;
  for (let attempt = 0; attempt < 6; attempt++) {
    const N = 4001;
    const t = g.Ts > 0 ? Array.from({ length: Math.round(T / g.Ts) + 1 }, (_, k) => k * g.Ts) : Array.from({ length: N }, (_, k) => (k * T) / (N - 1));
    const y = simulate(g, t, 'step');
    const tail = Math.abs(y[y.length - 1] - yfinal) <= thr * Math.abs(yfinal) * 0.5;
    if (tail || attempt === 5) return infoFromData(t, y, yfinal, thr, rl, g.Ts > 0 ? undefined : stepAt(g));
    T *= 2;
  }
  return infoFromData([0], [0], yfinal, thr, rl);
}

function infoStruct(s: StepInfo): Struct {
  return { k: 'struct', f: new Map(INFO_KEYS.map((k) => [k, num(s[k])])) };
}
def('stepinfo', (args) => {
  let thr = 0.02;
  let rl: [number, number] = [0.1, 0.9];
  const opts = args.findIndex((a) => isChar(a));
  const named = opts >= 0 ? args.slice(opts) : [];
  for (let k = 0; k + 1 < named.length; k += 2) {
    const key = toStr(named[k]).toLowerCase();
    if (key === 'settlingtimethreshold') thr = scalarOf(named[k + 1], 'stepinfo');
    else if (key === 'risetimelimits') { const m = toMat(named[k + 1]); rl = [m.re[0], m.re[1]]; }
  }
  const pos = opts >= 0 ? args.slice(0, opts) : args;
  if (pos[0].k === 'lti') return [infoStruct(stepInfoOf(pos[0], thr, rl))];
  const y = Array.from(toMat(pos[0], 'stepinfo').re);
  const t = pos[1] ? Array.from(toMat(pos[1], 'stepinfo').re) : y.map((_, k) => k);
  const yfinal = pos[2] ? scalarOf(pos[2], 'stepinfo') : y[y.length - 1];
  return [infoStruct(infoFromData(t, y, yfinal, thr, rl))];
});

interface SysArg { g: Lti; name: string; spec: LineSpec | null }
function systemArgs(args: Value[], fn: string): { systems: SysArg[]; rest: Value[] } {
  const systems: SysArg[] = [];
  let k = 0;
  for (; k < args.length; k++) {
    const a = args[k];
    if (a.k === 'lti') { systems.push({ g: a, name: nameOf(a, systems.length), spec: null }); continue; }
    if (isChar(a) && systems.length && !systems[systems.length - 1].spec) {
      const sp = parseLineSpec(toStr(a));
      if (sp) { systems[systems.length - 1].spec = sp; continue; }
    }
    if (!systems.length) asLti(a, fn);
    break;
  }
  if (!systems.length) err(`Not enough input arguments: ${fn} needs a model, for example ${fn}(G) with G = tf(1, [1 2 1]).`, fn);
  return { systems, rest: args.slice(k) };
}

function timeResponse(kind: 'step' | 'impulse') {
  def(kind, (args, nargout, ip) => {
    const { systems, rest } = systemArgs(args, kind);
    let tvec: number[] | null = null;
    let Tf: number | null = null;
    if (rest.length && !isChar(rest[0])) {
      const m = toMat(rest[0], kind);
      if (m.r * m.c === 1) Tf = m.re[0];
      else tvec = Array.from(m.re);
    }
    const T = Tf ?? autoTime(systems.map((s) => s.g));
    const results = systems.map(({ g }) => {
      let t: number[];
      if (tvec) t = tvec;
      else if (g.Ts !== 0) { const Ts = g.Ts > 0 ? g.Ts : 1; t = Array.from({ length: Math.floor(T / Ts + 1e-9) + 1 }, (_, i) => i * Ts); }
      else {
        const p = polesOf(g);
        let fast = 0;
        p.re.forEach((r, i) => { fast = Math.max(fast, Math.hypot(r, p.im[i])); });
        const n = Math.min(6000, Math.max(500, Math.ceil(T * Math.max(fast, 1e-6) * 12)));
        t = Array.from({ length: n }, (_, i) => (i * T) / (n - 1));
      }
      return { t, y: simulate(g, t, kind) };
    });
    if (nargout) {
      const r = results[0];
      return [col(r.y), col(r.t)];
    }
    const ax = ip.plot.prepare();
    const fresh = ax.kind !== kind;
    ax.kind = kind;
    if (fresh || !ax.title.length) {
      ax.title = [kind === 'step' ? 'Step Response' : 'Impulse Response'];
      ax.xlabel = 'Time (seconds)';
      ax.ylabel = 'Amplitude';
    }
    ax.tipLabels = ['Time (seconds)', 'Amplitude'];
    const tEnd = Math.max(...results.map((r) => r.t[r.t.length - 1]));
    ax.xlim = [0, Math.max(ax.xlim && !fresh ? ax.xlim[1] : 0, tEnd)];
    ax.stepMarks = ax.stepMarks ?? [];
    systems.forEach((s, i) => {
      const color = s.spec?.color ?? ip.plot.nextColor(ax);
      ip.plot.add(ax, {
        type: s.g.Ts !== 0 ? 'stairs' : 'line', x: results[i].t, y: results[i].y, color,
        lineStyle: s.spec?.lineStyle ?? (s.spec?.marker ? 'none' : '-'), lineWidth: 0.5, marker: s.spec?.marker ?? 'none', markerSize: 6, markerFace: 'none',
        name: s.name, label: s.name, legend: true,
      });
      if (kind === 'step') {
        const info = stepInfoOf(s.g);
        const yf = dcgainOf(s.g);
        const mk: StepInfoMarks = { system: s.name, color };
        if (Number.isFinite(info.PeakTime)) mk.peak = [info.PeakTime, info.Peak * Math.sign(yf || 1)];
        if (Number.isFinite(info.SettlingTime)) mk.settle = [info.SettlingTime, s.g.Ts > 0 ? results[i].y[Math.min(results[i].y.length - 1, Math.round(info.SettlingTime / s.g.Ts))] : stepAt(s.g)(info.SettlingTime)];
        if (Number.isFinite(info.RiseTime)) {
          const t90 = findCross(results[i].t, results[i].y, 0.9 * yf);
          mk.rise = [t90 - info.RiseTime, t90, 0.9 * yf];
        }
        if (Number.isFinite(yf)) mk.final = yf;
        ax.stepMarks!.push(mk);
      }
    });
    return [];
  });
}
function findCross(t: number[], y: number[], level: number): number {
  const s = level >= 0 ? 1 : -1;
  for (let k = 1; k < y.length; k++) if (s * (y[k] - level) >= 0) return t[k - 1] + ((level - y[k - 1]) / (y[k] - y[k - 1] || 1)) * (t[k] - t[k - 1]);
  return NaN;
}
timeResponse('step');
timeResponse('impulse');
def(['stepplot'], (args, nargout, ip) => ip.call('step', args, nargout));
def(['impulseplot'], (args, nargout, ip) => ip.call('impulse', args, nargout));

def('lsim', (args, nargout, ip) => {
  const { systems, rest } = systemArgs(args, 'lsim');
  if (rest.length < 2) err('lsim needs an input and a time vector: lsim(G, u, t).', 'lsim');
  const u = Array.from(toMat(rest[0], 'lsim').re), t = Array.from(toMat(rest[1], 'lsim').re);
  if (u.length !== t.length) err('The input u and the time vector t must have the same length.', 'lsim');
  for (let k = 2; k < t.length; k++) if (Math.abs(t[k] - t[k - 1] - (t[1] - t[0])) > 1e-6 * Math.max(1, Math.abs(t[1] - t[0]))) err('The time vector must be evenly spaced, such as t = 0:0.01:10.', 'lsim');
  const ys = systems.map(({ g }) => simulate(g, t, 'input', u));
  if (nargout) return [col(ys[0]), col(t)];
  const ax = ip.plot.prepare();
  ax.kind = 'lsim';
  ax.title = ['Linear Simulation Results'];
  ax.xlabel = 'Time (seconds)';
  ax.ylabel = 'Amplitude';
  ax.tipLabels = ['Time (seconds)', 'Amplitude'];
  ax.xlim = [t[0], t[t.length - 1]];
  ip.plot.add(ax, { type: 'line', x: t, y: u, color: '#A0A0A0', lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', name: 'Input', label: 'Input', legend: false });
  systems.forEach((s, i) => {
    const color = s.spec?.color ?? ip.plot.nextColor(ax);
    ip.plot.add(ax, { type: s.g.Ts ? 'stairs' : 'line', x: t, y: ys[i], color, lineStyle: s.spec?.lineStyle ?? '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', name: s.name, label: s.name, legend: true });
  });
  return [];
});

// ---- frequency responses ----
function breakFreqs(g: Lti): number[] {
  const out: number[] = [];
  for (const r of [polesOf(g), zerosOf(g)]) r.re.forEach((re, k) => {
    let m = Math.hypot(re, r.im[k]);
    if (g.Ts > 0) { const sr = Math.log(Math.max(1e-300, m)) / g.Ts, si = Math.atan2(r.im[k], re) / g.Ts; m = Math.hypot(sr, si); }
    if (m > 1e-9 && Number.isFinite(m)) out.push(m);
  });
  return out;
}
export function freqRange(gs: Lti[]): [number, number] {
  const b = gs.flatMap(breakFreqs);
  let lo = b.length ? Math.floor(Math.log10(Math.min(...b))) - 1 : -1;
  let hi = b.length ? Math.ceil(Math.log10(Math.max(...b))) + 1 : 1;
  const disc = gs.filter((g) => g.Ts > 0);
  if (disc.length) {
    hi = Math.log10(Math.PI / Math.min(...disc.map((g) => g.Ts)));
    lo = Math.min(lo, hi - 2);
  }
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  return [Math.pow(10, lo), Math.pow(10, hi)];
}
function freqGrid(gs: Lti[], w0: number, w1: number, n = 700): number[] {
  const w: number[] = [];
  const a = Math.log10(w0), b = Math.log10(w1);
  for (let k = 0; k < n; k++) w.push(Math.pow(10, a + ((b - a) * k) / (n - 1)));
  // more points near lightly damped poles and zeros, so resonant peaks are not missed
  for (const g of gs) for (const r of [polesOf(g), zerosOf(g)]) r.re.forEach((re, k) => {
    const im = Math.abs(r.im[k]);
    if (g.Ts === 0 && im > 0) {
      const wn = Math.hypot(re, im), z = Math.abs(re) / wn;
      if (z < 0.5) for (let q = -60; q <= 60; q++) { const x = wn * (1 + (q / 60) * Math.max(4 * z, 0.002)); if (x > w0 && x < w1) w.push(x); }
    }
  });
  return [...new Set(w)].sort((x, y) => x - y);
}
/** magnitude and continuous phase (degrees), phase built factor by factor */
export function bodeData(g: Lti, w: number[]): { mag: number[]; phase: number[] } {
  const z = zerosOf(g), p = polesOf(g);
  const k = zpkData(g).k;
  const mag: number[] = [], phase: number[] = [];
  if (g.Ts !== 0) {
    let prev: number | null = null;
    for (const x of w) {
      const [re, im] = evalAt(g, x);
      mag.push(Math.hypot(re, im));
      let ph = (Math.atan2(im, re) * 180) / Math.PI;
      if (prev !== null) { while (ph - prev > 180) ph -= 360; while (ph - prev < -180) ph += 360; }
      phase.push(ph);
      prev = ph;
    }
    return { mag, phase };
  }
  const ang = (wv: number, re: number, im: number) => {
    if (re === 0 && im === 0) return Math.PI / 2;
    let a = Math.atan2(wv - im, -re);
    if (re > 0 && a < 0) a += 2 * Math.PI;
    return a;
  };
  for (const x of w) {
    const [re, im] = evalAt(g, x);
    mag.push(Math.hypot(re, im));
    let ph = k < 0 ? Math.PI : 0;
    z.re.forEach((zr, i) => { ph += ang(x, zr, z.im[i]); });
    p.re.forEach((pr, i) => { ph -= ang(x, pr, p.im[i]); });
    phase.push((ph * 180) / Math.PI);
  }
  return { mag, phase };
}

function wArgs(rest: Value[], gs: Lti[], fn: string): number[] {
  if (rest.length && rest[0].k === 'cell') {
    const c = rest[0] as Cell;
    const a = scalarOf(c.v[0], fn), b = scalarOf(c.v[1], fn);
    return freqGrid(gs, a, b);
  }
  if (rest.length && !isChar(rest[0])) return Array.from(toMat(rest[0], fn).re).filter((x) => x > 0);
  const [a, b] = freqRange(gs);
  return freqGrid(gs, a, b);
}

function bodeAxes(ip: Interp, fresh: boolean): [Axes, Axes] {
  const f = ip.plot.gcf();
  const cur = ip.plot.gca();
  const mag0 = f.axes.find((a) => a.kind === 'bode-mag'), ph0 = f.axes.find((a) => a.kind === 'bode-phase');
  if (!fresh && cur.hold && mag0 && ph0) return [mag0, ph0];
  ip.plot.clf();
  const mag = ip.plot.subplot(2, 1, [1]);
  const ph = ip.plot.subplot(2, 1, [2]);
  mag.kind = 'bode-mag'; ph.kind = 'bode-phase';
  mag.title = ['Bode Diagram'];
  mag.ylabel = 'Magnitude (dB)';
  ph.ylabel = 'Phase (deg)';
  ph.xlabel = 'Frequency (rad/s)';
  mag.xscale = ph.xscale = 'log';
  mag.hideXTicks = true;
  mag.tipLabels = ['Frequency (rad/s)', 'Magnitude (dB)'];
  ph.tipLabels = ['Frequency (rad/s)', 'Phase (deg)'];
  f.current = f.axes.indexOf(mag);
  return [mag, ph];
}

function bodePlot(name: string, magOnly: boolean) {
  def(name, (args, nargout, ip) => {
    const { systems, rest } = systemArgs(args, name);
    const w = wArgs(rest, systems.map((s) => s.g), name);
    const data = systems.map((s) => bodeData(s.g, w));
    if (nargout) {
      const d = data[0];
      const outs: Value[] = [col(d.mag)];
      if (!magOnly) outs.push(col(d.phase));
      outs.push(col(w));
      return outs;
    }
    if (magOnly) {
      const ax = ip.plot.prepare();
      ax.kind = 'bode-mag'; ax.xscale = 'log'; ax.title = ['Bode Diagram']; ax.ylabel = 'Magnitude (dB)'; ax.xlabel = 'Frequency (rad/s)';
      ax.tipLabels = ['Frequency (rad/s)', 'Magnitude (dB)'];
      systems.forEach((s, i) => {
        const color = s.spec?.color ?? ip.plot.nextColor(ax);
        ip.plot.add(ax, { type: 'line', x: w, y: data[i].mag.map((m) => 20 * Math.log10(m)), color, lineStyle: s.spec?.lineStyle ?? '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', name: s.name, label: s.name, legend: true });
      });
      ax.xlim = [w[0], w[w.length - 1]];
      return [];
    }
    const [mag, ph] = bodeAxes(ip, false);
    systems.forEach((s, i) => {
      const color = s.spec?.color ?? ip.plot.nextColor(mag);
      ph.colorIndex = mag.colorIndex;
      const base = { lineStyle: s.spec?.lineStyle ?? '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', name: s.name, label: s.name, legend: true, color };
      ip.plot.add(mag, { type: 'line', x: w, y: data[i].mag.map((m) => 20 * Math.log10(m)), ...base });
      ip.plot.add(ph, { type: 'line', x: w, y: data[i].phase, ...base });
    });
    const lo = Math.min(w[0], mag.xlim?.[0] ?? Infinity), hi = Math.max(w[w.length - 1], mag.xlim?.[1] ?? 0);
    mag.xlim = [lo, hi];
    ph.xlim = [lo, hi];
    return [];
  });
}
bodePlot('bode', false);
bodePlot('bodeplot', false);
bodePlot('bodemag', true);

export interface Margins { Gm: number; Pm: number; Wcg: number; Wcp: number }
export function margins(g: Lti): Margins {
  const [a, b] = freqRange([g]);
  const w = freqGrid([g], a / 100, b * 100, 5000);
  const { mag, phase } = bodeData(g, w);
  const at = (x: number) => bodeData(g, [x]);
  let Gm = Infinity, Wcg = NaN, Pm = Infinity, Wcp = NaN;
  // phase crossings of -180 + 360k
  for (let k = 1; k < w.length; k++) {
    const p0 = phase[k - 1], p1 = phase[k];
    const n0 = Math.floor((p0 + 180) / 360), n1 = Math.floor((p1 + 180) / 360);
    if (n0 !== n1 && Math.abs(p1 - p0) < 180) {
      const target = -180 + 360 * Math.max(n0, n1);
      const wc = bisect((x) => at(x).phase[0] - target, w[k - 1], w[k]);
      const m = at(wc).mag[0];
      const gm = 1 / m;
      if (Math.abs(Math.log(gm)) < Math.abs(Math.log(Gm)) || !Number.isFinite(Gm)) { Gm = gm; Wcg = wc; }
    }
  }
  // gain crossings of 0 dB
  for (let k = 1; k < w.length; k++) {
    const m0 = Math.log(mag[k - 1]), m1 = Math.log(mag[k]);
    if ((m0 >= 0) !== (m1 >= 0) && Number.isFinite(m0) && Number.isFinite(m1)) {
      const wc = bisect((x) => Math.log(at(x).mag[0]), w[k - 1], w[k]);
      let pm = 180 + at(wc).phase[0];
      pm = ((((pm + 180) % 360) + 360) % 360) - 180;
      if (Math.abs(pm) < Math.abs(Pm)) { Pm = pm; Wcp = wc; }
    }
  }
  return { Gm, Pm, Wcg, Wcp };
}
const g3 = (x: number) => (Number.isFinite(x) ? Number(x.toPrecision(3)).toString() : x > 0 ? 'Inf' : x < 0 ? '-Inf' : 'NaN');
def('margin', (args, nargout, ip) => {
  if (args.length >= 3 && args[0].k !== 'lti') {
    // margin(mag, phase, w) on data
    const mg = Array.from(toMat(args[0]).re), ph = Array.from(toMat(args[1]).re), w = Array.from(toMat(args[2]).re);
    let Gm = Infinity, Pm = Infinity, Wcg = NaN, Wcp = NaN;
    for (let k = 1; k < w.length; k++) {
      if (Math.floor((ph[k - 1] + 180) / 360) !== Math.floor((ph[k] + 180) / 360)) { Gm = 1 / mg[k]; Wcg = w[k]; }
      if ((mg[k - 1] >= 1) !== (mg[k] >= 1)) { Pm = 180 + ph[k]; Wcp = w[k]; }
    }
    return [num(Gm), num(Pm), num(Wcg), num(Wcp)];
  }
  const g = asLti(args[0], 'margin');
  const m = margins(g);
  if (nargout) return [num(m.Gm), num(m.Pm), num(Number.isFinite(m.Gm) ? m.Wcg : NaN), num(Number.isFinite(m.Pm) ? m.Wcp : NaN)];
  ip.call('bode', [g], 0);
  const f = ip.plot.gcf();
  const mag = f.axes.find((a) => a.kind === 'bode-mag')!, ph = f.axes.find((a) => a.kind === 'bode-phase')!;
  const gmDb = 20 * Math.log10(m.Gm);
  const gmText = Number.isFinite(gmDb) ? `Gm = ${g3(gmDb)} dB (at ${g3(m.Wcg)} rad/s)` : 'Gm = Inf';
  const pmText = Number.isFinite(m.Pm) ? `Pm = ${g3(m.Pm)} deg (at ${g3(m.Wcp)} rad/s)` : 'Pm = Inf';
  mag.title = ['Bode Diagram', `${gmText} ,  ${pmText}`];
  if (Number.isFinite(m.Gm) && Number.isFinite(m.Wcg)) {
    mag.refs.push({ kind: 'x', v: m.Wcg, color: '#000000', style: ':', width: 0.5 });
    ph.refs.push({ kind: 'x', v: m.Wcg, color: '#000000', style: ':', width: 0.5 });
    mag.series.push({ id: ip.plot.lineId++, type: 'line', x: [m.Wcg, m.Wcg], y: [-gmDb, 0], color: '#000000', lineStyle: '-', lineWidth: 1, marker: 'none', markerSize: 6, markerFace: 'none', legend: false });
  }
  if (Number.isFinite(m.Pm) && Number.isFinite(m.Wcp)) {
    mag.refs.push({ kind: 'x', v: m.Wcp, color: '#000000', style: ':', width: 0.5 });
    ph.refs.push({ kind: 'x', v: m.Wcp, color: '#000000', style: ':', width: 0.5 });
    const phAt = bodeData(g, [m.Wcp]).phase[0];
    ph.series.push({ id: ip.plot.lineId++, type: 'line', x: [m.Wcp, m.Wcp], y: [phAt, phAt - m.Pm], color: '#000000', lineStyle: '-', lineWidth: 1, marker: 'none', markerSize: 6, markerFace: 'none', legend: false });
  }
  mag.refs.push({ kind: 'y', v: 0, color: '#000000', style: ':', width: 0.5 });
  const ph180 = ph.series.length ? ph.series[0].y : [];
  if (ph180.length) {
    const lo = Math.min(...ph180), hi = Math.max(...ph180);
    for (let k = Math.ceil((lo + 180) / 360); k <= Math.floor((hi + 180) / 360); k++) ph.refs.push({ kind: 'y', v: -180 + 360 * k, color: '#000000', style: ':', width: 0.5 });
  }
  return [];
});
def('allmargin', (args) => {
  const m = margins(asLti(args[0], 'allmargin'));
  return [{ k: 'struct', f: new Map<string, Value>([['GainMargin', num(m.Gm)], ['GMFrequency', num(m.Wcg)], ['PhaseMargin', num(m.Pm)], ['PMFrequency', num(m.Wcp)], ['Stable', bool(isStableG(asLti(args[0], 'allmargin')))]]) }];
});
const isStableG = (g: Lti) => { const p = polesOf(g); return g.Ts ? p.re.every((r, k) => Math.hypot(r, p.im[k]) < 1) : p.re.every((r) => r < 0); };
def('bandwidth', (args) => {
  const g = asLti(args[0], 'bandwidth');
  const dc = Math.abs(dcgainOf(g));
  if (!Number.isFinite(dc)) return [num(Infinity)];
  const target = dc / Math.SQRT2;
  const [a, b] = freqRange([g]);
  const w = freqGrid([g], a / 100, b * 100, 4000);
  const { mag } = bodeData(g, w);
  for (let k = 1; k < w.length; k++) if (mag[k - 1] >= target && mag[k] < target) return [num(bisect((x) => bodeData(g, [x]).mag[0] - target, w[k - 1], w[k]))];
  return [num(Infinity)];
});

def('nyquist', (args, nargout, ip) => {
  const { systems, rest } = systemArgs(args, 'nyquist');
  const gs = systems.map((s) => s.g);
  const [a, b] = freqRange(gs);
  const wpos = rest.length ? wArgs(rest, gs, 'nyquist') : freqGrid(gs, a / 10, b * 10, 1500);
  if (nargout) {
    const re: number[] = [], im: number[] = [];
    for (const x of wpos) { const [r, i] = evalAt(gs[0], x); re.push(r); im.push(i); }
    return [col(re), col(im), col(wpos)];
  }
  const ax = ip.plot.prepare();
  ax.kind = 'nyquist';
  ax.title = ['Nyquist Diagram'];
  ax.xlabel = 'Real Axis';
  ax.ylabel = 'Imaginary Axis';
  ax.originLines = true;
  ax.tipLabels = ['Real', 'Imag'];
  let maxR = 1.2, minR = -1.2, maxI = 1, minI = -1;
  systems.forEach((s) => {
    const color = s.spec?.color ?? ip.plot.nextColor(ax);
    const re: number[] = [], im: number[] = [], ws: number[] = [];
    for (const x of wpos) {
      const [r, i] = evalAt(s.g, x);
      if (!Number.isFinite(r) || !Number.isFinite(i)) continue;
      re.push(r); im.push(i); ws.push(x);
    }
    const mags = re.map((r, k) => Math.hypot(r, im[k])).sort((x, y) => x - y);
    const cap = Math.max(2, (mags[Math.floor(mags.length * 0.9)] ?? 1) * 3);
    re.forEach((r, k) => {
      if (Math.hypot(r, im[k]) <= cap) { maxR = Math.max(maxR, r); minR = Math.min(minR, r); maxI = Math.max(maxI, im[k], -im[k]); minI = Math.min(minI, im[k], -im[k]); }
    });
    const base = { lineStyle: s.spec?.lineStyle ?? '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', color, label: s.name, arrows: true };
    ip.plot.add(ax, { type: 'line', x: re, y: im, ...base, name: s.name, legend: true, aux: ws });
    ip.plot.add(ax, { type: 'line', x: re.slice().reverse(), y: im.map((v) => -v).reverse(), ...base, legend: false, aux: ws.map((v) => -v).reverse() });
  });
  ip.plot.add(ax, { type: 'line', x: [-1], y: [0], color: '#FF0000', lineStyle: 'none', lineWidth: 0.5, marker: '+', markerSize: 8, markerFace: 'none', legend: false });
  const padR = (maxR - minR) * 0.08, padI = (maxI - minI) * 0.08;
  ax.xlim = niceLim(minR - padR, maxR + padR);
  ax.ylim = niceLim(minI - padI, maxI + padI);
  return [];
});
function niceLim(a: number, b: number): [number, number] {
  const span = b - a || 1;
  const step = Math.pow(10, Math.floor(Math.log10(span))) / 2;
  return [Math.floor(a / step) * step, Math.ceil(b / step) * step];
}

// ---- root locus ----
/** Hungarian assignment on a square cost matrix; returns col[row] */
function assign(cost: number[][]): number[] {
  const n = cost.length;
  const u = new Array(n + 1).fill(0), v = new Array(n + 1).fill(0), p = new Array(n + 1).fill(0), way = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array(n + 1).fill(Infinity), used = new Array(n + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) {
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
        if (minv[j] < delta) { delta = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) { if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta; }
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const ans = new Array(n).fill(0);
  for (let j = 1; j <= n; j++) ans[p[j] - 1] = j - 1;
  return ans;
}

export function rootLocus(g: Lti, given?: number[]): { K: number[]; re: number[][]; im: number[][]; span: number; center: number } {
  const N = trim(g.num), D = trim(g.den);
  if (N.length > D.length) err('Root locus needs at least as many poles as zeros.', 'rlocus');
  if (N.every((x) => x === 0)) err('The model has no gain to vary (its numerator is zero).', 'rlocus');
  const n = D.length - 1;
  if (n === 0) err('The model has no poles, so its root locus is empty.', 'rlocus');
  const Np = new Array(D.length - N.length).fill(0).concat(N);
  const rootsAt = (K: number) => {
    const c = D.map((d, i) => d + K * Np[i]);
    const r = roots(c);
    while (r.re.length < n) { r.re.push(Infinity); r.im.push(0); }
    return r;
  };
  const p0 = rootsAt(0);
  const zs = zerosOf(g);
  const pts = [...p0.re.map((r, i) => [r, p0.im[i]]), ...zs.re.map((r, i) => [r, zs.im[i]])];
  const center = pts.reduce((s, q) => s + q[0], 0) / pts.length;
  let span = Math.max(1, ...pts.map((q) => Math.hypot(q[0] - center, q[1])));
  const excess = n - (N.length - 1);
  if (excess > 0) {
    // asymptote centroid: (sum of poles - sum of zeros)/(n - m)
    const sigma = (p0.re.reduce((s, x) => s + x, 0) - zs.re.reduce((s, x) => s + x, 0)) / excess;
    span = Math.max(span, Math.abs(sigma - center) * 1.2);
  }
  let Ks: number[];
  if (given) Ks = given.slice();
  else {
    // gain scale: the gain that moves the roots by about the size of the pole-zero pattern
    const lead = Math.abs(D[0] / N[0]);
    const kref = lead * Math.pow(span, Math.max(1, excess));
    Ks = [0];
    for (let q = -60; q <= 60; q++) Ks.push(kref * Math.pow(10, q / 10));
  }
  const K: number[] = [], RE: number[][] = [], IM: number[][] = [];
  const push = (k: number, r: { re: number[]; im: number[] }) => { K.push(k); RE.push(r.re); IM.push(r.im); };
  const maxStep = span * 0.03;
  const match = (prevRe: number[], prevIm: number[], r: { re: number[]; im: number[] }) => {
    const cost = prevRe.map((a, i) => r.re.map((b, j) => Math.hypot(a - b, prevIm[i] - r.im[j]) || 0));
    const ord = assign(cost.map((row2) => row2.map((x) => (Number.isFinite(x) ? x : 1e12))));
    return { re: ord.map((j) => r.re[j]), im: ord.map((j) => r.im[j]) };
  };
  let prev = p0;
  push(Ks[0], prev);
  const far = (r: { re: number[]; im: number[] }) => r.re.filter((x, i) => Math.hypot(x - center, r.im[i]) > span * 3.2).length >= Math.max(1, excess);
  for (let q = 1; q < Ks.length; q++) {
    const target = Ks[q];
    let lastK = K[K.length - 1];
    const stack = [target];
    let guard = 0;
    while (stack.length && guard++ < 4000) {
      const k = stack[stack.length - 1];
      const r = match(prev.re, prev.im, rootsAt(k));
      const step = Math.max(...r.re.map((x, i) => Math.hypot(x - prev.re[i], r.im[i] - prev.im[i])).filter(Number.isFinite), 0);
      if (step > maxStep && k - lastK > 1e-12 * Math.max(1, k) && stack.length < 40) {
        stack.push(lastK > 0 ? Math.sqrt(lastK * k) : k / 4);
        continue;
      }
      push(k, r);
      prev = r;
      lastK = k;
      stack.pop();
    }
    if (!given && excess > 0 && far(prev)) break;
    if (!given && excess === 0 && q > 100) break;
    if (K.length > 3000) break;
  }
  return { K, re: RE, im: IM, span, center };
}

def('rlocus', (args, nargout, ip) => {
  const { systems, rest } = systemArgs(args, 'rlocus');
  const given = rest.length && !isChar(rest[0]) ? Array.from(toMat(rest[0], 'rlocus').re) : undefined;
  const loc = rootLocus(systems[0].g, given);
  if (nargout) {
    const n = loc.re[0].length, m = loc.K.length;
    const R = mat(n, m);
    R.im = new Float64Array(n * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { R.re[i + j * n] = loc.re[j][i]; R.im[i + j * n] = loc.im[j][i]; }
    return [R, row(loc.K)];
  }
  const ax = ip.plot.prepare();
  ax.kind = 'rlocus';
  ax.title = ['Root Locus'];
  ax.xlabel = 'Real Axis (seconds^{-1})';
  ax.ylabel = 'Imaginary Axis (seconds^{-1})';
  ax.originLines = true;
  let xmin = Infinity, xmax = -Infinity, ymax = 0;
  for (const [si, s] of systems.entries()) {
    const L = si === 0 ? loc : rootLocus(s.g, given);
    const nb = L.re[0].length;
    for (let b = 0; b < nb; b++) {
      const color = s.spec?.color ?? COLOR_ORDER[(ax.colorIndex + b) % COLOR_ORDER.length];
      const xs: number[] = [], ys: number[] = [], ks: number[] = [];
      for (let j = 0; j < L.K.length; j++) {
        const x = L.re[j][b], y = L.im[j][b];
        if (!Number.isFinite(x)) continue;
        xs.push(x); ys.push(y); ks.push(L.K[j]);
        if (Math.hypot(x - L.center, y) <= L.span * 2.6) { xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymax = Math.max(ymax, Math.abs(y)); }
      }
      ip.plot.add(ax, { type: given ? 'line' : 'line', x: xs, y: ys, color, lineStyle: given && given.length < 30 ? 'none' : '-', lineWidth: 0.5, marker: given && given.length < 30 ? '.' : 'none', markerSize: 10, markerFace: 'none', name: s.name, label: s.name, legend: b === 0, aux: ks });
    }
    const p = polesOf(s.g), z = zerosOf(s.g);
    p.re.forEach((x, k) => {
      const color = s.spec?.color ?? COLOR_ORDER[(ax.colorIndex + k) % COLOR_ORDER.length];
      ip.plot.add(ax, { type: 'line', x: [x], y: [p.im[k]], color, lineStyle: 'none', lineWidth: 1, marker: 'x', markerSize: 8, markerFace: 'none', legend: false, label: s.name, aux: [0] });
      xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymax = Math.max(ymax, Math.abs(p.im[k]));
    });
    z.re.forEach((x, k) => {
      ip.plot.add(ax, { type: 'line', x: [x], y: [z.im[k]], color: s.spec?.color ?? COLOR_ORDER[(ax.colorIndex + k) % COLOR_ORDER.length], lineStyle: 'none', lineWidth: 1, marker: 'o', markerSize: 7, markerFace: 'none', legend: false, label: s.name, aux: [Infinity] });
      xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymax = Math.max(ymax, Math.abs(z.im[k]));
    });
    ax.colorIndex += nb;
  }
  const w = Math.max(xmax - xmin, 1e-3), h = Math.max(ymax, w * 0.3, 1e-3);
  ax.xlim = niceLim(xmin - w * 0.12, Math.max(xmax + w * 0.12, xmax > 0 ? xmax * 1.1 : w * 0.12));
  ax.ylim = niceLim(-h * 1.15, h * 1.15);
  return [];
});

def('pzmap', (args, nargout, ip) => {
  const { systems } = systemArgs(args, 'pzmap');
  if (nargout) { const g = systems[0].g; return [rootsCol(polesOf(g)), rootsCol(zerosOf(g))]; }
  const ax = ip.plot.prepare();
  ax.kind = 'pzmap';
  ax.title = ['Pole-Zero Map'];
  const disc = systems.some((s) => s.g.Ts !== 0);
  ax.xlabel = disc ? 'Real Axis' : 'Real Axis (seconds^{-1})';
  ax.ylabel = disc ? 'Imaginary Axis' : 'Imaginary Axis (seconds^{-1})';
  ax.originLines = true;
  if (disc) { ax.unitCircle = true; ax.equal = true; }
  let ext = disc ? 1.1 : 0;
  systems.forEach((s) => {
    const color = s.spec?.color ?? ip.plot.nextColor(ax);
    const p = polesOf(s.g), z = zerosOf(s.g);
    if (p.re.length) ip.plot.add(ax, { type: 'line', x: p.re, y: p.im, color, lineStyle: 'none', lineWidth: 1, marker: 'x', markerSize: 8, markerFace: 'none', name: s.name, label: s.name, legend: true });
    if (z.re.length) ip.plot.add(ax, { type: 'line', x: z.re, y: z.im, color, lineStyle: 'none', lineWidth: 1, marker: 'o', markerSize: 7, markerFace: 'none', label: s.name, legend: !p.re.length });
    for (const r of [p, z]) r.re.forEach((x, k) => { ext = Math.max(ext, Math.abs(x), Math.abs(r.im[k])); });
  });
  if (!disc) {
    const xs = ax.series.flatMap((s) => s.x), ys = ax.series.flatMap((s) => s.y);
    const x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), y1 = Math.max(0.5, ...ys.map(Math.abs));
    const w = Math.max(x1 - x0, 1);
    ax.xlim = niceLim(x0 - w * 0.15, x1 + w * 0.15);
    ax.ylim = niceLim(-y1 * 1.25, y1 * 1.25);
  } else {
    ax.xlim = [-ext * 1.15, ext * 1.15];
    ax.ylim = [-ext * 1.15, ext * 1.15];
  }
  return [];
});
def('sgrid', (args, _n, ip) => {
  const ax = ip.plot.gca();
  if (args.length >= 2) {
    const z = Array.from(toMat(args[0], 'sgrid').re), w = Array.from(toMat(args[1], 'sgrid').re);
    (ax as Axes & { sgridVals?: { z: number[]; w: number[] } }).sgridVals = { z, w };
  }
  ax.sgrid = true;
  return [];
});
def('zgrid', (_a, _n, ip) => { const ax = ip.plot.gca(); ax.unitCircle = true; ax.zgrid = true; return []; });

// ---- discretization ----
def('c2d', (args) => {
  const g = asLti(args[0], 'c2d');
  if (g.Ts !== 0) err('The model is already discrete-time.', 'c2d');
  const Ts = scalarOf(args[1], 'c2d');
  if (!(Ts > 0)) err('The sample time must be a positive number.', 'c2d');
  const method = args.length > 2 ? toStr(args[2]).toLowerCase() : 'zoh';
  let out: Lti;
  if (method === 'zoh') {
    const { A, B, C, D } = g.ss ?? tf2ss(g);
    const n = A.length;
    if (n === 0) out = makeTf([D], [1], Ts);
    else {
      const M: RM = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
      for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = A[i][j] * Ts; M[i][n] = B[i] * Ts; }
      const E = expm(M);
      const Ad = E.slice(0, n).map((r) => r.slice(0, n)), Bd = E.slice(0, n).map((r) => r[n]);
      const { num: nn, den: dd } = ss2tf(Ad, Bd, C, D);
      out = makeTf(cleanPoly(nn), cleanPoly(dd), Ts);
    }
  } else if (method === 'tustin' || method === 'bilinear') {
    const N = trim(g.num), Dn = trim(g.den);
    const m = Math.max(N.length, Dn.length) - 1;
    const sub = (p: number[]) => {
      // p(s) with s = (2/Ts)(z-1)/(z+1), times (z+1)^m
      let acc = [0];
      const deg = p.length - 1;
      p.forEach((c, i) => {
        const k = deg - i;
        let term = [c * Math.pow(2 / Ts, k)];
        for (let q = 0; q < k; q++) term = convReal(term, [1, -1]);
        for (let q = 0; q < m - k; q++) term = convReal(term, [1, 1]);
        acc = addPoly(acc, term);
      });
      return acc;
    };
    const nz = sub(N), dz = sub(Dn);
    const lead = dz[0];
    out = makeTf(cleanPoly(nz.map((x) => x / lead)), cleanPoly(dz.map((x) => x / lead)), Ts);
  } else if (method === 'matched') {
    const z = zerosOf(g), p = polesOf(g);
    const mapR = (r: { re: number[]; im: number[] }) => ({ re: r.re.map((x, k) => Math.exp(x * Ts) * Math.cos(r.im[k] * Ts)), im: r.re.map((x, k) => Math.exp(x * Ts) * Math.sin(r.im[k] * Ts)) });
    const zd = mapR(z), pd = mapR(p);
    const nz = polyFromRoots(zd.re, zd.im).re, dz = polyFromRoots(pd.re, pd.im).re;
    const dc = dcgainOf(g);
    const k = Number.isFinite(dc) && dc !== 0 ? dc / (nz.reduce((s, x) => s + x, 0) / dz.reduce((s, x) => s + x, 0)) : 1;
    out = makeTf(nz.map((x) => x * k), dz, Ts);
  } else return err(`The discretization method '${method}' is not supported in this lab. Use 'zoh', 'tustin' or 'matched'.`, 'c2d');
  return [g.form === 'zpk' ? (() => { const d = zpkData(out); return makeZpk(d.z, d.p, d.k, Ts); })() : out];
});
function cleanPoly(p: number[]): number[] {
  const s = Math.max(...p.map(Math.abs));
  return p.map((x) => (Math.abs(x) < 1e-13 * s ? 0 : x));
}
void str; void minreal; void isStatic;
