// Text, output, workspace commands, cells, structs and function-handle utilities.
import { def, registry, type Interp } from '../interp';
import {
  type Cell, type Mat, type Struct, type Value, MError, bool, cell, className, empty, err, isChar, mat, num, row, scalarOf, str, toMat, toStr,
} from '../values';
import { cellBody, fmtExp, fnText, matBody, structBody } from '../format';
import { ltiLines } from '../lti';
import { symText } from '../sym';
import { parseExpression, unparse } from '../parser';

// ---- printf-style formatting, as MATLAB's sprintf/fprintf ----
function escapes(s: string): string {
  return s.replace(/\\(n|t|r|a|b|f|v|\\|x[0-9a-fA-F]{1,4}|[0-7]{1,3})/g, (_m, c: string) => {
    switch (c[0]) {
      case 'n': return '\n';
      case 't': return '\t';
      case 'r': return '\r';
      case 'a': return '\x07';
      case 'b': return '\b';
      case 'f': return '\f';
      case 'v': return '\v';
      case '\\': return '\\';
      case 'x': return String.fromCharCode(parseInt(c.slice(1), 16));
      default: return String.fromCharCode(parseInt(c, 8));
    }
  });
}

function cfmtG(x: number, prec: number, alt: boolean, upper: boolean): string {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? 'NaN' : x > 0 ? 'Inf' : '-Inf';
  const P = prec === 0 ? 1 : prec;
  if (x === 0) return alt ? (0).toFixed(P - 1) : '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  const ex = Number(x.toExponential(P - 1).split('e')[1]);
  const useExp = ex < -4 || ex >= P;
  void e;
  let s: string;
  if (useExp) {
    s = x.toExponential(P - 1);
    let [m, ee] = s.split('e');
    if (!alt && m.includes('.')) m = m.replace(/0+$/, '').replace(/\.$/, '');
    const sign = ee[0] === '-' ? '-' : '+';
    s = `${m}e${sign}${ee.replace(/^[+-]/, '').padStart(2, '0')}`;
  } else {
    s = x.toFixed(Math.max(0, P - 1 - ex));
    if (!alt && s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  }
  return upper ? s.toUpperCase() : s;
}

type Item = { n: number } | { s: string };
export function sprintfImpl(fmtIn: string, args: Value[]): string {
  const fmt = escapes(fmtIn);
  const items: Item[] = [];
  for (const a of args) {
    if (a.k === 'mat' && a.cls === 'char') items.push({ s: toStr(a) });
    else if (a.k === 'mat') for (let k = 0; k < a.re.length; k++) items.push({ n: a.re[k] });
    else if (a.k === 'cell') for (const v of a.v) items.push(v.k === 'mat' && v.cls === 'char' ? { s: toStr(v) } : { n: toMat(v).re[0] });
    else if (a.k === 'sym') items.push({ s: symText(a.e) });
    else if (a.k === 'lti') err('sprintf cannot print a model. Use disp(G) or display it without a semicolon.', 'sprintf');
    else err(`Unable to print a value of type ${className(a)}.`, 'sprintf');
  }
  const spec = /%(%|([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?([diuoxXfFeEgGcs]))/g;
  const hasConv = /%(?!%)[-+ 0#]*(\*|\d+)?(?:\.(\*|\d+))?[diuoxXfFeEgGcs]/.test(fmt);
  let out = '';
  let k = 0;
  const one = (): string => {
    let used = false;
    let stop = false;
    const res = fmt.replace(spec, (m, pct, flags = '', w, p, conv) => {
      if (pct === '%') return '%';
      if (stop) return '';
      if (k >= items.length) {
        if (items.length > 0 || used) { stop = true; return ''; }
      }
      let width = w === '*' ? (items[k] && 'n' in items[k] ? (items[k++] as { n: number }).n : 0) : w ? parseInt(w) : 0;
      let prec: number | null = p === '*' ? (items[k] && 'n' in items[k] ? (items[k++] as { n: number }).n : 0) : p != null ? parseInt(p) : null;
      const it = items[k];
      if (!it) return '';
      k++;
      used = true;
      let s: string;
      if ('s' in it) {
        if (conv === 's' || conv === 'c') s = prec != null && conv === 's' ? it.s.slice(0, prec) : it.s;
        else s = it.s;
      } else {
        const x = it.n;
        switch (conv) {
          case 'd': case 'i': case 'u':
            if (!Number.isInteger(x) && Number.isFinite(x)) { s = fmtExp(x, prec ?? 6).replace(/e([+-])(\d)$/, 'e$10$2'); }
            else s = Number.isFinite(x) ? String(Math.abs(x)) : Number.isNaN(x) ? 'NaN' : 'Inf';
            if (x < 0 && Number.isInteger(x)) s = '-' + s;
            else if (x < 0 && !Number.isFinite(x)) s = '-' + s;
            break;
          case 'f': case 'F': s = Number.isFinite(x) ? x.toFixed(prec ?? 6) : Number.isNaN(x) ? 'NaN' : x > 0 ? 'Inf' : '-Inf'; break;
          case 'e': case 'E': s = fmtExp(x, prec ?? 6); if (conv === 'E') s = s.toUpperCase(); break;
          case 'g': case 'G': s = cfmtG(x, prec ?? 6, flags.includes('#'), conv === 'G'); break;
          case 'c': s = String.fromCharCode(x); break;
          case 's': s = Number.isInteger(x) ? String.fromCharCode(x) : cfmtG(x, prec ?? 5, false, false); break;
          case 'x': s = Math.round(x).toString(16); break;
          case 'X': s = Math.round(x).toString(16).toUpperCase(); break;
          case 'o': s = Math.round(x).toString(8); break;
          default: s = String(x);
        }
        if (flags.includes('+') && x >= 0 && 'dieEfFgG'.includes(conv)) s = '+' + s;
        else if (flags.includes(' ') && x >= 0 && 'dieEfFgG'.includes(conv)) s = ' ' + s;
      }
      if (width && s.length < width) {
        if (flags.includes('-')) s = s.padEnd(width);
        else if (flags.includes('0') && 's' in it === false && !/[a-zA-Z]/.test(s.replace(/e[+-]\d+$/, ''))) {
          const neg = s[0] === '-' || s[0] === '+';
          s = neg ? s[0] + s.slice(1).padStart(width - 1, '0') : s.padStart(width, '0');
        } else s = s.padStart(width);
      }
      void m; prec = prec ?? null; width = width ?? 0;
      return s;
    });
    return res;
  };
  if (!hasConv) return fmt.replace(/%%/g, '%');
  do {
    const before = k;
    out += one();
    if (k === before) break;
  } while (k < items.length);
  return out;
}

def('sprintf', (args) => {
  if (!args.length) err('Not enough input arguments.');
  return [str(sprintfImpl(toStr(args[0], 'sprintf'), args.slice(1)))];
});
def('fprintf', (args, nargout, ip) => {
  let a = args;
  if (a.length && a[0].k === 'mat' && a[0].cls !== 'char' && a[0].r * a[0].c === 1 && a.length > 1 && isChar(a[1])) a = a.slice(1);
  if (!a.length) err('Not enough input arguments.');
  if (!isChar(a[0])) {
    // fprintf(x) with a number prints it with %d-style formatting
    ip.print(sprintfImpl('%g\n', a));
    return [];
  }
  const s = sprintfImpl(toStr(a[0], 'fprintf'), a.slice(1));
  ip.print(s);
  return nargout ? [num(s.length)] : [];
});
def('disp', (args, _n, ip) => {
  if (args.length !== 1) err(args.length ? 'Too many input arguments.' : 'Not enough input arguments.');
  ip.print(dispText(args[0], ip));
  return [];
});
def('display', (args, _n, ip) => { ip.show('ans', args[0]); return []; });
export function dispText(v: Value, ip: Interp): string {
  const o = ip.disp;
  switch (v.k) {
    case 'mat': {
      if (v.cls === 'char') { let s = ''; for (let i = 0; i < v.r; i++) { for (let j = 0; j < v.c; j++) s += String.fromCharCode(v.re[i + j * v.r]); s += '\n'; } return v.r ? s : '\n'; }
      if (v.r * v.c === 0) return '';
      return matBody(v, o).join('\n') + '\n';
    }
    case 'cell': return cellBody(v, o).join('\n') + '\n';
    case 'struct': return structBody(v, o).join('\n') + '\n';
    case 'fn': return '    ' + fnText(v) + '\n';
    case 'lti': return ltiLines(v, o).join('\n') + '\n';
    case 'sym': return symText(v.e) + '\n';
    case 'gfx': return ip.plot.describe(v).join('\n') + '\n';
  }
}

// ---- number <-> text ----
function num2strOne(x: number, im?: number): string {
  if (im !== undefined && im !== 0) return `${num2strOne(x)}${im < 0 ? '-' : '+'}${num2strOne(Math.abs(im))}i`;
  if (!Number.isFinite(x)) return Number.isNaN(x) ? 'NaN' : x > 0 ? 'Inf' : '-Inf';
  if (Number.isInteger(x)) return String(x);
  const d = Math.max(Math.ceil(Math.log10(Math.abs(x))), 1) + 4;
  return cfmtG(x, d, false, false);
}
def('num2str', (args) => {
  const v = args[0];
  if (v.k === 'sym') return [str(symText(v.e))];
  if (isChar(v)) return [v];
  const m = toMat(v, 'num2str');
  if (args.length > 1) {
    if (isChar(args[1])) return [str(sprintfImpl(toStr(args[1]), [m]))];
    const p = scalarOf(args[1], 'num2str');
    return [str(Array.from(m.re, (x) => cfmtG(x, p, false, false)).join('  '))];
  }
  if (m.r * m.c === 1) return [str(num2strOne(m.re[0], m.im ? m.im[0] : undefined))];
  const rows: string[] = [];
  const allInt = m.re.every((x) => Number.isInteger(x) || !Number.isFinite(x));
  const cells = Array.from(m.re, (x) => (allInt ? num2strOne(x) : cfmtG(x, 5, false, false)));
  const w = Math.max(...cells.map((s) => s.length));
  for (let i = 0; i < m.r; i++) {
    const parts: string[] = [];
    for (let j = 0; j < m.c; j++) parts.push(cells[i + j * m.r].padStart(w));
    rows.push(parts.join(allInt ? '  ' : '    '));
  }
  const W = Math.max(...rows.map((r) => r.length));
  const out = mat(m.r, W, undefined, null, 'char');
  rows.forEach((r, i) => { const t = r.padStart(W); for (let j = 0; j < W; j++) out.re[i + j * m.r] = t.charCodeAt(j); });
  return [m.r === 1 ? str(rows[0].trimStart()) : out];
});
def('int2str', (args) => {
  const m = toMat(args[0], 'int2str');
  return [str(Array.from(m.re, (x) => String(Math.round(x))).join('  '))];
});
def('mat2str', (args) => {
  const v = args[0];
  if (isChar(v)) return [str(`'${toStr(v)}'`)];
  const m = toMat(v, 'mat2str');
  const p = args.length > 1 ? scalarOf(args[1], 'mat2str') : 15;
  const f = (k: number) => {
    const re = cfmtG(m.re[k], p, false, false);
    if (!m.im || m.im[k] === 0) return m.cls === 'logical' ? (m.re[k] ? 'true' : 'false') : re;
    return `${re}${m.im[k] < 0 ? '-' : '+'}${cfmtG(Math.abs(m.im[k]), p, false, false)}i`;
  };
  if (m.r * m.c === 1) return [str(f(0))];
  const rows: string[] = [];
  for (let i = 0; i < m.r; i++) rows.push(Array.from({ length: m.c }, (_, j) => f(i + j * m.r)).join(' '));
  return [str(`[${rows.join(';')}]`)];
});
def('str2num', (args, _n, ip) => {
  const s = toStr(args[0], 'str2num');
  try {
    const e = parseExpression(`[${s}]`);
    return [ip.evalSingle(e)];
  } catch { return [empty()]; }
});
def('str2double', (args) => {
  const s = toStr(args[0], 'str2double').trim();
  const x = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s) ? parseFloat(s) : s.toLowerCase() === 'inf' ? Infinity : s.toLowerCase() === '-inf' ? -Infinity : NaN;
  return [num(x)];
});
def(['char', 'string'], (args) => {
  if (!args.length) return [str('')];
  const v = args[0];
  if (v.k === 'sym') return [str(symText(v.e))];
  if (v.k === 'cell') return [str(v.v.map((x) => toStr(x)).join(''))];
  if (v.k === 'fn') return [str(fnText(v))];
  const m = toMat(v, 'char');
  if (m.cls === 'char') return [m];
  return [{ k: 'mat', r: m.r, c: m.c, re: m.re.map((x) => Math.round(x)), im: null, cls: 'char' }];
});
def('newline', () => [str('\n')]);
def('blanks', (args) => [str(' '.repeat(scalarOf(args[0], 'blanks')))]);
def('upper', (args) => [str(toStr(args[0], 'upper').toUpperCase())]);
def('lower', (args) => [str(toStr(args[0], 'lower').toLowerCase())]);
def('strtrim', (args) => [str(toStr(args[0], 'strtrim').trim())]);
def('strcat', (args) => {
  if (args.some((a) => a.k === 'cell')) {
    const n = Math.max(...args.map((a) => (a.k === 'cell' ? a.v.length : 1)));
    return [cell(1, n, Array.from({ length: n }, (_, k) => str(args.map((a) => (a.k === 'cell' ? toStr(a.v[k]) : toStr(a))).join(''))))];
  }
  return [str(args.map((a) => toStr(a, 'strcat').replace(/[ \t\n]+$/, '')).join(''))];
});
const strPair = (name: string, f: (a: string, b: string) => boolean) => def(name, (args) => {
  const [a, b] = args;
  const sOf = (v: Value) => (isChar(v) ? toStr(v) : null);
  if (a.k === 'cell' || b.k === 'cell') {
    const c = (a.k === 'cell' ? a : b) as Cell, other = a.k === 'cell' ? b : a;
    const out = mat(c.r, c.c, undefined, null, 'logical');
    c.v.forEach((v, k) => { const x = sOf(v), y = sOf(other); out.re[k] = x !== null && y !== null && f(x, y) ? 1 : 0; });
    return [out];
  }
  const x = sOf(a), y = sOf(b);
  return [bool(x !== null && y !== null && f(x, y))];
});
strPair('strcmp', (a, b) => a === b);
strPair('strcmpi', (a, b) => a.toLowerCase() === b.toLowerCase());
strPair('strncmp', (a, b) => a === b);
def('strrep', (args) => [str(toStr(args[0], 'strrep').split(toStr(args[1])).join(toStr(args[2])))]);
def('strsplit', (args) => {
  const s = toStr(args[0], 'strsplit');
  const parts = args.length > 1 ? s.split(toStr(args[1])) : s.split(/\s+/);
  return [cell(1, parts.length, parts.map((p) => str(p)))];
});
def('strjoin', (args) => {
  const c = args[0];
  if (c.k !== 'cell') err('First input must be a cell array of character vectors.', 'strjoin');
  return [str((c as Cell).v.map((v) => toStr(v)).join(args.length > 1 ? toStr(args[1]) : ' '))];
});
def('contains', (args) => [bool(toStr(args[0], 'contains').includes(toStr(args[1])))]);
def('startsWith', (args) => [bool(toStr(args[0], 'startsWith').startsWith(toStr(args[1])))]);
def('endsWith', (args) => [bool(toStr(args[0], 'endsWith').endsWith(toStr(args[1])))]);
def('strfind', (args) => {
  const s = toStr(args[0], 'strfind'), p = toStr(args[1]);
  const out: number[] = [];
  for (let k = s.indexOf(p); k >= 0 && p; k = s.indexOf(p, k + 1)) out.push(k + 1);
  return [out.length ? row(out) : mat(1, 0)];
});
def('regexprep', (args) => [str(toStr(args[0], 'regexprep').replace(new RegExp(toStr(args[1]), 'g'), toStr(args[2]).replace(/\$(\d)/g, '$$$1')))]);

// ---- types ----
def('class', (args) => [str(className(args[0]))]);
def('isa', (args) => {
  const c = className(args[0]), want = toStr(args[1], 'isa');
  const numeric = args[0].k === 'mat' && args[0].cls === 'double';
  return [bool(c === want || (want === 'numeric' && numeric) || (want === 'float' && numeric) || (want === 'lti' && args[0].k === 'lti'))];
});
def('isnumeric', (args) => [bool(args[0].k === 'mat' && args[0].cls === 'double')]);
def('isfloat', (args) => [bool(args[0].k === 'mat' && args[0].cls === 'double')]);
def('ischar', (args) => [bool(isChar(args[0]))]);
def('isstring', (args) => [bool(isChar(args[0]) && !!(args[0] as Mat).dq)]);
def('islogical', (args) => [bool(args[0].k === 'mat' && args[0].cls === 'logical')]);
def('iscell', (args) => [bool(args[0].k === 'cell')]);
def('isstruct', (args) => [bool(args[0].k === 'struct')]);
def('is_function_handle', (args) => [bool(args[0].k === 'fn')]);
def('iscellstr', (args) => [bool(args[0].k === 'cell' && (args[0] as Cell).v.every(isChar))]);

export function isEqual(a: Value, b: Value): boolean {
  if (a.k === 'mat' && b.k === 'mat') {
    if (a.r !== b.r || a.c !== b.c) return false;
    for (let k = 0; k < a.re.length; k++) {
      if (a.re[k] !== b.re[k]) return false;
      if ((a.im ? a.im[k] : 0) !== (b.im ? b.im[k] : 0)) return false;
    }
    return true;
  }
  if (a.k === 'cell' && b.k === 'cell') return a.r === b.r && a.c === b.c && a.v.every((x, k) => isEqual(x, b.v[k]));
  if (a.k === 'struct' && b.k === 'struct') return a.f.size === b.f.size && [...a.f].every(([k, v]) => b.f.has(k) && isEqual(v, b.f.get(k)!));
  if (a.k === 'lti' && b.k === 'lti') return a.num.join() === b.num.join() && a.den.join() === b.den.join() && a.Ts === b.Ts;
  if (a.k === 'sym' && b.k === 'sym') return symText(a.e) === symText(b.e);
  if (a.k === 'fn' && b.k === 'fn') return a === b;
  return false;
}
def('isequal', (args) => [bool(args.slice(1).every((b) => isEqual(args[0], b)))]);

// ---- cells and structs ----
def('struct', (args) => {
  const st: Struct = { k: 'struct', f: new Map() };
  for (let k = 0; k + 1 < args.length; k += 2) {
    let v = args[k + 1];
    if (v.k === 'cell') {
      if (v.v.length !== 1) err('Struct arrays are not supported in this lab: give each field one value.', 'struct');
      v = v.v[0];
    }
    st.f.set(toStr(args[k], 'struct'), v);
  }
  return [st];
});
def('fieldnames', (args) => {
  const s = args[0];
  if (s.k !== 'struct') err('Invalid input argument of type ' + className(s) + '. Input must be a structure.', 'fieldnames');
  const names = [...(s as Struct).f.keys()];
  return [cell(names.length, 1, names.map((n) => str(n)))];
});
def('isfield', (args) => [bool(args[0].k === 'struct' && (args[0] as Struct).f.has(toStr(args[1])))]);
def('rmfield', (args) => {
  const s = args[0] as Struct;
  const out: Struct = { k: 'struct', f: new Map(s.f) };
  out.f.delete(toStr(args[1]));
  return [out];
});
def('getfield', (args) => [(args[0] as Struct).f.get(toStr(args[1])) ?? err('Unrecognized field name.')]);
def('setfield', (args) => {
  const s = args[0] as Struct;
  const out: Struct = { k: 'struct', f: new Map(s.f) };
  out.f.set(toStr(args[1]), args[2]);
  return [out];
});
def('num2cell', (args) => {
  const m = toMat(args[0], 'num2cell');
  return [cell(m.r, m.c, Array.from(m.re, (x) => num(x)))];
});
def('cell2mat', (args, _n, ip) => {
  const c = args[0];
  if (c.k !== 'cell') err('Input must be a cell array.', 'cell2mat');
  const cc = c as Cell;
  const rows: Value[] = [];
  for (let i = 0; i < cc.r; i++) rows.push(registry.get('horzcat')!(Array.from({ length: cc.c }, (_, j) => cc.v[i + j * cc.r]), 1, ip)[0]);
  return [registry.get('vertcat')!(rows, 1, ip)[0]];
});
function uniformOpt(args: Value[]): [Value[], boolean] {
  let uniform = true;
  const rest = [...args];
  for (let k = 0; k + 1 < rest.length; k++) {
    if (isChar(rest[k]) && toStr(rest[k]).toLowerCase() === 'uniformoutput') {
      uniform = toMat(rest[k + 1]).re[0] !== 0;
      rest.splice(k, 2);
      break;
    }
  }
  return [rest, uniform];
}
def('cellfun', (args, nargout, ip) => {
  const [rest, uniform] = uniformOpt(args);
  let f = rest[0];
  if (isChar(f)) f = { k: 'fn', name: toStr(f), text: '@' + toStr(f) };
  const cs = rest.slice(1) as Cell[];
  if (cs.some((c) => c.k !== 'cell')) err('All of the input arguments must be of the same size and shape. Previous inputs had size … and input … must be cell arrays.', 'cellfun');
  const n = cs[0].v.length;
  const outs: Value[] = [];
  for (let k = 0; k < n; k++) outs.push(ip.callFn(f as never, cs.map((c) => c.v[k]), Math.max(1, nargout))[0]);
  if (!uniform) return [cell(cs[0].r, cs[0].c, outs)];
  const out = mat(cs[0].r, cs[0].c);
  outs.forEach((v, k) => {
    const m = toMat(v);
    if (m.r * m.c !== 1) err("Non-scalar in Uniform output, at index " + (k + 1) + ", output 1. Set 'UniformOutput' to false.", 'cellfun');
    out.re[k] = m.re[0];
    if (m.cls === 'logical') out.cls = 'logical';
  });
  return [out];
});
def('arrayfun', (args, nargout, ip) => {
  const [rest, uniform] = uniformOpt(args);
  const f = rest[0];
  const xs = rest.slice(1).map((v) => toMat(v, 'arrayfun'));
  const n = xs[0].r * xs[0].c;
  const outs: Value[] = [];
  for (let k = 0; k < n; k++) {
    ip.tick();
    outs.push(ip.callFn(f as never, xs.map((x) => (x.im ? { k: 'mat', r: 1, c: 1, re: Float64Array.of(x.re[k]), im: Float64Array.of(x.im[k]), cls: 'double' } : num(x.re[k]))), Math.max(1, nargout))[0]);
  }
  if (!uniform) return [cell(xs[0].r, xs[0].c, outs)];
  const out = mat(xs[0].r, xs[0].c);
  let cx: Float64Array | null = null;
  outs.forEach((v, k) => {
    const m = toMat(v);
    if (m.r * m.c !== 1) err("Non-scalar in Uniform output, at index " + (k + 1) + ", output 1. Set 'UniformOutput' to false.", 'arrayfun');
    out.re[k] = m.re[0];
    if (m.im) { cx = cx ?? new Float64Array(n); cx[k] = m.im[0]; }
  });
  out.im = cx;
  return [out];
});
def('deal', (args, nargout) => {
  if (args.length === 1) return Array.from({ length: Math.max(1, nargout) }, () => args[0]);
  if (nargout > args.length) err('The number of outputs should match the number of inputs.', 'deal');
  return args.slice(0, Math.max(1, nargout));
});

// ---- function handles ----
def('feval', (args, nargout, ip) => {
  const f = args[0];
  if (isChar(f)) return ip.call(toStr(f), args.slice(1), nargout);
  if (f.k !== 'fn') err('Argument must contain a character vector or function handle.', 'feval');
  return ip.callFn(f as never, args.slice(1), nargout);
});
def('func2str', (args) => {
  const f = args[0];
  if (f.k !== 'fn') err('Input must be a function handle.', 'func2str');
  return [str(fnText(f as never))];
});
def('str2func', (args, _n, ip) => {
  const s = toStr(args[0], 'str2func').trim();
  if (s.startsWith('@')) return [ip.evalSingle(parseExpression(s))];
  return [{ k: 'fn', name: s, text: '@' + s }];
});
def('nargin', (_a, _n, ip) => {
  const f = ip.frames[ip.frames.length - 1];
  if (!f) err('You can only call nargin from within a MATLAB function.', 'nargin');
  return [num(f.nargin)];
});
def('nargout', (_a, _n, ip) => {
  const f = ip.frames[ip.frames.length - 1];
  if (!f) err('You can only call nargout from within a MATLAB function.', 'nargout');
  return [num(f.nargout)];
});
def('isvarname', (args) => [bool(/^[A-Za-z]\w*$/.test(toStr(args[0])))]);
def('exist', (args, _n, ip) => {
  const n = toStr(args[0], 'exist');
  return [num(ip.hasVar(n) ? 1 : ip.funcs.has(n) ? 2 : registry.has(n) ? 5 : 0)];
});

// ---- errors and warnings ----
def('error', (args) => {
  if (!args.length) return [];
  let msg: string;
  const first = toStr(args[0], 'error');
  if (args.length > 1 && /^[A-Za-z]\w*(:\w+)+$/.test(first)) msg = sprintfImpl(toStr(args[1]), args.slice(2));
  else msg = args.length > 1 ? sprintfImpl(first, args.slice(1)) : first;
  const e = new MError(msg, '');
  throw e;
});
def('warning', (args, _n, ip) => {
  if (!args.length) return [];
  const first = toStr(args[0], 'warning');
  if (first === 'off' || first === 'on' || first === 'query') { (ip as Interp & { warnOff?: boolean }).warnOff = first === 'off'; return []; }
  if ((ip as Interp & { warnOff?: boolean }).warnOff) return [];
  const msg = args.length > 1 && /^[A-Za-z]\w*(:\w+)+$/.test(first) ? sprintfImpl(toStr(args[1]), args.slice(2)) : sprintfImpl(first, args.slice(1));
  ip.warn(msg);
  return [];
});
def('assert', (args) => {
  const c = toMat(args[0], 'assert');
  if (!c.re.every((x) => x !== 0)) {
    const msg = args.length > 1 ? sprintfImpl(toStr(args[1]), args.slice(2)) : 'Assertion failed.';
    throw new MError(msg, '');
  }
  return [];
});

// ---- workspace and session ----
def('tic', (_a, nargout, ip) => { ip.ticAt = performance.now(); return nargout ? [num(ip.ticAt)] : []; });
def('toc', (_a, nargout, ip) => {
  const t = (performance.now() - ip.ticAt) / 1000;
  if (nargout) return [num(t)];
  ip.print(`Elapsed time is ${t.toFixed(6)} seconds.\n`);
  return [];
});
def(['clc', 'home'], (_a, _n, ip) => { ip.out = []; ip.outLen = 0; (ip as Interp & { cleared?: boolean }).cleared = true; return []; });
def(['clear', 'clearvars'], (args, _n, ip) => {
  const names = args.map((a) => toStr(a));
  if (!names.length || names.includes('all') || names.includes('-all') || names.includes('variables')) {
    ip.scope.clear();
    if (names.includes('all') || names.includes('functions')) ip.funcs.clear();
  } else for (const n of names) {
    if (n.includes('*')) { const re = new RegExp('^' + n.replace(/\*/g, '.*') + '$'); for (const k of [...ip.scope.keys()]) if (re.test(k)) ip.scope.delete(k); }
    else ip.scope.delete(n);
  }
  return [];
});
def('who', (_a, _n, ip) => {
  const names = [...ip.scope.keys()].sort();
  if (names.length) ip.print(`\nYour variables are:\n\n${names.join('  ')}\n\n`);
  return [];
});
def('whos', (_a, _n, ip) => {
  const names = [...ip.scope.keys()].sort();
  if (!names.length) return [];
  const rows = names.map((n) => {
    const v = ip.scope.get(n)!;
    const [r, c] = v.k === 'mat' || v.k === 'cell' ? [v.r, v.c] : [1, 1];
    const bytes = v.k === 'mat' ? r * c * (v.cls === 'double' ? 8 : v.cls === 'char' ? 2 : 1) * (v.im ? 2 : 1) : 8;
    return [n, `${r}x${c}`, String(bytes), className(v), v.k === 'mat' && v.im ? 'complex' : ''];
  });
  const head = ['Name', 'Size', 'Bytes', 'Class', 'Attributes'];
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r: string[]) => '  ' + r.map((x, i) => (i === 2 ? x.padStart(w[i]) : x.padEnd(w[i]))).join('    ');
  ip.print('\n' + [line(head), '', ...rows.map(line)].join('\n') + '\n\n');
  return [];
});
def('format', (args, _n, ip) => {
  const words = args.map((a) => toStr(a).toLowerCase());
  if (!words.length) { ip.disp.long = false; ip.disp.compact = false; return []; }
  for (const w of words) {
    if (w === 'long' || w === 'longg' || w === 'longe') ip.disp.long = true;
    else if (w === 'short' || w === 'shortg' || w === 'shorte' || w === 'bank' || w === 'rat') ip.disp.long = false;
    else if (w === 'compact') ip.disp.compact = true;
    else if (w === 'loose') ip.disp.compact = false;
  }
  return [];
});
for (const n of ['pause', 'drawnow', 'shg', 'beep', 'more', 'echo', 'pkg', 'commandwindow', 'refresh', 'snapnow']) def(n, () => []);
def(['help', 'doc'], (args, _n, ip) => {
  const n = args.length ? toStr(args[0]) : '';
  ip.print(n ? `Documentation for ${n}: https://www.mathworks.com/help/search.html?q=${encodeURIComponent(n)}\n(The help browser is not part of this lab.)\n` : 'Type a command, such as plot(t, y), or open an example from the list above.\n');
  return [];
});
def('input', () => err('input (typing values while a script runs) is not available in this browser lab. Set the value in the script instead, for example K = 5;'));
def('isempty_struct', () => [bool(false)]);
void unparse;
void mat;
