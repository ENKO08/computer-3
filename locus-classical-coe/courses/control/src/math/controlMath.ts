/**
 * controlMath.ts — the numerical core.
 * Transfer functions, poles/zeros, time responses (analytic for 1st/2nd order, RK4 otherwise),
 * transient metrics, stability classification and steady-state error constants.
 * Every plot in the app is computed from these functions; nothing is pre-drawn.
 */
import { C, cx, add, sub, mul, div, scale, abs, exp } from './complex';
import {
  Poly, trim, degree, peval, pevalReal, pmul, padd, pscale, fromRoots, roots, zeroRootCount, psub,
} from './poly';

export interface TF {
  num: Poly;
  den: Poly;
}

export type InputKind = 'impulse' | 'step' | 'ramp' | 'parabola';

/** Build a transfer function, guarding against a zero denominator. */
export function makeTF(num: Poly, den: Poly): TF {
  const d = trim(den);
  if (d.length === 1 && d[0] === 0) throw new Error('Transfer function denominator is zero');
  const n = trim(num);
  return { num: n, den: d };
}

export const isProper = (G: TF) => degree(G.num) <= degree(G.den);

export function tfFromPZ(poles: C[], zeros: C[], gain = 1): TF {
  return makeTF(fromRoots(zeros, gain), fromRoots(poles, 1));
}

/** G(s) evaluated at a complex point. Returns Infinity components at a pole. */
export function evalTF(G: TF, s: C): C {
  const n = peval(G.num, s);
  const d = peval(G.den, s);
  if (abs(d) === 0) return cx(Infinity, 0);
  return div(n, d);
}

export const polesOf = (G: TF) => roots(G.den);
export const zerosOf = (G: TF) => roots(G.num);

/** Strip common factors of s (exact zeros at the origin) from numerator and denominator. */
export function cancelOriginFactors(G: TF): { G: TF; type: number } {
  const zn = trim(G.num).every((c) => c === 0) ? 0 : zeroRootCount(G.num);
  const zd = zeroRootCount(G.den);
  const k = Math.min(zn, zd);
  const num = trim(G.num).slice(0, trim(G.num).length - k);
  const den = trim(G.den).slice(0, trim(G.den).length - k);
  return { G: { num: num.length ? num : [0], den }, type: zd - zn };
}

/** lim_{s->0} G(s). ±Infinity when an uncancelled pole sits at the origin. */
export function dcGain(G: TF): number {
  const { G: g, type } = cancelOriginFactors(G);
  const n = g.num, d = g.den;
  if (n.every((c) => c === 0)) return 0;
  if (type > 0) {
    const nn = n[n.length - 1];
    const dd = d[d.length - 1 - type];
    return Math.sign(nn) * Math.sign(dd || 1) * Infinity;
  }
  if (type < 0) return 0;
  const n0 = n[n.length - 1], d0 = d[d.length - 1];
  if (d0 === 0) return n0 === 0 ? NaN : Infinity;
  return n0 / d0;
}

/** Negative-feedback closed loop G/(1+GH). */
export function feedback(G: TF, H: TF = { num: [1], den: [1] }): TF {
  return makeTF(pmul(G.num, H.den), padd(pmul(G.den, H.den), pmul(G.num, H.num)));
}

/** Unity negative feedback with gain K on the loop N/D: K N / (D + K N). */
export function closedLoopK(L: TF, K: number): TF {
  return makeTF(pscale(L.num, K), padd(L.den, pscale(L.num, K)));
}

export const characteristicK = (L: TF, K: number) => padd(L.den, pscale(L.num, K));

// ---------------------------------------------------------------------------------------------
// Stability
// ---------------------------------------------------------------------------------------------
export type StabilityKind = 'stable' | 'marginal' | 'unstable';
export interface Stability {
  kind: StabilityKind;
  rhp: number;
  jw: number;
  lhp: number;
  repeatedJw: boolean;
  maxRe: number;
  reason: string;
}

