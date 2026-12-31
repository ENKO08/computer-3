// A random variable is a rule that turns outcomes into numbers. Two views of that idea:
// the 36 outcomes of two dice with a rule you choose (and a simulation that converges to the PMF),
// and a small sample space whose outcomes are wired to values, as in Tutorial Set 2 PMF Q7.
import { useMemo, useState } from 'react';
import { Panel, Seg, Btn, Readout, Chip, Icon } from '../../../kit/components/ui';
import { Plot } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { rng, fmtP } from '../engine/prob';
import { ACC, CY, DIM, REL, Rel, Legend, pf } from './common';

type Rule = 'sum' | 'max' | 'diff' | 'sixes';
const RULES: Record<Rule, { label: string; f: (a: number, b: number) => number; tex: string }> = {
  sum: { label: 'Sum', f: (a, b) => a + b, tex: 'X = \\text{first} + \\text{second}' },
  max: { label: 'Larger', f: (a, b) => Math.max(a, b), tex: 'X = \\max(\\text{first},\\text{second})' },
  diff: { label: 'Difference', f: (a, b) => Math.abs(a - b), tex: 'X = |\\text{first}-\\text{second}|' },
  sixes: { label: 'Number of 6s', f: (a, b) => (a === 6 ? 1 : 0) + (b === 6 ? 1 : 0), tex: 'X = \\text{number of sixes}' },
};

