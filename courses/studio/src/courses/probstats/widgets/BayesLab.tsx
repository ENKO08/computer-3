// Total probability and Bayes' theorem as a tree you build in three moves — multiply along the
// branches, add the leaves you care about, divide — and as an area picture of the same numbers.
import { useState } from 'react';
import { Panel, Seg, Slider, Readout, Btn, Icon } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { totalProb } from '../engine/prob';
import { ACC, CY, DIM, Picker, n4 } from './common';

interface Case { label: string; who: string[]; pri: number[]; lik: number[]; ev: string; evShort: string; ask: number; src: string; what: string }
export const BAYES: Record<string, Case> = {
  george: { label: 'Tutorial 2 Q1: three operators', who: ['George', 'Andrew', 'Eric'], pri: [0.45, 0.3, 0.25], lik: [0.02, 0.04, 0.06], ev: 'the item is defective', evShort: 'D', ask: 1, src: 'Tutorial Set 2 · Q1', what: 'share of the work' },
  machines: { label: 'Tutorial 2 Q2: machines B1, B2, B3', who: ['B₁', 'B₂', 'B₃'], pri: [0.3, 0.45, 0.25], lik: [0.02, 0.03, 0.02], ev: 'the product is defective', evShort: 'D', ask: 1, src: 'Tutorial Set 2 · Q2', what: 'share of the products' },
  hotels: { label: 'Tutorial 2 Q3: hotels A, B, C', who: ['Hotel A', 'Hotel B', 'Hotel C'], pri: [0.2, 0.5, 0.3], lik: [0.05, 0.04, 0.08], ev: 'the plumbing is faulty', evShort: 'F', ask: 1, src: 'Tutorial Set 2 · Q3', what: 'share of the clients' },
  accounts: { label: 'Tutorial 2 Q4: accounting office', who: ['George', 'Charles', 'Joyce'], pri: [0.3, 0.25, 0.45], lik: [0.0001, 0.00005, 0.00003], ev: 'the statement is in error', evShort: 'E', ask: 0, src: 'Tutorial Set 2 · Q4', what: 'share of the statements' },
  nails: { label: 'Tutorial 2 Q5: nail suppliers', who: ['Supplier A', 'Supplier B', 'Supplier C'], pri: [0.2, 0.3, 0.5], lik: [0.0005, 0.0002, 0.0001], ev: 'the nail is defective', evShort: 'D', ask: 2, src: 'Tutorial Set 2 · Q5', what: 'share of the nails' },
};

const pct = (x: number) => {
  const v = x * 100;
  return (v >= 1 ? +v.toPrecision(3) : v >= 0.01 ? +v.toPrecision(2) : +v.toPrecision(2)) + '%';
};

