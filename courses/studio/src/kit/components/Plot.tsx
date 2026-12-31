// A small SVG chart for every course: lines, step functions, bars, shaded areas, points and markers,
// with tidy axes. Data coordinates in, a responsive picture out (viewBox, width 100 %).
import { ReactNode, useId, useRef } from 'react';

export type Pt = [number, number];
export interface Series { pts: Pt[]; color?: string; width?: number; dash?: string; label?: string; labelAt?: number; opacity?: number }
export interface Bar { x: number; y: number; w?: number; color?: string; label?: string; opacity?: number; y0?: number }
export interface Area { pts: Pt[]; base?: number; color?: string; opacity?: number }
export interface Dot { x: number; y: number; color?: string; r?: number; hollow?: boolean; label?: string }
export interface Rule { v: number; color?: string; dash?: string; label?: string }
export interface Scales { x: (v: number) => number; y: (v: number) => number; ix: (px: number) => number; iy: (py: number) => number; W: number; H: number; box: { l: number; r: number; t: number; b: number } }

const ACC = 'rgb(var(--accent))';

/** A rule can be faint, but its label has to be readable: drop the alpha (faint ink becomes the dim text colour). */
const labelColor = (c?: string) => (!c || c.startsWith('rgb(var(--t-ink) /') ? 'rgb(var(--t-dim))' : c.replace(/^rgb\((var\([\w-]+\)) \/.*$/, 'rgb($1)'));

export function niceStep(range: number, target = 5) {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}

export function fmtTick(v: number) {
  if (Math.abs(v) < 1e-12) return '0';
  const a = Math.abs(v);
  if (a >= 1e5 || a < 1e-3) return v.toExponential(0).replace('e+', 'e');
  return String(+v.toPrecision(6));
}

function ticks(lo: number, hi: number, step?: number) {
  const s = step ?? niceStep(hi - lo);
  const out: number[] = [];
  for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-9; v += s) out.push(+v.toPrecision(12));
  return out;
}

