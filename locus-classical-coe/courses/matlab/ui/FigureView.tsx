// Draws a figure from the engine as an SVG that looks like a MATLAB figure window: white axes on a
// light grey figure, MATLAB's colour order, box, inward ticks, TeX labels, legends and datatips.
import { useMemo, useRef, useState } from 'react';
import type { Axes, Figure, Series } from '../engine/plotting';
import { type DataBox, type Range, type Rect, cellRect, dataBox, linearTicks, logTicks, texParts, textWidth } from './layout';

export interface Marks { peak: boolean; settle: boolean; rise: boolean; final: boolean }
const FONT = 'Helvetica, Arial, "Liberation Sans", sans-serif';
const INK = '#262626';

function Tex({ s, x, y, size, anchor = 'start', weight, fill = INK, rotate = false }: { s: string; x: number; y: number; size: number; anchor?: 'start' | 'middle' | 'end'; weight?: number; fill?: string; rotate?: boolean }) {
  const parts = texParts(s);
  let cur = 0;
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} fontWeight={weight} fill={fill} fontFamily={FONT} transform={rotate ? `rotate(-90 ${x} ${y})` : undefined}>
      {parts.map((p, i) => {
        const target = p.shift === 1 ? -size * 0.4 : p.shift === -1 ? size * 0.22 : 0;
        const dy = target - cur;
        cur = target;
        return <tspan key={i} dy={dy ? dy.toFixed(2) : undefined} fontSize={p.shift ? size * 0.72 : undefined} fontStyle={p.italic ? 'italic' : undefined} fontWeight={p.bold ? 700 : undefined}>{p.text}</tspan>;
      })}
    </text>
  );
}

const DASH: Record<string, string | undefined> = { '-': undefined, '--': '6 4', ':': '1.2 2.8', '-.': '6 3 1.2 3' };

