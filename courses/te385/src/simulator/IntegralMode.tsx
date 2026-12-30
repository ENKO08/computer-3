import { areaUnder, Curve, curve, FILL, Plot, room } from '../components/Plot';
import { M } from '../components/Tex';
import { cx, Num, Panel, Select, Slider, Stat, Transport } from '../components/ui';
import { num } from '../lib/frac';
import { cases, convolveAt, type Shape, shapeAt, shapeSpan } from '../lib/seq';
import { useEffect, useMemo, useState } from 'react';
import { useSaved } from '../lib/storage';

const KINDS: { value: Shape['kind']; label: string }[] = [
  { value: 'pulse', label: 'Pulse' },
  { value: 'exp', label: 'Decaying exponential' },
  { value: 'ramp', label: 'Ramp that stops' },
];
const FRESH: Record<Shape['kind'], Shape> = { pulse: { kind: 'pulse', A: 1, from: 0, width: 2 }, exp: { kind: 'exp', A: 1, a: 1 }, ramp: { kind: 'ramp', A: 2, width: 2 } };

function ShapeInput({ name, s, onChange }: { name: string; s: Shape; onChange: (s: Shape) => void }) {
  return (
    <div className="grid gap-3">
      <Select label={<M>{name}</M>} value={s.kind} options={KINDS} onChange={(k) => onChange(FRESH[k])} />
      <div className="grid grid-cols-3 gap-2">
        <Num label={s.kind === 'ramp' ? 'Final height' : 'Height'} value={s.A} min={-5} max={5} onChange={(A) => onChange({ ...s, A })} />
        {s.kind === 'pulse' && <Num label="Starts at" value={s.from} min={-3} max={3} onChange={(from) => onChange({ ...s, from })} />}
        {s.kind !== 'exp' && <Num label="Width" value={s.width} min={0.25} max={5} step={0.5} onChange={(width) => onChange({ ...s, width })} />}
        {s.kind === 'exp' && <Num label={<>Decay <M>a</M></>} value={s.a} min={0.4} max={5} step={0.5} onChange={(a) => onChange({ ...s, a })} />}
      </div>
    </div>
  );
}

