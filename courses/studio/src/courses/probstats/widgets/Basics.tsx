// Probability basics on a Venn diagram (unions, intersections, complements, conditioning and
// independence), the "which distribution?" chooser, and the course's home-page animation.
import { useEffect, useState } from 'react';
import { Panel, Seg, Slider, Readout, Chip, Btn } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { PDFS } from '../engine/data';
import { ACC, CY, n4, both } from './common';

// ================================================================================================ Venn
type Region = 'union' | 'inter' | 'aonly' | 'acomp' | 'cond' | 'condB';
const REGIONS: { v: Region; label: string; tex: string }[] = [
  { v: 'union', label: 'A ∪ B', tex: 'P(A\\cup B)=P(A)+P(B)-P(A\\cap B)' },
  { v: 'inter', label: 'A ∩ B', tex: 'P(A\\cap B)' },
  { v: 'aonly', label: 'A only', tex: "P(A\\cap B')=P(A)-P(A\\cap B)" },
  { v: 'acomp', label: "A′", tex: "P(A')=1-P(A)" },
  { v: 'cond', label: 'A given B', tex: 'P(A\\mid B)=\\dfrac{P(A\\cap B)}{P(B)}' },
  { v: 'condB', label: 'B given A', tex: 'P(B\\mid A)=\\dfrac{P(A\\cap B)}{P(A)}' },
];