function markerShape(m: string, x: number, y: number, size: number, color: string, face: string, width: number, key: string | number) {
  const r = size * 0.55;
  const fill = face === 'none' ? 'none' : face;
  const sw = Math.max(0.8, width);
  switch (m) {
    case 'o': return <circle key={key} cx={x} cy={y} r={r} fill={fill} stroke={color} strokeWidth={sw} />;
    case '.': return <circle key={key} cx={x} cy={y} r={Math.max(1.6, size * 0.28)} fill={color} />;
    case 'x': return <path key={key} d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`} stroke={color} strokeWidth={sw} />;
    case '+': return <path key={key} d={`M${x - r} ${y}L${x + r} ${y}M${x} ${y - r}L${x} ${y + r}`} stroke={color} strokeWidth={sw} />;
    case '*': return <path key={key} d={`M${x - r} ${y}L${x + r} ${y}M${x} ${y - r}L${x} ${y + r}M${x - r * 0.7} ${y - r * 0.7}L${x + r * 0.7} ${y + r * 0.7}M${x - r * 0.7} ${y + r * 0.7}L${x + r * 0.7} ${y - r * 0.7}`} stroke={color} strokeWidth={sw} />;
    case 's': return <rect key={key} x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} fill={fill} stroke={color} strokeWidth={sw} />;
    case 'd': return <path key={key} d={`M${x} ${y - r * 1.2}L${x + r} ${y}L${x} ${y + r * 1.2}L${x - r} ${y}Z`} fill={fill} stroke={color} strokeWidth={sw} />;
    case '^': return <path key={key} d={`M${x} ${y - r * 1.1}L${x + r} ${y + r * 0.8}L${x - r} ${y + r * 0.8}Z`} fill={fill} stroke={color} strokeWidth={sw} />;
    case 'v': return <path key={key} d={`M${x} ${y + r * 1.1}L${x + r} ${y - r * 0.8}L${x - r} ${y - r * 0.8}Z`} fill={fill} stroke={color} strokeWidth={sw} />;
    case '<': return <path key={key} d={`M${x - r * 1.1} ${y}L${x + r * 0.8} ${y - r}L${x + r * 0.8} ${y + r}Z`} fill={fill} stroke={color} strokeWidth={sw} />;
    case '>': return <path key={key} d={`M${x + r * 1.1} ${y}L${x - r * 0.8} ${y - r}L${x - r * 0.8} ${y + r}Z`} fill={fill} stroke={color} strokeWidth={sw} />;
    case 'p': case 'h': {
      const n = m === 'p' ? 5 : 6, pts: string[] = [];
      for (let k = 0; k < 2 * n; k++) { const a = (Math.PI * k) / n - Math.PI / 2, rr = k % 2 ? r * 0.45 : r * 1.15; pts.push(`${x + rr * Math.cos(a)},${y + rr * Math.sin(a)}`); }
      return <polygon key={key} points={pts.join(' ')} fill={fill} stroke={color} strokeWidth={sw} />;
    }
    case '_': return <path key={key} d={`M${x - r} ${y}L${x + r} ${y}`} stroke={color} strokeWidth={sw} />;
    case '|': return <path key={key} d={`M${x} ${y - r}L${x} ${y + r}`} stroke={color} strokeWidth={sw} />;
    default: return null;
  }
}

interface Geo {
  ax: Axes;
  inner: Rect;
  box: DataBox;
  X: (v: number) => number;
  Y: (v: number) => number;
  fs: number;
}

const fmt4 = (v: number) => {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? 'NaN' : v > 0 ? 'Inf' : '-Inf';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e5 || a < 1e-4) return v.toExponential(3).replace(/\.?0+e/, 'e');
  return String(Number(v.toPrecision(4)));
};
const cfmt = (re: number, im: number) => (Math.abs(im) < 1e-12 * Math.max(1, Math.abs(re)) ? fmt4(re) : `${fmt4(re)} ${im < 0 ? '-' : '+'} ${fmt4(Math.abs(im))}i`);

/** the lines of a datatip, as MATLAB's response plots label them */
function tipLines(ax: Axes, s: Series, k: number): string[] {
  const x = s.x[k], y = s.y[k];
  const sys = s.label ? [`System: ${s.label}`] : [];
  if (ax.kind === 'rlocus') {
    const K = s.aux?.[k] ?? NaN;
    const wn = Math.hypot(x, y), z = wn ? -x / wn : 1;
    const os = z > 0 && z < 1 ? 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : z <= 0 ? NaN : 0;
    return [...sys, `Gain: ${Number.isFinite(K) ? fmt4(K) : K > 0 ? 'Inf' : '0'}`, `Pole: ${cfmt(x, y)}`, `Damping: ${fmt4(z)}`, `Overshoot (%): ${Number.isFinite(os) ? fmt4(os) : 'NaN'}`, `Frequency (rad/s): ${fmt4(wn)}`];
  }
  if (ax.kind === 'pzmap') {
    const wn = Math.hypot(x, y), z = wn ? -x / wn : 1;
    return [...sys, `${s.marker === 'o' ? 'Zero' : 'Pole'}: ${cfmt(x, y)}`, `Damping: ${fmt4(z)}`, `Frequency (rad/s): ${fmt4(wn)}`];
  }
  if (ax.kind === 'nyquist') return [...sys, `Real: ${fmt4(x)}`, `Imag: ${fmt4(y)}`, ...(s.aux ? [`Frequency (rad/s): ${fmt4(s.aux[k])}`] : [])];
  if (ax.kind === 'zplane') return [`${s.marker === 'o' ? 'Zero' : 'Pole'}: ${cfmt(x, y)}`, `|${s.marker === 'o' ? 'z' : 'p'}|: ${fmt4(Math.hypot(x, y))}`];
  if (ax.tipLabels) return [...sys, `${ax.tipLabels[0]}: ${fmt4(x)}`, `${ax.tipLabels[1]}: ${fmt4(y)}`];
  return [`X ${fmt4(x)}`, `Y ${fmt4(y)}`];
}

function useGeo(ax: Axes, outer: Rect, fs: number): Geo {
  return useMemo(() => {
    const titleH = ax.title.filter(Boolean).length * (fs + 5);
    const pre = { x: outer.x + 60, y: outer.y + 14 + titleH, w: Math.max(40, outer.w - 80), h: Math.max(40, outer.h - 50 - titleH) };
    let box = dataBox(ax, pre.w, pre.h);
    const yt = ax.yscale === 'log' ? logTicks(box.y) : linearTicks(box.y, Math.max(3, Math.round(pre.h / 45)), ax.yticks);
    const ylw = ax.off ? 0 : Math.max(...yt.labels.map((l) => textWidth(l, fs)), 8);
    const left = ax.off ? 8 : ylw + 9 + (ax.ylabel ? fs * 1.55 : 0) + 4;
    const legendOutside = ax.legend.on && /outside/.test(ax.legend.loc) && /east/.test(ax.legend.loc);
    const right = 12 + (legendOutside ? 110 : 0);
    const bottom = ax.off ? 8 : (ax.hideXTicks ? 6 : fs + 9) + (ax.xlabel ? fs * 1.45 : 0) + 4;
    const top = 10 + titleH;
    const inner = { x: outer.x + left, y: outer.y + top, w: Math.max(30, outer.w - left - right), h: Math.max(30, outer.h - top - bottom) };
    if (ax.equal) box = dataBox(ax, inner.w, inner.h);
    const lx = ax.xscale === 'log', ly = ax.yscale === 'log';
    const tx = (v: number) => (lx ? Math.log10(v) : v), ty = (v: number) => (ly ? Math.log10(v) : v);
    const x0 = tx(box.x.lo), x1 = tx(box.x.hi), y0 = ty(box.y.lo), y1 = ty(box.y.hi);
    const X = (v: number) => inner.x + ((tx(v) - x0) / (x1 - x0)) * inner.w;
    const Y = (v: number) => inner.y + inner.h - ((ty(v) - y0) / (y1 - y0)) * inner.h;
    return { ax, inner, box, X, Y, fs };
  }, [ax, outer.x, outer.y, outer.w, outer.h, fs]);
}

function pathOf(s: Series, X: (v: number) => number, Y: (v: number) => number, logX: boolean, logY: boolean, stairs: boolean): string {
  let d = '';
  let pen = false;
  let px = 0, py = 0;
  const n = s.x.length;
  for (let k = 0; k < n; k++) {
    const xv = s.x[k], yv = s.y[k];
    const bad = !Number.isFinite(xv) || !Number.isFinite(yv) || (logX && xv <= 0) || (logY && yv <= 0);
    if (bad) { pen = false; continue; }
    let x = X(xv), y = Y(yv);
    x = Math.max(-1e5, Math.min(1e5, x)); y = Math.max(-1e5, Math.min(1e5, y));
    if (!pen) { d += `M${x.toFixed(2)} ${y.toFixed(2)}`; pen = true; }
    else if (stairs) d += `L${x.toFixed(2)} ${py.toFixed(2)}L${x.toFixed(2)} ${y.toFixed(2)}`;
    else d += `L${x.toFixed(2)} ${y.toFixed(2)}`;
    px = x; py = y;
  }
  void px;
  return d;
}

function arrowsOn(s: Series, X: (v: number) => number, Y: (v: number) => number, color: string, key: string) {
  // two arrowheads along the curve, at a third and two thirds of its length on screen
  const pts: [number, number][] = [];
  for (let k = 0; k < s.x.length; k++) if (Number.isFinite(s.x[k]) && Number.isFinite(s.y[k])) pts.push([X(s.x[k]), Y(s.y[k])]);
  if (pts.length < 3) return null;
  const len: number[] = [0];
  for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const total = len[len.length - 1];
  const out = [];
  for (const frac of [0.3, 0.7]) {
    const target = total * frac;
    let k = len.findIndex((l) => l >= target);
    if (k < 1) k = 1;
    const [x1, y1] = pts[k - 1], [x2, y2] = pts[k];
    const a = Math.atan2(y2 - y1, x2 - x1);
    const L = 7;
    const p = `M${x2} ${y2}L${x2 - L * Math.cos(a - 0.45)} ${y2 - L * Math.sin(a - 0.45)}L${x2 - L * Math.cos(a + 0.45)} ${y2 - L * Math.sin(a + 0.45)}Z`;
    out.push(<path key={`${key}-${frac}`} d={p} fill={color} />);
  }
  return out;
}

function AxesView({ g, clipId, marks, hover }: { g: Geo; clipId: string; marks?: Marks; hover: { s: number; k: number } | null }) {
  const { ax, inner, box, X, Y, fs } = g;
  const lx = ax.xscale === 'log', ly = ax.yscale === 'log';
  const xt = lx ? logTicks(box.x) : linearTicks(box.x, Math.max(3, Math.min(10, Math.round(inner.w / 75))), ax.xticks);
  const yt = ly ? logTicks(box.y) : linearTicks(box.y, Math.max(3, Math.min(10, Math.round(inner.h / 45))), ax.yticks);
  const tickLen = Math.max(3, Math.min(inner.w, inner.h) * 0.012);
  const els: JSX.Element[] = [];
  const inX = (v: number) => v >= box.x.lo - 1e-12 * Math.abs(box.x.lo || 1) && v <= box.x.hi + 1e-12 * Math.abs(box.x.hi || 1);
  const inY = (v: number) => v >= box.y.lo - 1e-12 * Math.abs(box.y.lo || 1) && v <= box.y.hi + 1e-12 * Math.abs(box.y.hi || 1);

  if (!ax.off) els.push(<rect key="bg" x={inner.x} y={inner.y} width={inner.w} height={inner.h} fill="#FFFFFF" />);
  // grids
  if (ax.gridOn && !ax.off) {
    const minor = ax.minorGrid || lx || ly;
    if (minor) {
      if (lx || ax.minorGrid) for (const v of xt.minor) els.push(<line key={`mgx${v}`} x1={X(v)} x2={X(v)} y1={inner.y} y2={inner.y + inner.h} stroke={INK} strokeOpacity={0.1} strokeWidth={0.5} strokeDasharray="1 2" />);
      if (ly || ax.minorGrid) for (const v of yt.minor) els.push(<line key={`mgy${v}`} y1={Y(v)} y2={Y(v)} x1={inner.x} x2={inner.x + inner.w} stroke={INK} strokeOpacity={0.1} strokeWidth={0.5} strokeDasharray="1 2" />);
    }
    for (const v of xt.values) if (inX(v)) els.push(<line key={`gx${v}`} x1={X(v)} x2={X(v)} y1={inner.y} y2={inner.y + inner.h} stroke={INK} strokeOpacity={0.15} strokeWidth={0.6} />);
    for (const v of yt.values) if (inY(v)) els.push(<line key={`gy${v}`} y1={Y(v)} y2={Y(v)} x1={inner.x} x2={inner.x + inner.w} stroke={INK} strokeOpacity={0.15} strokeWidth={0.6} />);
  }
  const clip = `url(#${clipId})`;
  const content: JSX.Element[] = [];
  // design-region patches, sgrid, unit circle and the dotted axes through the origin
  for (const [i, p] of (ax.patches ?? []).entries()) content.push(<polygon key={`patch${i}`} points={p.x.map((x, k) => `${X(x)},${Y(p.y[k])}`).join(' ')} fill={p.color} fillOpacity={p.alpha} />);
  if (ax.sgrid && !lx && !ly) {
    const vals = (ax as Axes & { sgridVals?: { z: number[]; w: number[] } }).sgridVals;
    const R = Math.hypot(Math.max(Math.abs(box.x.lo), Math.abs(box.x.hi)), Math.max(Math.abs(box.y.lo), Math.abs(box.y.hi))) * 1.5;
    const zs = vals?.z ?? [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];
    for (const z of zs) {
      const s2 = Math.sqrt(Math.max(0, 1 - z * z));
      for (const sg of [1, -1]) content.push(<line key={`z${z}${sg}`} x1={X(0)} y1={Y(0)} x2={X(-z * R)} y2={Y(sg * s2 * R)} stroke="#808080" strokeWidth={0.5} strokeDasharray="1.2 2.4" />);
      const lr = Math.min(Math.abs(box.y.hi), Math.abs(box.x.lo)) * 0.9;
      if (lr > 0 && box.y.hi > 0) content.push(<text key={`zl${z}`} x={X(-z * lr)} y={Y(s2 * lr)} fontSize={fs * 0.72} fill="#808080" fontFamily={FONT}>{z}</text>);
    }
    const step = linearTicks({ lo: 0, hi: Math.max(Math.abs(box.x.lo), box.y.hi) }, 5, null).values.filter((v) => v > 0);
    for (const w of vals?.w ?? step) {
      const pts: string[] = [];
      for (let k = 0; k <= 60; k++) { const a = Math.PI / 2 + (Math.PI * k) / 60; pts.push(`${X(w * Math.cos(a))},${Y(w * Math.sin(a))}`); }
      content.push(<polyline key={`w${w}`} points={pts.join(' ')} fill="none" stroke="#808080" strokeWidth={0.5} strokeDasharray="1.2 2.4" />);
      if (-w >= box.x.lo) content.push(<text key={`wl${w}`} x={X(-w)} y={Y(0) + fs * 0.9} fontSize={fs * 0.72} fill="#808080" textAnchor="middle" fontFamily={FONT}>{Number(w.toPrecision(3))}</text>);
    }
  }
  if (ax.unitCircle) {
    const pts: string[] = [];
    for (let k = 0; k <= 180; k++) { const a = (2 * Math.PI * k) / 180; pts.push(`${X(Math.cos(a))},${Y(Math.sin(a))}`); }
    content.push(<polyline key="uc" points={pts.join(' ')} fill="none" stroke={ax.kind === 'zplane' ? '#0072BD' : INK} strokeOpacity={ax.kind === 'zplane' ? 1 : 0.6} strokeWidth={0.6} strokeDasharray="1.2 2.4" />);
  }
  if (ax.originLines) {
    if (inX(0) && !lx) content.push(<line key="ox" x1={X(0)} x2={X(0)} y1={inner.y} y2={inner.y + inner.h} stroke={INK} strokeOpacity={0.7} strokeWidth={0.6} strokeDasharray="1.2 2.4" />);
    if (inY(0) && !ly) content.push(<line key="oy" y1={Y(0)} y2={Y(0)} x1={inner.x} x2={inner.x + inner.w} stroke={INK} strokeOpacity={0.7} strokeWidth={0.6} strokeDasharray="1.2 2.4" />);
  }
  // data
  ax.series.forEach((s, i) => {
    const w = Math.max(0.6, s.lineWidth * 1.15 + 0.35);
    const dash = DASH[s.lineStyle];
    if (s.type === 'line' || s.type === 'stairs' || s.type === 'scatter') {
      if (s.lineStyle !== 'none' && s.type !== 'scatter') content.push(<path key={`l${i}`} d={pathOf(s, X, Y, lx, ly, s.type === 'stairs')} fill="none" stroke={s.color} strokeWidth={w} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap={s.lineStyle === ':' ? 'round' : 'butt'} />);
      if (s.arrows) { const a = arrowsOn(s, X, Y, s.color, `a${i}`); if (a) content.push(...a); }
    } else if (s.type === 'stem') {
      const base = s.base ?? 0;
      const yb = ly ? Y(Math.max(box.y.lo, 1e-300)) : Y(base);
      let d = '';
      for (let k = 0; k < s.x.length; k++) if (Number.isFinite(s.x[k]) && Number.isFinite(s.y[k])) d += `M${X(s.x[k]).toFixed(2)} ${yb.toFixed(2)}L${X(s.x[k]).toFixed(2)} ${Y(s.y[k]).toFixed(2)}`;
      content.push(<path key={`st${i}`} d={d} stroke={s.color} strokeWidth={w} strokeDasharray={dash} fill="none" />);
      if (inY(base)) content.push(<line key={`bl${i}`} x1={inner.x} x2={inner.x + inner.w} y1={yb} y2={yb} stroke={INK} strokeWidth={0.6} />);
    } else if (s.type === 'bar') {
      const xs = [...s.x].sort((a, b) => a - b);
      let gap = Infinity;
      for (let k = 1; k < xs.length; k++) if (xs[k] > xs[k - 1]) gap = Math.min(gap, xs[k] - xs[k - 1]);
      const half = (Number.isFinite(gap) ? gap : 1) * (s.barWidth ?? 0.8) / 2;
      for (let k = 0; k < s.x.length; k++) {
        if (!Number.isFinite(s.y[k])) continue;
        const xa = X(s.x[k] - half), xb = X(s.x[k] + half), y0 = Y(s.base ?? 0), y1 = Y(s.y[k]);
        content.push(<rect key={`b${i}-${k}`} x={Math.min(xa, xb)} y={Math.min(y0, y1)} width={Math.abs(xb - xa)} height={Math.abs(y1 - y0)} fill={s.color} stroke={INK} strokeWidth={0.5} />);
      }
    } else if (s.type === 'area') {
      const pts = s.x.map((x, k) => `${X(x)},${Y(s.y[k])}`);
      if (pts.length) content.push(<polygon key={`ar${i}`} points={[`${X(s.x[0])},${Y(s.base ?? 0)}`, ...pts, `${X(s.x[s.x.length - 1])},${Y(s.base ?? 0)}`].join(' ')} fill={s.color} stroke={INK} strokeWidth={0.5} />);
    }
    if (s.marker !== 'none' && s.marker) {
      const ms: JSX.Element[] = [];
      const step = s.x.length > 3000 ? Math.ceil(s.x.length / 3000) : 1;
      for (let k = 0; k < s.x.length; k += step) {
        const xv = s.x[k], yv = s.y[k];
        if (!Number.isFinite(xv) || !Number.isFinite(yv) || (lx && xv <= 0) || (ly && yv <= 0)) continue;
        const el = markerShape(s.marker, X(xv), Y(yv), s.markerSize, s.color, s.markerFace, s.type === 'scatter' ? 0.6 : w, `${i}-${k}`);
        if (el) ms.push(el);
      }
      content.push(<g key={`m${i}`}>{ms}</g>);
    }
  });
  // xline / yline
  ax.refs.forEach((r, i) => {
    const dash = DASH[r.style];
    if (r.kind === 'x' && inX(r.v)) {
      content.push(<line key={`rx${i}`} x1={X(r.v)} x2={X(r.v)} y1={inner.y} y2={inner.y + inner.h} stroke={r.color} strokeWidth={Math.max(0.6, r.width * 1.2)} strokeDasharray={dash} />);
      if (r.label) content.push(<g key={`rxl${i}`}><Tex s={r.label} x={X(r.v) - 3} y={inner.y + 4} size={fs * 0.85} anchor="end" fill={r.color} rotate /></g>);
    } else if (r.kind === 'y' && inY(r.v)) {
      content.push(<line key={`ry${i}`} y1={Y(r.v)} y2={Y(r.v)} x1={inner.x} x2={inner.x + inner.w} stroke={r.color} strokeWidth={Math.max(0.6, r.width * 1.2)} strokeDasharray={dash} />);
      if (r.label) content.push(<g key={`ryl${i}`}><Tex s={r.label} x={inner.x + inner.w - 4} y={Y(r.v) - 4} size={fs * 0.85} anchor="end" fill={r.color} /></g>);
    }
  });
  // step characteristics
  if (marks && ax.stepMarks) {
    ax.stepMarks.forEach((m, i) => {
      const c = m.color;
      const dot = (x: number, y: number, key: string, label: string, below = false) => {
        content.push(<line key={`${key}v`} x1={X(x)} x2={X(x)} y1={Y(y)} y2={inner.y + inner.h} stroke={c} strokeWidth={0.7} strokeDasharray="1.2 2.4" />);
        content.push(<line key={`${key}h`} x1={inner.x} x2={X(x)} y1={Y(y)} y2={Y(y)} stroke={c} strokeWidth={0.7} strokeDasharray="1.2 2.4" />);
        content.push(<circle key={`${key}d`} cx={X(x)} cy={Y(y)} r={3.6} fill={c} stroke="#FFFFFF" strokeWidth={0.8} />);
        // keep the label inside the axes, on a white halo so it reads over grid lines and curves
        const ty = Y(y) + (below || Y(y) - fs < inner.y ? fs * 1.15 : -7);
        const right = X(x) + 8 + label.length * fs * 0.45 > inner.x + inner.w;
        content.push(<text key={`${key}t`} x={right ? X(x) - 8 : X(x) + 8} y={ty} textAnchor={right ? 'end' : 'start'} fontSize={fs * 0.8} fill={c} fontFamily={FONT} stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">{label}</text>);
      };
      if (marks.final && m.final !== undefined && Number.isFinite(m.final)) content.push(<line key={`fin${i}`} x1={inner.x} x2={inner.x + inner.w} y1={Y(m.final)} y2={Y(m.final)} stroke={c} strokeWidth={0.8} strokeDasharray="5 3" />);
      if (marks.final && m.final !== undefined && Number.isFinite(m.final)) content.push(<text key={`fint${i}`} x={inner.x + inner.w - 4} y={Y(m.final) + fs * 1.1} fontSize={fs * 0.8} textAnchor="end" fill={c} fontFamily={FONT} stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">Final value {fmt4(m.final)}</text>);
      if (marks.peak && m.peak) dot(m.peak[0], m.peak[1], `pk${i}`, `Peak ${fmt4(m.peak[1])} at ${fmt4(m.peak[0])} s`);
      if (marks.settle && m.settle) dot(m.settle[0], m.settle[1], `se${i}`, `Settling ${fmt4(m.settle[0])} s`, true);
      if (marks.rise && m.rise) {
        const [t10, t90, y90] = m.rise;
        dot(t90, y90, `ri${i}`, `Rise time ${fmt4(t90 - t10)} s`, true);
        content.push(<circle key={`ri10${i}`} cx={X(t10)} cy={Y(y90 / 9)} r={3} fill={c} stroke="#FFFFFF" strokeWidth={0.8} />);
      }
    });
  }
  // text
  ax.texts.forEach((t, i) => {
    if (!Number.isFinite(t.x) || !Number.isFinite(t.y)) return;
    content.push(<g key={`tx${i}`}><Tex s={t.s} x={X(t.x)} y={Y(t.y) + fs * 0.35} size={t.size ? t.size * 1.25 : fs} fill={t.color ?? INK} anchor={t.halign === 'center' ? 'middle' : t.halign === 'right' ? 'end' : 'start'} /></g>);
  });
  // hovered point
  if (hover) {
    const s = ax.series[hover.s];
    if (s) content.push(<circle key="hov" cx={X(s.x[hover.k])} cy={Y(s.y[hover.k])} r={4.2} fill={s.color} stroke="#000" strokeWidth={0.9} />);
  }
  els.push(<g key="content" clipPath={clip}>{content}</g>);

  if (!ax.off) {
    // box and ticks (MATLAB draws ticks inside the box)
    const bx = inner.x, by = inner.y, bw = inner.w, bh = inner.h;
    els.push(<path key="box" d={ax.box ? `M${bx} ${by}H${bx + bw}V${by + bh}H${bx}Z` : `M${bx} ${by}V${by + bh}H${bx + bw}`} fill="none" stroke={INK} strokeWidth={0.75} />);
    const tk: string[] = [];
    for (const v of xt.values) if (inX(v)) { const x = X(v); tk.push(`M${x} ${by + bh}v${-tickLen}`); if (ax.box) tk.push(`M${x} ${by}v${tickLen}`); }
    for (const v of yt.values) if (inY(v)) { const y = Y(v); tk.push(`M${bx} ${y}h${tickLen}`); if (ax.box) tk.push(`M${bx + bw} ${y}h${-tickLen}`); }
    if (lx) for (const v of xt.minor) { const x = X(v); tk.push(`M${x} ${by + bh}v${-tickLen * 0.55}`); if (ax.box) tk.push(`M${x} ${by}v${tickLen * 0.55}`); }
    if (ly) for (const v of yt.minor) { const y = Y(v); tk.push(`M${bx} ${y}h${tickLen * 0.55}`); if (ax.box) tk.push(`M${bx + bw} ${y}h${-tickLen * 0.55}`); }
    els.push(<path key="ticks" d={tk.join('')} stroke={INK} strokeWidth={0.75} fill="none" />);
    if (!ax.hideXTicks) {
      xt.values.forEach((v, i) => { if (inX(v)) els.push(<g key={`xl${i}`}><Tex s={xt.labels[i]} x={X(v)} y={by + bh + fs + 3} size={fs} anchor="middle" /></g>); });
      if (xt.exponent) els.push(<g key="xexp"><Tex s={`\\times10^{${xt.exponent}}`} x={bx + bw} y={by + bh + fs * 2.3} size={fs} anchor="end" /></g>);
    }
    yt.values.forEach((v, i) => { if (inY(v)) els.push(<g key={`yl${i}`}><Tex s={yt.labels[i]} x={bx - 5} y={Y(v) + fs * 0.36} size={fs} anchor="end" /></g>); });
    if (yt.exponent) els.push(<g key="yexp"><Tex s={`\\times10^{${yt.exponent}}`} x={bx} y={by - 4} size={fs} anchor="start" /></g>);
    if (ax.xlabel) els.push(<g key="xlab"><Tex s={ax.xlabel} x={bx + bw / 2} y={by + bh + (ax.hideXTicks ? fs + 4 : fs * 2.45 + 2)} size={fs * 1.05} anchor="middle" /></g>);
    if (ax.ylabel) {
      const ylw = Math.max(...yt.labels.map((l) => textWidth(l, fs)), 8);
      els.push(<g key="ylab"><Tex s={ax.ylabel} x={bx - ylw - 12} y={by + bh / 2} size={fs * 1.05} anchor="middle" rotate /></g>);
    }
  }
  ax.title.forEach((t, i) => {
    if (!t) return;
    const n = ax.title.filter(Boolean).length;
    els.push(<g key={`ti${i}`}><Tex s={t} x={inner.x + inner.w / 2} y={inner.y - 7 - (n - 1 - i) * (fs + 5)} size={i === 0 ? fs * 1.1 : fs * 0.95} weight={i === 0 ? 700 : 400} anchor="middle" /></g>);
  });
  // legend
  if (ax.legend.on) {
    const entries = ax.series.filter((s) => s.legend !== false);
    const labels = entries.map((s, i) => ax.legend.labels?.[i] ?? s.name ?? `data${i + 1}`).slice(0, ax.legend.labels ? ax.legend.labels.length : entries.length);
    if (labels.length) {
      const lfs = fs * 0.92;
      const rowH = lfs + 6;
      const sample = 26;
      const wmax = Math.max(...labels.map((l) => textWidth(l, lfs)));
      const lw = sample + 10 + wmax + 10, lh = labels.length * rowH + 6;
      const loc = ax.legend.loc;
      let lx0 = inner.x + inner.w - lw - 8, ly0 = inner.y + 8;
      if (/west/.test(loc)) lx0 = inner.x + 8;
      if (/^south/.test(loc)) ly0 = inner.y + inner.h - lh - 8;
      if (loc === 'north' || loc === 'south') lx0 = inner.x + (inner.w - lw) / 2;
      if (loc === 'east' || loc === 'west') ly0 = inner.y + (inner.h - lh) / 2;
      if (/outside/.test(loc) && /east/.test(loc)) lx0 = inner.x + inner.w + 10;
      const showBox = (ax.legend as { box?: boolean }).box !== false;
      els.push(<rect key="lg" x={lx0} y={ly0} width={lw} height={lh} fill="#FFFFFF" stroke={showBox ? INK : 'none'} strokeWidth={0.6} />);
      labels.forEach((l, i) => {
        const s = entries[i];
        if (!s) return;
        const cy = ly0 + 3 + rowH * i + rowH / 2;
        if (s.type === 'bar' || s.type === 'area') els.push(<rect key={`lgs${i}`} x={lx0 + 8} y={cy - 4} width={sample - 6} height={8} fill={s.color} stroke={INK} strokeWidth={0.5} />);
        else if (s.lineStyle !== 'none' || s.type === 'stem') els.push(<line key={`lgs${i}`} x1={lx0 + 6} x2={lx0 + 6 + sample} y1={cy} y2={cy} stroke={s.color} strokeWidth={Math.max(0.6, s.lineWidth * 1.15 + 0.35)} strokeDasharray={DASH[s.lineStyle]} />);
        if (s.marker && s.marker !== 'none') els.push(<g key={`lgm${i}`}>{markerShape(s.marker, lx0 + 6 + sample / 2, cy, s.markerSize, s.color, s.markerFace, 0.8, 'm')}</g>);
        els.push(<g key={`lgt${i}`}><Tex s={l} x={lx0 + sample + 12} y={cy + lfs * 0.35} size={lfs} /></g>);
      });
    }
  }
  return <g>{els}</g>;
}

export function FigureView({ fig, width, height, marks, title = true }: { fig: Figure; width: number; height?: number; marks?: Marks; title?: boolean }) {
  const W = Math.max(260, Math.round(width));
  // subplots stacked in rows need room on a narrow screen
  const rows = Math.max(1, ...fig.axes.map((a) => a.m));
  const H = Math.round(height ?? Math.max(220, W * 0.75, rows > 1 ? rows * 175 : 0));
  const fs = Math.max(10, Math.min(13, (W / 560) * 12.5));
  const top = fig.sgtitle ? fs * 2 : 0;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<{ a: number; s: number; k: number; x: number; y: number } | null>(null);
  const ids = useMemo(() => Math.random().toString(36).slice(2, 8), []);
  const geos = fig.axes.map((ax) => ({ ax, outer: cellRect(ax, W, H, top) }));
  // geometry for each axes (hooks need a stable count: the list rarely changes between renders)
  const G = geos.map(({ ax, outer }) => <AxesGeo key={ax.id} ax={ax} outer={outer} fs={fs} clipId={`c${ids}${ax.id}`} marks={marks} hover={hover && hover.a === ax.id ? hover : null} onHover={(h) => setHover(h)} svg={svgRef} />);
  return (
    <div className="select-none" style={{ width: W }}>
      {title && (
        <div className="flex h-7 items-center gap-2 rounded-t-md border border-b-0 border-[#C8C8C8] bg-[#E6E6E6] px-2.5 text-[12px] text-[#333]" style={{ fontFamily: FONT }}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden><path d="M1 13 L5 7 L8 10 L12 3 L15 13 Z" fill="#E16737" /><path d="M5 7 L8 10 L12 3" fill="none" stroke="#B4441C" strokeWidth="1" /></svg>
          <span>Figure {fig.id}{fig.name ? `: ${fig.name}` : ''}</span>
        </div>
      )}
      <svg ref={svgRef} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className={`block ${title ? 'rounded-b-md border border-t-0 border-[#C8C8C8]' : ''}`} style={{ background: '#F0F0F0', touchAction: 'pan-y' }} onPointerLeave={() => setHover(null)} role="img" aria-label={`Figure ${fig.id}: ${fig.axes.map((a) => a.title[0] || a.kind || 'plot').join(', ')}`}>
        <defs>
          {geos.map(({ ax }) => <ClipFor key={ax.id} id={`c${ids}${ax.id}`} ax={ax} outer={cellRect(ax, W, H, top)} fs={fs} />)}
        </defs>
        {fig.sgtitle && <Tex s={fig.sgtitle} x={W / 2} y={fs * 1.4} size={fs * 1.15} weight={700} anchor="middle" />}
        {G}
        {hover && <TipBox fig={fig} hover={hover} W={W} H={H} fs={fs} />}
      </svg>
    </div>
  );
}

function ClipFor({ id, ax, outer, fs }: { id: string; ax: Axes; outer: Rect; fs: number }) {
  const g = useGeo(ax, outer, fs);
  return <clipPath id={id}><rect x={g.inner.x} y={g.inner.y} width={g.inner.w} height={g.inner.h} /></clipPath>;
}

function AxesGeo({ ax, outer, fs, clipId, marks, hover, onHover, svg }: { ax: Axes; outer: Rect; fs: number; clipId: string; marks?: Marks; hover: { s: number; k: number } | null; onHover: (h: { a: number; s: number; k: number; x: number; y: number } | null) => void; svg: React.RefObject<SVGSVGElement> }) {
  const g = useGeo(ax, outer, fs);
  const move = (e: React.PointerEvent) => {
    const el = svg.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * el.viewBox.baseVal.width, py = ((e.clientY - r.top) / r.height) * el.viewBox.baseVal.height;
    let best = { s: -1, k: -1, d: 24 * 24 };
    ax.series.forEach((s, si) => {
      const n = s.x.length;
      const step = n > 6000 ? Math.ceil(n / 6000) : 1;
      for (let k = 0; k < n; k += step) {
        const xv = s.x[k], yv = s.y[k];
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
        const dx = g.X(xv) - px, dy = g.Y(yv) - py;
        const d = dx * dx + dy * dy;
        if (d < best.d) best = { s: si, k, d };
      }
    });
    if (best.s >= 0) onHover({ a: ax.id, s: best.s, k: best.k, x: g.X(ax.series[best.s].x[best.k]), y: g.Y(ax.series[best.s].y[best.k]) });
    else onHover(null);
  };
  return (
    <g>
      <AxesView g={g} clipId={clipId} marks={marks} hover={hover} />
      <rect x={g.inner.x} y={g.inner.y} width={g.inner.w} height={g.inner.h} fill="transparent" onPointerMove={move} onPointerDown={move} style={{ cursor: 'crosshair' }} />
    </g>
  );
}

function TipBox({ fig, hover, W, H, fs }: { fig: Figure; hover: { a: number; s: number; k: number; x: number; y: number }; W: number; H: number; fs: number }) {
  const ax = fig.axes.find((a) => a.id === hover.a);
  const s = ax?.series[hover.s];
  if (!ax || !s) return null;
  const lines = tipLines(ax, s, hover.k);
  const tfs = fs * 0.88;
  const w = Math.max(...lines.map((l) => l.length * tfs * 0.56)) + 14, h = lines.length * (tfs + 4) + 8;
  let x = hover.x + 10, y = hover.y - h - 10;
  if (x + w > W - 2) x = hover.x - w - 10;
  if (y < 2) y = hover.y + 12;
  if (y + h > H - 2) y = H - h - 2;
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={w} height={h} fill="#FFFFFF" fillOpacity={0.96} stroke="#4D4D4D" strokeWidth={0.8} rx={1} />
      {lines.map((l, i) => {
        // label in normal weight, value in bold, as MATLAB's datatips show them
        const c = l.indexOf(': ');
        const [k, v] = c >= 0 ? [l.slice(0, c + 1), l.slice(c + 2)] : [l.split(' ')[0], l.slice(l.indexOf(' ') + 1)];
        return (
          <text key={i} x={x + 7} y={y + 6 + (i + 1) * (tfs + 4) - 4} fontSize={tfs} fontFamily={FONT} fill="#262626">
            <tspan>{k} </tspan><tspan fontWeight={700}>{v}</tspan>
          </text>
        );
      })}
    </g>
  );
}

/** an SVG figure as a PNG download */
export async function savePng(svg: SVGSVGElement, name: string) {
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('image')); img.src = url; });
  const c = document.createElement('canvas');
  const sc = 2;
  c.width = svg.viewBox.baseVal.width * sc;
  c.height = svg.viewBox.baseVal.height * sc;
  const g = c.getContext('2d')!;
  g.scale(sc, sc);
  g.drawImage(img, 0, 0);
  URL.revokeObjectURL(url);
  const a = document.createElement('a');
  a.download = name;
  a.href = c.toDataURL('image/png');
  a.click();
}
export type { Range };
