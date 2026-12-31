// Tokenizer for the MATLAB subset. Inside [ ] and { } whitespace can separate elements, so the
// lexer inserts the commas itself: [1 -2] has two elements, [1 - 2] has one, [a' b'] transposes.
import { MError } from './values';

export type TT = 'num' | 'id' | 'kw' | 'str' | 'op' | 'nl' | 'semi' | 'comma' | 'eof' | 'cmd' | 'endval';
export interface Tok {
  t: TT;
  v: string;
  n?: number;
  imag?: boolean;
  dq?: boolean;
  args?: string[];
  line: number;
  col: number;
  pos: number;
  /** whitespace came just before this token */
  sp: boolean;
  /** source offset just past the token */
  end: number;
}

export const KEYWORDS = new Set([
  'if', 'elseif', 'else', 'end', 'for', 'parfor', 'while', 'switch', 'case', 'otherwise', 'break', 'continue',
  'return', 'function', 'try', 'catch', 'global', 'persistent',
  'endif', 'endfor', 'endwhile', 'endswitch', 'endfunction', 'end_try_catch',
]);
const END_WORDS = new Set(['end', 'endif', 'endfor', 'endwhile', 'endswitch', 'endfunction', 'end_try_catch']);

/** words that take command syntax: hold on, grid minor, axis tight, format long, syms t s … */
export const COMMANDS = new Set([
  'hold', 'grid', 'axis', 'clc', 'clear', 'clearvars', 'close', 'figure', 'format', 'syms', 'clf', 'box',
  'pkg', 'warning', 'more', 'legend', 'shg', 'drawnow', 'echo', 'home', 'colormap', 'disp', 'help', 'doc', 'tic',
]);

const OPS3 = ['...'];
const OPS2 = ['.^', '.*', './', '.\\', ".'", '==', '~=', '!=', '<=', '>=', '&&', '||'];
const OPS1 = '+-*/\\^<>&|~!=()[]{},;:.@\'';

const isDigit = (c: string) => c >= '0' && c <= '9';
const isAlpha = (c: string) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
const isIdChar = (c: string) => isAlpha(c) || isDigit(c) || c === '_';

