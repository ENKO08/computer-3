// Shared drawing for time-domain plots (axes, smoothing, series with glow and reveal).
import { COLORS, FONT, niceStep, tickLabel, glowStroke, rgba } from './canvas/theme';

export interface Range { x0: number; x1: number; y0: number; y1: number }

export interface PlotFrame {
  w: number; h: number;
  L: number; R: number; T: number; B: number; // plot box in px
  r: Range;
  X: (x: number) => number;
  Y: (y: number) => number;
}

export function frame(w: number, h: number, r: Range, pad = { l: 46, r: 14, t: 14, b: 28 }): PlotFrame {
  const L = pad.l, R = w - pad.r, T = pad.t, B = h - pad.b;
  const sx = (R - L) / Math.max(1e-12, r.x1 - r.x0);
  const sy = (B - T) / Math.max(1e-12, r.y1 - r.y0);
  return { w, h, L, R, T, B, r, X: (x) => L + (x - r.x0) * sx, Y: (y) => B - (y - r.y0) * sy };
}

/** Exponential smoothing of a range toward a target; returns true while still moving. */
export function smoothRange(cur: Range | null, target: Range, k = 0.22): { r: Range; moving: boolean } {
  if (!cur || !isFinite(cur.x1)) return { r: { ...target }, moving: false };
  const next: Range = {
    x0: cur.x0 + (target.x0 - cur.x0) * k,
    x1: cur.x1 + (target.x1 - cur.x1) * k,
    y0: cur.y0 + (target.y0 - cur.y0) * k,
    y1: cur.y1 + (target.y1 - cur.y1) * k,
  };
  const span = Math.max(1e-9, target.x1 - target.x0, target.y1 - target.y0);
  const moving = Math.abs(next.x1 - target.x1) / Math.max(1e-9, target.x1 - target.x0) > 0.002 ||
    Math.abs(next.y1 - target.y1) / Math.max(1e-9, target.y1 - target.y0) > 0.002 ||
    Math.abs(next.y0 - target.y0) / Math.max(1e-9, target.y1 - target.y0) > 0.002;
  if (!moving) return { r: { ...target }, moving: false };
  void span;
  return { r: next, moving: true };
}

export function drawAxes(ctx: CanvasRenderingContext2D, f: PlotFrame, opts: { xLabel?: string; xTitle?: string; compact?: boolean } = {}) {
  const { L, R, T, B, r, X, Y } = f;
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, f.w, f.h);
  const xs = niceStep(r.x1 - r.x0, opts.compact ? 4 : 7);
  const ys = niceStep(r.y1 - r.y0, opts.compact ? 3 : 5);
  ctx.lineWidth = 1;
  ctx.strokeStyle = COLORS.grid;
  ctx.beginPath();
  for (let v = Math.ceil(r.x0 / xs) * xs; v <= r.x1 + 1e-9; v += xs) { const x = Math.round(X(v)) + 0.5; ctx.moveTo(x, T); ctx.lineTo(x, B); }
  for (let v = Math.ceil(r.y0 / ys) * ys; v <= r.y1 + 1e-9; v += ys) { const y = Math.round(Y(v)) + 0.5; ctx.moveTo(L, y); ctx.lineTo(R, y); }
  ctx.stroke();
  // zero line
  if (r.y0 < 0 && r.y1 > 0) {
    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath(); ctx.moveTo(L, Math.round(Y(0)) + 0.5); ctx.lineTo(R, Math.round(Y(0)) + 0.5); ctx.stroke();
  }
  ctx.strokeStyle = COLORS.axis;
  ctx.beginPath();
  ctx.moveTo(L, B + 0.5); ctx.lineTo(R, B + 0.5);
  ctx.stroke();
  ctx.font = FONT.mono;
  ctx.fillStyle = COLORS.mute;
  ctx.textAlign = 'center';
  for (let v = Math.ceil(r.x0 / xs) * xs; v <= r.x1 + 1e-9; v += xs) ctx.fillText(tickLabel(v, xs), X(v), B + 17);
  ctx.textAlign = 'right';
  for (let v = Math.ceil(r.y0 / ys) * ys; v <= r.y1 + 1e-9; v += ys) ctx.fillText(tickLabel(v, ys), L - 6, Y(v) + 3.5);
  if (opts.xTitle) {
    ctx.font = FONT.ui;
    ctx.textAlign = 'center';
    ctx.fillText(opts.xTitle, (L + R) / 2, B + 36);
  }
  if (opts.xLabel) {
    ctx.font = FONT.mathSmall;
    ctx.fillStyle = COLORS.dim;
    ctx.textAlign = 'right';
    ctx.fillText(opts.xLabel, R, B - 6);
  }
}

