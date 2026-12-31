// The PMF lab. Check the two conditions for any function from the notes, draw it as a probability
// graph or a histogram, build events by clicking bars, and find unknown constants with a slider.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider, Readout, Btn, Icon } from '../../../kit/components/ui';
import { Plot } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { PMFS } from '../engine/data';
import { total, comb, fmtP } from '../engine/prob';
import { ACC, CY, CO, MI, Picker, Formula, pf, both } from './common';

interface ConstCase { label: string; tex: string; xs: number[]; g?: (x: number) => number; known?: (number | null)[]; ans: number; sym: string; infinite?: boolean; from: string; gsum?: number }
const CONST: Record<string, ConstCase> = {
  t2p2: { label: 'Tutorial 2 Q2: c(x + 1)', tex: 'f(x)=c(x+1),\\;x=0,1,2,3', xs: [0, 1, 2, 3], g: (x) => x + 1, ans: 1 / 10, sym: 'c', from: 'Tutorial Set 2 · PMF Q2' },
  t2p8a: { label: 'Tutorial 2 Q8(a): c(x² + 4)', tex: 'f(x)=c(x^2+4),\\;x=0,1,2,3', xs: [0, 1, 2, 3], g: (x) => x * x + 4, ans: 1 / 30, sym: 'c', from: 'Tutorial Set 2 · PMF Q8' },
  t2p8b: { label: 'Tutorial 2 Q8(b): c·C(2,x)·C(3,3−x)', tex: 'f(x)=c\\binom2x\\binom3{3-x},\\;x=0,1,2', xs: [0, 1, 2], g: (x) => comb(2, x) * comb(3, 3 - x), ans: 1 / 10, sym: 'c', from: 'Tutorial Set 2 · PMF Q8' },
  geo: { label: 'Try 1 · 2 and Tutorial 2 Q9: λ(1/3)^(z−1)', tex: 'f(z)=\\lambda\\left(\\tfrac13\\right)^{z-1},\\;z=1,2,\\dots', xs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], g: (z) => (1 / 3) ** (z - 1), ans: 2 / 3, sym: '\\lambda', infinite: true, gsum: 1.5, from: 'Slides · Try 1 · Tutorial 2 PMF Q9' },
  ex2: { label: 'Example 2: the missing k', tex: 'P(Y=y)=\\tfrac14,\\ k,\\ \\tfrac12,\\ \\tfrac18 \\;\\text{ for } y=1,2,3,4', xs: [1, 2, 3, 4], known: [0.25, null, 0.5, 0.125], ans: 1 / 8, sym: 'k', from: 'Slides · Example 2' },
};

const CHECK_KEYS = ['ex1a', 'ex1b', 'ex1c', 'try1a', 'try1b', 't2p3a', 't2p3b', 't2p3c', 't2p5a', 't2p5b', 't2p5c', 't2p5d', 't2p4', 't2p2', 'dice', 't2p7', 'defects'];

export function PmfLab({ arg = '' }: { arg?: string }) {
  const [a0, a1] = arg.split(':');
  const startMode = a0 === 'const' ? 'const' : 'check';
  const [mode, setMode] = useState<'check' | 'const'>(startMode);
  const [key, setKey] = useState(startMode === 'check' ? (PMFS[a1 && a0 === 'hist' ? a1 : a0] ? (a0 === 'hist' ? a1 : a0) : 'ex1b') : 'ex1b');
  const [ckey, setCkey] = useState(a0 === 'const' && CONST[a1] ? a1 : 't2p2');
  const [view, setView] = useState<'spike' | 'hist'>(a0 === 'hist' ? 'hist' : 'spike');
  return (
    <Panel
      title={mode === 'check' ? 'Is it a PMF? Check both conditions' : 'Find the constant that makes it a PMF'}
      sub={mode === 'check' ? 'Every probability must be ≥ 0, and together they must add to exactly 1.' : 'Slide the constant until the probabilities add to 1 — then see why the algebra gives the same answer.'}
      right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'check', label: 'Check' }, { v: 'const', label: 'Find the constant' }]} />}
      foot={mode === 'check'
        ? <Inline text="Click bars to build an event; its probability is the sum of the bars you picked. A **probability graph** draws each $f(x)$ as a spike; a **histogram** draws bars of width 1 so each bar's *area* is its probability (Tutorial Set 2, PMF Q2(b))." />
        : <Inline text="The constant scales every probability by the same factor, so the total scales too: if the bare values add to $S$, the constant must be $1/S$." />}
    >
      {mode === 'check' ? <Check k={key} setK={setKey} view={view} setView={setView} /> : <Const k={ckey} setK={setCkey} />}
    </Panel>
  );
}

