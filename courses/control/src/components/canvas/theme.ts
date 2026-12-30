export const COLORS = {
  bg: '#0E1117',
  panel: '#141820',
  grid: 'rgba(255,255,255,0.06)',
  gridMinor: 'rgba(255,255,255,0.03)',
  axis: 'rgba(255,255,255,0.28)',
  text: '#E6EDF3',
  dim: '#AAB4BF',
  mute: '#7D8590',
  input: '#58C4DD',
  output: '#F0C674',
  pole: '#FC6255',
  zero: '#83C167',
  error: '#9A72AC',
};

export const FONT = {
  ui: '500 11px Inter, system-ui, sans-serif',
  uiSmall: '500 10px Inter, system-ui, sans-serif',
  mono: '500 10.5px "JetBrains Mono", ui-monospace, monospace',
  math: 'italic 13px KaTeX_Math, "Times New Roman", serif',
  mathSmall: 'italic 12px KaTeX_Math, "Times New Roman", serif',
  label: '600 11px Inter, system-ui, sans-serif',
};

export function rgba(hex: string, a: number) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** 1-2-5 tick step for a range. */
export function niceStep(range: number, target = 6): number {
  const raw = range / Math.max(1, target);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

export function tickLabel(v: number, step: number): string {
  if (Math.abs(v) < step * 1e-6) return '0';
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const s = v.toFixed(Math.min(6, d));
  return s === '-0' ? '0' : s.replace('-', '−');
}

/** Rounded label box with text, clamped inside the canvas. */
export function labelBox(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  opts: { color?: string; bg?: string; font?: string; align?: 'left' | 'center' | 'right'; w?: number; h?: number; pad?: number; border?: string } = {},
) {
  const font = opts.font ?? FONT.mono;
  ctx.font = font;
  const pad = opts.pad ?? 5;
  const tw = ctx.measureText(text).width;
  const bw = tw + pad * 2, bh = 18;
  let bx = opts.align === 'right' ? x - bw : opts.align === 'left' ? x : x - bw / 2;
  let by = y - bh / 2;
  if (opts.w !== undefined) bx = Math.max(2, Math.min(opts.w - bw - 2, bx));
  if (opts.h !== undefined) by = Math.max(2, Math.min(opts.h - bh - 2, by));
  ctx.fillStyle = opts.bg ?? 'rgba(14,17,23,0.86)';
  roundRect(ctx, bx, by, bw, bh, 5);
  ctx.fill();
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = opts.color ?? COLORS.text;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, bx + pad, by + bh / 2 + 0.5);
  return { x: bx, y: by, w: bw, h: bh };
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Stroke the current path twice: a soft glow, then a crisp line. */
export function glowStroke(ctx: CanvasRenderingContext2D, color: string, width: number, glow = 10, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.55;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.strokeStyle = color;
  ctx.lineWidth = width + 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

export function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.7, size * 0.6);
  ctx.lineTo(-size * 0.7, -size * 0.6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
