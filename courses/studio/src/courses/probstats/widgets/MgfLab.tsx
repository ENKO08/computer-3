// Moment generating functions, seen as curves: M(0) = 1, the slope at 0 is the mean, the bending
// at 0 is E(X²). The tangent and the best-fitting parabola at t = 0 carry the first two moments.
import { useState } from 'react';
import { Panel, Slider, Readout, Seg } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { derivs } from '../engine/prob';
import { ACC, CY, PU, Picker, Formula, n4, pf, Legend } from './common';

interface MgfCase { label: string; tex: string; M: (t: number) => number; tr: [number, number]; mean: number; ex2: number; d1: string; d2: string; from: string; limit?: string }
export const MGFS: Record<string, MgfCase> = {
  exp3: { label: 'Examples 13 & 15: 3e^(−3y)', tex: 'M_Y(t)=\\dfrac{3}{3-t},\\quad t<3', M: (t) => 3 / (3 - t), tr: [-2, 2.2], mean: 1 / 3, ex2: 2 / 9, d1: "M'(t)=3(3-t)^{-2}", d2: "M''(t)=6(3-t)^{-3}", from: 'Slides · Examples 13 and 15', limit: 't < 3: the integral blows up as t → 3' },
  bin12: { label: 'Examples 14 & 16: Bin(12, 0.6)', tex: 'M_X(t)=(0.6e^t+0.4)^{12}', M: (t) => (0.6 * Math.exp(t) + 0.4) ** 12, tr: [-0.5, 0.35], mean: 7.2, ex2: 54.72, d1: "M'(t)=12(0.6e^t+0.4)^{11}(0.6e^t)", d2: "M''(t)=7.2e^t(0.6e^t+0.4)^{10}(7.2e^t+0.4)", from: 'Slides · Examples 14 and 16' },
  try6a: { label: 'Try 6 · 1: (y − 3)²/5', tex: 'M_Y(t)=\\tfrac15e^{4t}+\\tfrac45e^{5t}', M: (t) => 0.2 * Math.exp(4 * t) + 0.8 * Math.exp(5 * t), tr: [-0.45, 0.25], mean: 4.8, ex2: 23.2, d1: "M'(t)=\\tfrac45e^{4t}+4e^{5t}", d2: "M''(t)=\\tfrac{16}5e^{4t}+20e^{5t}", from: 'Slides · Try 6' },
  gam: { label: 'Try 6 · 2: z e^(−z)', tex: 'M_Z(t)=\\dfrac{1}{(1-t)^2},\\quad t<1', M: (t) => 1 / (1 - t) ** 2, tr: [-1.2, 0.62], mean: 2, ex2: 6, d1: "M'(t)=2(1-t)^{-3}", d2: "M''(t)=6(1-t)^{-4}", from: 'Slides · Try 6', limit: 't < 1' },
  binmgf: { label: 'Discrete slides: (2 + 3eᵗ)⁶/5⁶', tex: 'M_X(t)=\\left(\\tfrac25+\\tfrac35e^t\\right)^6', M: (t) => (0.4 + 0.6 * Math.exp(t)) ** 6, tr: [-0.8, 0.45], mean: 3.6, ex2: 14.4, d1: "M'(t)=6\\left(\\tfrac25+\\tfrac35e^t\\right)^5\\tfrac35e^t", d2: '\\dots', from: 'Discrete distributions slides · Binomial example' },
  bern: { label: 'Bernoulli die (p = 1/6)', tex: 'M_W(t)=\\tfrac56+\\tfrac16e^t', M: (t) => 5 / 6 + Math.exp(t) / 6, tr: [-1.5, 1.2], mean: 1 / 6, ex2: 1 / 6, d1: "M'(t)=\\tfrac16e^t", d2: "M''(t)=\\tfrac16e^t", from: 'Discrete distributions slides · Bernoulli example' },
  pois2: { label: 'Poisson, μ = 2', tex: 'M_X(t)=e^{2(e^t-1)}', M: (t) => Math.exp(2 * (Math.exp(t) - 1)), tr: [-0.9, 0.5], mean: 2, ex2: 6, d1: "M'(t)=2e^t\\,e^{2(e^t-1)}", d2: "M''(t)=(2e^t+4e^{2t})e^{2(e^t-1)}", from: 'Discrete distributions slides · Poisson' },
};

