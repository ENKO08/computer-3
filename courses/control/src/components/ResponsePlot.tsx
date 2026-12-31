import { useEffect, useRef } from 'react';
import { Canvas, redraw } from './canvas/Canvas';
import { COLORS, FONT, labelBox, resolveColor, rgba, arrowHead, dot } from './canvas/theme';
import { frame, smoothRange, drawAxes, drawSeries, fillBetween, Range } from './plotCore';
import { SimStore } from '../store/sim';
import { getPlay, tickPlay } from '../store/playback';
import { inputValue } from '../math/controlMath';
import { fmt } from '../math/format';

/** A step-response number that can be pointed out on the curve. */
export type Spec = 'os' | 'tp' | 'tr' | 'ts';

interface Props {
  store: SimStore;
  height?: number | string;
  compact?: boolean;
  annotate?: boolean;
  playhead?: boolean;
  /** Which number to mark on the curve (full-size plot only). */
  focus?: Spec | null;
}

export function ResponsePlot({ store, height = 300, compact = false, annotate = true, playhead = true, focus = null }: Props) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const pointer = useRef<number | null>(null);
  useEffect(() => { redraw(cvRef.current); }, [focus]);
  const S = useRef<{ range: Range | null; mount: number }>({ range: null, mount: 0 });

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, now: number) => {
    if (!S.current.mount) S.current.mount = now;
    const s = store.get();
    const sys = store.system();
    const resp = sys.shown;
    const H = sys.horizon;
    const unstable = sys.stability.kind === 'unstable';
    const marginal = sys.stability.kind === 'marginal';
    const step = s.input === 'step';
    const fin = Number.isFinite(sys.final) ? sys.final : NaN;

    // ----- target ranges
    let ymin = 0, ymax = 0;
    const n = resp.t.length;
    for (let i = 0; i < n && resp.t[i] <= H; i++) {
      const v = resp.y[i];
      if (Number.isFinite(v)) { ymin = Math.min(ymin, v); ymax = Math.max(ymax, v); }
    }
    const inMax = s.input === 'step' ? 1 : s.input === 'ramp' ? H : s.input === 'parabola' ? 0.5 * H * H : 0;
    ymax = Math.max(ymax, inMax);
    if (Number.isFinite(fin)) ymax = Math.max(ymax, fin);
    let target: Range;
    if (unstable) {
      const ref = Math.max(1, Math.min(1e3, dcLike(sys)), s.input === 'step' ? 1 : 0);
      const lim = 2.6 * ref;
      target = { x0: 0, x1: H, y0: -lim, y1: lim };
    } else {
      const span = Math.max(1e-6, ymax - ymin);
      target = { x0: 0, x1: H, y0: ymin > -span * 0.01 ? 0 : ymin - span * 0.06, y1: ymax + span * 0.12 };
    }
    const sm = smoothRange(S.current.range, target);
    S.current.range = sm.r;
    const f = frame(w, h, sm.r, compact ? { l: 40, r: 10, t: 10, b: 24 } : { l: 40, r: 14, t: 16, b: 46 });
    drawAxes(ctx, f, compact ? { xLabel: 't (s)', compact } : { xTitle: 'Time (s)' });
    const reveal = Math.min(1, (now - S.current.mount) / 900);
    const upTo = H * 1.6 * (reveal < 1 ? reveal * reveal * (3 - 2 * reveal) : 1);

    const showAnn = annotate && step && !unstable && !marginal && Number.isFinite(fin) && Math.abs(fin) > 1e-9;
    const info = sys.info;

    // ----- settling band and final value
    if (showAnn && (compact || focus === 'ts')) {
      const b = s.band;
      const ya = f.Y(fin * (1 + b)), yb = f.Y(fin * (1 - b));
      ctx.fillStyle = compact ? 'rgb(var(--t-gold) / 0.22)' : 'rgb(var(--t-gold) / 0.45)';
      ctx.fillRect(f.L, Math.min(ya, yb), f.R - f.L, Math.abs(yb - ya));
    }

    // ----- a soft wash under the curve
    if (!compact && !unstable) {
      const g = ctx.createLinearGradient(0, f.T, 0, f.B);
      g.addColorStop(0, resolveColor('rgb(var(--t-gold) / 0.34)'));
      g.addColorStop(1, resolveColor('rgb(var(--t-gold) / 0.04)'));
      fillBetween(ctx, f, resp.t, () => 0, (i) => resp.y[i], g, upTo);
    }

    // ----- error shading r(t) − y(t)
    const r = (i: number) => (s.input === 'impulse' ? 0 : inputValue(s.input, resp.t[i]));
    const showErr = (s.showError || (s.mode === 'locus' && step && Number.isFinite(fin) && Math.abs(1 - fin) > 0.004)) && s.input !== 'impulse';
    if (showErr && !unstable) fillBetween(ctx, f, resp.t, r, (i) => resp.y[i], compact ? 'rgb(var(--t-pu) / 0.22)' : 'rgb(var(--t-pu) / 0.12)', upTo);

    // ----- input r(t)
    if (s.input !== 'impulse') {
      const tt = [0, ...Array.from({ length: 60 }, (_, i) => (H * 1.6 * (i + 1)) / 60)];
      drawSeries(ctx, f, { t: tt, y: tt.map((x) => inputValue(s.input, x)), color: COLORS.input, width: 1.6, dash: [6, 5], alpha: 0.9 });
      if (s.input === 'step' && compact) {
        ctx.strokeStyle = rgba(COLORS.input, 0.9);
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(f.X(0) + 0.5, f.Y(0)); ctx.lineTo(f.X(0) + 0.5, f.Y(1)); ctx.stroke();
        ctx.setLineDash([]);
      }
    } else {
      // δ(t) arrow at t = 0
      const x = f.X(0) + 2;
      ctx.strokeStyle = COLORS.input;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, f.Y(0)); ctx.lineTo(x, f.T + 6); ctx.stroke();
      arrowHead(ctx, x, f.T + 4, -Math.PI / 2, 6, COLORS.input);
      if (!compact) { ctx.font = FONT.math; ctx.fillStyle = COLORS.input; ctx.textAlign = 'left'; ctx.fillText('δ(t)', x + 6, f.T + 16); }
    }

    // ----- final value line
    if (showAnn && Math.abs(fin - 1) > 0.004) {
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgb(var(--t-au) / 0.55)';
      ctx.beginPath(); ctx.moveTo(f.L, f.Y(fin)); ctx.lineTo(f.R, f.Y(fin)); ctx.stroke();
      ctx.setLineDash([]);
    }

    // ----- output y(t)
    const pulse = unstable ? 0.5 + 0.5 * Math.sin(now / 170) : 0;
    const end = drawSeries(ctx, f, { t: resp.t, y: resp.y, color: COLORS.line, width: compact ? 2.2 : 3, glow: 1, upTo });

    // ----- annotations
    const ts = s.band === 0.02 ? info.ts2 : info.ts5;
    const hasTs = ts !== undefined && Number.isFinite(ts) && ts > 0;
    const hasPeak = info.os > 0.05 && info.tp !== undefined;
    const drop = (x: number, y: number) => {
      ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, f.B); ctx.stroke(); ctx.setLineDash([]);
    };
    const note = (text: string, x: number, y: number, align: 'left' | 'center' | 'right' = 'center') =>
      labelBox(ctx, text, x, y, { align, font: '600 13px Inter, system-ui, sans-serif', color: COLORS.text, bg: 'rgb(var(--t-panel))', w, h, pad: 7, border: 'rgb(var(--t-ink) / 0.14)' });
    if (showAnn && reveal >= 1 && compact) {
      if (hasPeak) {
        const xp = f.X(info.tp!), yf = f.Y(fin);
        dot(ctx, xp, f.Y(info.peak), 4, COLORS.line);
        labelBox(ctx, `%OS ${fmt(info.os, 3)}%`, xp - 8, yf + 18, { align: 'left', color: COLORS.output, w, h });
      }
      if (hasTs) {
        drop(f.X(ts!), f.T + 12);
        labelBox(ctx, `ts ${fmt(ts!, 3)} s`, f.X(ts!), f.T + 10, { color: COLORS.text, w, h, border: 'rgb(var(--t-ink) / 0.18)' });
      }
    }
    if (showAnn && reveal >= 1 && !compact) {
      // one number at a time; the rest wait as quiet dots, and all give way to the pointer
      const mark = pointer.current === null ? focus : null;
      if (hasPeak) dot(ctx, f.X(info.tp!), f.Y(info.peak), mark === 'os' || mark === 'tp' ? 5.5 : 4, COLORS.line);
      if (hasTs) dot(ctx, f.X(ts!), f.Y(interp(resp.t, resp.y, ts!)), mark === 'ts' ? 5.5 : 4, COLORS.line);
      if (mark === 'os' && hasPeak) {
        const xp = f.X(info.tp!), yp = f.Y(info.peak), yf = f.Y(fin), x = xp + 18;
        ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(xp + 9, yp); ctx.lineTo(x, yp); ctx.lineTo(x, yf); ctx.lineTo(x - 5, yf); ctx.stroke();
        note(`${fmt(info.os, 3)}% over`, x + 6, Math.max(12, yp - 14), 'left');
      } else if (mark === 'tp' && hasPeak) {
        drop(f.X(info.tp!), f.Y(info.peak) + 8);
        note(`Peak at ${fmt(info.tp!, 3)} s`, f.X(info.tp!), (f.Y(info.peak) + f.B) / 2);
      } else if (mark === 'ts' && hasTs) {
        drop(f.X(ts!), f.Y(fin) + 8);
        note(`Stays within ±${s.band * 100}% after ${fmt(ts!, 3)} s`, f.X(ts!), (f.Y(fin) + f.B) / 2);
      } else if (mark === 'tr' && info.t10 !== undefined && info.t90 !== undefined) {
        const xa = f.X(info.t10), xb = f.X(info.t90), ya = f.Y(fin * 0.1), yb = f.Y(fin * 0.9);
        ctx.fillStyle = 'rgb(var(--t-brand) / 0.2)';
        ctx.fillRect(xa, f.T, xb - xa, f.B - f.T);
        dot(ctx, xa, ya, 5, COLORS.input); dot(ctx, xb, yb, 5, COLORS.input);
        note(`10% to 90% in ${fmt(info.tr1090!, 3)} s`, xb + 14, (ya + yb) / 2, 'left');
      }
    }
    // steady-state error label
    if (showErr && !unstable && Number.isFinite(fin) && reveal >= 1 && s.input === 'step') {
      labelBox(ctx, `e(∞) = ${fmt(1 - fin, 3)}`, f.R - 4, f.Y((1 + fin) / 2), { align: 'right', color: 'rgb(var(--t-pu))', w, h, border: 'rgb(var(--t-pu) / 0.5)' });
    }

    // ----- playhead
    const play = getPlay(store);
    let tNow = 0;
    if (playhead) {
      tNow = tickPlay(store, now, H);
      if (reveal >= 1 && pointer.current === null) {
        const x = f.X(tNow);
        ctx.strokeStyle = compact ? 'rgb(var(--t-deep) / 0.28)' : 'rgb(var(--t-ink) / 0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, f.T); ctx.lineTo(x, f.B); ctx.stroke();
        const yv = interp(resp.t, resp.y, tNow);
        if (Number.isFinite(yv)) {
          const yy = Math.max(f.T, Math.min(f.B, f.Y(yv)));
          dot(ctx, x, yy, compact ? 4 : 5.5, COLORS.text);
        }
      }
    }

    // ----- pointer read-out
    if (pointer.current !== null && !compact && reveal >= 1) {
      const x = Math.max(f.L, Math.min(f.R, pointer.current));
      const tq = f.r.x0 + ((x - f.L) / (f.R - f.L)) * (f.r.x1 - f.r.x0);
      const yv = interp(resp.t, resp.y, tq);
      ctx.strokeStyle = 'rgb(var(--t-ink) / 0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, f.T); ctx.lineTo(x, f.B); ctx.stroke();
      if (Number.isFinite(yv)) {
        const yy = Math.max(f.T, Math.min(f.B, f.Y(yv)));
        dot(ctx, x, yy, 5.5, COLORS.text);
        const left = x > (f.L + f.R) / 2;
        labelBox(ctx, `y = ${fmt(yv, 3)} at ${fmt(tq, 3)} s`, x + (left ? -12 : 12), Math.min(f.B - 16, yy + 24), { align: left ? 'right' : 'left', font: '600 13px Inter, system-ui, sans-serif', color: 'rgb(var(--t-tipfg))', bg: 'rgb(var(--t-tip))', w, h, pad: 8 });
      }
    }

    // ----- clamped divergence marker
    if (unstable && end.lastY < f.T + 2) {
      arrowHead(ctx, Math.min(end.lastX, f.R - 6), f.T + 6, -Math.PI / 2, 7, COLORS.pole);
    } else if (unstable && end.lastY > f.B - 2) {
      arrowHead(ctx, Math.min(end.lastX, f.R - 6), f.B - 6, Math.PI / 2, 7, COLORS.pole);
    }

    // ----- status
    if (unstable) {
      labelBox(ctx, 'Unstable', w - 10, compact ? 14 : 16, {
        align: 'right', color: 'rgb(var(--t-panel))', bg: rgba(COLORS.pole, 0.85 + 0.15 * pulse), font: '600 12.5px Inter, sans-serif', pad: 8, w, h,
      });
    } else if (marginal) {
      labelBox(ctx, 'Marginally stable', w - 10, compact ? 14 : 16, { align: 'right', color: COLORS.text, bg: 'rgb(var(--t-gold))', font: '600 12.5px Inter, sans-serif', pad: 8, w, h });
    }
    if (resp.impulseAtZero && !compact) {
      labelBox(ctx, `+ ${fmt(resp.impulseAtZero, 3)}·δ(t) at t = 0 (not drawn)`, f.R - 4, f.T + 12, { align: 'right', color: COLORS.dim, w, h });
    }
    return sm.moving || reveal < 1 || unstable || (playhead && play.playing);
  };

  return <Canvas
    canvasRef={cvRef}
    role="img"
    aria-label={compact ? 'Time response' : 'Time response. The numbers are listed below the graph.'}
    onPointerMove={compact ? undefined : (e) => { pointer.current = e.clientX - e.currentTarget.getBoundingClientRect().left; redraw(cvRef.current); }}
    onPointerLeave={compact ? undefined : () => { pointer.current = null; redraw(cvRef.current); }}
    draw={draw} subscribe={(d) => {
    const u1 = store.subscribe(d);
    const p = getPlay(store);
    p.listeners.add(d);
    return () => { u1(); p.listeners.delete(d); };
  }} className="rounded-lg" style={{ height }} />;
}

function interp(t: Float64Array, y: Float64Array, x: number) {
  if (x <= t[0]) return y[0];
  const dt = t[1] - t[0];
  const i = Math.min(t.length - 2, Math.floor(x / dt));
  const f = (x - t[i]) / dt;
  return y[i] + (y[i + 1] - y[i]) * f;
}

/** A reference scale for clamping unstable plots: the DC gain when finite, else 1. */
function dcLike(sys: ReturnType<SimStore['system']>): number {
  const g = sys.gainUsed;
  void g;
  const n = sys.T.num, d = sys.T.den;
  const n0 = n[n.length - 1], d0 = d[d.length - 1];
  return d0 !== 0 && Number.isFinite(n0 / d0) ? Math.abs(n0 / d0) : 1;
}

export { interp };
