// The interpreter: runs statements, evaluates expressions, indexes and assigns like MATLAB.
import type { Expr, FuncDef, LValue, Sel, Stmt } from './ast';
import { parse, unparse } from './parser';
import {
  type Cell, type Fn, type Mat, type Struct, type Value, MAX_ELEMS, MError, bool, cell, className, cnum, copyMat,
  empty, err, mat, num, str, toMat, toStr, truthy,
} from './values';
import * as O from './ops';
import { setWarnHook } from './linalg';
import { DEFAULT_DISP, type DispOpts, cellBody, dims, fnText, matBody, structBody } from './format';
import { PlotState } from './plotting';
import { ltiBinop, ltiField, ltiLines, ltiNames, ltiUnary } from './lti';
import { symBinop, symText, symUnary } from './sym';

export type Builtin = (args: Value[], nargout: number, ip: Interp) => Value[];
export interface OutChunk { kind: 'out' | 'err' | 'warn' | 'hint'; text: string }

class BreakSignal { }
class ContinueSignal { }
class ReturnSignal { }

type IndexArg = Mat | 'all';
interface Frame { vars: Map<string, Value>; fn: string; nargin: number; nargout: number }

const BUILTINS = new Map<string, Builtin>();
export const registry = BUILTINS;
export function def(names: string | string[], f: Builtin) {
  for (const n of Array.isArray(names) ? names : [names]) BUILTINS.set(n, f);
}

/** reference counts on arrays, so a(k) = v can write in place when nothing else holds the array */
const refs = new WeakMap<object, number>();
function bind(v: Value): Value {
  if (v.k === 'mat' || v.k === 'cell') refs.set(v, (refs.get(v) ?? 0) + 1);
  return v;
}

const NOT_AVAILABLE: Record<string, string> = {
  surf: 'Surface plots', mesh: 'Mesh plots', plot3: '3-D plots', contour: 'Contour plots', simulink: 'Simulink',
  sisotool: 'The SISO design app', rltool: 'The root locus design app', controlSystemDesigner: 'The Control System Designer app',
  input: 'Keyboard input', keyboard: 'Debugging', imread: 'Reading image files', load: 'Loading files', save: 'Saving files',
  audioread: 'Reading audio files', sound: 'Playing sound', soundsc: 'Playing sound', xlsread: 'Reading spreadsheets', readtable: 'Reading files',
  rlocfind: 'Clicking on a root locus (rlocfind)', ginput: 'Clicking on a figure', uicontrol: 'App controls', animatedline: 'Animated lines',
  ode45: 'ODE solvers', ode23: 'ODE solvers', dsolve: 'Symbolic ODE solving', solve: 'Symbolic solving',
};

export class Interp {
  vars = new Map<string, Value>();
  frames: Frame[] = [];
  funcs = new Map<string, FuncDef>();
  out: OutChunk[] = [];
  outLen = 0;
  disp: DispOpts = { ...DEFAULT_DISP };
  plot = new PlotState();
  steps = 0;
  deadline = Infinity;
  line = 0;
  file = 'untitled';
  endCtx: { v: Value; k: number; n: number }[] = [];
  /** the time tic was called */
  ticAt = 0;
  rng: { next: () => number; reset: (seed: number) => void } | null = null;
  maxOut = 400_000;

  constructor() {
    setWarnHook((m) => this.warn(m));
  }

