import { useRef } from 'react';
import { Canvas } from './canvas/Canvas';
import { COLORS, FONT, rgba, niceStep, tickLabel, labelBox, glowStroke, arrowHead, dot, symbol } from './canvas/theme';
import { SimStore, SimState, SystemView, PZItem, View, itemRoots } from '../store/sim';
import { C, cx, abs } from '../math/complex';
import { fmt } from '../math/format';
import { poleZetaWn } from '../math/controlMath';

/** The pole whose geometry is drawn: the selected pair, or else the dominant pole. */
export function activePole(s: SimState, sys: SystemView): C | null {
  const sel = s.items.find((i) => i.id === s.selected);
  if (s.mode === 'pz' && sel && sel.type === 'pole' && sel.kind === 'pair' && sel.q > 0 && !s.tween) return cx(sel.re, Math.sqrt(sel.q));
  if (!sys.dom) return null;
  return sys.dom.pair ? cx(sys.dom.pole.re, Math.abs(sys.dom.pole.im)) : sys.dom.pole;
}

type Which = 'single' | 'upper' | 'lower' | 'left' | 'right';
interface Marker { item: PZItem; which: Which; z: C }
interface Xf {
  w: number; h: number; scale: number; view: View;
  X: (re: number) => number; Y: (im: number) => number; toS: (x: number, y: number) => C;
}

export function makeXf(view: View, w: number, h: number): Xf {
  const scale = Math.min(w / view.span, h / view.spanY);
  return {
    w, h, scale, view,
    X: (re) => w / 2 + (re - view.cx) * scale,
    Y: (im) => h / 2 - (im - view.cy) * scale,
    toS: (x, y) => cx(view.cx + (x - w / 2) / scale, view.cy - (y - h / 2) / scale),
  };
}

function markersOf(items: PZItem[]): Marker[] {
  const out: Marker[] = [];
  for (const it of items) {
    if (it.kind === 'real') out.push({ item: it, which: 'single', z: cx(it.re) });
    else if (it.q >= 0) {
      const w = Math.sqrt(it.q);
      out.push({ item: it, which: 'upper', z: cx(it.re, w) }, { item: it, which: 'lower', z: cx(it.re, -w) });
    } else {
      const d = Math.sqrt(-it.q);
      out.push({ item: it, which: 'right', z: cx(it.re + d) }, { item: it, which: 'left', z: cx(it.re - d) });
    }
  }
  return out;
}

function applyDrag(it: PZItem, which: Which, z: C, xf: Xf): { it: PZItem; which: Which } {
  const snapPx = 7;
  const lim = (v: number) => Math.max(-4000, Math.min(4000, v));
  const re = lim(Math.abs(z.re) * xf.scale < snapPx ? 0 : z.re);
  if (it.kind === 'real') return { it: { ...it, re }, which };
  if (which === 'upper' || which === 'lower') {
    const imSigned = which === 'upper' ? z.im : -z.im;
    const px = imSigned * xf.scale;
    if (px > snapPx) return { it: { ...it, re, q: lim(imSigned) ** 2 }, which };
    if (px >= -snapPx) return { it: { ...it, re, q: 0 }, which };
    return { it: { ...it, re, q: -(imSigned * imSigned) }, which }; // crossed: split along the real axis
  }
  if (Math.abs(z.im) * xf.scale > 26) return { it: { ...it, re, q: z.im * z.im }, which: z.im > 0 ? 'upper' : 'lower' };
  const d = Math.sqrt(Math.max(0, -it.q));
  const other = which === 'right' ? it.re - d : it.re + d;
  const mid = (re + other) / 2, half = Math.abs(re - other) / 2;
  return { it: { ...it, re: mid, q: -(half * half) }, which: re >= other ? 'right' : 'left' };
}

/** Clip the ray (x0,y0)+t(dx,dy), t ≥ 0 to the rectangle; returns [t0, t1] or null. */
function clipRay(x0: number, y0: number, dx: number, dy: number, w: number, h: number): [number, number] | null {
  let t0 = 0, t1 = 1e9;
  const p = [-dx, dx, -dy, dy], q = [x0, w - x0, y0, h - y0];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) { if (q[i] < 0) return null; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
  }
  return t0 <= t1 ? [t0, t1] : null;
}

