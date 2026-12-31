// Geometry for MATLAB-style figures: axis limits and ticks the way MATLAB chooses them,
// subplot positions, and the TeX subset MATLAB understands in titles and labels.
import type { Axes, Figure, Series } from '../engine/plotting';

export interface Range { lo: number; hi: number }
export interface Ticks { values: number[]; labels: string[]; exponent: number; minor: number[] }

const STEPS = [1, 2, 5, 10];
/** the tick step from 1, 2, 5 × 10^k closest (on a log scale) to range/target */
export function niceStep(range: number, target: number): number {
  const raw = range / Math.max(1, target);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  let best = p, bd = Infinity;
  for (const m of STEPS) {
    const d = Math.abs(Math.log(m * p) - Math.log(raw));
    if (d < bd) { bd = d; best = m * p; }
  }
  return best;
}

/** limits that enclose [lo, hi] at tick marks, as MATLAB's automatic limits do */
export function niceRange(lo: number, hi: number, target: number): Range {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { lo: 0, hi: 1 };
  if (lo === hi) {
    const d = lo === 0 ? 1 : Math.abs(lo) * 0.1;
    return niceRange(lo - d, hi + d, target);
  }
  const step = niceStep(hi - lo, target);
  return { lo: Math.floor(lo / step + 1e-9) * step, hi: Math.ceil(hi / step - 1e-9) * step };
}

function trimZeros(s: string): string {
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}
/** linear ticks inside [lo, hi]; labels with the fewest decimals that tell them apart */
export function linearTicks(r: Range, target: number, fixed?: number[] | null): Ticks {
  let values: number[];
  let step: number;
  if (fixed && fixed.length) { values = fixed.filter((v) => v >= r.lo - 1e-12 && v <= r.hi + 1e-12); step = values.length > 1 ? values[1] - values[0] : 1; }
  else {
    step = niceStep(r.hi - r.lo, target);
    values = [];
    const k0 = Math.ceil(r.lo / step - 1e-9), k1 = Math.floor(r.hi / step + 1e-9);
    for (let k = k0; k <= k1 && values.length < 60; k++) values.push(Math.abs(k * step) < step * 1e-9 ? 0 : k * step);
  }
  const maxAbs = Math.max(...values.map(Math.abs), 0);
  let exponent = 0;
  if (maxAbs >= 1e4 || (maxAbs > 0 && maxAbs < 1e-3)) exponent = Math.floor(Math.log10(maxAbs));
  const scale = Math.pow(10, exponent);
  const sc = step / scale;
  const dec = Math.max(0, Math.min(6, -Math.floor(Math.log10(sc) + 1e-9) + (Math.abs(sc / Math.pow(10, Math.floor(Math.log10(sc) + 1e-9)) - 2.5) < 1e-6 ? 1 : 0)));
  const labels = values.map((v) => {
    const x = v / scale;
    const s = trimZeros(x.toFixed(dec));
    return s === '-0' ? '0' : s;
  });
  // minor ticks: quarters or fifths of a step
  const minor: number[] = [];
  const parts = Math.abs(step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9)) - 2) < 1e-9 ? 4 : 5;
  if (values.length > 1) {
    for (let v = values[0] - step; v <= r.hi + 1e-12; v += step / parts) if (v >= r.lo - 1e-12) minor.push(v);
  }
  return { values, labels, exponent, minor };
}

/** decade ticks for a log axis; labels 10^{k} */
export function logTicks(r: Range): Ticks {
  const a = Math.floor(Math.log10(r.lo) + 1e-9), b = Math.ceil(Math.log10(r.hi) - 1e-9);
  const every = b - a > 10 ? Math.ceil((b - a) / 8) : 1;
  const values: number[] = [], labels: string[] = [], minor: number[] = [];
  for (let k = a; k <= b; k++) {
    const v = Math.pow(10, k);
    if ((k - a) % every === 0 && v >= r.lo * 0.999 && v <= r.hi * 1.001) { values.push(v); labels.push(`10^{${k}}`); }
    if (every === 1) for (let m = 2; m <= 9; m++) { const x = m * v; if (x > r.lo && x < r.hi) minor.push(x); }
  }
  return { values, labels, exponent: 0, minor };
}

export interface DataBox { x: Range; y: Range }

