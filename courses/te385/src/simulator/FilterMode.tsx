import { FilterDiagram } from '../components/FilterDiagram';
import { intTicks, Plot, room, Stems } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Button, cx, Num, Panel, Seg, SeqInput, Transport } from '../components/ui';
import type { FilterInput } from '../data/types';
import { joinTerms, num, tex, texCoef } from '../lib/frac';
import { roots } from '../lib/pz';
import { type Filter, runFilter, type Seq, val } from '../lib/seq';
import { useStepper } from '../lib/useStepper';

const COUNT = 12;
const PRESETS: { name: string; f: Filter }[] = [
  { name: 'As slide 24', f: { a: [0.5, 0], b: [1, 0, 0] } },
  { name: 'As slide 26', f: { a: [1, -0.5], b: [1, 0, 0] } },
  { name: 'Slide 32', f: { a: [2, 0], b: [1, 3, 0] } },
];

export function filterTex(f: Filter): { eq: string; H: string } {
  const [a1, a2] = f.a;
  const side = (cs: [number, string][]) => joinTerms(cs.filter(([c]) => c !== 0).map(([c, v]) => (v === '' ? tex(c) : `${texCoef(c)}${v}`)));
  return {
    eq: `${side([[1, 'y[n]'], [-a1, 'y[n-1]'], [-a2, 'y[n-2]']])}=${side([[f.b[0], 'x[n]'], [f.b[1], 'x[n-1]'], [f.b[2], 'x[n-2]']])}`,
    H: `H(z)=\\dfrac{${side([[f.b[0], ''], [f.b[1], 'z^{-1}'], [f.b[2], 'z^{-2}']])}}{${side([[1, ''], [-a1, 'z^{-1}'], [-a2, 'z^{-2}']])}}`,
  };
}

