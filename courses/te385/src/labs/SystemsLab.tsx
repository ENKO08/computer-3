import { Curve, curve, Plot, room } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { cx, Num, Panel, Seg } from '../components/ui';
import { num } from '../lib/frac';
import { type Signal, sides, SYSTEMS, systemById, testSystem, x1, x2 } from '../lib/systems';
import { useSaved } from '../lib/storage';
import { useMemo } from 'react';

type Test = 'additivity' | 'scaling' | 'shift';
interface State { id: string; test: Test; a: number; d: number }

export function SystemsLab() {
  const [s, set] = useSaved<State>('systems', { id: 'offset', test: 'additivity', a: 3, d: 1.5 });
  const upd = (p: Partial<State>) => set((o) => ({ ...o, ...p }));
  const sys = systemById(s.id);
  const r = useMemo(() => testSystem(sys.op), [sys]);
  const all = useMemo(() => SYSTEMS.map((q) => ({ q, r: testSystem(q.op) })), []);
  const [left, right]: [Signal, Signal] = s.test === 'additivity' ? sides.additivity(sys.op) : s.test === 'scaling' ? sides.scaling(sys.op, s.a) : sides.shift(sys.op, s.d);
  const grid = Array.from({ length: 161 }, (_, i) => -4 + i / 20);
  const L = grid.map(left);
  const Rr = grid.map(right);
  const gap = Math.max(...L.map((v, i) => Math.abs(v - Rr[i])));
  const same = gap < 1e-6;
  const cap = Math.min(40, Math.max(...[...L, ...Rr].map(Math.abs).filter(Number.isFinite)));
  const y = room([...L, ...Rr].map((v) => Math.max(-cap, Math.min(cap, v))));
  const about: Record<Test, { l: string; r: string; ask: string }> = {
    additivity: { l: 'T\\{x_1+x_2\\}', r: 'T\\{x_1\\}+T\\{x_2\\}', ask: 'Add the inputs first, or add the outputs?' },
    scaling: { l: `T\\{${num(s.a).replace('−', '-')}\\,x_1\\}`, r: `${num(s.a).replace('−', '-')}\\,T\\{x_1\\}`, ask: 'Amplify the input, or amplify the output?' },
    shift: { l: `T\\{x_1(t-${s.d})\\}`, r: `y_1(t-${s.d})`, ask: 'Delay the input, or delay the output?' },
  };
  const props = [
    { name: 'Linear', ok: r.linear, why: r.linear ? 'Both additivity and scaling hold.' : !r.additivity.pass && !r.scaling.pass ? 'Additivity and scaling both fail.' : r.scaling.pass ? 'Scaling holds but additivity fails.' : 'Scaling fails.' },
    { name: 'Time-invariant', ok: r.timeInvariant, why: r.timeInvariant ? 'A delayed input gives the same output, delayed.' : `The two sides differ, for example at t = ${num(r.shift.t, 3)}.` },
    { name: 'Causal', ok: r.causal, why: r.causal ? 'No output changed when only the later input was altered.' : `At t = ${num(r.looksAhead!, 3)} the output uses input from after t = ${num(r.looksAhead!, 3)}.` },
    { name: 'Memoryless', ok: r.memoryless, why: r.memoryless ? 'The output at t uses x(t) and nothing else.' : 'The output uses the input at other times.' },
  ];
  return (
    <div className="grid gap-4">
      <Panel title="Pick a system">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Systems">
          {SYSTEMS.map((q) => (
            <button key={q.id} type="button" aria-pressed={q.id === sys.id} onClick={() => upd({ id: q.id })} className={cx('min-h-11 rounded-md border px-3 py-1', q.id === sys.id ? 'border-data bg-raise' : 'border-line text-mute hover:text-ink')}>
              <M>{q.tex}</M>
            </button>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title={<M>{`y(t)=${sys.tex}`}</M>}>
          <Seg label="Test" value={s.test} options={[{ value: 'additivity', label: 'Additivity' }, { value: 'scaling', label: 'Scaling' }, { value: 'shift', label: 'Time shift' }]} onChange={(test) => upd({ test })} />
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-mute">{about[s.test].ask}</p>
              <Line className={same ? 'text-ctrl' : 'text-alert'}>{`${about[s.test].l}${same ? '=' : '\\ne '}${about[s.test].r}`}</Line>
            </div>
            {s.test === 'scaling' && <Num className="w-36" label="Gain" value={s.a} min={-5} max={5} onChange={(a) => upd({ a })} />}
            {s.test === 'shift' && <Num className="w-36" label="Delay, s" value={s.d} min={0.1} max={3} step={0.5} onChange={(d) => upd({ d })} />}
          </div>
          <div className="mt-3">
            <Plot x={[-4, 4]} y={y} height={250} xName="t (s)" label={same ? 'The two curves are identical' : `The two curves differ by up to ${num(gap, 3)}`} legend={[{ name: <M>{about[s.test].l}</M>, tone: 'data' }, { name: <M>{about[s.test].r}</M>, tone: 'addr', dashed: true }]} hover={(t) => ({ x: t, head: `t = ${num(t, 3)}`, rows: [{ name: 'left side', value: num(left(t), 4), tone: 'data' }, { name: 'right side', value: num(right(t), 4), tone: 'addr' }] })}>
              {(f) => <><Curve d={curve(f, left)} tone="data" width={3.5} /><Curve d={curve(f, right)} tone="addr" dashed /></>}
            </Plot>
            <p className={cx('mt-1 font-semibold', same ? 'text-ctrl' : 'text-alert')} aria-live="polite">{same ? 'The curves match everywhere, so this test passes.' : `The curves differ by up to ${num(gap, 3)}, so this test fails.`}</p>
          </div>
        </Panel>
        <Panel title="Verdict">
          <ul className="grid gap-3">
            {props.map((p) => (
              <li key={p.name} className="grid grid-cols-[3.25rem_1fr] gap-2">
                <span className={cx('font-mono font-bold', p.ok ? 'text-ctrl' : 'text-alert')}>{p.ok ? 'yes' : 'no'}</span>
                <span><strong>{p.name}.</strong> <span className="text-mute">{p.why}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-line pt-4">{sys.hint}</p>
          <details className="mt-4 text-[15px]">
            <summary className="min-h-11 py-2 text-data">Show the two test inputs</summary>
            <Plot x={[-4, 4]} y={room([...grid.map(x1), ...grid.map(x2)])} height={150} xName="t" label="Two smooth pulses" legend={[{ name: <M>x_1</M>, tone: 'data' }, { name: <M>x_2</M>, tone: 'addr' }]}>
              {(f) => <><Curve d={curve(f, x1)} tone="data" /><Curve d={curve(f, x2)} tone="addr" /></>}
            </Plot>
          </details>
        </Panel>
      </div>
      <Panel>
        <details>
          <summary className="min-h-11 py-2 font-head text-xl font-semibold">All {SYSTEMS.length} systems side by side</summary>
          <div className="scroll-x mt-3">
            <table className="w-full min-w-[560px]">
              <thead className="text-left text-mute"><tr>{['y(t)', 'Linear', 'Time-invariant', 'Causal', 'Memoryless'].map((h) => <th key={h} scope="col" className="py-1 pr-3 font-normal">{h}</th>)}</tr></thead>
              <tbody>
                {all.map(({ q, r: v }) => (
                  <tr key={q.id} className="border-t border-line">
                    <th scope="row" className="py-2 pr-3 text-left font-normal"><M>{q.tex}</M></th>
                    {[v.linear, v.timeInvariant, v.causal, v.memoryless].map((ok, i) => <td key={i} className={cx('font-mono font-bold', ok ? 'text-ctrl' : 'text-alert')}>{ok ? 'yes' : 'no'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Panel>
    </div>
  );
}
