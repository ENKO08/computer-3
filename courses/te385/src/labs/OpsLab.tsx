import { Curve, curve, Plot, room } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Button, cx, Num, Panel, Seg, Select, Stat } from '../components/ui';
import { joinTerms, num, tex, texCoef } from '../lib/frac';
import { area, at, energy, type Pw, SHAPES, stepRamp, type StepRamp, support, tail, transform } from '../lib/pw';
import { useSaved } from '../lib/storage';

interface State {
  panel: 'transform' | 'build';
  shape: string;
  A: number;
  alpha: number;
  beta: number;
  terms: StepRamp[];
}

export function OpsLab() {
  const [s, set] = useSaved<State>('ops', { panel: 'transform', shape: 'house', A: 1, alpha: 2, beta: -4, terms: [{ kind: 'u', c: 1, d: 0 }, { kind: 'u', c: -1, d: 2 }] });
  const upd = (p: Partial<State>) => set((o) => ({ ...o, ...p }));
  return (
    <div className="grid gap-4">
      <Seg hideLabel label="What to do" value={s.panel} options={[{ value: 'transform', label: 'Shift, scale, flip' }, { value: 'build', label: 'Build from steps and ramps' }]} onChange={(panel) => upd({ panel })} />
      {s.panel === 'transform' ? <TransformPanel s={s} upd={upd} /> : <BuildPanel terms={s.terms} onChange={(terms) => upd({ terms })} />}
    </div>
  );
}

const inner = (alpha: number, beta: number) => `${texCoef(alpha)}t${beta ? `${beta > 0 ? '+' : '-'}${tex(Math.abs(beta))}` : ''}`;
const range = (p: Pw) => { const [a, b] = support(p); return `${num(a)} to ${num(b)}`; };

