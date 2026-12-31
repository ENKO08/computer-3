// Turns what a student types in a quick-plot box into MATLAB code, explaining each change.
// MATLAB itself is strict (2*t, exp(-t), .* for arrays); the box accepts textbook habits and says
// what MATLAB needs, so the generated code always runs in real MATLAB.
import { lex } from '../engine/lexer';
import { MError } from '../engine/values';

export interface Tidy { code: string; notes: string[] }

const isLetter = (c: string) => /[A-Za-z_]/.test(c);
const isDigit = (c: string) => /[0-9]/.test(c);

/** add the multiplication signs MATLAB needs: 2t → 2*t, 3exp(-t) → 3*exp(-t), (s+1)(s+2) → (s+1)*(s+2) */
export function explicitTimes(src: string, vars: string[]): Tidy {
  let out = '';
  const notes = new Set<string>();
  let i = 0;
  const n = src.length;
  let prev: 'num' | 'id' | 'close' | 'other' = 'other';
  let prevId = '';
  while (i < n) {
    const c = src[i];
    if (c === "'" || c === '"') {
      // copy strings untouched
      let j = i + 1;
      while (j < n && src[j] !== c) j++;
      out += src.slice(i, j + 1);
      i = j + 1;
      prev = 'close';
      continue;
    }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1] ?? ''))) {
      let j = i;
      while (j < n && isDigit(src[j])) j++;
      if (src[j] === '.' && !'*/\\^\''.includes(src[j + 1] ?? '')) { j++; while (j < n && isDigit(src[j])) j++; }
      if ((src[j] === 'e' || src[j] === 'E') && (isDigit(src[j + 1] ?? '') || ((src[j + 1] === '+' || src[j + 1] === '-') && isDigit(src[j + 2] ?? '')))) { j += 2; while (j < n && isDigit(src[j])) j++; }
      if ((src[j] === 'i' || src[j] === 'j') && !/[A-Za-z0-9_]/.test(src[j + 1] ?? '')) j++;
      if (prev === 'close' || prev === 'id') { out += '*'; notes.add('times'); }
      out += src.slice(i, j);
      i = j;
      prev = 'num';
      continue;
    }
    if (isLetter(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      const word = src.slice(i, j);
      if (prev === 'num' || prev === 'close') { out += '*'; notes.add('times'); }
      else if (prev === 'id' && /\s$/.test(out) && vars.includes(prevId)) { out = out.replace(/\s+$/, '') + '*'; notes.add('times'); }
      out += word;
      i = j;
      prev = 'id';
      prevId = word;
      continue;
    }
    if (c === '(') {
      // t(t - 1) and s(s + 2) mean multiplication when t or s is the variable; f(t) stays a call
      if (prev === 'close' || prev === 'num' || (prev === 'id' && vars.includes(prevId))) { out += '*'; notes.add('times'); }
      out += c;
      i++;
      prev = 'other';
      continue;
    }
    if (c === ' ' || c === '\t') { out += c; i++; continue; }
    out += c;
    i++;
    prev = c === ')' || c === ']' ? 'close' : 'other';
  }
  return { code: out, notes: [...notes] };
}

/** element-wise operators, so the expression works on a whole time vector: * → .*, / → ./, ^ → .^ */
export function vectorize(src: string): string {
  let toks;
  try { toks = lex(src); } catch { return src; }
  let out = '';
  let at = 0;
  for (const t of toks) {
    if (t.t === 'op' && (t.v === '*' || t.v === '/' || t.v === '^')) {
      out += src.slice(at, t.pos) + '.' + t.v;
      at = t.end;
    }
  }
  return out + src.slice(at);
}

export interface FnBox { expr: string; notes: string[]; helpers: string[]; error?: string }

const HELPERS: Record<string, { code: string; note: string }> = {
  u: { code: 'u = @(t) double(t >= 0);', note: 'u(t) is the unit step (1 for t ≥ 0). MATLAB has no u; the code defines it.' },
  r: { code: 'r = @(t) t.*(t >= 0);', note: 'r(t) is the unit ramp, defined in the code.' },
  rect: { code: 'rect = @(t) double(abs(t) <= 0.5);', note: 'rect(t) is 1 for |t| ≤ 1/2; MATLAB’s own version is rectpuls(t).' },
  tri: { code: 'tri = @(t) max(1 - abs(t), 0);', note: 'tri(t) = 1 − |t| for |t| ≤ 1 (MATLAB’s tripuls(t, 2)).' },
  delta: { code: 'delta = @(n) double(n == 0);', note: 'delta[n] is the unit impulse, 1 only at n = 0.' },
};

/** tidy a function typed in a quick box into MATLAB for the given variable (t, n or s) */
export function tidyFunction(raw: string, v: string, discrete: boolean): FnBox {
  const notes: string[] = [];
  let s = raw.trim();
  if (!s) return { expr: '', notes, helpers: [], error: 'Type a function first.' };
  // x(t) = … typed in full
  s = s.replace(/^[A-Za-z]\w*\s*[\(\[]\s*[tnsz]\s*[\)\]]\s*=\s*/, '');
  if (/[\[\]]/.test(s)) {
    const t2 = s.replace(/([A-Za-z_]\w*)\s*\[([^\[\]]*)\]/g, '$1($2)');
    if (t2 !== s) { s = t2; notes.push('MATLAB writes x[n] as x(n): square brackets build arrays.'); }
  }
  if (/\be\s*\^/.test(s)) {
    s = s.replace(/\be\s*\^\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, 'exp($1)').replace(/\be\s*\^\s*(-?[\w.]+)/g, 'exp($1)');
    notes.push('MATLAB writes e^x as exp(x): it has no constant e.');
  }
  if (/\bln\s*\(/.test(s)) { s = s.replace(/\bln\s*\(/g, 'log('); notes.push('MATLAB writes ln(x) as log(x).'); }
  if (/\|/.test(s) && !/\|\|/.test(s) && (s.match(/\|/g) ?? []).length % 2 === 0) {
    s = s.replace(/\|([^|]+)\|/g, 'abs($1)');
    notes.push('MATLAB writes |x| as abs(x).');
  }
  const t = explicitTimes(s, [v]);
  if (t.notes.length) notes.push('MATLAB needs * for every product, as in 2*t; the code adds them.');
  s = t.code;
  try { lex(s); } catch (e) { return { expr: s, notes, helpers: [], error: e instanceof MError ? e.message : String(e) }; }
  const helpers: string[] = [];
  for (const [name, h] of Object.entries(HELPERS)) {
    if (new RegExp(`\\b${name}\\s*\\(`).test(s)) {
      if (name === 'delta' && !discrete) continue;
      helpers.push(h.code);
      notes.push(h.note);
    }
  }
  if (!discrete && /\bdelta\s*\(/.test(s)) return { expr: s, notes, helpers, error: 'An impulse δ(t) has no height to plot. Use a narrow pulse, or switch to discrete time for δ[n].' };
  const vec = vectorize(s);
  if (vec !== s && /[*/^]/.test(s)) notes.push('In MATLAB, t is a whole vector of times, so products use .*, ./ and .^ (element by element).');
  return { expr: vec, notes, helpers };
}

/** a step for a time axis: about 2000 points, on a round number */
export function niceDt(span: number): number {
  const raw = span / 2000;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 5]) if (m * p >= raw) return m * p;
  return 10 * p;
}
export function fmtNum(x: number): string {
  if (Number.isInteger(x)) return String(x);
  return String(Number(x.toPrecision(6)));
}
