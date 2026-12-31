import { num } from '../lib/frac';
import type { Filter, FilterStep } from '../lib/seq';
import { cx } from './ui';

/**
 * The block diagrams of Lecture 7: summers, gains and unit delays (T).
 * The same drawing serves the exam question (no values) and the simulator (values on the wires).
 * phase: 0 input summer, 1 output summer, 2 delays shift.
 */
export function FilterDiagram({ filter, step, phase }: { filter: Filter; step?: FilterStep; phase?: number }) {
  const [a1, a2] = filter.a;
  const [b0, b1, b2] = filter.b;
  const second = a2 !== 0 || b2 !== 0;
  const first = second || a1 !== 0 || b1 !== 0;
  const H = second ? 290 : first ? 180 : 90;
  const xs = 92; // input summer
  const xn = 220; // q[n] node
  const xo = 348; // output summer
  const y0 = 46;
  const rows = [y0, 135, 245];
  const on = (p: number) => step !== undefined && phase === p;
  const wire = (active: boolean) => cx('fill-none', active ? 'flow stroke-ctrl' : 'stroke-mute');
  const Gain = ({ x, y, k, left, active }: { x: number; y: number; k: number; left?: boolean; active: boolean }) => (
    <g>
      <polygon points={left ? `${x + 26},${y - 21} ${x + 26},${y + 21} ${x - 26},${y}` : `${x - 26},${y - 21} ${x - 26},${y + 21} ${x + 26},${y}`} className={cx('fill-raise', active ? 'stroke-ctrl' : 'stroke-mute')} strokeWidth={1.75} />
      <text x={x + (left ? 7 : -7)} y={y + 5} textAnchor="middle" className="fill-addr text-[14px] font-bold">
        {num(k, 3)}
      </text>
    </g>
  );
  const Sum = ({ x, active }: { x: number; active: boolean }) => (
    <g>
      <circle cx={x} cy={y0} r={17} className={cx('fill-raise', active ? 'stroke-ctrl' : 'stroke-mute')} strokeWidth={1.75} />
      <path d={`M${x - 7} ${y0}h14M${x} ${y0 - 7}v14`} className="stroke-ink" strokeWidth={2} />
    </g>
  );
  const Value = ({ x, y, v, active, end }: { x: number; y: number; v: number; active: boolean; end?: 'start' | 'end' | 'middle' }) => (
    <text x={x} y={y} textAnchor={end ?? 'middle'} className={cx('text-[16px] font-bold', active ? 'fill-ctrl' : 'fill-data')}>
      {num(v, 4)}
    </text>
  );
  const Name = ({ x, y, t, end }: { x: number; y: number; t: string; end?: 'start' | 'end' | 'middle' }) => (
    <text x={x} y={y} textAnchor={end ?? 'middle'} className="fill-mute text-[14px]">
      {t}
    </text>
  );
  const desc = `Block diagram. Feedback gains ${num(a1)}${second ? ` and ${num(a2)}` : ''}. Feedforward gains ${num(b0)}, ${num(b1)}${second ? `, ${num(b2)}` : ''}. ${second ? 'Two delays' : first ? 'One delay' : 'No delay'}.`;
  const branch = (row: number, a: number, b: number) => (
    <g key={row}>
      {a !== 0 && (
        <>
          <path d={`M${xn} ${rows[row]}H${xs}V${row === 1 ? y0 + 24 : rows[1]}`} className={wire(on(0))} strokeWidth={2} />
          {row === 1 && <path d={`M${xs} ${y0 + 17}l-5 10h10z`} className={on(0) ? 'fill-ctrl' : 'fill-mute'} />}
          {row === 2 && a1 === 0 && <path d={`M${xs} ${rows[1]}V${y0 + 24}`} className={wire(on(0))} strokeWidth={2} />}
          {row === 2 && a1 === 0 && <path d={`M${xs} ${y0 + 17}l-5 10h10z`} className={on(0) ? 'fill-ctrl' : 'fill-mute'} />}
          <Gain x={(xs + xn) / 2} y={rows[row]} k={a} left active={on(0)} />
        </>
      )}
      {b !== 0 && (
        <>
          <path d={`M${xn} ${rows[row]}H${xo}V${row === 1 ? y0 + 24 : rows[1]}`} className={wire(on(1))} strokeWidth={2} />
          {row === 1 && <path d={`M${xo} ${y0 + 17}l-5 10h10z`} className={on(1) ? 'fill-ctrl' : 'fill-mute'} />}
          {row === 2 && b1 === 0 && <path d={`M${xo} ${rows[1]}V${y0 + 24}`} className={wire(on(1))} strokeWidth={2} />}
          {row === 2 && b1 === 0 && <path d={`M${xo} ${y0 + 17}l-5 10h10z`} className={on(1) ? 'fill-ctrl' : 'fill-mute'} />}
          <Gain x={(xn + xo) / 2} y={rows[row]} k={b} active={on(1)} />
        </>
      )}
    </g>
  );
  return (
    <svg viewBox={`0 0 440 ${H}`} role="img" aria-label={desc} className="mx-auto block w-full max-w-[600px]">
      <path d={`M8 ${y0}H${xs - 24}`} className={wire(on(0))} strokeWidth={2} />
      <path d={`M${xs - 17} ${y0}l-10 -5v10z`} className={on(0) ? 'fill-ctrl' : 'fill-mute'} />
      <path d={`M${xs + 17} ${y0}H${xn}`} className={wire(on(0))} strokeWidth={2} />
      <path d={`M${xn} ${y0}H${xo - 24}`} className={wire(on(1))} strokeWidth={2} />
      <path d={`M${xo - 17} ${y0}l-10 -5v10z`} className={on(1) ? 'fill-ctrl' : 'fill-mute'} />
      <path d={`M${xo + 17} ${y0}H424`} className={wire(on(1))} strokeWidth={2} />
      <path d={`M434 ${y0}l-10 -5v10z`} className={on(1) ? 'fill-ctrl' : 'fill-mute'} />
      {first && <path d={`M${xn} ${y0}V${rows[1]}`} className={wire(on(2))} strokeWidth={2} />}
      {second && <path d={`M${xn} ${rows[1]}V${rows[2]}`} className={wire(on(2))} strokeWidth={2} />}
      {first && branch(1, a1, b1)}
      {second && branch(2, a2, b2)}
      {b0 !== 1 && <Gain x={(xn + xo) / 2} y={y0} k={b0} active={on(1)} />}
      <Sum x={xs} active={on(0)} />
      <Sum x={xo} active={on(1)} />
      {[first, second].map(
        (show, i) =>
          show && (
            <g key={i}>
              <rect x={xn - 20} y={[74, 174][i]} width={40} height={34} rx={4} className={cx('fill-raise', on(2) ? 'stroke-ctrl' : 'stroke-mute')} strokeWidth={1.75} />
              <text x={xn} y={[74, 174][i] + 22} textAnchor="middle" className="fill-ink text-[15px] font-bold">
                T
              </text>
            </g>
          ),
      )}
      <circle cx={xn} cy={y0} r={3.5} className="fill-ink" />
      {first && <circle cx={xn} cy={rows[1]} r={3.5} className="fill-ink" />}
      {second && <circle cx={xn} cy={rows[2]} r={3.5} className="fill-ink" />}
      <Name x={8} y={y0 + 22} t="x[n]" end="start" />
      <Name x={434} y={y0 + 22} t="y[n]" end="end" />
      {step ? (
        <>
          <Value x={8} y={y0 - 12} v={step.x} active={on(0)} end="start" />
          <Value x={xn} y={y0 - 14} v={step.w} active={on(0)} />
          {phase !== undefined && phase >= 1 && <Value x={434} y={y0 - 12} v={step.y} active={on(1)} end="end" />}
          {first && <Value x={xn} y={rows[1] + 24} v={step.w1} active={false} />}
          {second && <Value x={xn} y={rows[2] + 24} v={step.w2} active={false} />}
        </>
      ) : (
        <Name x={xn} y={y0 - 14} t="q[n]" />
      )}
    </svg>
  );
}
