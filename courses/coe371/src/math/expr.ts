/**
 * A small, safe arithmetic evaluator for typed answers and Routh coefficients.
 * Supports + − * / ^, parentheses, unary minus, implicit multiplication (3K, 2pi, 5(s)),
 * constants pi, e, and functions sqrt, ln, log, exp, sin, cos, tan, atan, abs.
 */
type Tok = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

function lex(src: string): Tok[] {
  const s = src.replace(/×/g, '*').replace(/−/g, '-').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/∞/g, 'inf');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i))!;
      out.push({ t: 'num', v: parseFloat(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[a-zA-Z_]/.test(c)) {
      const m = /^[a-zA-Z_][a-zA-Z_0-9]*/.exec(s.slice(i))!;
      out.push({ t: 'id', v: m[0] });
      i += m[0].length;
      continue;
    }
    if ('+-*/^()'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    if (c === '%') { out.push({ t: 'op', v: '*' }, { t: 'num', v: 0.01 }); i++; continue; }
    throw new Error(`Unexpected “${c}”`);
  }
  // implicit multiplication
  const res: Tok[] = [];
  for (let k = 0; k < out.length; k++) {
    const a = res[res.length - 1], b = out[k];
    const aEnds = a && (a.t === 'num' || (a.t === 'id' && !FUNCS[a.v]) || (a.t === 'op' && a.v === ')'));
    const bStarts = b.t === 'num' || b.t === 'id' || (b.t === 'op' && b.v === '(');
    if (aEnds && bStarts && !(a.t === 'id' && FUNCS[a.v])) res.push({ t: 'op', v: '*' });
    res.push(b);
  }
  return res;
}

const FUNCS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  atan: Math.atan, abs: Math.abs, acos: Math.acos, asin: Math.asin,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, inf: Infinity, infinity: Infinity };

export function evaluate(src: string, vars: Record<string, number> = {}): number {
  const toks = lex(src);
  let p = 0;
  const peek = () => toks[p];
  const eat = (v?: string) => {
    const t = toks[p++];
    if (!t || (v && !(t.t === 'op' && t.v === v))) throw new Error('Syntax error');
    return t;
  };
  const expr = (): number => {
    let v = term();
    while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = eat().v;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };
  const term = (): number => {
    let v = unary();
    while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
      const op = eat().v;
      const r = unary();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };
  const unary = (): number => {
    if (peek() && peek().t === 'op' && peek().v === '-') { eat(); return -unary(); }
    if (peek() && peek().t === 'op' && peek().v === '+') { eat(); return unary(); }
    return power();
  };
  const power = (): number => {
    const b = atom();
    if (peek() && peek().t === 'op' && peek().v === '^') { eat(); return Math.pow(b, unary()); }
    return b;
  };
  const atom = (): number => {
    const t = peek();
    if (!t) throw new Error('Unexpected end');
    if (t.t === 'num') { p++; return t.v as number; }
    if (t.t === 'id') {
      p++;
      const name = (t.v as string);
      const lower = name.toLowerCase();
      if (FUNCS[lower]) { eat('('); const a = expr(); eat(')'); return FUNCS[lower](a); }
      if (name in vars) return vars[name];
      if (lower in CONSTS) return CONSTS[lower];
      throw new Error(`Unknown name “${name}”`);
    }
    if (t.v === '(') { eat('('); const v = expr(); eat(')'); return v; }
    throw new Error('Syntax error');
  };
  const v = expr();
  if (p !== toks.length) throw new Error('Syntax error');
  return v;
}

export function tryEvaluate(src: string, vars: Record<string, number> = {}): number | null {
  try {
    const v = evaluate(src, vars);
    return Number.isNaN(v) ? null : v;
  } catch {
    return null;
  }
}

/** Parse a coefficient list such as "1, 3, 3, 1+K" into affine parts A + K·B. */
export function parseCoefficients(src: string): { A: number[]; B: number[]; hasK: boolean } | null {
  const parts = src.split(/[;,]|\s{2,}/).map((x) => x.trim()).filter(Boolean);
  const list = parts.length === 1 ? parts[0].split(/\s+/) : parts;
  if (!list.length) return null;
  const A: number[] = [], B: number[] = [];
  let hasK = false;
  for (const c of list) {
    const a = tryEvaluate(c, { K: 0, k: 0 });
    const b1 = tryEvaluate(c, { K: 1, k: 1 });
    const b2 = tryEvaluate(c, { K: 2, k: 2 });
    if (a === null || b1 === null || b2 === null) return null;
    if (Math.abs(b2 - 2 * b1 + a) > 1e-9 * Math.max(1, Math.abs(a))) return null; // not affine in K
    A.push(a);
    B.push(b1 - a);
    if (Math.abs(b1 - a) > 0) hasK = true;
  }
  return { A, B, hasK };
}