/** Lecture 7 block diagrams, one sample at a time: input summer, output summer, then the delays shift. */
export function FilterMode({ filter, input, custom, onChange }: { filter: Filter; input: FilterInput; custom: Seq; onChange: (p: { filter?: Filter; input?: FilterInput; custom?: Seq }) => void }) {
  const x = (n: number) => (input === 'impulse' ? (n === 0 ? 1 : 0) : input === 'step' ? 1 : val(custom, n));
  const run = runFilter(filter, x, COUNT);
  const st = useStepper(COUNT * 3 - 1, JSON.stringify([filter, input, custom]), 1300);
  const n = Math.floor(st.pos / 3);
  const phase = st.pos % 3;
  const cur = run[n];
  const { eq, H } = filterTex(filter);
  const setA = (i: 0 | 1, v: number) => onChange({ filter: { ...filter, a: filter.a.map((o, j) => (j === i ? v : o)) as Filter['a'] } });
  const setB = (i: 0 | 1 | 2, v: number) => onChange({ filter: { ...filter, b: filter.b.map((o, j) => (j === i ? v : o)) as Filter['b'] } });
  const poles = filter.a.every((v) => v === 0) ? [] : roots([-filter.a[1], -filter.a[0], 1]).filter((p) => p.re !== 0 || p.im !== 0);
  const radius = Math.max(0, ...poles.map((p) => Math.hypot(p.re, p.im)));
  const order = filter.a[1] !== 0 || filter.b[2] !== 0 ? 2 : filter.a[0] !== 0 || filter.b[1] !== 0 ? 1 : 0;
  const P = (v: number) => (v < 0 ? `(${tex(v)})` : tex(v));
  const sum = (parts: [number, number][]) => parts.filter(([k]) => k !== 0).map(([k, v]) => (k === 1 ? P(v) : `${P(k)}\\cdot${P(v)}`)).join('+') || '0';
  const say = [
    { head: `n = ${n}: input summer`, m: `q[${n}]=x[${n}]+\\text{feedback}=${sum([[1, cur.x], [filter.a[0], cur.w1], [filter.a[1], cur.w2]])}=${tex(cur.w)}` },
    { head: `n = ${n}: output summer`, m: `y[${n}]=${sum([[filter.b[0], cur.w], [filter.b[1], cur.w1], [filter.b[2], cur.w2]])}=${tex(cur.y)}` },
    { head: `n = ${n}: the delays shift`, m: `q[${n}]=${tex(cur.w)}\\text{ is stored, ready for }n=${n + 1}` },
  ][phase];
  const shown = phase >= 1 ? n + 1 : n;
  const pts = run.slice(0, shown).map((s) => ({ n: s.n, v: s.y }));
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel>
          <div aria-live="polite" className="mb-2 min-h-18">
            <h3 className="text-xl text-ctrl">{say.head}</h3>
            <Line>{say.m}</Line>
          </div>
          <FilterDiagram filter={filter} step={cur} phase={phase} />
          <div className="mt-4"><Transport {...st.transport} /></div>
        </Panel>
        <Panel title="Set the gains" aside={<div className="flex flex-wrap gap-1">{PRESETS.map((p) => <Button key={p.name} kind="quiet" className="px-2" onClick={() => onChange({ filter: p.f })}>{p.name}</Button>)}</div>}>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Num label="Feedback, 1 delay" value={filter.a[0]} min={-3} max={3} step={0.5} onChange={(v) => setA(0, v)} />
              <Num label="Feedback, 2 delays" value={filter.a[1]} min={-3} max={3} step={0.5} onChange={(v) => setA(1, v)} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Num label="Direct" value={filter.b[0]} min={-9} max={9} onChange={(v) => setB(0, v)} />
              <Num label="Forward, 1" value={filter.b[1]} min={-9} max={9} onChange={(v) => setB(1, v)} />
              <Num label="Forward, 2" value={filter.b[2]} min={-9} max={9} onChange={(v) => setB(2, v)} />
            </div>
            <Seg label="Input" value={input} options={[{ value: 'impulse', label: <M>{'\\delta[n]'}</M> }, { value: 'step', label: <M>{'u[n]'}</M> }, { value: 'custom', label: 'Your own' }]} onChange={(v) => onChange({ input: v })} />
            {input === 'custom' && <SeqInput label={<M>{'x[n]'}</M>} seq={custom} onChange={(v) => onChange({ custom: { ...v, start: Math.max(0, v.start) } })} />}
            <div className="border-t border-line pt-3">
              <Line>{eq}</Line>
              <Line>{H}</Line>
              <p className="mt-2">{order === 0 ? 'No delays, so the system has no memory.' : `Order ${order}: ${order === 1 ? 'one delay' : 'two delays'}.`}</p>
              <p className={radius < 1 ? 'text-ctrl' : 'text-alert'}>
                {poles.length === 0 ? 'No feedback, so the impulse response ends after a few samples.' : radius < 1 ? `Largest pole magnitude ${num(radius, 3)}, inside the unit circle. The impulse response dies away.` : `Largest pole magnitude ${num(radius, 3)}, not inside the unit circle. The impulse response does not die away.`}
              </p>
            </div>
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Panel title={input === 'impulse' ? <>Impulse response <M>{'h[n]'}</M></> : <>Output <M>{'y[n]'}</M></>}>
          <Plot x={[-1, COUNT]} y={room([...pts.map((p) => p.v), 1])} height={240} xName="n" ticksX={intTicks(-1, COUNT, 2)} label={`Output: ${pts.map((p) => num(p.v)).join(', ')}`} hover={(v) => { const p = pts[Math.round(v)]; return p ? { x: p.n, head: `n = ${p.n}`, rows: [{ name: 'y', value: num(p.v, 5), tone: 'ctrl' }] } : null; }}>
            {(f) => <Stems f={f} points={pts} tone="ctrl" active={phase === 1 ? n : null} />}
          </Plot>
        </Panel>
        <Panel title="Every sample">
          <div className="scroll-x">
            <table className="w-full min-w-[300px] text-right font-mono text-[15px]">
              <thead className="text-mute">
                <tr>{['n', 'x[n]', 'q[n]', 'q[n−1]', ...(order === 2 ? ['q[n−2]'] : []), 'y[n]'].map((h) => <th key={h} scope="col" className="px-1.5 py-1 sm:px-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {run.slice(0, n + 1).map((s) => (
                  <tr key={s.n} className={cx('border-t border-line', s.n === n && 'bg-raise')}>
                    <td className="px-1.5 py-1 sm:px-2 text-mute">{s.n}</td>
                    <td className="px-1.5 py-1 sm:px-2 text-data">{num(s.x)}</td>
                    <td className="px-1.5 py-1 sm:px-2">{num(s.w, 5)}</td>
                    <td className="px-1.5 py-1 sm:px-2">{num(s.w1, 5)}</td>
                    {order === 2 && <td className="px-1.5 py-1 sm:px-2">{num(s.w2, 5)}</td>}
                    <td className="px-1.5 py-1 sm:px-2 font-bold text-ctrl">{s.n < shown ? num(s.y, 5) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
