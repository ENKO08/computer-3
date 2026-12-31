// Part 1 explorers: is a sum of sinusoids periodic (and is a sampled one?), even and odd parts,
// and energy versus power, with every example from Lecture 1 and the past papers as a preset.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider, Readout, Chip } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { analyse, discretePeriod, periodOf, periodValue, sumAt, texFreq, texPeriod, type Tone } from '../engine/tones';
import { energyOn } from '../engine/sig';
import { ACC, CY, CO, PU, MI, DIM, Picker, Formula, Legend, stems, fmt, ratio, Verdicts } from './common';

// ================================================================================================ periodicity
const tone = (amp: number, kind: 'cos' | 'sin', n: number, d = 1, pi = true, phaseDeg = 0): Tone => ({ amp, kind, w: { n, d, pi }, phaseDeg });

interface CtPreset { label: string; from: string; tex: string; dc?: number; tones: Tone[]; irr?: { amp: number; w: number; texT: string; why: string } }
const CT: Record<string, CtPreset> = {
  l1: { label: 'cos(2πt + π/4) + sin 7πt', from: 'Lecture 1 · periodic example', tex: 'x(t)=\\cos\\!\\big(2\\pi t+\\tfrac{\\pi}{4}\\big)+\\sin 7\\pi t', tones: [tone(1, 'cos', 2, 1, true, 45), tone(1, 'sin', 7)] },
  l1b: { label: 'sin πt + sin t', from: 'Lecture 1 · aperiodic example', tex: 'x(t)=\\sin\\pi t+\\sin t', tones: [tone(1, 'sin', 1), tone(1, 'sin', 1, 1, false)] },
  pa1: { label: '2cos(3t + π/3)', from: 'Past paper A · Q2(b)(i)', tex: 'x(t)=2\\cos\\!\\big(3t+\\tfrac{\\pi}{3}\\big)', tones: [tone(2, 'cos', 3, 1, false, 60)] },
  pa2: { label: '|cos(2t − π/3)|²', from: 'Past paper A · Q2(b)(ii)', tex: 'x(t)=\\cos^2\\!\\big(2t-\\tfrac{\\pi}{3}\\big)=\\tfrac12+\\tfrac12\\cos\\!\\big(4t-\\tfrac{2\\pi}{3}\\big)', dc: 0.5, tones: [tone(0.5, 'cos', 4, 1, false, -120)] },
  pa4: { label: 'cos 2πt + sin 10πt', from: 'Past paper A · Q2(b)(iv)', tex: 'x(t)=\\cos 2\\pi t+\\sin 10\\pi t', tones: [tone(1, 'cos', 2), tone(1, 'sin', 10)] },
  pa6: { label: 'cos 2t · sin 3t', from: 'Past paper A · Q2(b)(vi)', tex: 'x(t)=\\cos 2t\\,\\sin 3t=\\tfrac12\\sin 5t+\\tfrac12\\sin t', tones: [tone(0.5, 'sin', 5, 1, false), tone(0.5, 'sin', 1, 1, false)] },
  pb2: { label: 'cos(πt/3) + sin(πt/4)', from: 'Past paper B · Q2(b)(ii)', tex: 'x(t)=\\cos\\tfrac{\\pi t}{3}+\\sin\\tfrac{\\pi t}{4}', tones: [tone(1, 'cos', 1, 3), tone(1, 'sin', 1, 4)] },
  pb3: { label: 'sin² t', from: 'Past paper B · Q2(b)(iii)', tex: 'x(t)=\\sin^2 t=\\tfrac12-\\tfrac12\\cos 2t', dc: 0.5, tones: [tone(-0.5, 'cos', 2, 1, false)] },
  pb4: { label: 'cos t + sin √2 t', from: 'Past paper B · Q2(b)(iv)', tex: 'x(t)=\\cos t+\\sin\\sqrt2\\,t', tones: [tone(1, 'cos', 1, 1, false)], irr: { amp: 1, w: Math.SQRT2, texT: '\\sqrt2\\,\\pi', why: 'T₁/T₂ = 2π/(√2 π) = √2, which is not a ratio of whole numbers.' } },
  tr: { label: 'cos(4πt/3) + sin(πt/2)', from: 'Extra practice', tex: 'x(t)=\\cos\\tfrac{4\\pi t}{3}+\\sin\\tfrac{\\pi t}{2}', tones: [tone(1, 'cos', 4, 3), tone(1, 'sin', 1, 2)] },
  custom: { label: 'Your own pair', from: 'Choose two frequencies', tex: '', tones: [] },
};

