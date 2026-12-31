import { intTicks, Plot, room, Stems } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Button, Num, Panel, Select, Transport } from '../components/ui';
import { joinTerms, num, tex, texCoef } from '../lib/frac';
import { FORCING, type Forcing, recurse } from '../lib/seq';
import { useStepper } from '../lib/useStepper';

const UPTO = 8;
type C = [number, number, number];

/** Numerical recursion from Lecture 7, slides 28 to 31, one value of k per step. */
export function RecurMode({ c, init, force, onChange }: { c: C; init: [number, number]; force: Forcing; onChange: (p: { c?: C; init?: [number, number]; force?: Forcing }) => void }) {
  const order = c[0] !== 0 ? 2 : 1;
  const bad = order === 1 && c[1] === 0;
  const xs = bad ? [] : recurse(c, init, force, UPTO);
  const total = UPTO + 1 - order;
  const st = useStepper(bad ? 0 : total, JSON.stringify([c, init, force]), 2000);
  const known = xs.slice(0, order + st.pos);
  const P = (v: number) => (v < 0 ? `(${tex(v)})` : tex(v));
  const eq = (k: number | null) => {
    const at = (d: number) => (k === null ? `x[k${d ? `+${d}` : ''}]` : `x[${k + d}]`);
    const lhs = joinTerms([[c[0], 2], [c[1], 1], [c[2], 0]].filter(([v]) => v !== 0).map(([v, d]) => `${texCoef(v)}${at(d)}`));
    return `${lhs}=${k === null ? FORCING[force].tex : tex(FORCING[force].f(k))}`;
  };
  const filled = (k: number) => {
    const lead = order === 2 ? c[0] : c[1];
    const rest = order === 2 ? [[c[1], xs[k + 1]], [c[2], xs[k]]] : [[c[2], xs[k]]];
    const t = [`${texCoef(lead)}x[${k + order}]`, ...rest.filter(([v]) => v !== 0).map(([v, x]) => (Math.abs(v) === 1 ? `${v < 0 ? '-' : ''}${P(x)}` : `${tex(v)}${`(${tex(x)})`}`))];
    return `${joinTerms(t)}=${tex(FORCING[force].f(k))}`;
  };
  const set = (i: number, v: number) => onChange({ c: c.map((o, j) => (j === i ? v : o)) as C });
  return (
    <div className="grid gap-4">
      <Panel aside={<div className="flex gap-1"><Button kind="quiet" onClick={() => onChange({ c: [0, 1, -1], init: [1, 0], force: 'k' })}>Slide 28</Button><Button kind="quiet" onClick={() => onChange({ c: [2, -1, 1], init: [1, 3], force: '-k2' })}>Slide 30</Button></div>} title="The equation">
        <Line className="mb-4 text-lg">{eq(null)}</Line>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Num label={<>Gain of <M>{'x[k+2]'}</M></>} value={c[0]} min={-9} max={9} onChange={(v) => set(0, v)} />
          <Num label={<>Gain of <M>{'x[k+1]'}</M></>} value={c[1]} min={-9} max={9} onChange={(v) => set(1, v)} />
          <Num label={<>Gain of <M>{'x[k]'}</M></>} value={c[2]} min={-9} max={9} onChange={(v) => set(2, v)} />
          <Select label="Right-hand side" value={force} options={[{ value: 'zero', label: '0' }, { value: 'one', label: '1' }, { value: 'k', label: 'k' }, { value: 'k2', label: 'k²' }, { value: '-k2', label: '−k²' }]} onChange={(v) => onChange({ force: v })} />
          <Num label={<M>{'x[0]'}</M>} value={init[0]} min={-20} max={20} onChange={(v) => onChange({ init: [v, init[1]] })} />
          {order === 2 && <Num label={<M>{'x[1]'}</M>} value={init[1]} min={-20} max={20} onChange={(v) => onChange({ init: [init[0], v] })} />}
        </div>
        <div className="mt-4"><Transport {...st.transport} stepLabel="Next k" /></div>
        {bad && <p role="alert" className="mt-3 text-alert">Both leading gains are 0, so there is nothing to solve for. Set one of them.</p>}
      </Panel>
      {!bad && (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Panel title="Working">
            <p className="mb-2 text-mute">{`Order ${order}, so ${order === 2 ? 'two starting values are' : 'one starting value is'} needed.`}</p>
            <ol className="grid gap-2" aria-live="polite">
              {Array.from({ length: st.pos }, (_, k) => (
                <li key={k} className="rounded-md border border-line bg-well px-3 py-2">
                  <Line>{`k=${k}:\\quad ${filled(k)}`}</Line>
                  <Line className="text-ctrl">{`x[${k + order}]=${tex(xs[k + order])}`}</Line>
                </li>
              ))}
              {st.pos === 0 && <li className="text-mute">Press Next k to substitute k = 0.</li>}
            </ol>
          </Panel>
          <Panel title={<M>{'x[k]'}</M>}>
            <Plot x={[-1, UPTO + 1]} y={room(known, 0.22)} height={260} xName="k" ticksX={intTicks(-1, UPTO + 1, 1)} label={`Values so far: ${known.map((v) => num(v)).join(', ')}`}>
              {(f) => <Stems f={f} points={known.map((v, n) => ({ n, v }))} tone="ctrl" labels active={st.pos ? known.length - 1 : null} />}
            </Plot>
          </Panel>
        </div>
      )}
    </div>
  );
}
