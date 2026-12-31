// Expectation as a balance point, variance as spread around it, and what happens to both when you
// shift and stretch a random variable (Y = aX + b) or square it (Y = (2X + 1)²).
import { useState } from 'react';
import { Panel, Seg, Slider, Readout, Btn, Icon } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { PMFS, PDFS } from '../engine/data';
import { mean, variance, expect, pdfMean, pdfVar, fmtP } from '../engine/prob';
import { ACC, CY, Picker, Formula, pf, n4 } from './common';

const DKEYS = ['ex9', 'try5', 'try4', 'defects', 't3m2a', 'dice', 't2p4', 'ex5', 'digits', 'bern'];
const CKEYS = ['cube', 'dome', 'pepsi', 'ex7', 'gaps', 'clear', 'exp3', 'tri'];
const fx = (x: number) => String(+x.toPrecision(4));

export function MeanLab({ arg = '' }: { arg?: string }) {
  const [m0, k0, a0, b0] = arg.includes(':') ? arg.split(':') : ['balance', arg];
  const [mode, setMode] = useState<'balance' | 'cont' | 'transform'>(m0 === 'cont' || m0 === 'transform' ? (m0 as 'cont' | 'transform') : 'balance');
  const [dk, setDk] = useState(DKEYS.includes(k0) ? k0 : 'ex9');
  const [ck, setCk] = useState(CKEYS.includes(k0) ? k0 : 'cube');
  return (
    <Panel
      title={{ balance: 'The mean is the balance point', cont: 'Mean and spread of a density', transform: 'Shift and stretch: Y = aX + b' }[mode]}
      sub={mode === 'cont' ? PDFS[ck].from : PMFS[dk].from}
      right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'balance', label: 'Balance' }, { v: 'cont', label: 'Density' }, { v: 'transform', label: 'aX + b' }]} />}
      foot={{
        balance: <Inline text="Put the probabilities on a weightless see-saw. It balances only when the pivot sits at $E(X)=\sum x\,f(x)$; the turning effect $\sum (x-c)f(x)$ is zero there and nowhere else." />,
        cont: <Inline text="For a density the same idea uses an integral: $\mu=\int x f(x)\,dx$, and the band shows $\mu\pm\sigma$ with $\sigma^2=E(X^2)-\mu^2$." />,
        transform: <Inline text="Adding $b$ slides every value, so the mean moves by $b$ and the spread doesn't change. Multiplying by $a$ stretches the distances, so the SD scales by $|a|$ and the variance by $a^2$." />,
      }[mode]}
    >
      {mode === 'balance' ? <Balance k={dk} setK={setDk} /> : mode === 'cont' ? <ContMean k={ck} setK={setCk} /> : <Transform k={DKEYS.includes(dk) ? dk : 'try5'} setK={setDk} a0={a0 !== undefined ? Number(a0) : 2} b0={b0 !== undefined ? Number(b0) : 1} />}
    </Panel>
  );
}

