import { useRef } from 'react';
import { Canvas } from './canvas/Canvas';
import { COLORS, FONT, labelBox, rgba, arrowHead } from './canvas/theme';
import { frame, smoothRange, drawAxes, drawSeries, fillBetween, legend, Range } from './plotCore';
import { SimStore } from '../store/sim';
import { getPlay, tickPlay } from '../store/playback';
import { inputValue } from '../math/controlMath';
import { fmt } from '../math/format';

interface Props {
  store: SimStore;
  height?: number | string;
  compact?: boolean;
  annotate?: boolean;
  playhead?: boolean;
}

export function ResponsePlot({ store, height = 300, compact = false, annotate = true, playhead = true }: Props) {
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
      target = { x0: 0, x1: H, y0: ymin - span * 0.06, y1: ymax + span * 0.12 };
    }
    const sm = smoothRange(S.current.range, target);
    S.current.range = sm.r;
    const f = frame(w, h, sm.r, compact ? { l: 40, r: 10, t: 10, b: 24 } : { l: 48, r: 14, t: 30, b: 28 });
    drawAxes(ctx, f, { xLabel: 't (s)', compact });
    const reveal = Math.min(1, (now - S.current.mount) / 900);
    const upTo = H * 1.6 * (reveal < 1 ? reveal * reveal * (3 - 2 * reveal) : 1);

    const showAnn = annotate && step && !unstable && !marginal && Number.isFinite(fin) && Math.abs(fin) > 1e-9;
    const info = sys.info;

    // ----- settling band and final value
    if (showAnn) {
      const b = s.band;
      const ya = f.Y(fin * (1 + b)), yb = f.Y(fin * (1 - b));
      ctx.fillStyle = 'rgba(240,198,116,0.08)';
      ctx.fillRect(f.L, Math.min(ya, yb), f.R - f.L, Math.abs(yb - ya));
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(240,198,116,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(f.L, ya); ctx.lineTo(f.R, ya);
      ctx.moveTo(f.L, yb); ctx.lineTo(f.R, yb);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!compact) {
        ctx.font = FONT.uiSmall;
        ctx.fillStyle = 'rgba(240,198,116,0.75)';
        ctx.textAlign = 'right';
        ctx.fillText(`±${b * 100}% band`, f.R - 4, Math.min(ya, yb) - 4);
      }
    }

    // ----- error shading r(t) − y(t)
    const r = (i: number) => (s.input === 'impulse' ? 0 : inputValue(s.input, resp.t[i]));
    const showErr = (s.showError || (s.mode === 'locus' && step && Number.isFinite(fin) && Math.abs(1 - fin) > 0.004)) && s.input !== 'impulse';
    if (showErr && !unstable) fillBetween(ctx, f, resp.t, r, (i) => resp.y[i], 'rgba(154,114,172,0.22)', upTo);

    // ----- input r(t)
    if (s.input !== 'impulse') {
      const tt = [0, ...Array.from({ length: 60 }, (_, i) => (H * 1.6 * (i + 1)) / 60)];
      drawSeries(ctx, f, { t: tt, y: tt.map((x) => inputValue(s.input, x)), color: COLORS.input, width: 1.6, dash: [6, 5], alpha: 0.9 });
      if (s.input === 'step') {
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
    if (showAnn) {
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(240,198,116,0.55)';
      ctx.beginPath(); ctx.moveTo(f.L, f.Y(fin)); ctx.lineTo(f.R, f.Y(fin)); ctx.stroke();
      ctx.setLineDash([]);
    }

    // ----- output y(t)
    const pulse = unstable ? 0.5 + 0.5 * Math.sin(now / 170) : 0;
    const end = drawSeries(ctx, f, { t: resp.t, y: resp.y, color: COLORS.output, width: 2.4, glow: 12 + pulse * 10, upTo });

    // ----- annotations
    if (showAnn && reveal >= 1) {
      const W = w, HH = h;
      // tr (10 → 90 %)
      if (info.t10 !== undefined && info.t90 !== undefined && !compact) {
        for (const [tq, lv] of [[info.t10, 0.1], [info.t90, 0.9]] as [number, number][]) {
          ctx.beginPath();
          ctx.arc(f.X(tq), f.Y(fin * lv), 3, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.input;
          ctx.fill();
        }
        const yb = f.B - 10;
        ctx.strokeStyle = rgba(COLORS.input, 0.7);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(f.X(info.t10), yb); ctx.lineTo(f.X(info.t90), yb);
        ctx.moveTo(f.X(info.t10), yb - 4); ctx.lineTo(f.X(info.t10), yb + 4);
        ctx.moveTo(f.X(info.t90), yb - 4); ctx.lineTo(f.X(info.t90), yb + 4);
        ctx.stroke();
        labelBox(ctx, `tr ${fmt(info.tr1090!, 3)} s`, (f.X(info.t10) + f.X(info.t90)) / 2, yb - 13, { color: COLORS.input, w: W, h: HH });
      }
      // overshoot & peak time
      if (info.os > 0.05 && info.tp !== undefined) {
        const xp = f.X(info.tp), yp = f.Y(info.peak), yf = f.Y(fin);
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = 'rgba(230,237,243,0.35)';
        ctx.beginPath(); ctx.moveTo(xp, yp); ctx.lineTo(xp, f.B); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = COLORS.output;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(xp + 9, yf); ctx.lineTo(xp + 9, yp); ctx.stroke();
        arrowHead(ctx, xp + 9, yp + 1, -Math.PI / 2, 4, COLORS.output);
        arrowHead(ctx, xp + 9, yf - 1, Math.PI / 2, 4, COLORS.output);
        ctx.save();
        ctx.shadowColor = COLORS.output; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(xp, yp, 4, 0, Math.PI * 2); ctx.fillStyle = COLORS.output; ctx.fill();
        ctx.restore();
        labelBox(ctx, `%OS ${fmt(info.os, 3)}%`, xp + 16, (yp + yf) / 2 - (compact ? 0 : 8), { align: 'left', color: COLORS.output, w: W, h: HH });
        if (!compact) labelBox(ctx, `tp ${fmt(info.tp, 3)} s`, xp - 6, Math.max(f.T + 10, yp - 16), { align: 'right', color: COLORS.text, w: W, h: HH });
      }
      // settling time (measured) and the envelope estimate 4/(ζωn)
      const ts = s.band === 0.02 ? info.ts2 : info.ts5;
      if (ts !== undefined && Number.isFinite(ts) && ts > 0) {
        const xs = f.X(ts);
        ctx.strokeStyle = 'rgba(230,237,243,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(xs, f.T); ctx.lineTo(xs, f.B); ctx.stroke();
        labelBox(ctx, `ts ${fmt(ts, 3)} s`, xs, f.T + 10, { color: COLORS.text, w: W, h: HH, border: 'rgba(255,255,255,0.18)' });
        if (sys.specs && sys.specs.zeta > 0 && sys.specs.zeta < 1 && !compact) {
          const est = s.band === 0.02 ? sys.specs.ts2 : sys.specs.ts5;
          const xe = f.X(est);
          if (xe < f.R && Math.abs(xe - xs) > 3) {
            ctx.setLineDash([3, 4]);
            ctx.strokeStyle = 'rgba(88,196,221,0.45)';
            ctx.beginPath(); ctx.moveTo(xe, f.T + 22); ctx.lineTo(xe, f.B); ctx.stroke();
            ctx.setLineDash([]);
            labelBox(ctx, `${s.band === 0.02 ? 4 : 3}/ζωn = ${fmt(est, 3)}`, xe, f.T + 32, { color: COLORS.input, w: W, h: HH });
          }
        }
      }
    }
    // steady-state error label
    if (showErr && !unstable && Number.isFinite(fin) && reveal >= 1 && s.input === 'step') {
      labelBox(ctx, `e(∞) = ${fmt(1 - fin, 3)}`, f.R - 4, f.Y((1 + fin) / 2), { align: 'right', color: '#C9A6DA', w, h, border: 'rgba(154,114,172,0.5)' });
    }

    // ----- playhead
    const play = getPlay(store);
    let tNow = 0;
    if (playhead) {
      tNow = tickPlay(store, now, H);
      if (reveal >= 1) {
        const x = f.X(tNow);
        ctx.strokeStyle = 'rgba(88,196,221,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, f.T); ctx.lineTo(x, f.B); ctx.stroke();
        const yv = interp(resp.t, resp.y, tNow);
        if (Number.isFinite(yv)) {
          const yy = Math.max(f.T, Math.min(f.B, f.Y(yv)));
          ctx.save();
          ctx.shadowColor = COLORS.output; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.arc(x, yy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#fff6dd'; ctx.fill();
          ctx.restore();
        }
      }
    }

    // ----- clamped divergence marker
    if (unstable && end.lastY < f.T + 2) {
      arrowHead(ctx, Math.min(end.lastX, f.R - 6), f.T + 6, -Math.PI / 2, 7, COLORS.pole);
    } else if (unstable && end.lastY > f.B - 2) {
      arrowHead(ctx, Math.min(end.lastX, f.R - 6), f.B - 6, Math.PI / 2, 7, COLORS.pole);
    }

    // ----- legend and status
    if (!compact) {
      const items = [
        { label: s.input === 'impulse' ? 'δ(t) input' : 'r(t) input', color: COLORS.input, dash: true },
        { label: 'y(t) output', color: COLORS.output },
      ];
      if (showErr) items.push({ label: 'e(t) = r − y', color: COLORS.error });
      legend(ctx, { ...f, T: 6 } as any, items);
    }
    if (unstable) {
      ctx.save();
      ctx.strokeStyle = rgba(COLORS.pole, 0.25 + 0.35 * pulse);
      ctx.lineWidth = 2;
      ctx.shadowColor = COLORS.pole;
      ctx.shadowBlur = 18 * pulse;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.restore();
      labelBox(ctx, 'UNSTABLE', w - 10, compact ? 14 : 16, {
        align: 'right', color: '#fff', bg: rgba(COLORS.pole, 0.55 + 0.35 * pulse), font: '700 11px Inter, sans-serif', w, h,
      });
    } else if (marginal) {
      labelBox(ctx, 'MARGINALLY STABLE', w - 10, compact ? 14 : 16, { align: 'right', color: '#1a1405', bg: rgba(COLORS.output, 0.85), font: '700 11px Inter, sans-serif', w, h });
    }
    if (resp.impulseAtZero && !compact) {
      labelBox(ctx, `+ ${fmt(resp.impulseAtZero, 3)}·δ(t) at t = 0 (not drawn)`, f.L + 8, f.B - 12, { align: 'left', color: COLORS.dim, w, h });
    }
    return sm.moving || reveal < 1 || unstable || (playhead && play.playing);
  };

  return <Canvas draw={draw} subscribe={(d) => {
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