export function classify(poles: C[]): Stability {
  const big = Math.max(1, ...poles.map(abs));
  const tol = 1e-7 * big;
  let rhp = 0, jw = 0, lhp = 0, maxRe = -Infinity;
  const onAxis: C[] = [];
  for (const p of poles) {
    maxRe = Math.max(maxRe, p.re);
    if (p.re > tol) rhp++;
    else if (p.re >= -tol) { jw++; onAxis.push(p); }
    else lhp++;
  }
  let repeatedJw = false;
  for (let i = 0; i < onAxis.length; i++)
    for (let j = i + 1; j < onAxis.length; j++)
      if (Math.abs(onAxis[i].im - onAxis[j].im) <= 1e-6 * big) repeatedJw = true;
  let kind: StabilityKind = 'stable';
  let reason = 'All poles have negative real parts.';
  if (rhp > 0) {
    kind = 'unstable';
    reason = `${rhp} pole${rhp > 1 ? 's' : ''} in the right half-plane: the natural response grows without bound.`;
  } else if (repeatedJw) {
    kind = 'unstable';
    reason = 'Repeated poles on the jω-axis: the response grows like t·sin(ωt) (Case IV).';
  } else if (jw > 0) {
    kind = 'marginal';
    const atOrigin = onAxis.some((p) => Math.abs(p.im) <= tol);
    reason = atOrigin
      ? 'A simple pole at the origin: the step response ramps (integrator).'
      : 'Simple poles on the jω-axis: the natural response neither decays nor grows.';
  }
  if (poles.length === 0) { maxRe = -Infinity; reason = 'No poles: a pure gain.'; }
  return { kind, rhp, jw, lhp, repeatedJw, maxRe, reason };
}

// ---------------------------------------------------------------------------------------------
// Time responses
// ---------------------------------------------------------------------------------------------

/**
 * E_k(p,t): response of 1/(s-p) to the input 1/s^k, i.e. the k-fold integral of e^{pt}.
 * Series for small |pt| avoids cancellation; recurrence otherwise.
 */
function Ek(p: C, t: number, k: number): C {
  const pt = abs(p) * t;
  if (pt < 0.6) {
    // sum_j p^j t^{j+k}/(j+k)!
    let term = cx(Math.pow(t, k) / fact(k));
    let s = term;
    for (let j = 1; j < 40; j++) {
      term = scale(mul(term, p), t / (j + k));
      s = add(s, term);
      if (abs(term) < 1e-18 * Math.max(1, abs(s))) break;
    }
    return s;
  }
  let e = exp(scale(p, t));
  for (let j = 1; j <= k; j++) e = div(sub(e, cx(Math.pow(t, j - 1) / fact(j - 1))), p);
  return e;
}

/** F_k(p,t) = d/dp E_k(p,t): response of 1/(s-p)^2 to 1/s^k. */
function Fk(p: C, t: number, k: number): C {
  const pt = abs(p) * t;
  if (pt < 0.6) {
    // sum_j j p^{j-1} t^{j+k}/(j+k)!
    let s = cx(0);
    let pp = cx(1); // p^{j-1}
    for (let j = 1; j < 40; j++) {
      const term = scale(pp, (j * Math.pow(t, j + k)) / fact(j + k));
      s = add(s, term);
      pp = mul(pp, p);
      if (abs(term) < 1e-18 * Math.max(1, abs(s)) && j > 3) break;
    }
    return s;
  }
  let F = scale(exp(scale(p, t)), t); // F_0 = t e^{pt}
  for (let j = 1; j <= k; j++) F = div(sub(F, Ek(p, t, j)), p);
  return F;
}

const FACT: number[] = [1];
function fact(n: number): number {
  while (FACT.length <= n) FACT.push(FACT[FACT.length - 1] * FACT.length);
  return FACT[n];
}

const inputOrder = (u: InputKind) => (u === 'impulse' ? 0 : u === 'step' ? 1 : u === 'ramp' ? 2 : 3);
export const inputValue = (u: InputKind, t: number) =>
  u === 'impulse' ? 0 : u === 'step' ? 1 : u === 'ramp' ? t : 0.5 * t * t;

export interface Response {
  t: Float64Array;
  y: Float64Array;
  method: string;
  diverged: boolean;
  impulseAtZero: number; // weight of a δ(t) term that cannot be drawn (direct feedthrough under impulse input)
}

/**
 * Standard second-order step response in the form used in the lecture notes:
 * c(t) = 1 - e^{-ζωn t}(cos ωd t + ζ/√(1-ζ²) sin ωd t), extended to every damping case.
 */
export function stdSecondOrderStep(zeta: number, wn: number, t: number): number {
  if (wn <= 0) return NaN;
  if (Math.abs(zeta - 1) < 1e-9) return 1 - Math.exp(-wn * t) * (1 + wn * t);
  if (zeta < 1) {
    const s = Math.sqrt(1 - zeta * zeta);
    const wd = wn * s;
    return 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / s) * Math.sin(wd * t));
  }
  const r = Math.sqrt(zeta * zeta - 1);
  const p1 = -wn * (zeta - r), p2 = -wn * (zeta + r);
  return 1 + (p2 * Math.exp(p1 * t) - p1 * Math.exp(p2 * t)) / (p1 - p2);
}