function TransformPanel({ s, upd }: { s: State; upd: (p: Partial<State>) => void }) {
  const base = (SHAPES[s.shape] ?? SHAPES.pulse1).s;
  const { A, alpha, beta } = s;
  const y = transform(base, A, alpha, beta);
  const flip = alpha < 0;
  const mag = Math.abs(alpha);
  const scaleWord = `${flip ? 'Flip' : ''}${flip && mag !== 1 ? ' and ' : ''}${mag > 1 ? `${flip ? 'compress' : 'Compress'} by ${num(mag)}` : mag < 1 ? `${flip ? 'expand' : 'Expand'} by ${num(1 / mag)}` : flip ? '' : 'No scaling'}`;
  const shiftWord = (d: number) => (d === 0 ? 'No shift' : d < 0 ? `Delay by ${num(-d)}` : `Advance by ${num(d)}`);
  const T = (a: number, b: number) => transform(base, 1, a, b);
  const routes: { name: string; good: boolean; steps: { word: string; tex: string; p: Pw }[] }[] = [
    { name: 'Shift first, then scale', good: true, steps: [{ word: shiftWord(beta), tex: `x(${inner(1, beta)})`, p: T(1, beta) }, { word: scaleWord, tex: `x(${inner(alpha, beta)})`, p: T(alpha, beta) }] },
    { name: 'Scale first, then shift', good: true, steps: [{ word: scaleWord, tex: `x(${inner(alpha, 0)})`, p: T(alpha, 0) }, { word: shiftWord(beta / alpha), tex: `x(${inner(alpha, beta)})`, p: T(alpha, beta) }] },
  ];
  // Scaling first and then shifting by beta itself gives x(alpha (t + beta)).
  const wrong = T(alpha, alpha * beta);
  if (beta !== 0 && alpha !== 1) routes.push({ name: 'The common mistake', good: false, steps: [{ word: scaleWord, tex: `x(${inner(alpha, 0)})`, p: T(alpha, 0) }, { word: `${shiftWord(beta)}, without dividing by ${num(alpha)}`, tex: `x(${inner(alpha, alpha * beta)})`, p: wrong }] });
  const all = [base, y];
  const lo = Math.min(-1, ...all.map((p) => support(p)[0])) - 0.5;
  const hi = Math.max(1, ...all.map((p) => support(p)[1])) + 0.5;
  const heights = all.flatMap((p) => p.flatMap((g) => [g.v0, g.v1]));
  return (
    <>
      <Panel>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1"><Select label={<>Signal <M>x(t)</M></>} value={s.shape} options={Object.entries(SHAPES).map(([value, v]) => ({ value, label: v.name }))} onChange={(shape) => upd({ shape })} /></div>
          <Num label={<>Amplitude <M>A</M></>} value={A} min={-5} max={5} onChange={(v) => upd({ A: v })} />
          <Num label={<>Scale <M>{'\\alpha'}</M></>} value={alpha} min={-5} max={5} step={0.5} onChange={(v) => { if (v !== 0) upd({ alpha: v }); else upd({ alpha: alpha > 0 ? -0.5 : 0.5 }); }} />
          <Num label={<>Shift <M>{'\\beta'}</M></>} value={beta} min={-12} max={12} onChange={(v) => upd({ beta: v })} />
        </div>
        <Line className="mt-4 text-lg">{`y(t)=${texCoef(A)}\\,x(${inner(alpha, beta)})`}</Line>
      </Panel>
      <Panel>
        <Plot x={[lo, hi]} y={room(heights)} height={250} xName="t (s)" label={`x runs from ${range(base)}. y runs from ${range(y)}.`} legend={[{ name: <M>x(t)</M>, tone: 'data' }, { name: <M>y(t)</M>, tone: 'ctrl' }]} hover={(t) => ({ x: t, head: `t = ${num(t, 3)}`, rows: [{ name: 'x(t)', value: num(at(base, t), 3), tone: 'data' }, { name: 'y(t)', value: num(at(y, t), 3), tone: 'ctrl' }] })}>
          {(f) => <><Curve d={curve(f, (t) => at(base, t))} tone="data" /><Curve d={curve(f, (t) => at(y, t))} tone="ctrl" width={2.75} /></>}
        </Plot>
        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 md:grid-cols-4">
          <Stat label="x is non-zero from" value={range(base)} tone="data" />
          <Stat label="y is non-zero from" value={range(y)} tone="ctrl" />
          <Stat label="Energy of y ÷ energy of x" value={num(energy(y) / energy(base))} note={<M>{'A^2/|\\alpha|'}</M>} />
          <Stat label="Area of y ÷ area of x" value={Math.abs(area(base)) < 1e-9 ? 'x has area 0' : num(area(y) / area(base))} note={<M>{'A/|\\alpha|'}</M>} />
        </div>
      </Panel>
      <Panel title="The quick way">
        <p>Put the whole argument between the old limits and solve for <M>t</M>:</p>
        <Line className="mt-1">{`${tex(support(base)[0])}\\le ${inner(alpha, beta)}\\le ${tex(support(base)[1])}\\quad\\Rightarrow\\quad ${tex(support(y)[0])}\\le t\\le ${tex(support(y)[1])}`}</Line>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-3">
        {routes.map((r) => (
          <Panel key={r.name} title={<span className={r.good ? 'text-ctrl' : 'text-alert'}>{r.name}</span>}>
            <ol className="grid gap-4">
              {r.steps.map((q, i) => <li key={i}><Mini word={q.word} tex_={q.tex} p={q.p} bad={!r.good && i === 1} /></li>)}
            </ol>
          </Panel>
        ))}
      </div>
    </>
  );
}

function Mini({ word, tex_, p, bad }: { word: string; tex_: string; p: Pw; bad: boolean }) {
  const [a, b] = support(p);
  const pad = Math.max(0.5, (b - a) * 0.4);
  return (
    <>
      <p className="font-semibold">{word}</p>
      <p className="flex flex-wrap justify-between gap-x-3 text-[15px]"><M>{tex_}</M><span className={cx('font-mono', bad ? 'text-alert' : 'text-mute')}>{num(a)} to {num(b)}</span></p>
      <Plot x={[Math.min(0, a) - pad, Math.max(0, b) + pad]} y={room(p.flatMap((g) => [g.v0, g.v1]))} height={110} xName="t" label={`${word}: non-zero from ${num(a)} to ${num(b)}`}>
        {(f) => <Curve d={curve(f, (t) => at(p, t))} tone={bad ? 'alert' : 'ctrl'} />}
      </Plot>
    </>
  );
}