interface DtPreset { label: string; from: string; k: number; m: number; pi: boolean }
const DT: Record<string, DtPreset> = {
  s87: { label: 'cos(8πt/7) sampled every second', from: 'Lecture 1 · sampled sinusoids', k: 8, m: 7, pi: true },
  s34: { label: 'cos(3πn/4)', from: 'Extra practice', k: 3, m: 4, pi: true },
  s12: { label: 'cos(n/2)', from: 'Lecture 1 · a sampled sinusoid that never repeats', k: 1, m: 2, pi: false },
};

export function PeriodLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<'ct' | 'dt'>(DT[arg] || arg === 'dt' ? 'dt' : 'ct');
  return mode === 'ct' ? <PeriodCT arg={arg} setMode={setMode} /> : <PeriodDT arg={arg} setMode={setMode} />;
}

const modeSeg = (mode: 'ct' | 'dt', setMode: (m: 'ct' | 'dt') => void) => (
  <Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'ct', label: 'Sum of two' }, { v: 'dt', label: 'Sampled' }]} />
);

function PeriodCT({ arg, setMode }: { arg: string; setMode: (m: 'ct' | 'dt') => void }) {
  const [key, setKey] = useState(CT[arg] ? arg : 'l1');
  const [c, setC] = useState({ n1: 3, d1: 2, p1: true, n2: 5, d2: 4, p2: true });
  const p = CT[key];
  const tones = key === 'custom' ? [tone(1, 'cos', c.n1, c.d1, c.p1), tone(1, 'sin', c.n2, c.d2, c.p2)] : p.tones;
  const dc = p.dc ?? 0;
  const an = analyse(dc, tones);
  const irr = key === 'custom' ? undefined : p.irr;
  const periods = [...tones.map((t) => periodValue(periodOf(t.w))), ...(irr ? [(2 * Math.PI) / irr.w] : [])];
  const periodic = irr ? false : an.periodic;
  const T0 = periodic && an.T0 ? periodValue(an.T0) : null;
  const x = (t: number) => sumAt(dc, tones, t) + (irr ? irr.amp * Math.sin(irr.w * t) : 0);
  const span = T0 ? Math.min(Math.max(2.4 * T0, 4), 80) : Math.min(8 * Math.max(...periods), 80);
  const amp = Math.abs(dc) + tones.reduce((s, t) => s + Math.abs(t.amp), 0) + (irr?.amp ?? 0);
  const T1 = periods[0], T2 = periods[1];
  const tick = (T: number) => Array.from({ length: Math.floor(span / T) + 1 }, (_, k) => k * T).filter((v) => v <= span + 1e-9);
  const top = amp * 1.18;
  const texT = (i: number) => (irr && i === 1 ? irr.texT : texPeriod(periodOf(tones[i].w)));
  const exprTex = key === 'custom' ? `x(t)=\\cos\\big(${texFreq(tones[0].w)}\\,t\\big)+\\sin\\big(${texFreq(tones[1].w)}\\,t\\big)` : p.tex;
  return (
    <Panel
      title="When does a sum of sinusoids repeat?"
      sub={p.from}
      right={<>{modeSeg('ct', setMode)}<Picker value={key} onChange={setKey} options={Object.entries(CT).map(([v, q]) => ({ v, label: q.label }))} /></>}
      foot={<Inline text="Each term repeats on its own clock, $T_1$ and $T_2$. The sum repeats only when both clocks strike together, which needs $T_1/T_2 = q/r$ with whole numbers $q$ and $r$. Then $T_0 = rT_1 = qT_2$ — the least common multiple. An irrational ratio means the ticks never line up again, so the sum is **not periodic**." />}
    >
      <div className="space-y-3">
        <Formula tex={exprTex} />
        {key === 'custom' && (
          <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="text-[12px] tracking-[0.02em] text-cy">cos term: ω₁ = n/d {c.p1 ? '× π' : ''}</div>
              <Slider label="n" value={c.n1} min={1} max={12} step={1} onChange={(v) => setC({ ...c, n1: v })} display={c.n1} accent="cy" />
              <Slider label="d" value={c.d1} min={1} max={8} step={1} onChange={(v) => setC({ ...c, d1: v })} display={c.d1} accent="cy" />
              <Chip on={c.p1} onClick={() => setC({ ...c, p1: !c.p1 })} color="cy">× π</Chip>
            </div>
            <div className="space-y-1">
              <div className="text-[12px] tracking-[0.02em] text-pu">sin term: ω₂ = n/d {c.p2 ? '× π' : ''}</div>
              <Slider label="n" value={c.n2} min={1} max={12} step={1} onChange={(v) => setC({ ...c, n2: v })} display={c.n2} accent="pu" />
              <Slider label="d" value={c.d2} min={1} max={8} step={1} onChange={(v) => setC({ ...c, d2: v })} display={c.d2} accent="pu" />
              <Chip on={c.p2} onClick={() => setC({ ...c, p2: !c.p2 })} color="pu">× π</Chip>
            </div>
          </div>
        )}
        <Plot xr={[0, span]} yr={[-top, top * 1.22]} h={250} xl="t (s)" yl="x(t)"
          series={[
            ...tones.map((t, i) => ({ pts: sample((u) => (i === 0 ? dc : 0) + t.amp * Math[t.kind]((t.w.n / t.w.d) * (t.w.pi ? Math.PI : 1) * u + (t.phaseDeg * Math.PI) / 180), 0, span, 600), color: i === 0 ? CY : PU, width: 1.2, opacity: 0.45 })),
            ...(irr ? [{ pts: sample((u) => irr.amp * Math.sin(irr.w * u), 0, span, 600), color: PU, width: 1.2, opacity: 0.45 }] : []),
            { pts: sample(x, 0, span, 1400), color: ACC, width: 2.2 },
          ]}
          vlines={T0 ? tick(T0).slice(1).map((v) => ({ v, color: 'rgb(var(--t-ink) / 0.5)' })) : []}
          extra={(S) => (
            <g>
              {tick(T1).map((v) => <line key={`a${v}`} x1={S.x(v)} x2={S.x(v)} y1={S.y(top * 1.2)} y2={S.y(top * 1.06)} stroke={CY} strokeWidth={2} />)}
              {T2 !== undefined && tick(T2).map((v) => <line key={`b${v}`} x1={S.x(v)} x2={S.x(v)} y1={S.y(top * 1.04)} y2={S.y(top * 0.9)} stroke={PU} strokeWidth={2} />)}
            </g>
          )}
        />
        <Legend items={[{ c: CY, label: <>ticks every T₁</> }, ...(T2 !== undefined ? [{ c: PU, label: <>ticks every T₂</> }] : []), { c: ACC, label: 'the sum x(t)' }, ...(T0 ? [{ c: 'rgb(var(--t-ink) / 0.6)', label: 'multiples of T₀', dash: true }] : [])]} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Readout label="T₁" value={<Inline text={`$${texT(0)}$`} />} tone="cy" />
          {T2 !== undefined ? <Readout label="T₂" value={<Inline text={`$${texT(1)}$`} />} /> : <Readout label="T₂" value="—" />}
          <Readout label="T₁ / T₂" value={T2 === undefined ? '—' : irr ? '√2 (irrational)' : an.periodic ? ratio(T1 / T2) : 'irrational'} />
          <Readout label="periodic?" value={periodic ? 'yes' : 'no'} tone={periodic ? 'mi' : 'co'} />
          <Readout label="T₀" value={T0 && an.T0 ? <Inline text={`$${texPeriod(an.T0)}$`} /> : '—'} tone="ac" />
        </div>
        {irr && <div className="text-[12.5px] text-ink-dim">{irr.why}</div>}
        {!irr && !periodic && T2 !== undefined && <div className="text-[12.5px] text-ink-dim">One frequency has π in it and the other does not, so the ratio of the periods contains π: it is irrational and the ticks never coincide.</div>}
      </div>
    </Panel>
  );
}

