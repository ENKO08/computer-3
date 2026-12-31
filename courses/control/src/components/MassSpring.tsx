import { Canvas } from './canvas/Canvas';
import { COLORS, FONT, rgba, roundRect, glowStroke, arrowHead, labelBox } from './canvas/theme';
import { SimStore } from '../store/sim';
import { getPlay, tickPlay } from '../store/playback';
import { interp } from './ResponsePlot';
import { fmt } from '../math/format';

/**
 * A mass–spring–damper whose displacement is the output y(t) at the shared playhead.
 * For a pure second-order system ωn²/(s²+2ζωn s+ωn²) the drawn parameters are exact:
 * m = 1, b = 2ζωn, k = ωn² and the step input is a force k·r(t).
 */
export function MassSpring({ store, height = 150 }: { store: SimStore; height?: number }) {
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, now: number) => {
    const s = store.get();
    const sys = store.system();
    const H = sys.horizon;
    const t = tickPlay(store, now, H);
    const play = getPlay(store);
    const resp = sys.shown;
    let y = interp(resp.t, resp.y, t);
    const unstable = sys.stability.kind === 'unstable';

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    // exact parameters for a pure 2nd-order system without zeros
    let params = '';
    const pure2 = s.mode === 'pz' && sys.zeros.length === 0 && sys.poles.length === 2;
    if (pure2) {
      const p = sys.poles[0], q = sys.poles[1];
      const b = -(p.re + q.re), k = p.re * q.re - p.im * q.im;
      params = `m = 1     b = ${fmt(b, 3)}     k = ${fmt(k, 3)}`;
    } else {
      params = 'The mass follows y(t)';
    }

    const groundY = h - 26;
    const wallX = 30;
    const massW = Math.min(92, w * 0.17), massH = Math.min(60, h * 0.38);
    const rest = wallX + Math.max(110, w * 0.26);       // mass left face at y = 0
    const unit = Math.min((w - rest - massW - 70) / 1.7, w * 0.3);   // pixels per unit displacement
    const refY = s.input === 'step' ? 1 : s.input === 'impulse' ? 0 : NaN;
    // clamp the drawing range
    let off = false;
    const yMin = -(rest - wallX - 40) / unit, yMax = (w - rest - massW - 12) / unit;
    if (!Number.isFinite(y)) { y = unstable ? yMax : 0; off = true; }
    if (y > yMax) { y = yMax; off = true; }
    if (y < yMin) { y = yMin; off = true; }
    let jitter = 0;
    if (off && unstable) jitter = Math.sin(now / 23) * 2.5;
    const mx = rest + y * unit + jitter;
    const midY = groundY - massH / 2;

    // ground and wall
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(wallX, groundY + 0.5); ctx.lineTo(w - 8, groundY + 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wallX + 0.5, groundY); ctx.lineTo(wallX + 0.5, groundY - massH - 26); ctx.stroke();
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.12)';
    for (let yy = groundY - massH - 22; yy < groundY; yy += 7) { ctx.beginPath(); ctx.moveTo(wallX, yy); ctx.lineTo(wallX - 8, yy + 7); ctx.stroke(); }
    for (let xx = wallX; xx < w - 8; xx += 9) { ctx.beginPath(); ctx.moveTo(xx, groundY + 1); ctx.lineTo(xx - 6, groundY + 7); ctx.stroke(); }

    // rest and target markers
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.18)';
    ctx.beginPath(); ctx.moveTo(rest, groundY - massH - 18); ctx.lineTo(rest, groundY + 10); ctx.stroke();
    if (Number.isFinite(refY)) {
      const tx = rest + refY * unit;
      ctx.strokeStyle = rgba(COLORS.input, 0.6);
      ctx.beginPath(); ctx.moveTo(tx, groundY - massH - 18); ctx.lineTo(tx, groundY + 10); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = FONT.uiSmall;
      ctx.fillStyle = COLORS.input;
      ctx.textAlign = 'center';
      ctx.fillText(s.input === 'step' ? 'target' : 'rest', tx, groundY - massH - 22);
    }
    ctx.setLineDash([]);
    ctx.font = FONT.uiSmall;
    ctx.fillStyle = COLORS.mute;
    ctx.textAlign = 'center';
    ctx.fillText('0', rest, groundY + 18);

    // spring (upper) and damper (lower)
    const springY = midY - massH * 0.22, damperY = midY + massH * 0.24;
    const x1 = wallX, x2 = mx;
    const len = x2 - x1;
    const coils = 11, amp = Math.min(9, massH * 0.17);
    const lead = Math.min(14, len * 0.12);
    ctx.beginPath();
    ctx.moveTo(x1, springY);
    ctx.lineTo(x1 + lead, springY);
    const body = len - 2 * lead;
    for (let i = 0; i <= coils * 2; i++) {
      const xx = x1 + lead + (body * i) / (coils * 2);
      const yy = springY + (i === 0 || i === coils * 2 ? 0 : i % 2 ? -amp : amp);
      ctx.lineTo(xx, yy);
    }
    ctx.lineTo(x2, springY);
    const stretch = Math.max(-1, Math.min(1, y / 1.5));
    const springColor = stretch >= 0 ? `rgb(var(--t-ink) / ${0.55 + 0.35 * stretch})` : `rgb(var(--t-deep) / ${0.55 - 0.35 * stretch})`;
    glowStroke(ctx, springColor, 1.6, 6, 1);
    // damper (dashpot): a cup fixed to the wall, a piston plate driven by the mass
    const cupL = x1 + 26, cupR = x1 + Math.max(70, (rest - x1) * 0.6);
    const dh = 9;
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.62)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, damperY); ctx.lineTo(cupL, damperY);                 // rod from the wall
    ctx.moveTo(cupR, damperY - dh); ctx.lineTo(cupL, damperY - dh);       // cup: open to the right
    ctx.lineTo(cupL, damperY + dh); ctx.lineTo(cupR, damperY + dh);
    ctx.stroke();
    const plate = Math.max(cupL + 6, Math.min(cupR - 6, (cupL + cupR) / 2 + ((mx - rest) / unit) * ((cupR - cupL) / 2 - 6) / 1.7));
    ctx.fillStyle = 'rgb(var(--t-brand) / 0.35)';
    ctx.fillRect(cupL + 1, damperY - dh + 1, Math.max(0, Math.min(cupR, plate) - cupL - 2), 2 * dh - 2);
    ctx.strokeStyle = 'rgb(var(--t-ink) / 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(plate, damperY - dh + 3); ctx.lineTo(plate, damperY + dh - 3); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(plate, damperY); ctx.lineTo(mx, damperY); ctx.stroke();
    ctx.font = FONT.mathSmall;
    ctx.fillStyle = COLORS.dim;
    ctx.textAlign = 'center';
    ctx.fillText('b', (cupL + cupR) / 2, damperY + dh + 13);
    ctx.fillText('k', (cupL + cupR) / 2, springY - amp - 7);

    // mass
    ctx.save();
    roundRect(ctx, mx, groundY - massH - 1, massW, massH, 10);
    ctx.fillStyle = unstable ? 'rgb(var(--t-nobg))' : 'rgb(var(--t-mass))';
    ctx.fill();
    ctx.strokeStyle = unstable ? COLORS.pole : COLORS.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    ctx.font = FONT.math;
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'center';
    ctx.fillText('m', mx + massW / 2, midY + 4);
    // wheels
    for (const k of [0.25, 0.75]) {
      ctx.beginPath(); ctx.arc(mx + massW * k, groundY - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgb(var(--t-ink) / 0.5)'; ctx.fill();
    }
    // input force
    if (s.input === 'step' && t > 0) {
      const fx = mx + massW + 4, fy = midY;
      ctx.strokeStyle = COLORS.input;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 34, fy); ctx.stroke();
      arrowHead(ctx, fx + 36, fy, 0, 6, COLORS.input);
      ctx.font = FONT.uiSmall;
      ctx.fillStyle = COLORS.input;
      ctx.textAlign = 'left';
      ctx.fillText('push', fx + 2, fy - 9);
    }
    // displacement readout
    const narrow = w < 620;
    labelBox(ctx, `t = ${t.toFixed(2)} s     y = ${Number.isFinite(y) ? fmt(off ? NaN : interp(resp.t, resp.y, t), 3) : '—'}`, w - 4, narrow ? 32 : 12, { align: 'right', font: FONT.ui, color: COLORS.text, w, h });
    ctx.font = FONT.ui;
    ctx.fillStyle = COLORS.dim;
    ctx.textAlign = 'left';
    ctx.fillText(params, 8, 16);
    if (off && unstable) labelBox(ctx, 'Off the scale: the motion keeps growing', w / 2, h / 2 - 30, { color: 'rgb(var(--t-panel))', bg: rgba(COLORS.pole, 0.92), w, h });
    return play.playing || unstable;
  };

  return (
    <Canvas
      draw={draw}
      subscribe={(d) => {
        const u = store.subscribe(d);
        const p = getPlay(store);
        p.listeners.add(d);
        return () => { u(); p.listeners.delete(d); };
      }}
      className="rounded-lg"
      style={{ height }}
    />
  );
}
