import { useEffect, useMemo, useRef, useState } from 'react';
import { MiniSim, zetaWnControls, MiniControl } from '../components/MiniSim';
import { createSimStore, SimStore, SimState, PZItem } from '../store/sim';
import { useStore } from '../store/createStore';
import { SPlane } from '../components/SPlane';
import { Canvas, redraw } from '../components/canvas/Canvas';
import { COLORS, labelBox } from '../components/canvas/theme';
import { frame, drawAxes, drawSeries, legend } from '../components/plotCore';
import { Tex } from '../components/Tex';
import { Slider, Btn, Icon, Seg } from '../components/ui';
import { fmt, fmtTeX } from '../math/format';
import { makeTF, simulate } from '../math/controlMath';

/** Redraw a <Canvas> whenever deps change. */
export function Redraw({ cv, deps }: { cv: React.MutableRefObject<HTMLCanvasElement | null>; deps: unknown[] }) {
  useEffect(() => { redraw(cv.current); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// ------------------------------------------------------------------------------------------------
// 1. Modes: a pole location is a time function e^{st}
// ------------------------------------------------------------------------------------------------
export function ModeExplorer() {
  const store = useMemo(
    () => createSimStore({ items: [{ id: 'm1', type: 'pole', kind: 'pair', re: -0.6, q: 9 }], view: { cx: -1, cy: 0, span: 7, spanY: 8 }, showSigma: false, showGeometry: true }),
    [],
  );
  useStore(store, (s) => s.version);
  const it = store.get().items[0];
  const sig = it ? it.re : 0;
  const w = it && it.q > 0 ? Math.sqrt(it.q) : 0;
  const real = !it || it.q <= 0;
  const draw = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const s = store.get();
    const p = s.items[0];
    if (!p) return;
    const sg = p.re;
    const om = p.q > 0 ? Math.sqrt(p.q) : 0;
    const T = 8;
    const n = 600;
    const t = new Float64Array(n), y = new Float64Array(n), up = new Float64Array(n), dn = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      t[i] = (T * i) / (n - 1);
      const env = Math.exp(sg * t[i]);
      up[i] = env; dn[i] = -env;
      y[i] = env * Math.cos(om * t[i]);
    }
    const lim = Math.min(4, Math.max(1.15, ...Array.from(up.slice(0, n)).map((v) => Math.min(v, 4))));
    const f = frame(W, H, { x0: 0, x1: T, y0: -lim, y1: lim }, { l: 40, r: 10, t: 26, b: 24 });
    drawAxes(ctx, f, { xLabel: 't (s)', compact: true });
    if (om > 0) {
      drawSeries(ctx, f, { t, y: up, color: COLORS.input, width: 1.2, dash: [4, 4], alpha: 0.7 });
      drawSeries(ctx, f, { t, y: dn, color: COLORS.input, width: 1.2, dash: [4, 4], alpha: 0.7 });
    }
    drawSeries(ctx, f, { t, y, color: COLORS.line, width: 2.4, glow: 12 });
    legend(ctx, { ...f, T: 6 } as any, om > 0 ? [{ label: 'e^σt · cos ωt', color: COLORS.output }, { label: '± e^σt envelope', color: COLORS.input, dash: true }] : [{ label: 'e^σt', color: COLORS.output }]);
    if (sg > 1e-9) labelBox(ctx, 'grows: σ > 0', W - 10, 16, { align: 'right', color: 'rgb(var(--t-panel))', bg: 'rgb(var(--t-co) / 0.92)', w: W, h: H });
  };
  return (
    <figure className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-2.5">
      <div className="grid gap-2 md:grid-cols-2">
        <SPlane store={store} height={250} compact />
        <Canvas draw={draw} subscribe={(d) => store.subscribe(d)} className="rounded-lg" style={{ height: 250 }} />
      </div>
      <div className="mt-2 px-1.5 text-[14px]">
        <Tex>{real
          ? `s=\\sigma=${fmtTeX(sig, 3)}\\;\\Rightarrow\\; e^{st}=e^{${fmtTeX(sig, 3)}t}`
          : `s=${fmtTeX(sig, 3)}\\pm j${fmtTeX(w, 3)}\\;\\Rightarrow\\; e^{st}=e^{${fmtTeX(sig, 3)}t}\\,(\\cos ${fmtTeX(w, 3)}t \\pm j\\sin ${fmtTeX(w, 3)}t)`}</Tex>
      </div>
      <figcaption className="mt-1.5 px-1.5 text-[12.5px] leading-relaxed text-ink-mute">
        Drag the pole. Its real part σ sets how fast the envelope decays (or grows); its imaginary part ω sets how fast it oscillates. Drag the pair onto the real axis and past it to get two real modes.
      </figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------------------------------------
// 2. Physical models: mass–spring–damper and series RLC
// ------------------------------------------------------------------------------------------------
function setSecondOrder(store: SimStore, a1: number, a0: number, gain: number) {
  // s² + a1 s + a0 → re = −a1/2, q = a0 − a1²/4
  const s = store.get();
  const items: PZItem[] = [{ id: s.items[0]?.id ?? 'p', type: 'pole', kind: 'pair', re: -a1 / 2, q: a0 - (a1 * a1) / 4 }];
  store.update({ items, gain, normalize: false });
}

export function ModelWidget({ kind }: { kind: 'msd' | 'rlc' }) {
  const P = useRef(kind === 'msd' ? { M: 1, fv: 2, K: 10 } : { R: 2, L: 1, C: 0.1 });
  const [, force] = useState(0);
  const apply = (store: SimStore) => {
    const p = P.current as any;
    if (kind === 'msd') setSecondOrder(store, p.fv / p.M, p.K / p.M, 1 / p.M);
    else setSecondOrder(store, p.R / p.L, 1 / (p.L * p.C), 1 / (p.L * p.C));
    force((x) => x + 1);
  };
  const mk = (key: string, label: string, min: number, max: number, unit: string): MiniControl => ({
    label: <span className="w-6 font-serif italic text-[14px]">{label}</span>,
    min, max, step: (max - min) / 400,
    read: () => (P.current as any)[key],
    write: (v, st) => { (P.current as any)[key] = v; apply(st); },
    format: (v) => `${fmt(v, 3)} ${unit}`,
    accent: kind === 'msd' ? 'au' : 'cy',
  });
  const controls = kind === 'msd'
    ? [mk('M', 'M', 0.2, 5, 'kg'), mk('fv', 'fᵥ', 0, 12, 'N·s/m'), mk('K', 'K', 0.5, 40, 'N/m')]
    : [mk('R', 'R', 0, 12, 'Ω'), mk('L', 'L', 0.1, 4, 'H'), mk('C', 'C', 0.01, 1, 'F')];
  const p = P.current as any;
  const wn = kind === 'msd' ? Math.sqrt(p.K / p.M) : 1 / Math.sqrt(p.L * p.C);
  const zeta = kind === 'msd' ? p.fv / (2 * Math.sqrt(p.K * p.M)) : (p.R / 2) * Math.sqrt(p.C / p.L);
  const init: Partial<SimState> = kind === 'msd'
    ? { items: [{ id: 'p', type: 'pole', kind: 'pair', re: -1, q: 9 }], gain: 1, normalize: false, view: { cx: -2.5, cy: 0, span: 9, spanY: 9 } }
    : { items: [{ id: 'p', type: 'pole', kind: 'pair', re: -1, q: 9 }], gain: 10, normalize: false, view: { cx: -2.5, cy: 0, span: 9, spanY: 9 } };
  const tex = kind === 'msd'
    ? `\\frac{X(s)}{F(s)}=\\frac{1}{Ms^2+f_v s+K}=\\frac{1}{${Math.abs(p.M - 1) < 1e-9 ? '' : fmtTeX(p.M, 3)}s^2+${fmtTeX(p.fv, 3)}s+${fmtTeX(p.K, 3)}}`
    : `\\frac{V_c(s)}{V(s)}=\\frac{1/LC}{s^2+\\frac{R}{L}s+\\frac{1}{LC}}=\\frac{${fmtTeX(1 / (p.L * p.C), 3)}}{s^2+${fmtTeX(p.R / p.L, 3)}s+${fmtTeX(1 / (p.L * p.C), 3)}}`;
  return (
    <div>
      <MiniSim
        preset="under-a3"
        init={init}
        controls={controls}
        msd={kind === 'msd'}
        height={230}
        footer={() => (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px]">
            <Tex>{tex}</Tex>
            <span className="font-mono text-[12px] text-ink-dim">ωn = {fmt(wn, 3)} rad/s · ζ = {fmt(zeta, 3)}</span>
          </div>
        )}
        caption={kind === 'msd'
          ? 'The plot is the displacement x(t) for a 1 N step force, so it settles at 1/K. Heavier mass → slower; more friction → less overshoot; stiffer spring → faster and a smaller final displacement.'
          : 'Capacitor voltage for a 1 V step input. R plays the part of the damper, L the mass and 1/C the spring.'}
      />
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// 3. First-order systems
// ------------------------------------------------------------------------------------------------
export function FirstOrderWidget() {
  const controls: MiniControl[] = [
    {
      label: <span className="font-serif italic text-[15px]">a</span>, min: -1, max: 8, step: 0.01, accent: 'co',
      read: (s) => -(s.items[0]?.re ?? 0),
      write: (v, st) => { const s = st.get(); st.update({ items: s.items.map((i, k) => (k === 0 ? { ...i, re: -v } : i)) }); },
    },
    {
      label: <span className="font-serif italic text-[15px]">b</span>, min: 0.2, max: 10, step: 0.01, accent: 'au',
      read: (s) => s.gain,
      write: (v, st) => st.update({ gain: v }),
    },
  ];
  return (
    <MiniSim
      preset="first-5s2"
      controls={controls}
      inputToggle
      height={230}
      caption="H(s) = b/(s + a). The pole sits at s = −a. Moving it left makes the response faster; at a = 0 the system integrates, and for a < 0 the pole is in the right half-plane and the response grows."
    />
  );
}

/** Identify a first-order model from a measured step response (1st & 2nd order systems, Example 1). */
export function FirstOrderFit() {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const [K, setK] = useState(3);
  const [a, setA] = useState(3);
  const [show, setShow] = useState(false);
  const meas = useMemo(() => {
    const r = simulate(makeTF([5.54], [1, 7.7]), 'step', 0.8, 33);
    // deterministic small "measurement" scatter
    const y = Array.from(r.y).map((v, i) => v + 0.006 * Math.sin(i * 12.9898) * Math.cos(i * 78.233));
    return { t: Array.from(r.t), y };
  }, []);
  const model = useMemo(() => simulate(makeTF([K], [1, a]), 'step', 0.8, 400), [K, a]);
  let sse = 0;
  meas.t.forEach((t, i) => {
    const v = (K / a) * (1 - Math.exp(-a * t));
    sse += (v - meas.y[i]) ** 2;
  });
  const rms = Math.sqrt(sse / meas.t.length);
  const good = rms < 0.012;
  const draw = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const f = frame(W, H, { x0: 0, x1: 0.8, y0: 0, y1: Math.max(0.85, (K / a) * 1.12) }, { l: 44, r: 12, t: 26, b: 26 });
    drawAxes(ctx, f, { xLabel: 'time (s)' });
    // 63 % construction
    if (show) {
      const fin = 0.72, tau = 1 / 7.7;
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgb(var(--t-deep) / 0.6)';
      ctx.beginPath();
      ctx.moveTo(f.L, f.Y(fin)); ctx.lineTo(f.R, f.Y(fin));
      ctx.moveTo(f.L, f.Y(0.63 * fin)); ctx.lineTo(f.X(tau), f.Y(0.63 * fin)); ctx.lineTo(f.X(tau), f.B);
      ctx.stroke();
      ctx.setLineDash([]);
      labelBox(ctx, 'final ≈ 0.72', f.R - 4, f.Y(fin) - 12, { align: 'right', color: COLORS.input, w: W, h: H });
      labelBox(ctx, '63 % at t ≈ 0.13 s', f.X(tau) + 6, f.Y(0.63 * fin) + 14, { align: 'left', color: COLORS.input, w: W, h: H });
    }
    meas.t.forEach((t, i) => {
      ctx.beginPath();
      ctx.arc(f.X(t), f.Y(meas.y[i]), 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgb(var(--t-ink) / 0.85)';
      ctx.fill();
    });
    drawSeries(ctx, f, { t: model.t, y: model.y, color: COLORS.line, width: 2.4, glow: 10 });
    legend(ctx, { ...f, T: 6 } as any, [{ label: 'measured', color: 'rgb(var(--t-ink))' }, { label: 'your model K/(s+a)', color: COLORS.output }]);
  };
  return (
    <figure className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <Canvas draw={draw} canvasRef={cv} className="rounded-lg" style={{ height: 270 }} />
      <Redraw cv={cv} deps={[K, a, show]} />
      <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <Slider value={K} min={0.5} max={10} step={0.01} onChange={setK} label={<span className="font-serif italic text-[15px]">K</span>} display={fmt(K, 3)} accent="au" />
        <Slider value={a} min={0.5} max={15} step={0.01} onChange={setA} label={<span className="font-serif italic text-[15px]">a</span>} display={fmt(a, 3)} accent="co" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
        <Tex>{`G(s)=\\frac{${fmtTeX(K, 3)}}{s+${fmtTeX(a, 3)}},\\quad \\tfrac{K}{a}=${fmtTeX(K / a, 3)},\\quad \\tau=\\tfrac{1}{a}=${fmtTeX(1 / a, 3)}\\,\\text{s}`}</Tex>
        <span className={`ml-auto font-mono text-[12px] ${good ? 'text-mi' : 'text-ink-dim'}`}>{good ? '✓ good fit' : `rms error ${fmt(rms, 2)}`}</span>
        <Btn tone="quiet" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} the 63 % method</Btn>
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-ink-mute">
        Fit the model by eye, then use the notes' method: the final value gives K/a, and the time to reach 63 % of it is one time constant τ = 1/a.
      </figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------------------------------------
// 4. Second-order: ζ and ωn
// ------------------------------------------------------------------------------------------------
export function DampingWidget() {
  return (
    <MiniSim
      preset="under-a3"
      init={{ view: { cx: -3, cy: 0, span: 10, spanY: 9 }, showSigma: false }}
      controls={zetaWnControls(0, 1.6, 7)}
      msd
      height={250}
      caption="Slide ζ from 0 to 1.6: the poles travel round the ωn circle, meet on the real axis at ζ = 1, then split apart. Slide ωn: the poles move outward along a fixed ζ ray, and the whole response speeds up without changing shape."
    />
  );
}

export function ThirdPoleWidget({ zero = false }: { zero?: boolean }) {
  const type = zero ? 'zero' : 'pole';
  const control: MiniControl = {
    label: <span className="text-[12.5px]">{zero ? 'zero at' : 'third pole at'}</span>,
    min: -20, max: -0.3, step: 0.01, accent: zero ? 'mi' : 'co',
    read: (s) => s.items.find((i) => i.type === type && i.kind === 'real')?.re ?? NaN,
    write: (v, st) => { const s = st.get(); st.update({ items: s.items.map((i) => (i.type === type && i.kind === 'real' ? { ...i, re: v } : i)) }); },
  };
  return (
    <MiniSim
      preset={zero ? 'zero-far' : 'third-far'}
      controls={[control]}
      height={240}
      footer={(st) => <CompareSecondOrder store={st} />}
      caption={zero
        ? 'A zero far to the left barely matters. Bring it close to the dominant pair and the overshoot grows sharply: the zero adds a scaled derivative of the response.'
        : 'A pole five or more times farther left than the pair hardly changes the response. Bring it close and the response becomes slower and less oscillatory than the second-order formulas predict.'}
    />
  );
}

function CompareSecondOrder({ store }: { store: SimStore }) {
  useStore(store, (s) => s.version);
  const sys = store.system();
  if (!sys.specs || sys.stability.kind !== 'stable') return null;
  const i = sys.info;
  const row = (k: string, m: string, f: string) => (
    <div className="flex justify-between gap-3"><span className="text-ink-mute">{k}</span><span><span className="text-au">{m}</span> <span className="text-ink-mute">vs</span> <span className="text-cy">{f}</span></span></div>
  );
  return (
    <div className="grid gap-x-6 font-mono text-[12px] sm:grid-cols-3">
      {row('%OS', `${fmt(i.os, 3)}%`, `${fmt(sys.specs.os, 3)}%`)}
      {row('tp', `${fmt(i.tp ?? NaN, 3)}s`, `${fmt(sys.specs.tp, 3)}s`)}
      {row('ts', `${fmt(i.ts2 ?? NaN, 3)}s`, `${fmt(sys.specs.ts2, 3)}s`)}
      <div className="col-span-full text-[11px] text-ink-mute"><span className="text-au">measured</span> vs <span className="text-cy">second-order formula</span> for the pair alone</div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// 5. Root locus and compensation
// ------------------------------------------------------------------------------------------------
export function LocusMini({ preset, hint }: { preset: string; hint?: string }) {
  return <MiniSim preset={preset} height={280} caption={hint || 'Drag K, or drag along a branch. The dots are the closed-loop poles; the step response is for unity feedback.'} />;
}

export function CompensateWidget({ what }: { what: 'zero' | 'pole' }) {
  const preset = what === 'zero' ? 'comp-z1' : 'comp-p2';
  const type = what === 'zero' ? 'zero' : 'pole';
  const pick = (s: SimState) => (what === 'zero' ? s.items.find((i) => i.type === 'zero') : s.items.filter((i) => i.type === 'pole' && i.kind === 'real').sort((a, b) => a.re - b.re)[0]);
  const raf = useRef(0);
  const write = (v: number, st: SimStore) => {
    const s = st.get();
    const it = pick(s);
    if (it) st.update({ items: s.items.map((i) => (i.id === it.id ? { ...i, re: v } : i)) });
  };
  const control: MiniControl = {
    label: <span className="text-[12.5px]">added {type} at</span>,
    min: -25, max: -0.2, step: 0.01, accent: what === 'zero' ? 'mi' : 'co',
    read: (s) => pick(s)?.re ?? NaN,
    write,
  };
  const slideIn = (store: SimStore) => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const target = what === 'zero' ? -3 : -2;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 2600);
      const e = 1 - Math.pow(1 - k, 3);
      write(-25 + (target + 25) * e, store);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  return (
    <MiniSim
      preset={preset}
      controls={[control]}
      height={280}
      footer={(st) => <Btn onClick={() => slideIn(st)}>{Icon.play}Slide the {type} in from far away</Btn>}
      caption={what === 'zero'
        ? 'Adding a zero pulls the locus to the left: more stable, faster settling. Here the zero at −3 bends the branches of K/(s(s+1)) into a circle around it.'
        : 'Adding a pole pushes the locus to the right: K/(s(s+1)) never goes unstable, but with a third pole at −2 the branches cross the jω-axis (at K = 6).'}
    />
  );
}

// ------------------------------------------------------------------------------------------------
// 6. Sensitivity
// ------------------------------------------------------------------------------------------------
export function SensitivityWidget() {
  const [K, setK] = useState(10);
  const [a, setA] = useState(100);
  const F = (k: number, x: number) => k / (k + x);
  const F1 = F(K, a), F3 = F(K, 3 * a);
  const S = -a / (K + a);
  return (
    <div className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-4">
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <Slider value={K} min={1} max={500} log onChange={setK} label={<span className="font-serif italic text-[15px]">K</span>} display={fmt(K, 3)} accent="au" />
        <Slider value={a} min={1} max={500} log onChange={setA} label={<span className="font-serif italic text-[15px]">a</span>} display={fmt(a, 3)} accent="pu" />
      </div>
      <div className="mt-3 space-y-1 text-[14px]">
        <Tex display>{`F=\\frac{K}{K+a}=${fmtTeX(F1, 3)},\\qquad a\\to 3a:\\;F=${fmtTeX(F3, 3)}\\;(${fmtTeX(((F3 - F1) / F1) * 100, 3)}\\%)`}</Tex>
        <Tex display>{`S_{F:a}=\\frac{a}{F}\\frac{\\partial F}{\\partial a}=-\\frac{a}{K+a}=${fmtTeX(S, 3)}`}</Tex>
      </div>
      <p className="mt-1 text-[12.5px] text-ink-mute">A 200 % change in a moves F by far less than 200 %. Raising K drives the sensitivity towards zero — the same effect feedback gain has on a closed loop.</p>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// 7. Input-type explorer for steady-state errors (simple)
// ------------------------------------------------------------------------------------------------
export function InputsWidget() {
  const [k, setK] = useState<'step' | 'ramp' | 'parabola'>('step');
  const draw = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const T = 4;
    const n = 200;
    const t = Array.from({ length: n }, (_, i) => (T * i) / (n - 1));
    const y = t.map((x) => (k === 'step' ? 1 : k === 'ramp' ? x : 0.5 * x * x));
    const f = frame(W, H, { x0: 0, x1: T, y0: 0, y1: k === 'step' ? 1.3 : k === 'ramp' ? T * 1.1 : 0.5 * T * T * 1.1 }, { l: 40, r: 10, t: 12, b: 24 });
    drawAxes(ctx, f, { xLabel: 't', compact: true });
    drawSeries(ctx, f, { t, y, color: COLORS.input, width: 2.4, glow: 10 });
  };
  const tex = { step: 'r(t)=u(t)\\;\\leftrightarrow\\;R(s)=\\tfrac{1}{s}', ramp: 'r(t)=t\\,u(t)\\;\\leftrightarrow\\;R(s)=\\tfrac{1}{s^2}', parabola: 'r(t)=\\tfrac12 t^2u(t)\\;\\leftrightarrow\\;R(s)=\\tfrac{1}{s^3}' }[k];
  return (
    <div className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <Seg value={k} onChange={setK} options={[{ v: 'step', label: 'Step' }, { v: 'ramp', label: 'Ramp' }, { v: 'parabola', label: 'Parabola' }]} />
        <Tex>{tex}</Tex>
      </div>
      <Canvas key={k} draw={draw} className="rounded-lg" style={{ height: 160 }} />
    </div>
  );
}
