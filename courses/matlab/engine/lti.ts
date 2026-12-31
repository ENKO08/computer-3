// Transfer-function models: tf, zpk and ss objects, their algebra (G*H, G+H, G/H, G^n),
// and the way MATLAB prints them.
import { type Lti, type Value, MError, cell, err, num, row, str, toMat } from './values';
import { type DispOpts, fmtFixed } from './format';
import { addPoly, convReal, eigvals, polyFromRoots, roots, trimPoly, type RM } from './linalg';

export interface Roots { re: number[]; im: number[] }

/** names of the variables that hold models, for legends and datatips */
export const ltiNames = new WeakMap<Lti, string>();

/** strip leading zeros, keep at least one coefficient */
export const trim = (p: number[]) => trimPoly(p.length ? p : [0]);

export function makeTf(numer: number[], denom: number[], Ts = 0, v?: string): Lti {
  let n = trim(numer), d = trim(denom);
  if (d.length === 1 && d[0] === 0) err('The denominator of a transfer function cannot be zero.', 'tf');
  if (d.every((x) => x === 0)) err('The denominator of a transfer function cannot be zero.', 'tf');
  if (n.every((x) => x === 0)) n = [0];
  return { k: 'lti', num: n, den: d, Ts, form: 'tf', v: v ?? (Ts !== 0 ? 'z' : 's') };
}

export interface ZpkData { z: Roots; p: Roots; k: number }
/** zpk models keep their zeros, poles and gain as entered */
const ZPK = new WeakMap<Lti, ZpkData>();

export function makeZpk(z: Roots, p: Roots, k: number, Ts = 0, v?: string): Lti {
  const nz = polyFromRoots(z.re, z.im), np = polyFromRoots(p.re, p.im);
  const g: Lti = { k: 'lti', num: k === 0 ? [0] : nz.re.map((c) => c * k), den: np.re, Ts, form: 'zpk', v: v ?? (Ts !== 0 ? 'z' : 's') };
  ZPK.set(g, { z, p, k });
  return g;
}

export function zpkData(g: Lti): ZpkData {
  const d = ZPK.get(g);
  if (d) return d;
  const n = trim(g.num), dd = trim(g.den);
  const z = n.length > 1 ? roots(n) : { re: [], im: [] };
  const p = dd.length > 1 ? roots(dd) : { re: [], im: [] };
  return { z, p, k: n[0] / dd[0] };
}

export function makeSs(A: RM, B: number[], C: number[], D: number, Ts = 0): Lti {
  const { num: n, den: d } = ss2tf(A, B, C, D);
  return { k: 'lti', num: n, den: d, Ts, form: 'ss', v: Ts ? 'z' : 's', ss: { A, B, C, D } };
}

/** G(s) = C (sI - A)^-1 B + D, through det(sI - A + BC) - det(sI - A) */
export function ss2tf(A: RM, B: number[], C: number[], D: number): { num: number[]; den: number[] } {
  const n = A.length;
  if (n === 0) return { num: [D], den: [1] };
  const charPoly = (M: RM) => { const e = eigvals(M); return polyFromRoots(e.re, e.im).re; };
  const den = charPoly(A);
  const ABC = A.map((r, i) => r.map((x, j) => x - B[i] * C[j]));
  const pc = charPoly(ABC);
  const num = pc.map((c, i) => c - den[i] + D * den[i]);
  const scale = Math.max(...den.map(Math.abs), ...pc.map(Math.abs));
  return { num: trim(num.map((c) => (Math.abs(c) < 1e-12 * scale ? 0 : c))), den };
}

/** controllable canonical form of a proper transfer function */
export function tf2ss(g: Lti): { A: RM; B: number[]; C: number[]; D: number } {
  const d = trim(g.den), n0 = trim(g.num);
  const nd = d.length - 1;
  if (n0.length - 1 > nd) err('Cannot convert an improper transfer function (more zeros than poles) to state space.', 'ss');
  const a0 = d[0];
  const den = d.map((x) => x / a0);
  const nu = new Array(nd + 1 - n0.length).fill(0).concat(n0.map((x) => x / a0));
  const D = nu[0];
  // remainder after taking out the direct term
  const b = nu.map((x, i) => x - D * den[i]).slice(1);
  if (nd === 0) return { A: [], B: [], C: [], D };
  const A: RM = Array.from({ length: nd }, () => new Array(nd).fill(0));
  for (let j = 0; j < nd; j++) A[0][j] = -den[j + 1];
  for (let i = 1; i < nd; i++) A[i][i - 1] = 1;
  const B = new Array(nd).fill(0);
  B[0] = 1;
  return { A, B, C: b, D };
}

