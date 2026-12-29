import { useEffect } from 'react';
import { intTicks, Plot, room, Stems, useWidth } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { cx, Panel, SeqInput, Transport } from '../components/ui';
import { num, tex } from '../lib/frac';
import { convolve, end, type ConvStep, type Seq } from '../lib/seq';
import { useStepper } from '../lib/useStepper';

const paren = (v: number) => (v < 0 ? `(${tex(v)})` : tex(v));
export const working = (s: ConvStep): string =>
  `y[${s.n}]=${s.terms.map((t) => `${paren(t.x)}\\cdot${paren(t.h)}`).join('+') || '0'}=${tex(s.y)}`;

/**
 * The convolution sum on paper strips: x[k] stays still, h is flipped and slides along k.
 * Steps: 0 start, 1 flip, then for every n: slide, multiply, add.
 */
export function SumMode({ x, h, onChange }: { x: Seq; h: Seq; onChange: (p: { x?: Seq; h?: Seq }) => void }) {
  const { y, steps } = convolve(x, h);
  const st = useStepper(1 + 3 * steps.length, JSON.stringify([x, h]));
  const { pos } = st;
  const i = pos < 2 ? -1 : Math.floor((pos - 2) / 3);
  const phase = pos < 2 ? pos : (pos - 2) % 3; // for i >= 0: 0 slide, 1 multiply, 2 add
  const cur = i >= 0 ? steps[i] : null;
  const done = cur ? (phase === 2 ? i + 1 : i) : 0;
  const L = h.values.length;
  const kMin = Math.min(x.start - L + 1, h.start, -end(h));
  const kMax = Math.max(end(x) + L - 1, end(h), -h.start);
  const cols = kMax - kMin + 1;
  // Cells grow to fill the panel, up to a comfortable size.
  const [tape, width] = useWidth<HTMLDivElement>();
  const CELL = Math.max(46, Math.min(72, Math.floor((width - 80) / cols)));
  const left = (k: number) => (k - kMin) * CELL;
  const place = (j: number) => (pos === 0 ? j : pos === 1 ? -j : cur!.n - j);

  // Keep the overlap in view on a narrow screen.
  const focus = cur ? cur.n - (h.start + end(h)) / 2 : 0;
  useEffect(() => {
    const el = tape.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: 76 + (focus - kMin + 0.5) * CELL - el.clientWidth / 2 - 38, behavior: 'smooth' });
  }, [focus, kMin, CELL]);

  const say = !cur
    ? pos === 0
      ? { head: 'Start', text: <>Both sequences are written against <M>k</M>. Nothing has moved yet.</> }
      : { head: 'Flip', text: <>Turn <M>h[k]</M> around the point <M>k=0</M> to get <M>h[-k]</M>.</> }
    : [
        { head: `Slide to n = ${cur.n}`, text: <>Move the flipped strip by <M>{String(cur.n)}</M> to get <M>{`h[${cur.n}-k]`}</M>.</> },
        { head: `Multiply at n = ${cur.n}`, text: <>Multiply the numbers that sit above each other.</> },
        { head: `Add at n = ${cur.n}`, text: <>Add the products. That is one output sample.</> },
      ][phase];

  const cell = 'absolute top-0 grid h-11 place-items-center rounded border font-mono text-[17px] font-bold';
  const Row = ({ name, children }: { name: string; children: React.ReactNode }) => (
    <div className="grid grid-cols-[76px_1fr] items-center">
      <span className="sticky left-0 z-10 flex h-12 items-center bg-card pr-2"><M>{name}</M></span>
      <div className="relative h-11" style={{ width: cols * CELL }}>{children}</div>
    </div>
  );
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
  return (
    <div className="grid gap-4">
      <Panel>
        <div className="mb-4 grid gap-x-6 md:grid-cols-2">
          <SeqInput label={<>Input <M>{'x[n]'}</M></>} seq={x} onChange={(v) => onChange({ x: v })} />
          <SeqInput label={<>Impulse response <M>{'h[n]'}</M></>} seq={h} onChange={(v) => onChange({ h: v })} />
        </div>
        <Transport {...st.transport} />
      </Panel>

      <Panel className="grid gap-x-8 gap-y-3 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-center">
        <div aria-live="polite" className="min-h-14">
          <h3 className="text-2xl text-ctrl">{say.head}</h3>
          <p className="mt-1">{say.text}</p>
          <Line className="mt-2 min-h-12 text-lg">{cur && phase === 2 ? working(cur) : cur ? `y[${cur.n}]=\\sum_k x[k]\\,h[${cur.n}-k]` : 'y[n]=\\sum_k x[k]\\,h[n-k]'}</Line>
        </div>
        <div ref={tape} className="scroll-x relative pb-2">
          <div className="grid gap-1.5" style={{ width: 76 + cols * CELL }}>
            <Row name="k">
              {Array.from({ length: cols }, (_, c) => (
                <span key={c} className={cx('absolute top-0 grid h-11 place-items-center font-mono text-[15px]', kMin + c === 0 ? 'font-bold text-ink' : 'text-mute')} style={{ left: c * CELL, width: CELL }}>
                  {num(kMin + c)}
                </span>
              ))}
            </Row>
            <Row name="x[k]">
              {x.values.map((v, j) => (
                <span key={j} className={cx(cell, 'border-data bg-raise text-data')} style={{ left: left(x.start + j) + 2, width: CELL - 4 }}>{num(v, 3)}</span>
              ))}
            </Row>
            <Row name={pos === 0 ? 'h[k]' : cur ? `h[${cur.n}-k]` : 'h[-k]'}>
              {h.values.map((v, j) => (
                <span key={j} className={cx(cell, 'border-addr bg-raise text-addr transition-transform duration-500')} style={{ left: 2, width: CELL - 4, transform: `translateX(${left(place(h.start + j))}px)` }}>{num(v, 3)}</span>
              ))}
            </Row>
            <Row name="\text{product}">
              {cur && phase >= 1 && cur.terms.map((t) => (
                <span key={t.k} className={cx(cell, 'border-ctrl bg-raise text-ctrl')} style={{ left: left(t.k) + 2, width: CELL - 4 }}>{num(t.product, 3)}</span>
              ))}
            </Row>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title="Output so far">
          <Plot x={[y.start - 1, end(y) + 1]} y={room(y.values, 0.22)} height={230} xName="n" ticksX={intTicks(y.start - 1, end(y) + 1)} label={`Output, ${done} of ${steps.length} samples: ${steps.slice(0, done).map((s) => `${num(s.y)} at n = ${s.n}`).join(', ')}`}>
            {(f) => <Stems f={f} points={steps.slice(0, done).map((s) => ({ n: s.n, v: s.y }))} tone="ctrl" active={cur && phase === 2 ? cur.n : null} labels={steps.length <= 14} />}
          </Plot>
        </Panel>
        <Panel title="Working">
          {done === 0 ? <p className="text-mute">Each finished sample is written out here.</p> : (
            <div className="scroll-x max-h-64 overflow-y-auto">
              {steps.slice(0, done).map((s) => <Line key={s.n}>{working(s)}</Line>)}
            </div>
          )}
          {done === steps.length && (
            <dl className="mt-3 grid gap-1 border-t border-line pt-3 text-[15px]">
              <div><dt className="inline text-mute">Length: </dt><dd className="inline font-mono">{`${x.values.length} + ${L} − 1 = ${steps.length}`}</dd></div>
              <div><dt className="inline text-mute">Range: </dt><dd className="inline font-mono">{`n = ${num(x.start)} + ${num(h.start)} = ${num(y.start)} to ${num(end(x))} + ${num(end(h))} = ${num(end(y))}`}</dd></div>
              <div><dt className="inline text-mute">Check: </dt><dd className="inline font-mono">{`Σy = ${num(sum(y.values))} and Σx·Σh = ${num(sum(x.values))} × ${num(sum(h.values))} = ${num(sum(x.values) * sum(h.values))}`}</dd></div>
            </dl>
          )}
        </Panel>
      </div>
    </div>
  );
}