/** The convolution integral: slide h(t - tau) over x(tau) and shade the product. */
export function IntegralMode({ xs, hs, t, onChange }: { xs: Shape; hs: Shape; t: number; onChange: (p: { xs?: Shape; hs?: Shape; t?: number }) => void }) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useSaved('speed', 2);
  const [a0, a1] = shapeSpan(xs);
  const [b0, b1] = shapeSpan(hs);
  const lo = Math.floor(a0 + b0 - 1);
  const hi = Math.ceil(Math.min(a0 + b0 + 12, a1 + b1 + 1));
  const now = Math.min(hi, Math.max(lo, t));
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      const next = Number((now + 0.05).toFixed(3));
      onChange({ t: Math.min(hi, next) });
      if (next >= hi) setPlaying(false);
    }, 90 / speed);
    return () => clearTimeout(id);
  }, [playing, now, speed, hi]);

  const whole = useMemo(() => Array.from({ length: 241 }, (_, i) => lo + ((hi - lo) * i) / 240).map((u) => ({ u, y: convolveAt(xs, hs, u).y })), [xs, hs, lo, hi]);
  const cur = convolveAt(xs, hs, now);
  const product = (u: number) => shapeAt(xs, u) * shapeAt(hs, now - u);
  const heights = [xs.A, hs.A, xs.A * hs.A];
  const from = Math.min(a0, lo - Math.min(b1, 6)) - 0.5;
  const to = Math.max(Math.min(a1, 7), hi - b0) + 0.5;
  const list = cases(xs, hs);
  const span = (v: number) => (v === -Infinity ? '-\\infty' : v === Infinity ? '\\infty' : num(v).replace('−', '-'));
  const step = (d: number) => onChange({ t: Math.min(hi, Math.max(lo, Number((Math.round(now * 4) / 4 + d).toFixed(3)))) });
  const seen = (u: number) => (u <= now + 1e-9 ? convolveAt(xs, hs, u).y : NaN);
  return (
    <div className="grid gap-4">
      <Panel>
        <div className="mb-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
          <ShapeInput name="x(t)" s={xs} onChange={(v) => onChange({ xs: v })} />
          <ShapeInput name="h(t)" s={hs} onChange={(v) => onChange({ hs: v })} />
        </div>
        <Transport playing={playing} speed={speed} onSpeed={setSpeed} onRun={() => { if (!playing && now >= hi) onChange({ t: lo }); setPlaying(!playing); }} onStep={() => step(0.25)} onBack={() => step(-0.25)} onReset={() => { setPlaying(false); onChange({ t: lo }); }} onEnd={() => { setPlaying(false); onChange({ t: hi }); }} atStart={now <= lo} atEnd={now >= hi} />
        <div className="mt-3"><Slider label={<>Time <M>t</M></>} tone="addr" min={lo} max={hi} step={0.05} value={now} show={`${num(now)} s`} onChange={(v) => onChange({ t: v })} /></div>
      </Panel>
      <Panel>
        <Plot
          x={[from, to]}
          y={room([...heights, 0])}
          height={230}
          xName="τ"
          label={`x of tau and h of t minus tau at t = ${num(now)}. The product has area ${num(cur.y)}.`}
          legend={[{ name: <M>{'x(\\tau)'}</M>, tone: 'data' }, { name: <M>{'h(t-\\tau)'}</M>, tone: 'addr' }, { name: 'product', tone: 'ctrl' }]}
          hover={(u) => ({ x: u, head: `τ = ${num(u, 3)}`, rows: [{ name: 'x(τ)', value: num(shapeAt(xs, u), 3), tone: 'data' }, { name: 'h(t−τ)', value: num(shapeAt(hs, now - u), 3), tone: 'addr' }, { name: 'product', value: num(product(u), 3), tone: 'ctrl' }] })}
        >
          {(f) => (
            <>
              <path d={areaUnder(f, product, cur.from, cur.to)} className={cx(FILL.ctrl, 'opacity-45')} />
              <Curve d={curve(f, (u) => shapeAt(xs, u))} tone="data" />
              <Curve d={curve(f, (u) => shapeAt(hs, now - u))} tone="addr" />
              <line x1={f.X(now)} x2={f.X(now)} y1={f.top} y2={f.bottom} className="stroke-mute" strokeDasharray="2 4" />
              <text x={f.X(now) + 5} y={f.top + 12} className="fill-mute text-[13px]">t</text>
            </>
          )}
        </Plot>
        <Plot
          x={[lo, hi]}
          y={room(whole.map((p) => p.y))}
          height={210}
          xName="t (s)"
          label={`Output y of t up to t = ${num(now)}, where it is ${num(cur.y)}`}
          legend={[{ name: <M>{'y(t)=x(t)*h(t)'}</M>, tone: 'ctrl' }]}
          hover={(u) => ({ x: u, head: `t = ${num(u, 3)}`, rows: [{ name: 'y(t)', value: num(convolveAt(xs, hs, u).y, 4), tone: 'ctrl' }] })}
        >
          {(f) => (
            <>
              <path d={whole.map((p, i) => `${i ? 'L' : 'M'}${f.X(p.u).toFixed(1)} ${f.Y(p.y).toFixed(1)}`).join('')} fill="none" className="stroke-line" strokeWidth={2} />
              <Curve d={curve(f, seen, lo, now)} tone="ctrl" width={2.75} />
              <circle cx={f.X(now)} cy={f.Y(cur.y)} r={6} className="fill-ctrl stroke-card" strokeWidth={2} />
            </>
          )}
        </Plot>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Panel title="At this moment">
          <div className="grid grid-cols-2 gap-4" aria-live="off">
            <Stat label="Time t" value={`${num(now)} s`} tone="addr" />
            <Stat label="Output y(t)" value={num(cur.y)} tone="ctrl" />
            <Stat label="Overlap from" value={cur.to > cur.from ? num(cur.from, 3) : 'none'} />
            <Stat label="to" value={cur.to > cur.from ? num(cur.to, 3) : 'none'} />
          </div>
        </Panel>
        <Panel title="The cases to write down">
          <ul className="grid gap-1">
            {list.map((c, i) => {
              const on = now >= c.from && (now < c.to || (i === list.length - 1 && now <= c.to));
              const range = c.from === -Infinity ? `t<${span(c.to)}` : c.to === Infinity ? `t>${span(c.from)}` : `${span(c.from)}<t<${span(c.to)}`;
              return (
                <li key={i} className={cx('grid grid-cols-[8.5rem_1fr] items-center gap-3 rounded-md border px-3 py-1.5', on ? 'border-ctrl bg-raise' : 'border-transparent')}>
                  <M>{range}</M>
                  {c.lower ? <M>{`y(t)=\\displaystyle\\int_{${c.lower}}^{${c.upper}}x(\\tau)\\,h(t-\\tau)\\,d\\tau`}</M> : <span className="text-mute">no overlap, <M>y(t)=0</M></span>}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
