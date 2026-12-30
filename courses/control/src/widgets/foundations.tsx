// Widgets for the Foundations part: feedback in everyday terms, complex numbers, quadratic roots, exponentials.
import { useMemo, useRef, useState } from 'react';
import { Tex } from '../components/Tex';
import { Slider, Seg, Btn } from '../components/ui';
import { fmt, fmtTeX } from '../math/format';

const CY = '#58C4DD', AU = '#F0C674', CO = '#FC6255', MI = '#83C167', PU = '#C9A6DA';
const GRID = 'rgba(255,255,255,0.06)', AXIS = 'rgba(230,237,243,0.35)', TXT = 'rgba(230,237,243,0.6)';

function useSvgPoint(ref: React.RefObject<SVGSVGElement>, vb: { w: number; h: number }) {
  return (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * vb.w, y: ((e.clientY - r.top) / r.height) * vb.h };
  };
}

// ------------------------------------------------------------------------------------------------
// 1. Open loop versus closed loop
// ------------------------------------------------------------------------------------------------
function simulateLoop(K: number, g: number, dist: boolean, closed: boolean) {
  const dt = 0.01, n = 1001;
  const t = new Float64Array(n), y = new Float64Array(n);
  let v = 0;
  const f = (tt: number, yy: number) => {
    const d = dist && tt >= 4 ? -0.5 : 0;
    const u = closed ? 1 + K * (1 - yy) : 1;
    return -yy + g * u + d;
  };
  for (let i = 0; i < n; i++) {
    const tt = i * dt;
    t[i] = tt; y[i] = v;
    const k1 = f(tt, v), k2 = f(tt + dt / 2, v + (dt / 2) * k1), k3 = f(tt + dt / 2, v + (dt / 2) * k2), k4 = f(tt + dt, v + dt * k3);
    v += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return { t, y };
}

export function OpenClosedDemo() {
  const [K, setK] = useState(6);
  const [g, setG] = useState(1);
  const [dist, setDist] = useState(true);
  const open = useMemo(() => simulateLoop(K, g, dist, false), [K, g, dist]);
  const closed = useMemo(() => simulateLoop(K, g, dist, true), [K, g, dist]);
  const W = 560, H = 230, L = 40, Rr = 12, T = 14, Bm = 26;
  const X = (t: number) => L + (t / 10) * (W - L - Rr);
  const Y = (v: number) => T + (1 - v / 1.3) * (H - T - Bm);
  const path = (r: { t: Float64Array; y: Float64Array }) => Array.from(r.t).map((t, i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(Math.max(-0.1, Math.min(1.3, r.y[i]))).toFixed(1)}`).join('');
  const fo = open.y[open.y.length - 1], fc = closed.y[closed.y.length - 1];
  return (
    <figure className="not-prose my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Open-loop and closed-loop responses">
        {[0, 2, 4, 6, 8, 10].map((t) => <g key={t}><line x1={X(t)} x2={X(t)} y1={T} y2={H - Bm} stroke={GRID} /><text x={X(t)} y={H - 9} fill={TXT} fontSize={10} textAnchor="middle">{t}</text></g>)}
        {[0, 0.5, 1].map((v) => <g key={v}><line x1={L} x2={W - Rr} y1={Y(v)} y2={Y(v)} stroke={GRID} /><text x={L - 6} y={Y(v) + 3} fill={TXT} fontSize={10} textAnchor="end">{v}</text></g>)}
        {dist && <rect x={X(4)} y={T} width={X(10) - X(4)} height={H - T - Bm} fill="rgba(252,98,85,0.06)" />}
        {dist && <text x={X(4) + 6} y={T + 12} fill={CO} fontSize={10.5}>door opens: heat leaks out</text>}
        <line x1={L} x2={W - Rr} y1={Y(1)} y2={Y(1)} stroke={CY} strokeDasharray="5 4" strokeWidth={1.4} />
        <text x={W - Rr - 4} y={Y(1) - 6} fill={CY} fontSize={10.5} textAnchor="end">target</text>
        <path d={path(open)} fill="none" stroke={PU} strokeWidth={2.2} />
        <path d={path(closed)} fill="none" stroke={AU} strokeWidth={2.4} style={{ filter: 'drop-shadow(0 0 4px rgba(240,198,116,0.5))' }} />
        <text x={W - Rr - 4} y={H - Bm - 6} fill={TXT} fontSize={10} textAnchor="end">time (s)</text>
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px]">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 rounded" style={{ background: PU }} />open loop — fixed input, never looks at the output</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 rounded" style={{ background: AU }} />closed loop — measures the output and corrects</span>
      </div>
      <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <Slider value={K} min={0} max={30} step={0.1} onChange={setK} label={<span className="text-[12.5px]">gain K</span>} display={fmt(K, 3)} accent="au" />
        <Slider value={g} min={0.5} max={1.5} step={0.01} onChange={setG} label={<span className="text-[12.5px]">heater strength</span>} display={`${fmt(g * 100, 3)} %`} accent="pu" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
        <Btn tone={dist ? 'primary' : 'ghost'} onClick={() => setDist(!dist)}>{dist ? 'Disturbance on' : 'Disturbance off'}</Btn>
        <span className="font-mono text-[12px] text-ink-dim">at t = 10 s · open loop {fmt(fo, 3)} · closed loop {fmt(fc, 3)} · target 1</span>
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-ink-mute">
        A room heater. Open loop: switch it to the setting you worked out in advance and hope. Closed loop: the thermostat compares the temperature with the target and adds K × (error) to the heater input. Open the door or weaken the heater — the open-loop room drifts away, the closed-loop room barely moves. Raise K and the correction gets faster and the leftover error, 1/(1+K) of the disturbance, gets smaller.
      </figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------------------------------------
// 2. Complex numbers as points
// ------------------------------------------------------------------------------------------------
export function ComplexExplorer() {
  const ref = useRef<SVGSVGElement>(null);
  const W = 400, H = 300, sc = 40, ox = 200, oy = 150;
  const [z, setZ] = useState({ re: 3, im: 2 });
  const [w, setW] = useState({ re: 1, im: 1 });
  const [mul, setMul] = useState(false);
  const drag = useRef<'z' | 'w' | null>(null);
  const pt = useSvgPoint(ref, { w: W, h: H });
  const snap = (v: number) => Math.round(v * 10) / 10;
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const p = pt(e);
    const v = { re: snap(Math.max(-4.8, Math.min(4.8, (p.x - ox) / sc))), im: snap(Math.max(-3.6, Math.min(3.6, (oy - p.y) / sc))) };
    (drag.current === 'z' ? setZ : setW)(v);
  };
  const X = (re: number) => ox + re * sc, Y = (im: number) => oy - im * sc;
  const mag = Math.hypot(z.re, z.im), ang = Math.atan2(z.im, z.re);
  const prod = { re: z.re * w.re - z.im * w.im, im: z.re * w.im + z.im * w.re };
  const arc = (r: number, a: number) => {
    const large = Math.abs(a) > Math.PI ? 1 : 0;
    return `M${X(r)} ${Y(0)} A${r * sc} ${r * sc} 0 ${large} ${a >= 0 ? 0 : 1} ${X(r * Math.cos(a))} ${Y(r * Math.sin(a))}`;
  };
  const cpx = (c: { re: number; im: number }) => `${fmtTeX(c.re, 3)}${c.im < 0 ? '-' : '+'}j${fmtTeX(Math.abs(c.im), 3)}`;
  const deg = (a: number) => (a * 180) / Math.PI;
  return (
    <figure className="not-prose my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg bg-bg" onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
          {Array.from({ length: 11 }, (_, i) => i - 5).map((k) => <line key={`v${k}`} x1={X(k)} x2={X(k)} y1={0} y2={H} stroke={GRID} />)}
          {Array.from({ length: 9 }, (_, i) => i - 4).map((k) => <line key={`h${k}`} x1={0} x2={W} y1={Y(k)} y2={Y(k)} stroke={GRID} />)}
          <line x1={0} x2={W} y1={oy} y2={oy} stroke={AXIS} /><line x1={ox} x2={ox} y1={0} y2={H} stroke={AXIS} />
          <text x={W - 6} y={oy - 6} fill={TXT} fontSize={11} textAnchor="end">real</text>
          <text x={ox + 6} y={12} fill={TXT} fontSize={11}>imaginary (j)</text>
          {[-4, -2, 2, 4].map((k) => <text key={k} x={X(k)} y={oy + 13} fill={TXT} fontSize={9.5} textAnchor="middle">{k}</text>)}
          {[-3, -2, -1, 1, 2, 3].map((k) => <text key={k} x={ox - 5} y={Y(k) + 3} fill={TXT} fontSize={9.5} textAnchor="end">{k}j</text>)}
          {/* projections */}
          <line x1={X(z.re)} x2={X(z.re)} y1={Y(0)} y2={Y(z.im)} stroke={CY} strokeDasharray="3 3" opacity={0.6} />
          <line x1={X(0)} x2={X(z.re)} y1={Y(z.im)} y2={Y(z.im)} stroke={CY} strokeDasharray="3 3" opacity={0.6} />
          {/* conjugate */}
          {!mul && <>
            <line x1={ox} y1={oy} x2={X(z.re)} y2={Y(-z.im)} stroke={CY} opacity={0.25} strokeWidth={1.5} />
            <circle cx={X(z.re)} cy={Y(-z.im)} r={5} fill="none" stroke={CY} opacity={0.5} />
            <text x={X(z.re) + 8} y={Y(-z.im) + 4} fill={CY} opacity={0.6} fontSize={11}>z̄ (conjugate)</text>
          </>}
          {/* magnitude and angle */}
          <line x1={ox} y1={oy} x2={X(z.re)} y2={Y(z.im)} stroke={CY} strokeWidth={2.2} />
          {mag > 0.2 && <path d={arc(Math.min(0.9, mag * 0.45), ang)} fill="none" stroke={AU} strokeWidth={1.6} />}
          {mag > 0.2 && <text x={X(Math.min(0.9, mag * 0.45) * 1.25 * Math.cos(ang / 2)) + 2} y={Y(Math.min(0.9, mag * 0.45) * 1.25 * Math.sin(ang / 2)) + 4} fill={AU} fontSize={12} fontStyle="italic">θ</text>}
          {mul && <>
            <line x1={ox} y1={oy} x2={X(w.re)} y2={Y(w.im)} stroke={MI} strokeWidth={1.8} />
            <line x1={ox} y1={oy} x2={X(prod.re)} y2={Y(prod.im)} stroke={PU} strokeWidth={2.2} strokeDasharray="6 3" />
            <circle cx={X(prod.re)} cy={Y(prod.im)} r={6} fill={PU} />
            <text x={X(prod.re) + 9} y={Y(prod.im) - 6} fill={PU} fontSize={12}>z·w</text>
            <circle cx={X(w.re)} cy={Y(w.im)} r={8} fill={MI} stroke="#0E1117" strokeWidth={2} style={{ cursor: 'grab' }} onPointerDown={(e) => { drag.current = 'w'; (e.target as Element).setPointerCapture?.(e.pointerId); }} />
            <text x={X(w.re) + 10} y={Y(w.im) - 8} fill={MI} fontSize={12}>w</text>
          </>}
          <circle cx={X(z.re)} cy={Y(z.im)} r={9} fill={CY} stroke="#0E1117" strokeWidth={2} style={{ cursor: 'grab', filter: 'drop-shadow(0 0 6px rgba(88,196,221,0.7))' }} onPointerDown={(e) => { drag.current = 'z'; (e.target as Element).setPointerCapture?.(e.pointerId); }} />
          <text x={X(z.re) + 11} y={Y(z.im) - 9} fill={CY} fontSize={12.5} fontWeight={600}>z</text>
        </svg>
        <div className="space-y-1.5 text-[14px]">
          <div className="text-[12px] text-ink-mute">Drag the cyan point. Each number is a point: across = real part, up = imaginary part.</div>
          <div><Tex>{`z=a+jb=${cpx(z)}`}</Tex></div>
          <div><Tex>{`|z|=\\sqrt{a^2+b^2}=${fmtTeX(mag, 3)}`}</Tex> <span className="text-[12px] text-ink-mute">(length)</span></div>
          <div><Tex>{`\\theta=\\angle z=${fmtTeX(deg(ang), 3)}^\\circ=${fmtTeX(ang, 3)}\\text{ rad}`}</Tex></div>
          <div><Tex>{`z=|z|\\,e^{j\\theta}=${fmtTeX(mag, 3)}\\,e^{j${fmtTeX(ang, 3)}}`}</Tex></div>
          <div><Tex>{`\\bar z=${cpx({ re: z.re, im: -z.im })},\\quad z\\bar z=|z|^2=${fmtTeX(mag * mag, 3)}`}</Tex></div>
          <div className="pt-1"><Seg value={mul ? 'm' : 'n'} onChange={(v) => setMul(v === 'm')} options={[{ v: 'n', label: 'one number' }, { v: 'm', label: 'multiply z · w' }]} size="sm" /></div>
          {mul && <div className="space-y-1">
            <div><Tex>{`w=${cpx(w)},\\; z w=${cpx(prod)}`}</Tex></div>
            <div className="text-[12.5px] leading-relaxed text-ink-dim">Lengths multiply (<Tex>{`${fmtTeX(mag, 3)}\\times${fmtTeX(Math.hypot(w.re, w.im), 3)}=${fmtTeX(Math.hypot(prod.re, prod.im), 3)}`}</Tex>) and angles add (<Tex>{`${fmtTeX(deg(ang), 3)}^\\circ+${fmtTeX(deg(Math.atan2(w.im, w.re)), 3)}^\\circ`}</Tex>). Multiplying by <Tex>j</Tex> is a quarter turn.</div>
          </div>}
        </div>
      </div>
    </figure>
  );
}

// ------------------------------------------------------------------------------------------------
// 3. The quadratic s² + bs + c: parabola, roots and completing the square
// ------------------------------------------------------------------------------------------------
export function QuadraticRoots() {
  const [b, setB] = useState(2);
  const [c, setC] = useState(5);
  const disc = b * b - 4 * c;
  const h = -b / 2, k = c - (b * b) / 4; // p(s) = (s − h)² + k
  const roots = disc >= 0 ? [h - Math.sqrt(disc) / 2, h + Math.sqrt(disc) / 2] : null;
  const wim = disc < 0 ? Math.sqrt(-disc) / 2 : 0;
  // parabola panel
  const PW = 300, PH = 220;
  const x0 = h - 5, x1 = h + 5, y0 = Math.min(-6, k - 2), y1 = Math.max(18, k + 6);
  const PX = (x: number) => 30 + ((x - x0) / (x1 - x0)) * (PW - 40), PY = (y: number) => 10 + (1 - (y - y0) / (y1 - y0)) * (PH - 30);
  const curve = Array.from({ length: 161 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 160; const y = x * x + b * x + c; return `${i ? 'L' : 'M'}${PX(x).toFixed(1)} ${PY(Math.max(y0 - 40, Math.min(y1 + 40, y))).toFixed(1)}`; }).join('');
  // s-plane panel
  const SW = 220, SH = 220, ss = Math.max(3, Math.abs(h) + 1.2, wim + 1, roots ? Math.max(...roots.map(Math.abs)) + 1 : 0);
  const SX = (x: number) => SW / 2 + (x / ss) * (SW / 2 - 12), SY = (y: number) => SH / 2 - (y / ss) * (SH / 2 - 12);
  const sStep = ss > 5 ? 2 : 1;
  const sTicks = Array.from({ length: 2 * Math.floor(ss / sStep) + 1 }, (_, i) => (i - Math.floor(ss / sStep)) * sStep).filter((v) => v !== 0 && Math.abs(v) < ss);
  const cross = (x: number, y: number, key: string) => <g key={key} stroke={CO} strokeWidth={2.6} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 5px rgba(252,98,85,0.8))' }}><line x1={SX(x) - 6} y1={SY(y) - 6} x2={SX(x) + 6} y2={SY(y) + 6} /><line x1={SX(x) + 6} y1={SY(y) - 6} x2={SX(x) - 6} y2={SY(y) + 6} /></g>;
  const kase = Math.abs(disc) < 1e-9 ? 'repeated real root' : disc > 0 ? 'two different real roots' : 'a complex-conjugate pair';
  return (
    <figure className="not-prose my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-1 text-[11.5px] uppercase tracking-[0.12em] text-ink-mute">p(s) for real s</div>
          <svg viewBox={`0 0 ${PW} ${PH}`} className="h-auto w-full rounded-lg bg-bg">
            <line x1={30} x2={PW - 10} y1={PY(0)} y2={PY(0)} stroke={AXIS} />
            {x0 < 0 && x1 > 0 && <line x1={PX(0)} x2={PX(0)} y1={10} y2={PH - 20} stroke={AXIS} />}
            <clipPath id="qclip"><rect x={30} y={10} width={PW - 40} height={PH - 30} /></clipPath>
            <path d={curve} fill="none" stroke={AU} strokeWidth={2.2} clipPath="url(#qclip)" />
            <line x1={PX(h)} x2={PX(h)} y1={PY(0)} y2={PY(Math.max(y0, Math.min(y1, k)))} stroke={CY} strokeDasharray="3 3" />
            <circle cx={PX(h)} cy={PY(Math.max(y0, Math.min(y1, k)))} r={3.5} fill={CY} />
            <text x={PX(h) + 6} y={PY(Math.max(y0, Math.min(y1, k))) + (k > 0 ? -6 : 14)} fill={CY} fontSize={10.5}>lowest point: height {fmt(k, 3)}</text>
            {roots?.map((r, i) => <circle key={i} cx={PX(r)} cy={PY(0)} r={4.5} fill={CO} />)}
            <text x={PW - 12} y={PY(0) - 5} fill={TXT} fontSize={10} textAnchor="end">s</text>
          </svg>
        </div>
        <div>
          <div className="mb-1 text-[11.5px] uppercase tracking-[0.12em] text-ink-mute">roots in the s-plane</div>
          <svg viewBox={`0 0 ${SW} ${SH}`} className="h-auto w-full rounded-lg bg-bg">
            <line x1={0} x2={SW} y1={SY(0)} y2={SY(0)} stroke={AXIS} /><line x1={SX(0)} x2={SX(0)} y1={0} y2={SH} stroke={AXIS} />
            <rect x={SX(0)} y={0} width={SW - SX(0)} height={SH} fill="rgba(252,98,85,0.05)" />
            {sTicks.map((v) => <g key={`x${v}`}><line x1={SX(v)} x2={SX(v)} y1={SY(0) - 3} y2={SY(0) + 3} stroke={AXIS} /><text x={SX(v)} y={SY(0) + 14} fill={TXT} fontSize={9.5} textAnchor="middle">{v}</text></g>)}
            {sTicks.map((v) => <g key={`y${v}`}><line x1={SX(0) - 3} x2={SX(0) + 3} y1={SY(v)} y2={SY(v)} stroke={AXIS} /><text x={SX(0) - 5} y={SY(v) + 3} fill={TXT} fontSize={9.5} textAnchor="end">{`${v}j`}</text></g>)}
            {roots ? roots.map((r, i) => cross(r, 0, `r${i}`)) : [cross(h, wim, 'a'), cross(h, -wim, 'b')]}
            <text x={SW - 4} y={SY(0) - 5} fill={TXT} fontSize={10} textAnchor="end">σ</text>
            <text x={SX(0) + 5} y={11} fill={TXT} fontSize={10}>jω</text>
          </svg>
        </div>
      </div>
      <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <Slider value={b} min={-2} max={8} step={0.05} onChange={setB} label={<span className="font-serif italic text-[15px]">b</span>} display={fmt(b, 3)} accent="au" />
        <Slider value={c} min={-4} max={20} step={0.05} onChange={setC} label={<span className="font-serif italic text-[15px]">c</span>} display={fmt(c, 3)} accent="cy" />
      </div>
      <div className="mt-2 space-y-1 overflow-x-auto text-[14px]">
        <div><Tex>{`p(s)=s^2+${fmtTeX(b, 3)}s+${fmtTeX(c, 3)}=\\left(s${h <= 0 ? '+' : '-'}${fmtTeX(Math.abs(h), 3)}\\right)^2${k < 0 ? '-' : '+'}${fmtTeX(Math.abs(k), 3)}`}</Tex></div>
        <div><Tex>{`b^2-4c=${fmtTeX(disc, 3)}`}</Tex> → <span className="text-ink">{kase}</span>:{' '}
          <Tex>{roots ? (Math.abs(disc) < 1e-9 ? `s=${fmtTeX(h, 3)}\\ (\\text{twice})` : `s=${fmtTeX(roots[0], 3)},\\ ${fmtTeX(roots[1], 3)}`) : `s=${fmtTeX(h, 3)}\\pm j${fmtTeX(wim, 3)}`}</Tex>
        </div>
        {c > 0 && <div className="text-[12.5px] text-ink-dim">As a second-order system: <Tex>{`\\omega_n=\\sqrt{c}=${fmtTeX(Math.sqrt(c), 3)},\\ \\zeta=\\tfrac{b}{2\\sqrt c}=${fmtTeX(b / (2 * Math.sqrt(c)), 3)}`}</Tex></div>}
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-ink-mute">
        Real roots are where the parabola crosses the axis. Push its lowest point above the axis (make c bigger than b²/4) and the crossings vanish — the roots have not disappeared, they have moved off the real line into a complex pair at −b/2 ± j√(c − b²/4). The height of the lowest point is exactly the square of the imaginary part.
      </figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------------------------------------
// 4. Exponentials and the time constant
// ------------------------------------------------------------------------------------------------
export function ExpWidget() {
  const [a, setA] = useState(1);
  const [step, setStep] = useState(false);
  const W = 560, H = 220, L = 40, R = 12, T = 14, B = 26, tMax = 5;
  const yMax = a < 0 ? 4 : 1.15;
  const X = (t: number) => L + (t / tMax) * (W - L - R), Y = (v: number) => T + (1 - v / yMax) * (H - T - B);
  const f = (t: number) => (step ? 1 - Math.exp(-a * t) : Math.exp(-a * t));
  const d = Array.from({ length: 201 }, (_, i) => { const t = (tMax * i) / 200; return `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(Math.max(-0.05, Math.min(yMax, f(t)))).toFixed(1)}`; }).join('');
  const tau = a > 0 ? 1 / a : Infinity;
  const marks = a > 0 ? [1, 2, 3, 4].map((k) => k * tau).filter((t) => t <= tMax) : [];
  return (
    <figure className="not-prose my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full rounded-lg bg-bg">
        {[0, 1, 2, 3, 4, 5].map((t) => <g key={t}><line x1={X(t)} x2={X(t)} y1={T} y2={H - B} stroke={GRID} /><text x={X(t)} y={H - 9} fill={TXT} fontSize={10} textAnchor="middle">{t}</text></g>)}
        {(a < 0 ? [0, 1, 2, 3, 4] : [0, 0.5, 1]).map((v) => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={GRID} /><text x={L - 6} y={Y(v) + 3} fill={TXT} fontSize={10} textAnchor="end">{v}</text></g>)}
        {a > 0 && tau <= tMax && <line x1={X(0)} y1={Y(step ? 0 : 1)} x2={X(tau)} y2={Y(step ? 1 : 0)} stroke={CY} strokeDasharray="5 4" />}
        {marks.map((t, i) => {
          const v = f(t);
          return (
            <g key={i}>
              <line x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(v)} stroke={MI} strokeDasharray="2 3" opacity={0.7} />
              <circle cx={X(t)} cy={Y(v)} r={4} fill={MI} />
              <text x={X(t) + 5} y={Y(v) - 7} fill={MI} fontSize={10.5}>{`${i + 1}τ: ${fmt(v, 2)}`}</text>
            </g>
          );
        })}
        <path d={d} fill="none" stroke={AU} strokeWidth={2.4} style={{ filter: 'drop-shadow(0 0 4px rgba(240,198,116,0.5))' }} />
        <text x={W - R - 4} y={H - B - 6} fill={TXT} fontSize={10} textAnchor="end">t (s)</text>
      </svg>
      <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-[1fr_auto]">
        <Slider value={a} min={-0.6} max={4} step={0.01} onChange={setA} label={<span className="font-serif italic text-[15px]">a</span>} display={fmt(a, 3)} accent="co" />
        <Seg value={step ? 's' : 'd'} onChange={(v) => setStep(v === 's')} options={[{ v: 'd', label: <Tex>{'e^{-at}'}</Tex> }, { v: 's', label: <Tex>{'1-e^{-at}'}</Tex> }]} size="sm" />
      </div>
      <div className="mt-1 text-[14px]">
        {a > 0 ? <Tex>{`\\tau=\\tfrac{1}{a}=${fmtTeX(tau, 3)}\\text{ s},\\qquad 4\\tau=${fmtTeX(4 * tau, 3)}\\text{ s}`}</Tex> : a === 0 ? <span className="text-ink-dim">a = 0: nothing changes — the slope is a·y = 0.</span> : <span className="text-co">a &lt; 0: the exponential grows without limit. This is what an unstable pole does.</span>}
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-ink-mute">
        The dashed tangent at t = 0 reaches the end value exactly one time constant later. After each τ the distance still to go is multiplied by 0.37: 37 %, 14 %, 5 %, then 2 % after 4τ — which is why the settling time of a first-order system is 4τ.
      </figcaption>
    </figure>
  );
}