export function BayesLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(BAYES[arg] ? arg : 'george');
  const base = BAYES[key];
  const [pri, setPri] = useState(base.pri);
  const [lik, setLik] = useState(base.lik);
  const [ask, setAsk] = useState(base.ask);
  const [view, setView] = useState<'tree' | 'area'>('tree');
  const s = useSteps(4, { interval: 1700, resetKey: key });
  const pick = (k: string) => { setKey(k); setPri(BAYES[k].pri); setLik(BAYES[k].lik); setAsk(BAYES[k].ask); };
  const reset = () => { setPri(base.pri); setLik(base.lik); setAsk(base.ask); };
  const joint = pri.map((p, i) => p * lik[i]);
  const PD = totalProb(pri, lik);
  const post = joint.map((j) => j / PD);
  const E = base.evShort;
  const step = s.i;
  const changed = pri.some((p, i) => Math.abs(p - base.pri[i]) > 1e-9) || lik.some((l, i) => Math.abs(l - base.lik[i]) > 1e-12);

  // keep the priors adding to 1: move one, rescale the others in proportion
  const setPrior = (i: number, v: number) => {
    const rest = pri.reduce((a, p, j) => (j === i ? a : a + p), 0);
    const nv = Math.max(0.01, Math.min(0.98, v));
    setPri(pri.map((p, j) => (j === i ? nv : rest > 0 ? (p / rest) * (1 - nv) : (1 - nv) / (pri.length - 1))));
  };
  const maxLik = Math.max(...base.lik) * 2.5;

  const narr = [
    `Each item comes from one source (top branches: the ${base.what}), then is or isn't **${base.ev}** (second branches). These are the numbers the question gives you.`,
    `**Multiply along each branch.** $P(B_i \\cap ${E}) = P(B_i)\\,P(${E}\\mid B_i)$ — the chance an item came from that source *and* ${base.ev}.`,
    `**Add the ${E}-leaves** — the law of total probability: $P(${E}) = ${joint.map((j) => n4(j)).join(' + ')} = ${n4(PD)}$.`,
    `**Divide** — Bayes' theorem: of all the ${E}-items, the share from ${base.who[ask]} is $${n4(joint[ask])} / ${n4(PD)} = ${n4(post[ask])}$.`,
  ];

  // ---------------------------------------------------------------- tree geometry
  const W = 660, H = 300, rx = 34, ry = 150, sx = 200, lx = 372, px = 470;
  const ys = [62, 150, 238];
  const tree = (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="probability tree">
      <circle cx={rx} cy={ry} r={6} fill={DIM} />
      {base.who.map((w, i) => {
        const y = ys[i];
        const hot = step >= 3 && i === ask;
        return (
          <g key={i}>
            <line x1={rx} y1={ry} x2={sx - 36} y2={y} stroke={hot ? ACC : 'rgb(var(--t-ink) / 0.3)'} strokeWidth={hot ? 2.4 : 1.5} />
            <text x={(rx + sx - 36) / 2 - 6} y={(ry + y) / 2 - 6} fontSize="12" fill={CY} fontFamily="JetBrains Mono, monospace" textAnchor="middle">{n4(pri[i])}</text>
            <rect x={sx - 36} y={y - 13} width={74} height={26} rx={7} fill={hot ? 'rgb(var(--accent) / 0.16)' : 'rgb(var(--t-raise))'} stroke={hot ? ACC : 'rgb(var(--t-ink) / 0.14)'} />
            <text x={sx + 1} y={y + 4.5} fontSize="12" fill="rgb(var(--t-ink))" textAnchor="middle">{w}</text>
            {[0, 1].map((d) => {
              const yy = y + (d ? 24 : -24);
              const isE = d === 0;
              const p = isE ? lik[i] : 1 - lik[i];
              const lit = isE && step >= 1;
              return (
                <g key={d}>
                  <line x1={sx + 38} y1={y} x2={lx - 14} y2={yy} stroke={lit ? ACC : 'rgb(var(--t-ink) / 0.22)'} strokeWidth={lit ? 2 : 1.2} />
                  <text x={(sx + 38 + lx - 14) / 2} y={(y + yy) / 2 + (d ? 13 : -5)} fontSize="11" fill={isE ? 'rgb(var(--t-ink))' : 'rgb(var(--t-mute))'} fontFamily="JetBrains Mono, monospace" textAnchor="middle">{isE ? pct(p) : pct(p)}</text>
                  <text x={lx} y={yy + 4} fontSize="12.5" fill={isE ? ACC : 'rgb(var(--t-mute))'} textAnchor="middle" fontWeight={isE ? 600 : 400}>{isE ? E : `${E}′`}</text>
                  {isE && step >= 1 && (
                    <text x={px} y={yy + 4} fontSize="12" fill={step >= 2 ? ACC : 'rgb(var(--t-ink))'} fontFamily="JetBrains Mono, monospace" className="pop">{n4(joint[i])}</text>
                  )}
                  {!isE && step >= 1 && <text x={px} y={yy + 4} fontSize="11" fill="rgb(var(--t-faint))" fontFamily="JetBrains Mono, monospace">{n4(pri[i] * (1 - lik[i]))}</text>}
                </g>
              );
            })}
          </g>
        );
      })}
      {step >= 2 && (
        <g className="pop">
          <path d={`M${px + 64},${ys[0] - 30} q10,0 10,10 V${ys[2] - 34} q0,10 -10,10`} fill="none" stroke={ACC} strokeWidth={1.5} />
          <text x={px + 82} y={(ys[0] + ys[2]) / 2 - 8} fontSize="11" fill="rgb(var(--t-dim))">sum of</text>
          <text x={px + 82} y={(ys[0] + ys[2]) / 2 + 6} fontSize="11" fill="rgb(var(--t-dim))">{E} leaves</text>
          <text x={px + 82} y={(ys[0] + ys[2]) / 2 + 24} fontSize="13" fill={ACC} fontFamily="JetBrains Mono, monospace" fontWeight={600}>{n4(PD)}</text>
        </g>
      )}
      <text x={sx} y={20} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">SOURCE  P(Bᵢ)</text>
      <text x={lx} y={20} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">{`P(${E} | Bᵢ)`}</text>
      <text x={px + 18} y={20} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">PRODUCT</text>
    </svg>
  );

  // ---------------------------------------------------------------- area picture: columns = sources, shaded height = likelihood
  const mag = 0.72 / Math.max(...lik);
  const AW = 620, AH = 250, ax = 16, ay = 22, aw = AW - 32, ah = AH - 50;
  let cx = ax;
  const areaPic = (
    <svg viewBox={`0 0 ${AW} ${AH}`} className="block w-full select-none" role="img" aria-label="area diagram">
      <rect x={ax} y={ay} width={aw} height={ah} fill="rgb(var(--t-raise))" stroke="rgb(var(--t-ink) / 0.12)" />
      {pri.map((p, i) => {
        const w = p * aw, x0 = cx;
        cx += w;
        const hh = Math.min(1, lik[i] * mag) * ah;
        const hot = step >= 3 && i === ask;
        return (
          <g key={i}>
            {i > 0 && <line x1={x0} x2={x0} y1={ay} y2={ay + ah} stroke="rgb(var(--t-ink) / 0.25)" />}
            <rect x={x0 + 1} y={ay + ah - hh} width={w - 2} height={hh} fill={ACC} opacity={step >= 1 ? (hot ? 0.95 : 0.6) : 0.35} />
            <text x={x0 + w / 2} y={ay + ah + 16} fontSize="12" fill="rgb(var(--t-ink))" textAnchor="middle">{base.who[i]}</text>
            <text x={x0 + w / 2} y={ay + ah + 30} fontSize="10.5" fill={CY} textAnchor="middle" fontFamily="JetBrains Mono, monospace">width {n4(p)}</text>
            {step >= 1 && <text x={x0 + w / 2} y={ay + ah - hh - 6} fontSize="11" fill="rgb(var(--t-ink))" textAnchor="middle" fontFamily="JetBrains Mono, monospace">{n4(joint[i])}</text>}
            {step >= 3 && <text x={x0 + w / 2} y={ay + 18} fontSize="12" fill={hot ? ACC : 'rgb(var(--t-dim))'} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight={hot ? 700 : 400}>{(post[i] * 100).toFixed(1)}% of {E}</text>}
          </g>
        );
      })}
      <text x={ax + aw - 4} y={ay - 7} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="end">heights magnified ×{mag >= 10 ? Math.round(mag) : mag.toFixed(1)} so the {E} strips are visible</text>
    </svg>
  );

  return (
    <Panel
      title="Total probability and Bayes, step by step"
      sub={`${base.src}: if ${base.ev}, which source did it come from?`}
      right={<><Picker value={key} onChange={pick} options={Object.entries(BAYES).map(([v, c]) => ({ v, label: c.label }))} /><Seg size="sm" value={view} onChange={setView} options={[{ v: 'tree', label: 'Tree' }, { v: 'area', label: 'Areas' }]} /></>}
      foot={<Inline text={`The tree and the area picture hold the same numbers: each strip's **width** is a source's share, its shaded **height** is that source's ${E}-rate, so shaded **area** $= P(B_i)P(${E}\\mid B_i)$. Bayes asks what share of all the shaded area belongs to one strip.`} />}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0 space-y-3">
          {view === 'tree' ? tree : areaPic}
          <StepBar s={s} />
          <Narration>{narr[step]}</Narration>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Readout label={`P(${E})`} value={step >= 2 ? n4(PD) : '—'} tone="ac" />
            <Readout label={`P(${base.who[ask]} | ${E})`} value={step >= 3 ? n4(post[ask]) : '—'} tone="ac" />
          </div>
          <div className="space-y-1.5 rounded-lg border border-ink/[0.07] bg-bg/50 p-2.5">
            <div className="text-[12.5px] text-ink-mute">After seeing {E}: who made it?</div>
            {base.who.map((w, i) => (
              <button key={i} onClick={() => setAsk(i)} className="block w-full text-left">
                <div className="flex justify-between text-[12px]"><span className={i === ask ? 'text-accent' : 'text-ink-dim'}>{w}</span><span className="font-mono text-ink">{step >= 3 ? n4(post[i]) : '?'}</span></div>
                <div className="mt-0.5 h-1.5 rounded-full bg-ink/[0.06]"><div className="h-full rounded-full transition-all" style={{ width: `${(step >= 3 ? post[i] : pri[i]) * 100}%`, background: i === ask ? ACC : step >= 3 ? CY : 'rgb(var(--t-ink) / 0.25)' }} /></div>
              </button>
            ))}
            <div className="pt-1 text-[11px] leading-snug text-ink-mute">{step >= 3 ? 'Bars: the posterior P(source | ' + E + ').' : 'Bars: the prior shares. Step to the end to see them update.'}</div>
          </div>
          <details className="rounded-lg border border-ink/[0.07] bg-bg/40 p-2.5 text-[12px]" open>
            <summary className="cursor-pointer text-ink-dim">Change the numbers</summary>
            <div className="mt-2 space-y-1.5">
              <div className="text-[12.5px] text-cy">Share {base.what.replace('share of ', 'of ')} · P(Bᵢ)</div>
              {base.who.map((w, i) => <Slider key={`p${i}`} label={<span className="inline-block w-16 truncate">{w}</span>} value={pri[i]} min={0.01} max={0.98} step={0.01} onChange={(v) => setPrior(i, v)} display={n4(pri[i])} accent="cy" />)}
              <div className="pt-1 text-[12.5px] text-accent">{E}-rate · P({E} | Bᵢ)</div>
              {base.who.map((w, i) => <Slider key={`l${i}`} label={<span className="inline-block w-16 truncate">{w}</span>} value={lik[i]} min={0} max={maxLik} step={maxLik / 400} onChange={(v) => setLik(lik.map((l, j) => (j === i ? v : l)))} display={pct(lik[i])} />)}
              {changed && <Btn tone="quiet" onClick={reset}>{Icon.reset}Back to the question's numbers</Btn>}
            </div>
          </details>
        </div>
      </div>
      <div className="mt-3 overflow-x-auto text-center text-[14px]"><Tex>{`P(B_k\\mid ${E})=\\dfrac{P(B_k)\\,P(${E}\\mid B_k)}{\\sum_i P(B_i)\\,P(${E}\\mid B_i)}`}</Tex></div>
    </Panel>
  );
}