  // ---- output ----
  print(text: string, kind: OutChunk['kind'] = 'out') {
    if (this.outLen > this.maxOut) return;
    this.outLen += text.length;
    if (this.outLen > this.maxOut) text += '\n… (output truncated: the lab shows the first 400,000 characters)\n';
    const last = this.out[this.out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else this.out.push({ kind, text });
  }
  warn(msg: string) { this.print(`Warning: ${msg}\n`, 'warn'); }
  takeOutput(): OutChunk[] { const o = this.out; this.out = []; this.outLen = 0; return o; }

  // ---- variables ----
  get scope(): Map<string, Value> { return this.frames.length ? this.frames[this.frames.length - 1].vars : this.vars; }
  hasVar(n: string) { return this.scope.has(n); }
  getVar(n: string) { return this.scope.get(n); }
  setVar(n: string, v: Value) {
    if (v.k === 'lti' && n !== 'ans') ltiNames.set(v, n);
    this.scope.set(n, bind(v));
  }

  tick() {
    this.steps++;
    if ((this.steps & 1023) === 0 && Date.now() > this.deadline) {
      throw new MError('Execution stopped: the code ran for more than 8 seconds. Check for a loop that never ends, or make the loop shorter.');
    }
  }

  // ---- running code ----
  /** run a script; errors are printed, as MATLAB prints them, and returned */
  run(src: string, opts: { timeLimitMs?: number; asCommand?: boolean } = {}): MError | null {
    this.deadline = Date.now() + (opts.timeLimitMs ?? 8000);
    this.steps = 0;
    let prog;
    try {
      prog = parse(src);
    } catch (e) {
      if (e instanceof MError) { this.reportParse(e, src, !!opts.asCommand); return e; }
      throw e;
    }
    for (const [k, f] of prog.funcs) this.funcs.set(k, f);
    try {
      this.execBlock(prog.body);
    } catch (e) {
      if (e instanceof ReturnSignal) return null;
      if (e instanceof BreakSignal || e instanceof ContinueSignal) return null;
      const me = e instanceof MError ? e : new MError(e instanceof Error ? `Internal error: ${e.message}` : String(e));
      if (!(e instanceof MError) && e instanceof Error && e.stack) console.error(e);
      if (me.line == null) me.line = this.line;
      this.frames = [];
      this.endCtx = [];
      this.reportError(me, !!opts.asCommand);
      return me;
    }
    return null;
  }

  reportParse(e: MError, src: string, asCommand: boolean) {
    if (asCommand) {
      const lineText = src.split('\n')[(e.line ?? 1) - 1] ?? '';
      this.print(` ${lineText}\n ${' '.repeat(Math.max(0, (e.col ?? 1) - 1))}↑\n`, 'err');
      this.print(`Error: ${e.message}\n`, 'err');
    } else {
      this.print(`Error: File: ${this.file}.m Line: ${e.line} Column: ${e.col}\n${e.message}\n`, 'err');
    }
    if (e.hint) this.print(`${e.hint}\n`, 'hint');
  }
  reportError(e: MError, asCommand: boolean) {
    let t = '';
    if (e.fn) t += `Error using ${e.fn}\n`;
    t += e.message + '\n';
    if (!asCommand && e.line) t += `\nError in ${this.file} (line ${e.line})\n`;
    this.print(t, 'err');
    if (e.hint) this.print(`${e.hint}\n`, 'hint');
  }

  execBlock(body: Stmt[]) {
    for (const s of body) this.exec(s);
  }

  exec(s: Stmt) {
    if (!this.frames.length) this.line = s.line;
    this.tick();
    switch (s.t) {
      case 'expr': {
        const e = s.e;
        if (e.t === 'id' && this.hasVar(e.name)) {
          if (s.print) this.show(e.name, this.getVar(e.name)!);
          return;
        }
        const vals = this.evalOut(e, 0);
        if (vals.length) {
          this.setVar('ans', vals[0]);
          if (s.print) this.show('ans', vals[0]);
        }
        return;
      }
      case 'assign': {
        if (s.lhs.length === 1) {
          const v = this.evalSingle(s.rhs);
          this.assign(s.lhs[0], v);
          if (s.print && s.lhs[0].name !== '~') this.show(s.lhs[0].name, this.getVar(s.lhs[0].name)!);
          return;
        }
        const vals = this.evalOut(s.rhs, s.lhs.length);
        if (vals.length < s.lhs.length) {
          const need = s.lhs.reduce((k, l, i) => (l.name !== '~' ? i + 1 : k), 0);
          if (vals.length < need) err(vals.length === 0 ? 'Too many output arguments.' : 'Insufficient number of outputs from right hand side of equal sign to satisfy assignment.');
        }
        s.lhs.forEach((l, i) => { if (l.name !== '~' && i < vals.length) this.assign(l, vals[i]); });
        if (s.print) for (const l of s.lhs) if (l.name !== '~' && this.hasVar(l.name)) this.show(l.name, this.getVar(l.name)!);
        return;
      }
      case 'if':
        for (const c of s.clauses) {
          if (this.cond(c.cond, 'if')) { this.execBlock(c.body); return; }
        }
        if (s.other) this.execBlock(s.other);
        return;
      case 'for': return this.execFor(s);
      case 'while':
        while (this.cond(s.cond, 'while')) {
          this.tick();
          try { this.execBlock(s.body); } catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) continue;
            throw e;
          }
        }
        return;
      case 'switch': {
        const v = this.evalSingle(s.e);
        for (const c of s.cases) {
          const cv = this.evalSingle(c.val);
          if (this.caseMatch(v, cv)) { this.execBlock(c.body); return; }
        }
        if (s.other) this.execBlock(s.other);
        return;
      }
      case 'try':
        try { this.execBlock(s.body); } catch (e) {
          if (!(e instanceof MError)) throw e;
          if (s.id) {
            const st: Struct = { k: 'struct', f: new Map<string, Value>([['message', str(e.message)], ['identifier', str('')], ['stack', { k: 'struct', f: new Map() }]]) };
            this.setVar(s.id, st);
          }
          this.execBlock(s.handler);
        }
        return;
      case 'break': throw new BreakSignal();
      case 'continue': throw new ContinueSignal();
      case 'return': throw new ReturnSignal();
      case 'global': return;
      case 'cmd': {
        const f = BUILTINS.get(s.name);
        if (!f) err(`Unrecognized function or variable '${s.name}'.`);
        const vals = this.callBuiltin(s.name, f!, s.args.map((a) => str(a)), 0);
        if (vals.length) { this.setVar('ans', vals[0]); if (s.print) this.show('ans', vals[0]); }
        return;
      }
    }
  }

  cond(e: Expr, what: string): boolean {
    const v = this.evalSingle(e);
    if (v.k === 'sym') err(`Conditional expressions with symbolic variables are not supported. Use double() or isAlways().`);
    if (v.k !== 'mat') err(`The ${what} condition must be numeric or logical, not a ${className(v)}.`);
    return truthy(v);
  }

  execFor(s: Extract<Stmt, { t: 'for' }>) {
    const run = (v: Value): boolean => {
      this.setVar(s.v.name, v);
      try { this.execBlock(s.body); } catch (e) {
        if (e instanceof BreakSignal) return false;
        if (e instanceof ContinueSignal) return true;
        throw e;
      }
      return true;
    };
    if (s.iter.t === 'range') {
      // loop over a range without building the array
      const a = this.scalar(s.iter.a), st = s.iter.s ? this.scalar(s.iter.s) : 1, b = this.scalar(s.iter.b);
      const n = rangeCount(a, st, b);
      for (let k = 0; k < n; k++) {
        this.tick();
        const x = k === n - 1 && Math.abs(a + k * st - b) < 1e-10 * Math.max(1, Math.abs(b)) ? b : a + k * st;
        if (!run(num(x))) break;
      }
      return;
    }
    const v = this.evalSingle(s.iter);
    if (v.k === 'mat') {
      for (let j = 0; j < v.c; j++) {
        this.tick();
        const colv = mat(v.r, 1, v.re.slice(j * v.r, (j + 1) * v.r), v.im ? v.im.slice(j * v.r, (j + 1) * v.r) : null, v.cls);
        if (!run(colv)) break;
      }
    } else if (v.k === 'cell') {
      for (let j = 0; j < v.c; j++) {
        this.tick();
        if (!run(cell(v.r, 1, v.v.slice(j * v.r, (j + 1) * v.r)))) break;
      }
    } else {
      run(v);
    }
  }

  caseMatch(v: Value, c: Value): boolean {
    if (c.k === 'cell') return c.v.some((x) => this.caseMatch(v, x));
    if (v.k === 'mat' && c.k === 'mat') {
      if (v.cls === 'char' || c.cls === 'char') return v.cls === c.cls && toStr(v) === toStr(c);
      if (c.r * c.c !== 1 || v.r * v.c !== 1) return false;
      return v.re[0] === c.re[0];
    }
    return false;
  }

  scalar(e: Expr): number {
    const v = toMat(this.evalSingle(e));
    if (v.r * v.c === 0) return NaN;
    return v.re[0];
  }

  // ---- display ----
  show(name: string, v: Value) {
    const o = this.disp;
    const gap = o.compact ? '' : '\n';
    let t = '';
    switch (v.k) {
      case 'mat': {
        if (v.cls === 'logical' && v.r * v.c > 0) {
          t = `${name} =\n${gap}  ${v.r * v.c === 1 ? 'logical' : `${dims(v.r, v.c)} logical array`}\n${gap}${matBody(v, o).join('\n')}\n`;
        } else t = `${name} =\n${gap}${matBody(v, o).join('\n')}\n`;
        break;
      }
      case 'cell':
        t = v.r * v.c === 0 ? `${name} =\n${gap}  ${dims(v.r, v.c)} empty cell array\n` : `${name} =\n${gap}  ${dims(v.r, v.c)} cell array\n${gap}${cellBody(v, o).join('\n')}\n`;
        break;
      case 'struct':
        t = `${name} = \n${gap}  struct with fields:\n${gap}${structBody(v, o).join('\n')}\n`;
        break;
      case 'fn':
        t = `${name} =\n${gap}  function_handle with value:\n${gap}    ${fnText(v)}\n`;
        break;
      case 'lti':
        t = `${name} =\n${ltiLines(v, o).join('\n')}\n`;
        break;
      case 'sym':
        t = `${name} =\n${o.compact ? '' : ' \n'}${symText(v.e)}\n${o.compact ? '' : ' '}`;
        break;
      case 'gfx':
        t = `${name} = \n${gap}  ${v.kind === 'line' ? 'Line' : v.kind === 'axes' ? 'Axes' : 'Figure'} with properties:\n${gap}${this.plot.describe(v).join('\n')}\n`;
        break;
    }
    this.print(t + gap);
  }

  // ---- expressions ----
  evalSingle(e: Expr): Value {
    switch (e.t) {
      case 'num': return e.imag ? cnum(0, e.v) : num(e.v);
      case 'str': return str(e.v, e.dq);
      case 'id': {
        const v = this.getVar(e.name);
        if (v) return v;
        const r = this.call(e.name, [], 1, e);
        if (!r.length) err('Too many output arguments.', e.name);
        return r[0];
      }
      case 'paren': return this.evalSingle(e.e);
      case 'end': {
        const c = this.endCtx[this.endCtx.length - 1];
        if (!c) return err("The 'end' operator must be used within an array index expression.");
        const [r, cc] = c.v.k === 'mat' || c.v.k === 'cell' ? [c.v.r, c.v.c] : [1, 1];
        return num(c.n === 1 ? r * cc : c.k === 0 ? r : c.k === 1 ? cc : 1);
      }
      case 'colon': return str(':');
      case 'bin': {
        if (e.op === '&&' || e.op === '||') {
          const a = this.logicalScalar(this.evalSingle(e.a), e.op);
          if (e.op === '&&' ? !a : a) return bool(a);
          return bool(this.logicalScalar(this.evalSingle(e.b), e.op));
        }
        const a = this.evalSingle(e.a);
        const b = this.evalSingle(e.b);
        return this.binop(e.op, a, b);
      }
      case 'un': {
        const a = this.evalSingle(e.a);
        if (a.k === 'lti') return ltiUnary(e.op, a);
        if (a.k === 'sym') return symUnary(e.op, a);
        const m = this.operand(a, e.op);
        return e.op === '-' ? O.neg(m) : e.op === '+' ? O.uplus(m) : O.not(m);
      }
      case 'post': {
        const a = this.evalSingle(e.a);
        if (a.k === 'sym' || a.k === 'lti') return a;
        if (a.k === 'cell') { const out = cell(a.c, a.r); for (let i = 0; i < a.r; i++) for (let j = 0; j < a.c; j++) out.v[j + i * a.c] = a.v[i + j * a.r]; return out; }
        return O.transpose(this.operand(a, e.op), e.op === "'");
      }
      case 'range': {
        const a = this.rangeEnd(this.evalSingle(e.a)), s = e.s ? this.rangeEnd(this.evalSingle(e.s)) : 1, b = this.rangeEnd(this.evalSingle(e.b));
        return colon(a, s, b);
      }
      case 'index': {
        const r = this.evalIndex(e, 1);
        if (!r.length) {
          const fname = e.obj.t === 'id' ? e.obj.name : undefined;
          err(e.kind === '{}' ? 'Brace indexing produced no results.' : 'Too many output arguments.', fname);
        }
        return r[0];
      }
      case 'field': {
        const obj = this.evalSingle(e.obj);
        return this.getField(obj, e.name ?? toStr(this.evalSingle(e.dyn!)));
      }
      case 'matrix': return this.evalMatrix(e);
      case 'anon': return this.makeAnon(e);
      case 'handle': return { k: 'fn', name: e.name, text: '@' + e.name };
    }
  }

  rangeEnd(v: Value): number {
    if (v.k === 'sym') err('Colon operands must be numbers. Use a numeric range such as 0:0.01:5.');
    const m = toMat(v, 'colon');
    if (m.r * m.c === 0) return NaN;
    return m.re[0];
  }

  logicalScalar(v: Value, op: string): boolean {
    if (v.k !== 'mat' || v.r * v.c !== 1) err(`Operands to the ${op} and ${op === '||' ? '&&' : '||'} operators must be convertible to logical scalar values. Use the ${op === '||' ? '|' : '&'} operator for arrays.`);
    return truthy(v);
  }

  operand(v: Value, op: string): Mat {
    if (v.k === 'mat') return v;
    const opName = op;
    const e = new MError(`Operator '${opName}' is not supported for operands of type '${className(v)}'.`);
    if (v.k === 'fn') e.hint = `A function handle is not a value. Call it to get values: for f = @(t) …, write f(t).`;
    throw e;
  }

  binop(op: string, a: Value, b: Value): Value {
    if (a.k === 'lti' || b.k === 'lti') return ltiBinop(op, a, b);
    if (a.k === 'sym' || b.k === 'sym') return symBinop(op, a, b);
    if (a.k === 'cell' && b.k === 'cell' && (op === '==' || op === '~=')) err(`Operator '${op}' is not supported for operands of type 'cell'.`);
    const A = this.operand(a, op), B = this.operand(b, op);
    switch (op) {
      case '+': return O.plus(A, B);
      case '-': return O.minus(A, B);
      case '.*': return O.times(A, B);
      case './': return O.rdivide(A, B);
      case '.\\': return O.ldivide(A, B);
      case '.^': return O.power(A, B);
      case '*': return O.mtimes(A, B);
      case '/': return O.mrdivide(A, B);
      case '\\': return O.mldivide(A, B);
      case '^': return O.mpower(A, B);
      case '<': return O.lt(A, B);
      case '<=': return O.le(A, B);
      case '>': return O.gt(A, B);
      case '>=': return O.ge(A, B);
      case '==': return O.eq(A, B);
      case '~=': return O.ne(A, B);
      case '&': return O.and(A, B);
      case '|': return O.or(A, B);
    }
    return err(`Unknown operator '${op}'.`);
  }

  evalMatrix(e: Extract<Expr, { t: 'matrix' }>): Value {
    const rows: Value[][] = [];
    for (const r of e.rows) {
      const vals: Value[] = [];
      for (const x of r) vals.push(...this.evalOut(x, 1, true));
      rows.push(vals);
    }
    if (e.cell) {
      // a cell literal: each element becomes a cell, a cell element is concatenated as cells
      const rowCells = rows.map((vals) => hcat(vals.map((v) => (v.k === 'cell' ? v : cell(1, 1, [v])))) as Cell);
      return vcat(rowCells);
    }
    return vcat(rows.map((vals) => hcat(vals)));
  }

  makeAnon(e: Extract<Expr, { t: 'anon' }>): Fn {
    const cap = new Map<string, Value>();
    const params = new Set(e.params);
    walkIds(e.body, (name) => {
      if (!params.has(name) && !cap.has(name)) {
        const v = this.getVar(name);
        if (v) cap.set(name, bind(v));
      }
    });
    return { k: 'fn', params: e.params, body: e.body, cap, text: `@(${e.params.join(',')})${unparse(e.body)}` };
  }

  /** values of an expression where MATLAB allows several (calls, c{:}) */
  evalOut(e: Expr, nargout: number, csList = false): Value[] {
    if (e.t === 'index') return this.evalIndex(e, nargout, csList);
    if (e.t === 'id' && !this.hasVar(e.name)) return this.call(e.name, [], nargout, e);
    return [this.evalSingle(e)];
  }

  evalIndex(e: Extract<Expr, { t: 'index' }>, nargout: number, csList = false): Value[] {
    const obj = e.obj;
    if (obj.t === 'id' && !this.hasVar(obj.name)) {
      if (e.kind === '{}') return err(`Unrecognized function or variable '${obj.name}'.`);
      const args = this.evalArgs(e.args);
      return this.call(obj.name, args, nargout, obj);
    }
    const v = obj.t === 'id' ? this.getVar(obj.name)! : this.evalSingle(obj);
    return this.indexValue(v, e.kind, e.args, nargout, csList, obj.t === 'id' ? obj.name : undefined);
  }

  evalArgs(args: Expr[]): Value[] {
    const out: Value[] = [];
    for (const a of args) {
      if (a.t === 'colon') out.push(str(':'));
      else if (a.t === 'index' && a.kind === '{}') out.push(...this.evalOut(a, 1, true));
      else out.push(this.evalSingle(a));
    }
    return out;
  }

  indexArgs(v: Value, args: Expr[]): IndexArg[] {
    return args.map((a, k) => {
      if (a.t === 'colon') return 'all';
      this.endCtx.push({ v, k, n: args.length });
      try {
        const x = this.evalSingle(a);
        if (x.k === 'mat' && x.cls === 'char' && x.r * x.c === 1 && x.re[0] === 58) return 'all';
        if (x.k !== 'mat') err(`Unable to use a value of type ${className(x)} as an index.`);
        return x as Mat;
      } finally { this.endCtx.pop(); }
    });
  }

  indexValue(v: Value, kind: '()' | '{}', argE: Expr[], nargout: number, csList: boolean, name?: string): Value[] {
    if (v.k === 'fn') return this.callFn(v, this.evalArgs(argE), nargout);
    if (kind === '{}') {
      if (v.k !== 'cell') {
        const e = new MError(`Brace indexing is not supported for variables of this type.`);
        e.hint = name ? `${name} is a ${className(v)}; use ${name}(…) to index it.` : undefined;
        throw e;
      }
      const sub = indexCell(v, this.indexArgs(v, argE));
      if (!csList && sub.v.length > 1 && nargout <= 1) return [sub.v[0]];
      return sub.v;
    }
    switch (v.k) {
      case 'mat': return [indexMat(v, this.indexArgs(v, argE))];
      case 'cell': return [indexCell(v, this.indexArgs(v, argE))];
      case 'struct': case 'lti': case 'gfx': {
        const idx = this.indexArgs(v, argE);
        if (idx.every((x) => x === 'all' || (x.r * x.c === 1 && x.re[0] === 1))) return [v];
        return err('Index exceeds the number of array elements. Index must not exceed 1.');
      }
      case 'sym': {
        const e = new MError('Index exceeds the number of array elements. Index must not exceed 1.');
        e.hint = `To evaluate a symbolic expression at a value, use subs: subs(${name ?? 'f'}, t, 2). To plot it, use fplot(${name ?? 'f'}, [0 5]).`;
        throw e;
      }
    }
    return err('This value cannot be indexed.');
  }

  getField(obj: Value, f: string): Value {
    if (obj.k === 'struct') {
      const v = obj.f.get(f);
      if (!v) err(`Unrecognized field name "${f}".`);
      return v!;
    }
    if (obj.k === 'gfx') return this.plot.getProp(obj, f);
    if (obj.k === 'lti') {
      const lf = ltiField(obj, f);
      if (lf) return lf;
    }
    return err('Dot indexing is not supported for variables of this type.');
  }

  // ---- calls ----
  call(name: string, args: Value[], nargout: number, at?: { line: number; col: number }): Value[] {
    const user = this.funcs.get(name);
    if (user) return this.callUser(user, args, nargout);
    const f = BUILTINS.get(name);
    if (f) return this.callBuiltin(name, f, args, nargout);
    const e = new MError(`Unrecognized function or variable '${name}'.`);
    if (NOT_AVAILABLE[name]) e.hint = `${NOT_AVAILABLE[name]} ${NOT_AVAILABLE[name].endsWith('s') && !NOT_AVAILABLE[name].endsWith('ss') ? 'are' : 'is'} not available in this browser lab. Run that part in MATLAB itself.`;
    else {
      const near = closest(name, [...BUILTINS.keys(), ...this.scope.keys(), ...this.funcs.keys()]);
      if (near) e.hint = `Did you mean ${near}?`;
      else if (name.length === 1 && 'stnzwx'.includes(name)) e.hint = `Define ${name} first, for example ${name === 'n' ? 'n = -5:20;' : name === 's' ? "s = tf('s');" : name === 'z' ? "z = tf('z', 0.1);" : `${name} = 0:0.01:5;`}`;
    }
    void at;
    throw e;
  }

  callBuiltin(name: string, f: Builtin, args: Value[], nargout: number): Value[] {
    try {
      return f(args, nargout, this);
    } catch (e) {
      if (e instanceof MError && e.fn === undefined && !e.parse) e.fn = name;
      throw e;
    }
  }

  callUser(fd: FuncDef, args: Value[], nargout: number): Value[] {
    if (args.length > fd.params.length && fd.params[fd.params.length - 1] !== 'varargin') err('Too many input arguments.', fd.name);
    if (nargout > Math.max(1, fd.outs.length) && fd.outs[fd.outs.length - 1] !== 'varargout') err('Too many output arguments.', fd.name);
    if (this.frames.length > 200) err('Maximum recursion limit of 200 reached.');
    const vars = new Map<string, Value>();
    fd.params.forEach((p, i) => {
      if (p === 'varargin') vars.set(p, cell(1, Math.max(0, args.length - i), args.slice(i)));
      else if (i < args.length && p !== '~') vars.set(p, bind(args[i]));
    });
    this.frames.push({ vars, fn: fd.name, nargin: args.length, nargout });
    try {
      this.execBlock(fd.body);
    } catch (e) {
      if (!(e instanceof ReturnSignal)) {
        if (e instanceof MError && e.fn === undefined && !e.parse) e.fn = fd.name;
        this.frames.pop();
        throw e;
      }
    }
    this.frames.pop();
    const outs: Value[] = [];
    const want = Math.max(1, nargout);
    for (let k = 0; k < fd.outs.length && outs.length < want; k++) {
      const o = fd.outs[k];
      if (o === 'varargout') { const vo = vars.get(o); if (vo && vo.k === 'cell') outs.push(...vo.v); continue; }
      const v = vars.get(o);
      if (!v) {
        if (k === 0 && nargout === 0) break;
        err(`Output argument "${o}" (and possibly others) not assigned a value in the execution with "${fd.name}" function.`, fd.name);
      }
      outs.push(v!);
    }
    return outs;
  }

  callFn(fn: Fn, args: Value[], nargout: number): Value[] {
    if (fn.name) return this.call(fn.name, args, nargout);
    const params = fn.params!;
    if (args.length > params.length) err('Too many input arguments.');
    const vars = new Map<string, Value>(fn.cap);
    params.forEach((p, i) => { if (i < args.length && p !== '~') vars.set(p, bind(args[i])); });
    if (this.frames.length > 200) err('Maximum recursion limit of 200 reached.');
    this.frames.push({ vars, fn: 'anonymous', nargin: args.length, nargout });
    try {
      const body = fn.body!;
      for (const p of params) if (!vars.has(p) && usesId(body, p)) err(`Not enough input arguments.`);
      return this.evalOut(body, nargout === 0 ? 1 : nargout);
    } finally {
      this.frames.pop();
    }
  }

  /** call a function value with numeric arguments and return one value (used by fplot, integral, …) */
  apply(fn: Value, args: Value[]): Value {
    if (fn.k !== 'fn') return err('Expected a function handle, such as @(t) exp(-t).');
    const r = this.callFn(fn, args, 1);
    if (!r.length) err('The function returned no value.');
    return r[0];
  }

  // ---- assignment ----
  assign(lv: LValue, v: Value) {
    if (lv.name === '~') return;
    if (!lv.sels.length) {
      if (v.k === 'mat' && v.r * v.c > MAX_ELEMS) err('Array too large.');
      this.setVar(lv.name, v);
      return;
    }
    const cur = this.getVar(lv.name);
    const nv = this.assignPath(cur, lv.sels, v, lv.name);
    this.setVar(lv.name, nv);
  }

  assignPath(cur: Value | undefined, sels: Sel[], v: Value, name: string): Value {
    const [s, ...rest] = sels;
    if (s.kind === '.') {
      const fname = s.name ?? toStr(this.evalSingle(s.dyn!));
      let st: Struct;
      if (!cur || (cur.k === 'mat' && cur.r * cur.c === 0)) st = { k: 'struct', f: new Map() };
      else if (cur.k === 'struct') st = { k: 'struct', f: new Map(cur.f) };
      else if (cur.k === 'gfx') { this.plot.setProp(cur, fname, v); return cur; }
      else return err('Unable to perform assignment because dot indexing is not supported for variables of this type.');
      st.f.set(fname, rest.length ? this.assignPath(st.f.get(fname), rest, v, name) : bind(v));
      return st;
    }
    if (s.kind === '{}') {
      let c: Cell;
      if (!cur || (cur.k === 'mat' && cur.r * cur.c === 0)) c = cell(0, 0, []);
      else if (cur.k === 'cell') c = cur;
      else return err('Unable to perform assignment because brace indexing is not supported for variables of this type.');
      const idx = this.indexArgs(c, s.args);
      if (rest.length) {
        const inner = indexCell(c, idx);
        if (inner.v.length !== 1) err('Expected one output from a curly brace or dot indexing expression, but there were ' + inner.v.length + ' results.');
        return assignCell(c, idx, cell(1, 1, [this.assignPath(inner.v[0], rest, v, name)]), refs.get(c) ?? 0);
      }
      return assignCell(c, idx, cell(1, 1, [bind(v)]), refs.get(c) ?? 0);
    }
    // ( )
    if (rest.length) {
      if (cur && cur.k === 'struct') return this.assignPath(cur, rest, v, name);
      return err('Assignment of the form x(…).f or x(…){…} is not supported in this lab.');
    }
    if (cur && cur.k === 'cell') {
      const idx = this.indexArgs(cur, s.args);
      if (v.k === 'mat' && v.r * v.c === 0 && v.cls === 'double') return deleteCell(cur, idx);
      if (v.k !== 'cell') {
        const e = new MError(`Conversion to cell from ${className(v)} is not possible.`);
        e.hint = `Use braces to put a value in a cell: ${name}{…} = value.`;
        throw e;
      }
      return assignCell(cur, idx, v, refs.get(cur) ?? 0);
    }
    if (v.k === 'cell' && (!cur || (cur.k === 'mat' && cur.r * cur.c === 0))) {
      return assignCell(cell(0, 0, []), this.indexArgs(cell(0, 0, []), s.args), v, 0);
    }
    if (cur && cur.k !== 'mat') {
      if (cur.k === 'lti' || cur.k === 'sym' || cur.k === 'fn') {
        // MATLAB would make an array of these; the lab keeps one value per variable
        return err(`Indexed assignment into a ${className(cur)} is not supported in this lab. Use separate variable names, such as G1 and G2.`);
      }
      return err(`Unable to perform assignment with a value of type ${className(cur)}.`);
    }
    if (v.k !== 'mat') {
      if (v.k === 'sym') return err('Unable to put a symbolic expression into a numeric array. Use double() first, or keep it in its own variable.');
      return err(`Unable to perform assignment because the value on the right is a ${className(v)}, which cannot go into a numeric array.`);
    }
    const base = cur ?? mat(0, 0);
    const idx = this.indexArgs(base, s.args);
    if (v.r * v.c === 0 && v.cls !== 'char' && cur) return deleteMat(base, idx);
    return assignMat(base, idx, v, refs.get(base) ?? 0);
  }
}