export function lex(src: string): Tok[] {
  const toks: Tok[] = [];
  const n = src.length;
  let i = 0;
  let line = 1;
  let lineStart = 0;
  let sp = false;
  let stmtStart = true;
  const stack: string[] = [];

  const fail = (msg: string, at = i): never => {
    const e = new MError(msg);
    e.parse = true;
    e.line = line;
    e.col = at - lineStart + 1;
    throw e;
  };
  const inMatrix = () => stack.length > 0 && (stack[stack.length - 1] === '[' || stack[stack.length - 1] === '{');
  const last = (): Tok | undefined => toks[toks.length - 1];
  const endsValue = (t: Tok | undefined) =>
    !!t && (t.t === 'num' || t.t === 'id' || t.t === 'str' || t.t === 'endval' ||
      (t.t === 'op' && (t.v === ')' || t.v === ']' || t.v === '}' || t.v === "'" || t.v === ".'")));
  const push = (t: TT, v: string, start: number, end: number, extra?: Partial<Tok>) => {
    toks.push({ t, v, line, col: start - lineStart + 1, pos: start, sp, end, ...extra });
    sp = false;
  };
  /** in [ ] or { }, whitespace between two values separates elements */
  const separate = (startsValue: boolean, start: number) => {
    if (startsValue && sp && inMatrix() && endsValue(last())) {
      toks.push({ t: 'comma', v: ',', line, col: start - lineStart + 1, pos: start, sp: true, end: start });
    }
  };

  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f' || ch === '\v' || ch === '\u00a0') { i++; sp = true; continue; }
    if (src.startsWith('...', i)) {
      // continuation: the rest of the line is ignored and the statement goes on
      while (i < n && src[i] !== '\n') i++;
      if (i < n) { i++; line++; lineStart = i; }
      sp = true;
      continue;
    }
    if (ch === '%') {
      const eol = src.indexOf('\n', i) === -1 ? n : src.indexOf('\n', i);
      if (src.slice(lineStart, eol).trim() === '%{') {
        // block comment, up to a line holding only %}; the newline after it is handled as usual
        let depth = 0;
        let j = lineStart;
        for (;;) {
          let e = src.indexOf('\n', j);
          if (e === -1) e = n;
          const t = src.slice(j, e).trim();
          if (t === '%{') depth++;
          else if (t === '%}') depth--;
          if (depth === 0 || e >= n) { i = e; break; }
          j = e + 1;
          line++;
          lineStart = j;
        }
        continue;
      }
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (ch === '\n') {
      if (inMatrix()) push('semi', '\n', i, i + 1);
      else if (stack.length === 0) { push('nl', '\n', i, i + 1); stmtStart = true; }
      i++; line++; lineStart = i; sp = false;
      continue;
    }

    const start = i;
    // command syntax at the start of a statement: hold on, axis equal, syms t s …
    if (stmtStart && stack.length === 0 && isAlpha(ch)) {
      let j = i;
      while (j < n && isIdChar(src[j])) j++;
      const word = src.slice(i, j);
      if (COMMANDS.has(word) && (src[j] === ' ' || src[j] === '\t')) {
        let k = j;
        while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
        const c = src[k] ?? '';
        const c2 = src[k + 1] ?? '';
        if ((isAlpha(c) || isDigit(c) || (c === '-' && isAlpha(c2))) && !(c2 === '=' && src[k + 2] !== '=')) {
          let e = k;
          while (e < n && src[e] !== '\n' && src[e] !== ';' && src[e] !== ',' && src[e] !== '%') e++;
          const args = src.slice(k, e).trim().split(/\s+/).filter(Boolean);
          push('cmd', word, start, e, { args });
          i = e;
          stmtStart = false;
          continue;
        }
      }
    }

    if (isDigit(ch) || (ch === '.' && isDigit(src[i + 1] ?? ''))) {
      let j = i;
      while (j < n && isDigit(src[j])) j++;
      if (src[j] === '.' && !src.startsWith('...', j) && !'*/\\^\''.includes(src[j + 1] ?? '')) {
        j++;
        while (j < n && isDigit(src[j])) j++;
      }
      if ((src[j] === 'e' || src[j] === 'E') && (isDigit(src[j + 1] ?? '') || ((src[j + 1] === '+' || src[j + 1] === '-') && isDigit(src[j + 2] ?? '')))) {
        j += 2;
        while (j < n && isDigit(src[j])) j++;
      }
      const text = src.slice(i, j);
      let imag = false;
      if ((src[j] === 'i' || src[j] === 'j') && !isIdChar(src[j + 1] ?? '')) { imag = true; j++; }
      if (isAlpha(src[j] ?? '') || src[j] === '_') {
        fail('Invalid expression. Check for missing multiplication operator, missing or unbalanced delimiters, or other syntax error. To construct matrices, use brackets instead of parentheses.', j);
      }
      separate(true, start);
      push('num', text, start, j, { n: parseFloat(text), imag });
      i = j;
      stmtStart = false;
      continue;
    }
    if (isAlpha(ch)) {
      let j = i;
      while (j < n && isIdChar(src[j])) j++;
      const word = src.slice(i, j);
      separate(true, start);
      if (KEYWORDS.has(word)) {
        if (END_WORDS.has(word) && stack.length > 0) push('endval', 'end', start, j);
        else {
          push('kw', END_WORDS.has(word) ? 'end' : word === 'parfor' ? 'for' : word, start, j);
          stmtStart = word === 'else' || word === 'try' || word === 'otherwise' || END_WORDS.has(word);
          i = j;
          continue;
        }
      } else push('id', word, start, j);
      i = j;
      stmtStart = false;
      continue;
    }
    if (ch === '"' || (ch === "'" && !(endsValue(last()) && !(inMatrix() && sp)))) {
      // a character vector '…' or a string "…"; a doubled quote stands for one quote
      let j = i + 1;
      let s = '';
      for (;;) {
        if (j >= n || src[j] === '\n') fail(ch === '"' ? 'String is not terminated properly.' : 'Character vector is not terminated properly.', i);
        if (src[j] === ch) {
          if (src[j + 1] === ch) { s += ch; j += 2; continue; }
          break;
        }
        s += src[j++];
      }
      separate(true, start);
      push('str', s, start, j + 1, { dq: ch === '"' });
      i = j + 1;
      stmtStart = false;
      continue;
    }

    let op = '';
    for (const o of OPS3) if (src.startsWith(o, i)) op = o;
    if (!op) for (const o of OPS2) if (src.startsWith(o, i)) { op = o; break; }
    if (!op && OPS1.includes(ch)) op = ch;
    if (!op) {
      const code = ch.codePointAt(0)!;
      fail(code > 127
        ? `Invalid text character. Check for unsupported symbol, invisible character, or pasting of non-ASCII characters ('${ch}').`
        : `The input character '${ch}' is not valid in MATLAB statements or expressions.`);
    }
    if (op === '!=') op = '~=';
    if (op === '!') op = '~';
    if (op === ".'" && !endsValue(last())) fail('Invalid use of operator.');

    // does this operator start a new element inside [ ] or { }?
    let starts = false;
    if (op === '(' || op === '[' || op === '{' || op === '@') starts = true;
    else if ((op === '+' || op === '-') && sp) {
      const after = src[i + 1] ?? '';
      starts = after !== ' ' && after !== '\t' && after !== '\n' && after !== '\r';
    } else if (op === '~' && src[i + 1] !== '=') starts = true;
    separate(starts, start);

    if (op === ';' || op === ',') {
      if (inMatrix()) push(op === ';' ? 'semi' : 'comma', op, start, start + 1);
      else {
        push(op === ';' ? 'semi' : 'comma', op, start, start + 1);
        if (stack.length === 0) stmtStart = true;
      }
      i += 1;
      continue;
    }
    if (op === '(' || op === '[' || op === '{') stack.push(op);
    else if (op === ')' || op === ']' || op === '}') {
      const open = op === ')' ? '(' : op === ']' ? '[' : '{';
      if (stack[stack.length - 1] !== open) {
        fail(stack.length
          ? 'Invalid expression. When calling a function or indexing a variable, use parentheses. Otherwise, check for mismatched delimiters.'
          : `Invalid use of '${op}': there is no matching opening '${open}'.`);
      }
      stack.pop();
    }
    push('op', op, start, start + op.length);
    i += op.length;
    stmtStart = false;
  }
  if (stack.length) {
    const open = stack[stack.length - 1];
    const close = open === '(' ? ')' : open === '[' ? ']' : '}';
    fail(`Invalid expression: a '${open}' is never closed. Check for a missing '${close}'.`, n);
  }
  toks.push({ t: 'eof', v: '', line, col: n - lineStart + 1, pos: n, sp, end: n });
  return toks;
}
