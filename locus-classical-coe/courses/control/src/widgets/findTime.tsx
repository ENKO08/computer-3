// "Find the time": from a feedback diagram to T(s), ζ and ωn, the time specifications and c(t), live.
import { useEffect, useMemo, useState } from 'react';
import { BDDiagram } from './bd';
import { BDSpec } from '../lab/bdData';
import { Tex } from '../components/Tex';
import { Slider, Seg } from '../components/ui';
import { createSimStore } from '../store/sim';
import { SPlane } from '../components/SPlane';
import { ResponsePlot } from '../components/ResponsePlot';
import { secondOrderSpecs } from '../math/controlMath';
import { fmt, fmtTeX } from '../math/format';

type Sys = 'k' | 'kt' | 'h';

interface Model { spec: BDSpec; reduce: string[]; num: number; c1: number; c0: number; param: { label: string; v: number; min: number; max: number; step: number; set: (v: number) => void } }

export function FindTimeWidget({ initial = 'k' }: { initial?: string }) {
  const [sys, setSys] = useState<Sys>((['k', 'kt', 'h'].includes(initial) ? initial : 'k') as Sys);
  const [K, setK] = useState(25);
  const [Kt, setKt] = useState(0.2);
  const [H, setH] = useState(0.5);
  const n = (x: number) => fmtTeX(x, 3);
  const k = (x: number) => (Math.abs(x - 1) < 5e-4 ? '' : fmtTeX(x, 3)); // a coefficient of 1 is not written
  const m: Model = sys === 'k'
    ? {
      spec: { fwd: [{ k: 'sum', id: 'S1' }, { k: 'block', tex: `\\dfrac{${n(K)}}{s(s+6)}` }, { k: 'pick', id: 'C' }], links: [{ from: 'C', to: 'S1' }] },
      reduce: [`T(s)=\\dfrac{G}{1+G}=\\dfrac{${n(K)}}{s(s+6)+${n(K)}}=\\dfrac{${n(K)}}{s^2+6s+${n(K)}}`],
      num: K, c1: 6, c0: K,
      param: { label: 'K', v: K, min: 1, max: 100, step: 0.1, set: setK },
    }
    : sys === 'kt'
      ? {
        spec: { fwd: [{ k: 'sum', id: 'S1' }, { k: 'sum', id: 'S2' }, { k: 'block', tex: '\\dfrac{10}{s(s+1)}' }, { k: 'pick', id: 'C' }], links: [{ from: 'C', to: 'S2', tex: `${n(Kt)}\\,s`, level: 1 }, { from: 'C', to: 'S1', level: 2 }] },
        reduce: [
          `\\text{inner: }\\dfrac{\\frac{10}{s(s+1)}}{1+\\frac{10}{s(s+1)}\\cdot ${n(Kt)}s}=\\dfrac{10}{s(s+${n(1 + 10 * Kt)})}`,
          `\\text{outer: }T(s)=\\dfrac{10}{s^2+${n(1 + 10 * Kt)}s+10}`,
        ],
        num: 10, c1: 1 + 10 * Kt, c0: 10,
        param: { label: 'K_t', v: Kt, min: 0, max: 0.6, step: 0.001, set: setKt },
      }
      : {
        spec: { fwd: [{ k: 'sum', id: 'S1' }, { k: 'block', tex: '\\dfrac{4}{s(s+2)}' }, { k: 'pick', id: 'C' }], links: [{ from: 'C', to: 'S1', tex: n(H) }] },
        reduce: [`T(s)=\\dfrac{G}{1+GH}=\\dfrac{4}{s(s+2)+4(${n(H)})}=\\dfrac{4}{s^2+2s+${n(4 * H)}}`],
        num: 4, c1: 2, c0: 4 * H,
        param: { label: 'H', v: H, min: 0.1, max: 2, step: 0.005, set: setH },
      };
  const wn = Math.sqrt(m.c0), zeta = m.c1 / (2 * wn);
  const sp = secondOrderSpecs(zeta, wn);
  const fin = m.num / m.c0;
  const store = useMemo(() => createSimStore({ items: [], normalize: false, gain: 1, showZeta: false }), []);
  useEffect(() => {
    const span = Math.max(4, 2.4 * Math.max(wn, m.c1));
    store.update({ items: [{ id: 'p', type: 'pole', kind: 'pair', re: -m.c1 / 2, q: m.c0 - (m.c1 * m.c1) / 4 }], gain: m.num, normalize: false, view: { cx: -span * 0.3, cy: 0, span, spanY: span * 0.95 } });
  }, [sys, K, Kt, H]); // eslint-disable-line react-hooks/exhaustive-deps
  const under = zeta < 1 - 1e-9;
  const ratio = zeta / Math.sqrt(1 - zeta * zeta);
  const p1 = -m.c1 / 2 + Math.sqrt(Math.max(0, m.c1 * m.c1 / 4 - m.c0)), p2 = -m.c1 / 2 - Math.sqrt(Math.max(0, m.c1 * m.c1 / 4 - m.c0));
  return (
    <figure className="not-prose my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Seg value={sys} onChange={setSys} size="sm" options={[{ v: 'k', label: 'gain K' }, { v: 'kt', label: 'rate feedback' }, { v: 'h', label: 'sensor gain H' }]} />
      </div>
      <div className="mt-2 overflow-x-auto rounded-lg bg-bg px-2 py-1"><BDDiagram spec={m.spec} /></div>
      <div className="mt-2">
        <Slider value={m.param.v} min={m.param.min} max={m.param.max} step={m.param.step} onChange={m.param.set} label={<Tex>{m.param.label}</Tex>} display={fmt(m.param.v, 3)} accent="au" />
      </div>
      <ol className="mt-2 space-y-1.5 text-[13.5px]">
        <li className="flex gap-2"><span className="mt-0.5 font-mono text-[11px] text-pu">1</span><div className="min-w-0 overflow-x-auto"><span className="text-ink-dim">Reduce to one block. </span>{m.reduce.map((r, i) => <div key={i}><Tex>{r}</Tex></div>)}</div></li>
        <li className="flex gap-2"><span className="mt-0.5 font-mono text-[11px] text-pu">2</span><div className="min-w-0 overflow-x-auto"><span className="text-ink-dim">Match </span><Tex>{'s^2+2\\zeta\\omega_n s+\\omega_n^2'}</Tex><span className="text-ink-dim">: </span><Tex>{`\\omega_n=\\sqrt{${n(m.c0)}}=${n(wn)},\\quad \\zeta=\\dfrac{${n(m.c1)}}{2(${n(wn)})}=${n(zeta)}`}</Tex></div></li>
        {under ? <>
          <li className="flex gap-2"><span className="mt-0.5 font-mono text-[11px] text-pu">3</span><div className="min-w-0 overflow-x-auto"><Tex>{`\\sigma=\\zeta\\omega_n=${n(sp.sigma)},\\ \\omega_d=\\omega_n\\sqrt{1-\\zeta^2}=${n(sp.wd)},\\ \\beta=\\cos^{-1}\\zeta=${n(sp.beta)}\\text{ rad}`}</Tex></div></li>
          <li className="flex gap-2"><span className="mt-0.5 font-mono text-[11px] text-pu">4</span><div className="min-w-0 overflow-x-auto"><Tex>{`t_r=\\tfrac{\\pi-\\beta}{\\omega_d}=${n(sp.tr)}\\text{ s},\\ t_p=\\tfrac{\\pi}{\\omega_d}=${n(sp.tp)}\\text{ s},\\ \\%OS=${n(sp.os)}\\%,\\ t_s=\\tfrac{4}{\\sigma}=${n(sp.ts2)}\\text{ s}`}</Tex></div></li>
          <li className="flex gap-2"><span className="mt-0.5 font-mono text-[11px] text-pu">5</span><div className="min-w-0 overflow-x-auto"><Tex>{`c(t)=${Math.abs(fin - 1) < 1e-9 ? '' : n(fin)}\\left[1-e^{-${k(sp.sigma)}t}\\left(\\cos ${k(sp.wd)}t+${k(ratio)}\\sin ${k(sp.wd)}t\\right)\\right],\\quad c(\\infty)=T(0)=${n(fin)}`}</Tex></div></li>
        </> : (
          <li className="flex gap-2"><span className="mt-0.5 font-mono text-[11px] text-pu">3</span><div className="min-w-0 text-ink-dim">ζ ≥ 1: no overshoot and no peak time. The poles are real, at <Tex>{`${n(p1)}`}</Tex> and <Tex>{`${n(p2)}`}</Tex>; the slower one sets the speed, roughly <Tex>{`t_s\\approx 4/${n(Math.abs(p1))}=${n(4 / Math.abs(p1))}\\text{ s}`}</Tex>. Final value <Tex>{`T(0)=${n(fin)}`}</Tex>.</div></li>
        )}
      </ol>
      <div className="mt-2 grid gap-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <SPlane store={store} height={220} interactive={false} compact />
        <ResponsePlot store={store} height={220} compact />
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-ink-mute">
        The numbers in steps 1–5 are the hand calculation; the plot is the simulated response, with the measured peak, overshoot and settling time marked. They agree closely. The measured settling time differs a little from 4/σ, because that formula is an approximation built from the decaying envelope.
        {sys === 'k' && ' At K = 25 this is Example 1. Notice that σ stays at 3 for every underdamped K (K > 9): raising K adds overshoot but does not shorten the settling time.'}
        {sys === 'h' && ' The final value is 1/H, not 1 — always get it from T(0).'}
      </figcaption>
    </figure>
  );
}