/** Simulate the response of G to the chosen test input on [0, tEnd]. */
export function simulate(G: TF, input: InputKind, tEnd: number, n = 801): Response {
  const den = trim(G.den), num = trim(G.num);
  const N = degree(den);
  const t = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) t[i] = (tEnd * i) / (n - 1);
  if (degree(num) > N) {
    y.fill(NaN);
    return { t, y, method: 'improper', diverged: true, impulseAtZero: 0 };
  }
  // Monic denominator and direct feedthrough split: G = d + N'(s)/D(s)
  const lead = den[0];
  const D = den.map((c) => c / lead);
  let Nn = num.map((c) => c / lead);
  let d = 0;
  if (degree(num) === N && N > 0) {
    d = Nn[0];
    Nn = trim(psub(Nn, D.map((c) => c * d)));
  } else if (N === 0) {
    // pure gain
    const g = num[num.length - 1] / lead;
    for (let i = 0; i < n; i++) y[i] = g * inputValue(input, t[i]);
    return { t, y, method: 'gain', diverged: false, impulseAtZero: input === 'impulse' ? g : 0 };
  }
  const impulseAtZero = input === 'impulse' ? d : 0;
  if (N <= 2) {
    analytic(D, Nn, d, input, t, y);
    return finish(t, y, `analytic (order ${N})`, impulseAtZero);
  }
  rk4(D, Nn, d, input, t, y);
  return finish(t, y, `RK4 (order ${N})`, impulseAtZero);
}

function finish(t: Float64Array, y: Float64Array, method: string, impulseAtZero: number): Response {
  let diverged = false;
  for (let i = 0; i < y.length; i++) {
    if (!Number.isFinite(y[i]) || Math.abs(y[i]) > 1e12) {
      diverged = true;
      const s = y[i] < 0 ? -1 : 1;
      for (let j = i; j < y.length; j++) y[j] = s * 1e12;
      break;
    }
  }
  return { t, y, method, diverged, impulseAtZero };
}

/** Closed forms via the poles of a monic 1st/2nd-order denominator. Nn has degree < order. */
function analytic(D: Poly, Nn: Poly, d: number, input: InputKind, t: Float64Array, y: Float64Array) {
  const k = inputOrder(input);
  const order = D.length - 1;
  const nn = Nn.length ? Nn : [0];
  const b0 = nn[nn.length - 1] || 0;
  const b1 = nn.length >= 2 ? nn[nn.length - 2] : 0;
  if (order === 1) {
    const p = cx(-D[1]);
    for (let i = 0; i < t.length; i++) y[i] = b0 * Ek(p, t[i], k).re + d * inputValue(input, t[i]);
    return;
  }
  const rs = roots(D);
  const [p1, p2] = rs;
  const sep = abs(sub(p1, p2));
  const repeated = sep <= 1e-6 * Math.max(1, abs(p1));
  for (let i = 0; i < t.length; i++) {
    const ti = t[i];
    let v: C;
    if (repeated) {
      const p = scale(add(p1, p2), 0.5);
      const F = Fk(p, ti, k);
      const E = Ek(p, ti, k);
      // b0/(s-p)^2 + b1 s/(s-p)^2 = b0 F + b1 (E + p F)
      v = add(scale(F, b0), scale(add(E, mul(p, F)), b1));
    } else {
      const E1 = Ek(p1, ti, k), E2 = Ek(p2, ti, k);
      const dp = sub(p1, p2);
      const base = div(sub(E1, E2), dp);
      const withS = div(sub(mul(p1, E1), mul(p2, E2)), dp);
      v = add(scale(base, b0), scale(withS, b1));
    }
    y[i] = v.re + d * inputValue(input, ti);
  }
}