function BuildPanel({ terms, onChange }: { terms: StepRamp[]; onChange: (t: StepRamp[]) => void }) {
  const change = (i: number, p: Partial<StepRamp>) => onChange(terms.map((t, j) => (j === i ? { ...t, ...p } : t)));
  const g = (t: number) => stepRamp(terms, t);
  const cuts = [...new Set(terms.map((t) => t.d))].sort((a, b) => a - b);
  const lo = Math.min(0, ...cuts) - 1;
  const hi = Math.max(3, ...cuts) + 2;
  const vals = Array.from({ length: 161 }, (_, i) => g(lo + ((hi - lo) * i) / 160));
  const end = tail(terms);
  const text = joinTerms(terms.filter((t) => t.c !== 0).map((t) => `${texCoef(t.c)}${t.kind}(${inner(1, -t.d)})`));
  const pieces = [-Infinity, ...cuts].map((from, i) => {
    const to = cuts[i] ?? Infinity;
    const on = terms.filter((t) => t.d <= from);
    const slope = on.filter((t) => t.kind === 'r').reduce((a, t) => a + t.c, 0);
    const level = on.reduce((a, t) => a + (t.kind === 'u' ? t.c : -t.c * t.d), 0);
    const f = joinTerms([...(slope ? [`${texCoef(slope)}t`] : []), ...(level || !slope ? [tex(level)] : [])]);
    return { f, range: from === -Infinity ? `t<${tex(to)}` : to === Infinity ? `t>${tex(from)}` : `${tex(from)}<t<${tex(to)}` };
  });
  return (
    <>
      <Panel title="Terms" aside={terms.length < 5 && <Button kind="quiet" onClick={() => onChange([...terms, { kind: 'u', c: 1, d: 1 }])}>Add a term</Button>}>
        <Line className="mb-4 text-lg">{`x(t)=${text}`}</Line>
        <div className="grid gap-3">
          {terms.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr] items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <Select label="Kind" value={t.kind} options={[{ value: 'u', label: 'step u' }, { value: 'r', label: 'ramp r' }]} onChange={(kind) => change(i, { kind })} />
              <Num label="Size" value={t.c} min={-9} max={9} onChange={(c) => change(i, { c })} />
              <Num label="Starts at" value={t.d} min={-5} max={9} onChange={(d) => change(i, { d })} />
              {terms.length > 1 && <Button kind="quiet" className="justify-self-start col-span-3 px-2 sm:col-span-1" onClick={() => onChange(terms.filter((_, j) => j !== i))}>Remove</Button>}
            </div>
          ))}
        </div>
      </Panel>
      <Panel>
        <Plot x={[lo, hi]} y={room(vals)} height={250} xName="t (s)" label="The sum of the steps and ramps" legend={[{ name: <M>x(t)</M>, tone: 'ctrl' }, { name: 'each term', tone: 'mute' }]} hover={(t) => ({ x: t, head: `t = ${num(t, 3)}`, rows: [{ name: 'x(t)', value: num(g(t), 3), tone: 'ctrl' }] })}>
          {(f) => (
            <>
              {terms.map((t, i) => <path key={i} d={curve(f, (u) => stepRamp([t], u))} fill="none" className="stroke-mute opacity-50" strokeWidth={1.25} />)}
              <Curve d={curve(f, g)} tone="ctrl" width={2.75} />
            </>
          )}
        </Plot>
      </Panel>
      <Panel title="Piece by piece">
        <ul className="grid gap-1.5">
          {pieces.map((p, i) => <li key={i} className="grid grid-cols-[9rem_1fr] gap-3"><M>{p.range}</M><M>{`x(t)=${p.f}`}</M></li>)}
        </ul>
        <p className={cx('mt-3', end.slope === 0 && end.level === 0 ? 'text-ctrl' : 'text-addr')}>
          {end.slope !== 0 ? `The slope never returns to 0. It stays at ${num(end.slope)} for ever.` : end.level !== 0 ? `The signal stays at ${num(end.level)} for ever.` : 'The signal returns to 0, so it has finite length.'}
        </p>
      </Panel>
    </>
  );
}
