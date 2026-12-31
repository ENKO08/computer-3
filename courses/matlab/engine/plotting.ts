// The figure model that plot, stem, step, bode, … write into. It holds plain data, so the
// page can draw it as an SVG figure that looks like a MATLAB figure window.
import { type Gfx, type Value, err, num, row, str, toMat, toStr } from './values';

export const COLOR_ORDER = ['#0072BD', '#D95319', '#EDB120', '#7E2F8E', '#77AC30', '#4DBEEE', '#A2142F'];
export const NAMED: Record<string, string> = {
  r: '#FF0000', g: '#00FF00', b: '#0000FF', c: '#00FFFF', m: '#FF00FF', y: '#FFFF00', k: '#000000', w: '#FFFFFF',
  red: '#FF0000', green: '#00FF00', blue: '#0000FF', cyan: '#00FFFF', magenta: '#FF00FF', yellow: '#FFFF00', black: '#000000', white: '#FFFFFF',
};

export type SeriesType = 'line' | 'stem' | 'stairs' | 'bar' | 'scatter' | 'area';
export interface Series {
  id: number;
  type: SeriesType;
  x: number[];
  y: number[];
  color: string;
  lineStyle: string;
  lineWidth: number;
  marker: string;
  markerSize: number;
  markerFace: string;
  name?: string;
  base?: number;
  arrows?: boolean;
  /** helper lines (asymptotes, the -1 point) stay out of the legend */
  legend?: boolean;
  barWidth?: number;
  /** datatip label, e.g. the system name */
  label?: string;
  /** a value per point for the datatip: the gain on a root locus, the frequency on a Nyquist plot */
  aux?: number[];
  /** a second value per point: the imaginary part of a root locus point */
  aux2?: number[];
}
export interface TextItem { x: number; y: number; s: string; color?: string; size?: number; halign?: 'left' | 'center' | 'right' }
export interface RefLine { kind: 'x' | 'y'; v: number; color: string; style: string; width: number; label?: string }
export interface StepInfoMarks { system: string; color: string; peak?: [number, number]; settle?: [number, number]; rise?: [number, number, number]; final?: number }
export type AxesKind = '' | 'step' | 'impulse' | 'bode-mag' | 'bode-phase' | 'rlocus' | 'pzmap' | 'nyquist' | 'lsim' | 'zplane' | 'freqz-mag' | 'freqz-phase' | 'impz';

export interface Axes {
  id: number;
  /** subplot(m, n, cells) */
  m: number;
  n: number;
  cells: number[];
  series: Series[];
  texts: TextItem[];
  refs: RefLine[];
  title: string[];
  xlabel: string;
  ylabel: string;
  legend: { on: boolean; labels: string[] | null; loc: string };
  xlim: [number, number] | null;
  ylim: [number, number] | null;
  xscale: 'linear' | 'log';
  yscale: 'linear' | 'log';
  gridOn: boolean;
  minorGrid: boolean;
  box: boolean;
  equal: boolean;
  tight: boolean;
  off: boolean;
  hold: boolean;
  colorIndex: number;
  xticks: number[] | null;
  yticks: number[] | null;
  kind: AxesKind;
  /** names for the datatip, e.g. ['Time (seconds)', 'Amplitude'] */
  tipLabels?: [string, string];
  /** dotted lines through the origin (root locus, pole-zero maps, Nyquist) */
  originLines?: boolean;
  unitCircle?: boolean;
  sgrid?: boolean;
  zgrid?: boolean;
  /** step-response characteristics the page can switch on */
  stepMarks?: StepInfoMarks[];
  hideXTicks?: boolean;
  fontSize?: number;
  /** a filled patch (design regions) */
  patches?: { x: number[]; y: number[]; color: string; alpha: number }[];
}

export interface Figure {
  id: number;
  axes: Axes[];
  current: number;
  name?: string;
  sgtitle?: string;
}

