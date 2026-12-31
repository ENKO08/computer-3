// Recursive-descent parser for the MATLAB subset, with MATLAB's operator precedence:
//   ||  <  &&  <  |  <  &  <  comparisons  <  :  <  + -  <  * / \ .* ./ .\  <  unary + - ~  <  ^ .^  <  ' .'
import { lex, type Tok } from './lexer';
import type { Expr, FuncDef, LValue, Program, Sel, Stmt } from './ast';
import { MError } from './values';

const MISSING_OP = 'Invalid expression. Check for missing multiplication operator, missing or unbalanced delimiters, or other syntax error. To construct matrices, use brackets instead of parentheses.';

export function parse(src: string): Program {
  return new Parser(src).program();
}

/** parse a single expression, e.g. the body typed in a quick-plot box */
export function parseExpression(src: string): Expr {
  const p = new Parser(src);
  p.skipSeps();
  const e = p.expr();
  p.skipSeps();
  if (p.peek().t !== 'eof') p.fail(MISSING_OP, p.peek());
  return e;
}

class Parser {
  toks: Tok[];
  p = 0;
  constructor(public src: string) {
    this.toks = lex(src);
  }

  peek(k = 0): Tok { return this.toks[Math.min(this.p + k, this.toks.length - 1)]; }
  next(): Tok { return this.toks[this.p++]; }
  isOp(v: string, k = 0) { const t = this.peek(k); return t.t === 'op' && t.v === v; }
  isKw(v: string) { const t = this.peek(); return t.t === 'kw' && t.v === v; }
  fail(msg: string, t: Tok = this.peek()): never {
    const e = new MError(msg);
    e.parse = true;
    e.line = t.line;
    e.col = t.col;
    throw e;
  }
  expectOp(v: string, msg?: string) {
    if (!this.isOp(v)) this.fail(msg ?? (v === ')' || v === ']' || v === '}'
      ? 'Invalid expression. When calling a function or indexing a variable, use parentheses. Otherwise, check for mismatched delimiters.'
      : `Invalid expression: expected '${v}'.`));
    return this.next();
  }
  skipSeps() {
    while (['nl', 'semi', 'comma'].includes(this.peek().t)) this.p++;
  }

  program(): Program {
    const body: Stmt[] = [];
    const funcs = new Map<string, FuncDef>();
    for (;;) {
      this.skipSeps();
      const t = this.peek();
      if (t.t === 'eof') break;
      if (t.t === 'kw' && t.v === 'function') {
        const f = this.func();
        if (funcs.has(f.name)) this.fail(`Function '${f.name}' is defined more than once.`, t);
        funcs.set(f.name, f);
        continue;
      }
      if (funcs.size) this.fail('Function definitions in a script must appear at the end of the file. Move all statements after the function definitions to before the first local function definition.', t);
      body.push(this.stmt());
    }
    return { body, funcs };
  }

  /** statements up to one of the given keywords (not consumed) */
  block(stop: string[], opener: Tok): Stmt[] {
    const out: Stmt[] = [];
    for (;;) {
      this.skipSeps();
      const t = this.peek();
      if (t.t === 'eof') this.fail(`At least one END is missing: the '${opener.v}' statement on line ${opener.line} does not have a matching END.`, opener);
      if (t.t === 'kw' && stop.includes(t.v)) return out;
      if (t.t === 'kw' && t.v === 'function') this.fail(`Function definitions cannot go inside a '${opener.v}' block.`, t);
      out.push(this.stmt());
    }
  }

  /** what ends a statement: ; hides the result */
  endStmt(): boolean {
    const t = this.peek();
    if (t.t === 'semi') { this.p++; return false; }
    if (t.t === 'comma' || t.t === 'nl') { this.p++; return true; }
    if (t.t === 'eof') return true;
    if (t.t === 'kw' && ['end', 'else', 'elseif', 'case', 'otherwise', 'catch', 'function'].includes(t.v)) return true;
    if (t.t === 'op' && t.v === '=') {
      return this.fail("Incorrect use of '=' operator. To assign a value to a variable, use '='. To compare values for equality, use '=='.", t);
    }
    return this.fail(MISSING_OP, t);
  }