function seriesExtent(s: Series): { x0: number; x1: number; y0: number; y1: number } {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let k = 0; k < s.x.length; k++) {
    const x = s.x[k], y = s.y[k];
    if (Number.isFinite(x)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    if (Number.isFinite(y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if ((s.type === 'stem' || s.type === 'bar' || s.type === 'area') && Number.isFinite(y0)) { y0 = Math.min(y0, s.base ?? 0); y1 = Math.max(y1, s.base ?? 0); }
  if (s.type === 'bar' && s.x.length) {
    const xs = [...s.x].sort((a, b) => a - b);
    let gap = Infinity;
    for (let k = 1; k < xs.length; k++) if (xs[k] > xs[k - 1]) gap = Math.min(gap, xs[k] - xs[k - 1]);
    const w = (Number.isFinite(gap) ? gap : 1) * (s.barWidth ?? 0.8) / 2;
    x0 -= w * 1.25; x1 += w * 1.25;
  }
  return { x0, x1, y0, y1 };
}

/** the data limits an axes shows */
export function dataBox(ax: Axes, pxW: number, pxH: number): DataBox {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of ax.series) {
    if (ax.xscale === 'log' || ax.yscale === 'log') {
      for (let k = 0; k < s.x.length; k++) {
        const x = s.x[k], y = s.y[k];
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        if (ax.xscale === 'log' && x <= 0) continue;
        if (ax.yscale === 'log' && y <= 0) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      continue;
    }
    const e = seriesExtent(s);
    x0 = Math.min(x0, e.x0); x1 = Math.max(x1, e.x1); y0 = Math.min(y0, e.y0); y1 = Math.max(y1, e.y1);
  }
  for (const p of ax.patches ?? []) for (let k = 0; k < p.x.length; k++) { x0 = Math.min(x0, p.x[k]); x1 = Math.max(x1, p.x[k]); y0 = Math.min(y0, p.y[k]); y1 = Math.max(y1, p.y[k]); }
  for (const r of ax.refs) { if (r.kind === 'x') { x0 = Math.min(x0, r.v); x1 = Math.max(x1, r.v); } else { y0 = Math.min(y0, r.v); y1 = Math.max(y1, r.v); } }
  if (!Number.isFinite(x0)) { x0 = 0; x1 = 1; }
  if (!Number.isFinite(y0)) { y0 = 0; y1 = 1; }
  const tx = Math.max(3, Math.min(10, Math.round(pxW / 75))), ty = Math.max(3, Math.min(10, Math.round(pxH / 45)));
  let x: Range, y: Range;
  if (ax.xlim) x = { lo: ax.xlim[0], hi: ax.xlim[1] };
  else if (ax.xscale === 'log') x = { lo: Math.pow(10, Math.floor(Math.log10(x0))), hi: Math.pow(10, Math.ceil(Math.log10(x1))) };
  else if (ax.tight) x = x0 === x1 ? niceRange(x0, x1, tx) : { lo: x0, hi: x1 };
  else x = niceRange(x0, x1, tx);
  if (ax.ylim) y = { lo: ax.ylim[0], hi: ax.ylim[1] };
  else if (ax.yscale === 'log') y = { lo: Math.pow(10, Math.floor(Math.log10(y0))), hi: Math.pow(10, Math.ceil(Math.log10(y1))) };
  else if (ax.tight) y = y0 === y1 ? niceRange(y0, y1, ty) : { lo: y0, hi: y1 };
  else if (ax.kind === 'bode-phase' && y1 - y0 > 30) {
    // phase axes step in 45 or 90 degrees
    const st = y1 - y0 > 360 ? 90 : 45;
    y = { lo: Math.floor(y0 / st) * st, hi: Math.ceil(y1 / st) * st };
    if (y.hi - y.lo < 90) { y.lo -= st; y.hi += st; }
  } else y = niceRange(y0, y1, ty);
  if (x.lo === x.hi) x = { lo: x.lo - 1, hi: x.hi + 1 };
  if (y.lo === y.hi) y = { lo: y.lo - 1, hi: y.hi + 1 };
  if (ax.equal && ax.xscale === 'linear' && ax.yscale === 'linear') {
    // equal data units per pixel on both axes
    const ux = (x.hi - x.lo) / pxW, uy = (y.hi - y.lo) / pxH;
    if (ux > uy) { const c = (y.lo + y.hi) / 2, h = (ux * pxH) / 2; y = { lo: c - h, hi: c + h }; }
    else { const c = (x.lo + x.hi) / 2, h = (uy * pxW) / 2; x = { lo: c - h, hi: c + h }; }
  }
  return { x, y };
}

export interface Rect { x: number; y: number; w: number; h: number }
/** the outer rectangle of a subplot cell group */
export function cellRect(ax: Axes, W: number, H: number, top: number): Rect {
  const rows = ax.cells.map((p) => Math.floor((p - 1) / ax.n)), cols = ax.cells.map((p) => (p - 1) % ax.n);
  const r0 = Math.min(...rows), r1 = Math.max(...rows), c0 = Math.min(...cols), c1 = Math.max(...cols);
  const cw = W / ax.n, ch = (H - top) / ax.m;
  return { x: c0 * cw, y: top + r0 * ch, w: (c1 - c0 + 1) * cw, h: (r1 - r0 + 1) * ch };
}

// ---- TeX in labels: \omega, ^{2}, _{n}, \pi … ----
const SYMBOLS: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ',
  nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', varphi: 'φ', vartheta: 'ϑ',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  infty: '∞', pm: '±', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', times: '×', cdot: '·', circ: '°', deg: '°',
  partial: '∂', nabla: '∇', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', leftrightarrow: '↔', int: '∫', sum: '∑', sqrt: '√',
  ldots: '…', cdots: '⋯', surd: '√', prime: '′', in: '∈', forall: '∀', exists: '∃', angle: '∠', propto: '∝', equiv: '≡', sim: '∼', mid: '|',
  langle: '⟨', rangle: '⟩', bullet: '•', div: '÷', uparrow: '↑', downarrow: '↓', ast: '∗', star: '⋆', perp: '⊥', copyright: '©',
};
export interface TexPart { text: string; shift: 0 | 1 | -1; italic: boolean; bold: boolean }
/** split a MATLAB TeX string into runs of normal, superscript and subscript text */
export function texParts(s: string): TexPart[] {
  const out: TexPart[] = [];
  let italic = false, bold = false;
  const push = (text: string, shift: 0 | 1 | -1) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.shift === shift && last.italic === italic && last.bold === bold) last.text += text;
    else out.push({ text, shift, italic, bold });
  };
  const readGroup = (i: number): [string, number] => {
    if (s[i] === '{') {
      let depth = 1, j = i + 1, txt = '';
      while (j < s.length && depth) {
        if (s[j] === '{') depth++;
        else if (s[j] === '}') { depth--; if (!depth) break; }
        txt += s[j++];
      }
      return [txt, j + 1];
    }
    if (s[i] === '\\') {
      const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
      if (m) return [m[0], i + m[0].length];
    }
    return [s[i] ?? '', i + 1];
  };
  const plain = (t: string) => t.replace(/\\([A-Za-z]+)/g, (m, w: string) => SYMBOLS[w] ?? m).replace(/\\([{}_^\\$%&#])/g, '$1');
  let i = 0, buf = '';
  while (i < s.length) {
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([A-Za-z]+)\s?/.exec(s.slice(i));
      if (m) {
        const w = m[1];
        if (w === 'it' || w === 'bf' || w === 'rm') {
          push(buf, 0); buf = '';
          if (w === 'it') italic = true; else if (w === 'bf') bold = true; else { italic = false; bold = false; }
          i += m[0].length;
          continue;
        }
        if (SYMBOLS[w]) { buf += SYMBOLS[w]; i += m[0].length; continue; }
        // \pit: the longest known name at the start, then plain letters (MATLAB's TeX reads it that way)
        let k = w.length - 1;
        while (k > 0 && !SYMBOLS[w.slice(0, k)]) k--;
        if (k > 0) { buf += SYMBOLS[w.slice(0, k)] + w.slice(k); i += 1 + w.length; continue; }
        buf += `\\${w}`;
        i += 1 + w.length;
        continue;
      }
      if (i + 1 < s.length) { buf += s[i + 1]; i += 2; continue; }
    }
    if (c === '^' || c === '_') {
      push(buf, 0); buf = '';
      const [g, j] = readGroup(i + 1);
      push(plain(g), c === '^' ? 1 : -1);
      i = j;
      continue;
    }
    if (c === '{' || c === '}') { i++; continue; }
    buf += c;
    i++;
  }
  push(buf, 0);
  return out;
}

/** rough text width for layout, in px */
export function textWidth(s: string, size: number): number {
  let w = 0;
  for (const p of texParts(s)) w += p.text.length * size * (p.shift ? 0.4 : 0.56);
  return w;
}

export function figureHasTitle(f: Figure) { return !!f.sgtitle; }
