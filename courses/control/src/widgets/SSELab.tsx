import { useMemo, useRef, useState } from 'react';
import { makeTF, feedback, polesOf, classify, errorConstants, simulate, autoHorizon, inputValue } from '../math/controlMath';
import { fromRoots } from '../math/poly';
import { cx } from '../math/complex';
import { factoredTeX, fmt, fmtTeX } from '../math/format';
import { Tex } from '../components/Tex';
import { Seg, Badge, Slider } from '../components/ui';
import { Canvas } from '../components/canvas/Canvas';
import { COLORS, labelBox } from '../components/canvas/theme';
import { frame, drawAxes, drawSeries, legend } from '../components/plotCore';
import { Redraw } from './Basic';

interface Sys { id: string; label: string; k: number; z: number[]; p: number[]; pairs?: [number, number][]; zpairs?: [number, number][]; num?: number[]; den?: number[]; src: string }
const R = (xs: number[]) => xs.map((x) => cx(x));

export const SSE_SYSTEMS: Sys[] = [
  { id: 'd', label: '120(s+2)/((s+3)(s+4))', k: 120, z: [-2], p: [-3, -4], src: 'Lecture 7, first example' },
  { id: 'e', label: '100(s+2)(s+6)/(s(s+3)(s+4))', k: 100, z: [-2, -6], p: [0, -3, -4], src: 'Lecture 7, second example' },
  { id: 'a', label: '(a) 500(s+2)(s+5)/((s+8)(s+10)(s+12))', k: 500, z: [-2, -5], p: [-8, -10, -12], src: 'Lecture 7, static error constants (a)' },
  { id: 'b', label: '(b) 500(s+2)(s+5)(s+6)/(s(s+8)(s+10)(s+12))', k: 500, z: [-2, -5, -6], p: [0, -8, -10, -12], src: 'Lecture 7 (b)' },
  { id: 'c', label: '(c) 500(s+2)(s+4)(s+5)(s+6)(s+7)/(s²(s+8)(s+10)(s+12))', k: 500, z: [-2, -4, -5, -6, -7], p: [0, 0, -8, -10, -12], src: 'Lecture 7 (c)' },
  { id: 'f', label: '5(s+1)/(s²(s+12))', k: 5, z: [-1], p: [0, 0, -12], src: 'Lecture 7, type-2 example' },
  { id: 'p1', label: 'Problem 1: 10(s+2)/((s+4)(s+20))', k: 10, z: [-2], p: [-4, -20], src: 'Lecture 4 Stability, example problems' },
  { id: 'p2', label: 'Problem 2: 10(s+2)/(s(s+4)(s+20))', k: 10, z: [-2], p: [0, -4, -20], src: 'Lecture 4 Stability, example problems' },
  { id: 'p4', label: 'Problem 4: (−10s+2)/((s²+4)(s²+30s+50))', k: 1, z: [], p: [], num: [-10, 2], den: [1, 30, 54, 120, 200], src: 'Lecture 4 Stability, example problems' },
];

function tfOf(s: Sys) {
  if (s.num && s.den) return makeTF(s.num, s.den);
  return makeTF(fromRoots(R(s.z), s.k), fromRoots(R(s.p)));
}