  stmt(): Stmt {
    const t = this.peek();
    const line = t.line;
    if (t.t === 'kw') {
      switch (t.v) {
        case 'if': return this.ifStmt();
        case 'for': return this.forStmt();
        case 'while': {
          this.next();
          const cond = this.expr();
          const body = this.block(['end'], t);
          this.next();
          return { t: 'while', cond, body, line };
        }
        case 'switch': return this.switchStmt();
        case 'try': return this.tryStmt();
        case 'break': case 'continue': case 'return':
          this.next();
          this.endStmt();
          return { t: t.v, line } as Stmt;
        case 'global': case 'persistent': {
          this.next();
          const names: string[] = [];
          while (this.peek().t === 'id') names.push(this.next().v);
          this.endStmt();
          return { t: 'global', names, line };
        }
        default:
          return this.fail(`Illegal use of reserved keyword "${t.v}".`, t);
      }
    }
    if (t.t === 'cmd') {
      this.next();
      return { t: 'cmd', name: t.v, args: t.args ?? [], print: this.endStmt(), line };
    }
    if (t.t === 'op' && t.v === '[' && this.isMultiAssign()) {
      this.next();
      const lhs: LValue[] = [];
      for (;;) {
        if (this.isOp(']')) { this.next(); break; }
        if (this.peek().t === 'comma') { this.next(); continue; }
        if (this.isOp('~')) { this.next(); lhs.push({ name: '~', sels: [] }); continue; }
        lhs.push(this.toLValue(this.postfix(), this.peek()));
      }
      const eq = this.expectOp('=');
      if (!lhs.length) this.fail('The expression to the left of the equal sign is not a valid target for an assignment.', eq);
      const rhs = this.expr();
      return { t: 'assign', lhs, rhs, print: this.endStmt(), line };
    }
    const e = this.expr();
    if (this.isOp('=')) {
      const eq = this.next();
      const lhs = this.toLValue(e, eq);
      const rhs = this.expr();
      return { t: 'assign', lhs: [lhs], rhs, print: this.endStmt(), line };
    }
    return { t: 'expr', e, print: this.endStmt(), line };
  }

  isMultiAssign(): boolean {
    let depth = 0;
    for (let k = this.p; k < this.toks.length; k++) {
      const t = this.toks[k];
      if (t.t === 'op' && (t.v === '[' || t.v === '(' || t.v === '{')) depth++;
      else if (t.t === 'op' && (t.v === ']' || t.v === ')' || t.v === '}')) {
        depth--;
        if (depth === 0) { const a = this.toks[k + 1]; return !!a && a.t === 'op' && a.v === '='; }
      } else if (t.t === 'nl' || t.t === 'eof') return false;
    }
    return false;
  }

  toLValue(e: Expr, at: Tok): LValue {
    const sels: Sel[] = [];
    let cur = e;
    for (;;) {
      if (cur.t === 'index') { sels.unshift({ kind: cur.kind, args: cur.args }); cur = cur.obj; }
      else if (cur.t === 'field') { sels.unshift({ kind: '.', name: cur.name, dyn: cur.dyn }); cur = cur.obj; }
      else break;
    }
    if (cur.t !== 'id') this.fail('The expression to the left of the equal sign is not a valid target for an assignment.', at);
    return { name: cur.name, sels };
  }

  ifStmt(): Stmt {
    const open = this.next();
    const clauses: { cond: Expr; body: Stmt[] }[] = [];
    let cond = this.expr();
    let body = this.block(['elseif', 'else', 'end'], open);
    clauses.push({ cond, body });
    let other: Stmt[] | null = null;
    for (;;) {
      const k = this.next();
      if (k.v === 'elseif') {
        cond = this.expr();
        body = this.block(['elseif', 'else', 'end'], open);
        clauses.push({ cond, body });
      } else if (k.v === 'else') {
        other = this.block(['end'], open);
        this.next();
        break;
      } else break;
    }
    return { t: 'if', clauses, other, line: open.line };
  }

  forStmt(): Stmt {
    const open = this.next();
    const paren = this.isOp('(') && this.peek(1).t === 'id' && this.peek(2).t === 'op' && this.peek(2).v === '=';
    if (paren) this.next();
    const vt = this.peek();
    if (vt.t !== 'id') this.fail('A FOR loop needs a variable: for k = 1:10', vt);
    this.next();
    this.expectOp('=', 'A FOR loop needs a variable and the values it takes: for k = 1:10');
    const iter = this.expr();
    if (paren) this.expectOp(')');
    const body = this.block(['end'], open);
    this.next();
    return { t: 'for', v: { name: vt.v, sels: [] }, iter, body, line: open.line };
  }

