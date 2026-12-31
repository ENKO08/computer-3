// Values of the MATLAB-syntax interpreter.
// Numeric, logical and char arrays are 2-D and stored column by column, as MATLAB stores them.
import type { Expr } from './ast';
import type { SymNode } from './sym';

export type Cls = 'double' | 'logical' | 'char';

export interface Mat {
  k: 'mat';
  r: number;
  c: number;
  re: Float64Array;
  /** imaginary parts, or null for a real array */
  im: Float64Array | null;
  cls: Cls;
  /** made from a "double-quoted" string */
  dq?: boolean;
}
export interface Cell { k: 'cell'; r: number; c: number; v: Value[] }
export interface Struct { k: 'struct'; f: Map<string, Value> }
export interface Fn {
  k: 'fn';
  /** @name handle */
  name?: string;
  /** anonymous function */
  params?: string[];
  body?: Expr;
  cap?: Map<string, Value>;
  text: string;
}
/** SISO linear model. Coefficients are in descending powers of s (or z). */
export interface Lti {
  k: 'lti';
  num: number[];
  den: number[];
  /** 0 continuous, > 0 sample time, -1 unspecified sample time */
  Ts: number;
  form: 'tf' | 'zpk' | 'ss';
  /** display variable */
  v: string;
  /** state-space data when form is 'ss' */
  ss?: { A: number[][]; B: number[]; C: number[]; D: number };
  name?: string;
}
export interface Sym { k: 'sym'; e: SymNode }
export interface Gfx { k: 'gfx'; kind: 'figure' | 'axes' | 'line'; id: number }

export type Value = Mat | Cell | Struct | Fn | Lti | Sym | Gfx;

export class MError extends Error {
  /** the function that raised it, for "Error using name" */
  fn?: string;
  line?: number;
  col?: number;
  parse?: boolean;
  /** a short tip shown under MATLAB's own message (not part of MATLAB's output) */
  hint?: string;
  constructor(msg: string, fn?: string) {
    super(msg);
    this.fn = fn;
  }
}
export const err = (msg: string, fn?: string): never => { throw new MError(msg, fn); };

export const MAX_ELEMS = 4_000_000;

export function mat(r: number, c: number, re?: Float64Array, im?: Float64Array | null, cls: Cls = 'double'): Mat {
  if (r * c > MAX_ELEMS) err(`Requested ${r}x${c} array is larger than this lab allows (${MAX_ELEMS.toLocaleString('en')} elements).`);
  return { k: 'mat', r, c, re: re ?? new Float64Array(r * c), im: im ?? null, cls };
}
export const num = (x: number): Mat => ({ k: 'mat', r: 1, c: 1, re: Float64Array.of(x), im: null, cls: 'double' });
export const cnum = (re: number, im: number): Mat => (im === 0 ? num(re) : { k: 'mat', r: 1, c: 1, re: Float64Array.of(re), im: Float64Array.of(im), cls: 'double' });
export const bool = (b: boolean): Mat => ({ k: 'mat', r: 1, c: 1, re: Float64Array.of(b ? 1 : 0), im: null, cls: 'logical' });
export const empty = (): Mat => mat(0, 0);
export function row(xs: ArrayLike<number>, im?: ArrayLike<number> | null): Mat {
  return { k: 'mat', r: 1, c: xs.length, re: Float64Array.from(xs), im: im ? Float64Array.from(im) : null, cls: 'double' };
}
export function col(xs: ArrayLike<number>, im?: ArrayLike<number> | null): Mat {
  return { k: 'mat', r: xs.length, c: 1, re: Float64Array.from(xs), im: im ? Float64Array.from(im) : null, cls: 'double' };
}
export function str(s: string, dq = false): Mat {
  const re = new Float64Array(s.length);
  for (let i = 0; i < s.length; i++) re[i] = s.charCodeAt(i);
  const m: Mat = { k: 'mat', r: s.length ? 1 : 0, c: s.length, re, im: null, cls: 'char' };
  if (dq) m.dq = true;
  return m;
}
export function cell(r: number, c: number, v?: Value[]): Cell {
  return { k: 'cell', r, c, v: v ?? Array.from({ length: r * c }, () => empty()) };
}