/** Fourth-order Runge–Kutta on the controllable canonical state-space realisation. */
function rk4(D: Poly, Nn: Poly, d: number, input: InputKind, t: Float64Array, y: Float64Array) {
  const n = D.length - 1;
  const a = new Float64Array(n); // a[i] multiplies x_{i+1}:  x_n' = -a0 x1 - a1 x2 - ... + u
  for (let i = 0; i < n; i++) a[i] = D[n - i];
  const b = new Float64Array(n); // y = b0 x1 + b1 x2 + ...
  for (let i = 0; i < Nn.length && i < n; i++) b[i] = Nn[Nn.length - 1 - i];
  // Step size: keep h·ρ small for accuracy, where ρ bounds the pole magnitudes (Cauchy bound).
  let rho = 0;
  for (let i = 0; i < n; i++) rho = Math.max(rho, Math.abs(a[i]));
  rho = 1 + rho;
  const rs = roots(D);
  const pmax = Math.max(1e-9, ...rs.map(abs));
  const dtOut = t[1] - t[0];
  const hTarget = Math.min(dtOut, 0.35 / Math.min(pmax, rho));
  const sub_ = Math.min(4000, Math.max(1, Math.ceil(dtOut / hTarget)));
  const h = dtOut / sub_;
  let x = new Float64Array(n);
  if (input === 'impulse') x[n - 1] = 1;
  const u = (tt: number) => (input === 'impulse' ? 0 : inputValue(input, tt));
  const f = (xx: Float64Array, tt: number, out: Float64Array) => {
    for (let i = 0; i < n - 1; i++) out[i] = xx[i + 1];
    let s = u(tt);
    for (let i = 0; i < n; i++) s -= a[i] * xx[i];
    out[n - 1] = s;
  };
  const k1 = new Float64Array(n), k2 = new Float64Array(n), k3 = new Float64Array(n), k4 = new Float64Array(n);
  const tmp = new Float64Array(n);
  const out = (xx: Float64Array, tt: number) => {
    let s = d * u(tt);
    for (let i = 0; i < n; i++) s += b[i] * xx[i];
    return s;
  };
  y[0] = out(x, 0);
  let tt = 0;
  for (let i = 1; i < t.length; i++) {
    for (let s = 0; s < sub_; s++) {
      f(x, tt, k1);
      for (let j = 0; j < n; j++) tmp[j] = x[j] + 0.5 * h * k1[j];
      f(tmp, tt + 0.5 * h, k2);
      for (let j = 0; j < n; j++) tmp[j] = x[j] + 0.5 * h * k2[j];
      f(tmp, tt + 0.5 * h, k3);
      for (let j = 0; j < n; j++) tmp[j] = x[j] + h * k3[j];
      f(tmp, tt + h, k4);
      for (let j = 0; j < n; j++) x[j] += (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
      tt += h;
    }
    tt = t[i];
    y[i] = out(x, tt);
    if (!Number.isFinite(y[i]) || Math.abs(y[i]) > 1e13) {
      for (let j = i; j < t.length; j++) y[j] = y[i] < 0 || Number.isNaN(y[i]) ? -1e13 : 1e13;
      break;
    }
  }
}

/** A sensible time window: long enough to see settling, short enough to see the transient. */
export function autoHorizon(poles: C[]): number {
  if (!poles.length) return 5;
  const st = classify(poles);
  const nz = poles.filter((p) => abs(p) > 1e-9);
  const period = (w: number) => (2 * Math.PI) / w;
  if (st.kind === 'unstable') {
    // the fastest-growing pole sets the window; show a few of its oscillations, never hundreds
    let fast = poles[0];
    for (const p of poles) if (p.re > fast.re) fast = p;
    const grow = Math.max(0, fast.re);
    const w = Math.abs(fast.im);
    let T = grow > 1e-9 ? 3.2 / grow : 10;
    if (w > 1e-9) T = Math.min(Math.max(T, 1.5 * period(w)), 12 * period(w));
    if (st.repeatedJw) {
      const ws = poles.filter((p) => Math.abs(p.re) <= 1e-7 * Math.max(1, abs(p)) && Math.abs(p.im) > 1e-9).map((p) => Math.abs(p.im));
      if (ws.length) T = 6 * period(Math.min(...ws));
    }
    return clampT(T);
  }
  if (st.kind === 'marginal') {
    const ws = poles.filter((p) => Math.abs(p.re) <= 1e-7 * Math.max(1, abs(p)) && Math.abs(p.im) > 1e-9).map((p) => Math.abs(p.im));
    const stable = poles.filter((p) => p.re < -1e-9);
    const slow = stable.length ? Math.min(...stable.map((p) => -p.re)) : Infinity;
    let T = ws.length ? 4 * period(Math.min(...ws)) : 0;
    if (Number.isFinite(slow)) T = Math.max(T, Math.min(4 / slow, ws.length ? 12 * period(Math.min(...ws)) : Infinity));
    if (!ws.length) T = Math.max(T, nz.length ? 5 / Math.min(...nz.map(abs)) : 5);
    return clampT(T);
  }
  const slow = Math.min(...poles.map((p) => -p.re));
  let T = 5.5 / slow;
  const slowPair = poles.find((p) => Math.abs(-p.re - slow) < 1e-9 * Math.max(1, slow) && Math.abs(p.im) > 1e-9);
  if (slowPair) T = Math.max(Math.min(T, 20 * period(Math.abs(slowPair.im))), 1.2 * period(Math.abs(slowPair.im)));
  return clampT(T);
}
const clampT = (T: number) => Math.min(300, Math.max(0.02, T));

// ---------------------------------------------------------------------------------------------
// Transient metrics measured from a computed response
// ---------------------------------------------------------------------------------------------
export interface StepInfo {
  final: number;           // steady-state value (DC gain × step amplitude), NaN if it does not exist
  td?: number;             // delay time: first reach of 50 %
  tr0100?: number;         // first reach of 100 % (underdamped definition in the notes)
  tr1090?: number;         // 10 % → 90 %
  t10?: number;
  t90?: number;
  tp?: number;             // time of the maximum
  os: number;              // percent overshoot (0 if none)
  peak: number;
  ts2?: number;            // ±2 % settling (Infinity if not settled in the window)
  ts5?: number;            // ±5 % settling
  undershoot: number;      // % of initial wrong-way motion
  settled: boolean;
}

function firstCross(t: Float64Array, v: Float64Array, level: number): number | undefined {
  for (let i = 1; i < v.length; i++) {
    if ((v[i - 1] - level) * (v[i] - level) <= 0 && v[i] !== v[i - 1]) {
      const f = (level - v[i - 1]) / (v[i] - v[i - 1]);
      if (f >= 0 && f <= 1) return t[i - 1] + f * (t[i] - t[i - 1]);
    }
    if (v[i - 1] === level) return t[i - 1];
  }
  return undefined;
}

function settling(t: Float64Array, v: Float64Array, tol: number): number {
  let last = -1;
  for (let i = v.length - 1; i >= 0; i--) {
    if (Math.abs(v[i] - 1) > tol) { last = i; break; }
  }
  if (last === -1) return 0;
  if (last === v.length - 1) return Infinity;
  const a = Math.abs(v[last] - 1) - tol, b = Math.abs(v[last + 1] - 1) - tol;
  const f = a / (a - b);
  return t[last] + Math.max(0, Math.min(1, f)) * (t[last + 1] - t[last]);
}

export function stepInfo(t: Float64Array, y: Float64Array, final: number): StepInfo {
  const info: StepInfo = { final, os: 0, peak: NaN, undershoot: 0, settled: false };
  if (!Number.isFinite(final) || Math.abs(final) < 1e-12) {
    let mx = -Infinity, imx = 0;
    for (let i = 0; i < y.length; i++) if (y[i] > mx) { mx = y[i]; imx = i; }
    info.peak = mx;
    info.tp = t[imx];
    return info;
  }
  const v = new Float64Array(y.length);
  for (let i = 0; i < y.length; i++) v[i] = y[i] / final;
  info.td = firstCross(t, v, 0.5);
  info.tr0100 = firstCross(t, v, 1);
  const t10 = firstCross(t, v, 0.1), t90 = firstCross(t, v, 0.9);
  info.t10 = t10;
  info.t90 = t90;
  if (t10 !== undefined && t90 !== undefined) info.tr1090 = t90 - t10;
  let mx = -Infinity, imx = 0, mn = Infinity;
  for (let i = 0; i < v.length; i++) {
    if (v[i] > mx) { mx = v[i]; imx = i; }
    if (v[i] < mn) mn = v[i];
  }
  // parabolic refinement of the peak
  let tp = t[imx], vp = mx;
  if (imx > 0 && imx < v.length - 1) {
    const ya = v[imx - 1], yb = v[imx], yc = v[imx + 1];
    const den = ya - 2 * yb + yc;
    if (den < 0) {
      const off = (0.5 * (ya - yc)) / den;
      if (Math.abs(off) <= 1) {
        tp = t[imx] + off * (t[1] - t[0]);
        vp = yb - 0.25 * (ya - yc) * off;
      }
    }
  }
  info.peak = vp * final;
  if (vp > 1 + 1e-6) {
    info.os = (vp - 1) * 100;
    info.tp = tp;
  }
  info.undershoot = mn < -1e-6 ? -mn * 100 : 0;
  info.ts2 = settling(t, v, 0.02);
  info.ts5 = settling(t, v, 0.05);
  info.settled = Number.isFinite(info.ts2);
  return info;
}

// ---------------------------------------------------------------------------------------------
// Second-order formulas (the lecture-notes predictions)
// ---------------------------------------------------------------------------------------------
export interface SecondOrderSpecs {
  zeta: number;
  wn: number;
  sigma: number;
  wd: number;
  beta: number; // cos^{-1} ζ
  tr: number;   // (π - β)/ωd  (0→100 %)
  tp: number;   // π/ωd
  os: number;   // e^{-ζπ/√(1-ζ²)} × 100
  ts2: number;  // 4/(ζωn)
  ts5: number;  // 3/(ζωn)
}

export function secondOrderSpecs(zeta: number, wn: number): SecondOrderSpecs {
  const sigma = zeta * wn;
  const underdamped = zeta < 1 && zeta >= 0;
  const wd = underdamped ? wn * Math.sqrt(1 - zeta * zeta) : 0;
  const beta = underdamped ? Math.acos(zeta) : 0;
  return {
    zeta, wn, sigma, wd, beta,
    tr: underdamped && wd > 0 ? (Math.PI - beta) / wd : NaN,
    tp: underdamped && wd > 0 ? Math.PI / wd : NaN,
    os: underdamped ? (zeta === 0 ? 100 : 100 * Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta))) : 0,
    ts2: sigma > 0 ? 4 / sigma : Infinity,
    ts5: sigma > 0 ? 3 / sigma : Infinity,
  };
}