  switchStmt(): Stmt {
    const open = this.next();
    const e = this.expr();
    const cases: { val: Expr; body: Stmt[] }[] = [];
    let other: Stmt[] | null = null;
    this.skipSeps();
    for (;;) {
      this.skipSeps();
      const k = this.peek();
      if (k.t === 'kw' && k.v === 'case') {
        this.next();
        const val = this.expr();
        cases.push({ val, body: this.block(['case', 'otherwise', 'end'], open) });
      } else if (k.t === 'kw' && k.v === 'otherwise') {
        this.next();
        other = this.block(['case', 'otherwise', 'end'], open);
      } else if (k.t === 'kw' && k.v === 'end') { this.next(); break; }
      else if (k.t === 'eof') this.fail(`At least one END is missing: the 'switch' statement on line ${open.line} does not have a matching END.`, open);
      else this.fail('A SWITCH block holds CASE and OTHERWISE sections only.', k);
    }
    return { t: 'switch', e, cases, other, line: open.line };
  }

  tryStmt(): Stmt {
    const open = this.next();
    const body = this.block(['catch', 'end'], open);
    let id: string | null = null;
    let handler: Stmt[] = [];
    const k = this.next();
    if (k.v === 'catch') {
      const t = this.peek();
      if (t.t === 'id' && t.line === k.line) { id = t.v; this.next(); }
      handler = this.block(['end'], open);
      this.next();
    }
    return { t: 'try', body, id, handler, line: open.line };
  }

  func(): FuncDef {
    const open = this.next();
    let outs: string[] = [];
    let name: string;
    if (this.isOp('[')) {
      this.next();
      while (!this.isOp(']')) {
        const t = this.next();
        if (t.t === 'id') outs.push(t.v);
        else if (t.t !== 'comma') this.fail('Function outputs are written as [a, b] = name(...).', t);
      }
      this.next();
      this.expectOp('=');
      name = this.ident();
    } else {
      const first = this.ident();
      if (this.isOp('=')) { this.next(); outs = [first]; name = this.ident(); }
      else name = first;
    }
    const params: string[] = [];
    if (this.isOp('(')) {
      this.next();
      while (!this.isOp(')')) {
        const t = this.next();
        if (t.t === 'id') params.push(t.v);
        else if (t.t === 'op' && t.v === '~') params.push('~');
        else if (t.t !== 'comma') this.fail('Function inputs are written as name(a, b).', t);
      }
      this.next();
    }
    const body: Stmt[] = [];
    for (;;) {
      this.skipSeps();
      const t = this.peek();
      if (t.t === 'eof') break;
      if (t.t === 'kw' && t.v === 'function') break;
      if (t.t === 'kw' && t.v === 'end') { this.next(); break; }
      body.push(this.stmt());
    }
    return { name, params, outs, body, line: open.line };
  }

  ident(): string {
    const t = this.next();
    if (t.t !== 'id') this.fail('Expected a name here.', t);
    return t.v;
  }

  // ---- expressions ----
  expr(): Expr { return this.orOr(); }