let AXES_ID = 1;
export function newAxes(m = 1, n = 1, cells = [1]): Axes {
  return {
    id: AXES_ID++, m, n, cells, series: [], texts: [], refs: [], title: [], xlabel: '', ylabel: '',
    legend: { on: false, labels: null, loc: 'northeast' }, xlim: null, ylim: null, xscale: 'linear', yscale: 'linear',
    gridOn: false, minorGrid: false, box: true, equal: false, tight: false, off: false, hold: false, colorIndex: 0,
    xticks: null, yticks: null, kind: '',
  };
}

export function resetAxes(a: Axes) {
  const fresh = newAxes(a.m, a.n, a.cells);
  Object.assign(a, { ...fresh, id: a.id, hold: a.hold });
}

export class PlotState {
  figures: Figure[] = [];
  current = -1;
  lineId = 1;
  /** handles: line id -> series */
  lines = new Map<number, { fig: number; ax: number; s: Series }>();

  gcf(): Figure {
    if (this.current < 0 || !this.figures[this.current]) {
      const f: Figure = { id: this.figures.reduce((m, x) => Math.max(m, x.id), 0) + 1, axes: [], current: -1 };
      this.figures.push(f);
      this.current = this.figures.length - 1;
    }
    return this.figures[this.current];
  }
  figure(id?: number): Figure {
    if (id != null) {
      const k = this.figures.findIndex((f) => f.id === id);
      if (k >= 0) { this.current = k; return this.figures[k]; }
      if (this.figures.length >= 20) err('This lab shows at most 20 figures. Use close all to start again.');
      const f: Figure = { id, axes: [], current: -1 };
      this.figures.push(f);
      this.figures.sort((a, b) => a.id - b.id);
      this.current = this.figures.indexOf(f);
      return f;
    }
    if (this.figures.length >= 20) err('This lab shows at most 20 figures. Use close all to start again.');
    const f: Figure = { id: this.figures.reduce((m, x) => Math.max(m, x.id), 0) + 1, axes: [], current: -1 };
    this.figures.push(f);
    this.current = this.figures.length - 1;
    return f;
  }
  gca(): Axes {
    const f = this.gcf();
    if (f.current < 0 || !f.axes[f.current]) {
      f.axes.push(newAxes());
      f.current = f.axes.length - 1;
    }
    return f.axes[f.current];
  }
  subplot(m: number, n: number, cells: number[]): Axes {
    if (!(m >= 1 && n >= 1) || cells.some((p) => !(p >= 1 && p <= m * n && Number.isInteger(p)))) {
      err(`Index exceeds number of subplots: subplot(${m}, ${n}, p) takes p from 1 to ${m * n}.`, 'subplot');
    }
    const f = this.gcf();
    const key = (a: Axes) => `${a.m},${a.n},${a.cells.join(' ')}`;
    const want = `${m},${n},${[...cells].sort((a, b) => a - b).join(' ')}`;
    const k = f.axes.findIndex((a) => key(a) === want);
    if (k >= 0) { f.current = k; return f.axes[k]; }
    // a new subplot removes the axes it overlaps, as in MATLAB
    const rect = (mm: number, nn: number, cs: number[]) => {
      const rs = cs.map((p) => Math.floor((p - 1) / nn)), cl = cs.map((p) => (p - 1) % nn);
      return [Math.min(...cl) / nn, Math.min(...rs) / mm, (Math.max(...cl) + 1) / nn, (Math.max(...rs) + 1) / mm];
    };
    const [x0, y0, x1, y1] = rect(m, n, cells);
    f.axes = f.axes.filter((a) => {
      const [a0, b0, a1, b1] = rect(a.m, a.n, a.cells);
      return a1 <= x0 + 1e-9 || a0 >= x1 - 1e-9 || b1 <= y0 + 1e-9 || b0 >= y1 - 1e-9;
    });
    const ax = newAxes(m, n, [...cells].sort((a, b) => a - b));
    f.axes.push(ax);
    f.current = f.axes.length - 1;
    return ax;
  }
  /** start a new plot in the current axes unless hold is on */
  prepare(): Axes {
    const a = this.gca();
    if (!a.hold) resetAxes(a);
    return a;
  }
  nextColor(a: Axes): string {
    const c = COLOR_ORDER[a.colorIndex % COLOR_ORDER.length];
    a.colorIndex++;
    return c;
  }
  add(a: Axes, s: Omit<Series, 'id'>): Series {
    if (a.series.length >= 400) err('This lab draws at most 400 lines in one axes.');
    const full: Series = { ...s, id: this.lineId++ };
    a.series.push(full);
    this.lines.set(full.id, { fig: this.gcf().id, ax: a.id, s: full });
    return full;
  }
  clf() {
    const f = this.gcf();
    f.axes = [];
    f.current = -1;
    f.sgtitle = undefined;
  }
  close(which: 'all' | number | null) {
    if (which === 'all') { this.figures = []; this.current = -1; return; }
    if (which === null) {
      if (this.current >= 0) this.figures.splice(this.current, 1);
    } else {
      const k = this.figures.findIndex((f) => f.id === which);
      if (k >= 0) this.figures.splice(k, 1);
    }
    this.current = this.figures.length - 1;
  }