export function VennLab() {
  const [pa, setPa] = useState(0.45);
  const [pb, setPb] = useState(0.3);
  const [pab, setPab] = useState(0.12);
  const [reg, setReg] = useState<Region>('union');
  const lo = Math.max(0, pa + pb - 1), hi = Math.min(pa, pb);
  const ab = Math.max(lo, Math.min(hi, pab));
  const val: Record<Region, number> = { union: pa + pb - ab, inter: ab, aonly: pa - ab, acomp: 1 - pa, cond: pb > 0 ? ab / pb : NaN, condB: pa > 0 ? ab / pa : NaN };
  const indep = Math.abs(ab - pa * pb) < 0.005;
  // circle radii from areas; centre distance chosen so the lens area matches P(A ∩ B) (solved numerically)
  const W = 420, H = 260, scale = W * H * 0.62;
  const ra = Math.sqrt((pa * scale) / Math.PI), rb = Math.sqrt((pb * scale) / Math.PI);
  const lens = (d: number) => {
    if (d >= ra + rb) return 0;
    if (d <= Math.abs(ra - rb)) return Math.PI * Math.min(ra, rb) ** 2;
    const a1 = ra * ra * Math.acos((d * d + ra * ra - rb * rb) / (2 * d * ra));
    const a2 = rb * rb * Math.acos((d * d + rb * rb - ra * ra) / (2 * d * rb));
    const a3 = 0.5 * Math.sqrt((-d + ra + rb) * (d + ra - rb) * (d - ra + rb) * (d + ra + rb));
    return a1 + a2 - a3;
  };
  const target = ab * scale;
  let dlo = Math.abs(ra - rb), dhi = ra + rb;
  for (let i = 0; i < 50; i++) { const m = (dlo + dhi) / 2; if (lens(m) > target) dlo = m; else dhi = m; }
  const d = (dlo + dhi) / 2;
  const cx = W / 2, cy = H / 2;
  const ax = cx - d / 2 - (ra - rb) * 0.25, bx = ax + d;
  const dimOutside = reg === 'cond' ? 'B' : reg === 'condB' ? 'A' : null;
  const fillA = reg === 'union' || reg === 'aonly' || reg === 'condB';
  const fillB = reg === 'union' || reg === 'cond';
  const fillAB = reg === 'inter' || reg === 'cond' || reg === 'condB';
  const sel = REGIONS.find((r) => r.v === reg)!;
  return (
    <Panel
      title="Events as regions: unions, intersections and conditioning"
      sub="Areas are probabilities; the rectangle is the whole sample space S, with area 1."
      foot={<Inline text={'Conditioning on $B$ shrinks the world to $B$: the dimmed part is ruled out, and $P(A\\mid B)$ is the share of $B$ that is also in $A$. If that share equals $P(A)$, learning $B$ told you nothing — $A$ and $B$ are **independent**, and $P(A\\cap B)=P(A)P(B)$.'} />}
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 space-y-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="Venn diagram">
            <defs>
              <clipPath id="vA"><circle cx={ax} cy={cy} r={ra} /></clipPath>
              <clipPath id="vB"><circle cx={bx} cy={cy} r={rb} /></clipPath>
              <mask id="notB"><rect width={W} height={H} fill="white" /><circle cx={bx} cy={cy} r={rb} fill="black" /></mask>
              <mask id="notA"><rect width={W} height={H} fill="white" /><circle cx={ax} cy={cy} r={ra} fill="black" /></mask>
            </defs>
            <rect x={2} y={2} width={W - 4} height={H - 4} rx={10} fill={reg === 'acomp' ? 'rgb(var(--accent) / 0.35)' : 'rgb(var(--t-raise))'} stroke="rgb(var(--t-ink) / 0.15)" />
            {reg === 'acomp' && <circle cx={ax} cy={cy} r={ra} fill="rgb(var(--t-raise))" />}
            {fillA && <circle cx={ax} cy={cy} r={ra} fill={ACC} opacity={0.38} mask={reg === 'aonly' ? 'url(#notB)' : undefined} />}
            {fillB && <circle cx={bx} cy={cy} r={rb} fill={reg === 'cond' ? CY : ACC} opacity={reg === 'cond' ? 0.2 : 0.38} mask={reg === 'union' ? 'url(#notA)' : undefined} />}
            {reg === 'condB' && <circle cx={ax} cy={cy} r={ra} fill={CY} opacity={0.2} />}
            {fillAB && <g clipPath="url(#vA)"><circle cx={bx} cy={cy} r={rb} fill={ACC} opacity={0.8} /></g>}
            {dimOutside && <rect x={2} y={2} width={W - 4} height={H - 4} rx={10} fill="rgb(var(--t-bg))" opacity={0.72} mask={dimOutside === 'B' ? 'url(#notB)' : 'url(#notA)'} />}
            <circle cx={ax} cy={cy} r={ra} fill="none" stroke="rgb(var(--t-ink))" strokeWidth={1.6} />
            <circle cx={bx} cy={cy} r={rb} fill="none" stroke={CY} strokeWidth={1.6} />
            <text x={ax - ra * 0.55} y={cy - ra * 0.55} fontSize="16" fill="rgb(var(--t-ink))" fontWeight={600}>A</text>
            <text className="dark:fill-ink" x={bx + rb * 0.45} y={cy - rb * 0.55} fontSize="16" fill="rgb(var(--t-navy))" fontWeight={600}>B</text>
            <text x={14} y={22} fontSize="13" fill="rgb(var(--t-mute))">S</text>
          </svg>
          <div className="flex flex-wrap gap-1.5">{REGIONS.map((r) => <Chip key={r.v} on={reg === r.v} onClick={() => setReg(r.v)}>{r.label}</Chip>)}</div>
        </div>
        <div className="space-y-2">
          <Slider label="P(A)" value={pa} min={0.05} max={0.9} step={0.01} onChange={setPa} display={n4(pa)} />
          <Slider label="P(B)" value={pb} min={0.05} max={0.9} step={0.01} onChange={setPb} display={n4(pb)} accent="cy" />
          <Slider label="P(A∩B)" value={ab} min={lo} max={hi} step={0.005} onChange={setPab} display={n4(ab)} accent="mi" />
          <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[12.5px]"><Tex>{sel.tex}</Tex></div>
          <Readout label={sel.label} value={Number.isFinite(val[reg]) ? both(val[reg]) : '—'} tone="ac" />
          <div className={`rounded-lg px-3 py-2 text-[12.5px] ${indep ? 'bg-mi/[0.12] text-mi' : 'bg-ink/[0.04] text-ink-dim'}`}>
            P(A)P(B) = {n4(pa * pb)} {indep ? '= P(A ∩ B): independent.' : `≠ P(A ∩ B) = ${n4(ab)}: dependent.`}
          </div>
          <Btn tone="quiet" onClick={() => setPab(pa * pb)}>Make them independent</Btn>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ chooser
type Dist = 'bernoulli' | 'uniform' | 'binomial' | 'multinomial' | 'hyper' | 'geometric' | 'negbin' | 'poisson' | 'continuous';
const DISTS: Record<Dist, { name: string; pmf: string; mean: string }> = {
  bernoulli: { name: 'Bernoulli', pmf: 'P(X=1)=p,\\;P(X=0)=1-p', mean: 'E=p,\\;\\operatorname{Var}=p(1-p)' },
  uniform: { name: 'Discrete uniform', pmf: 'P(X=x)=\\tfrac1k \\text{ for each of } k \\text{ values}', mean: 'E=\\tfrac{a+b}2,\\;\\operatorname{Var}=\\tfrac{k^2-1}{12}' },
  binomial: { name: 'Binomial', pmf: '\\binom nx p^x(1-p)^{n-x}', mean: 'E=np,\\;\\operatorname{Var}=np(1-p)' },
  multinomial: { name: 'Multinomial', pmf: '\\dfrac{n!}{y_1!\\cdots y_k!}p_1^{y_1}\\cdots p_k^{y_k}', mean: 'E(Y_i)=np_i,\\;\\operatorname{Var}(Y_i)=np_i(1-p_i)' },
  hyper: { name: 'Hypergeometric', pmf: '\\dfrac{\\binom Kx\\binom{N-K}{n-x}}{\\binom Nn}', mean: 'E=\\tfrac{nK}N,\\;\\operatorname{Var}=n\\tfrac KN\\left(1-\\tfrac KN\\right)\\tfrac{N-n}{N-1}' },
  geometric: { name: 'Geometric', pmf: 'p(1-p)^{x-1},\\;x=1,2,\\dots', mean: 'E=\\tfrac1p,\\;\\operatorname{Var}=\\tfrac{1-p}{p^2}' },
  negbin: { name: 'Negative binomial', pmf: '\\binom{x-1}{k-1}p^k(1-p)^{x-k}', mean: 'E=\\tfrac kp,\\;\\operatorname{Var}=\\tfrac{k(1-p)}{p^2}' },
  poisson: { name: 'Poisson', pmf: '\\dfrac{\\mu^xe^{-\\mu}}{x!},\\;x=0,1,\\dots', mean: 'E=\\operatorname{Var}=\\mu' },
  continuous: { name: 'Not a count: use a density', pmf: 'P(a<X<b)=\\int_a^b f(x)\\,dx', mean: 'E=\\int xf(x)\\,dx' },
};
interface Scenario { t: string; d: Dist; path: boolean[]; params: string; from: string }
// path answers, in order: count? · fixed n trials? · without replacement? · >2 outcomes? · until a success? · steady rate? · equally likely?
const SCEN: Scenario[] = [
  { t: 'Four fair coins are flipped; X = number of heads.', d: 'binomial', path: [true, true, false, false], params: 'n = 4, p = 1/2', from: 'Discrete slides' },
  { t: 'A machine makes defectives 10% of the time; X = defectives among 3.', d: 'binomial', path: [true, true, false, false], params: 'n = 3, p = 0.1', from: 'Discrete slides' },
  { t: 'A dealer has 30 cars, 10 compact; X = compacts among the next 5 sold.', d: 'hyper', path: [true, true, true], params: 'N = 30, K = 10, n = 5', from: 'Discrete slides' },
  { t: '10 items, each defect-free, type X or type Y (60/30/10 %).', d: 'multinomial', path: [true, true, false, true], params: 'n = 10, p = (0.6, 0.3, 0.1)', from: 'Discrete slides' },
  { t: 'Items are drawn until a defective (10 %) is found; X = draws.', d: 'geometric', path: [true, false, true], params: 'p = 0.1', from: 'Discrete slides' },
  { t: 'A die is thrown until a 6 appears; X = throws.', d: 'geometric', path: [true, false, true], params: 'p = 1/6', from: 'Discrete slides' },
  { t: 'Wells strike oil with probability 0.3; X = the well that gives the 4th strike.', d: 'negbin', path: [true, false, true], params: 'k = 4, p = 0.3', from: 'Discrete slides' },
  { t: 'Power surges average one per 12 hours; X = surges in a day.', d: 'poisson', path: [true, false, false, true], params: 'μ = 2', from: 'Discrete slides' },
  { t: '9 000 tax forms, error rate 1 in 1 000; X = forms with an error.', d: 'poisson', path: [true, true, false, false], params: 'binomial n = 9000, p = 0.001 ≈ Poisson μ = 9', from: 'Discrete slides' },
  { t: 'A fair die is tossed once; W = 1 if a 2 shows, else 0.', d: 'bernoulli', path: [true, true, false, false], params: 'p = 1/6', from: 'Discrete slides' },
  { t: 'X is a random digit 0, 1, …, 9, each equally likely.', d: 'uniform', path: [true, false, false, false, true], params: 'k = 10 values', from: 'Discrete slides' },
  { t: 'X = the daily rainfall in inches.', d: 'continuous', path: [false], params: 'a density f(x)', from: 'Tutorial Set 2' },
];
const QS = ['Is X a count (0, 1, 2, …)?', 'A fixed number n of trials, counting outcomes?', 'Drawn without replacement from a small group?', 'More than two kinds of outcome?', 'Counting trials until a success?', 'Events at a steady rate in time or space?', 'All values equally likely?'];
/** which questions a scenario's path visits, in the flowchart's order */
function visits(path: boolean[]): number[] {
  if (!path[0]) return [0];
  if (path[1]) return path[2] ? [0, 1, 2] : [0, 1, 2, 3];
  // not a fixed n: until a success? → steady rate? → equally likely?
  if (path[2]) return [0, 1, 4];
  if (path[3]) return [0, 1, 4, 5];
  return [0, 1, 4, 5, 6];
}
function answers(path: boolean[]): boolean[] {
  if (!path[0]) return [false];
  if (path[1]) return path[2] ? [true, true, true] : [true, true, false, !!path[3]];
  if (path[2]) return [true, false, true];
  if (path[3]) return [true, false, false, true];
  return [true, false, false, false, true];
}

export function Chooser() {
  const [i, setI] = useState(0);
  const [quiz, setQuiz] = useState(true);
  const [guess, setGuess] = useState<Dist | null>(null);
  const S = SCEN[i];
  const vis = visits(S.path), ans = answers(S.path);
  const reveal = !quiz || guess !== null;
  const opts: Dist[] = ['bernoulli', 'uniform', 'binomial', 'multinomial', 'hyper', 'geometric', 'negbin', 'poisson', 'continuous'];
  return (
    <Panel
      title="Which distribution? A decision path"
      sub="Every scenario from the discrete-distributions slides, sorted by asking the same few questions."
      right={<Seg size="sm" value={quiz ? 'q' : 's'} onChange={(v) => { setQuiz(v === 'q'); setGuess(null); }} options={[{ v: 'q', label: 'Quiz me' }, { v: 's', label: 'Show me' }]} />}
      foot={<Inline text="The questions, in order: *count or measurement?* → *fixed number of trials?* → *with or without replacement?* → *two outcomes or more?* — or, without a fixed $n$, *waiting for a success?* → *events at a rate?* Binomial with huge $n$ and tiny $p$ is computed as a Poisson." />}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-1.5">
          {SCEN.map((s, j) => (
            <button key={j} onClick={() => { setI(j); setGuess(null); }} className={`block w-full rounded-lg border px-3 py-1.5 text-left text-[13px] leading-snug transition-colors ${j === i ? 'border-accent/60 bg-accent/[0.08] text-ink' : 'border-ink/[0.07] text-ink-dim hover:border-ink/20'}`}>{s.t}</button>
          ))}
        </div>
        <div className="space-y-3">
          <div className="rounded-xl border border-ink/[0.08] bg-bg/50 p-3">
            {QS.map((q, j) => {
              const at = vis.indexOf(j);
              const on = at >= 0 && reveal;
              return (
                <div key={j} className={`flex items-center justify-between gap-2 border-l-2 py-1 pl-3 text-[13px] ${on ? 'border-accent text-ink' : 'border-ink/10 text-ink-mute'}`}>
                  <span>{q}</span>
                  {on && <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${ans[at] ? 'bg-mi/15 text-mi' : 'bg-co/15 text-co'}`}>{ans[at] ? 'yes' : 'no'}</span>}
                </div>
              );
            })}
          </div>
          {quiz && guess === null && (
            <div className="flex flex-wrap gap-1.5">{opts.map((o) => <Chip key={o} on={false} onClick={() => setGuess(o)}>{DISTS[o].name}</Chip>)}</div>
          )}
          {reveal && (
            <div className={`rounded-xl border p-3 ${guess && guess !== S.d ? 'border-co/40 bg-co/[0.05]' : 'border-mi/35 bg-mi/[0.05]'}`}>
              {guess && <div className={`mb-1 text-[12.5px] font-semibold ${guess === S.d ? 'text-mi' : 'text-co'}`}>{guess === S.d ? 'Right.' : `Not ${DISTS[guess].name} — follow the path above.`}</div>}
              <div className="text-[15px] font-semibold text-accent">{DISTS[S.d].name}{S.d === 'poisson' && S.path[1] ? ' (approximating a binomial)' : ''}</div>
              <div className="text-[12.5px] text-ink-dim">{S.params}</div>
              <div className="mt-1 overflow-x-auto text-[13.5px]"><Tex>{DISTS[S.d].pmf}</Tex></div>
              <div className="overflow-x-auto text-[12.5px] text-ink-dim"><Tex>{DISTS[S.d].mean}</Tex></div>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ hero
export function PsHero() {
  const d = PDFS.rain;
  const [x, setX] = useState(1.25);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let t = 0;
    const id = setInterval(() => { t += 0.018; const u = (Math.sin(t - Math.PI / 2) + 1) / 2; setX(0.02 + u * 1.96); }, 40);
    return () => clearInterval(id);
  }, []);
  const F = d.F!;
  return (
    <div className="rounded-2xl border border-ink/[0.08] bg-bg-panel p-3 backdrop-blur">
      <div className="mb-1 flex items-center justify-between px-1 text-[12.5px] text-ink-mute">
        <span>Daily rainfall · area = probability</span>
        <span className="font-mono normal-case tracking-normal text-accent">P(X ≤ {x.toFixed(2)}) = {F(x).toFixed(3)}</span>
      </div>
      <Plot xr={[-0.1, 2.1]} yr={[0, 0.85]} h={150} w={520} yl="f(x)" xstep={0.5} ystep={0.25}
        areas={[{ pts: sample(d.f, 0, x, 120), color: ACC, opacity: 0.45 }]}
        series={[{ pts: sample(d.f, -0.1, 2.1, 200), color: 'rgb(var(--t-ink))', width: 2 }]} vlines={[{ v: x, color: CY }]} />
      <Plot xr={[-0.1, 2.1]} yr={[0, 1.08]} h={130} w={520} yl="F(x)" xl="inches of rain" xstep={0.5} yticks={[0, 0.5, 1]}
        series={[{ pts: sample(F, -0.1, 2.1, 200), color: 'rgb(var(--t-ink) / 0.18)', width: 1.5 }, { pts: sample(F, -0.1, x, 160), color: ACC, width: 2.6 }]}
        dots={[{ x, y: F(x), r: 5, color: CY }]} hlines={[{ v: F(x), color: CY }]} />
    </div>
  );
}