  binary(next: () => Expr, ops: string[]): Expr {
    let l = next();
    for (;;) {
      const t = this.peek();
      if (t.t === 'op' && ops.includes(t.v)) {
        this.next();
        if (this.startsNothing()) this.fail('Invalid expression. Check for missing or extra characters.', this.peek());
        l = { t: 'bin', op: t.v, a: l, b: next(), line: t.line, col: t.col };
      } else return l;
    }
  }
  /** after a binary operator, is the expression missing? */
  startsNothing(): boolean {
    const t = this.peek();
    return t.t === 'eof' || t.t === 'nl' || t.t === 'semi' || t.t === 'comma' || (t.t === 'op' && [')', ']', '}', '='].includes(t.v));
  }
  orOr = (): Expr => this.binary(this.andAnd, ['||']);
  andAnd = (): Expr => this.binary(this.or, ['&&']);
  or = (): Expr => this.binary(this.and, ['|']);
  and = (): Expr => this.binary(this.cmp, ['&']);
  cmp = (): Expr => this.binary(this.range, ['<', '<=', '>', '>=', '==', '~=']);
  range = (): Expr => {
    const a = this.add();
    if (!this.isOp(':') || this.colonEnds(1)) return a;
    this.next();
    const b = this.add();
    if (this.isOp(':') && !this.colonEnds(1)) {
      this.next();
      const c = this.add();
      return { t: 'range', a, s: b, b: c };
    }
    return { t: 'range', a, s: null, b };
  };
  /** a ':' followed directly by a closer or separator is the "all" colon, not a range */
  colonEnds(k: number): boolean {
    const t = this.peek(k);
    return t.t === 'comma' || t.t === 'eof' || (t.t === 'op' && (t.v === ')' || t.v === '}'));
  }
  add = (): Expr => this.binary(this.mul, ['+', '-']);
  mul = (): Expr => this.binary(this.unary, ['*', '/', '\\', '.*', './', '.\\']);
  unary = (): Expr => {
    const t = this.peek();
    if (t.t === 'op' && (t.v === '-' || t.v === '+' || t.v === '~')) {
      this.next();
      return { t: 'un', op: t.v, a: this.unary() };
    }
    return this.power();
  };
  power(): Expr {
    let base = this.postfix();
    for (;;) {
      const t = this.peek();
      if (t.t === 'op' && (t.v === '^' || t.v === '.^')) {
        this.next();
        if (this.startsNothing()) this.fail('Invalid expression. Check for missing or extra characters.', this.peek());
        base = { t: 'bin', op: t.v, a: base, b: this.powerOperand(), line: t.line, col: t.col };
      } else return base;
    }
  }
  powerOperand(): Expr {
    const t = this.peek();
    if (t.t === 'op' && (t.v === '-' || t.v === '+' || t.v === '~')) {
      this.next();
      return { t: 'un', op: t.v, a: this.powerOperand() };
    }
    return this.postfix();
  }
  postfix(): Expr {
    let e = this.primary();
    for (;;) {
      const t = this.peek();
      if (t.t !== 'op') return e;
      if (t.v === '(' || t.v === '{') {
        this.next();
        const args = this.args(t.v === '(' ? ')' : '}');
        e = { t: 'index', obj: e, kind: t.v === '(' ? '()' : '{}', args, line: t.line, col: t.col };
      } else if (t.v === '.' && this.peek(1).t === 'id' && !this.peek(1).sp) {
        this.next();
        e = { t: 'field', obj: e, name: this.next().v, dyn: null };
      } else if (t.v === '.' && this.isOp('(', 1)) {
        this.next();
        this.next();
        const d = this.expr();
        this.expectOp(')');
        e = { t: 'field', obj: e, name: null, dyn: d };
      } else if (t.v === "'" || t.v === ".'") {
        this.next();
        e = { t: 'post', op: t.v, a: e };
      } else return e;
    }
  }
  args(close: string): Expr[] {
    const out: Expr[] = [];
    if (this.isOp(close)) { this.next(); return out; }
    for (;;) {
      if (this.isOp(':') && this.colonEnds(1)) { this.next(); out.push({ t: 'colon' }); }
      else if (close === ')' && this.peek().t === 'id' && this.isOp('=', 1)) {
        // Name=Value arguments, as in plot(t, y, LineWidth=2)
        out.push({ t: 'str', v: this.next().v, dq: false });
        this.next();
        out.push(this.expr());
      } else out.push(this.expr());
      const t = this.peek();
      if (t.t === 'comma') { this.next(); continue; }
      if (t.t === 'op' && t.v === close) { this.next(); return out; }
      this.fail(t.t === 'op' && t.v === '='
        ? "Incorrect use of '=' operator. To assign a value to a variable, use '='. To compare values for equality, use '=='."
        : MISSING_OP, t);
    }
  }
  primary(): Expr {
    const t = this.next();
    switch (t.t) {
      case 'num': return { t: 'num', v: t.n!, imag: !!t.imag };
      case 'str': return { t: 'str', v: t.v, dq: !!t.dq };
      case 'id': return { t: 'id', name: t.v, line: t.line, col: t.col };
      case 'endval': return { t: 'end' };
      case 'op':
        if (t.v === '(') {
          if (this.isOp(')')) this.fail('Invalid expression. Check for missing or extra characters.', this.peek());
          const e = this.expr();
          this.expectOp(')');
          return { t: 'paren', e };
        }
        if (t.v === '[' || t.v === '{') return this.matrix(t.v === '[' ? ']' : '}');
        if (t.v === '@') {
          if (this.isOp('(')) {
            this.next();
            const params: string[] = [];
            while (!this.isOp(')')) {
              const a = this.next();
              if (a.t === 'id') params.push(a.v);
              else if (a.t === 'op' && a.v === '~') params.push('~');
              else if (a.t !== 'comma') this.fail('Anonymous function inputs are written as @(x, y) ...', a);
            }
            this.next();
            if (this.startsNothing()) this.fail('Invalid expression: the anonymous function has no body. Write it as @(t) expression.', this.peek());
            const body = this.expr();
            const last = this.toks[this.p - 1];
            return { t: 'anon', params, body, text: this.src.slice(t.pos, last.end) };
          }
          const nm = this.peek();
          if (nm.t === 'id') { this.next(); return { t: 'handle', name: nm.v }; }
          return this.fail("Invalid use of '@'. Write a function handle as @sin or @(t) expression.", t);
        }
        if (t.v === ':') return { t: 'colon' };
        return this.fail(t.v === ')' || t.v === ']' || t.v === '}'
          ? 'Invalid expression. When calling a function or indexing a variable, use parentheses. Otherwise, check for mismatched delimiters.'
          : t.v === '='
            ? "Incorrect use of '=' operator. To assign a value to a variable, use '='. To compare values for equality, use '=='."
            : 'Invalid use of operator.', t);
      case 'kw':
        return this.fail(`Illegal use of reserved keyword "${t.v}".`, t);
      default:
        return this.fail('Invalid expression. Check for missing or extra characters.', t);
    }
  }
  matrix(close: string): Expr {
    const rows: Expr[][] = [];
    let cur: Expr[] = [];
    for (;;) {
      const t = this.peek();
      if (t.t === 'op' && t.v === close) { this.next(); break; }
      if (t.t === 'semi') { this.next(); if (cur.length) rows.push(cur); cur = []; continue; }
      if (t.t === 'comma') { this.next(); continue; }
      if (t.t === 'eof') this.fail(`Invalid expression: a '${close === ']' ? '[' : '{'}' is never closed.`, t);
      cur.push(this.expr());
      const a = this.peek();
      if (!(a.t === 'comma' || a.t === 'semi' || (a.t === 'op' && a.v === close))) {
        this.fail(a.t === 'op' && a.v === '='
          ? "Incorrect use of '=' operator. To assign a value to a variable, use '='. To compare values for equality, use '=='."
          : MISSING_OP, a);
      }
    }
    if (cur.length) rows.push(cur);
    return { t: 'matrix', rows, cell: close === '}' };
  }
}

