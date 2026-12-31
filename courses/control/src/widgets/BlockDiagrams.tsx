import { useMemo, useState } from 'react';
import { Diagram, Wire, Block, Sum, Dot, Sig } from './svgKit';
import { Tex } from '../components/Tex';
import { Btn, Icon } from '../components/ui';
import { mason, symTeX, evalSym, SFG } from '../math/mason';
import { fmt } from '../math/format';

// ------------------------------------------------------------------------------------------------
// The seven reduction rules (Block Diagram lecture)
// ------------------------------------------------------------------------------------------------
type Rule = { title: string; before: JSX.Element; after: JSX.Element; eq: string; why: string };

const W = 240, H = 92, Y0 = 40;

const RULES: Rule[] = [
  {
    title: '1a · Blocks in cascade',
    before: (<>
      <Sig x={14} y={Y0 - 14} tex="R" /><Wire pts={[[6, Y0], [56, Y0]]} /><Block x={78} y={Y0} tex="G_1" />
      <Wire pts={[[100, Y0], [142, Y0]]} /><Block x={164} y={Y0} tex="G_2" /><Wire pts={[[186, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    after: (<>
      <Sig x={14} y={Y0 - 14} tex="R" /><Wire pts={[[6, Y0], [86, Y0]]} /><Block x={120} y={Y0} w={66} tex="G_1G_2" hl /><Wire pts={[[153, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    eq: 'Y=G_2(G_1R)=(G_1G_2)\\,R',
    why: 'Transfer functions in series multiply.',
  },
  {
    title: '1b · Blocks in parallel',
    before: (<>
      <Sig x={12} y={Y0 + 6} tex="R" /><Wire pts={[[4, 50], [46, 50]]} arrow={false} /><Dot x={46} y={50} />
      <Wire pts={[[46, 50], [46, 22], [88, 22]]} /><Block x={110} y={22} tex="G_1" /><Wire pts={[[132, 22], [184, 22], [184, 41]]} />
      <Wire pts={[[46, 50], [46, 78], [88, 78]]} /><Block x={110} y={78} tex="G_2" /><Wire pts={[[132, 78], [184, 78], [184, 59]]} />
      <Sum x={184} y={50} signs={[{ at: 't', s: '+' }, { at: 'b', s: '±' }]} /><Wire pts={[[192, 50], [234, 50]]} /><Sig x={226} y={38} tex="Y" />
    </>),
    after: (<>
      <Sig x={14} y={Y0 - 14} tex="R" /><Wire pts={[[6, Y0], [80, Y0]]} /><Block x={120} y={Y0} w={78} tex={'G_1\\pm G_2'} hl /><Wire pts={[[159, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    eq: 'Y=G_1R\\pm G_2R=(G_1\\pm G_2)\\,R',
    why: 'Parallel paths that meet at a summing point add.',
  },
  {
    title: '2 · Move a summing point behind a block',
    before: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [62, Y0]]} /><Sum x={70} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} />
      <Wire pts={[[70, 84], [70, 48]]} /><Sig x={84} y={82} tex="X" />
      <Wire pts={[[78, Y0], [128, Y0]]} /><Block x={150} y={Y0} tex="G" /><Wire pts={[[172, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    after: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [54, Y0]]} /><Block x={76} y={Y0} tex="G" /><Wire pts={[[98, Y0], [152, Y0]]} />
      <Sum x={160} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} hl /><Wire pts={[[168, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[100, 74], [138, 74]]} /><Block x={160} y={74} w={34} h={22} tex="G" hl /><Wire pts={[[160, 63], [160, 48]]} /><Sig x={92} y={64} tex="X" />
    </>),
    eq: 'Y=G(R\\pm X)=GR\\pm GX',
    why: 'The side input must now pass through a copy of G.',
  },
  {
    title: '3 · Move a summing point ahead of a block',
    before: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [56, Y0]]} /><Block x={78} y={Y0} tex="G" /><Wire pts={[[100, Y0], [152, Y0]]} />
      <Sum x={160} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} /><Wire pts={[[160, 84], [160, 48]]} /><Sig x={174} y={82} tex="X" />
      <Wire pts={[[168, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    after: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [52, Y0]]} /><Sum x={60} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} hl />
      <Wire pts={[[68, Y0], [128, Y0]]} /><Block x={150} y={Y0} tex="G" /><Wire pts={[[172, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[118, 76], [80, 76]]} /><Block x={60} y={76} w={36} h={24} tex={'\\tfrac{1}{G}'} hl /><Wire pts={[[60, 64], [60, 48]]} /><Wire pts={[[150, 76], [118, 76]]} arrow={false} /><Sig x={160} y={64} tex="X" />
    </>),
    eq: 'Y=GR\\pm X=G\\left(R\\pm \\tfrac{X}{G}\\right)',
    why: 'The side input is divided by G so that G restores it.',
  },
  {
    title: '4 · Move a pickoff point behind a block',
    before: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [60, Y0]]} arrow={false} /><Dot x={60} y={Y0} /><Wire pts={[[60, Y0], [118, Y0]]} />
      <Block x={140} y={Y0} tex="G" /><Wire pts={[[162, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[60, Y0], [60, 80], [110, 80]]} /><Sig x={124} y={80} tex="R" />
    </>),
    after: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [54, Y0]]} /><Block x={76} y={Y0} tex="G" /><Wire pts={[[98, Y0], [130, Y0]]} arrow={false} /><Dot x={130} y={Y0} />
      <Wire pts={[[130, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[130, Y0], [130, 78], [148, 78]]} /><Block x={168} y={78} w={36} h={24} tex={'\\tfrac{1}{G}'} hl /><Wire pts={[[186, 78], [214, 78]]} /><Sig x={226} y={78} tex="R" />
    </>),
    eq: '\\tfrac{1}{G}\\,(GR)=R',
    why: 'The branch now carries GR, so it needs 1/G to recover R.',
  },
  {
    title: '5 · Move a pickoff point ahead of a block',
    before: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [54, Y0]]} /><Block x={76} y={Y0} tex="G" /><Wire pts={[[98, Y0], [140, Y0]]} arrow={false} /><Dot x={140} y={Y0} />
      <Wire pts={[[140, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[140, Y0], [140, 80], [196, 80]]} /><Sig x={210} y={80} tex="Y" />
    </>),
    after: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [44, Y0]]} arrow={false} /><Dot x={44} y={Y0} /><Wire pts={[[44, Y0], [118, Y0]]} />
      <Block x={140} y={Y0} tex="G" /><Wire pts={[[162, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[44, Y0], [44, 78], [88, 78]]} /><Block x={106} y={78} w={34} h={22} tex="G" hl /><Wire pts={[[123, 78], [176, 78]]} /><Sig x={190} y={78} tex="Y" />
    </>),
    eq: 'G\\,R=Y',
    why: 'The branch now starts from R, so it needs its own copy of G.',
  },
  {
    title: '6 · Eliminate a feedback loop',
    before: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [46, Y0]]} /><Sum x={54} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '−' }]} />
      <Wire pts={[[62, Y0], [100, Y0]]} /><Block x={122} y={Y0} tex="G" /><Wire pts={[[144, Y0], [180, Y0]]} arrow={false} /><Dot x={180} y={Y0} />
      <Wire pts={[[180, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <Wire pts={[[180, Y0], [180, 78], [144, 78]]} /><Block x={122} y={78} w={36} h={22} tex="H" /><Wire pts={[[104, 78], [54, 78], [54, 48]]} />
    </>),
    after: (<>
      <Sig x={14} y={Y0 - 14} tex="R" /><Wire pts={[[6, Y0], [74, Y0]]} /><Block x={120} y={Y0} w={90} h={36} tex={'\\dfrac{G}{1+GH}'} hl /><Wire pts={[[165, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
      <text x={120} y={82} textAnchor="middle" fill="rgb(var(--t-ink) / 0.5)" fontSize={10}>unity feedback (H = 1): G/(1+G)</text>
    </>),
    eq: 'Y=G(R-HY)\\;\\Rightarrow\\;\\frac{Y}{R}=\\frac{G}{1+GH}',
    why: 'For positive feedback the sign in the denominator flips: G/(1 − GH).',
  },
  {
    title: '7 · Swap two neighbouring summing points',
    before: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [72, Y0]]} /><Sum x={80} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} />
      <Wire pts={[[80, 84], [80, 48]]} /><Sig x={94} y={82} tex="A" />
      <Wire pts={[[88, Y0], [142, Y0]]} /><Sum x={150} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} />
      <Wire pts={[[150, 84], [150, 48]]} /><Sig x={164} y={82} tex="B" /><Wire pts={[[158, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    after: (<>
      <Sig x={12} y={Y0 - 14} tex="R" /><Wire pts={[[4, Y0], [72, Y0]]} /><Sum x={80} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} hl />
      <Wire pts={[[80, 84], [80, 48]]} /><Sig x={94} y={82} tex="B" color="rgb(var(--t-au))" />
      <Wire pts={[[88, Y0], [142, Y0]]} /><Sum x={150} y={Y0} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '±' }]} hl />
      <Wire pts={[[150, 84], [150, 48]]} /><Sig x={164} y={82} tex="A" color="rgb(var(--t-au))" /><Wire pts={[[158, Y0], [232, Y0]]} /><Sig x={226} y={Y0 - 14} tex="Y" />
    </>),
    eq: 'Y=(R\\pm A)\\pm B=(R\\pm B)\\pm A',
    why: 'Addition is commutative, so adjacent summing points can be exchanged.',
  },
];

