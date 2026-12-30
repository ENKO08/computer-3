// Time shifting, time scaling, reversal and amplitude scaling, done in the safe order: shift first,
// then scale. Every corner of the signal is tracked so you can see where it lands.
import { useState } from 'react';
import { Panel, Seg, Slider } from '../../../kit/components/ui';
import { Plot } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { Narration } from '../../../kit/components/Stepper';
import { SHAPES, at, breaks, transform, type Pw } from '../engine/pw';
import { ACC, CY, DIM, Picker, Formula, Legend, fmt, texNum } from './common';

const SH: Record<string, { name: string; tex: string; s: Pw }> = {
  pastA: { name: 'Rising edge to 3 at t = 4 (past papers)', tex: 'x(t)=\\tfrac34 t,\\ 0\\le t\\le 4', s: [{ t0: 0, t1: 4, v0: 0, v1: 3 }] },
  pulse1: SHAPES.pulse1, pulse2: SHAPES.pulse2, pulse4: SHAPES.pulse4,
  tri4: { name: 'Triangle on [0, 4]', tex: 'x(t)=t\\ (0\\le t\\le2),\\ 4-t\\ (2\\le t\\le4)', s: [{ t0: 0, t1: 2, v0: 0, v1: 2 }, { t0: 2, t1: 4, v0: 2, v1: 0 }] },
  house: SHAPES.house, saw: SHAPES.saw,
};

interface Op { shape: string; alpha: number; beta: number; A: number; label: string; from: string }
const OPS: Record<string, Op> = {
  pa1: { shape: 'pastA', alpha: 1, beta: 2, A: 1, label: 'x(t + 2)', from: 'Past paper A · Q2(a)(i)' },
  pa2: { shape: 'pastA', alpha: 2, beta: -2, A: 1, label: 'x(2t − 2)', from: 'Past paper A · Q2(a)(ii)' },
  pa3: { shape: 'pastA', alpha: 0.5, beta: 0, A: 1, label: 'x(t/2)', from: 'Past papers A and B · Q2(a)(iii)' },
  pa4: { shape: 'pastA', alpha: -1, beta: 0, A: 1, label: 'x(−t)', from: 'Past papers A and B · Q2(a)(iv)' },
  pb1: { shape: 'pastA', alpha: 1, beta: -2, A: 1, label: 'x(t − 2)', from: 'Past paper B · Q2(a)(i)' },
  pb2: { shape: 'pastA', alpha: 2, beta: 0, A: 1, label: 'x(2t)', from: 'Past paper B · Q2(a)(ii)' },
  delay: { shape: 'pulse1', alpha: 1, beta: -2, A: 1, label: 'Pulse delayed by 2', from: 'Lecture 2 · time shifting example' },
  adv: { shape: 'pulse1', alpha: 1, beta: 2, A: 1, label: 'Pulse advanced by 2', from: 'Lecture 2 · time shifting example' },
  sc2: { shape: 'pulse2', alpha: 2, beta: 0, A: 1, label: 'x(2t)', from: 'Lecture 2 · time scaling example (a)' },
  sc05: { shape: 'pulse2', alpha: 0.5, beta: 0, A: 1, label: 'x(0.5t)', from: 'Lecture 2 · time scaling example (b)' },
  amp: { shape: 'pulse2', alpha: 1, beta: 0, A: 0.5, label: '0.5 x(t)', from: 'Lecture 2 · amplitude scaling example (c)' },
  ex: { shape: 'pulse4', alpha: -2, beta: 6, A: 1, label: 'x(6 − 2t)', from: 'Extra practice' },
};
const ALPHAS = [-2, -1, -0.5, 0.5, 1, 2, 3];

const argTex = (alpha: number, beta: number) => {
  const a = alpha === 1 ? 't' : alpha === -1 ? '-t' : `${texNum(alpha)}t`;
  return beta === 0 ? a : `${a}${beta > 0 ? '+' : '-'}${texNum(Math.abs(beta))}`;
};