// ---- turning a tree back into MATLAB text (how MATLAB shows anonymous functions) ----
const PREC: Record<string, number> = {
  '||': 1, '&&': 2, '|': 3, '&': 4, '<': 5, '<=': 5, '>': 5, '>=': 5, '==': 5, '~=': 5,
  ':': 6, '+': 7, '-': 7, '*': 8, '/': 8, '\\': 8, '.*': 8, './': 8, '.\\': 8, '^': 10, '.^': 10,
};
export function unparse(e: Expr): string {
  switch (e.t) {
    case 'num': return fmtNum(e.v) + (e.imag ? 'i' : '');
    case 'str': return e.dq ? `"${e.v.replace(/"/g, '""')}"` : `'${e.v.replace(/'/g, "''")}'`;
    case 'id': return e.name;
    case 'end': return 'end';
    case 'colon': return ':';
    case 'paren': return `(${unparse(e.e)})`;
    case 'bin': {
      const p = PREC[e.op];
      const a = e.a.t === 'bin' && PREC[e.a.op] < p ? `(${unparse(e.a)})` : unparse(e.a);
      const b = e.b.t === 'bin' && PREC[e.b.op] <= p ? `(${unparse(e.b)})` : unparse(e.b);
      return a + e.op + b;
    }
    case 'un': return e.op + (e.a.t === 'bin' && PREC[e.a.op] < 9 ? `(${unparse(e.a)})` : unparse(e.a));
    case 'post': return unparse(e.a) + e.op;
    case 'range': return unparse(e.a) + ':' + (e.s ? unparse(e.s) + ':' : '') + unparse(e.b);
    case 'index': return unparse(e.obj) + (e.kind === '()' ? '(' : '{') + e.args.map(unparse).join(',') + (e.kind === '()' ? ')' : '}');
    case 'field': return unparse(e.obj) + '.' + (e.name ?? `(${unparse(e.dyn!)})`);
    case 'matrix': return (e.cell ? '{' : '[') + e.rows.map((r) => r.map(unparse).join(',')).join(';') + (e.cell ? '}' : ']');
    case 'anon': return `@(${e.params.join(',')})${unparse(e.body)}`;
    case 'handle': return '@' + e.name;
  }
}
function fmtNum(v: number): string {
  if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
  const s = String(v);
  return s.includes('e') ? s.replace('e+', 'e') : s;
}