export interface SeriesSpec {
  t: ArrayLike<number>;
  y: ArrayLike<number>;
  color: string;
  width?: number;
  dash?: number[];
  glow?: number;
  alpha?: number;
  upTo?: number; // only draw t ≤ upTo (reveal / playback)
}

/** Draw a series clipped to the plot box. Values beyond the box are clamped with a small arrow. */
export function drawSeries(ctx: CanvasRenderingContext2D, f: PlotFrame, s: SeriesSpec) {
  const { L, R, T, B, X, Y } = f;
  ctx.save();
  ctx.beginPath();
  ctx.rect(L, T - 2, R - L + 1, B - T + 4);
  ctx.clip();
  ctx.beginPath();
  let started = false;
  const n = s.t.length;
  const upTo = s.upTo ?? Infinity;
  const step = Math.max(1, Math.floor(n / Math.max(200, (R - L) * 1.5)));
  let lastX = 0, lastY = 0;
  for (let i = 0; i < n; i += step) {
    if (s.t[i] > upTo) break;
    const x = X(s.t[i]);
    let y = Y(s.y[i]);
    if (!Number.isFinite(y)) y = s.y[i] > 0 ? T - 40 : B + 40;
    y = Math.max(T - 60, Math.min(B + 60, y));
    if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    lastX = x; lastY = y;
    if (x > R + 2) break;
  }
  if (s.dash) ctx.setLineDash(s.dash);
  if (s.glow) glowStroke(ctx, s.color, s.width ?? 2, s.glow, s.alpha ?? 1);
  else {
    ctx.globalAlpha = s.alpha ?? 1;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width ?? 1.5;
    ctx.stroke();
  }
  ctx.restore();
  return { lastX, lastY };
}

/** Fill between two series (same sample times), e.g. the error r(t) − y(t). */
export function fillBetween(ctx: CanvasRenderingContext2D, f: PlotFrame, t: ArrayLike<number>, a: (i: number) => number, b: (i: number) => number, color: string | CanvasGradient, upTo = Infinity) {
  const { L, R, T, B, X, Y } = f;
  ctx.save();
  ctx.beginPath();
  ctx.rect(L, T, R - L, B - T);
  ctx.clip();
  ctx.beginPath();
  const n = t.length;
  let last = 0;
  for (let i = 0; i < n; i++) {
    if (t[i] > upTo || X(t[i]) > R + 2) break;
    const y = Math.max(T - 50, Math.min(B + 50, Y(a(i))));
    if (i === 0) ctx.moveTo(X(t[i]), y); else ctx.lineTo(X(t[i]), y);
    last = i;
  }
  for (let i = last; i >= 0; i--) ctx.lineTo(X(t[i]), Math.max(T - 50, Math.min(B + 50, Y(b(i)))));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function legend(ctx: CanvasRenderingContext2D, f: PlotFrame, items: { label: string; color: string; dash?: boolean }[]) {
  let x = f.L + 10;
  const y = f.T + 12;
  ctx.font = FONT.ui;
  for (const it of items) {
    ctx.strokeStyle = it.color;
    ctx.lineWidth = 2;
    ctx.setLineDash(it.dash ? [5, 4] : []);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = rgba('rgb(var(--t-ink))', 0.8);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.label, x + 21, y + 0.5);
    x += 21 + ctx.measureText(it.label).width + 16;
  }
  ctx.textBaseline = 'alphabetic';
}