/** ζ for a given percent overshoot: ζ = -ln(%OS/100)/√(π² + ln²(%OS/100)). */
export function zetaFromOS(os: number): number {
  if (os <= 0) return 1;
  const l = Math.log(os / 100);
  return -l / Math.sqrt(Math.PI * Math.PI + l * l);
}

/** ζ, ωn of a complex (or real) pole. ωn = |p|, ζ = -Re(p)/|p| = cos θ. */
export function poleZetaWn(p: C): { zeta: number; wn: number } {
  const wn = abs(p);
  return { wn, zeta: wn > 0 ? -p.re / wn : 1 };
}

/** The dominant pole(s): the slowest-decaying (closest to the jω-axis) pole or pair. */
export function dominant(poles: C[]): { pole: C; pair: boolean } | null {
  if (!poles.length) return null;
  let best = poles[0];
  for (const p of poles) {
    if (p.re > best.re + 1e-12 || (Math.abs(p.re - best.re) <= 1e-12 && p.im > best.im)) best = p;
  }
  return { pole: best, pair: Math.abs(best.im) > 1e-9 };
}

// ---------------------------------------------------------------------------------------------
// Steady-state error (unity negative feedback around the open loop L = G·H)
// ---------------------------------------------------------------------------------------------
export interface ErrorConstants {
  type: number;
  Kp: number;
  Kv: number;
  Ka: number;
}