function PeriodDT({ arg, setMode }: { arg: string; setMode: (m: 'ct' | 'dt') => void }) {
  const init = DT[arg] ?? DT.s87;
  const [key, setKey] = useState(DT[arg] ? arg : 's87');
  const [k, setK] = useState(init.k);
  const [m, setM] = useState(init.m);
  const [pi, setPi] = useState(init.pi);
  const load = (v: string) => { if (!DT[v]) return; setKey(v); setK(DT[v].k); setM(DT[v].m); setPi(DT[v].pi); };
  const w = { n: k, d: m, pi };
  const W = (k / m) * (pi ? Math.PI : 1);
  const dp = discretePeriod(w);
  const N = dp?.N ?? null;
  const span = N ? Math.min(Math.max(2 * N + 2, 16), 48) : 40;
  const pts = Array.from({ length: span + 1 }, (_, n) => ({ n, v: Math.cos(W * n) }));
  const Tct = (2 * Math.PI) / W;
  return (
    <Panel
      title="Is a sampled sinusoid periodic?"
      sub={DT[key]?.from ?? 'Choose Ω'}
      right={<>{modeSeg('dt', setMode)}<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own Ω₀' }] : []), ...Object.entries(DT).map(([v, q]) => ({ v, label: q.label }))]} /></>}
      foot={<Inline text="A sequence must repeat after a **whole number** of samples. $\cos\Omega_0 n$ repeats after $N$ samples when $\Omega_0 N = 2\pi m$, so $\dfrac{\Omega_0}{2\pi}=\dfrac mN$ must be a ratio of whole numbers. Then $N$ is the denominator in lowest terms. Sampling a periodic $x(t)$ can therefore give a sequence that **never** repeats." />}
    >
      <div className="space-y-3">
        <Formula tex={`x[n]=\\cos\\!\\big(${texFreq(w)}\\,n\\big),\\qquad \\frac{\\Omega_0}{2\\pi}=${pi ? `\\frac{${k}}{${2 * m}}${dp && (dp.ratio.n !== k || dp.ratio.d !== 2 * m) ? `=\\frac{${dp.ratio.n}}{${dp.ratio.d}}` : ''}` : `\\frac{${k}}{${2 * m}\\pi}\\ \\text{(irrational)}`}`} />
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-3">
          <Slider label="k" value={k} min={1} max={16} step={1} onChange={(v) => { setK(v); setKey(''); }} display={k} />
          <Slider label="m" value={m} min={1} max={12} step={1} onChange={(v) => { setM(v); setKey(''); }} display={m} accent="cy" />
          <div className="flex items-center gap-2 text-[12.5px] text-ink-mute">Ω₀ = k/m <Chip on={pi} onClick={() => { setPi(!pi); setKey(''); }}>× π</Chip></div>
        </div>
        <Plot xr={[-0.5, span + 0.5]} yr={[-1.35, 1.35]} h={230} xl="n" yl="x[n]"
          series={[{ pts: sample((t) => Math.cos(W * t), 0, span, 900), color: DIM, width: 1.3 }]}
          vlines={N ? Array.from({ length: Math.floor(span / N) }, (_, i) => ({ v: (i + 1) * N, color: 'rgb(var(--t-ink) / 0.5)' })) : []}
          extra={stems(pts, ACC, { r: 3.2 })}
        />
        <Legend items={[{ c: ACC, label: 'samples x[n]', dot: true }, { c: DIM, label: 'the continuous cosine they come from' }, ...(N ? [{ c: 'rgb(var(--t-ink) / 0.6)', label: 'every N samples', dash: true }] : [])]} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Readout label="Ω₀ (rad/sample)" value={fmt(W)} />
          <Readout label="period of cos Ω₀t" value={fmt(Tct)} tone="cy" />
          <Readout label="periodic?" value={N ? 'yes' : 'no'} tone={N ? 'mi' : 'co'} />
          <Readout label="N (samples)" value={N ?? '—'} tone="ac" />
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ even and odd parts
interface EoPreset { label: string; from: string; tex: string; dt?: false; x: (t: number) => number; xr: [number, number]; yr: [number, number] }
interface EoSeq { label: string; from: string; tex: string; dt: true; start: number; values: number[]; xr: [number, number]; yr: [number, number] }
const EO: Record<string, EoPreset | EoSeq> = {
  step: { label: 'Unit step u(t)', from: 'Lecture 1 · even and odd signals', tex: 'x(t)=u(t)', x: (t) => (t > 0 ? 1 : t < 0 ? 0 : 0.5), xr: [-4, 4], yr: [-1.2, 1.4] },
  exp: { label: 'e^{−t} u(t)', from: 'Extra practice', tex: 'x(t)=e^{-t}u(t)', x: (t) => (t >= 0 ? Math.exp(-t) : 0), xr: [-4, 4], yr: [-0.8, 1.2] },
  wedge: { label: 'Ramp piece t, 0 ≤ t ≤ 2', from: 'Extra practice', tex: 'x(t)=t,\\ 0\\le t\\le 2', x: (t) => (t >= 0 && t <= 2 ? t : 0), xr: [-3, 3], yr: [-1.6, 2.4] },
  cossin: { label: 'cos t + sin t', from: 'Lecture 1 · sinusoids', tex: 'x(t)=\\cos t+\\sin t', x: (t) => Math.cos(t) + Math.sin(t), xr: [-7, 7], yr: [-1.7, 1.7] },
  seq: { label: 'Sequence {2, 1, 0, 4, 3}', from: 'Extra practice · starts at n = −2', tex: 'x[n]=\\{2,\\,1,\\,\\underset{\\uparrow}{0},\\,4,\\,3\\}', dt: true, start: -2, values: [2, 1, 0, 4, 3], xr: [-4.5, 4.5], yr: [-2.6, 4.6] },
};

export function EvenOddLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(EO[arg] ? arg : 'step');
  const [show, setShow] = useState({ x: true, rev: true, e: true, o: true });
  const p = EO[key];
  const [t, setT] = useState(1);
  const xf = p.dt ? (n: number) => (Number.isInteger(n) ? p.values[n - p.start] ?? 0 : 0) : p.x;
  const ev = (u: number) => (xf(u) + xf(-u)) / 2;
  const od = (u: number) => (xf(u) - xf(-u)) / 2;
  const tt = p.dt ? Math.round(t) : t;
  const ns = p.dt ? Array.from({ length: Math.round(p.xr[1] - p.xr[0]) }, (_, i) => Math.ceil(p.xr[0]) + i) : [];
  const off = 0.13;
  return (
    <Panel
      title="Every signal = an even part + an odd part"
      sub={p.from}
      right={<Picker value={key} onChange={(v) => { setKey(v); setT(1); }} options={Object.entries(EO).map(([v, q]) => ({ v, label: q.label }))} />}
      foot={<Inline text="Fold the signal about $t=0$ to get $x(-t)$. The **even part** is the average of the two, $x_e(t)=\tfrac12[x(t)+x(-t)]$, a mirror image about the vertical axis. The **odd part** is half the difference, $x_o(t)=\tfrac12[x(t)-x(-t)]$, which is upside-down on the other side. Adding them gives $x(t)$ back." />}
    >
      <div className="space-y-3">
        <Formula tex={p.tex} />
        <div className="flex flex-wrap gap-1.5">
          <Chip on={show.x} onClick={() => setShow({ ...show, x: !show.x })}>{p.dt ? 'x[n]' : 'x(t)'}</Chip>
          <Chip on={show.rev} onClick={() => setShow({ ...show, rev: !show.rev })} color="pu">{p.dt ? 'x[−n]' : 'x(−t)'}</Chip>
          <Chip on={show.e} onClick={() => setShow({ ...show, e: !show.e })} color="cy">even part</Chip>
          <Chip on={show.o} onClick={() => setShow({ ...show, o: !show.o })} color="co">odd part</Chip>
        </div>
        {p.dt ? (
          <Plot xr={p.xr} yr={p.yr} h={250} xl="n" xticks={ns}
            extra={(S) => (
              <g>
                {show.rev && stems(ns.map((n) => ({ n: n - off * 1.5, v: xf(-n) })), PU, { r: 2.8, hollow: true })(S)}
                {show.e && stems(ns.map((n) => ({ n: n - off / 2, v: ev(n) })), CY, { r: 3 })(S)}
                {show.o && stems(ns.map((n) => ({ n: n + off / 2, v: od(n) })), CO, { r: 3 })(S)}
                {show.x && stems(ns.map((n) => ({ n: n + off * 1.5, v: xf(n) })), ACC, { r: 3.4 })(S)}
              </g>
            )}
            vlines={[{ v: tt, color: 'rgb(var(--t-ink) / 0.35)' }]}
          />
        ) : (
          <Plot xr={p.xr} yr={p.yr} h={250} xl="t"
            series={[
              ...(show.rev ? [{ pts: sample((u) => xf(-u), p.xr[0], p.xr[1], 800), color: PU, width: 1.8, dash: '5 4' }] : []),
              ...(show.e ? [{ pts: sample(ev, p.xr[0], p.xr[1], 800), color: CY, width: 2 }] : []),
              ...(show.o ? [{ pts: sample(od, p.xr[0], p.xr[1], 800), color: CO, width: 2 }] : []),
              ...(show.x ? [{ pts: sample(xf, p.xr[0], p.xr[1], 800), color: ACC, width: 2.6 }] : []),
            ]}
            vlines={[{ v: tt, color: 'rgb(var(--t-ink) / 0.35)' }, { v: -tt, color: 'rgb(var(--t-ink) / 0.18)' }]}
          />
        )}
        <Slider label={p.dt ? 'n' : 't'} value={t} min={p.xr[0] + 0.5} max={p.xr[1] - 0.5} step={p.dt ? 1 : 0.05} onChange={setT} display={fmt(tt, 3)} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Readout label={p.dt ? 'x[n]' : 'x(t)'} value={fmt(xf(tt))} tone="ac" />
          <Readout label={p.dt ? 'x[−n]' : 'x(−t)'} value={fmt(xf(-tt))} />
          <Readout label="even part" value={fmt(ev(tt))} tone="cy" />
          <Readout label="odd part" value={fmt(od(tt))} tone="co" />
          <Readout label="even + odd" value={fmt(ev(tt) + od(tt))} tone="mi" />
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ energy and power
interface EnPreset { label: string; from: string; tex: string; x: (t: number) => number; E: number; P: number; view: number; note: string }
const EN: Record<string, EnPreset> = {
  cos3: { label: 'cos 3πt on [−3, 3]', from: 'Lecture 1 · energy example', tex: 'x(t)=\\cos 3\\pi t,\\ \\ -3\\le t\\le 3', x: (t) => (Math.abs(t) <= 3 ? Math.cos(3 * Math.PI * t) : 0), E: 3, P: 0, view: 5, note: 'Finite length and finite height, so finite energy: E = 3 J, and the average power falls to 0.' },
  decay: { label: 'e^{−t} u(t)', from: 'Past paper A · Q1(c)', tex: 'x(t)=e^{-t}u(t)', x: (t) => (t >= 0 ? Math.exp(-t) : 0), E: 0.5, P: 0, view: 5, note: 'E = ∫₀^∞ e^{−2t} dt = 1/2 J. Spread over an ever longer window, the power goes to 0.' },
  tri: { label: 't, then 4 − t, on [0, 4]', from: 'Past paper B · Q1(c)', tex: 'x(t)=\\begin{cases}t, & 0\\le t\\le 2\\\\ 4-t, & 2\\le t\\le 4\\\\ 0, & \\text{otherwise}\\end{cases}', x: (t) => (t >= 0 && t <= 2 ? t : t > 2 && t <= 4 ? 4 - t : 0), E: 16 / 3, P: 0, view: 6, note: 'E = ∫₀² t² dt + ∫₂⁴ (4 − t)² dt = 8/3 + 8/3 = 16/3 J.' },
  two: { label: 'e^{−|t|}', from: 'Extra practice', tex: 'x(t)=e^{-|t|}', x: (t) => Math.exp(-Math.abs(t)), E: 1, P: 0, view: 5, note: 'Two halves, each 1/2 J: E = 1 J.' },
  sines: { label: '2 sin t + sin 2t', from: 'Lecture 1 · power example with a₁ = 2, a₂ = 1', tex: 'x(t)=2\\sin t+\\sin 2t', x: (t) => 2 * Math.sin(t) + Math.sin(2 * t), E: Infinity, P: 2.5, view: 10, note: 'The energy grows without limit, but the average power settles at a₁²/2 + a₂²/2 = 2 + 0.5 = 2.5 W. The cross term averages to zero.' },
  step: { label: 'u(t)', from: 'Lecture 1 · power signals', tex: 'x(t)=u(t)', x: (t) => (t >= 0 ? 1 : 0), E: Infinity, P: 0.5, view: 6, note: 'Not periodic, yet a power signal: half of every window [−T, T] holds the value 1, so P = 1/2.' },
  ramp: { label: 't u(t)', from: 'Lecture 1 · neither', tex: 'x(t)=t\\,u(t)', x: (t) => (t >= 0 ? t : 0), E: Infinity, P: Infinity, view: 6, note: 'E(T) = T³/3 and P(T) = T²/6 both grow without limit: neither an energy nor a power signal.' },
};

export function EnergyLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(EN[arg] ? arg : 'cos3');
  const [T, setT] = useState(2);
  const p = EN[key];
  const Ts = useMemo(() => Array.from({ length: 90 }, (_, i) => 0.25 * Math.pow(160, i / 89)), []);
  const curve = useMemo(() => Ts.map((u) => energyOn(p.x, u, 3000)), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const E = energyOn(p.x, T, 6000);
  const P = E / (2 * T);
  const view = Math.max(p.view, Math.min(T + 1, 42));
  const ymax = Math.max(1.1, ...sample((t) => p.x(t) ** 2, -view, view, 400).map((q) => q[1])) * 1.12;
  const kind = Number.isFinite(p.E) ? 'energy' : Number.isFinite(p.P) ? 'power' : 'neither';
  const Emax = Math.max(...curve) * 1.1 || 1;
  const Pc = curve.map((e, i) => e / (2 * Ts[i]));
  const Pmax = Math.max(...Pc.slice(8)) * 1.15 || 1;
  return (
    <Panel
      title="Energy or power? Widen the window and watch"
      sub={p.from}
      right={<Picker value={key} onChange={(v) => { setKey(v); setT(2); }} options={Object.entries(EN).map(([v, q]) => ({ v, label: q.label }))} />}
      foot={<Inline text="The energy in the window $[-T,T]$ is the shaded area under $|x(t)|^2$, and the average power is that energy divided by the window length $2T$. Let $T\to\infty$: finite energy makes an **energy signal** (its power goes to 0); finite, non-zero power makes a **power signal** (its energy is infinite); if both blow up it is **neither**." />}
    >
      <div className="space-y-3">
        <Formula tex={p.tex} />
        <Plot xr={[-view, view]} yr={[0, ymax]} h={200} xl="t" yl="|x(t)|²"
          areas={[{ pts: sample((t) => p.x(t) ** 2, -T, T, 900), color: ACC, opacity: 0.35 }]}
          series={[{ pts: sample((t) => p.x(t) ** 2, -view, view, 1200), color: 'rgb(var(--t-ink))', width: 1.8 }]}
          vlines={[{ v: -T, color: CY, label: '−T' }, { v: T, color: CY, label: 'T' }]} />
        <Slider label="window T" value={T} min={0.25} max={40} log onChange={setT} display={fmt(T, 3)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-[11.5px] tracking-[0.02em] text-ink-mute">energy so far E(T)</div>
            <Plot xr={[0, 40]} yr={[0, Number.isFinite(p.E) ? p.E * 1.25 : Emax]} h={150} w={320} xl="T"
              series={[{ pts: Ts.map((u, i) => [u, curve[i]] as [number, number]), color: ACC, width: 2 }]}
              hlines={Number.isFinite(p.E) ? [{ v: p.E, color: MI, label: `E = ${fmt(p.E)}` }] : []}
              dots={[{ x: T, y: E, color: ACC }]} />
          </div>
          <div>
            <div className="mb-1 text-[11.5px] tracking-[0.02em] text-ink-mute">average power P(T) = E(T)/2T</div>
            <Plot xr={[0, 40]} yr={[0, Number.isFinite(p.P) && p.P > 0 ? Math.max(p.P * 1.6, Math.max(...Pc) * 1.08) : Pmax]} h={150} w={320} xl="T"
              series={[{ pts: Ts.map((u, i) => [u, Pc[i]] as [number, number]), color: CY, width: 2 }]}
              hlines={Number.isFinite(p.P) && p.P > 0 ? [{ v: p.P, color: MI, label: `P = ${fmt(p.P)}` }] : []}
              dots={[{ x: T, y: P, color: CY }]} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Readout label="E(T)" value={fmt(E)} tone="ac" />
          <Readout label="P(T)" value={fmt(P)} tone="cy" />
          <Readout label="E as T → ∞" value={Number.isFinite(p.E) ? fmt(p.E) : '∞'} />
          <Readout label="P as T → ∞" value={Number.isFinite(p.P) ? fmt(p.P) : '∞'} />
        </div>
        <Verdicts items={[{ label: 'energy signal', yes: kind === 'energy' }, { label: 'power signal', yes: kind === 'power' }, { label: 'neither', yes: kind === 'neither' }]} />
        <div className="text-[12.5px] leading-relaxed text-ink-dim">{p.note}</div>
      </div>
    </Panel>
  );
}