// ---------------------------------------------------------------------------
// helpers on arrays

export function rangeCount(a: number, s: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(s) || !Number.isFinite(b) || s === 0 || (s > 0 && a > b) || (s < 0 && a < b)) return 0;
  const n = Math.floor((b - a) / s + 1e-10) + 1;
  if (n > MAX_ELEMS) err(`The range has ${n.toLocaleString('en')} elements, more than this lab allows. Use a larger step.`, 'colon');
  return n;
}

export function colon(a: number, s: number, b: number): Mat {
  const n = rangeCount(a, s, b);
  const out = mat(1, n);
  const exactEnd = n > 0 && Math.abs(a + (n - 1) * s - b) <= 1e-10 * Math.max(Math.abs(a), Math.abs(b), Math.abs(s));
  for (let k = 0; k < n; k++) out.re[k] = exactEnd && k >= n / 2 ? b - (n - 1 - k) * s : a + k * s;
  return out;
}

function positions(I: IndexArg, limit: number, pos: string, grow: boolean): number[] {
  if (I === 'all') return Array.from({ length: limit }, (_, k) => k);
  const out: number[] = [];
  const n = I.r * I.c;
  if (I.cls === 'logical') {
    if (n > limit && !grow) {
      for (let k = limit; k < n; k++) if (I.re[k]) err(`The logical indices${pos} contain a true value outside of the array bounds.`);
    }
    for (let k = 0; k < n; k++) if (I.re[k]) out.push(k);
    return out;
  }
  for (let k = 0; k < n; k++) {
    const x = I.re[k];
    if (!(x >= 1) || Math.floor(x) !== x || (I.im && I.im[k] !== 0)) {
      const e = new MError(`Array indices must be positive integers or logical values.`);
      if (x === 0) e.hint = 'MATLAB counts from 1: the first element is x(1), not x(0).';
      else if (Number.isFinite(x) && Math.floor(x) !== x) e.hint = `The index ${x} is not a whole number. To pick a time value, index by position, for example x(round(t0/dt) + 1), or use interp1.`;
      throw e;
    }
    if (!grow && x > limit) {
      if (pos) err(`Index in position ${pos.trim().replace(/[^0-9]/g, '')} exceeds array bounds. Index must not exceed ${limit}.`);
      err(`Index exceeds the number of array elements. Index must not exceed ${limit}.`);
    }
    out.push(x - 1);
  }
  return out;
}