export function errorConstants(L: TF): ErrorConstants {
  const { G: g, type } = cancelOriginFactors(L);
  const n = g.num, d = g.den;
  const n0 = n[n.length - 1];
  // d has `type` trailing zeros when type>0
  const dRed = type > 0 ? d.slice(0, d.length - type) : d;
  const d0 = dRed[dRed.length - 1];
  const finite = type >= 0 ? n0 / d0 : 0;
  const Kp = type === 0 ? finite : type > 0 ? Infinity : 0;
  const Kv = type === 1 ? finite : type > 1 ? Infinity : 0;
  const Ka = type === 2 ? finite : type > 2 ? Infinity : 0;
  return { type: Math.max(0, type), Kp, Kv, Ka };
}

/** e(∞) for unit test inputs: step 1/(1+Kp), ramp 1/Kv, parabola (½t²) 1/Ka. */
export function steadyStateErrors(L: TF) {
  const k = errorConstants(L);
  const inv = (x: number) => (x === Infinity ? 0 : x === 0 ? Infinity : 1 / x);
  return {
    ...k,
    step: k.Kp === Infinity ? 0 : 1 / (1 + k.Kp),
    ramp: inv(k.Kv),
    parabola: inv(k.Ka),
  };
}

/** Polynomial helpers re-exported for convenience. */
export { pevalReal, fromRoots, roots, degree, trim };
