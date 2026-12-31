// How MATLAB's Command Window shows values (format short / format long, loose spacing).
import { type Cell, type Fn, type Mat, type Struct, type Value, className, toStr } from './values';

export interface DispOpts { long: boolean; compact: boolean; width: number }
export const DEFAULT_DISP: DispOpts = { long: false, compact: false, width: 80 };

export function fmtExp(x: number, d: number): string {
  if (!Number.isFinite(x)) return special(x);
  const s = x.toExponential(d);
  return s.replace(/e([+-])(\d)$/, 'e$10$2');
}
export function fmtFixed(x: number, d: number): string {
  if (!Number.isFinite(x)) return special(x);
  const s = x.toFixed(d);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
}
const special = (x: number) => (Number.isNaN(x) ? 'NaN' : x > 0 ? 'Inf' : '-Inf');
const pad = (s: string, w: number) => (s.length >= w ? s : ' '.repeat(w - s.length) + s);
const isInt = (x: number) => Number.isFinite(x) && Math.floor(x) === x;

interface Layout { scale: string | null; cells: string[]; width: number }

/** text for every element, column-major, plus a common scale factor if MATLAB would print one */
function layout(m: Mat, o: DispOpts): Layout {
  const n = m.r * m.c;
  const re = m.re, im = m.im;
  const dec = o.long ? 15 : 4;
  if (m.cls === 'logical') return { scale: null, cells: Array.from(re, (v) => String(v)), width: 4 };
  if (!im) {
    let maxAbs = 0, allInt = true;
    for (let k = 0; k < n; k++) {
      const v = re[k];
      if (Number.isFinite(v)) { maxAbs = Math.max(maxAbs, Math.abs(v)); if (!isInt(v)) allInt = false; }
    }
    if (allInt && maxAbs < (o.long ? 1e15 : 1e9)) {
      const cells = Array.from(re, (v) => (Number.isFinite(v) ? String(v === 0 ? 0 : v) : special(v)));
      const w = Math.max(maxAbs < 1000 ? 6 : 12, ...cells.map((s) => s.length + 2));
      return { scale: null, cells, width: w };
    }
    const hi = o.long ? 100 : 1000;
    if (n === 1) {
      const v = re[0];
      if (!Number.isFinite(v)) return { scale: null, cells: [special(v)], width: 6 };
      if (Math.abs(v) >= hi || (Math.abs(v) < 0.001 && v !== 0)) return { scale: null, cells: [fmtExp(v, dec)], width: (o.long ? 22 : 10) + 3 };
      const s = fmtFixed(v, dec);
      return { scale: null, cells: [s], width: Math.max(o.long ? 20 : 10, s.length + 3) };
    }
    let scale: string | null = null, div = 1;
    if (maxAbs >= hi || (maxAbs < 0.001 && maxAbs > 0)) {
      const E = Math.floor(Math.log10(maxAbs));
      div = Math.pow(10, E);
      scale = `1.0e${E < 0 ? '-' : '+'}${String(Math.abs(E)).padStart(2, '0')} *`;
    }
    // exact zeros print as 0, as in MATLAB
    const cells = Array.from(re, (v) => (v === 0 ? '0' : Number.isFinite(v) ? fmtFixed(v / div, dec) : special(v)));
    const w = Math.max(o.long ? 20 : 10, ...cells.map((s) => s.length + 2));
    return { scale, cells, width: w };
  }
  // complex
  let maxAbs = 0;
  for (let k = 0; k < n; k++) {
    if (Number.isFinite(re[k])) maxAbs = Math.max(maxAbs, Math.abs(re[k]));
    if (Number.isFinite(im[k])) maxAbs = Math.max(maxAbs, Math.abs(im[k]));
  }
  const hi = o.long ? 100 : 1000;
  const useExp = n === 1 && (maxAbs >= hi || (maxAbs < 0.001 && maxAbs > 0));
  let scale: string | null = null, div = 1;
  if (!useExp && n > 1 && (maxAbs >= hi || (maxAbs < 0.001 && maxAbs > 0))) {
    const E = Math.floor(Math.log10(maxAbs));
    div = Math.pow(10, E);
    scale = `1.0e${E < 0 ? '-' : '+'}${String(Math.abs(E)).padStart(2, '0')} *`;
  }
  const f = (v: number) => (useExp ? fmtExp(v, dec) : fmtFixed(v / div, dec));
  const reS = Array.from(re, f);
  const imS = Array.from(im, (v) => f(Math.abs(v)));
  // the real part keeps room for a sign; columns are two spaces apart
  const wr = Math.max(useExp ? 0 : o.long ? 18 : 7, ...reS.map((s) => s.length));
  const wi = Math.max(...imS.map((s) => s.length));
  const cells = reS.map((r, k) => `${pad(r, wr)} ${im[k] < 0 || Object.is(im[k], -0) ? '-' : '+'} ${pad(imS[k], wi)}i`);
  return { scale, cells, width: wr + wi + 4 + 2 };
}