function trailingOnes(idx: IndexArg[], n: number) {
  for (let k = n; k < idx.length; k++) {
    const x = idx[k];
    if (x !== 'all' && !(x.r * x.c === 1 && x.re[0] === 1)) err(`Index in position ${k + 1} exceeds array bounds. Index must not exceed 1.`);
  }
}

export function indexMat(m: Mat, idx: IndexArg[]): Mat {
  if (idx.length === 0) return m;
  if (idx.length === 1) {
    const I = idx[0];
    const total = m.r * m.c;
    const p = positions(I, total, '', false);
    let r: number, c: number;
    if (I === 'all') { r = total; c = 1; }
    else {
      const isLog = I.cls === 'logical';
      const ir = isLog ? (I.r === 1 ? 1 : p.length) : I.r;
      const ic = isLog ? (I.r === 1 ? p.length : 1) : I.c;
      const idxVec = ir === 1 || ic === 1;
      if ((m.r === 1 || m.c === 1) && total !== 1 && idxVec) {
        if (m.r === 1) { r = 1; c = p.length; } else { r = p.length; c = 1; }
      } else if (isLog && !(m.r === 1 || m.c === 1)) { r = p.length; c = 1; }
      else { r = ir; c = ic; }
    }
    const out = mat(r, c, undefined, null, m.cls);
    if (m.im) out.im = new Float64Array(r * c);
    for (let k = 0; k < p.length; k++) {
      out.re[k] = m.re[p[k]];
      if (m.im) out.im![k] = m.im[p[k]];
    }
    if (m.dq) out.dq = true;
    return out.im ? tidyIm(out) : out;
  }
  trailingOnes(idx, 2);
  const rows = positions(idx[0], m.r, ' 1', false);
  const cols = positions(idx[1], m.c, ' 2', false);
  const out = mat(rows.length, cols.length, undefined, null, m.cls);
  if (m.im) out.im = new Float64Array(rows.length * cols.length);
  for (let j = 0; j < cols.length; j++) for (let i = 0; i < rows.length; i++) {
    out.re[i + j * rows.length] = m.re[rows[i] + cols[j] * m.r];
    if (m.im) out.im![i + j * rows.length] = m.im[rows[i] + cols[j] * m.r];
  }
  return out.im ? tidyIm(out) : out;
}
function tidyIm(m: Mat): Mat {
  for (let k = 0; k < m.im!.length; k++) if (m.im![k] !== 0) return m;
  m.im = null;
  return m;
}