export function MgfLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(MGFS[arg] ? arg : 'exp3');
  const C = MGFS[key];
  const [t0, setT0] = useState(0);
  const [show, setShow] = useState<'tan' | 'par'>('par');
  const { d1, d2 } = derivs(C.M, 0, 1e-4);
  const at = derivs(C.M, t0, 1e-4);
  const ys = sample(C.M, C.tr[0], C.tr[1], 400).map((p) => p[1]);
  const yMax = Math.min(Math.max(...ys.filter(Number.isFinite)), C.M(0) * 6 + 2);
  const yMin = Math.max(0, Math.min(...ys.filter(Number.isFinite)) - 0.1);
  const tan = (t: number) => C.M(t0) + at.d1 * (t - t0);
  const par = (t: number) => 1 + d1 * t + (d2 / 2) * t * t;
  return (
    <Panel
      title="Reading moments off a moment generating function"
      sub={C.from}
      right={<Picker value={key} onChange={(k) => { setKey(k); setT0(0); }} options={Object.entries(MGFS).map(([v, o]) => ({ v, label: o.label }))} />}
      foot={<Inline text="$M(t)=E(e^{tX})=1+E(X)\,t+E(X^2)\,\tfrac{t^2}{2}+\dots$ — so at $t=0$ the height is 1, the slope is $E(X)$ and the curvature is $E(X^2)$. Then $\operatorname{Var}(X)=M''(0)-M'(0)^2$." />}
    >
      <Formula tex={C.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <Plot xr={C.tr} yr={[yMin, yMax]} h={260} xl="t" yl="M(t)"
            series={[
              { pts: sample(C.M, C.tr[0], C.tr[1], 400), color: ACC, width: 2.6, label: 'M(t)', labelAt: 0.92 },
              ...(show === 'par' ? [{ pts: sample(par, C.tr[0], C.tr[1], 200), color: PU, width: 1.6, dash: '6 5' }] : []),
              { pts: sample(tan, C.tr[0], C.tr[1], 50), color: CY, width: 1.6 },
            ]}
            dots={[{ x: 0, y: 1, r: 5, color: 'rgb(var(--t-ink))' }, { x: t0, y: C.M(t0), r: 4.5, color: CY }]}
            vlines={[{ v: 0, color: 'rgb(var(--t-ink) / 0.25)' }]} hlines={[{ v: 1, color: 'rgb(var(--t-ink) / 0.18)', label: 'M(0) = 1' }]} />
          <Slider label="tangent at t" value={t0} min={C.tr[0] * 0.8} max={C.tr[1] * 0.8} step={(C.tr[1] - C.tr[0]) / 400} onChange={setT0} display={n4(t0)} accent="cy" />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <Legend items={[{ c: ACC, label: 'M(t)' }, { c: CY, label: `tangent at t = ${n4(t0)}` }, ...(show === 'par' ? [{ c: PU, label: 'parabola matching M(0), M′(0), M″(0)', dash: true }] : [])]} />
            <Seg size="sm" value={show} onChange={setShow} options={[{ v: 'tan', label: 'Tangent' }, { v: 'par', label: '+ parabola' }]} />
          </div>
        </div>
        <div className="space-y-2">
          <Readout label="M′(0) = E(X)" value={`${n4(d1)}  (${pf(C.mean)})`} tone="ac" />
          <Readout label="M″(0) = E(X²)" value={`${n4(d2)}  (${pf(C.ex2)})`} />
          <Readout label="Var(X) = M″(0) − M′(0)²" value={pf(C.ex2 - C.mean * C.mean)} tone="cy" />
          <Readout label={`slope at t = ${n4(t0)}`} value={n4(at.d1)} tone="cy" />
          <div className="space-y-1 rounded-lg border border-ink/[0.07] bg-bg/50 px-2.5 py-2 text-[12.5px]">
            <div className="overflow-x-auto"><Tex>{C.d1}</Tex></div>
            <div className="overflow-x-auto"><Tex>{C.d2}</Tex></div>
            {C.limit && <div className="text-[11.5px] text-ink-mute">Exists only for {C.limit}.</div>}
          </div>
        </div>
      </div>
    </Panel>
  );
}