function Balance({ k, setK }: { k: string; setK: (k: string) => void }) {
  const P = PMFS[k];
  const { xs, ps } = P.d;
  const mu = mean(P.d), v = variance(P.d), sd = Math.sqrt(v);
  const lo = Math.min(...xs), hi = Math.max(...xs);
  const [c, setC] = useState(lo + (hi - lo) * 0.2);
  const torque = xs.reduce((s, x, i) => s + (x - c) * ps[i], 0);
  const span = Math.max(1e-9, hi - lo);
  const ang = Math.max(-9, Math.min(9, (-torque / span) * 30));
  const balanced = Math.abs(c - mu) < span * 0.006;
  const W = 640, H = 292, L = 50, R = W - 50, beamY = 180;
  const sx = (x: number) => L + ((x - (lo - span * 0.12)) / (span * 1.24)) * (R - L);
  const maxP = Math.max(...ps);
  const e2 = expect(P.d, (x) => x * x);
  // the plank turns about the pivot; the weights hang straight down from it
  const rad = (ang * Math.PI) / 180, px = sx(c);
  const onBeam = (x: number): [number, number] => { const dx = sx(x) - px; return [px + dx * Math.cos(rad), beamY + dx * Math.sin(rad)]; };
  const [e1x, e1y] = onBeam(lo - span * 0.12), [e2x, e2y] = onBeam(hi + span * 0.12);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Picker value={k} onChange={(v) => { setK(v); const d = PMFS[v].d; setC(Math.min(...d.xs) + (Math.max(...d.xs) - Math.min(...d.xs)) * 0.2); }} options={DKEYS.map((v) => ({ v, label: PMFS[v].label }))} />
        <Btn tone="primary" onClick={() => setC(mu)}>{Icon.target}Find the balance point</Btn>
      </div>
      <Formula tex={P.tex} />
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="see-saw balance">
        <line x1={e1x} y1={e1y} x2={e2x} y2={e2y} stroke="rgb(var(--t-dim))" strokeWidth={6} strokeLinecap="round" style={{ transition: 'all 0.25s ease-out' }} />
        {xs.map((x, i) => {
          const h = (ps[i] / maxP) * 92;
          const [bx, by] = onBeam(x);
          return (
            <g key={i} style={{ transition: 'all 0.25s ease-out' }}>
              <rect x={bx - 12} y={by - 3 - h} width={24} height={h} rx={3} fill={ACC} opacity={0.85} />
              <text x={bx} y={by - 8 - h} fontSize="11" fill="rgb(var(--t-ink))" textAnchor="middle" fontFamily="JetBrains Mono, monospace">{pf(ps[i])}</text>
              <text x={bx} y={by + 17} fontSize="11.5" fill="rgb(var(--t-dim))" textAnchor="middle" fontFamily="JetBrains Mono, monospace">{fx(x)}</text>
            </g>
          );
        })}
        <path d={`M${px},${beamY + 4} l-13,24 h26 z`} fill={balanced ? 'rgb(var(--t-mi))' : CY} />
        <text x={px} y={beamY + 46} fontSize="11" fill={balanced ? 'rgb(var(--t-mi))' : 'rgb(var(--t-dim))'} textAnchor="middle">{balanced ? `balanced at ${fx(mu)}` : `pivot at ${fx(c)}`}</text>
        <rect x={sx(mu - sd)} y={H - 34} width={Math.max(2, sx(mu + sd) - sx(mu - sd))} height={6} rx={3} fill={CY} opacity={0.35} />
        <line x1={sx(mu)} x2={sx(mu)} y1={H - 38} y2={H - 24} stroke={ACC} strokeWidth={2} />
        <text x={sx(mu)} y={H - 10} fontSize="10.5" fill={CY} textAnchor="middle">μ ± σ = {fx(mu)} ± {fx(sd)}</text>
      </svg>
      <Slider label="pivot" value={c} min={lo - span * 0.1} max={hi + span * 0.1} step={span / 400} onChange={setC} display={fx(c)} accent="cy" />
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-mono text-[12px]">
            <thead><tr className="text-ink-mute">{['x', 'f(x)', 'x·f(x)', 'x²·f(x)', '(x − μ)²·f(x)'].map((h) => <th key={h} className="border border-ink/10 px-2 py-1 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {xs.map((x, i) => <tr key={i} className="text-ink">{[fx(x), pf(ps[i]), n4(x * ps[i]), n4(x * x * ps[i]), n4((x - mu) ** 2 * ps[i])].map((t, j) => <td key={j} className="border border-ink/10 px-2 py-0.5 text-center">{t}</td>)}</tr>)}
              <tr className="text-accent"><td className="border border-ink/10 px-2 py-0.5 text-center text-ink-mute">sum</td><td className="border border-ink/10 px-2 py-0.5 text-center">1</td><td className="border border-ink/10 px-2 py-0.5 text-center">{n4(mu)}</td><td className="border border-ink/10 px-2 py-0.5 text-center">{n4(e2)}</td><td className="border border-ink/10 px-2 py-0.5 text-center">{n4(v)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-2 self-start">
          <Readout label="E(X)" value={pf(mu)} tone="ac" />
          <Readout label="E(X²)" value={pf(e2)} />
          <Readout label="Var(X) = E(X²) − μ²" value={pf(v)} tone="cy" />
          <Readout label="SD(X)" value={n4(sd)} tone="cy" />
          <Readout label="turning effect" value={fmtP(torque, 3)} tone={balanced ? 'mi' : 'co'} />
        </div>
      </div>
    </div>
  );
}

function ContMean({ k, setK }: { k: string; setK: (k: string) => void }) {
  const d = PDFS[k];
  const mu = pdfMean(d), v = pdfVar(d), sd = Math.sqrt(v);
  return (
    <div className="space-y-3">
      <Picker value={k} onChange={setK} options={CKEYS.map((x) => ({ v: x, label: PDFS[x].label }))} />
      <Formula tex={d.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_230px]">
        <Plot xr={d.xr} yr={[-(d.yr[1] * 0.12), d.yr[1]]} h={250} xl="x" yl="f(x)"
          areas={[{ pts: sample(d.f, Math.max(d.xr[0], mu - sd), Math.min(d.xr[1], mu + sd), 200), color: CY, opacity: 0.2 }]}
          series={[{ pts: sample(d.f, d.xr[0], d.xr[1], 500), color: 'rgb(var(--t-ink))' }]}
          vlines={[{ v: mu, color: ACC, label: `μ = ${n4(mu)}` }, { v: mu - sd, color: CY, dash: '2 4' }, { v: mu + sd, color: CY, dash: '2 4' }]}
          extra={(S) => <path d={`M${S.x(mu)},${S.y(0)} l-10,${S.y(-(d.yr[1] * 0.1)) - S.y(0)} h20 z`} fill={ACC} />} />
        <div className="grid grid-cols-2 gap-2 self-start lg:grid-cols-1">
          <Readout label="E(X) = ∫ x f(x) dx" value={pf(mu)} tone="ac" />
          <Readout label="E(X²) = ∫ x² f(x) dx" value={pf(v + mu * mu)} />
          <Readout label="Var(X)" value={pf(v)} tone="cy" />
          <Readout label="SD(X)" value={n4(sd)} tone="cy" />
        </div>
      </div>
    </div>
  );
}

function Transform({ k, setK, a0, b0 }: { k: string; setK: (k: string) => void; a0: number; b0: number }) {
  const P = PMFS[k];
  const [a, setA] = useState(Number.isFinite(a0) ? a0 : 2);
  const [b, setB] = useState(Number.isFinite(b0) ? b0 : 1);
  const [sq, setSq] = useState(false);
  const g = (x: number) => (sq ? (a * x + b) ** 2 : a * x + b);
  const mu = mean(P.d), sd = Math.sqrt(variance(P.d));
  const ys = P.d.xs.map(g);
  const Y = { xs: ys, ps: P.d.ps };
  const muY = mean(Y), sdY = Math.sqrt(variance(Y));
  const all = [...P.d.xs, ...ys];
  const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.08 + 0.5;
  const maxP = Math.max(...P.d.ps);
  const bw = (hi - lo) / 60 + 0.12;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Picker value={k} onChange={setK} options={DKEYS.map((v) => ({ v, label: PMFS[v].label }))} />
        <Seg size="sm" value={sq ? 'sq' : 'lin'} onChange={(v) => setSq(v === 'sq')} options={[{ v: 'lin', label: 'Y = aX + b' }, { v: 'sq', label: 'Y = (aX + b)²' }]} />
      </div>
      <Formula tex={sq ? `Y=(${fx(a)}X ${b < 0 ? '-' : '+'} ${fx(Math.abs(b))})^2` : `Y=${fx(a)}X ${b < 0 ? '-' : '+'} ${fx(Math.abs(b))}`} />
      <Plot xr={[lo - pad, hi + pad]} yr={[0, maxP * 1.35]} h={220} xl="value" yl="probability"
        bars={[...P.d.xs.map((x, i) => ({ x, y: P.d.ps[i], w: bw, color: CY, opacity: 0.55 })), ...ys.map((y, i) => ({ x: y, y: P.d.ps[i], w: bw, color: ACC, opacity: 0.85, label: fx(y) }))]}
        vlines={[{ v: mu, color: CY, label: 'E(X)' }, { v: muY, color: ACC, label: 'E(Y)' }]} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="a" value={a} min={-5} max={5} step={0.5} onChange={setA} display={fx(a)} />
        <Slider label="b" value={b} min={-10} max={10} step={0.5} onChange={setB} display={fx(b)} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Readout label="E(X), SD(X)" value={`${n4(mu)}, ${n4(sd)}`} tone="cy" />
        <Readout label="E(Y)" value={n4(muY)} tone="ac" />
        <Readout label="SD(Y)" value={n4(sdY)} tone="ac" />
        <Readout label="Var(Y)" value={n4(sdY * sdY)} tone="ac" />
      </div>
      <div className="rounded-lg border border-ink/[0.07] bg-bg/50 px-3 py-2 text-[13px] text-ink-dim">
        {sq ? (
          <Inline text={`Squaring is **not** linear: $E(Y)=${n4(muY)}$ but $g(E(X))=(${fx(a)}\\cdot${n4(mu)}${b < 0 ? '-' : '+'}${fx(Math.abs(b))})^2=${n4((a * mu + b) ** 2)}$. Work out $E[g(X)]=\\sum g(x)f(x)$ value by value.`} />
        ) : (
          <Inline text={`Check: $aE(X)+b=${fx(a)}(${n4(mu)})${b < 0 ? '-' : '+'}${fx(Math.abs(b))}=${n4(a * mu + b)}$ and $|a|\\,SD(X)=${n4(Math.abs(a) * sd)}$ — the constant $b$ never touches the spread.`} />
        )}
      </div>
      <div className="text-center text-[13.5px]"><Tex>{'E(aX+b)=aE(X)+b \\qquad \\operatorname{Var}(aX+b)=a^2\\operatorname{Var}(X)'}</Tex></div>
    </div>
  );
}
