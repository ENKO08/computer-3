/** The drawing colours, as theme variables (theme/theme.css), so every canvas follows light and dark. */
export const COLORS = {
  bg: 'rgb(var(--t-panel))',
  panel: 'rgb(var(--t-panel))',
  grid: 'rgb(var(--t-ink) / 0.07)',
  gridMinor: 'rgb(var(--t-ink) / 0.03)',
  axis: 'rgb(var(--t-ink) / 0.24)',
  text: 'rgb(var(--t-ink))',
  dim: 'rgb(var(--t-dim))',
  mute: 'rgb(var(--t-mute))',
  input: 'rgb(var(--t-deep))',
  output: 'rgb(var(--t-au))',   // text and small marks
  line: 'rgb(var(--t-curve))',     // the y(t) curve itself
  pole: 'rgb(var(--t-co))',
  zero: 'rgb(var(--t-mi))',
  error: 'rgb(var(--t-pu))',
};

export const FONT = {
  ui: '500 12px Inter, system-ui, sans-serif',
  uiSmall: '500 11px Inter, system-ui, sans-serif',
  mono: '500 11.5px Inter, system-ui, sans-serif',
  math: 'italic 13px KaTeX_Math, "Times New Roman", serif',
  mathSmall: 'italic 12px KaTeX_Math, "Times New Roman", serif',
  label: '600 11px Inter, system-ui, sans-serif',
};

/** A colour from COLORS at a given opacity. */
export const rgba = (color: string, a: number) => color.replace(/\)$/, ` / ${a})`);

/* A canvas cannot read CSS variables, so Canvas.tsx looks each one up through here. The answers are kept until the theme changes. */
let known = new Map<string, string>();
addEventListener('calm-theme', () => { known = new Map(); });
export function resolveColor(color: string): string {
  let out = known.get(color);
  if (out === undefined) {
    const css = getComputedStyle(document.documentElement);
    out = color.replace(/var\((--[\w-]+)\)/g, (_, name) => css.getPropertyValue(name).trim());
    known.set(color, out);
  }
  return out;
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
  const bw = tw + pad * 2, bh = 20;
  let bx = opts.align === 'right' ? x - bw : opts.align === 'left' ? x : x - bw / 2;
  let by = y - bh / 2;
  if (opts.w !== undefined) bx = Math.max(2, Math.min(opts.w - bw - 2, bx));
  if (opts.h !== undefined) by = Math.max(2, Math.min(opts.h - bh - 2, by));
  ctx.fillStyle = opts.bg ?? 'rgb(var(--t-panel) / 0.92)';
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
  ctx.textBaseline = 'alphabetic';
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

/** Stroke the current path as one clean line with round joins. */
export function glowStroke(ctx: CanvasRenderingContext2D, color: string, width: number, _glow = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** A filled dot with a white ring, so it stays readable where it sits on a line. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fillStyle = 'rgb(var(--t-panel))'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}

/** A maths symbol with an optional subscript, on a white halo. */
export function symbol(ctx: CanvasRenderingContext2D, base: string, sub: string, x: number, y: number, color: string) {
  const big = 'italic 17px KaTeX_Math, "Times New Roman", serif', small = 'italic 12px KaTeX_Math, "Times New Roman", serif';
  ctx.save();
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.font = big; const bw = ctx.measureText(base).width;
  ctx.font = small; const sw = sub ? ctx.measureText(sub).width : 0;
  const x0 = x - (bw + sw) / 2;
  for (const [font, text, dx, dy] of [[big, base, 0, 5], [small, sub, bw, 9]] as [string, string, number, number][]) {
    if (!text) continue;
    ctx.font = font;
    ctx.strokeStyle = 'rgb(var(--t-panel) / 0.95)'; ctx.lineWidth = 5; ctx.strokeText(text, x0 + dx, y + dy);
    ctx.fillStyle = color; ctx.fillText(text, x0 + dx, y + dy);
  }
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