interface Props {
  store: SimStore;
  height?: number | string;
  interactive?: boolean;
  compact?: boolean;
  className?: string;
}

export function SPlane({ store, height = 420, interactive = true, compact = false, className }: Props) {
  const S = useRef({
    markers: [] as Marker[],
    hover: null as Marker | null,
    hoverCl: -1,
    drag: null as null | { id: string; which: Which },
    scrub: false,
    pan: null as null | { x: number; y: number; view: View },
    pointer: null as null | { x: number; y: number },
    xf: null as Xf | null,
    trail: [] as { x: number; y: number; t: number }[],
  });
  const cvRef = useRef<HTMLCanvasElement | null>(null);

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, now: number) => {
    const s = store.get();
    const sys = store.system();
    const loc = store.locus();
    const xf = makeXf(s.view, w, h);
    S.current.xf = xf;
    const { X, Y, scale } = xf;
    let animate = false;
    // numbers live in a clear strip along the left and bottom edges, away from the drawing
    const padL = compact ? 32 : 40, padB = compact ? 20 : 26;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    // ---- allowed-region overlay (challenge specs)
    if (s.region) drawRegion(ctx, xf, s.region);

    // ---- RHP tint
    const x0 = X(0), y0 = Y(0);
    if (x0 < w) {
      ctx.fillStyle = 'rgb(var(--t-co) / 0.04)';
      ctx.fillRect(Math.max(0, x0), 0, w - Math.max(0, x0), h);
      if (!compact && x0 < w - 100) {
        ctx.font = FONT.uiSmall;
        ctx.fillStyle = COLORS.pole;
        ctx.textAlign = 'right';
        ctx.fillText('Unstable', w - 12, 18);
      }
    }

    // ---- grid
    const step = niceStep(Math.max(w, h) / scale, compact ? 6 : 9);
    const reMin = xf.toS(0, 0).re, reMax = xf.toS(w, 0).re;
    const imMax = xf.toS(0, 0).im, imMin = xf.toS(0, h).im;
    ctx.lineWidth = 1;
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    // one grid at a time: the square grid steps aside for the ζ–ωn grid
    if (!(s.showZeta && s.showWn)) for (let v = Math.ceil(reMin / step) * step; v <= reMax; v += step) { ctx.moveTo(Math.round(X(v)) + 0.5, 0); ctx.lineTo(Math.round(X(v)) + 0.5, h); }
    if (!(s.showZeta && s.showWn)) for (let v = Math.ceil(imMin / step) * step; v <= imMax; v += step) { ctx.moveTo(0, Math.round(Y(v)) + 0.5); ctx.lineTo(w, Math.round(Y(v)) + 0.5); }
    ctx.stroke();

    // ---- guides
    if (s.showWn) {
      const r0 = niceStep(Math.max(Math.abs(reMin), Math.abs(reMax), Math.abs(imMax)), 5);
      ctx.strokeStyle = 'rgb(var(--t-ink) / 0.09)';
      ctx.font = FONT.uiSmall;
      ctx.fillStyle = COLORS.mute;
      ctx.textAlign = 'center';
      for (let r = r0; r < 3 * Math.max(Math.abs(reMin), Math.abs(imMin), Math.abs(reMax)); r += r0) {
        ctx.beginPath();
        ctx.arc(x0, y0, r * scale, 0, Math.PI * 2);
        ctx.stroke();
        const lx = X(-r * Math.cos(0.32)), ly = Y(r * Math.sin(0.32));
        if (lx > padL + 10 && lx < w - 8 && ly > 8 && ly < h - 8) ctx.fillText(tickLabel(r, r0), lx, ly);
      }
      ctx.setLineDash([]);
    }
    if (s.showZeta) {
      ctx.font = FONT.uiSmall;
      for (const z of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.707, 0.8, 0.9]) {
        const th = Math.acos(z);
        for (const sg of [1, -1]) {
          const dx = -Math.cos(th), dy = -sg * Math.sin(th);
          const c = clipRay(x0 - padL, y0, dx, dy, w - padL, h - padB);
          if (!c) continue;
          ctx.strokeStyle = 'rgb(var(--t-ink) / 0.09)';
          ctx.beginPath();
          ctx.moveTo(x0 + dx * c[0], y0 + dy * c[0]);
          ctx.lineTo(x0 + dx * c[1], y0 + dy * c[1]);
          ctx.stroke();
          if (sg === 1 && c[1] - c[0] > 60) {
            const t = c[1] - 14;
            ctx.fillStyle = COLORS.mute;
            ctx.textAlign = 'center';
            ctx.fillText(z === 0.707 ? '.707' : String(z).replace('0.', '.'), x0 + dx * t, y0 + dy * t + 3);
          }
        }
      }
    }
    if (s.showSigma) {
      ctx.strokeStyle = 'rgb(var(--t-deep) / 0.28)';
      ctx.font = FONT.uiSmall;
      ctx.fillStyle = COLORS.input;
      ctx.textAlign = 'center';
      let lastX = -1e9;
      for (const ts of [0.05, 0.1, 0.2, 0.5, 1, 2, 4, 8, 16, 40, 100]) {
        const xx = X(-4 / ts);
        if (xx < padL + 24 || xx > w - 4 || Math.abs(xx - lastX) < 52 || xx > x0 - 18) continue;
        lastX = xx;
        ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx, h); ctx.stroke();
        ctx.fillText(`ts ${ts} s`, xx, h - padB - 8);
      }
      ctx.setLineDash([]);
    }

    // ---- axes
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.38)';
    ctx.beginPath();
    if (y0 >= 0 && y0 <= h) { ctx.moveTo(0, y0); ctx.lineTo(w, y0); }
    if (x0 >= 0 && x0 <= w) { ctx.moveTo(x0, 0); ctx.lineTo(x0, h); }
    ctx.stroke();
    // numbers, in the clear strips
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, padL, h);
    ctx.fillRect(0, h - padB, w, padB);
    ctx.font = FONT.mono;
    ctx.fillStyle = COLORS.mute;
    ctx.textAlign = 'center';
    for (let v = Math.ceil(reMin / step) * step; v <= reMax; v += step) {
      if (X(v) > padL + 8 && X(v) < w - 8) ctx.fillText(tickLabel(v, step), X(v), h - (compact ? 5 : 8));
    }
    ctx.textAlign = 'right';
    for (let v = Math.ceil(imMin / step) * step; v <= imMax; v += step) {
      if (Y(v) > 8 && Y(v) < h - padB - 4) ctx.fillText(Math.abs(v) < step * 1e-6 ? '0' : `${tickLabel(v, step)}j`, padL - 7, Y(v) + 4);
    }
    if (!compact) {
      if (y0 > 24 && y0 < h - padB - 8) symbol(ctx, 'σ', '', w - 12, y0 - 13, COLORS.dim);
      if (x0 > padL + 10 && x0 < w - 30) symbol(ctx, 'jω', '', x0 + 17, 13, COLORS.dim);
    }

    // everything from here on stays inside the plot area
    ctx.save();
    ctx.beginPath(); ctx.rect(padL, 0, w - padL, h - padB); ctx.clip();

    // ---- root locus
    if (s.mode === 'locus' && loc) {
      drawLocus(ctx, xf, loc, s.showLocusRules && !compact, compact);
    }

    // ---- geometry of the active pole
    const markers = s.tween ? [] : markersOf(s.items);
    S.current.markers = markers;
    if (s.showGeometry) {
      const act = activePole(s, sys);
      if (act) drawGeometry(ctx, xf, act, compact);
    }

    // ---- markers
    const hov = S.current.hover;
    const drawPole = (z: C, alpha: number, big: boolean, pulse: number) => {
      const px = X(z.re), py = Y(z.im);
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) return;
      const r = (big ? 8.5 : 7) + pulse;
      dot(ctx, px, py, big ? 13 : 11, 'rgb(var(--t-panel))');
      ctx.beginPath();
      ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r);
      ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r);
      ctx.lineCap = 'round';
      glowStroke(ctx, COLORS.pole, big ? 3 : 2.6, 14 + pulse * 3, alpha);
      ctx.lineCap = 'butt';
    };
    const drawZero = (z: C, alpha: number, big: boolean) => {
      const px = X(z.re), py = Y(z.im);
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) return;
      ctx.beginPath();
      ctx.arc(px, py, big ? 8 : 6.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgb(var(--t-panel))'; ctx.fill();
      glowStroke(ctx, COLORS.zero, big ? 2.8 : 2.4, 12, alpha);
    };
    const olAlpha = s.mode === 'locus' ? 0.85 : 1;
    // trail of the dragged marker
    const tr = S.current.trail.filter((p) => now - p.t < 420);
    S.current.trail = tr;
    tr.forEach((p) => {
      const a = 1 - (now - p.t) / 420;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = rgba(COLORS.pole, 0.35 * a);
      ctx.fill();
    });
    if (tr.length) animate = true;

    const unstablePulse = sys.stability.kind === 'unstable' ? 1.4 + 1.4 * Math.sin(now / 160) : 0;
    if (s.tween) {
      s.tween.zeros.forEach((z) => drawZero(z, 1, false));
      s.tween.poles.forEach((z) => drawPole(z, olAlpha, false, 0));
    } else {
      for (const m of markers) {
        const isHover = hov && hov.item.id === m.item.id && hov.which === m.which;
        const isSel = s.selected === m.item.id;
        if (isSel) {
          ctx.beginPath();
          ctx.arc(X(m.z.re), Y(m.z.im), 15, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgb(var(--t-ink) / 0.22)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        const pulse = s.mode === 'pz' && m.item.type === 'pole' && m.z.re > 1e-9 ? unstablePulse : 0;
        if (m.item.type === 'pole') drawPole(m.z, olAlpha, !!isHover || isSel, pulse);
        else drawZero(m.z, 1, !!isHover || isSel);
        if (m.item.kind === 'pair' && m.item.q === 0 && m.which === 'upper') {
          ctx.font = FONT.label;
          ctx.fillStyle = m.item.type === 'pole' ? COLORS.pole : COLORS.zero;
          ctx.textAlign = 'left';
          ctx.fillText('×2', X(m.z.re) + 9, Y(m.z.im) - 9);
        }
        if (m.item.locked) {
          ctx.font = FONT.uiSmall;
          ctx.fillStyle = COLORS.mute;
          ctx.fillText('fixed', X(m.z.re) + 10, Y(m.z.im) + 16);
        }
      }
    }
    // closed-loop poles in locus mode
    if (s.mode === 'locus') {
      sys.clPoles.forEach((p, i) => {
        const px = X(p.re), py = Y(p.im);
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) return;
        const pulse = p.re > 1e-9 ? unstablePulse : 0;
        const big = S.current.hoverCl === i || S.current.scrub;
        dot(ctx, px, py, (big ? 7.5 : 6) + pulse * 0.6, COLORS.pole);
      });
    }
    ctx.restore();
    if (unstablePulse) animate = true;

    // ---- hover tooltip
    const ptr = S.current.pointer;
    if (ptr && !compact) {
      let text = '';
      if (hov) {
        // while dragging, the marker under the pointer has moved since it was first hit
        const which = S.current.drag?.which ?? hov.which;
        const z = (markers.find((m) => m.item.id === hov.item.id && m.which === which) ?? hov).z;
        if (hov.item.type === 'pole' && Math.abs(z.im) > 1e-9) {
          const { zeta, wn } = poleZetaWn(z);
          text = `${fmtC(z)}   ζ ${fmt(zeta, 3)}   ωn ${fmt(wn, 3)}`;
        } else text = `${hov.item.type} at ${fmtC(z)}`;
      } else if (s.mode === 'locus' && S.current.hoverCl >= 0) {
        const p = sys.clPoles[S.current.hoverCl];
        text = p ? `closed-loop pole ${fmtC(p)}  (K = ${fmt(s.K, 4)})` : '';
      }
      if (text) labelBox(ctx, text, ptr.x + 14, ptr.y - 18, { align: 'left', w, h, border: 'rgb(var(--t-ink) / 0.12)' });
    }
    if (s.tween) animate = true;
    return animate;
  };

  // ---------------------------------------------------------------------------------------------
  const hitTest = (x: number, y: number): Marker | null => {
    const xf = S.current.xf;
    if (!xf) return null;
    let best: Marker | null = null, bd = 16;
    for (const m of S.current.markers) {
      const d = Math.hypot(xf.X(m.z.re) - x, xf.Y(m.z.im) - y);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  };
  const hitClosedLoop = (x: number, y: number): number => {
    const xf = S.current.xf;
    const s = store.get();
    if (!xf || s.mode !== 'locus') return -1;
    const sys = store.system();
    let bi = -1, bd = 14;
    sys.clPoles.forEach((p, i) => {
      const d = Math.hypot(xf.X(p.re) - x, xf.Y(p.im) - y);
      if (d < bd) { bd = d; bi = i; }
    });
    return bi;
  };
  /** Nearest locus sample to the pointer → its gain. */
  const scrubTo = (x: number, y: number) => {
    const xf = S.current.xf;
    const loc = store.locus();
    if (!xf || !loc) return;
    let bk = -1, bd = Infinity;
    loc.branches.forEach((br) => br.forEach((p, i) => {
      const d = Math.hypot(xf.X(p.re) - x, xf.Y(p.im) - y);
      if (d < bd) { bd = d; bk = i; }
    }));
    if (bk >= 0) {
      const s = store.get();
      store.update({ K: Math.min(s.kMax * 50, loc.ks[bk]) });
    }
  };
  const nearLocus = (x: number, y: number) => {
    const xf = S.current.xf;
    const loc = store.locus();
    if (!xf || !loc) return false;
    for (const br of loc.branches) for (const p of br) if (Math.hypot(xf.X(p.re) - x, xf.Y(p.im) - y) < 7) return true;
    return false;
  };

  const local = (e: React.PointerEvent | React.WheelEvent) => {
    const r = (e.target as HTMLCanvasElement).getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const dirty = () => cvRef.current && (cvRef.current as any).__markDirty?.();

  const onPointerDown = (e: React.PointerEvent) => {
    const { x, y } = local(e);
    const s = store.get();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (s.tween) return;
    const m = interactive ? hitTest(x, y) : null;
    if (m && !m.item.locked && !s.locked) {
      S.current.drag = { id: m.item.id, which: m.which };
      store.update({ selected: m.item.id, dragging: true });
      return;
    }
    if (m) { store.update({ selected: m.item.id }); return; }
    if (interactive && s.mode === 'locus' && (hitClosedLoop(x, y) >= 0 || nearLocus(x, y))) {
      S.current.scrub = true;
      store.update({ dragging: true });
      scrubTo(x, y);
      return;
    }
    S.current.pan = { x, y, view: s.view };
    if (s.selected) store.update({ selected: null });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const { x, y } = local(e);
    S.current.pointer = { x, y };
    const xf = S.current.xf;
    if (!xf) return;
    const st = S.current;
    if (st.drag) {
      const s = store.get();
      const it = s.items.find((i) => i.id === st.drag!.id);
      if (!it) return;
      const z = xf.toS(x, y);
      const res = applyDrag(it, st.drag.which, z, xf);
      st.drag.which = res.which;
      st.trail.push({ x, y, t: performance.now() });
      store.update({ items: s.items.map((i) => (i.id === it.id ? res.it : i)) });
      return;
    }
    if (st.scrub) { scrubTo(x, y); return; }
    if (st.pan) {
      const v = st.pan.view;
      store.update({ view: { ...v, cx: v.cx - (x - st.pan.x) / xf.scale, cy: v.cy + (y - st.pan.y) / xf.scale } });
      return;
    }
    const m = interactive ? hitTest(x, y) : null;
    const cl = hitClosedLoop(x, y);
    const changed = m?.item.id !== st.hover?.item.id || m?.which !== st.hover?.which || cl !== st.hoverCl;
    st.hover = m;
    st.hoverCl = cl;
    const cvs = e.target as HTMLCanvasElement;
    const s = store.get();
    cvs.style.cursor = m ? (m.item.locked || s.locked ? 'not-allowed' : 'grab') : cl >= 0 || (s.mode === 'locus' && nearLocus(x, y)) ? 'pointer' : 'crosshair';
    if (changed || m || cl >= 0) dirty();
  };
  const onPointerUp = () => {
    const st = S.current;
    const wasDrag = st.drag || st.scrub;
    st.drag = null;
    st.pan = null;
    st.scrub = false;
    if (wasDrag) store.update({ dragging: false });
  };
  const onLeave = () => { S.current.pointer = null; S.current.hover = null; S.current.hoverCl = -1; dirty(); };
  const onWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const xf = S.current.xf;
    if (!xf) return;
    const { x, y } = local(e);
    const z = xf.toS(x, y);
    const k = Math.exp(e.deltaY * 0.0022);
    const v = store.get().view;
    store.update({ view: { cx: z.re + (v.cx - z.re) * k, cy: z.im + (v.cy - z.im) * k, span: v.span * k, spanY: v.spanY * k } });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const s = store.get();
    const sel = s.items.find((i) => i.id === s.selected);
    if (!sel || sel.locked || s.locked) return;
    const xf = S.current.xf;
    const d = xf ? 4 / xf.scale : 0.05;
    let it = { ...sel };
    if (e.key === 'ArrowLeft') it.re -= d;
    else if (e.key === 'ArrowRight') it.re += d;
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && it.kind === 'pair') {
      const im = it.q >= 0 ? Math.sqrt(it.q) : -Math.sqrt(-it.q);
      const n = im + (e.key === 'ArrowUp' ? d : -d);
      it.q = n >= 0 ? n * n : -(n * n);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      store.update({ items: s.items.filter((i) => i.id !== sel.id), selected: null });
      e.preventDefault();
      return;
    } else return;
    e.preventDefault();
    store.update({ items: s.items.map((i) => (i.id === sel.id ? it : i)) });
  };

  return (
    <Canvas
      canvasRef={cvRef}
      draw={draw}
      subscribe={(d) => store.subscribe(d)}
      className={`rounded-lg touch-none select-none outline-none focus-visible:ring-1 focus-visible:ring-cy/50 ${className ?? ''}`}
      style={{ height }}
      tabIndex={0}
      role="application"
      aria-label="Complex s-plane. Drag poles and zeros; arrow keys move the selected one."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onLeave}
      onWheel={onWheel}
      onKeyDown={onKey}
    />
  );
}