// ------------------------------------------------------------------------------------------------
// Symbolic answers: typed expressions such as "G1G2/(1+G1G2H)", "5/(s^2+2s+5)" or
// "1 - e^(-3t)(cos(4t) + 0.75 sin(4t))", checked by evaluating both sides at random points.
// ------------------------------------------------------------------------------------------------
const FUNC_LIST = Object.keys(FUNCS);
const CONST_LIST = ['pi', 'inf', 'e'];

/**
 * Normalise a typed expression for the evaluator: G_1 or G_{1} → G1, ·/× → *, braces → brackets,
 * and split runs of letters such as G1G2H1 or Kts into known names (G1*G2*H1, Kt*s).
 * Returns null when a run of letters cannot be split into known names.
 */
export function prepareExpr(src: string, vars: string[]): string | null {
  let s = src.replace(/[·⋅×]/g, '*').replace(/[−–]/g, '-').replace(/[{[]/g, '(').replace(/[}\]]/g, ')').replace(/π/g, 'pi');
  s = s.replace(/\\(left|right)/g, '').replace(/\\cdot/g, '*').replace(/\\frac\s*\(([^()]*)\)\s*\(([^()]*)\)/g, '(($1)/($2))').replace(/\\/g, '');
  s = s.replace(/_/g, '');
  const names = [
    ...FUNC_LIST.map((n) => ({ n, kind: 'fn' as const })),
    ...vars.map((n) => ({ n, kind: 'var' as const })),
    ...CONST_LIST.map((n) => ({ n, kind: 'const' as const })),
  ].sort((a, b) => b.n.length - a.n.length);
  let bad = false;
  s = s.replace(/[A-Za-z][A-Za-z0-9]*/g, (run) => {
    const pieces: string[] = [];
    let i = 0;
    while (i < run.length) {
      const rest = run.slice(i);
      const num = /^\d+/.exec(rest);
      if (num) { pieces.push(num[0]); i += num[0].length; continue; }
      // exact case first, then case-insensitive
      let hit = names.find((x) => rest.startsWith(x.n));
      if (!hit) hit = names.find((x) => rest.toLowerCase().startsWith(x.n.toLowerCase()));
      if (!hit) { bad = true; return run; }
      pieces.push(hit.n);
      i += hit.n.length;
    }
    return pieces.join('*').replace(new RegExp(`\\b(${FUNC_LIST.join('|')})\\*`, 'g'), '$1');
  });
  return bad ? null : s;
}

/** Small deterministic generator so that checks are repeatable. */
function lcg(seed: number) {
  let x = seed >>> 0 || 1;
  return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const DEFAULT_RANGE: Record<string, [number, number]> = { s: [0.35, 3.2], t: [0.05, 4] };

export interface ExprCheck { ok: boolean | null; detail?: string }

/**
 * Is the typed expression equal to the reference for all values of the variables?
 * tol is relative to max(1, |reference|). Returns ok = null when the typing cannot be read.
 */
export function exprEquivalent(
  typed: string,
  reference: string,
  vars: string[],
  opts: { tol?: number; ranges?: Record<string, [number, number]>; samples?: number } = {},
): ExprCheck {
  if (!typed.trim()) return { ok: null, detail: 'empty' };
  const a = prepareExpr(typed, vars);
  const b = prepareExpr(reference, vars);
  if (a === null) return { ok: null, detail: 'names' };
  if (b === null) return { ok: null, detail: 'reference' };
  const tol = opts.tol ?? 1e-6;
  const rnd = lcg(0x5eed + vars.length * 97 + reference.length);
  let used = 0;
  for (let k = 0; k < (opts.samples ?? 10) * 3 && used < (opts.samples ?? 10); k++) {
    const vals: Record<string, number> = {};
    for (const v of vars) {
      const [lo, hi] = opts.ranges?.[v] ?? DEFAULT_RANGE[v] ?? [0.4, 2.3];
      vals[v] = lo + (hi - lo) * rnd();
    }
    let ref: number, got: number;
    try { ref = evaluate(b, vals); } catch { return { ok: null, detail: 'reference' }; }
    if (!Number.isFinite(ref) || Math.abs(ref) > 1e7) continue;
    try { got = evaluate(a, vals); } catch (e) { return { ok: null, detail: (e as Error).message }; }
    used++;
    if (!Number.isFinite(got) || Math.abs(got - ref) > tol * Math.max(1, Math.abs(ref))) return { ok: false };
  }
  return used >= 3 ? { ok: true } : { ok: null, detail: 'samples' };
}

// ----- expression → TeX, for the live "we read this as" preview
type Node =
  | { k: 'num'; v: string }
  | { k: 'id'; v: string }
  | { k: 'fn'; f: string; a: Node }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: string; a: Node; b: Node };