export function isStatic(g: Lti) { return trim(g.num).length === 1 && trim(g.den).length === 1; }

// ---- algebra ----
function toLti(v: Value, like: Lti): Lti {
  if (v.k === 'lti') return v;
  const m = toMat(v);
  if (m.r * m.c !== 1) err('Models combine with scalars only; for a gain use a number such as 5*G.');
  if (m.im) err('Model gains must be real.');
  return { k: 'lti', num: [m.re[0]], den: [1], Ts: like.Ts, form: 'tf', v: like.v };
}
function checkTs(a: Lti, b: Lti): number {
  if (isStatic(a) && a.form === 'tf' && a.num.length === 1) return b.Ts;
  if (isStatic(b) && b.form === 'tf' && b.num.length === 1) return a.Ts;
  if ((a.Ts === 0) !== (b.Ts === 0)) err('Sampling times must agree: one model is continuous-time and the other discrete-time.');
  if (a.Ts > 0 && b.Ts > 0 && Math.abs(a.Ts - b.Ts) > 1e-12) err('Sampling times must agree.');
  return a.Ts === -1 ? b.Ts : a.Ts;
}
const rank = (g: Lti) => (g.form === 'ss' ? 2 : g.form === 'zpk' ? 1 : 0);
function resultForm(a: Lti, b: Lti): Lti['form'] { return rank(a) >= rank(b) ? a.form : b.form; }

function finish(n: number[], d: number[], Ts: number, form: Lti['form'], v: string, zp?: ZpkData): Lti {
  if (form === 'zpk') {
    if (zp) {
      const g = makeZpk(zp.z, zp.p, zp.k, Ts, v);
      return g;
    }
    const nn = trim(n), dd = trim(d);
    return makeZpk(nn.length > 1 ? roots(nn) : { re: [], im: [] }, dd.length > 1 ? roots(dd) : { re: [], im: [] }, nn[0] / dd[0], Ts, v);
  }
  const g = makeTf(n, d, Ts, v);
  if (form === 'ss') {
    const s = tf2ss(g);
    return { ...g, form: 'ss', ss: s };
  }
  return g;
}

const eqPoly = (a: number[], b: number[]) => {
  const x = trim(a), y = trim(b);
  if (x.length !== y.length) return false;
  const s = x[0] / y[0];
  return x.every((v, i) => Math.abs(v - s * y[i]) <= 1e-12 * Math.max(1, Math.abs(v))) && Math.abs(s - 1) < 1e-12;
};

export function ltiPlus(a: Lti, b: Lti, sign = 1): Lti {
  const Ts = checkTs(a, b);
  const form = resultForm(a, b);
  if (eqPoly(a.den, b.den)) return finish(addPoly(a.num, b.num.map((x) => sign * x)), a.den, Ts, form, a.v);
  const n = addPoly(convReal(a.num, b.den), convReal(b.num, a.den).map((x) => sign * x));
  return finish(n, convReal(a.den, b.den), Ts, form, a.v);
}
export function ltiTimes(a: Lti, b: Lti): Lti {
  const Ts = checkTs(a, b);
  const form = resultForm(a, b);
  if (form === 'zpk') {
    const za = zpkData(a), zb = zpkData(b);
    return finish([], [], Ts, form, a.v, {
      z: { re: [...za.z.re, ...zb.z.re], im: [...za.z.im, ...zb.z.im] },
      p: { re: [...za.p.re, ...zb.p.re], im: [...za.p.im, ...zb.p.im] },
      k: za.k * zb.k,
    });
  }
  return finish(convReal(a.num, b.num), convReal(a.den, b.den), Ts, form, a.v);
}
export function ltiInv(a: Lti): Lti {
  if (trim(a.num).every((x) => x === 0)) err('The model is zero, so it cannot be inverted.');
  if (a.form === 'zpk') {
    const z = zpkData(a);
    return finish([], [], a.Ts, 'zpk', a.v, { z: z.p, p: z.z, k: 1 / z.k });
  }
  return finish(a.den, a.num, a.Ts, a.form, a.v);
}
export function ltiPow(a: Lti, k: number): Lti {
  if (!Number.isInteger(k)) err('Models can only be raised to whole-number powers, such as G^2.');
  let out = finish([1], [1], a.Ts, a.form, a.v);
  const base = k < 0 ? ltiInv(a) : a;
  for (let i = 0; i < Math.abs(k); i++) out = ltiTimes(out, base);
  return out;
}