const fmtC = (z: C) => {
  if (Math.abs(z.im) < 1e-9) return fmt(z.re, 3);
  return `${fmt(z.re, 3)} ${z.im < 0 ? '−' : '+'} j${fmt(Math.abs(z.im), 3)}`;
};

function drawRegion(ctx: CanvasRenderingContext2D, xf: Xf, r: { zetaMin?: number; sigmaMax?: number; wdMax?: number; wdMin?: number }) {
  const { X, Y, w, h, toS } = xf;
  const left = toS(0, 0).re - 1;
  const start = Math.min(r.sigmaMax ?? 0, 0);
  const tanT = r.zetaMin !== undefined ? Math.tan(Math.acos(Math.min(0.9999, Math.max(0, r.zetaMin)))) : Infinity;
  const big = Math.max(Math.abs(toS(0, 0).im), Math.abs(toS(0, h).im)) * 2 + 10;
  const cap = Math.min(r.wdMax ?? Infinity, big);
  const floor = r.wdMin ?? 0;
  const N = 80;
  const top: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const re = start + ((left - start) * i) / N;
    const u = Math.min(Number.isFinite(tanT) ? tanT * -re : big, cap);
    top.push([re, Math.max(u, floor)]);
  }
  const poly = (sg: number) => {
    ctx.moveTo(X(top[0][0]), Y(sg * floor));
    top.forEach(([re, im]) => ctx.lineTo(X(re), Y(sg * im)));
    ctx.lineTo(X(top[N][0]), Y(sg * floor));
    ctx.closePath();
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  poly(1);
  poly(-1);
  ctx.fillStyle = 'rgb(var(--t-co) / 0.07)';
  ctx.fill('evenodd');
  ctx.beginPath();
  poly(1);
  poly(-1);
  ctx.fillStyle = 'rgb(var(--t-mi) / 0.07)';
  ctx.fill();
  // boundaries
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = 'rgb(var(--t-mi) / 0.7)';
  ctx.lineWidth = 1.4;
  for (const sg of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(X(top[0][0]), Y(sg * floor));
    top.forEach(([re, im]) => ctx.lineTo(X(re), Y(sg * im)));
    ctx.stroke();
    if (floor > 0) {
      ctx.beginPath();
      ctx.moveTo(X(top[0][0]), Y(sg * floor));
      ctx.lineTo(X(top[N][0]), Y(sg * floor));
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawGeometry(ctx: CanvasRenderingContext2D, xf: Xf, p: C, compact: boolean) {
  const { X, Y } = xf;
  const ox = X(0), oy = Y(0), px = X(p.re), py = Y(p.im);
  if (Math.abs(p.im) < 1e-9) {
    if (p.re < 0 && !compact) {
      labelBox(ctx, `τ = 1/|p| = ${fmt(-1 / p.re, 3)} s`, px, py + 26, { color: COLORS.dim, w: xf.w, h: xf.h });
    }
    return;
  }
  const { wn } = poleZetaWn(p);
  if (!compact) {
    // a right triangle: σ along the axis, ωd up to the pole, ωn back to the origin. Values are listed under the plot.
    ctx.save();
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, oy); ctx.lineTo(px, py); ctx.closePath();
    ctx.fillStyle = 'rgb(var(--t-brand) / 0.16)';
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, oy); ctx.lineTo(px, py);
    glowStroke(ctx, COLORS.input, 2);
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py);
    glowStroke(ctx, COLORS.text, 2);
    const side = Math.sign(px - ox) || -1, len = Math.hypot(px - ox, py - oy), up = p.im > 0 ? -1 : 1;
    if (p.re < 0 && len > 90 && Math.abs(px - ox) > 34) {
      const th = Math.atan2(p.im, -p.re), r = 30;
      ctx.beginPath(); ctx.arc(ox, oy, r, Math.PI, Math.PI + th, p.im < 0);
      glowStroke(ctx, COLORS.line, 2);
      const mid = th / 2;
      symbol(ctx, 'θ', '', ox - Math.cos(mid) * (r + 16), oy - Math.sin(mid) * (r + 16), COLORS.output);
    }
    if (len > 50) {
      // ωn sits just outside the longest side
      const nx = -(py - oy) / len, ny = (px - ox) / len, sg = nx * -side > 0 ? 1 : -1;
      symbol(ctx, 'ω', 'n', (ox + px) / 2 + nx * sg * 18, (oy + py) / 2 + ny * sg * 18, COLORS.text);
      if (Math.abs(py - oy) > 40) symbol(ctx, 'ω', 'd', px + side * 18, (oy + py) / 2, COLORS.input);
      if (Math.abs(px - ox) > 26) symbol(ctx, 'σ', '', (ox + px) / 2, oy - up * 15, COLORS.input);
    }
    ctx.restore();
    return;
  }
  ctx.save();
  // ωn circle
  ctx.beginPath();
  ctx.arc(ox, oy, wn * xf.scale, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgb(var(--t-ink) / 0.16)';
  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 1;
  ctx.stroke();
  // projections
  ctx.strokeStyle = 'rgb(var(--t-deep) / 0.45)';
  ctx.beginPath();
  ctx.moveTo(px, py); ctx.lineTo(px, oy);
  ctx.moveTo(px, py); ctx.lineTo(ox, py);
  ctx.stroke();
  ctx.setLineDash([]);
  // vector origin → pole
  ctx.beginPath();
  ctx.moveTo(ox, oy); ctx.lineTo(px, py);
  glowStroke(ctx, 'rgb(var(--t-ink) / 0.9)', 1.6, 8, 0.9);
  // angle arc from the negative real axis
  if (p.re < 0) {
    const th = Math.atan2(p.im, -p.re); // angle from −σ axis
    const r = 24;
    ctx.beginPath();
    ctx.arc(ox, oy, r, Math.PI, Math.PI + th * (p.im > 0 ? 1 : -1) * 1, p.im < 0);
    ctx.strokeStyle = COLORS.output;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawLocus(ctx: CanvasRenderingContext2D, xf: Xf, loc: NonNullable<ReturnType<SimStore['locus']>>, rules: boolean, compact: boolean) {
  const { X, Y, w, h } = xf;
  // Rule 4: real-axis segments
  if (rules) {
    ctx.save();
    ctx.strokeStyle = 'rgb(var(--t-co) / 0.22)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const [a, b] of loc.segments) {
      const xa = Math.max(-10, X(Number.isFinite(a) ? a : -1e6)), xb = Math.min(w + 10, X(b));
      if (xb <= xa) continue;
      ctx.beginPath(); ctx.moveTo(xa, Y(0)); ctx.lineTo(xb, Y(0)); ctx.stroke();
    }
    ctx.restore();
  }
  // Rule 5: asymptotes
  if (rules && loc.centroid !== null && loc.angles.length) {
    const c0 = X(loc.centroid), cy0 = Y(0);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.22)';
    ctx.lineWidth = 1;
    for (const a of loc.angles) {
      const dx = Math.cos(a), dy = -Math.sin(a);
      const c = clipRay(c0, cy0, dx, dy, w, h);
      if (!c) continue;
      ctx.beginPath(); ctx.moveTo(c0 + dx * c[0], cy0 + dy * c[0]); ctx.lineTo(c0 + dx * c[1], cy0 + dy * c[1]); ctx.stroke();
    }
    ctx.restore();
    if (loc.angles.length > 1 || Math.abs(loc.angles[0] - Math.PI) > 1e-6) {
      ctx.beginPath();
      ctx.arc(c0, cy0, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgb(var(--t-ink) / 0.75)';
      ctx.fill();
      if (!compact) labelBox(ctx, `σ₀ = ${fmt(loc.centroid, 3)}`, c0, cy0 + 42, { color: COLORS.dim, w, h });
    }
  }
  // branches
  for (const br of loc.branches) {
    ctx.beginPath();
    let started = false;
    for (const p of br) {
      const x = X(p.re), y = Y(p.im);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    glowStroke(ctx, COLORS.pole, 2, 7, 0.62);
    // direction arrow (K increasing) roughly a third of the way along the visible part
    const vis = br.filter((p) => X(p.re) > 0 && X(p.re) < w && Y(p.im) > 0 && Y(p.im) < h);
    if (vis.length > 12) {
      const i = Math.floor(vis.length * 0.38);
      const a = vis[i], b = vis[Math.min(vis.length - 1, i + 3)];
      const ang = Math.atan2(Y(b.im) - Y(a.im), X(b.re) - X(a.re));
      if (abs({ re: b.re - a.re, im: b.im - a.im }) > 1e-9) arrowHead(ctx, X(a.re), Y(a.im), ang, 6, 'rgb(var(--t-co) / 0.85)');
    }
  }
  if (!rules) return;
  // Rule 6: break points
  for (const b of loc.breaks) {
    const x = X(b.s.re), y = Y(b.s.im);
    if (x < 0 || x > w || y < 0 || y > h) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = COLORS.output;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    if (!compact && Math.abs(b.s.im) < 1e-9) labelBox(ctx, `break ${fmt(b.s.re, 3)}`, x, y - 20, { color: COLORS.output, w, h });
  }
  // Rule 8: jω crossings
  for (const c of loc.crossings) {
    if (c.w < 1e-9) continue;
    for (const sg of [1, -1]) {
      const x = X(0), y = Y(sg * c.w);
      if (y < 0 || y > h || x < 0 || x > w) continue;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.output;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (sg === 1 && !compact) labelBox(ctx, `K = ${fmt(c.K, 3)}, ω = ${fmt(c.w, 3)}`, x + 10, y - 14, { align: 'left', color: COLORS.output, w, h, border: 'rgb(var(--t-au) / 0.3)' });
    }
  }
  // Rule 7: departure / arrival angles
  const ang = (list: { at: C; deg: number }[], color: string, depart: boolean) => {
    for (const d of list) {
      if (d.at.im <= 0) continue;
      const x = X(d.at.re), y = Y(d.at.im);
      const a = (d.deg * Math.PI) / 180;
      const L = 30;
      const dx = Math.cos(a), dy = -Math.sin(a);
      ctx.beginPath();
      if (depart) { ctx.moveTo(x, y); ctx.lineTo(x + dx * L, y + dy * L); }
      else { ctx.moveTo(x - dx * L, y - dy * L); ctx.lineTo(x, y); }
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!compact) labelBox(ctx, `${depart ? 'θd' : 'θa'} = ${fmt(d.deg, 3)}°`, x + 14, y - 16, { align: 'left', color, w, h });
    }
  };
  ang(loc.departures, 'rgb(var(--t-co) / 0.9)', true);
  ang(loc.arrivals, 'rgb(var(--t-mi) / 0.9)', false);
}

export { itemRoots };
