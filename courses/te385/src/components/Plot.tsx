import { type ReactNode, type RefObject, useEffect, useId, useRef, useState } from 'react';
import { num } from '../lib/frac';
import { cx, type Tone } from './ui';

export const STROKE: Record<Tone, string> = { data: 'stroke-data', addr: 'stroke-addr', ctrl: 'stroke-ctrl', alert: 'stroke-alert', ink: 'stroke-ink', mute: 'stroke-mute' };
export const FILL: Record<Tone, string> = { data: 'fill-data', addr: 'fill-addr', ctrl: 'fill-ctrl', alert: 'fill-alert', ink: 'fill-ink', mute: 'fill-mute' };
const BG: Record<Tone, string> = { data: 'bg-data', addr: 'bg-addr', ctrl: 'bg-ctrl', alert: 'bg-alert', ink: 'bg-ink', mute: 'bg-mute' };

export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth || 600);
    const o = new ResizeObserver(() => setW(el.clientWidth || 600));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, w];
}

export interface Tick {
  v: number;
  t?: string;
}
export function niceTicks(a: number, b: number, want: number): Tick[] {
  const raw = (b - a) / Math.max(1, want);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw - 1e-12)!;
  const out: Tick[] = [];
  for (let k = Math.ceil(a / step - 1e-9); k * step <= b + 1e-9 && out.length < 60; k++) out.push({ v: Number((k * step).toPrecision(10)) });
  return out;
}

/** Drop labels that would touch, starting from the ones nearest 0. */
function spaced(ticks: Tick[], X: (v: number) => number): Tick[] {
  const kept: { t: Tick; x: number; half: number }[] = [];
  for (const t of [...ticks].sort((a, b) => Math.abs(a.v) - Math.abs(b.v))) {
    const half = ((t.t ?? num(t.v, 4)).length * 7.9) / 2 + 4;
    const x = X(t.v);
    if (kept.every((k) => Math.abs(k.x - x) >= k.half + half)) kept.push({ t, x, half });
  }
  return kept.map((k) => k.t);
}