export function SampleSpace({ arg = '' }: { arg?: string }) {
  const [rule, setRule] = useState<Rule>((arg as Rule) in RULES ? (arg as Rule) : 'sum');
  const [rel, setRel] = useState<Rel>('eq');
  const R = RULES[rule];
  const values = useMemo(() => [...new Set(Array.from({ length: 36 }, (_, i) => R.f(Math.floor(i / 6) + 1, (i % 6) + 1)))].sort((a, b) => a - b), [rule]); // eslint-disable-line react-hooks/exhaustive-deps
  const [k, setK] = useState(rule === 'sum' ? 7 : values[Math.floor(values.length / 2)]);
  const kk = values.includes(k) ? k : values[Math.floor(values.length / 2)];
  const count = (pred: (x: number) => boolean) => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (pred(R.f(a, b))) c++; return c; };
  const pmfC = values.map((v) => count((x) => x === v));
  const hit = (x: number) => REL[rel].f(x, kk);
  const nHit = count(hit);

  // simulation: rolls are replayed from a seed so the picture is the same each visit
  const [rolls, setRolls] = useState<[number, number][]>([]);
  const [seed, setSeed] = useState(7);
  const roll = (n: number) => {
    const g = rng(seed * 7919 + rolls.length);
    const add: [number, number][] = Array.from({ length: n }, () => [1 + Math.floor(g() * 6), 1 + Math.floor(g() * 6)]);
    setRolls((r) => [...r, ...add].slice(-20000));
  };
  const freq = values.map((v) => rolls.filter(([a, b]) => R.f(a, b) === v).length / Math.max(1, rolls.length));
  const last = rolls[rolls.length - 1];
  const maxP = Math.max(...pmfC) / 36;
  const pick = (r: Rule) => { setRule(r); const vs = [...new Set(Array.from({ length: 36 }, (_, i) => RULES[r].f(Math.floor(i / 6) + 1, (i % 6) + 1)))].sort((a, b) => a - b); setK(r === 'sum' ? 7 : vs[Math.floor(vs.length / 2)]); };

  return (
    <Panel
      title="Two dice: outcomes become numbers"
      sub="Pick a rule X. Each of the 36 equally likely outcomes gets a number; the PMF counts them."
      right={<Seg size="sm" value={rule} onChange={pick} options={(Object.keys(RULES) as Rule[]).map((r) => ({ v: r, label: RULES[r].label }))} />}
      foot={<Inline text={`Click a bar or a value to light up the outcomes behind it. **Roll** to watch the observed frequencies (bars) settle onto the exact PMF (dots) — the long-run meaning of probability.`} />}
    >
      <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <div className="mb-1 text-center text-[11px] text-ink-mute">second die →</div>
          <div className="flex gap-1">
            <div className="flex w-4 items-center justify-center"><span className="-rotate-90 whitespace-nowrap text-[11px] text-ink-mute">first die</span></div>
            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 36 }, (_, i) => {
                const a = Math.floor(i / 6) + 1, b = (i % 6) + 1;
                const x = R.f(a, b);
                const on = hit(x);
                const isLast = last && last[0] === a && last[1] === b;
                return (
                  <button key={i} onClick={() => { setK(x); setRel('eq'); }} title={`(${a}, ${b}) → X = ${x}`}
                    className={`flex h-9 w-9 flex-col items-center justify-center rounded-md border font-mono text-[12px] transition-colors sm:h-10 sm:w-10 ${on ? 'border-accent/70 bg-accent/20 text-accent' : 'border-ink/10 bg-ink/[0.03] text-ink-dim hover:border-ink/25'} ${isLast ? 'ring-2 ring-cy/80' : ''}`}>
                    <span className="text-[9px] leading-none text-ink-mute dark:text-ink">{a},{b}</span>
                    <span className="leading-tight">{x}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-mute">
            <span>Event: X</span>
            <Seg size="sm" value={rel} onChange={setRel} options={(['eq', 'lt', 'le', 'gt', 'ge'] as Rel[]).map((r) => ({ v: r, label: REL[r].s }))} />
            <select value={kk} onChange={(e) => setK(Number(e.target.value))} className="rounded-md border border-ink/[0.12] bg-bg px-1.5 py-0.5 font-mono text-[12.5px] text-ink">
              {values.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <Readout label={`P(X ${REL[rel].s} ${kk})`} value={`${nHit}/36 = ${pf(nHit / 36)}`} tone="ac" />
            <Readout label="rolls" value={rolls.length} />
            <Readout label="last roll" value={last ? `(${last[0]}, ${last[1]}) → ${R.f(last[0], last[1])}` : '—'} tone="cy" />
          </div>
          <Plot
            xr={[values[0] - 0.8, values[values.length - 1] + 0.8]} yr={[0, Math.max(maxP, ...freq) * 1.18]} h={220}
            xticks={values} ystep={maxP > 0.3 ? 0.1 : 0.05} xl="value of X" yl="probability"
            bars={values.map((v, i) => ({ x: v, y: rolls.length ? freq[i] : pmfC[i] / 36, w: 0.62, color: hit(v) ? ACC : rolls.length ? CY : 'rgb(var(--t-ink) / 0.28)', opacity: rolls.length ? 0.55 : 0.85, label: rolls.length ? undefined : `${pmfC[i]}/36` }))}
            dots={rolls.length ? values.map((v, i) => ({ x: v, y: pmfC[i] / 36, r: 4, color: hit(v) ? ACC : 'rgb(var(--t-ink))' })) : []}
            onPointer={(x, _y, kind) => { if (kind === 'down') { const v = values.reduce((b, c) => (Math.abs(c - x) < Math.abs(b - x) ? c : b), values[0]); setK(v); setRel('eq'); } }}
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <Btn tone="primary" onClick={() => roll(1)}>{Icon.play}Roll once</Btn>
            <Btn onClick={() => roll(100)}>Roll 100</Btn>
            <Btn onClick={() => roll(1000)}>Roll 1000</Btn>
            {rolls.length > 0 && <Btn tone="quiet" onClick={() => { setRolls([]); setSeed((s) => s + 1); }}>{Icon.reset}Clear</Btn>}
            <span className="ml-auto"><Legend items={rolls.length ? [{ c: CY, label: 'observed share', box: true }, { c: 'rgb(var(--t-ink))', label: 'exact PMF (dot)' }] : [{ c: 'rgb(var(--t-ink) / 0.28)', label: 'exact PMF', box: true }, { c: ACC, label: 'in the event', box: true }]} /></span>
          </div>
          {rolls.length > 0 && <p className="text-[12px] text-ink-mute">Observed share of the event: <span className="font-mono text-ink">{fmtP(rolls.filter(([a, b]) => hit(R.f(a, b))).length / rolls.length)}</span> against the exact {pf(nHit / 36)}.</p>}
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
interface MapCase { title: string; sub: string; outcomes: string[]; value: (o: string) => number; note: string }
const MAPS: Record<string, MapCase> = {
  letters: {
    title: 'Outcomes a … f wired to values',
    sub: 'Tutorial Set 2, PMF Q7: six equally likely outcomes, and the rule X from the table.',
    outcomes: ['a', 'b', 'c', 'd', 'e', 'f'],
    value: (o) => ({ a: 0, b: 0, c: 1.5, d: 1.5, e: 2, f: 3 } as Record<string, number>)[o],
    note: 'Two outcomes land on 0 and two on 1.5, so those values get probability 2/6 each.',
  },
  coins: {
    title: 'Three coin tosses → number of heads',
    sub: 'Eight equally likely outcomes; X counts the heads.',
    outcomes: ['HHH', 'HHT', 'HTH', 'THH', 'HTT', 'THT', 'TTH', 'TTT'],
    value: (o) => o.split('').filter((c) => c === 'H').length,
    note: 'Three different outcomes give exactly one head — that is where the 3 in 1, 3, 3, 1 comes from.',
  },
};

export function RvMap({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(MAPS[arg] ? arg : 'letters');
  const M = MAPS[key];
  const vals = [...new Set(M.outcomes.map(M.value))].sort((a, b) => a - b);
  const [sel, setSel] = useState<number | null>(null);
  // outcomes listed in order of their value, so the wires don't cross
  const outs = [...M.outcomes].sort((a, b) => M.value(a) - M.value(b));
  const n = outs.length;
  const W = 600, rowH = 30, H = Math.max(n, vals.length) * rowH + 44;
  const oy = (i: number) => 36 + i * ((H - 54) / Math.max(1, n - 1));
  const vy = (j: number) => 36 + j * ((H - 54) / Math.max(1, vals.length - 1));
  return (
    <Panel
      title={M.title}
      sub={M.sub}
      right={<Seg size="sm" value={key} onChange={(k) => { setKey(k); setSel(null); }} options={[{ v: 'letters', label: 'a … f' }, { v: 'coins', label: '3 coins' }]} />}
      foot={<Inline text={`${M.note} Click a value to see which outcomes it collects.`} />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="outcomes mapped to values">
        <text x={70} y={12} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">OUTCOME</text>
        <text x={300} y={12} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">THE RULE X</text>
        <text x={460} y={12} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">VALUE</text>
        <text x={555} y={12} fontSize="10.5" fill="rgb(var(--t-mute))" textAnchor="middle" letterSpacing="1.2">P(X = x)</text>
        {outs.map((o, i) => {
          const v = M.value(o), j = vals.indexOf(v);
          const on = sel === null || sel === v;
          return (
            <g key={o} opacity={on ? 1 : 0.25}>
              <rect x={40} y={oy(i) - 11} width={60} height={22} rx={6} fill="rgb(var(--t-raise))" stroke={sel === v ? ACC : 'rgb(var(--t-ink) / 0.15)'} />
              <text x={70} y={oy(i) + 4} fontSize="12.5" fill="rgb(var(--t-ink))" textAnchor="middle" fontFamily="JetBrains Mono, monospace">{o}</text>
              <path d={`M100,${oy(i)} C260,${oy(i)} 300,${vy(j)} 432,${vy(j)}`} fill="none" stroke={sel === v ? ACC : DIM} strokeWidth={sel === v ? 2 : 1.2} />
            </g>
          );
        })}
        {vals.map((v, j) => {
          const c = M.outcomes.filter((o) => M.value(o) === v).length;
          return (
            <g key={v} onClick={() => setSel(sel === v ? null : v)} style={{ cursor: 'pointer' }}>
              <circle cx={446} cy={vy(j)} r={14} fill={sel === v ? 'rgb(var(--accent) / 0.2)' : 'rgb(var(--t-raise))'} stroke={sel === v ? ACC : CY} />
              <text x={446} y={vy(j) + 4} fontSize="12" fill="rgb(var(--t-ink))" textAnchor="middle" fontFamily="JetBrains Mono, monospace">{v}</text>
              <rect x={490} y={vy(j) - 7} width={(c / n) * 160} height={14} rx={3} fill={sel === v ? ACC : CY} opacity={0.75} />
              <text x={496 + (c / n) * 160} y={vy(j) + 4} fontSize="11.5" fill="rgb(var(--t-ink))" fontFamily="JetBrains Mono, monospace">{c}/{n}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {vals.map((v) => <Chip key={v} on={sel === v} onClick={() => setSel(sel === v ? null : v)}>{`X = ${v}: ${pf(M.outcomes.filter((o) => M.value(o) === v).length / n)}`}</Chip>)}
      </div>
    </Panel>
  );
}
