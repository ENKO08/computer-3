// The elementary signals: the impulse as the limit of narrow pulses (sifting and scaling), signals
// built from steps and ramps, and the course's home-page animation.
import { useEffect, useState } from 'react';
import { Panel, Seg, Slider, Readout, Btn, Chip } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { integrate, WAVES, partial } from '../engine/sig';
import { stepRamp, tail, type StepRamp } from '../engine/pw';
import { ACC, CY, CO, MI, PU, AU, DIM, Picker, Formula, Legend, fmt, texNum } from './common';

// ================================================================================================ the impulse
const FN: Record<string, { label: string; tex: string; f: (t: number) => number; xr: [number, number]; yr: [number, number] }> = {
  quad: { label: 't² + 3t + 2', tex: 'f(t)=t^2+3t+2', f: (t) => t * t + 3 * t + 2, xr: [-3.5, 2.5], yr: [-1, 14] },
  cos: { label: 'cos t', tex: 'f(t)=\\cos t', f: Math.cos, xr: [-4, 4], yr: [-1.4, 4] },
  exp: { label: 'e^{t/2}', tex: 'f(t)=e^{t/2}', f: (t) => Math.exp(t / 2), xr: [-3, 3], yr: [-0.5, 6] },
};

export function ImpulseLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<'sift' | 'scale'>(arg === 'scale' ? 'scale' : 'sift');
  const [fk, setFk] = useState(FN[arg] ? arg : 'quad');
  const [eps, setEps] = useState(0.8);
  const [t0, setT0] = useState(1);
  const [a, setA] = useState(4);
  const F = FN[fk];
  const h = 1 / eps;
  const lo = t0 - eps / 2, hi = t0 + eps / 2;
  const sift = integrate((t) => F.f(t) * h, lo, hi, 400);
  const top = mode === 'sift' ? F.yr[1] : 6;
  const pulse = (c: number, w: number, ht: number) => [[c - w / 2, 0], [c - w / 2, ht], [c + w / 2, ht], [c + w / 2, 0]] as [number, number][];
  return (
    <Panel
      title="The unit impulse: a pulse squeezed to zero width"
      sub={mode === 'sift' ? 'Sifting: the impulse picks out one value' : 'Scaling time changes the area'}
      right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'sift', label: 'Sifting' }, { v: 'scale', label: 'δ(at)' }]} />}
      foot={<Inline text={mode === 'sift'
        ? 'A pulse of width $\\varepsilon$ and height $1/\\varepsilon$ always has **area 1**. As $\\varepsilon\\to0$ it becomes $\\delta(t-t_0)$, and $\\displaystyle\\int f(t)\\,\\delta(t-t_0)\\,dt=f(t_0)$: the integral just reads $f$ at the spike. The 1 belongs to the **area**, not the height.'
        : 'Squeezing time by $a$ narrows the pulse to width $\\varepsilon/|a|$ but leaves its height alone, so the area drops to $1/|a|$: $\\delta(at)=\\dfrac{1}{|a|}\\,\\delta(t)$. For example $\\displaystyle\\int 3\\,\\delta(4t)\\,dt=\\tfrac34$.'} />}
    >
      <div className="space-y-3">
        {mode === 'sift' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] text-ink-mute">f(t) =</span>
              {Object.entries(FN).map(([k, q]) => <Chip key={k} on={fk === k} onClick={() => setFk(k)} color="cy">{q.label}</Chip>)}
            </div>
            <Plot xr={F.xr} yr={F.yr} h={250} xl="t"
              areas={[{ pts: sample((t) => (t >= lo && t <= hi ? Math.min(F.f(t), top * 1.05) : 0), lo, hi, 80), color: MI, opacity: 0.35 }]}
              series={[{ pts: sample(F.f, F.xr[0], F.xr[1], 400), color: CY, width: 2.2 }, { pts: pulse(t0, eps, h), color: ACC, width: 2.4 }]}
              dots={[{ x: t0, y: F.f(t0), color: AU, r: 5 }]}
              extra={(S) => h > top ? <text x={S.x(t0) + 8} y={S.y(top) + 14} fontSize="11.5" fill={ACC} fontFamily="JetBrains Mono, monospace">height 1/ε = {fmt(h, 3)} ↑</text> : null}
            />
            <Legend items={[{ c: CY, label: F.label }, { c: ACC, label: 'pulse of width ε, height 1/ε' }, { c: MI, label: 'the integral picks up f only under the pulse', box: true }]} />
            <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              <Slider label="ε" value={eps} min={0.04} max={2} log onChange={setEps} display={fmt(eps, 3)} />
              <Slider label="t₀" value={t0} min={F.xr[0] + 0.5} max={F.xr[1] - 0.5} step={0.05} onChange={setT0} display={fmt(t0, 3)} accent="au" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Readout label="area of pulse" value="1" />
              <Readout label="∫ f(t) · pulse dt" value={fmt(sift, 5)} tone="mi" />
              <Readout label="f(t₀)" value={fmt(F.f(t0), 5)} tone="au" />
            </div>
          </>
        ) : (
          <>
            <Formula tex={`\\int_{-\\infty}^{\\infty}\\delta(${texNum(a)}t)\\,dt=\\frac{1}{|${texNum(a)}|}=${texNum(1 / Math.abs(a))}`} />
            <Plot xr={[-2, 2]} yr={[0, top]} h={230} xl="t"
              series={[{ pts: pulse(0, eps, h), color: DIM, width: 1.8, dash: '5 4' }, { pts: pulse(0, eps / Math.abs(a), h), color: ACC, width: 2.6 }]}
              extra={(S) => h > top ? <text x={S.x(0) + 10} y={S.y(top) + 14} fontSize="11.5" fill={ACC} fontFamily="JetBrains Mono, monospace">height 1/ε = {fmt(h, 3)} ↑</text> : null}
            />
            <Legend items={[{ c: DIM, label: 'pulse p(t): area 1', dash: true }, { c: ACC, label: 'p(at): same height, width ÷ |a|' }]} />
            <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              <Slider label="ε" value={eps} min={0.04} max={2} log onChange={setEps} display={fmt(eps, 3)} />
              <Slider label="|a|" value={a} min={0.25} max={6} step={0.25} onChange={setA} display={fmt(a, 3)} accent="au" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Readout label="width of p(at)" value={fmt(eps / Math.abs(a), 4)} />
              <Readout label="area of p(at)" value={fmt(1 / Math.abs(a), 4)} tone="ac" />
              <Readout label="sequence δ[an] at 0" value="1 (unchanged)" />
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}