export function ltiBinop(op: string, A: Value, B: Value): Value {
  const like = (A.k === 'lti' ? A : B) as Lti;
  if (A.k === 'sym' || B.k === 'sym') err('A symbolic expression and a model cannot be combined. Build the model with tf, for example s = tf(\'s\').');
  if (A.k === 'fn' || B.k === 'fn' || A.k === 'cell' || B.k === 'cell') err(`Operator '${op}' is not supported for these operands.`);
  if ((op === '^' || op === '.^') && A.k === 'lti') {
    const m = toMat(B);
    if (m.r * m.c !== 1) err('The power must be a scalar.');
    return ltiPow(A, m.re[0]);
  }
  if (A.k === 'mat' && A.r * A.c !== 1) {
    const e = new MError(`Operator '${op}' between an array and a model is not supported.`);
    e.hint = 'A model combines with a single number. To evaluate a model at many points, use freqresp, evalfr or bode.';
    throw e;
  }
  const a = toLti(A, like), b = toLti(B, like);
  switch (op) {
    case '+': return ltiPlus(a, b, 1);
    case '-': return ltiPlus(a, b, -1);
    case '*': case '.*': return ltiTimes(a, b);
    case '/': case './': return ltiTimes(a, ltiInv(b));
    case '\\': case '.\\': return ltiTimes(ltiInv(a), b);
    case '==': return { k: 'mat', r: 1, c: 1, re: Float64Array.of(eqPoly(a.num, b.num) && eqPoly(a.den, b.den) ? 1 : 0), im: null, cls: 'logical' };
  }
  return err(`Operator '${op}' is not supported for models.`);
}
export function ltiUnary(op: string, a: Lti): Value {
  if (op === '-') {
    if (a.form === 'zpk') { const z = zpkData(a); return finish([], [], a.Ts, 'zpk', a.v, { ...z, k: -z.k }); }
    return finish(a.num.map((x) => -x), a.den, a.Ts, a.form, a.v);
  }
  if (op === '+') return a;
  return err(`Operator '${op}' is not supported for models.`);
}

export function feedback(G: Lti, H: Lti, sign = -1): Lti {
  const Ts = checkTs(G, H);
  const form = resultForm(G, H);
  const n = convReal(G.num, H.den);
  const d = addPoly(convReal(G.den, H.den), convReal(G.num, H.num).map((x) => -sign * x));
  if (trim(d).every((x) => x === 0)) err('The closed loop is algebraically singular (1 + G·H = 0).', 'feedback');
  return finish(n, d, Ts, form, G.v);
}

/** cancel pole/zero pairs that agree within a tolerance */
export function minreal(g: Lti, tol = Math.sqrt(2.220446049250313e-16)): Lti {
  const z = zpkData(g);
  const zr = z.z.re.slice(), zi = z.z.im.slice(), pr = z.p.re.slice(), pi = z.p.im.slice();
  for (let i = 0; i < zr.length; i++) {
    for (let j = 0; j < pr.length; j++) {
      const scale = Math.max(1, Math.hypot(pr[j], pi[j]));
      if (Math.hypot(zr[i] - pr[j], zi[i] - pi[j]) <= tol * 10 * scale) {
        zr.splice(i, 1); zi.splice(i, 1); pr.splice(j, 1); pi.splice(j, 1);
        i--;
        break;
      }
    }
  }
  if (g.form === 'zpk') return makeZpk({ re: zr, im: zi }, { re: pr, im: pi }, z.k, g.Ts, g.v);
  const nz = polyFromRoots(zr, zi).re.map((c) => c * z.k);
  const np = polyFromRoots(pr, pi).re;
  const out = makeTf(nz, np, g.Ts, g.v);
  return g.form === 'ss' ? { ...out, form: 'ss', ss: tf2ss(out) } : out;
}

