import { useEffect, useRef, CSSProperties, HTMLAttributes } from 'react';
import { resolveColor } from './theme';

/** Let fillStyle and strokeStyle take theme colours such as rgb(var(--t-ink) / 0.5). */
function themed(ctx: CanvasRenderingContext2D) {
  for (const key of ['fillStyle', 'strokeStyle'] as const) {
    const own = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, key)!;
    Object.defineProperty(ctx, key, { configurable: true, get: () => own.get!.call(ctx), set: (v) => own.set!.call(ctx, typeof v === 'string' ? resolveColor(v) : v) });
  }
  return ctx;
}

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, now: number) => boolean | void;

interface Props extends Omit<HTMLAttributes<HTMLCanvasElement>, 'onDraw'> {
  draw: DrawFn;
  /** Subscribe to external changes; call `dirty()` to request a frame. */
  subscribe?: (dirty: () => void) => () => void;
  style?: CSSProperties;
  className?: string;
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>;
}

/**
 * A HiDPI canvas with a requestAnimationFrame loop.
 * Redraws when marked dirty, while `draw` returns true (ongoing animation), and on resize.
 * Pauses while scrolled off-screen.
 */
export function Canvas({ draw, subscribe, style, className, canvasRef, ...rest }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const cv = ref.current!;
    if (canvasRef) canvasRef.current = cv;
    const ctx = themed(cv.getContext('2d')!);
    let w = 0, h = 0, dpr = 1;
    let dirty = true, visible = true, raf = 0, alive = true, animating = false;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      dirty = true;
      kick();
    };
    const frame = (now: number) => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!alive) return;
      if (visible && (dirty || animating)) {
        dirty = false;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        animating = !!drawRef.current(ctx, w, h, now);
      }
      if (visible && (dirty || animating)) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && alive) raf = requestAnimationFrame(frame);
    };
    const markDirty = () => {
      dirty = true;
      kick();
    };
    // A theme change repaints at once, inside the change, so the drawing never lags behind the page.
    const repaint = () => {
      dirty = true;
      frame(performance.now());
      kick();
    };
    addEventListener('calm-theme', repaint);
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting);
      if (visible) markDirty();
    });
    io.observe(cv);
    const unsub = subscribe ? subscribe(markDirty) : () => {};
    const fontsReady = (document as any).fonts?.ready;
    if (fontsReady) fontsReady.then(markDirty);
    (cv as any).__markDirty = markDirty;
    resize();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      removeEventListener('calm-theme', repaint);
      ro.disconnect();
      io.disconnect();
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className={className} style={{ display: 'block', width: '100%', ...style }} {...rest} />;
}

/** Ask a canvas created by <Canvas> to redraw. */
export const redraw = (cv: HTMLCanvasElement | null) => (cv as any)?.__markDirty?.();