// ================================================================================================ steps and ramps
const BUILD: Record<string, { label: string; from: string; terms: StepRamp[] }> = {
  pulse: { label: 'Pulse on [0, 1]', from: 'Lecture 2 · the pulse used for shifting', terms: [{ kind: 'u', c: 1, d: 0 }, { kind: 'u', c: -1, d: 1 }] },
  trap: { label: 'Ramp, flat top, drop', from: 'Extra practice', terms: [{ kind: 'r', c: 1, d: 0 }, { kind: 'r', c: -1, d: 2 }, { kind: 'u', c: -2, d: 5 }] },
  pastA: { label: 'Rising edge to 3 at t = 4', from: 'Past papers A and B · Q2(a) signal', terms: [{ kind: 'r', c: 0.75, d: 0 }, { kind: 'r', c: -0.75, d: 4 }, { kind: 'u', c: -3, d: 4 }] },
  tri: { label: 'Triangle t, then 4 − t', from: 'Past paper B · Q1(c) signal', terms: [{ kind: 'r', c: 1, d: 0 }, { kind: 'r', c: -2, d: 2 }, { kind: 'r', c: 1, d: 4 }] },
  stair: { label: 'Staircase', from: 'Extra practice', terms: [{ kind: 'u', c: 1, d: 0 }, { kind: 'u', c: 1, d: 1 }, { kind: 'u', c: 1, d: 2 }, { kind: 'u', c: -3, d: 3 }] },
};
const TERM_COLORS = [CY, PU, AU, CO, MI, '#7DD3FC'];

const termTex = (x: StepRamp, first: boolean) => {
  const fn = `${x.kind}(t${x.d === 0 ? '' : x.d > 0 ? `-${texNum(x.d)}` : `+${texNum(-x.d)}`})`;
  const mag = Math.abs(x.c);
  const coef = Math.abs(mag - 1) < 1e-12 ? '' : texNum(mag);
  const sign = x.c < 0 ? '-' : first ? '' : '+';
  return `${sign}${coef}${fn}`;
};