function resultClass(base: Mat, v: Mat): Mat['cls'] {
  if (base.r * base.c === 0) return v.cls;
  if (base.cls === v.cls) return base.cls;
  if (base.cls === 'logical') return 'double';
  return base.cls;
}

function grown(m: Mat, r: number, c: number, cls: Mat['cls'], complex: boolean): Mat {
  if (r * c > MAX_ELEMS) err('Array too large for this lab.');
  const out = mat(r, c, undefined, null, cls);
  if (complex || m.im) out.im = new Float64Array(r * c);
  for (let j = 0; j < m.c; j++) for (let i = 0; i < m.r; i++) {
    out.re[i + j * r] = m.re[i + j * m.r];
    if (m.im) out.im![i + j * r] = m.im[i + j * m.r];
  }
  return out;
}

export function assignMat(base: Mat, idx: IndexArg[], v: Mat, refCount: number): Mat {
  const cls = resultClass(base, v);
  const vn = v.r * v.c;
  if (idx.length === 1) {
    const I = idx[0];
    const total = base.r * base.c;
    const p = positions(I, total, '', true);
    if (vn !== 1 && vn !== p.length) {
      const e = new MError('Unable to perform assignment because the left and right sides have a different number of elements.');
      e.hint = `The left side has ${p.length} element${p.length === 1 ? '' : 's'}, the right side has ${vn}.`;
      throw e;
    }
    const maxP = p.length ? Math.max(...p) + 1 : 0;
    let m = base;
    if (maxP > total) {
      if (base.r === 0 && base.c === 0) m = grown(base, 1, maxP, cls, !!v.im);
      else if (base.r === 1) m = grown(base, 1, maxP, cls, !!v.im);
      else if (base.c === 1) m = grown(base, maxP, 1, cls, !!v.im);
      else err('Attempt to grow array along ambiguous dimension.');
    } else if (refCount > 1 || m.cls !== cls || (v.im && !m.im)) {
      m = copyMat(m);
      m.cls = cls;
      if (v.im && !m.im) m.im = new Float64Array(m.re.length);
    }
    for (let k = 0; k < p.length; k++) {
      const src = vn === 1 ? 0 : k;
      m.re[p[k]] = v.re[src];
      if (m.im) m.im[p[k]] = v.im ? v.im[src] : 0;
    }
    return m.im ? tidyIm(m) : m;
  }
  trailingOnes(idx, 2);
  let rows = positions(idx[0], base.r, ' 1', true);
  let cols = positions(idx[1], base.c, ' 2', true);
  // x(:, k) = v on an empty x takes its size from v
  if (idx[0] === 'all' && base.r === 0 && base.c === 0) rows = Array.from({ length: vn === 1 ? 1 : v.r * v.c / Math.max(1, cols.length) }, (_, k) => k);
  if (idx[1] === 'all' && base.r === 0 && base.c === 0) cols = Array.from({ length: vn === 1 ? 1 : v.r * v.c / Math.max(1, rows.length) }, (_, k) => k);
  const cnt = rows.length * cols.length;
  if (vn !== 1 && vn !== cnt) {
    const e = new MError(`Unable to perform assignment because the size of the left side is ${rows.length}-by-${cols.length} and the size of the right side is ${v.r}-by-${v.c}.`);
    throw e;
  }
  const R = Math.max(base.r, rows.length ? Math.max(...rows) + 1 : 0);
  const C = Math.max(base.c, cols.length ? Math.max(...cols) + 1 : 0);
  let m = base;
  if (R !== base.r || C !== base.c) m = grown(base, R, C, cls, !!v.im);
  else if (refCount > 1 || m.cls !== cls || (v.im && !m.im)) {
    m = copyMat(m);
    m.cls = cls;
    if (v.im && !m.im) m.im = new Float64Array(m.re.length);
  }
  let k = 0;
  for (let j = 0; j < cols.length; j++) for (let i = 0; i < rows.length; i++) {
    const src = vn === 1 ? 0 : k++;
    const at = rows[i] + cols[j] * m.r;
    m.re[at] = v.re[src];
    if (m.im) m.im[at] = v.im ? v.im[src] : 0;
  }
  return m.im ? tidyIm(m) : m;
}