// ---- display ----
/** %.4g as MATLAB prints model coefficients */
export function g4(x: number): string {
  if (x === 0) return '0';
  if (!Number.isFinite(x)) return Number.isNaN(x) ? 'NaN' : x > 0 ? 'Inf' : '-Inf';
  let s = x.toPrecision(4);
  if (s.includes('e')) {
    let [m, e] = s.split('e');
    if (m.includes('.')) m = m.replace(/0+$/, '').replace(/\.$/, '');
    const sign = e[0] === '-' ? '-' : '+';
    const digits = e.replace(/^[+-]/, '').padStart(2, '0');
    return `${m}e${sign}${digits}`;
  }
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s;
}

export function polyText(p: number[], v: string): string {
  const q = trim(p);
  const n = q.length - 1;
  let out = '';
  for (let i = 0; i <= n; i++) {
    const c = q[i];
    if (c === 0) continue;
    const pw = n - i;
    const mag = Math.abs(c);
    const varPart = pw === 0 ? '' : pw === 1 ? v : `${v}^${pw}`;
    const coef = mag === 1 && pw > 0 ? '' : g4(mag);
    const term = coef && varPart ? `${coef} ${varPart}` : coef || varPart;
    if (!out) out = (c < 0 ? '-' : '') + term;
    else out += (c < 0 ? ' - ' : ' + ') + term;
  }
  return out || '0';
}

const center = (s: string, w: number) => ' '.repeat(Math.floor((w - s.length) / 2)) + s;

function zpkFactors(r: Roots, v: string): string {
  // group conjugate pairs into quadratics and repeated roots into powers, keeping the given order
  const parts: { text: string; key: string }[] = [];
  const used = new Array(r.re.length).fill(false);
  for (let i = 0; i < r.re.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const a = r.re[i], b = r.im[i];
    if (Math.abs(b) > 1e-12 * Math.max(1, Math.abs(a))) {
      for (let j = i + 1; j < r.re.length; j++) if (!used[j] && Math.abs(r.re[j] - a) < 1e-9 * Math.max(1, Math.abs(a)) && Math.abs(r.im[j] + b) < 1e-9 * Math.max(1, Math.abs(b))) { used[j] = true; break; }
      const c1 = -2 * a, c0 = a * a + b * b;
      const mid = c1 === 0 ? '' : ` ${c1 < 0 ? '-' : '+'} ${g4(Math.abs(c1))}${v}`;
      const text = `(${v}^2${mid} + ${g4(c0)})`;
      parts.push({ text, key: text });
    } else {
      const text = a === 0 ? v : `(${v}${a > 0 ? '-' : '+'}${g4(Math.abs(a))})`;
      parts.push({ text, key: text });
    }
  }
  const counted: { text: string; n: number }[] = [];
  for (const p of parts) {
    const c = counted.find((x) => x.text === p.text);
    if (c) c.n++;
    else counted.push({ text: p.text, n: 1 });
  }
  return counted.map((c) => (c.n > 1 ? `${c.text}^${c.n}` : c.text)).join(' ');
}