export function BuildLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(BUILD[arg] ? arg : 'trap');
  const [terms, setTerms] = useState<StepRamp[]>(BUILD[BUILD[arg] ? arg : 'trap'].terms);
  const load = (k: string) => { if (!BUILD[k]) return; setKey(k); setTerms(BUILD[k].terms); };
  const set = (i: number, patch: Partial<StepRamp>) => { setKey(''); setTerms(terms.map((x, j) => (j === i ? { ...x, ...patch } : x))); };
  const x = (t: number) => stepRamp(terms, t);
  const xr: [number, number] = [-2, 8];
  const vals = sample(x, xr[0], xr[1], 500).map((p) => p[1]);
  const lo = Math.min(-0.5, ...vals), hi = Math.max(1, ...vals);
  const tl = tail(terms);
  const finite = Math.abs(tl.slope) < 1e-9 && Math.abs(tl.level) < 1e-9;
  const tex = `x(t)=${terms.length ? terms.map((q, i) => termTex(q, i === 0)).join('') : '0'}`;
  return (
    <Panel
      title="Build a signal from steps and ramps"
      sub={BUILD[key]?.from ?? 'Your own signal'}
      right={<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own signal' }] : []), ...Object.entries(BUILD).map(([v, q]) => ({ v, label: q.label }))]} />}
      foot={<Inline text="Read a piecewise-linear signal from left to right. At every corner, **add a ramp** $c\,r(t-d)$ to change the slope by $c$; at every jump, **add a step** $c\,u(t-d)$ to jump by $c$. Because $r(t)=t\,u(t)$ and $u(t)=\tfrac{d}{dt}r(t)$, steps and ramps (and the impulse $\delta(t)=\tfrac{d}{dt}u(t)$) are one family." />}
    >
      <div className="space-y-3">
        <Formula tex={tex} />
        <Plot xr={xr} yr={[lo - 0.4, hi + 0.5]} h={240} xl="t" xstep={1}
          series={[
            ...terms.map((q, i) => ({ pts: sample((t) => stepRamp([q], t), xr[0], xr[1], 300), color: TERM_COLORS[i % TERM_COLORS.length], width: 1.3, dash: '4 4', opacity: 0.8 })),
            { pts: sample(x, xr[0], xr[1], 1000), color: ACC, width: 2.8 },
          ]} />
        <div className="space-y-1.5">
          {terms.map((q, i) => (
            <div key={i} className="grid items-center gap-x-3 gap-y-1 rounded-lg border border-white/[0.06] bg-bg/40 px-2.5 py-1.5 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <div className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: TERM_COLORS[i % TERM_COLORS.length] }} />
                <Seg size="sm" value={q.kind} onChange={(v) => set(i, { kind: v })} options={[{ v: 'u', label: 'step' }, { v: 'r', label: 'ramp' }]} />
              </div>
              <Slider label="c" value={q.c} min={-3} max={3} step={0.25} onChange={(v) => set(i, { c: v })} display={fmt(q.c, 3)} />
              <Slider label="d" value={q.d} min={-2} max={7} step={0.5} onChange={(v) => set(i, { d: v })} display={fmt(q.d, 3)} accent="cy" />
              <Btn tone="quiet" onClick={() => { setKey(''); setTerms(terms.filter((_, j) => j !== i)); }} aria-label="Remove this term">✕</Btn>
            </div>
          ))}
          {terms.length < 6 && <Btn onClick={() => { setKey(''); setTerms([...terms, { kind: 'u', c: 1, d: 3 }]); }}>+ add a term</Btn>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Readout label="slope for large t" value={fmt(tl.slope)} />
          <Readout label="level for large t" value={fmt(tl.level)} />
          <Readout label="finite length?" value={finite ? 'yes' : 'no'} tone={finite ? 'mi' : 'co'} />
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ home page
export function SigHero() {
  const w = WAVES.oddsq;
  const ORDERS = [1, 3, 5, 7, 9, 13, 19, 29, 45];
  const [k, setK] = useState(2);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setK((x) => (x + 1) % ORDERS.length), 1300);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const N = ORDERS[k];
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-bg-panel/80 p-3 shadow-glow backdrop-blur">
      <div className="mb-1 flex items-center justify-between px-1 text-[11px] uppercase tracking-[0.14em] text-ink-mute">
        <span>Square wave from sines</span>
        <span className="font-mono normal-case tracking-normal text-accent">harmonics 1 to {N}</span>
      </div>
      <Plot xr={[-2 * Math.PI, 2 * Math.PI]} yr={[-1.45, 1.45]} h={160} w={520} xticks={[{ v: -2 * Math.PI, label: '−2π' }, { v: -Math.PI, label: '−π' }, { v: 0, label: '0' }, { v: Math.PI, label: 'π' }, { v: 2 * Math.PI, label: '2π' }]} yticks={[-1, 0, 1]}
        series={[
          { pts: sample((t) => (Math.sin(t) >= 0 ? 1 : -1), -2 * Math.PI, 2 * Math.PI, 800), color: 'rgba(255,255,255,0.22)', width: 1.4 },
          { pts: sample((t) => partial(w, N, t), -2 * Math.PI, 2 * Math.PI, 900), color: ACC, width: 2.4 },
        ]} />
      <Plot xr={[0, 46]} yr={[0, 1.4]} h={110} w={520} xl="harmonic n" yl="bₙ" xstep={5} yticks={[0, 0.5, 1]}
        bars={Array.from({ length: 45 }, (_, i) => i + 1).map((n) => ({ x: n, y: Math.abs(w.bn(n)), w: 0.7, color: n <= N ? ACC : 'rgba(255,255,255,0.14)', opacity: n <= N ? 0.9 : 1 }))} />
    </div>
  );
}