export function deleteMat(m: Mat, idx: IndexArg[]): Mat {
  if (idx.length === 1) {
    const del = new Set(positions(idx[0], m.r * m.c, '', false));
    const keep: number[] = [];
    for (let k = 0; k < m.r * m.c; k++) if (!del.has(k)) keep.push(k);
    const out = m.c === 1 && m.r !== 1 ? mat(keep.length, 1, undefined, null, m.cls) : mat(keep.length ? 1 : (idx[0] === 'all' ? 0 : 1), keep.length, undefined, null, m.cls);
    if (m.im) out.im = new Float64Array(keep.length);
    keep.forEach((src, k) => { out.re[k] = m.re[src]; if (m.im) out.im![k] = m.im[src]; });
    return out;
  }
  trailingOnes(idx, 2);
  if (idx[0] !== 'all' && idx[1] !== 'all') {
    const all0 = positions(idx[0], m.r, ' 1', false).length === m.r;
    const all1 = positions(idx[1], m.c, ' 2', false).length === m.c;
    if (!all0 && !all1) err('A null assignment can have only one non-colon index.');
    if (all0) return deleteMat(m, ['all', idx[1]]);
    return deleteMat(m, [idx[0], 'all']);
  }
  if (idx[0] === 'all' && idx[1] === 'all') return mat(0, m.c, undefined, null, m.cls);
  if (idx[0] === 'all') {
    const del = new Set(positions(idx[1], m.c, ' 2', false));
    const keep = Array.from({ length: m.c }, (_, j) => j).filter((j) => !del.has(j));
    return indexMat(m, ['all', mat(1, keep.length, Float64Array.from(keep, (j) => j + 1))]);
  }
  const del = new Set(positions(idx[0], m.r, ' 1', false));
  const keep = Array.from({ length: m.r }, (_, i) => i).filter((i) => !del.has(i));
  return indexMat(m, [mat(1, keep.length, Float64Array.from(keep, (i) => i + 1)), 'all']);
}