export function ltiLines(g: Lti, o: DispOpts): string[] {
  const out: string[] = [' '];
  const kind = g.Ts !== 0 ? 'Discrete-time' : 'Continuous-time';
  const tsLine = g.Ts > 0 ? [`Sample time: ${g4(g.Ts)} seconds`] : g.Ts === -1 ? ['Sample time: unspecified'] : [];
  if (g.form === 'ss' && g.ss) {
    const { A, B, C, D } = g.ss;
    const n = A.length;
    const xs = Array.from({ length: n }, (_, i) => `x${i + 1}`);
    out.push(...ssBlock('A', xs, xs, A), ' ', ...ssBlock('B', xs, ['u1'], B.map((b) => [b])), ' ', ...ssBlock('C', ['y1'], xs, [C]), ' ', ...ssBlock('D', ['y1'], ['u1'], [[D]]));
    out.push(' ', ...tsLine, `${kind} state-space model.`);
    void o;
    return out;
  }
  if (isStatic(g) && g.form !== 'zpk') {
    out.push(`  ${g4(trim(g.num)[0] / trim(g.den)[0])}`, ' ', ...tsLine, 'Static gain.');
    return out;
  }
  let nTxt: string, dTxt: string;
  if (g.form === 'zpk') {
    const z = zpkData(g);
    const nf = zpkFactors(z.z, g.v), df = zpkFactors(z.p, g.v);
    nTxt = z.k === 0 ? '0' : !nf ? g4(z.k) : z.k === 1 ? nf : z.k === -1 ? `-${nf}` : `${g4(z.k)} ${nf}`;
    dTxt = df;
    if (!dTxt) {
      out.push(`  ${nTxt}`, ' ', ...tsLine, `${kind} zero/pole/gain model.`);
      return out;
    }
  } else {
    nTxt = polyText(g.num, g.v);
    dTxt = polyText(g.den, g.v);
    if (trim(g.den).length === 1 && trim(g.den)[0] === 1) {
      out.push(`  ${nTxt}`, ' ', ...tsLine, `${kind} transfer function.`);
      return out;
    }
  }
  const w = Math.max(nTxt.length, dTxt.length);
  out.push(`  ${center(nTxt, w)}`, `  ${'-'.repeat(w)}`, `  ${center(dTxt, w)}`, ' ');
  out.push(...tsLine, g.form === 'zpk' ? `${kind} zero/pole/gain model.` : `${kind} transfer function.`);
  return out;
}

function ssBlock(name: string, rows: string[], cols: string[], M: number[][]): string[] {
  const cells = M.map((r) => r.map((x) => g4(Math.abs(x) < 1e-14 ? 0 : x)));
  const w = Math.max(...cols.map((c) => c.length), ...cells.flat().map((s) => s.length)) + 2;
  const rw = Math.max(...rows.map((r) => r.length)) + 3;
  const out = [`  ${name} = `, ' '.repeat(rw) + cols.map((c) => c.padStart(w)).join('')];
  rows.forEach((r, i) => out.push(`   ${r}`.padEnd(rw) + cells[i].map((s) => s.padStart(w)).join('')));
  return out;
}

export function ltiField(g: Lti, f: string): Value | null {
  switch (f) {
    case 'Numerator': case 'num': return cell(1, 1, [row(g.num)]);
    case 'Denominator': case 'den': return cell(1, 1, [row(g.den)]);
    case 'Ts': return num(g.Ts);
    case 'Variable': return str(g.v);
    case 'InputDelay': case 'OutputDelay': case 'IODelay': return num(0);
    case 'Z': return cell(1, 1, [rootsCol(zpkData(g).z)]);
    case 'P': return cell(1, 1, [rootsCol(zpkData(g).p)]);
    case 'K': return num(zpkData(g).k);
  }
  if (g.ss) {
    const { A, B, C, D } = g.ss;
    if (f === 'A') return rmMat(A);
    if (f === 'B') return rmMat(B.map((b) => [b]));
    if (f === 'C') return rmMat([C]);
    if (f === 'D') return num(D);
  }
  return null;
}
export function rootsCol(r: Roots): Value {
  const n = r.re.length;
  const out = { k: 'mat' as const, r: n, c: n ? 1 : 0, re: Float64Array.from(r.re), im: r.im.some((x) => x !== 0) ? Float64Array.from(r.im) : null, cls: 'double' as const };
  return out;
}
export function rmMat(A: number[][]): Value {
  const r = A.length, c = A[0]?.length ?? 0;
  const re = new Float64Array(r * c);
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) re[i + j * r] = A[i][j];
  return { k: 'mat', r, c, re, im: null, cls: 'double' };
}
export { fmtFixed };