export function BlockRules() {
  return (
    <div className="my-6 grid gap-3">
      {RULES.map((r, i) => (
        <div key={i} className="rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
          <div className="text-[13px] font-semibold text-ink">{r.title}</div>
          <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <Diagram w={W} h={H}>{r.before}</Diagram>
            <span className="text-ink-mute">⇒</span>
            <Diagram w={W} h={H}>{r.after}</Diagram>
          </div>
          <div className="mt-1 text-[13.5px]"><Tex>{r.eq}</Tex></div>
          <p className="mt-1 text-[12px] text-ink-mute">{r.why}</p>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Worked reduction: Example 1(b) of the Block Diagram lecture, with a Mason cross-check
// ------------------------------------------------------------------------------------------------
type El = { k: 'sum'; id: string } | { k: 'block'; tex: string; w: number; hl?: boolean } | { k: 'pick'; id: string };
interface Stage { title: string; text: string; tex: string; fwd: El[]; fb: { from: string; to: string; tex: string; w: number; level: number; hl?: boolean }[] }

const STAGES: Stage[] = [
  {
    title: 'The diagram',
    text: 'Two forward blocks G₁ and G₂. H₂ feeds back around G₂ alone, H₁ from the point A between the blocks, and H₃ from the output — all negative.',
    tex: '\\text{Goal: } T(s)=Y(s)/R(s)',
    fwd: [{ k: 'sum', id: 'S1' }, { k: 'block', tex: 'G_1', w: 40 }, { k: 'pick', id: 'A' }, { k: 'sum', id: 'S2' }, { k: 'block', tex: 'G_2', w: 40 }, { k: 'pick', id: 'B' }],
    fb: [{ from: 'B', to: 'S2', tex: 'H_2', w: 36, level: 1 }, { from: 'A', to: 'S1', tex: 'H_1', w: 36, level: 1 }, { from: 'B', to: 'S1', tex: 'H_3', w: 36, level: 2 }],
  },
  {
    title: 'Step 1 · eliminate loop I (rule 6)',
    text: 'The inner loop is G₂ with feedback H₂. Replace it by its closed-loop gain.',
    tex: '\\frac{G_2}{1+G_2H_2}',
    fwd: [{ k: 'sum', id: 'S1' }, { k: 'block', tex: 'G_1', w: 40 }, { k: 'pick', id: 'A' }, { k: 'block', tex: '\\frac{G_2}{1+G_2H_2}', w: 84, hl: true }, { k: 'pick', id: 'B' }],
    fb: [{ from: 'A', to: 'S1', tex: 'H_1', w: 36, level: 1 }, { from: 'B', to: 'S1', tex: 'H_3', w: 36, level: 2 }],
  },
  {
    title: 'Step 2 · move pickoff A behind the block (rule 4)',
    text: 'H₁ must now start from the output, so it is multiplied by the inverse of the block it jumped over.',
    tex: 'H_1\\cdot\\frac{1+G_2H_2}{G_2}',
    fwd: [{ k: 'sum', id: 'S1' }, { k: 'block', tex: 'G_1', w: 40 }, { k: 'block', tex: '\\frac{G_2}{1+G_2H_2}', w: 84 }, { k: 'pick', id: 'B' }],
    fb: [{ from: 'B', to: 'S1', tex: 'H_1\\frac{1+G_2H_2}{G_2}', w: 100, level: 1, hl: true }, { from: 'B', to: 'S1', tex: 'H_3', w: 36, level: 2 }],
  },
  {
    title: 'Step 3 · combine the two feedback paths (rule 1)',
    text: 'Both paths leave the output and arrive at the same summing point with the same sign, so they are in parallel and add. This is not a loop yet.',
    tex: 'H_{eq}=H_3+\\frac{H_1(1+G_2H_2)}{G_2}',
    fwd: [{ k: 'sum', id: 'S1' }, { k: 'block', tex: 'G_1', w: 40 }, { k: 'block', tex: '\\frac{G_2}{1+G_2H_2}', w: 84 }, { k: 'pick', id: 'B' }],
    fb: [{ from: 'B', to: 'S1', tex: 'H_3+\\frac{H_1(1+G_2H_2)}{G_2}', w: 140, level: 1, hl: true }],
  },
  {
    title: 'Step 4 · eliminate loop II (rule 6)',
    text: 'One forward path, one feedback path: apply G/(1 + GH) and clear the fractions.',
    tex: 'T(s)=\\frac{G_1G_2}{1+G_2H_2+G_1G_2H_3+G_1H_1+G_1G_2H_1H_2}',
    fwd: [{ k: 'block', tex: '\\frac{G_1G_2}{1+G_2H_2+G_1G_2H_3+G_1H_1+G_1G_2H_1H_2}', w: 250, hl: true }],
    fb: [],
  },
];

function ChainDiagram({ st }: { st: Stage }) {
  const Wd = 560, Hd = 70 + Math.max(0, ...st.fb.map((f) => f.level)) * 40 + 12;
  const y = 40;
  // lay out elements left to right
  const xs: Record<string, number> = {};
  const els: { el: El; x: number; w: number }[] = [];
  let x = 46;
  for (const el of st.fwd) {
    const w = el.k === 'sum' ? 16 : el.k === 'block' ? el.w : 0;
    const gap = el.k === 'pick' ? 30 : 34;
    x += gap;
    els.push({ el, x: x + w / 2, w });
    if (el.k !== 'block') xs[el.id] = x + w / 2;
    x += w;
  }
  const scale = Math.min(1, (Wd - 60) / (x + 20));
  void scale;
  const end = Math.max(x + 50, Wd - 20);
  const parts: JSX.Element[] = [];
  parts.push(<Sig key="R" x={18} y={y - 14} tex="R(s)" color="rgb(var(--t-deep))" />);
  let cx = 8;
  els.forEach(({ el, x: ex, w }, i) => {
    const left = ex - w / 2;
    if (el.k === 'pick') {
      parts.push(<Wire key={`w${i}`} pts={[[cx, y], [ex, y]]} arrow={false} />);
      parts.push(<Dot key={`d${i}`} x={ex} y={y} />);
      parts.push(<text key={`t${i}`} x={ex - 4} y={y - 8} fill="rgb(var(--t-ink) / 0.55)" fontSize={10}>{el.id}</text>);
      cx = ex;
    } else {
      parts.push(<Wire key={`w${i}`} pts={[[cx, y], [left - (el.k === 'sum' ? 0 : 1), y]]} />);
      if (el.k === 'sum') {
        parts.push(<Sum key={`s${i}`} x={ex} y={y} signs={[{ at: 'l', s: '+' }, { at: 'b', s: '−' }]} />);
        cx = ex + 8;
      } else {
        parts.push(<Block key={`b${i}`} x={ex} y={y} w={w} h={el.tex.includes('frac') ? 40 : 28} tex={el.tex} hl={el.hl} />);
        cx = ex + w / 2;
      }
    }
  });
  parts.push(<Wire key="out" pts={[[cx, y], [end, y]]} />);
  parts.push(<Sig key="Y" x={end - 12} y={y - 14} tex="Y(s)" color="rgb(var(--t-au))" />);
  // feedback paths
  const used: Record<string, number> = {};
  st.fb.forEach((f, i) => {
    const x1 = xs[f.from], x2 = xs[f.to];
    const yy = y + 36 * f.level;
    used[f.to] = (used[f.to] ?? 0) + 1;
    const off = (used[f.to] - 1) * 7 - (st.fb.filter((g) => g.to === f.to).length - 1) * 3.5;
    const mid = (x1 + x2) / 2;
    parts.push(<Wire key={`f${i}a`} pts={[[x1, y], [x1, yy], [mid + f.w / 2 + 1, yy]]} hl={f.hl} />);
    parts.push(<Block key={`f${i}b`} x={mid} y={yy} w={f.w} h={f.tex.includes('frac') ? 34 : 24} tex={f.tex} hl={f.hl} />);
    parts.push(<Wire key={`f${i}c`} pts={[[mid - f.w / 2, yy], [x2 + off, yy], [x2 + off, y + 8]]} hl={f.hl} />);
  });
  return <Diagram w={Wd} h={Hd}>{parts}</Diagram>;
}

export function ReductionStepper() {
  const [i, setI] = useState(0);
  const st = STAGES[i];
  return (
    <div className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] font-semibold text-ink">{st.title}</div>
        <div className="flex items-center gap-1.5">
          {STAGES.map((_, k) => <button key={k} onClick={() => setI(k)} className={`h-1.5 w-6 rounded-full transition-colors ${k <= i ? 'bg-au' : 'bg-ink/10'}`} aria-label={`Stage ${k + 1}`} />)}
        </div>
      </div>
      <div key={i} className="reveal mt-2"><ChainDiagram st={st} /></div>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-dim">{st.text}</p>
      <div className="mt-1 overflow-x-auto text-[14px]"><Tex display>{st.tex}</Tex></div>
      <div className="mt-1 flex justify-between">
        <Btn tone="quiet" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>{Icon.back}Back</Btn>
        <Btn tone="primary" onClick={() => setI(Math.min(STAGES.length - 1, i + 1))} disabled={i === STAGES.length - 1}>Next step{Icon.next}</Btn>
      </div>
      {i === STAGES.length - 1 && <MasonCheck />}
    </div>
  );
}

/** Cross-check the reduction with Mason's gain formula on the equivalent signal-flow graph. */
function MasonCheck() {
  const g: SFG = {
    nodes: ['R', 'E1', 'A', 'E2', 'Y'],
    branches: [
      { from: 'R', to: 'E1', gain: '1' }, { from: 'E1', to: 'A', gain: 'G_1' }, { from: 'A', to: 'E2', gain: '1' },
      { from: 'E2', to: 'Y', gain: 'G_2' }, { from: 'Y', to: 'E2', gain: '-H_2' }, { from: 'A', to: 'E1', gain: '-H_1' },
      { from: 'Y', to: 'E1', gain: '-H_3' },
    ],
  };
  const m = useMemo(() => mason(g, 'R', 'Y'), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [vals, setVals] = useState(() => rnd());
  const reduced = (v: Record<string, number>) => (v.G_1 * v.G_2) / (1 + v.G_2 * v.H_2 + v.G_1 * v.G_2 * v.H_3 + v.G_1 * v.H_1 + v.G_1 * v.G_2 * v.H_1 * v.H_2);
  const viaMason = evalSym(m.numerator, vals) / evalSym(m.Delta, vals);
  return (
    <div className="mt-3 rounded-lg border border-cy/25 bg-cy/[0.04] p-3 text-[13px]">
      <div className="font-semibold text-cy">Check with Mason's gain formula</div>
      <p className="mt-1 text-ink-dim">Mason works directly on the graph: one forward path <Tex>{'P_1=G_1G_2'}</Tex>, three loops, and one pair of non-touching loops.</p>
      <div className="overflow-x-auto"><Tex display>{`\\Delta=${symTeX(m.Delta)}`}</Tex></div>
      <p className="text-ink-dim">Same denominator as the reduction. With random numbers for the blocks:</p>
      <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[12px]">
        <span className="text-ink-mute">{Object.entries(vals).map(([k, v]) => `${k.replace('_', '')}=${v}`).join('  ')}</span>
        <span>reduction <span className="text-au">{fmt(reduced(vals), 6)}</span></span>
        <span>Mason <span className="text-au">{fmt(viaMason, 6)}</span></span>
        <Btn tone="quiet" onClick={() => setVals(rnd())}>New numbers</Btn>
      </div>
    </div>
  );
}

function rnd() {
  const r = () => +(0.2 + Math.random() * 3).toFixed(2);
  return { G_1: r(), G_2: r(), H_1: r(), H_2: r(), H_3: r() };
}
