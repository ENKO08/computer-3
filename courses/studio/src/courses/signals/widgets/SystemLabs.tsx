// Part 2 explorers: test a system's properties by experiment, convolve step by step (discrete and
// continuous), and run a difference equation through its block diagram.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider, Readout, Field } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { SYSTEMS, sides, testSystem, x1, x2 } from '../engine/systems';
import { convolve, parseSeq, val, end, shapeAt, shapeSpan, convolveAt, cases, runFilter, recurse, FORCING, type Seq, type Shape, type Filter, type Forcing } from '../engine/seq';
import { ACC, CY, MI, PU, AU, DIM, INK, Picker, Formula, Legend, stems, fmt, texNum, Verdicts } from './common';

// ================================================================================================ system properties
const SYS_LABEL: Record<string, string> = {
  gain: 'y = 3x(t)', offset: 'y = 2x(t) + 3', delay: 'y = x(t − 2)', advance: 'y = x(t + 1)', echo: 'y = x(t − 2) + x(t − 5)',
  'times-t': 'y = t·x(t)', modulate: 'y = x(t)·cos 5t', fmlike: 'y = cos(5t + x(t))', square: 'y = x²(t)', abs: 'y = |x(t)|',
  reverse: 'y = x(−t)', compress: 'y = x(2t)', expand: 'y = x(t/2)', tsquared: 'y = x(t²)', integral: 'y = ∫ x(τ)dτ up to t',
  lateintegral: 'y = ∫ x(τ)dτ up to t − 1', ratio: 'y = x²(t)/x(t − 1)',
};