export function Plot(props: {
  xr: [number, number]; yr: [number, number]; h?: number; w?: number;
  xl?: ReactNode; yl?: ReactNode;
  xticks?: number[] | { v: number; label: string }[]; yticks?: number[] | { v: number; label: string }[];
  xstep?: number; ystep?: number; grid?: boolean;
  series?: Series[]; steps?: Series[]; bars?: Bar[]; areas?: Area[]; dots?: Dot[]; vlines?: Rule[]; hlines?: Rule[];
  extra?: (s: Scales) => ReactNode; under?: (s: Scales) => ReactNode;
  onPointer?: (x: number, y: number, kind: 'down' | 'move' | 'up' | 'leave') => void;
  className?: string; label?: string;
}) {
  const { xr, yr, h = 260, w = 640, grid = true } = props;
  const box = { l: 52, r: 14, t: 14, b: props.xl ? 44 : 30 };
  const W = w, H = h;
  const sx = (v: number) => box.l + ((v - xr[0]) / (xr[1] - xr[0])) * (W - box.l - box.r);
  const sy = (v: number) => H - box.b - ((v - yr[0]) / (yr[1] - yr[0])) * (H - box.t - box.b);
  const ix = (px: number) => xr[0] + ((px - box.l) / (W - box.l - box.r)) * (xr[1] - xr[0]);
  const iy = (py: number) => yr[0] + ((H - box.b - py) / (H - box.t - box.b)) * (yr[1] - yr[0]);
  const S: Scales = { x: sx, y: sy, ix, iy, W, H, box };
  const norm = (t: number[] | { v: number; label: string }[] | undefined, lo: number, hi: number, step?: number) =>
    (t ?? ticks(lo, hi, step)).map((x) => (typeof x === 'number' ? { v: x, label: fmtTick(x) } : x)).filter((x) => x.v >= lo - 1e-9 && x.v <= hi + 1e-9);
  const XT = norm(props.xticks, xr[0], xr[1], props.xstep);
  const YT = norm(props.yticks, yr[0], yr[1], props.ystep);
  const clipY = (v: number) => Math.max(yr[0] - (yr[1] - yr[0]) * 0.05, Math.min(yr[1] + (yr[1] - yr[0]) * 0.05, v));
  const path = (pts: Pt[]) => {
    let d = '', pen = false;
    for (const [x, y] of pts) {
      if (!Number.isFinite(y) || !Number.isFinite(x)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(clipY(y)).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const ref = useRef<SVGSVGElement>(null);
  const cid = 'pc' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const toData = (e: React.PointerEvent) => {
    const svg = ref.current!;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H;
    return [ix(px), iy(py)] as const;
  };
  const ptr = props.onPointer;
  const x0 = sx(Math.max(xr[0], Math.min(xr[1], 0))), y0 = sy(Math.max(yr[0], Math.min(yr[1], 0)));
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className={`block w-full select-none ${props.className ?? ''}`}
      role="img"
      aria-label={props.label}
      style={{ touchAction: ptr ? 'none' : undefined }}
      onPointerDown={ptr ? (e) => { (e.target as Element).setPointerCapture?.(e.pointerId); const [x, y] = toData(e); ptr(x, y, 'down'); } : undefined}
      onPointerMove={ptr ? (e) => { const [x, y] = toData(e); ptr(x, y, 'move'); } : undefined}
      onPointerUp={ptr ? (e) => { const [x, y] = toData(e); ptr(x, y, 'up'); } : undefined}
      onPointerLeave={ptr ? (e) => { const [x, y] = toData(e); ptr(x, y, 'leave'); } : undefined}
    >
      <defs>
        <clipPath id={cid}><rect x={box.l} y={box.t - 2} width={W - box.l - box.r} height={H - box.t - box.b + 4} /></clipPath>
      </defs>
      {grid && XT.map((t) => <line key={`gx${t.v}`} x1={sx(t.v)} x2={sx(t.v)} y1={box.t} y2={H - box.b} stroke="rgb(var(--t-ink) / 0.055)" />)}
      {grid && YT.map((t) => <line key={`gy${t.v}`} x1={box.l} x2={W - box.r} y1={sy(t.v)} y2={sy(t.v)} stroke="rgb(var(--t-ink) / 0.055)" />)}
      <line x1={box.l} x2={W - box.r} y1={y0} y2={y0} stroke="rgb(var(--t-ink) / 0.28)" />
      <line x1={x0} x2={x0} y1={box.t} y2={H - box.b} stroke="rgb(var(--t-ink) / 0.18)" />
      {XT.map((t) => <text key={`tx${t.v}`} x={sx(t.v)} y={H - box.b + 15} textAnchor="middle" fontSize="11" fill="rgb(var(--t-mute))" fontFamily="JetBrains Mono, monospace">{t.label}</text>)}
      {YT.map((t) => <text key={`ty${t.v}`} x={box.l - 7} y={sy(t.v) + 3.5} textAnchor="end" fontSize="11" fill="rgb(var(--t-mute))" fontFamily="JetBrains Mono, monospace">{t.label}</text>)}
      {props.xl && <text x={(box.l + W - box.r) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="rgb(var(--t-dim))">{props.xl}</text>}
      {props.yl && <text x={13} y={(box.t + H - box.b) / 2} textAnchor="middle" fontSize="12" fill="rgb(var(--t-dim))" transform={`rotate(-90 13 ${(box.t + H - box.b) / 2})`}>{props.yl}</text>}
      <g clipPath={`url(#${cid})`}>
        {props.under?.(S)}
        {props.areas?.map((a, i) => {
          if (!a.pts.length) return null;
          const base = a.base ?? 0;
          const d = `M${sx(a.pts[0][0])},${sy(base)}` + a.pts.map(([x, y]) => `L${sx(x).toFixed(1)},${sy(clipY(y)).toFixed(1)}`).join('') + `L${sx(a.pts[a.pts.length - 1][0])},${sy(base)}Z`;
          return <path key={`a${i}`} d={d} fill={a.color ?? ACC} opacity={a.opacity ?? 0.22} />;
        })}
        {props.bars?.map((b, i) => {
          const bw = b.w ?? 0.6;
          const y1 = sy(b.y), yb = sy(b.y0 ?? 0);
          return (
            <g key={`b${i}`}>
              <rect x={sx(b.x - bw / 2)} y={Math.min(y1, yb)} width={Math.max(1, sx(b.x + bw / 2) - sx(b.x - bw / 2))} height={Math.abs(yb - y1)} rx={2} fill={b.color ?? ACC} opacity={b.opacity ?? 0.8} />
              {b.label && <text x={sx(b.x)} y={y1 - 5} textAnchor="middle" fontSize="10.5" fill="rgb(var(--t-ink))" fontFamily="JetBrains Mono, monospace">{b.label}</text>}
            </g>
          );
        })}
        {props.series?.map((s, i) => <path key={`s${i}`} d={path(s.pts)} fill="none" stroke={s.color ?? ACC} strokeWidth={s.width ?? 2.2} strokeDasharray={s.dash} opacity={s.opacity ?? 1} strokeLinejoin="round" strokeLinecap="round" />)}
        {props.steps?.map((s, i) => {
          // a right-continuous staircase: flat runs with a filled dot on the left end, an open dot on the right
          const pts = s.pts;
          return (
            <g key={`st${i}`}>
              {pts.map(([x, y], j) => {
                const xn = j + 1 < pts.length ? pts[j + 1][0] : xr[1];
                return <line key={j} x1={sx(x)} x2={sx(xn)} y1={sy(y)} y2={sy(y)} stroke={s.color ?? ACC} strokeWidth={s.width ?? 2.2} />;
              })}
              {pts.map(([x, y], j) => j > 0 && <circle key={`o${j}`} cx={sx(x)} cy={sy(pts[j - 1][1])} r={3.2} fill="rgb(var(--t-panel))" stroke={s.color ?? ACC} strokeWidth={1.5} />)}
              {pts.map(([x, y], j) => j > 0 && <circle key={`f${j}`} cx={sx(x)} cy={sy(y)} r={3.2} fill={s.color ?? ACC} />)}
            </g>
          );
        })}
        {props.vlines?.map((r, i) => <line key={`v${i}`} x1={sx(r.v)} x2={sx(r.v)} y1={box.t} y2={H - box.b} stroke={r.color ?? 'rgb(var(--t-ink) / 0.45)'} strokeDasharray={r.dash ?? '4 4'} />)}
        {props.hlines?.map((r, i) => <line key={`h${i}`} x1={box.l} x2={W - box.r} y1={sy(r.v)} y2={sy(r.v)} stroke={r.color ?? 'rgb(var(--t-ink) / 0.45)'} strokeDasharray={r.dash ?? '4 4'} />)}
        {props.dots?.map((p, i) => <circle key={`d${i}`} cx={sx(p.x)} cy={sy(p.y)} r={p.r ?? 4.5} fill={p.hollow ? 'rgb(var(--t-panel))' : p.color ?? ACC} stroke={p.color ?? ACC} strokeWidth={p.hollow ? 1.8 : 0} />)}
        {props.extra?.(S)}
      </g>
      {props.vlines?.map((r, i) => r.label && <text key={`vl${i}`} x={sx(r.v) + 4} y={box.t + 11} fontSize="11" fill={labelColor(r.color)}>{r.label}</text>)}
      {props.hlines?.map((r, i) => r.label && <text key={`hl${i}`} x={W - box.r - 4} y={sy(r.v) - 5} textAnchor="end" fontSize="11" fill={labelColor(r.color)}>{r.label}</text>)}
      {props.dots?.map((p, i) => p.label && <text key={`dl${i}`} x={sx(p.x) + 7} y={sy(p.y) - 7} fontSize="11" fill={p.color ?? 'rgb(var(--t-ink))'} fontFamily="JetBrains Mono, monospace">{p.label}</text>)}
      {props.series?.map((s, i) => {
        if (!s.label || !s.pts.length) return null;
        const k = Math.min(s.pts.length - 1, Math.max(0, Math.round((s.labelAt ?? 0.85) * (s.pts.length - 1))));
        const [x, y] = s.pts[k];
        if (!Number.isFinite(y) || y > yr[1] || y < yr[0]) return null;
        return <text key={`sl${i}`} x={sx(x) + 5} y={sy(y) - 6} fontSize="11.5" fill={s.color ?? ACC} fontWeight={600}>{s.label}</text>;
      })}
    </svg>
  );
}

/** n+1 evenly spaced numbers from a to b. */
export const linspace = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Sample f on [a, b]. */
export const sample = (f: (x: number) => number, a: number, b: number, n = 240): Pt[] => linspace(a, b, n).map((x) => [x, f(x)]);