export interface Frame {
  X: (v: number) => number;
  Y: (v: number) => number;
  x: [number, number];
  y: [number, number];
  /** Plot area in pixels. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export interface Hover {
  x: number;
  head: string;
  rows: { name: string; value: string; tone: Tone }[];
}

/** Axes, grid, crosshair and tooltip. Whatever goes inside gets the pixel mapping. */
export function Plot({
  x,
  y,
  height = 200,
  xName,
  legend,
  label,
  ticksX,
  ticksY,
  hover,
  children,
}: {
  x: [number, number];
  y: [number, number];
  height?: number;
  xName: string;
  legend?: { name: ReactNode; tone: Tone; dashed?: boolean }[];
  /** Read out by screen readers instead of the drawing. */
  label: string;
  ticksX?: Tick[];
  ticksY?: Tick[];
  hover?: (x: number) => Hover | null;
  children: (f: Frame) => ReactNode;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const clip = useId();
  const [at, setAt] = useState<Hover | null>(null);
  const left = 44;
  const right = w - 10;
  const top = 10;
  const bottom = height - 26;
  const X = (v: number) => left + ((v - x[0]) / (x[1] - x[0])) * (right - left);
  const Y = (v: number) => bottom - ((v - y[0]) / (y[1] - y[0])) * (bottom - top);
  const f: Frame = { X, Y, x, y, left, right, top, bottom };
  const xt = spaced(ticksX ?? niceTicks(x[0], x[1], Math.max(3, Math.floor((right - left) / 62))), X);
  const yt = ticksY ?? niceTicks(y[0], y[1], Math.max(2, Math.floor((bottom - top) / 40)));
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!hover) return;
    const r = e.currentTarget.getBoundingClientRect();
    const v = x[0] + ((e.clientX - r.left - left) / (right - left)) * (x[1] - x[0]);
    setAt(v >= x[0] && v <= x[1] ? hover(v) : null);
  };
  const zeroX = x[0] <= 0 && x[1] >= 0;
  return (
    // inline-size containment: the drawing follows the space it is given and never pushes it wider
    <figure className="min-w-0" style={{ containerType: 'inline-size' }}>
      {legend && (
        <figcaption className="mb-1 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
          {legend.map((l, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className={cx('h-[3px] w-5 rounded', l.dashed ? 'border-t-2 border-dashed border-current opacity-80' : BG[l.tone], l.dashed && (l.tone === 'addr' ? 'text-addr' : l.tone === 'alert' ? 'text-alert' : 'text-mute'))} />
              {l.name}
            </span>
          ))}
        </figcaption>
      )}
      <div ref={ref} className="relative">
        <svg role="img" aria-label={label} width={w} height={height + 14} className="block touch-pan-y" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
          <clipPath id={clip}>
            <rect x={left} y={top - 6} width={Math.max(0, right - left)} height={bottom - top + 12} />
          </clipPath>
          {yt.map((t) => (
            <g key={t.v}>
              <line x1={left} x2={right} y1={Y(t.v)} y2={Y(t.v)} className={t.v === 0 ? 'stroke-mute' : 'stroke-line'} strokeWidth={1} />
              <text x={left - 7} y={Y(t.v) + 4.5} textAnchor="end" className="fill-mute text-[13px]">
                {num(t.v, 3)}
              </text>
            </g>
          ))}
          {xt.map((t) => (
            <g key={t.v}>
              <line x1={X(t.v)} x2={X(t.v)} y1={bottom} y2={bottom + 4} className="stroke-mute" />
              <text x={X(t.v)} y={bottom + 19} textAnchor="middle" className="fill-mute text-[13px]">
                {t.t ?? num(t.v, 4)}
              </text>
            </g>
          ))}
          {zeroX && <line x1={X(0)} x2={X(0)} y1={top} y2={bottom} className="stroke-mute" strokeWidth={1} />}
          <g clipPath={`url(#${clip})`}>{children(f)}</g>
          <text x={right} y={height + 9} textAnchor="end" className="fill-mute text-[13px]">
            {xName}
          </text>
          {at && <line x1={X(at.x)} x2={X(at.x)} y1={top} y2={bottom} className="stroke-ink" strokeDasharray="3 3" />}
        </svg>
        {at && (
          <div className="pointer-events-none absolute top-1 z-10 rounded-md border border-line bg-raise px-3 py-2 text-sm whitespace-nowrap shadow-lg" style={X(at.x) < w / 2 ? { left: X(at.x) + 10 } : { right: w - X(at.x) + 10 }}>
            <div className="font-mono text-mute">{at.head}</div>
            {at.rows.map((r) => (
              <div key={r.name} className="flex items-center gap-2">
                <span className={cx('h-[3px] w-3 rounded', BG[r.tone])} />
                <span className="text-mute">{r.name}</span>
                <span className="ml-auto pl-3 font-mono font-bold">{r.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}

/** Path of y = g(x) across the plot. Jumps of a pulse come out as upright edges. */
export function curve(f: Frame, g: (x: number) => number, from = f.x[0], to = f.x[1]): string {
  const n = Math.max(2, Math.ceil((f.X(to) - f.X(from)) / 0.75));
  const lim = (f.y[1] - f.y[0]) * 4;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = from + ((to - from) * i) / n;
    const v = g(x);
    if (!Number.isFinite(v)) continue;
    d += `${d ? 'L' : 'M'}${f.X(x).toFixed(1)} ${f.Y(Math.min(f.y[1] + lim, Math.max(f.y[0] - lim, v))).toFixed(1)}`;
  }
  return d;
}
/** The same, closed down to the axis, for shading. */
export const areaUnder = (f: Frame, g: (x: number) => number, from: number, to: number): string => (to <= from ? '' : `${curve(f, g, from, to)}L${f.X(to).toFixed(1)} ${f.Y(0).toFixed(1)}L${f.X(from).toFixed(1)} ${f.Y(0).toFixed(1)}Z`);

export const Curve = ({ d, tone, dashed, width = 2.25 }: { d: string; tone: Tone; dashed?: boolean; width?: number }) => <path d={d} fill="none" className={STROKE[tone]} strokeWidth={width} strokeDasharray={dashed ? '6 5' : undefined} strokeLinejoin="round" />;

export function Stems({ f, points, tone, active, labels }: { f: Frame; points: { n: number; v: number }[]; tone: Tone; active?: number | null; labels?: boolean }) {
  const r = Math.min(5, Math.max(2.5, (f.right - f.left) / (points.length * 3.2 || 1)));
  return (
    <>
      {points.map(({ n, v }) => {
        const up = v >= 0;
        const y = f.Y(Math.min(f.y[1] * 1.5 + 1e3, Math.max(f.y[0] * 1.5 - 1e3, v)));
        return (
          <g key={n}>
            <line x1={f.X(n)} x2={f.X(n)} y1={f.Y(0)} y2={y} className={STROKE[tone]} strokeWidth={2} />
            <circle cx={f.X(n)} cy={y} r={r} className={cx(FILL[tone], 'stroke-card')} strokeWidth={1.5} />
            {active === n && <circle cx={f.X(n)} cy={y} r={r + 5} fill="none" className="stroke-ink" strokeWidth={2} />}
            {labels && (
              <text x={f.X(n)} y={y + (up ? -10 : 20)} textAnchor="middle" className="fill-ink stroke-card text-[13px]" strokeWidth={4} style={{ paintOrder: 'stroke' }}>
                {num(v, 3)}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

/** A y range that holds the values, always shows 0, and leaves room for labels. */
export function room(values: number[], pad = 0.15): [number, number] {
  const ok = values.filter(Number.isFinite);
  const hi = Math.max(0, ...ok);
  const lo = Math.min(0, ...ok);
  const span = hi - lo || 1;
  return [lo < 0 ? lo - span * pad : -span * 0.06, hi > 0 ? hi + span * pad : span * 0.06];
}

/** Integer ticks for sequences, thinned out when crowded. */
export const intTicks = (a: number, b: number, every = Math.ceil((b - a) / 14)): Tick[] => {
  const out: Tick[] = [];
  for (let n = Math.ceil(a); n <= b; n++) if (n % every === 0) out.push({ v: n });
  return out;
};