/** the value lines of a numeric/logical array, split into column blocks that fit the window */
export function matBody(m: Mat, o: DispOpts): string[] {
  const n = m.r * m.c;
  if (n === 0) {
    if (m.r === 0 && m.c === 0) return [m.cls === 'char' ? '  0×0 empty char array' : '     []'];
    const kind = m.cls === 'char' ? 'char' : m.cls === 'logical' ? 'logical' : 'double';
    const shape = m.r === 1 ? 'row vector' : m.c === 1 ? 'column vector' : m.cls === 'char' ? 'array' : 'matrix';
    return [`  ${m.r}×${m.c} empty ${kind} ${shape}`];
  }
  if (m.cls === 'char') {
    const out: string[] = [];
    for (let i = 0; i < m.r; i++) {
      let s = '';
      for (let j = 0; j < m.c; j++) s += String.fromCharCode(m.re[i + j * m.r]);
      out.push(m.dq ? `    "${s}"` : `    '${s}'`);
    }
    return out;
  }
  const L = layout(m, o);
  const lines: string[] = [];
  if (L.scale) { lines.push(`   ${L.scale}`); if (!o.compact) lines.push(''); }
  const perBlock = Math.max(1, Math.floor((o.width - 2) / L.width));
  if (m.c <= perBlock) {
    for (let i = 0; i < m.r; i++) {
      let s = '';
      for (let j = 0; j < m.c; j++) s += pad(L.cells[i + j * m.r], L.width);
      lines.push(L.scale || m.c > 1 || m.r > 1 ? s : s);
    }
    return lines;
  }
  for (let j0 = 0; j0 < m.c; j0 += perBlock) {
    const j1 = Math.min(m.c, j0 + perBlock);
    if (j0 > 0 && !o.compact) lines.push('');
    lines.push(j1 - j0 === 1 ? `  Column ${j0 + 1}` : `  Columns ${j0 + 1} through ${j1}`);
    if (!o.compact) lines.push('');
    for (let i = 0; i < m.r; i++) {
      let s = '';
      for (let j = j0; j < j1; j++) s += pad(L.cells[i + j * m.r], L.width);
      lines.push(s);
    }
  }
  return lines;
}

/** a short inline description, as in struct fields and cell elements */
export function inline(v: Value, o: DispOpts = DEFAULT_DISP, inCell = false): string {
  switch (v.k) {
    case 'mat': {
      const n = v.r * v.c;
      if (v.cls === 'char' && v.r <= 1) return v.dq ? `"${toStr(v)}"` : `'${toStr(v)}'`;
      if (n === 0) return inCell ? `${v.r}×${v.c} ${v.cls}` : '[]';
      if (n === 1) {
        const s = layout(v, o).cells[0].trim();
        return inCell ? `[${s}]` : s;
      }
      if (v.r === 1 && n <= 10 && !v.im) {
        const L = layout(v, o);
        if (!L.scale) return `[${L.cells.map((s) => s.trim()).join(' ')}]`;
      }
      return `${inCell ? '' : '['}${v.r}×${v.c} ${v.cls}${inCell ? '' : ']'}`;
    }
    case 'cell': return `{${v.r}×${v.c} cell}`;
    case 'struct': return inCell ? '1×1 struct' : '[1×1 struct]';
    case 'fn': return fnText(v);
    case 'lti': return inCell ? `1×1 ${v.form}` : `[1×1 ${v.form}]`;
    case 'sym': return inCell ? '1×1 sym' : '[1×1 sym]';
    case 'gfx': return `[1×1 ${className(v).split('.').pop()}]`;
  }
}

export function fnText(f: Fn): string {
  return f.name ? '@' + f.name : f.text;
}

export function structBody(s: Struct, o: DispOpts): string[] {
  const names = [...s.f.keys()];
  const w = Math.max(0, ...names.map((k) => k.length));
  return names.map((k) => `    ${pad(k, w)}: ${inline(s.f.get(k)!, o)}`);
}

export function cellBody(c: Cell, o: DispOpts): string[] {
  if (c.r * c.c === 0) return [`  ${c.r}×${c.c} empty cell array`];
  const cells = c.v.map((v) => `{${inline(v, o, true)}}`);
  // each column is as wide as its widest entry, with four spaces between columns
  const widths = Array.from({ length: c.c }, (_, j) => Math.max(...Array.from({ length: c.r }, (__, i) => cells[i + j * c.r].length)));
  const lines: string[] = [];
  for (let i = 0; i < c.r; i++) {
    let s = '    ';
    for (let j = 0; j < c.c; j++) s += cells[i + j * c.r].padEnd(j === c.c - 1 ? 0 : widths[j] + 4);
    lines.push(s.trimEnd());
  }
  return lines;
}

/** size word as MATLAB writes it: 1×3 */
export const dims = (r: number, c: number) => `${r}×${c}`;