  // ---- graphics handles ----
  handle(kind: Gfx['kind'], id: number): Gfx { return { k: 'gfx', kind, id }; }
  seriesOf(h: Gfx): Series | null {
    return h.kind === 'line' ? this.lines.get(h.id)?.s ?? null : null;
  }
  axesOf(h: Gfx): Axes | null {
    if (h.kind !== 'axes') return null;
    for (const f of this.figures) for (const a of f.axes) if (a.id === h.id) return a;
    return null;
  }
  describe(h: Gfx): string[] {
    const s = this.seriesOf(h);
    if (s) {
      return [
        `              Color: [${hexRgb(s.color).map((v) => v.toFixed(4)).join(' ')}]`,
        `          LineStyle: '${s.lineStyle}'`,
        `          LineWidth: ${s.lineWidth.toFixed(4)}`,
        `             Marker: '${s.marker}'`,
        `         MarkerSize: ${s.markerSize}`,
        `    MarkerFaceColor: '${s.markerFace}'`,
        `              XData: [1×${s.x.length} double]`,
        `              YData: [1×${s.y.length} double]`,
      ];
    }
    const a = this.axesOf(h);
    if (a) return [`    XLim: [${(a.xlim ?? [0, 1]).join(' ')}]`, `    YLim: [${(a.ylim ?? [0, 1]).join(' ')}]`, `  XScale: '${a.xscale}'`, `  YScale: '${a.yscale}'`];
    return [`    Number: ${h.id}`];
  }
  getProp(h: Gfx, name: string): Value {
    const p = name.toLowerCase();
    const s = this.seriesOf(h);
    if (s) {
      if (p === 'xdata') return row(s.x);
      if (p === 'ydata') return row(s.y);
      if (p === 'color') return row(hexRgb(s.color));
      if (p === 'linewidth') return num(s.lineWidth);
      if (p === 'linestyle') return str(s.lineStyle);
      if (p === 'displayname') return str(s.name ?? '');
    }
    const a = this.axesOf(h);
    if (a) {
      if (p === 'xlim') return row(a.xlim ?? [0, 1]);
      if (p === 'ylim') return row(a.ylim ?? [0, 1]);
    }
    return err(`Unrecognized property '${name}'.`);
  }
  setProp(h: Gfx, name: string, v: Value) {
    const p = name.toLowerCase();
    const s = this.seriesOf(h);
    if (s) {
      if (p === 'linewidth') s.lineWidth = toMat(v).re[0];
      else if (p === 'color') s.color = colorOf(v);
      else if (p === 'linestyle') s.lineStyle = toStr(v);
      else if (p === 'marker') s.marker = toStr(v);
      else if (p === 'markersize') s.markerSize = toMat(v).re[0];
      else if (p === 'markerfacecolor') s.markerFace = colorOf(v);
      else if (p === 'displayname') s.name = toStr(v);
      else if (p === 'xdata') s.x = Array.from(toMat(v).re);
      else if (p === 'ydata') s.y = Array.from(toMat(v).re);
      else if (p === 'visible') { if (toStr(v) === 'off') s.y = s.y.map(() => NaN); }
      return;
    }
    const a = this.axesOf(h);
    if (a) {
      const m = () => toMat(v);
      if (p === 'xlim') a.xlim = [m().re[0], m().re[1]];
      else if (p === 'ylim') a.ylim = [m().re[0], m().re[1]];
      else if (p === 'xscale') a.xscale = toStr(v) === 'log' ? 'log' : 'linear';
      else if (p === 'yscale') a.yscale = toStr(v) === 'log' ? 'log' : 'linear';
      else if (p === 'xgrid' || p === 'ygrid') a.gridOn = toStr(v) === 'on';
      else if (p === 'xminorgrid' || p === 'yminorgrid') a.minorGrid = toStr(v) === 'on';
      else if (p === 'box') a.box = toStr(v) === 'on';
      else if (p === 'xtick') a.xticks = Array.from(m().re);
      else if (p === 'ytick') a.yticks = Array.from(m().re);
      else if (p === 'fontsize') a.fontSize = m().re[0];
      return;
    }
  }
}