export function indexCell(c: Cell, idx: IndexArg[]): Cell {
  // index a cell through a shadow array of positions
  const shadow = mat(c.r, c.c, Float64Array.from({ length: c.r * c.c }, (_, k) => k));
  const p = indexMat(shadow, idx);
  return cell(p.r, p.c, Array.from(p.re, (k) => c.v[k]));
}
export function assignCell(c: Cell, idx: IndexArg[], v: Cell, refCount: number): Cell {
  const shadow = mat(c.r, c.c, Float64Array.from({ length: c.r * c.c }, (_, k) => k + 1));
  const marker = mat(v.r, v.c, Float64Array.from({ length: v.r * v.c }, (_, k) => -(k + 1)));
  const p = assignMat(shadow, idx, marker, 2);
  const out = cell(p.r, p.c, Array.from(p.re, (x) => (x > 0 ? c.v[x - 1] : x < 0 ? v.v[-x - 1] : empty())));
  void refCount;
  return out;
}
function deleteCell(c: Cell, idx: IndexArg[]): Cell {
  const shadow = mat(c.r, c.c, Float64Array.from({ length: c.r * c.c }, (_, k) => k));
  const p = deleteMat(shadow, idx);
  return cell(p.r, p.c, Array.from(p.re, (k) => c.v[k]));
}