export function SystemLab({ arg = '' }: { arg?: string }) {
  const [id, setId] = useState(SYS_LABEL[arg] ? arg : 'offset');
  const [test, setTest] = useState<'add' | 'scale' | 'shift'>('add');
  const [a, setA] = useState(-2);
  const [d, setD] = useState(1.9);
  const sys = SYSTEMS.find((s) => s.id === id)!;
  const res = useMemo(() => testSystem(sys.op), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [L, R] = test === 'add' ? sides.additivity(sys.op) : test === 'scale' ? sides.scaling(sys.op, a) : sides.shift(sys.op, d);
  const lp = sample(L, -4, 4, 320), rp = sample(R, -4, 4, 320);
  const worst = lp.reduce((m, p, i) => Math.max(m, Math.abs(p[1] - rp[i][1])), 0);
  const same = worst < 1e-6;
  const ys = [...lp, ...rp].map((p) => p[1]).filter(Number.isFinite);
  const lo = Math.min(-0.5, ...ys), hi = Math.max(1, ...ys);
  const legend = test === 'add' ? ['T{x₁ + x₂}', 'T{x₁} + T{x₂}'] : test === 'scale' ? [`T{${fmt(a)}·x₁}`, `${fmt(a)}·T{x₁}`] : [`T{x₁(t − ${fmt(d)})}`, `y₁(t − ${fmt(d)})`];
  return (
    <Panel
      title="Test a system by experiment"
      sub="Feed it test signals and compare the two sides of each definition"
      right={<Picker label="System" value={id} onChange={setId} options={SYSTEMS.map((s) => ({ v: s.id, label: SYS_LABEL[s.id] }))} />}
      foot={<Inline text="**Linear** = additive ($T\{x_1+x_2\}=T\{x_1\}+T\{x_2\}$) **and** homogeneous ($T\{ax\}=aT\{x\}$). **Time-invariant** = delaying the input only delays the output. **Causal** = the output never needs future input. **Memoryless** = the output needs only the present input. One counter-example is enough to fail a property; passing needs the definition to hold for every input." />}
    >
      <div className="space-y-3">
        <Seg size="sm" value={test} onChange={setTest} options={[{ v: 'add', label: 'Additivity' }, { v: 'scale', label: 'Scaling' }, { v: 'shift', label: 'Time shift' }]} />
        <Plot xr={[-4, 4]} yr={[lo - 0.3, hi + 0.3]} h={230} xl="t"
          series={[
            { pts: sample(x1, -4, 4, 200), color: DIM, width: 1.2 },
            ...(test === 'add' ? [{ pts: sample(x2, -4, 4, 200), color: DIM, width: 1.2, dash: '3 3' }] : []),
            { pts: lp, color: ACC, width: 2.6 },
            { pts: rp, color: CY, width: 2, dash: '6 4' },
          ]} />
        <Legend items={[{ c: DIM, label: test === 'add' ? 'test inputs x₁, x₂' : 'test input x₁' }, { c: ACC, label: legend[0] }, { c: CY, label: legend[1], dash: true }]} />
        {test === 'scale' && <Seg size="sm" value={String(a)} onChange={(v) => setA(Number(v))} options={[-2, 0.5, 3].map((v) => ({ v: String(v), label: `a = ${fmt(v)}` }))} />}
        {test === 'shift' && <Slider label="delay" value={d} min={0.3} max={3} step={0.1} onChange={setD} display={fmt(d, 3)} accent="cy" />}
        <div className={`rounded-lg border px-3 py-2 text-[13px] ${same ? 'border-mi/40 bg-mi/[0.07] text-mi' : 'border-co/40 bg-co/[0.07] text-co'}`}>
          {same ? 'The two curves coincide for this test.' : `The two curves differ (by up to ${fmt(worst, 3)}), so this property fails.`}
        </div>
        <Verdicts items={[
          { label: 'linear', yes: res.linear }, { label: 'time-invariant', yes: res.timeInvariant },
          { label: 'causal', yes: res.causal, note: res.looksAhead !== null ? `at t = ${fmt(res.looksAhead, 3)} it needs a later input` : undefined },
          { label: 'memoryless', yes: res.memoryless },
        ]} />
        <div className="text-[12.5px] leading-relaxed text-ink-dim">{sys.hint}</div>
      </div>
    </Panel>
  );
}

// ================================================================================================ discrete convolution
const DC: Record<string, { label: string; from: string; x: Seq; h: Seq }> = {
  tr: { label: 'x = {1, 2, −1}, h = {3, 1, 2}', from: 'Extra practice · h starts at n = −1', x: { start: 0, values: [1, 2, -1] }, h: { start: -1, values: [3, 1, 2] } },
  box: { label: 'Box of 4 ∗ box of 3', from: 'Extra practice', x: { start: 0, values: [1, 1, 1, 1] }, h: { start: 0, values: [1, 1, 1] } },
  echo: { label: 'An echo: h = {1, 0, 0.5}', from: 'Extra practice', x: { start: 0, values: [1, 2, 3] }, h: { start: 0, values: [1, 0, 0.5] } },
  avg: { label: 'Two-point average', from: 'Extra practice', x: { start: 0, values: [4, 8, 2, 6] }, h: { start: 0, values: [0.5, 0.5] } },
};

export function DConvLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(DC[arg] ? arg : 'tr');
  const [xs, setXs] = useState(DC[DC[arg] ? arg : 'tr'].x);
  const [hs, setHs] = useState(DC[DC[arg] ? arg : 'tr'].h);
  const [xt, setXt] = useState(xs.values.join(', '));
  const [ht, setHt] = useState(hs.values.join(', '));
  const load = (k: string) => { const p = DC[k]; if (!p) return; setKey(k); setXs(p.x); setHs(p.h); setXt(p.x.values.join(', ')); setHt(p.h.values.join(', ')); };
  const read = (text: string, start: number, set: (s: Seq) => void) => { const r = parseSeq(text, 8); if (r.ok) { set({ start, values: r.values }); setKey(''); } };
  const { y, steps } = convolve(xs, hs);
  const s = useSteps(steps.length, { interval: 1300, resetKey: `${xs.start}|${xs.values}|${hs.start}|${hs.values}` });
  const st = steps[s.i];
  const n = st.n;
  const kLo = Math.min(xs.start, n - end(hs)) - 1, kHi = Math.max(end(xs), n - hs.start) + 1;
  const ks = Array.from({ length: kHi - kLo + 1 }, (_, i) => kLo + i);
  const top = Math.max(...[...xs.values, ...hs.values, 0].map(Math.abs)) * 1.3 || 1;
  const ptop = Math.max(...steps.flatMap((q) => q.terms.map((t) => Math.abs(t.product))), 0.5) * 1.35;
  const nLo = Math.min(y.start, xs.start, hs.start) - 1, nHi = Math.max(end(y), end(xs), end(hs)) + 1;
  const sum = st.terms.length ? st.terms.map((q) => `(${fmt(q.x)})(${fmt(q.h)})`).join(' + ') : '0';
  return (
    <Panel
      title="Discrete convolution: flip, slide, multiply, add"
      sub={DC[key]?.from ?? 'Your own sequences'}
      right={<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own' }] : []), ...Object.entries(DC).map(([v, p]) => ({ v, label: p.label }))]} />}
      foot={<Inline text="$y[n]=\sum_k x[k]\,h[n-k]$. For each $n$: **flip** $h$ about $k=0$, **slide** it right by $n$, **multiply** sample by sample with $x[k]$, and **add**. The output starts at (start of $x$ + start of $h$) and has (length of $x$ + length of $h$ − 1) samples." />}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <Field label={<span className="text-accent">x =</span>} value={xt} onChange={(v) => { setXt(v); read(v, xs.start, setXs); }} width="w-36" />
          <Field label="from n =" value={String(xs.start)} onChange={(v) => { const k = parseInt(v, 10); if (Number.isFinite(k) && Math.abs(k) <= 5) { setXs({ ...xs, start: k }); setKey(''); } }} width="w-12" />
          <Field label={<span className="text-cy">h =</span>} value={ht} onChange={(v) => { setHt(v); read(v, hs.start, setHs); }} width="w-36" />
          <Field label="from n =" value={String(hs.start)} onChange={(v) => { const k = parseInt(v, 10); if (Number.isFinite(k) && Math.abs(k) <= 5) { setHs({ ...hs, start: k }); setKey(''); } }} width="w-12" />
        </div>
        <StepBar s={s} />
        <div>
          <div className="mb-0.5 text-[11.5px] tracking-[0.02em] text-ink-mute">x[k] and h[{n} − k] on the same k axis</div>
          <Plot xr={[kLo - 0.5, kHi + 0.5]} yr={[-top, top]} h={170} xl="k" xticks={ks}
            extra={(S) => <g>{stems(ks.map((k) => ({ n: k - 0.1, v: val(xs, k) })), ACC)(S)}{stems(ks.map((k) => ({ n: k + 0.1, v: val(hs, n - k) })), CY, { hollow: true })(S)}</g>} />
        </div>
        <div>
          <div className="mb-0.5 text-[11.5px] tracking-[0.02em] text-ink-mute">products x[k]·h[{n} − k]</div>
          <Plot xr={[kLo - 0.5, kHi + 0.5]} yr={[-ptop, ptop]} h={120} xticks={ks}
            extra={stems(ks.map((k) => ({ n: k, v: val(xs, k) * val(hs, n - k) })), MI, { labels: true })} />
        </div>
        <Narration>{`$y[${n}] = ${sum.replace(/−/g, '-')} = ${fmt(st.y).replace('−', '-')}$`}</Narration>
        <div>
          <div className="mb-0.5 text-[11.5px] tracking-[0.02em] text-ink-mute">output y[n]</div>
          <Plot xr={[nLo - 0.5, nHi + 0.5]} yr={[Math.min(0, ...y.values) * 1.25 - 0.3, Math.max(0.5, ...y.values) * 1.25]} h={150} xl="n" xticks={Array.from({ length: nHi - nLo + 1 }, (_, i) => nLo + i)}
            extra={(S) => <g>{stems(steps.filter((q) => q.n > n).map((q) => ({ n: q.n, v: q.y })), 'rgb(var(--t-ink) / 0.18)')(S)}{stems(steps.filter((q) => q.n <= n).map((q) => ({ n: q.n, v: q.y })), PU, { labels: true })(S)}</g>}
            vlines={[{ v: n, color: 'rgb(var(--t-ink) / 0.35)' }]} />
        </div>
        <Legend items={[{ c: ACC, label: 'x[k]', dot: true }, { c: CY, label: 'h[n − k], flipped and slid', dot: true }, { c: MI, label: 'products', dot: true }, { c: PU, label: 'y[n] so far', dot: true }]} />
      </div>
    </Panel>
  );
}

// ================================================================================================ continuous convolution
const CC: Record<string, { label: string; from: string; x: Shape; h: Shape; xTex: string; hTex: string }> = {
  pulses: { label: '1 on [0, 2] ∗ 2 on [0, 3]', from: 'Extra practice', x: { kind: 'pulse', A: 1, from: 0, width: 2 }, h: { kind: 'pulse', A: 2, from: 0, width: 3 }, xTex: 'x(t)=1,\\ 0\\le t\\le2', hTex: 'h(t)=2,\\ 0\\le t\\le3' },
  same: { label: 'Two equal pulses → a triangle', from: 'Extra practice', x: { kind: 'pulse', A: 1, from: 0, width: 1 }, h: { kind: 'pulse', A: 1, from: 0, width: 1 }, xTex: 'x(t)=1,\\ 0\\le t\\le1', hTex: 'h(t)=1,\\ 0\\le t\\le1' },
  rc: { label: 'Pulse into e^{−t}u(t)', from: 'Extra practice · an RC circuit charging and discharging', x: { kind: 'pulse', A: 1, from: 0, width: 2 }, h: { kind: 'exp', A: 1, a: 1 }, xTex: 'x(t)=1,\\ 0\\le t\\le2', hTex: 'h(t)=e^{-t}u(t)' },
  exps: { label: 'e^{−t}u(t) ∗ e^{−2t}u(t)', from: 'Extra practice', x: { kind: 'exp', A: 1, a: 1 }, h: { kind: 'exp', A: 1, a: 2 }, xTex: 'x(t)=e^{-t}u(t)', hTex: 'h(t)=e^{-2t}u(t)' },
  ramp: { label: 'Ramp ∗ pulse', from: 'Extra practice', x: { kind: 'ramp', A: 2, width: 2 }, h: { kind: 'pulse', A: 1, from: 0, width: 1 }, xTex: 'x(t)=t,\\ 0\\le t\\le2', hTex: 'h(t)=1,\\ 0\\le t\\le1' },
};

export function CConvLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(CC[arg] ? arg : 'pulses');
  const p = CC[key];
  const [xs0, xs1] = shapeSpan(p.x), [hs0, hs1] = shapeSpan(p.h);
  const tMax = Math.min(xs1 + hs1, 8), tMin = xs0 + hs0;
  const [t, setT] = useState(1.5);
  const tt = Math.max(tMin - 1, Math.min(tMax + 0.5, t));
  const yCurve = useMemo(() => sample((u) => convolveAt(p.x, p.h, u).y, tMin - 1, tMax + 0.5, 360), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = convolveAt(p.x, p.h, tt);
  const tauR: [number, number] = [Math.min(xs0, hs0) - 3.2, Math.max(xs1, tMax) + 0.8];
  const amp = Math.max(shapeAt(p.x, xs0 + 1e-6), shapeAt(p.x, (xs0 + xs1) / 2), shapeAt(p.x, xs1 - 1e-6), shapeAt(p.h, hs0 + 1e-6), shapeAt(p.h, hs1 - 1e-6), shapeAt(p.h, (hs0 + hs1) / 2));
  const ymax = Math.max(...yCurve.map((q) => q[1]), 0.5) * 1.2;
  const cs = cases(p.x, p.h);
  return (
    <Panel
      title="Continuous convolution: slide the flipped h(t − τ) across x(τ)"
      sub={p.from}
      right={<Picker value={key} onChange={(v) => { setKey(v); setT(1.5); }} options={Object.entries(CC).map(([v, q]) => ({ v, label: q.label }))} />}
      foot={<Inline text="$y(t)=\int x(\tau)\,h(t-\tau)\,d\tau$: flip $h$, slide it to position $t$, and the output is the **area of the product** where the two overlap. The limits of the integral are the edges of the overlap, and they change each time an edge of one signal passes an edge of the other — that is why the answer comes in cases." />}
    >
      <div className="space-y-3">
        <Formula tex={`${p.xTex},\\qquad ${p.hTex}`} />
        <Plot xr={tauR} yr={[0, amp * 1.35]} h={190} xl="τ"
          areas={cur.to > cur.from ? [{ pts: sample((u) => shapeAt(p.x, u) * shapeAt(p.h, tt - u), cur.from, cur.to, 120), color: MI, opacity: 0.45 }] : []}
          series={[
            { pts: sample((u) => shapeAt(p.x, u), tauR[0], tauR[1], 700), color: ACC, width: 2.4 },
            { pts: sample((u) => shapeAt(p.h, tt - u), tauR[0], tauR[1], 700), color: CY, width: 2.2 },
          ]}
          vlines={[{ v: tt, color: 'rgb(var(--t-ink) / 0.4)', label: 't' }]} />
        <Legend items={[{ c: ACC, label: 'x(τ)' }, { c: CY, label: 'h(t − τ): flipped, then slid to t' }, { c: MI, label: 'product: its area is y(t)', box: true }]} />
        <Slider label="t" value={tt} min={tMin - 1} max={tMax + 0.5} step={0.02} onChange={setT} display={fmt(tt, 3)} />
        <Plot xr={[tMin - 1, tMax + 0.5]} yr={[0, ymax]} h={150} xl="t" yl="y(t)"
          series={[{ pts: yCurve, color: 'rgb(var(--t-ink) / 0.25)', width: 1.6 }, { pts: yCurve.filter((q) => q[0] <= tt), color: PU, width: 2.6 }]}
          dots={[{ x: tt, y: cur.y, color: PU, r: 5 }]} />
        <div className="grid grid-cols-3 gap-2">
          <Readout label="overlap from" value={cur.to > cur.from ? fmt(cur.from, 3) : '—'} />
          <Readout label="overlap to" value={cur.to > cur.from ? fmt(cur.to, 3) : '—'} />
          <Readout label="y(t)" value={fmt(cur.y, 4)} tone="ac" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-[12.5px]">
            <thead><tr className="text-left text-ink-mute"><th className="py-1 pr-3 font-medium">range of t</th><th className="py-1 font-medium">y(t) =</th></tr></thead>
            <tbody>
              {cs.map((c, i) => {
                const on = tt >= c.from && tt < c.to;
                return (
                  <tr key={i} className={`border-t border-ink/[0.06] ${on ? 'text-accent' : 'text-ink'}`}>
                    <td className="py-1 pr-3 font-mono">{c.from === -Infinity ? '−∞' : fmt(c.from)} &lt; t &lt; {c.to === Infinity ? '∞' : fmt(c.to)}</td>
                    <td className="py-1"><Inline text={c.lower === null ? '$0$ (no overlap)' : `$\\displaystyle\\int_{${c.lower}}^{${c.upper}} x(\\tau)\\,h(t-\\tau)\\,d\\tau$`} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ difference equations
interface FPreset { label: string; from: string; f: Filter }
const FP: Record<string, FPreset> = {
  ex1: { label: 'y[n] = 0.5y[n−1] + x[n]', from: 'Lecture 7 · Example 1 with a = 0.5', f: { a: [0.5, 0], b: [1, 0, 0] } },
  ex2: { label: 'y[n] = 0.75y[n−1] − 0.125y[n−2] + x[n]', from: 'Lecture 7 · Example 2 with a₁ = 0.75, a₂ = −0.125', f: { a: [0.75, -0.125], b: [1, 0, 0] } },
  exer: { label: 'The exercise: q[n] with gains 2 and 3', from: 'Lecture 7 · Exercise', f: { a: [2, 0], b: [1, 3, 0] } },
  l13: { label: 'y[n] − ½y[n−1] = x[n] + ⅓x[n−1]', from: 'Lecture 13 · LCCDE example', f: { a: [0.5, 0], b: [1, 1 / 3, 0] } },
  tr: { label: 'y[n] − ½y[n−1] = x[n] + 2x[n−1]', from: 'Extra practice', f: { a: [0.5, 0], b: [1, 2, 0] } },
};
interface RPreset { label: string; from: string; c: [number, number, number]; init: [number, number]; force: Forcing; upto: number }
const RP: Record<string, RPreset> = {
  ex3: { label: 'x[n+1] − x[n] = n, x[0] = 1', from: 'Lecture 7 · Example 3', c: [0, 1, -1], init: [1, 0], force: 'k', upto: 6 },
  ex4: { label: '2x[k+2] − x[k+1] + x[k] = −k²', from: 'Lecture 7 · Example 4 (x[0] = 1, x[1] = 3)', c: [2, -1, 1], init: [1, 3], force: '-k2', upto: 6 },
  ext: { label: '3x[k+2] − x[k+1] + 2x[k] = k', from: 'Extra practice (x[0] = 1, x[1] = 2)', c: [3, -1, 2], init: [1, 2], force: 'k', upto: 6 },
};

const filterTex = (f: Filter) => {
  const lhs = ['y[n]', ...[1, 2].filter((i) => f.a[i - 1] !== 0).map((i) => `${-f.a[i - 1] < 0 ? '-' : '+'}${Math.abs(f.a[i - 1]) === 1 ? '' : texNum(Math.abs(f.a[i - 1]))}y[n-${i}]`)].join('');
  const rhs = [0, 1, 2].filter((i) => f.b[i] !== 0).map((i, j) => `${f.b[i] < 0 ? '-' : j ? '+' : ''}${Math.abs(f.b[i]) === 1 ? '' : texNum(Math.abs(f.b[i]))}x[n${i ? `-${i}` : ''}]`).join('');
  return `${lhs}=${rhs}`;
};

function BlockDiagram({ f, v }: { f: Filter; v: { x: number; w: number; w1: number; w2: number; y: number } | null }) {
  const two = f.a[1] !== 0 || f.b[2] !== 0;
  const W = 600, H = two ? 250 : 180;
  const S1 = { x: 120, y: 50 }, N0 = { x: 270, y: 50 }, S2 = { x: 470, y: 50 };
  const N1 = { x: 270, y: 135 }, N2 = { x: 270, y: 215 };
  const tri = (cx: number, cy: number, label: string, dir: 'left' | 'right' | 'up' = 'right', col = AU) => {
    const pts = dir === 'right' ? `${cx - 11},${cy - 12} ${cx - 11},${cy + 12} ${cx + 13},${cy}` : dir === 'left' ? `${cx + 11},${cy - 12} ${cx + 11},${cy + 12} ${cx - 13},${cy}` : `${cx - 12},${cy + 11} ${cx + 12},${cy + 11} ${cx},${cy - 13}`;
    return <g><polygon points={pts} fill="rgb(var(--t-panel))" stroke={col} strokeWidth={1.6} /><text x={cx} y={cy + (dir === 'up' ? 30 : -17)} textAnchor="middle" fontSize="12" fill={col} fontFamily="JetBrains Mono, monospace">{label}</text></g>;
  };
  const sum = (c: { x: number; y: number }) => <g><circle cx={c.x} cy={c.y} r={14} fill="rgb(var(--t-panel))" stroke={INK} strokeWidth={1.5} /><text x={c.x} y={c.y + 5} textAnchor="middle" fontSize="15" fill={INK}>Σ</text></g>;
  const delay = (cx: number, cy: number) => <g><rect x={cx - 26} y={cy - 15} width={52} height={30} rx={5} fill="rgb(var(--t-panel))" stroke={CY} strokeWidth={1.5} /><text x={cx} y={cy + 5} textAnchor="middle" fontSize="13" fill={CY} fontFamily="JetBrains Mono, monospace">z⁻¹</text></g>;
  const val = (x: number, y: number, t: string, col = ACC, anchor: 'start' | 'middle' | 'end' = 'start') => <text x={x} y={y} textAnchor={anchor} fontSize="12" fill={col} fontFamily="JetBrains Mono, monospace">{t}</text>;
  const line = (pts: [number, number][], col = 'rgb(var(--t-ink) / 0.55)', arrow = true) => <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={col} strokeWidth={1.5} markerEnd={arrow ? 'url(#arr)' : undefined} />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="Block diagram of the difference equation">
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="rgb(var(--t-ink) / 0.7)" /></marker></defs>
      {line([[20, S1.y], [S1.x - 15, S1.y]])}
      {val(22, S1.y - 10, 'x[n]', INK)}
      {line([[S1.x + 14, S1.y], [N0.x, N0.y]], 'rgb(var(--t-ink) / 0.55)', false)}
      {line([[N0.x, N0.y], [N0.x + 55, N0.y]], 'rgb(var(--t-ink) / 0.55)', false)}
      {f.b[0] !== 0 && <>{tri(N0.x + 75, N0.y, `b₀=${fmt(f.b[0], 3)}`)}{line([[N0.x + 88, N0.y], [S2.x - 15, S2.y]])}</>}
      {line([[S2.x + 14, S2.y], [W - 20, S2.y]])}
      {val(W - 22, S2.y - 10, 'y[n]', INK, 'end')}
      <circle cx={N0.x} cy={N0.y} r={3.5} fill={INK} />
      {val(N0.x - 4, N0.y - 12, 'w[n]', PU, 'end')}
      {line([[N0.x, N0.y], [N0.x, N1.y - 55]])}
      {delay(N0.x, N1.y - 40)}
      {line([[N0.x, N1.y - 25], [N0.x, N1.y]], 'rgb(var(--t-ink) / 0.55)', false)}
      <circle cx={N1.x} cy={N1.y} r={3.5} fill={INK} />
      {val(N1.x + 8, N1.y + 18, 'w[n−1]', PU)}
      {f.a[0] !== 0 && <>{line([[N1.x, N1.y], [S1.x + 35, N1.y]], 'rgb(var(--t-ink) / 0.55)', false)}{tri(S1.x + 22, N1.y, `a₁=${fmt(f.a[0], 3)}`, 'left')}{line([[S1.x + 9, N1.y], [S1.x, N1.y], [S1.x, S1.y + 15]])}</>}
      {f.b[1] !== 0 && <>{line([[N1.x, N1.y], [S2.x - 35, N1.y]], 'rgb(var(--t-ink) / 0.55)', false)}{tri(S2.x - 22, N1.y, `b₁=${fmt(f.b[1], 3)}`)}{line([[S2.x - 9, N1.y], [S2.x, N1.y], [S2.x, S2.y + 15]])}</>}
      {two && <>
        {line([[N1.x, N1.y], [N1.x, N2.y - 55]])}
        {delay(N1.x, N2.y - 40)}
        {line([[N1.x, N2.y - 25], [N1.x, N2.y]], 'rgb(var(--t-ink) / 0.55)', false)}
        <circle cx={N2.x} cy={N2.y} r={3.5} fill={INK} />
        {val(N2.x + 8, N2.y + 18, 'w[n−2]', PU)}
        {f.a[1] !== 0 && <>{line([[N2.x, N2.y], [S1.x - 25 + 60, N2.y]], 'rgb(var(--t-ink) / 0.55)', false)}{tri(S1.x + 22, N2.y, `a₂=${fmt(f.a[1], 3)}`, 'left')}{line([[S1.x + 9, N2.y], [S1.x - 6, N2.y], [S1.x - 6, S1.y + 14]])}</>}
        {f.b[2] !== 0 && <>{line([[N2.x, N2.y], [S2.x - 35, N2.y]], 'rgb(var(--t-ink) / 0.55)', false)}{tri(S2.x - 22, N2.y, `b₂=${fmt(f.b[2], 3)}`)}{line([[S2.x - 9, N2.y], [S2.x + 6, N2.y], [S2.x + 6, S2.y + 14]])}</>}
      </>}
      {sum(S1)}{sum(S2)}
      {v && <>
        {val(40, S1.y + 22, fmt(v.x, 4), ACC)}
        {val(N0.x + 8, N0.y - 12, fmt(v.w, 4), ACC)}
        {val(N1.x + 8, N1.y - 8, fmt(v.w1, 4), ACC)}
        {two && val(N2.x + 8, N2.y - 8, fmt(v.w2, 4), ACC)}
        {val(W - 22, S2.y + 22, fmt(v.y, 4), ACC, 'end')}
      </>}
    </svg>
  );
}

export function RecurLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<'filter' | 'recur'>(RP[arg] || arg === 'recur' ? 'recur' : 'filter');
  return mode === 'filter' ? <FilterView arg={arg} setMode={setMode} /> : <RecurView arg={arg} setMode={setMode} />;
}

const recSeg = (m: 'filter' | 'recur', set: (m: 'filter' | 'recur') => void) => <Seg size="sm" value={m} onChange={set} options={[{ v: 'filter', label: 'Block diagram' }, { v: 'recur', label: 'Recursion' }]} />;

function FilterView({ arg, setMode }: { arg: string; setMode: (m: 'filter' | 'recur') => void }) {
  const [key, setKey] = useState(FP[arg] ? arg : 'ex1');
  const [inp, setInp] = useState<'imp' | 'step'>('imp');
  const f = FP[key].f;
  const COUNT = 10;
  const run = runFilter(f, (n) => (inp === 'imp' ? (n === 0 ? 1 : 0) : 1), COUNT);
  const s = useSteps(COUNT, { interval: 1100, resetKey: `${key}${inp}` });
  const cur = run[s.i];
  const ys = run.map((r) => r.y);
  const yAbs = Math.max(1, ...ys.slice(0, s.i + 1).map(Math.abs)) * 1.25;
  const order = f.a[1] !== 0 || f.b[2] !== 0 ? 2 : 1;
  return (
    <Panel
      title="A difference equation is a recipe of delays, gains and adders"
      sub={FP[key].from}
      right={<>{recSeg('filter', setMode)}<Picker value={key} onChange={setKey} options={Object.entries(FP).map(([v, q]) => ({ v, label: q.label }))} /></>}
      foot={<Inline text="Each **unit delay** ($z^{-1}$) holds a value for one step, each **gain** multiplies, each **adder** sums. Feedback paths multiply past outputs (the left side of the equation); feed-forward paths multiply past inputs (the right side). The **order** is the number of delays. Run it with $x[n]=\delta[n]$ and the output is the impulse response $h[n]$." />}
    >
      <div className="space-y-3">
        <Formula tex={filterTex(f)} />
        <BlockDiagram f={f} v={cur} />
        <div className="flex flex-wrap items-center gap-2"><span className="text-[12px] text-ink-mute">Input</span><Seg size="sm" value={inp} onChange={setInp} options={[{ v: 'imp', label: 'x[n] = δ[n]' }, { v: 'step', label: 'x[n] = u[n]' }]} /></div>
        <StepBar s={s} />
        <Narration>{`$n=${cur.n}$: $w[n] = x[n] ${f.a[0] ? `${f.a[0] < 0 ? '-' : '+'} ${texNum(Math.abs(f.a[0]))}\\,w[n-1]` : ''} ${f.a[1] ? `${f.a[1] < 0 ? '-' : '+'} ${texNum(Math.abs(f.a[1]))}\\,w[n-2]` : ''} = ${fmt(cur.w).replace('−', '-')}$, then $y[n] = ${[0, 1, 2].filter((i) => f.b[i]).map((i, j) => `${j ? (f.b[i] < 0 ? '-' : '+') : f.b[i] < 0 ? '-' : ''}${Math.abs(f.b[i]) === 1 ? '' : `${texNum(Math.abs(f.b[i]))}\\,`}w[n${i ? `-${i}` : ''}]`).join(' ')} = ${fmt(cur.y).replace('−', '-')}$.`}</Narration>
        <Plot xr={[-0.5, COUNT - 0.5]} yr={[Math.min(0, ...ys.slice(0, s.i + 1)) * 1.25 - 0.2, yAbs]} h={170} xl="n" yl={inp === 'imp' ? 'h[n]' : 'y[n]'} xticks={Array.from({ length: COUNT }, (_, i) => i)}
          extra={stems(run.slice(0, s.i + 1).map((r) => ({ n: r.n, v: r.y })), ACC, { labels: true })} />
        <div className="grid grid-cols-3 gap-2">
          <Readout label="order (delays)" value={order} />
          <Readout label={`y[${cur.n}]`} value={fmt(cur.y)} tone="ac" />
          <Readout label="feedback gains" value={f.a.filter((q) => q).map((q) => fmt(q)).join(', ') || 'none'} />
        </div>
      </div>
    </Panel>
  );
}

function RecurView({ arg, setMode }: { arg: string; setMode: (m: 'filter' | 'recur') => void }) {
  const [key, setKey] = useState(RP[arg] ? arg : 'ex4');
  const p = RP[key];
  const xs = recurse(p.c, p.init, p.force, p.upto);
  const first = p.c[0] === 0 ? 1 : 2; // values given
  const s = useSteps(xs.length - first + 1, { interval: 1400, resetKey: key });
  const shown = first + s.i; // how many values are known
  const [c2, c1, c0] = p.c;
  const fTex = FORCING[p.force].tex;
  const eq = c2 !== 0
    ? `${texNum(c2) === '1' ? '' : texNum(c2)}x[k+2]${c1 < 0 ? '-' : '+'}${Math.abs(c1) === 1 ? '' : texNum(Math.abs(c1))}x[k+1]${c0 < 0 ? '-' : '+'}${Math.abs(c0) === 1 ? '' : texNum(Math.abs(c0))}x[k]=${fTex}`
    : `x[k+1]${c0 < 0 ? '-' : '+'}${Math.abs(c0) === 1 ? '' : texNum(Math.abs(c0))}x[k]=${fTex.replace('k', 'k')}`;
  const k = s.i - 1; // the k used to produce value number `shown - 1`
  const cf = (c: number) => (Math.abs(c - 1) < 1e-12 ? '' : texNum(c));
  const line = s.i === 0 ? `Start from the given value${first > 1 ? 's' : ''}: ${xs.slice(0, first).map((v, i) => `$x[${i}] = ${texNum(v)}$`).join(', ')}.` : (() => {
    const fk = FORCING[p.force].f(k);
    if (c2 !== 0) return `$k=${k}$: $${cf(c2)}x[${k + 2}] ${c1 < 0 ? '-' : '+'} ${cf(Math.abs(c1))}(${texNum(xs[k + 1])}) ${c0 < 0 ? '-' : '+'} ${cf(Math.abs(c0))}(${texNum(xs[k])}) = ${texNum(fk)}$, so $x[${k + 2}] = ${texNum(xs[k + 2])}$.`;
    return `$k=${k}$: $x[${k + 1}] ${c0 < 0 ? '-' : '+'} ${cf(Math.abs(c0))}(${texNum(xs[k])}) = ${texNum(fk)}$, so $x[${k + 1}] = ${texNum(xs[k + 1])}$.`;
  })();
  const vis = xs.slice(0, shown);
  const ext = Math.max(1, ...vis.map(Math.abs)) * 1.3;
  return (
    <Panel
      title="Solve a difference equation one step at a time"
      sub={p.from}
      right={<>{recSeg('recur', setMode)}<Picker value={key} onChange={setKey} options={Object.entries(RP).map(([v, q]) => ({ v, label: q.label }))} /></>}
      foot={<Inline text="Put $k=0,1,2,\dots$ into the equation in turn. Each time, every term is already known except the most advanced one, so you can solve for it. This is exactly how a computer runs a digital filter." />}
    >
      <div className="space-y-3">
        <Formula tex={eq} />
        <StepBar s={s} />
        <Narration>{line}</Narration>
        <Plot xr={[-0.5, p.upto + 0.5]} yr={[Math.min(0, ...vis) * 1.3 - 0.3, ext]} h={190} xl="k" xticks={Array.from({ length: p.upto + 1 }, (_, i) => i)}
          extra={stems(vis.map((v, i) => ({ n: i, v })), ACC, { labels: true })} />
        <div className="flex flex-wrap gap-2">
          {xs.map((v, i) => <Readout key={i} label={`x[${i}]`} value={i < shown ? fmt(v) : '?'} tone={i < shown ? (i < first ? 'cy' : 'ac') : 'ink'} />)}
        </div>
        <Legend items={[{ c: CY, label: 'given' }, { c: ACC, label: 'found by the recursion' }]} />
      </div>
    </Panel>
  );
}