export const isMat = (v: Value): v is Mat => v.k === 'mat';
export const numel = (v: Value): number => (v.k === 'mat' || v.k === 'cell' ? v.r * v.c : 1);
export const isEmpty = (v: Value): boolean => numel(v) === 0;
export const isScalar = (v: Value): boolean => numel(v) === 1;
export const isVector = (m: { r: number; c: number }): boolean => (m.r === 1 || m.c === 1) && m.r * m.c >= 1;
export const isChar = (v: Value | undefined): boolean => !!v && v.k === 'mat' && v.cls === 'char';

/** drop an all-zero imaginary part */
export function tidy(m: Mat): Mat {
  if (m.im) {
    let any = false;
    for (let i = 0; i < m.im.length; i++) if (m.im[i] !== 0) { any = true; break; }
    if (!any) m.im = null;
  }
  return m;
}

export function className(v: Value): string {
  switch (v.k) {
    case 'mat': return v.cls;
    case 'cell': return 'cell';
    case 'struct': return 'struct';
    case 'fn': return 'function_handle';
    case 'lti': return v.form;
    case 'sym': return 'sym';
    case 'gfx': return v.kind === 'line' ? 'matlab.graphics.chart.primitive.Line' : v.kind === 'axes' ? 'matlab.graphics.axis.Axes' : 'matlab.ui.Figure';
  }
}

export function sizeOf(v: Value): [number, number] {
  if (v.k === 'mat' || v.k === 'cell') return [v.r, v.c];
  return [1, 1];
}

/** a numeric/logical/char value as a Mat, or an error naming what was expected */
export function toMat(v: Value, fn?: string, what = 'input'): Mat {
  if (v.k === 'mat') return v;
  if (v.k === 'sym') return err(`Unable to convert the symbolic expression to a number. Use fplot or subs to evaluate it, or double() once it has no symbolic variables left.`, fn);
  return err(`Invalid ${what}: expected a number or array, got a ${className(v)}.`, fn);
}

export function toStr(v: Value, fn?: string): string {
  if (v.k === 'mat' && (v.cls === 'char' || v.r * v.c === 0)) {
    let s = '';
    // a char matrix reads row by row
    for (let i = 0; i < v.r; i++) for (let j = 0; j < v.c; j++) s += String.fromCharCode(v.re[i + j * v.r]);
    return s;
  }
  if (v.k === 'cell' && v.r * v.c === 1) return toStr(v.v[0], fn);
  return err('Expected a character vector or string.', fn);
}

export function scalarOf(v: Value, fn?: string, what = 'value'): number {
  const m = toMat(v, fn, what);
  if (m.r * m.c !== 1) err(`Expected a scalar ${what}.`, fn);
  return m.re[0];
}

export function truthy(v: Value): boolean {
  if (v.k !== 'mat') return err('Conditional expressions must be numeric or logical.');
  const n = v.r * v.c;
  if (n === 0) return false;
  for (let i = 0; i < n; i++) {
    const x = v.re[i];
    if (Number.isNaN(x)) err("NaN's cannot be converted to logicals.");
    if (x === 0 && (!v.im || v.im[i] === 0)) return false;
  }
  return true;
}

export function copyMat(m: Mat): Mat {
  const out: Mat = { k: 'mat', r: m.r, c: m.c, re: m.re.slice(), im: m.im ? m.im.slice() : null, cls: m.cls };
  if (m.dq) out.dq = true;
  return out;
}

/** element i (column-major) as [re, im] */
export const at = (m: Mat, i: number): [number, number] => [m.re[i], m.im ? m.im[i] : 0];

export function vecOf(v: Value, fn?: string, what = 'input'): number[] {
  const m = toMat(v, fn, what);
  return Array.from(m.re);
}
