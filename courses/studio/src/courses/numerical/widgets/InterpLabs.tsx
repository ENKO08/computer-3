// Lectures 3.1–3.3: the direct method, Lagrange weights and Newton's divided differences on the
// rocket velocity data, with the interpolant's derivative and integral.
import { ReactElement, useMemo, useState } from 'react';
import { Panel, Seg, Slider } from '../../../kit/components/ui';
import { Plot, sample, type Scales } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { ROCKET, pickPoints, directCoeffs, polyEval, polyDeriv, polyIntegral, lagrangeWeights, dividedDiffs, newtonEval, approxErr } from '../engine/interp';
import { MatrixView, VecView, Row, Sub, fmt, ACC, CY, AU, GR, PU, CO } from './common';

const T = ROCKET.t, V = ROCKET.v;
const ORDERS = [1, 2, 3, 4, 5].map((o) => ({ v: String(o), label: ['linear', 'quadratic', 'cubic', '4th', '5th'][o - 1] }));
const pts = (order: number, t: number) => pickPoints(T, t, order);

/** v(t) at the chosen order, for the error against the order below. */
function valueAt(order: number, t: number): number {
  const idx = pts(order, t);
  return polyEval(directCoeffs(idx.map((i) => T[i]), idx.map((i) => V[i])).a, t);
}

function DataPlot({ idx, poly, t, extra, yr = [0, 950] }: { idx: number[]; poly: (x: number) => number; t: number; extra?: (s: Scales) => ReactElement; yr?: [number, number] }) {
  const lo = T[idx[0]], hi = T[idx[idx.length - 1]];
  return (
    <Plot xr={[0, 30]} yr={yr} h={250} xl="t (s)" yl="v (m/s)" xstep={5}
      series={[
        { pts: sample(poly, 0, 30, 240), color: 'rgba(255,126,182,0.35)', width: 1.4, dash: '4 4' },
        { pts: sample(poly, lo, hi, 160), color: ACC, width: 2.4 },
      ]}
      dots={[
        ...T.map((x, i) => ({ x, y: V[i], color: idx.includes(i) ? AU : 'rgba(255,255,255,0.45)', r: idx.includes(i) ? 5 : 3.5 })),
        { x: t, y: poly(t), color: GR, r: 5.5 },
      ]}
      vlines={[{ v: t, color: 'rgba(131,193,103,0.5)', dash: '3 3', label: `t = ${fmt(t, 4)}` }]}
      extra={extra}
    />
  );
}

// ================================================================================================ direct