function Check({ k, setK, view, setView }: { k: string; setK: (k: string) => void; view: 'spike' | 'hist'; setView: (v: 'spike' | 'hist') => void }) {
  const P = PMFS[k];
  const { xs, ps } = P.d;
  const [ev, setEv] = useState<Set<number>>(new Set());
  const neg = xs.filter((_, i) => ps[i] < -1e-12);
  const shownSum = total(P.d);
  // the infinite presets are geometric series that add to exactly 1
  const infSum = P.infinite ? 1 : shownSum;
  const ok = neg.length === 0 && Math.abs(infSum - 1) < 1e-9;
  const lo = Math.min(...ps, 0), hi = Math.max(...ps, 0.1);
  const pad = (Math.max(...xs) - Math.min(...xs)) * 0.08 + 0.8;
  const evP = ps.reduce((s, p, i) => s + (ev.has(xs[i]) ? p : 0), 0);
  const toggle = (x: number) => { const n = new Set(ev); if (n.has(x)) n.delete(x); else n.add(x); setEv(n); };
  const bw = view === 'hist' ? Math.min(1, minGap(xs)) * 0.98 : 0.07 * Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 4);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Picker value={k} onChange={(v) => { setK(v); setEv(new Set()); }} options={CHECK_KEYS.map((v) => ({ v, label: PMFS[v].label }))} />
        <Seg size="sm" value={view} onChange={setView} options={[{ v: 'spike', label: 'Probability graph' }, { v: 'hist', label: 'Histogram' }]} />
      </div>
      <Formula tex={P.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <Plot
            xr={[Math.min(...xs) - pad, Math.max(...xs) + pad]} yr={[Math.min(lo * 1.25, 0), hi * 1.25]} h={240}
            xticks={xs.length <= 14 ? xs.map((x) => ({ v: x, label: fmtX(x) })) : undefined} xl="x" yl="f(x)"
            bars={xs.map((x, i) => ({ x, y: ps[i], w: bw, color: ps[i] < 0 ? CO : ev.has(x) ? ACC : CY, opacity: 0.85, label: xs.length <= 9 ? pf(ps[i]) : undefined }))}
            dots={view === 'spike' ? xs.map((x, i) => ({ x, y: ps[i], r: 4.5, color: ps[i] < 0 ? CO : ev.has(x) ? ACC : CY })) : []}
            hlines={[{ v: 0, color: 'rgba(255,255,255,0.3)', dash: '' }]}
            onPointer={(x, _y, kind) => { if (kind === 'down') { const v = xs.reduce((b, c) => (Math.abs(c - x) < Math.abs(b - x) ? c : b), xs[0]); toggle(v); } }}
          />
          {P.infinite && <p className="mt-1 text-[12px] text-ink-mute">The values go on for ever; the first {xs.length} are drawn. Their partial sum is {fmtP(shownSum, 6)} and the full geometric series adds to exactly 1.</p>}
        </div>
        <div className="space-y-2">
          <div className={`rounded-lg border px-3 py-2 text-[13px] ${neg.length ? 'border-co/40 bg-co/[0.06]' : 'border-mi/35 bg-mi/[0.06]'}`}>
            <div className="text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Condition 1 · f(x) ≥ 0</div>
            {neg.length ? <span className="text-co">Fails: f({neg.map(fmtX).join('), f(')}) is negative.</span> : <span className="text-mi">Holds — no negative values.</span>}
          </div>
          <div className={`rounded-lg border px-3 py-2 text-[13px] ${Math.abs(infSum - 1) > 1e-9 ? 'border-co/40 bg-co/[0.06]' : 'border-mi/35 bg-mi/[0.06]'}`}>
            <div className="text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Condition 2 · Σ f(x) = 1</div>
            <div className="font-mono text-ink">Σ = {P.infinite ? '1 (geometric series)' : both(shownSum)}</div>
            <div className="mt-1 h-1.5 rounded-full bg-white/[0.07]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, (Math.min(shownSum, 2) / 2) * 100)}%`, background: Math.abs(infSum - 1) < 1e-9 ? MI : CO }} /></div>
            <div className="mt-0.5 flex justify-between font-mono text-[10px] text-ink-mute"><span>0</span><span>1</span><span>2</span></div>
          </div>
          <div className={`rounded-lg px-3 py-2 text-[13.5px] font-semibold ${ok ? 'bg-mi/15 text-mi' : 'bg-co/15 text-co'}`}>{ok ? 'Verdict: it is a PMF.' : neg.length && Math.abs(infSum - 1) < 1e-9 ? 'Verdict: not a PMF — it adds to 1 but has a negative value.' : 'Verdict: not a PMF.'}</div>
          <Readout label={ev.size ? `P(X ∈ {${[...ev].sort((a, b) => a - b).map(fmtX).join(', ')}})` : 'Event: click bars'} value={ev.size ? both(evP) : '—'} tone="ac" />
        </div>
      </div>
      {!P.infinite && xs.length <= 11 && (
        <div className="overflow-x-auto">
          <table className="mx-auto border-collapse font-mono text-[12.5px]">
            <tbody>
              <tr><th className="border border-white/10 px-2 py-1 text-ink-mute">x</th>{xs.map((x) => <td key={x} className="border border-white/10 px-2 py-1 text-center text-ink">{fmtX(x)}</td>)}<th className="border border-white/10 px-2 py-1 text-ink-mute">total</th></tr>
              <tr><th className="border border-white/10 px-2 py-1 text-ink-mute">f(x)</th>{ps.map((p, i) => <td key={i} className={`border border-white/10 px-2 py-1 text-center ${p < 0 ? 'text-co' : 'text-ink'}`}>{pf(p)}</td>)}<td className="border border-white/10 px-2 py-1 text-center text-accent">{pf(shownSum)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Const({ k, setK }: { k: string; setK: (k: string) => void }) {
  const C = CONST[k];
  const [c, setC] = useState(C.ans * 0.6);
  const vals = useMemo(() => C.xs.map((x, i) => (C.known ? C.known[i] : C.g!(x))), [C]);
  const ps = vals.map((v) => (v === null ? c : C.known ? v : c * v));
  const sum = C.infinite ? c * (C.gsum ?? 1) : ps.reduce((a, b) => a + b, 0);
  const near = Math.abs(sum - 1) < 0.005;
  const maxC = C.ans * 2.2;
  const gS = C.infinite ? C.gsum! : (vals.filter((v) => v !== null) as number[]).reduce((a, b) => a + b, 0);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Picker value={k} onChange={(v) => { setK(v); setC(CONST[v].ans * 0.6); }} options={Object.entries(CONST).map(([v, o]) => ({ v, label: o.label }))} />
        <Btn tone="quiet" onClick={() => setC(C.ans)}>{Icon.check}Solve it</Btn>
      </div>
      <Formula tex={C.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <Plot xr={[Math.min(...C.xs) - 0.8, Math.max(...C.xs) + 0.8]} yr={[0, Math.max(...ps, 0.3) * 1.25]} h={220} xticks={C.xs} xl="x" yl="f(x)"
            bars={C.xs.map((x, i) => ({ x, y: ps[i], w: 0.5, color: C.known && vals[i] === null ? ACC : CY, opacity: 0.85, label: C.xs.length <= 6 ? fmtP(ps[i], 3) : undefined }))} />
          <Slider label={<Tex>{C.sym}</Tex>} value={c} min={0} max={maxC} step={maxC / 500} onChange={setC} display={fmtP(c, 4)} />
        </div>
        <div className="space-y-2">
          <Readout label="Σ f(x)" value={`${fmtP(sum, 5)}${near ? '  ✓' : ''}`} tone={near ? 'mi' : 'co'} />
          <div className="rounded-lg border border-white/[0.07] bg-bg/50 px-3 py-2 text-[13px] leading-relaxed text-ink-dim">
            {C.known ? (
              <Inline text={`The known values add to $\\tfrac14+\\tfrac12+\\tfrac18=\\tfrac78$, so $k = 1-\\tfrac78 = \\tfrac18$.`} />
            ) : C.infinite ? (
              <Inline text={`Without $\\lambda$ the values form a geometric series $1+\\tfrac13+\\tfrac19+\\dots=\\dfrac{1}{1-1/3}=\\tfrac32$, so $\\lambda=\\tfrac23$.`} />
            ) : (
              <Inline text={`Without the constant the values add to $${C.xs.map((x) => fmtP(C.g!(x), 4)).join('+')}=${fmtP(gS, 6)}$, so ${'$'}${C.sym}=1/${fmtP(gS, 6)}=${pf(C.ans)}${'$'}.`} />
            )}
          </div>
          {near && <div className="rounded-lg bg-mi/15 px-3 py-2 text-[13px] font-semibold text-mi">The probabilities now add to 1: <Tex>{`${C.sym} = ${texFrac(C.ans)}`}</Tex></div>}
          <div className="text-[11.5px] text-ink-mute">{C.from}</div>
        </div>
      </div>
    </div>
  );
}

const fmtX = (x: number) => (Number.isInteger(x) ? String(x) : Math.abs(x - 2 / 3) < 1e-9 ? '2/3' : Math.abs(x - 0.5) < 1e-9 ? '1/2' : String(+x.toPrecision(4)));
function minGap(xs: number[]) { const s = [...xs].sort((a, b) => a - b); let g = Infinity; for (let i = 1; i < s.length; i++) g = Math.min(g, s[i] - s[i - 1]); return Number.isFinite(g) ? g : 1; }
const texFrac = (x: number) => { const f = pf(x); return f.includes('/') ? `\\tfrac{${f.split('/')[0]}}{${f.split('/')[1]}}` : f; };