export function OpsLab({ arg = '' }: { arg?: string }) {
  // a preset name, or "shape:alpha:beta:A"
  const parts = arg.split(':');
  const init: Op = OPS[arg] ?? (SH[parts[0]] ? { shape: parts[0], alpha: Number(parts[1] ?? 1), beta: Number(parts[2] ?? 0), A: Number(parts[3] ?? 1), label: '', from: '' } : OPS.pa2);
  const [key, setKey] = useState(OPS[arg] ? arg : SH[parts[0]] ? '' : 'pa2');
  const [shape, setShape] = useState(init.shape);
  const [alpha, setAlpha] = useState(init.alpha);
  const [beta, setBeta] = useState(init.beta);
  const [A, setA] = useState(init.A);
  const [stage, setStage] = useState(3);
  const load = (k: string) => { const o = OPS[k]; if (!o) return; setKey(k); setShape(o.shape); setAlpha(o.alpha); setBeta(o.beta); setA(o.A); setStage(3); };
  const x = SH[shape].s;
  const stages: Pw[] = [x, transform(x, 1, 1, beta), transform(x, 1, alpha, beta), transform(x, A, alpha, beta)];
  const cur = stages[stage];
  const prev = stage > 0 ? stages[stage - 1] : null;
  const all = stages.flatMap((s) => breaks(s));
  const xr: [number, number] = [Math.floor(Math.min(-1, ...all)) - 0.5, Math.ceil(Math.max(5, ...all)) + 0.5];
  const vals = stages.flatMap((s) => s.flatMap((g) => [g.v0, g.v1]));
  const yr: [number, number] = [Math.min(0, ...vals) - 0.5, Math.max(1, ...vals) + 0.7];
  const pts = (s: Pw) => {
    // drop to zero only where the signal really ends; adjacent pieces join directly
    const sorted = [...s].sort((p, q) => p.t0 - q.t0);
    const out: [number, number][] = [[xr[0], 0]];
    let last: number | null = null;
    for (const g of sorted) {
      if (last === null || Math.abs(g.t0 - last) > 1e-9) { if (last !== null) out.push([last, 0]); out.push([g.t0, 0]); }
      out.push([g.t0, g.v0], [g.t1, g.v1]);
      last = g.t1;
    }
    if (last !== null) out.push([last, 0]);
    out.push([xr[1], 0]);
    return out;
  };
  const corners = [...new Set(x.flatMap((g) => [g.t0, g.t1]))].sort((p, q) => p - q);
  const map = (tau: number) => (tau - beta) / alpha;
  const say = [
    `Start with $x(t)$. Its corners are at $t = ${corners.map((c) => texNum(c)).join(',\\ ')}$.`,
    beta === 0 ? 'No shift is needed: $\\beta = 0$.' : beta > 0 ? `**Shift first.** Replace $t$ by $t + ${texNum(beta)}$: the graph moves **${fmt(beta)} to the left** (an advance). A plus sign means earlier.` : `**Shift first.** Replace $t$ by $t - ${texNum(-beta)}$: the graph moves **${fmt(-beta)} to the right** (a delay).`,
    alpha === 1 ? 'No scaling: $\\alpha = 1$.' : `**Then scale.** Replace $t$ by $${texNum(alpha)}t$ in the shifted signal: every point at time $t$ moves to $t/${alpha < 0 ? `(${texNum(alpha)})` : texNum(alpha)}$. ${Math.abs(alpha) > 1 ? `It is **compressed** by ${fmt(Math.abs(alpha))}` : Math.abs(alpha) < 1 ? `It is **stretched** by ${fmt(1 / Math.abs(alpha))}` : 'Its width is unchanged'}${alpha < 0 ? ' and **reflected** about $t = 0$' : ''}.`,
    A === 1 ? 'Amplitude unchanged: $A = 1$.' : `**Last, the amplitude.** Multiply every value by ${fmt(A)}.`,
  ];
  const lo = Math.min(...cur.map((g) => g.t0)), hi = Math.max(...cur.map((g) => g.t1));
  return (
    <Panel
      title="Shift, scale, reverse: x(t) → A·x(αt + β)"
      sub={OPS[key]?.from ?? 'Your own operation'}
      right={<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own' }] : []), ...Object.entries(OPS).map(([v, o]) => ({ v, label: `${o.label} · ${o.from.split(' · ')[0]}` }))]} />}
      foot={<Inline text="Do the **shift first, then the scaling**: $x(t)\to v(t)=x(t+\beta)\to v(\alpha t)=x(\alpha t+\beta)$. A point of $x$ at time $\tau$ lands at $t=(\tau-\beta)/\alpha$ — the quickest check of any sketch is to push every corner through that formula." />}
    >
      <div className="space-y-3">
        <Formula tex={`y(t)=${A === 1 ? '' : texNum(A)}\\,x\\big(${argTex(alpha, beta)}\\big)\\qquad\\text{with}\\quad ${SH[shape].tex}`} />
        <Seg size="sm" value={String(stage)} onChange={(v) => setStage(Number(v))} options={[{ v: '0', label: 'x(t)' }, { v: '1', label: '1 · shift' }, { v: '2', label: '2 · scale' }, { v: '3', label: '3 · amplitude' }]} />
        <Plot xr={xr} yr={yr} h={250} xl="t" xstep={1}
          series={[
            { pts: pts(x), color: DIM, width: 1.6 },
            ...(prev && stage > 0 ? [{ pts: pts(prev), color: CY, width: 1.6, dash: '5 4' }] : []),
            { pts: pts(cur), color: ACC, width: 2.8 },
          ]}
          dots={stage === 3 ? corners.map((c) => ({ x: map(c), y: A * at(x, c), color: ACC, r: 4 })) : []} />
        <Legend items={[{ c: DIM, label: 'x(t)' }, ...(stage > 0 ? [{ c: CY, label: 'previous step', dash: true }] : []), { c: ACC, label: stage === 0 ? 'x(t)' : stage === 1 ? `x(t ${beta >= 0 ? '+' : '−'} ${fmt(Math.abs(beta))})` : `y(t)` }]} />
        <Narration>{say[stage]}</Narration>
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex items-center gap-2 text-[12.5px] text-ink-mute">α <Seg size="sm" value={String(alpha)} onChange={(v) => { setAlpha(Number(v)); setKey(''); }} options={ALPHAS.map((a) => ({ v: String(a), label: fmt(a) }))} /></div>
          <Slider label="β" value={beta} min={-6} max={6} step={0.5} onChange={(v) => { setBeta(v); setKey(''); }} display={fmt(beta)} accent="cy" />
          <Slider label="A" value={A} min={-2} max={3} step={0.5} onChange={(v) => { setA(v); setKey(''); }} display={fmt(A)} accent="au" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-mute">
          <span>Signal</span>
          <Picker label="" value={shape} onChange={(v) => { setShape(v); setKey(''); }} options={Object.entries(SH).map(([v, s]) => ({ v, label: s.name }))} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[340px] text-[12.5px]">
            <thead><tr className="text-left text-ink-mute"><th className="py-1 pr-3 font-medium">corner of x at τ</th><th className="py-1 pr-3 font-medium">lands at t = (τ − β)/α</th><th className="py-1 font-medium">value A·x(τ)</th></tr></thead>
            <tbody>
              {corners.map((c) => (
                <tr key={c} className="border-t border-white/[0.06] font-mono text-ink">
                  <td className="py-1 pr-3">{fmt(c)}</td>
                  <td className="py-1 pr-3 text-accent">({fmt(c)} − {fmt(beta)}) / {fmt(alpha)} = {fmt(map(c))}</td>
                  <td className="py-1">{fmt(A * at(x, c))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-[12.5px] text-ink-dim">y(t) is non-zero for {fmt(lo)} ≤ t ≤ {fmt(hi)}.</div>
      </div>
    </Panel>
  );
}