function parseAST(src: string): Node {
  const toks = lex(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek() && peek().t === 'op' && peek().v === v;
  const eat = (v?: string) => {
    const t = toks[p++];
    if (!t || (v && !(t.t === 'op' && t.v === v))) throw new Error('Syntax error');
    return t;
  };
  const expr = (): Node => {
    let n = term();
    while (isOp('+') || isOp('-')) { const op = eat().v as string; n = { k: 'bin', op, a: n, b: term() }; }
    return n;
  };
  const term = (): Node => {
    let n = unary();
    while (isOp('*') || isOp('/')) { const op = eat().v as string; n = { k: 'bin', op, a: n, b: unary() }; }
    return n;
  };
  const unary = (): Node => {
    if (isOp('-')) { eat(); return { k: 'neg', a: unary() }; }
    if (isOp('+')) { eat(); return unary(); }
    return power();
  };
  const power = (): Node => {
    const b = atom();
    if (isOp('^')) { eat(); return { k: 'bin', op: '^', a: b, b: unary() }; }
    return b;
  };
  const atom = (): Node => {
    const t = peek();
    if (!t) throw new Error('Unexpected end');
    if (t.t === 'num') { p++; return { k: 'num', v: String(t.v) }; }
    if (t.t === 'id') {
      p++;
      const name = t.v as string;
      if (FUNCS[name.toLowerCase()]) { eat('('); const a = expr(); eat(')'); return { k: 'fn', f: name.toLowerCase(), a }; }
      return { k: 'id', v: name };
    }
    if (t.v === '(') { eat('('); const n = expr(); eat(')'); return n; }
    throw new Error('Syntax error');
  };
  const n = expr();
  if (p !== toks.length) throw new Error('Syntax error');
  return n;
}

const PREC: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
const prec = (n: Node) => (n.k === 'bin' ? PREC[n.op] : n.k === 'neg' ? 1.5 : 5);

function idTeX(v: string) {
  if (v === 'pi') return '\\pi';
  if (v === 'inf') return '\\infty';
  const m = /^([A-Za-z])([A-Za-z]?\d+|[a-z]+)$/.exec(v);
  if (m && v.length > 1) return `${m[1]}_{${m[2]}}`;
  return v;
}

function toTeX(n: Node): string {
  const wrap = (c: Node, min: number) => (prec(c) < min ? `\\left(${toTeX(c)}\\right)` : toTeX(c));
  switch (n.k) {
    case 'num': return n.v;
    case 'id': return idTeX(n.v);
    case 'neg': return `-${wrap(n.a, 2)}`;
    case 'fn':
      if (n.f === 'sqrt') return `\\sqrt{${toTeX(n.a)}}`;
      if (n.f === 'exp') return `e^{${toTeX(n.a)}}`;
      if (n.f === 'abs') return `\\left|${toTeX(n.a)}\\right|`;
      return `\\${n.f === 'ln' || n.f === 'log' || n.f === 'sin' || n.f === 'cos' || n.f === 'tan' ? n.f : `operatorname{${n.f}}`}\\left(${toTeX(n.a)}\\right)`;
    case 'bin': {
      if (n.op === '/') return `\\dfrac{${toTeX(n.a)}}{${toTeX(n.b)}}`;
      if (n.op === '^') return `${wrap(n.a, 5)}^{${toTeX(n.b)}}`;
      if (n.op === '*') {
        const l = n.a.k === 'neg' ? `-${wrap(n.a.a, 2)}` : wrap(n.a, 2), r = wrap(n.b, 2);
        const needDot = /\d$/.test(l) && /^[\d.]/.test(r);
        return `${l}${needDot ? '\\cdot ' : ' '}${r}`;
      }
      if (n.op === '-') return `${toTeX(n.a)}-${wrap(n.b, 2)}`;
      return `${toTeX(n.a)}+${toTeX(n.b)}`;
    }
  }
}

/** TeX for a typed expression, or null if it does not parse. */
export function exprToTeX(typed: string, vars: string[]): string | null {
  const s = prepareExpr(typed, vars);
  if (s === null || !s.trim()) return null;
  try { return toTeX(parseAST(s)); } catch { return null; }
}