/** horizontal concatenation, [a, b] */
export function hcat(vals: Value[]): Value {
  const vs = vals.filter((v) => !(v.k === 'mat' && v.r * v.c === 0 && !(v.cls === 'char' && vals.every((x) => x.k === 'mat' && x.cls === 'char'))));
  if (!vs.length) {
    const ch = vals.find((v) => v.k === 'mat' && v.cls === 'char');
    return ch ? str('') : vals.find((v) => v.k === 'cell') ?? empty();
  }
  if (vs.length === 1) return vs[0];
  if (vs.some((v) => v.k === 'cell')) {
    const cs = vs.map((v) => (v.k === 'cell' ? v : cell(1, 1, [v])));
    const r = cs[0].r;
    if (cs.some((c) => c.r !== r)) err('Dimensions of arrays being concatenated are not consistent.');
    const out: Value[] = [];
    for (const c of cs) out.push(...c.v);
    // column-major: cells side by side keep their columns in order
    return cell(r, out.length / Math.max(1, r), reorderCols(cs));
  }
  if (vs.some((v) => v.k === 'lti')) return err('Concatenating models ([G1, G2]) is not supported in this lab. Keep them in separate variables.');
  if (vs.some((v) => v.k === 'sym')) return err('Arrays of symbolic expressions are not supported in this lab. Keep each expression in its own variable.');
  if (vs.some((v) => v.k !== 'mat')) {
    const bad = vs.find((v) => v.k !== 'mat')!;
    return err(`Concatenating a ${className(bad)} with other values is not supported.`);
  }
  const ms = vs as Mat[];
  const r = ms[0].r;
  for (const m of ms) if (m.r !== r) {
    const e = new MError('Dimensions of arrays being concatenated are not consistent.');
    e.hint = `Side by side ([a, b]) needs the same number of rows; here they have ${ms.map((x) => x.r).join(' and ')}.`;
    throw e;
  }
  const c = ms.reduce((s, m) => s + m.c, 0);
  const cls: Mat['cls'] = ms.some((m) => m.cls === 'char') ? 'char' : ms.every((m) => m.cls === 'logical') ? 'logical' : 'double';
  const out = mat(r, c, undefined, null, cls);
  const cx = ms.some((m) => m.im);
  if (cx) out.im = new Float64Array(r * c);
  let off = 0;
  for (const m of ms) {
    out.re.set(m.re, off);
    if (cx && m.im) out.im!.set(m.im, off);
    off += m.re.length;
  }
  if (ms.every((m) => m.dq)) out.dq = true;
  return out;
}
function reorderCols(cs: Cell[]): Value[] {
  const out: Value[] = [];
  for (const c of cs) out.push(...c.v);
  return out;
}

/** vertical concatenation, [a; b] */
export function vcat(vals: Value[]): Value {
  const vs = vals.filter((v) => !(v.k === 'mat' && v.r * v.c === 0));
  if (!vs.length) return vals.find((v) => v.k === 'cell') ?? (vals.find((v) => v.k === 'mat' && v.cls === 'char') ? str('') : empty());
  if (vs.length === 1) return vs[0];
  if (vs.some((v) => v.k === 'cell')) {
    const cs = vs.map((v) => (v.k === 'cell' ? v : cell(1, 1, [v])));
    const c = cs[0].c;
    if (cs.some((x) => x.c !== c)) err('Dimensions of arrays being concatenated are not consistent.');
    const r = cs.reduce((s, x) => s + x.r, 0);
    const out = cell(r, c);
    let off = 0;
    for (const x of cs) {
      for (let i = 0; i < x.r; i++) for (let j = 0; j < c; j++) out.v[off + i + j * r] = x.v[i + j * x.r];
      off += x.r;
    }
    return out;
  }
  if (vs.some((v) => v.k !== 'mat')) {
    const bad = vs.find((v) => v.k !== 'mat')!;
    return err(bad.k === 'lti' ? 'Concatenating models is not supported in this lab.' : `Concatenating a ${className(bad)} with other values is not supported.`);
  }
  const ms = vs as Mat[];
  const c = ms[0].c;
  for (const m of ms) if (m.c !== c) {
    const e = new MError('Dimensions of arrays being concatenated are not consistent.');
    e.hint = `Stacked rows ([a; b]) need the same number of columns; here they have ${ms.map((x) => x.c).join(' and ')}.`;
    throw e;
  }
  const r = ms.reduce((s, m) => s + m.r, 0);
  const cls: Mat['cls'] = ms.some((m) => m.cls === 'char') ? 'char' : ms.every((m) => m.cls === 'logical') ? 'logical' : 'double';
  const out = mat(r, c, undefined, null, cls);
  const cx = ms.some((m) => m.im);
  if (cx) out.im = new Float64Array(r * c);
  let off = 0;
  for (const m of ms) {
    for (let i = 0; i < m.r; i++) for (let j = 0; j < c; j++) {
      out.re[off + i + j * r] = m.re[i + j * m.r];
      if (cx && m.im) out.im![off + i + j * r] = m.im[i + j * m.r];
    }
    off += m.r;
  }
  return out;
}

function walkIds(e: Expr, f: (name: string) => void) {
  switch (e.t) {
    case 'id': f(e.name); return;
    case 'bin': walkIds(e.a, f); walkIds(e.b, f); return;
    case 'un': case 'post': walkIds(e.a, f); return;
    case 'paren': walkIds(e.e, f); return;
    case 'range': walkIds(e.a, f); if (e.s) walkIds(e.s, f); walkIds(e.b, f); return;
    case 'index': walkIds(e.obj, f); e.args.forEach((a) => walkIds(a, f)); return;
    case 'field': walkIds(e.obj, f); if (e.dyn) walkIds(e.dyn, f); return;
    case 'matrix': e.rows.forEach((r) => r.forEach((x) => walkIds(x, f))); return;
    case 'anon': {
      const inner = new Set(e.params);
      walkIds(e.body, (n) => { if (!inner.has(n)) f(n); });
      return;
    }
    default: return;
  }
}
function usesId(e: Expr, name: string): boolean {
  let used = false;
  walkIds(e, (n) => { if (n === name) used = true; });
  return used;
}

function closest(name: string, pool: string[]): string | null {
  const lower = name.toLowerCase();
  let best: string | null = null, bd = Infinity;
  for (const p of pool) {
    if (p === name) continue;
    if (p.toLowerCase() === lower) return p;
    const d = lev(lower, p.toLowerCase());
    if (d < bd) { bd = d; best = p; }
  }
  return best && bd <= Math.max(1, Math.floor(name.length / 4)) ? best : null;
}
function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