export function DirectLab({ arg }: { arg: string }) {
  const [order, setOrder] = useState(arg && /^[1-5]$/.test(arg) ? arg : '3');
  const [t, setT] = useState(16);
  const [range, setRange] = useState<[number, number]>([11, 16]);
  const o = Number(order);
  const idx = pts(o, t);
  const xs = idx.map((i) => T[i]), ys = idx.map((i) => V[i]);
  const { V: Vm, a } = useMemo(() => directCoeffs(xs, ys), [xs.join(), ys.join()]);
  const poly = (x: number) => polyEval(a, x);
  const vt = poly(t);
  const acc = polyEval(polyDeriv(a), t);
  const lo = Math.max(xs[0], range[0]), hi = Math.min(xs[xs.length - 1], range[1]);
  const dist = hi > lo ? polyIntegral(a, lo, hi) : 0;
  const prev = o > 1 ? valueAt(o - 1, t) : null;
  const shade = (s: Scales) => {
    if (!(hi > lo)) return <g />;
    const P = sample(poly, lo, hi, 60);
    const d = `M${s.x(lo)},${s.y(0)} ` + P.map(([x, y]) => `L${s.x(x)},${s.y(y)}`).join(' ') + ` L${s.x(hi)},${s.y(0)} Z`;
    return <path d={d} fill="rgba(88,196,221,0.14)" stroke="none" />;
  };

  return (
    <Panel
      title="The direct method: solve for the coefficients"
      sub="Through n + 1 points fit y = a₀ + a₁t + … + aₙtⁿ: each point gives one linear equation, so solve the (Vandermonde) system."
      right={<Seg size="sm" value={order} onChange={setOrder} options={ORDERS} />}
      foot="Choose the points closest to t that also bracket it. Outside the chosen points the polynomial is only an extrapolation (dashed). Once you have the polynomial, differentiating gives acceleration and integrating gives distance."
    >
      <Row className="mb-2">
        <div className="w-72"><Slider value={t} min={0.5} max={29.5} step={0.5} onChange={setT} label="t" display={`${fmt(t, 4)} s`} /></div>
        <div className="w-64"><Slider value={range[0]} min={0} max={range[1] - 0.5} step={0.5} onChange={(v) => setRange([v, range[1]])} label="distance from" display={`${fmt(range[0], 4)} s`} /></div>
        <div className="w-64"><Slider value={range[1]} min={range[0] + 0.5} max={30} step={0.5} onChange={(v) => setRange([range[0], v])} label="to" display={`${fmt(range[1], 4)} s`} /></div>
      </Row>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0"><DataPlot idx={idx} poly={poly} t={t} extra={shade} /></div>
        <div className="flex min-w-0 flex-col gap-2">
          <Sub>Points used: t = {xs.map((x) => fmt(x, 4)).join(', ')}</Sub>
          <div className="flex flex-wrap items-center gap-2 overflow-x-auto py-1">
            <MatrixView A={Vm} sig={5} dimZero={false} size="sm" />
            <VecView v={ys} sig={6} tone="au" />
          </div>
          <div className="flex flex-col gap-0.5 font-mono text-[12.5px]">
            {a.map((c, i) => <span key={i} className="text-ink">a{i} = {fmt(c, 6)}</span>)}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5"><div className="text-[11px] text-ink-mute">v({fmt(t, 4)})</div><div className="font-mono text-[14px] text-mi">{fmt(vt, 6)} m/s</div></div>
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5"><div className="text-[11px] text-ink-mute">error vs order {o - 1}</div><div className="font-mono text-[14px] text-ink">{prev === null ? '—' : `${fmt(approxErr(vt, prev), 4)} %`}</div></div>
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5"><div className="text-[11px] text-ink-mute">acceleration v′({fmt(t, 4)})</div><div className="font-mono text-[14px] text-ink">{fmt(acc, 5)} m/s²</div></div>
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5"><div className="text-[11px] text-ink-mute">distance {fmt(lo, 4)} → {fmt(hi, 4)} s</div><div className="font-mono text-[14px] text-cy">{hi > lo ? `${fmt(dist, 5)} m` : 'outside the points'}</div></div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ Lagrange

const WCOL = [CY, AU, PU, GR, CO, ACC];

export function LagrangeLab({ arg }: { arg: string }) {
  const [order, setOrder] = useState(arg && /^[1-5]$/.test(arg) ? arg : '2');
  const [t, setT] = useState(16);
  const o = Number(order);
  const idx = pts(o, t);
  const xs = idx.map((i) => T[i]), ys = idx.map((i) => V[i]);
  const w = lagrangeWeights(xs, t);
  const value = w.reduce((s, wi, i) => s + wi * ys[i], 0);
  const lo = xs[0], hi = xs[xs.length - 1];
  const wr: [number, number] = [Math.min(-0.5, ...xs.map((_, i) => Math.min(...sample((x) => lagrangeWeights(xs, x)[i], lo, hi, 60).map((p) => p[1])))), Math.max(1.3, ...xs.map((_, i) => Math.max(...sample((x) => lagrangeWeights(xs, x)[i], lo, hi, 60).map((p) => p[1]))))];

  return (
    <Panel
      title="Lagrange: the interpolant as a weighted average of the data"
      sub="Lᵢ(t) = Π (t − tⱼ)/(tᵢ − tⱼ) over j ≠ i is 1 at tᵢ and 0 at every other point; then v(t) = Σ Lᵢ(t) v(tᵢ)."
      right={<Seg size="sm" value={order} onChange={setOrder} options={ORDERS} />}
      foot="The weights always add up to 1. No system of equations is solved: the polynomial is written down directly, which is why Lagrange is handy by hand but has to start again from scratch if a point is added."
    >
      <Row className="mb-2"><div className="w-72"><Slider value={t} min={0.5} max={29.5} step={0.5} onChange={setT} label="t" display={`${fmt(t, 4)} s`} /></div></Row>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Sub>The weight functions on [{fmt(lo, 4)}, {fmt(hi, 4)}]</Sub>
          <Plot xr={[lo, hi]} yr={wr} h={230} xl="t (s)" yl="Lᵢ(t)"
            series={xs.map((_, i) => ({ pts: sample((x) => lagrangeWeights(xs, x)[i], lo, hi, 160), color: WCOL[i], width: 2, label: `L${i}` }))}
            dots={w.map((wi, i) => ({ x: t, y: wi, color: WCOL[i], r: 4.5 }))}
            vlines={t >= lo && t <= hi ? [{ v: t, color: 'rgba(255,255,255,0.35)', dash: '3 3' }] : []}
            hlines={[{ v: 0, color: 'rgba(255,255,255,0.25)' }, { v: 1, color: 'rgba(255,255,255,0.15)', dash: '2 4' }]} />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Sub>At t = {fmt(t, 4)} s</Sub>
          {xs.map((x, i) => (
            <div key={i} className="grid grid-cols-[6.5rem_1fr_6rem] items-center gap-2 font-mono text-[12px]">
              <span style={{ color: WCOL[i] }}>L{i}({fmt(t, 4)}) = {fmt(w[i], 4)}</span>
              <div className="relative h-3 rounded bg-white/[0.05]">
                <div className="absolute top-0 h-3 rounded" style={{ left: w[i] >= 0 ? '50%' : `${50 + Math.max(-50, w[i] * 50)}%`, width: `${Math.min(50, Math.abs(w[i]) * 50)}%`, background: WCOL[i] }} />
                <div className="absolute left-1/2 top-[-2px] h-4 w-px bg-white/30" />
              </div>
              <span className="text-right text-ink-dim">× {fmt(ys[i], 6)}</span>
            </div>
          ))}
          <div className="mt-1 rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-2 font-mono text-[12.5px] leading-relaxed">
            <div className="text-ink-dim">Σ Lᵢ = {fmt(w.reduce((s, v) => s + v, 0), 6)}</div>
            <div className="text-ink">v({fmt(t, 4)}) = {w.map((wi, i) => `(${fmt(wi, 4)})(${fmt(ys[i], 5)})`).join(' + ')}</div>
            <div className="text-mi">= {fmt(value, 6)} m/s</div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ divided differences

export function DividedLab({ arg }: { arg: string }) {
  const [order, setOrder] = useState(arg && /^[1-5]$/.test(arg) ? arg : '3');
  const [t, setT] = useState(16);
  const o = Number(order);
  const idx = pts(o, t);
  const xs = idx.map((i) => T[i]), ys = idx.map((i) => V[i]);
  const { table, b } = useMemo(() => dividedDiffs(xs, ys), [xs.join(), ys.join()]);
  const cells: { m: number; i: number }[] = [];
  for (let m = 1; m <= o; m++) for (let i = 0; i + m <= o; i++) cells.push({ m, i });
  const total = cells.length + b.length + 1;
  const s = useSteps(total, { resetKey: `${order}|${t}`, interval: 1000 });
  const shownCells = Math.min(cells.length, s.i);
  const ev = newtonEval(xs, b, t);
  const terms = s.i >= cells.length ? Math.min(b.length, s.i - cells.length + 1) : 0;
  const cur = s.i < cells.length ? cells[s.i] : null;
  const visible = (m: number, i: number) => m === 0 || cells.findIndex((c) => c.m === m && c.i === i) < shownCells;
  const name = (m: number, i: number) => `f[${Array.from({ length: m + 1 }, (_, k) => `t${i + m - k}`).join(',')}]`;

  return (
    <Panel
      title="Newton's divided differences: a table you can extend"
      sub="Each entry is (entry below-left − entry above-left) ÷ (difference of the outer t's). The top diagonal gives b₀, b₁, b₂, …"
      right={<Seg size="sm" value={order} onChange={setOrder} options={ORDERS} />}
      foot="v(t) = b₀ + b₁(t − t₀) + b₂(t − t₀)(t − t₁) + … . Adding a data point adds one row to the table and one term to the sum; everything already computed stays."
    >
      <Row className="mb-2"><div className="w-72"><Slider value={t} min={0.5} max={29.5} step={0.5} onChange={setT} label="t" display={`${fmt(t, 4)} s`} /></div></Row>
      <div className="overflow-x-auto py-1">
        <div className="inline-grid gap-x-2 gap-y-0.5 font-mono text-[12px]" style={{ gridTemplateColumns: `4.2rem repeat(${o + 1}, minmax(5.4rem, auto))`, gridTemplateRows: `auto repeat(${2 * o + 1}, 1.15rem)` }}>
          <div className="text-ink-mute">t</div>
          {Array.from({ length: o + 1 }, (_, m) => <div key={m} className="text-center text-ink-mute">{m === 0 ? 'v(t)' : `${m}${m === 1 ? 'st' : m === 2 ? 'nd' : m === 3 ? 'rd' : 'th'} difference`}</div>)}
          {xs.map((x, i) => <div key={`t${i}`} style={{ gridColumn: 1, gridRow: 2 + 2 * i }} className="text-ink-dim">{fmt(x, 4)}</div>)}
          {table.map((col, m) => col.map((v, i) => (
            <div key={`${m}-${i}`} style={{ gridColumn: 2 + m, gridRow: 2 + 2 * i + m }} title={name(m, i)}
              className={`rounded px-1.5 text-right ${!visible(m, i) ? 'text-transparent' : i === 0 ? 'bg-accent/[0.14] text-accent' : cur && cur.m === m && cur.i === i ? 'bg-au/[0.15] text-au' : cur && cur.m - 1 === m && (i === cur.i || i === cur.i + 1) ? 'bg-cy/[0.12] text-cy' : 'text-ink'}`}>
              {fmt(v, 6)}
            </div>
          )))}
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <StepBar s={s} />
        <Narration tone={cur ? 'au' : terms === b.length ? 'mi' : 'ac'}>
          <Inline text={cur
            ? `$${name(cur.m, cur.i).replace(/t(\d)/g, 't_$1')} = \\dfrac{${fmt(table[cur.m - 1][cur.i + 1], 6)} - (${fmt(table[cur.m - 1][cur.i], 6)})}{${fmt(xs[cur.i + cur.m], 4)} - ${fmt(xs[cur.i], 4)}} = ${fmt(table[cur.m][cur.i], 6)}$`
            : `Newton form at t = ${fmt(t, 4)}: ${ev.terms.slice(0, Math.max(1, terms)).map((v, m) => `${m === 0 ? '' : v < 0 ? '− ' : '+ '}${fmt(Math.abs(v), 6)}`).join(' ')} = **${fmt(ev.terms.slice(0, Math.max(1, terms)).reduce((s2, v) => s2 + v, 0), 6)} m/s**${terms === b.length ? '' : ' (more terms to come)'}.`} />
        </Narration>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 font-mono text-[12px]">
        {b.map((bm, m) => <span key={m} className={`rounded-md border px-2 py-1 ${m < terms ? 'border-accent/40 text-accent' : 'border-white/[0.08] text-ink-mute'}`}>b{m} = {fmt(bm, 6)}</span>)}
      </div>
    </Panel>
  );
}