export function SSELab({ initial = 'd' }: { initial?: string }) {
  const [id, setId] = useState(initial);
  const [inp, setInp] = useState<'step' | 'ramp' | 'parabola'>('step');
  const [A, setA] = useState(5);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const sys = SSE_SYSTEMS.find((s) => s.id === id) ?? SSE_SYSTEMS[0];
  const G = useMemo(() => tfOf(sys), [sys]);
  const T = useMemo(() => feedback(G), [G]);
  const cl = useMemo(() => polesOf(T), [T]);
  const st = classify(cl);
  const ec = errorConstants(G);
  const amp = inp === 'parabola' ? 2 * A : A; // A t² = 2A · (½t²)
  const kVal = inp === 'step' ? ec.Kp : inp === 'ramp' ? ec.Kv : ec.Ka;
  const pred = inp === 'step' ? A / (1 + ec.Kp) : kVal === Infinity ? 0 : kVal === 0 ? Infinity : amp / kVal;
  const ok = st.kind === 'stable';
  const sim = useMemo(() => {
    const H = Math.min(60, autoHorizon(cl) * 1.4);
    const r = simulate(T, inp, H, 900);
    const e = new Float64Array(r.t.length);
    for (let i = 0; i < e.length; i++) e[i] = amp * (inputValue(inp, r.t[i]) - r.y[i]);
    return { t: r.t, e, H };
  }, [T, inp, amp, cl]);

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    let lo = 0, hi = 0;
    for (let i = 0; i < sim.e.length; i++) { const v = sim.e[i]; if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    if (Number.isFinite(pred)) { lo = Math.min(lo, pred); hi = Math.max(hi, pred); }
    if (!ok) { const m = Math.max(1, Math.abs(A) * 3); lo = Math.max(lo, -m); hi = Math.min(hi, m); }
    const span = Math.max(1e-6, hi - lo);
    const f = frame(w, h, { x0: 0, x1: sim.H, y0: lo - span * 0.08, y1: hi + span * 0.15 }, { l: 50, r: 12, t: 26, b: 26 });
    drawAxes(ctx, f, { xLabel: 't (s)' });
    if (Number.isFinite(pred) && ok) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgb(var(--t-pu) / 0.8)';
      ctx.beginPath(); ctx.moveTo(f.L, f.Y(pred)); ctx.lineTo(f.R, f.Y(pred)); ctx.stroke();
      ctx.setLineDash([]);
      labelBox(ctx, `predicted e(∞) = ${fmt(pred, 4)}`, f.R - 4, f.Y(pred) - 12, { align: 'right', color: 'rgb(var(--t-pu))', w, h });
    }
    drawSeries(ctx, f, { t: sim.t, y: sim.e, color: COLORS.error, width: 2.4, glow: 12 });
    legend(ctx, { ...f, T: 6 } as any, [{ label: 'e(t) = r(t) − y(t), simulated', color: COLORS.error }]);
    if (!ok) labelBox(ctx, 'closed loop UNSTABLE — no steady state', w / 2, h / 2, { color: 'rgb(var(--t-panel))', bg: 'rgb(var(--t-co) / 0.92)', w, h });
  };

  const inputTex = inp === 'step' ? `${A}\\,u(t)` : inp === 'ramp' ? `${A}\\,t\\,u(t)` : `${A}\\,t^2u(t)`;
  const formula = inp === 'step'
    ? `e(\\infty)=\\frac{${A}}{1+K_p}=\\frac{${A}}{1+${fmtTeX(ec.Kp, 4)}}=${fmtTeX(pred, 4)}`
    : inp === 'ramp'
      ? `e(\\infty)=\\frac{${A}}{K_v}=\\frac{${A}}{${fmtTeX(ec.Kv, 4)}}=${fmtTeX(pred, 4)}`
      : `e(\\infty)=\\frac{2\\cdot${A}}{K_a}=\\frac{${2 * A}}{${fmtTeX(ec.Ka, 4)}}=${fmtTeX(pred, 4)}`;
  const Gtex = sys.num ? `\\frac{-10s+2}{(s^2+4)(s^2+30s+50)}` : `\\frac{${sys.k}${sys.z.length ? factoredTeX(R(sys.z)) : ''}}{${factoredTeX(R(sys.p))}}`;
  return (
    <div className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <div className="flex flex-wrap items-center gap-2">
        <select value={id} onChange={(e) => setId(e.target.value)} className="max-w-full rounded-lg border border-ink/10 bg-bg px-2 py-1.5 font-mono text-[12.5px] text-ink outline-none">
          {SSE_SYSTEMS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <Seg value={inp} onChange={setInp} options={[{ v: 'step', label: 'A·u(t)' }, { v: 'ramp', label: 'A·t' }, { v: 'parabola', label: 'A·t²' }]} />
        <div className="w-44"><Slider value={A} min={1} max={10} step={1} onChange={setA} label={<span className="font-serif italic">A</span>} display={String(A)} /></div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-2 text-[14px]">
          <div className="overflow-x-auto"><Tex>{`G(s)=${Gtex},\\quad r(t)=${inputTex}`}</Tex></div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge kind={st.kind}>{ok ? 'Closed loop stable' : st.kind === 'marginal' ? 'Marginal' : 'Closed loop unstable'}</Badge>
            <span className="text-[12px] text-ink-mute">closed-loop poles: {cl.map((p) => (Math.abs(p.im) > 1e-9 ? `${fmt(p.re, 3)}±j${fmt(Math.abs(p.im), 3)}` : fmt(p.re, 3))).filter((v, i, a) => a.indexOf(v) === i).join(', ')}</span>
          </div>
          <table className="w-full font-mono text-[12.5px]">
            <tbody>
              <tr><td className="py-0.5 text-ink-dim">System type</td><td className="text-right text-ink">{ec.type}</td></tr>
              <tr><td className="py-0.5 text-ink-dim"><Tex>{'K_p=\\lim_{s\\to0}G(s)'}</Tex></td><td className="text-right text-au">{fmt(ec.Kp, 4)}</td></tr>
              <tr><td className="py-0.5 text-ink-dim"><Tex>{'K_v=\\lim_{s\\to0}sG(s)'}</Tex></td><td className="text-right text-au">{fmt(ec.Kv, 4)}</td></tr>
              <tr><td className="py-0.5 text-ink-dim"><Tex>{'K_a=\\lim_{s\\to0}s^2G(s)'}</Tex></td><td className="text-right text-au">{fmt(ec.Ka, 4)}</td></tr>
            </tbody>
          </table>
          {ok ? <div className="overflow-x-auto"><Tex>{formula}</Tex></div> : <p className="text-[12.5px] text-co">The final value theorem does not apply: check stability first, as the notes insist.</p>}
          <p className="text-[11.5px] text-ink-mute">Source: {sys.src}.</p>
        </div>
        <div>
          <Canvas canvasRef={cv} draw={draw} className="rounded-lg" style={{ height: 230 }} />
          <Redraw cv={cv} deps={[sim, pred, ok]} />
        </div>
      </div>
    </div>
  );
}
