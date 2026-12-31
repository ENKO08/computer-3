import { Seg } from '../components/ui';
import type { FilterInput } from '../data/types';
import type { Filter, Forcing, Seq, Shape } from '../lib/seq';
import { useSaved } from '../lib/storage';
import { FilterMode } from './FilterMode';
import { IntegralMode } from './IntegralMode';
import { RecurMode } from './RecurMode';
import { SumMode } from './SumMode';

export interface SimState {
  mode: 'sum' | 'integral' | 'filter' | 'recur';
  x: Seq;
  h: Seq;
  xs: Shape;
  hs: Shape;
  t: number;
  filter: Filter;
  input: FilterInput;
  custom: Seq;
  c: [number, number, number];
  init: [number, number];
  force: Forcing;
}

const ABOUT: Record<SimState['mode'], string> = {
  sum: 'Flip, slide, multiply, add. Step through every move that y[n] = x[n] * h[n] asks for.',
  integral: 'Slide h(t − τ) across x(τ). The shaded area is the output at that moment.',
  filter: 'Send samples through summers, gains and delays, and watch what each wire carries.',
  recur: 'Solve a difference equation one k at a time, the way Lecture 7 does it.',
};

export function Simulator() {
  const [s, set] = useSaved<SimState>('sim', {
    mode: 'sum',
    x: { start: 0, values: [2, 1, 3] },
    h: { start: 0, values: [1, -1, 2] },
    xs: { kind: 'pulse', A: 1, from: 0, width: 2 },
    hs: { kind: 'exp', A: 1, a: 1 },
    t: 1.5,
    filter: { a: [0.5, 0], b: [1, 0, 0] },
    input: 'impulse',
    custom: { start: 0, values: [1, 2, 3] },
    c: [2, -1, 1],
    init: [1, 3],
    force: '-k2',
  });
  const upd = (p: Partial<SimState>) => set((o) => ({ ...o, ...p }));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[32px] sm:text-[38px]">System simulator</h1>
          <p className="mt-1 max-w-[70ch] text-mute">{ABOUT[s.mode]}</p>
        </div>
        <Seg hideLabel label="What to simulate" value={s.mode} options={[{ value: 'sum', label: 'Convolution sum' }, { value: 'integral', label: 'Convolution integral' }, { value: 'filter', label: 'Block diagram' }, { value: 'recur', label: 'Recursion' }]} onChange={(mode) => upd({ mode })} />
      </div>
      {s.mode === 'sum' && <SumMode x={s.x} h={s.h} onChange={upd} />}
      {s.mode === 'integral' && <IntegralMode xs={s.xs} hs={s.hs} t={s.t} onChange={upd} />}
      {s.mode === 'filter' && <FilterMode filter={s.filter} input={s.input} custom={s.custom} onChange={upd} />}
      {s.mode === 'recur' && <RecurMode c={s.c} init={s.init} force={s.force} onChange={upd} />}
    </div>
  );
}