export function hexRgb(h: string): [number, number, number] {
  const x = parseInt(h.slice(1), 16);
  return [((x >> 16) & 255) / 255, ((x >> 8) & 255) / 255, (x & 255) / 255];
}
export function rgbHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}
export function colorOf(v: Value): string {
  if (v.k === 'mat' && v.cls === 'char') {
    const s = toStr(v).toLowerCase();
    if (NAMED[s]) return NAMED[s];
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
    return err(`'${s}' is not a valid color. Use a letter such as 'r', a name such as 'blue', or [r g b] with values from 0 to 1.`);
  }
  const m = toMat(v);
  if (m.r * m.c !== 3) err("A color is written as [r g b] with values from 0 to 1, or as a letter such as 'r'.");
  if (Math.max(...m.re) > 1) return rgbHex(m.re[0] / 255, m.re[1] / 255, m.re[2] / 255);
  return rgbHex(m.re[0], m.re[1], m.re[2]);
}

export interface LineSpec { color?: string; lineStyle?: string; marker?: string }
const MARKERS = ['o', '+', '*', '.', 'x', 's', 'd', '^', 'v', '<', '>', 'p', 'h', '_', '|'];
const MARKER_NAMES: Record<string, string> = { square: 's', diamond: 'd', pentagram: 'p', hexagram: 'h', none: 'none', circle: 'o' };

/** 'r--o' → color, line style, marker; null if the text is not a line spec */
export function parseLineSpec(s: string): LineSpec | null {
  if (!s) return null;
  if (MARKER_NAMES[s]) return { marker: MARKER_NAMES[s] };
  const out: LineSpec = {};
  let i = 0;
  while (i < s.length) {
    const two = s.slice(i, i + 2);
    if (two === '--' || two === '-.') { if (out.lineStyle) return null; out.lineStyle = two; i += 2; continue; }
    const c = s[i];
    if (c === '-' || c === ':') { if (out.lineStyle) return null; out.lineStyle = c; i++; continue; }
    if ('rgbcmykw'.includes(c)) { if (out.color) return null; out.color = NAMED[c]; i++; continue; }
    if (MARKERS.includes(c)) { if (out.marker) return null; out.marker = c; i++; continue; }
    return null;
  }
  return out;
}
