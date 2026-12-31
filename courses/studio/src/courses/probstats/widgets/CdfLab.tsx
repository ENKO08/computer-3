// The CDF lab: F(x) = P(X ≤ x) drawn under the PMF or PDF it comes from, with a cursor that links
// the two (a running sum of bars, or the area to the left), and an interval tool that shows
// P(a < X ≤ b) = F(b) − F(a) — with the endpoint care that discrete variables need.
import { useState } from 'react';
import { Panel, Seg, Slider, Readout, Chip } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { PMFS, PDFS } from '../engine/data';
import { cdfAt, cdfSteps, total } from '../engine/prob';
import { ACC, CY, CO, Picker, Formula, both, n4, pf } from './common';

const DISC = ['ex5', 'ex6', 't3c4', 'try3', 't3c2', 't3c3', 'defects', 'dice', 't2p4'];
const CONT = ['ex7', 'tri', 'try4', 'sq', 'motor', 'profit', 'kx', 'inv9', 'react', 'u22', 'exp1', 'shelf', 'half', 'ex3', 'rain', 'pepsi'];
const fx = (x: number) => String(+x.toPrecision(4));

export function CdfLab({ arg = '' }: { arg?: string }) {
  const [k0, a0, b0] = arg.split(':');
  const start = DISC.includes(k0) || CONT.includes(k0) ? k0 : 'ex5';
  const [key, setKey] = useState(start);
  const disc = DISC.includes(key);
  return (
    <Panel
      title={disc ? 'A staircase CDF: running total of the PMF' : 'A smooth CDF: area to the left'}
      sub={disc ? PMFS[key].from : PDFS[key].from}
      right={<Picker value={key} onChange={setKey} options={[...DISC.map((v) => ({ v, label: `Discrete · ${PMFS[v].label}` })), ...CONT.map((v) => ({ v, label: `Continuous · ${PDFS[v].label}` }))]} />}
      foot={disc
        ? <Inline text="Each **jump** of $F$ is one probability of the PMF; between the values $F$ stays flat. The filled dot is the value *at* the jump — $F$ is right-continuous — which is why $P(X\le a)$ and $P(X<a)$ can differ." />
        : <Inline text="$F(x)$ is the shaded area up to $x$, so $F$ climbs fastest where the density is tallest and $f(x)=F'(x)$. For a continuous variable, $<$ and $\le$ give the same answers." />}
    >
      {disc ? <Disc k={key} a0={Number(a0)} b0={Number(b0)} /> : <Cont k={key} a0={Number(a0)} b0={Number(b0)} />}
    </Panel>
  );
}

type End = 'open' | 'closed';

function Disc({ k, a0, b0 }: { k: string; a0: number; b0: number }) {
  const P = PMFS[k];
  const { xs, ps } = P.d;
  const lo = Math.min(...xs), hi = Math.max(...xs);
  const pad = Math.max(1, (hi - lo) * 0.18);
  const xr: [number, number] = [lo - pad, hi + pad];
  const [x, setX] = useState((lo + hi) / 2);
  const [iv, setIv] = useState(Number.isFinite(a0) && Number.isFinite(b0));
  const [a, setA] = useState(Number.isFinite(a0) ? a0 : lo);
  const [b, setB] = useState(Number.isFinite(b0) ? b0 : hi);
  const [la, setLa] = useState<End>('open');
  const [rb, setRb] = useState<End>('closed');
  const steps = cdfSteps(P.d, xr[0]);
  const F = (v: number) => cdfAt(P.d, v);
  const pAt = (v: number) => ps.reduce((s, p, i) => s + (Math.abs(xs[i] - v) < 1e-9 ? p : 0), 0);
  const tot = total(P.d);
  // P(a ? X ? b) from F and the jumps at the ends
  const ivP = F(b) - F(a) + (la === 'closed' ? pAt(a) : 0) - (rb === 'open' ? pAt(b) : 0);
  const inIv = (v: number) => (la === 'closed' ? v >= a - 1e-9 : v > a + 1e-9) && (rb === 'closed' ? v <= b + 1e-9 : v < b - 1e-9);
  const lit = (v: number) => (iv ? inIv(v) : v <= x + 1e-9);
  const onP = (vx: number, kind: string) => { if (kind === 'down' || kind === 'move') setX(Math.max(xr[0], Math.min(xr[1], Math.round(vx * 20) / 20))); };
  const bw = Math.min(0.55, minGap(xs) * 0.5);
  const formula = `P(${fx(a)} ${la === 'closed' ? '\\le' : '<'} X ${rb === 'closed' ? '\\le' : '<'} ${fx(b)}) = F(${fx(b)}) - F(${fx(a)})${la === 'closed' ? ` + f(${fx(a)})` : ''}${rb === 'open' ? ` - f(${fx(b)})` : ''}`;
  return (
    <div className="space-y-2">
      <Formula tex={P.tex} />
      {Math.abs(tot - 1) > 1e-9 && <div className="rounded-lg border border-co/40 bg-co/[0.07] px-3 py-2 text-[13px] text-co">These probabilities add to {fx(tot)}, not 1, so the staircase stops at {fx(tot)} and never reaches 1. No CDF can do that — this PMF needs fixing before its CDF means anything (compare Tutorial 3 Q4, where f(0) = 0.2).</div>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <Plot xr={xr} yr={[0, Math.max(...ps) * 1.3]} h={150} xticks={xs.length <= 12 ? xs.map((v) => ({ v, label: fx(v) })) : undefined} yl="f(x)"
            bars={xs.map((v, i) => ({ x: v, y: ps[i], w: bw, color: lit(v) ? ACC : 'rgb(var(--t-ink) / 0.22)', opacity: 0.85, label: pf(ps[i]) }))}
            vlines={iv ? [] : [{ v: x, color: CY }]} onPointer={(vx, _y, kind) => onP(vx, kind)} />
          <Plot xr={xr} yr={[0, 1.12]} h={190} xticks={xs.length <= 12 ? xs.map((v) => ({ v, label: fx(v) })) : undefined} yticks={[0, 0.25, 0.5, 0.75, 1]} xl="x" yl="F(x)"
            steps={[{ pts: steps, color: ACC }]}
            hlines={iv ? [{ v: F(b) - (rb === 'open' ? pAt(b) : 0), color: CY }, { v: F(a) - (la === 'closed' ? pAt(a) : 0), color: CY }] : [{ v: F(x), color: CY, label: `F(${fx(x)}) = ${pf(F(x))}` }, { v: 1, color: 'rgb(var(--t-ink) / 0.18)' }]}
            vlines={iv ? [{ v: a, color: CY, label: 'a' }, { v: b, color: CY, label: 'b' }] : [{ v: x, color: CY }]}
            dots={iv ? [] : [{ x, y: F(x), r: 5, color: CY }]}
            extra={(S) => steps.slice(1).map(([vx, Fv], i) => <text key={i} x={S.x(vx) + 5} y={S.y((Fv + steps[i][1]) / 2) + 4} fontSize="10.5" fill="rgb(var(--t-dim))" fontFamily="JetBrains Mono, monospace">+{pf(Fv - steps[i][1])}</text>)}
            onPointer={(vx, _y, kind) => onP(vx, kind)} />
        </div>
        <div className="space-y-2">
          <Seg size="sm" value={iv ? 'iv' : 'x'} onChange={(v) => setIv(v === 'iv')} options={[{ v: 'x', label: 'Read F(x)' }, { v: 'iv', label: 'An interval' }]} />
          {!iv ? (
            <>
              <Slider label="x" value={x} min={xr[0]} max={xr[1]} step={0.05} onChange={setX} display={fx(x)} />
              <Readout label={`F(${fx(x)}) = P(X ≤ ${fx(x)})`} value={both(F(x))} tone="ac" />
              <Readout label={`P(X < ${fx(x)})`} value={both(F(x) - pAt(x))} tone="cy" />
              {pAt(x) > 0 && <p className="text-[12px] text-ink-mute">x sits on a jump of size {pf(pAt(x))}, so “≤” and “&lt;” differ by exactly that.</p>}
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-1">
                <Chip on={la === 'open'} onClick={() => setLa('open')}>a &lt; X</Chip><Chip on={la === 'closed'} onClick={() => setLa('closed')}>a ≤ X</Chip>
                <Chip on={rb === 'closed'} onClick={() => setRb('closed')}>X ≤ b</Chip><Chip on={rb === 'open'} onClick={() => setRb('open')}>X &lt; b</Chip>
              </div>
              <Slider label="a" value={a} min={xr[0]} max={xr[1]} step={0.05} onChange={setA} display={fx(a)} />
              <Slider label="b" value={b} min={xr[0]} max={xr[1]} step={0.05} onChange={setB} display={fx(b)} />
              <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[12.5px]"><Tex>{formula}</Tex></div>
              <Readout label="probability" value={both(Math.max(0, ivP))} tone="ac" />
            </>
          )}
          <div className="rounded-lg border border-ink/[0.07] bg-bg/50 px-3 py-2 font-mono text-[11.5px] leading-relaxed text-ink-dim">
            {steps.map(([vx, Fv], i) => <div key={i}>{i === 0 ? `x < ${fx(steps[1]?.[0] ?? 0)}` : i === steps.length - 1 ? `x ≥ ${fx(vx)}` : `${fx(vx)} ≤ x < ${fx(steps[i + 1][0])}`}: <span style={{ color: i === 0 ? undefined : ACC }}>F = {pf(Fv)}</span></div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function Cont({ k, a0, b0 }: { k: string; a0: number; b0: number }) {
  const d = PDFS[k];
  const F = d.F!;
  const [x, setX] = useState(Number.isFinite(a0) ? a0 : (d.a + d.b) / 2);
  const [iv, setIv] = useState(Number.isFinite(b0));
  const [a, setA] = useState(Number.isFinite(a0) ? a0 : d.a);
  const [b, setB] = useState(Number.isFinite(b0) ? b0 : d.b);
  const st = (d.xr[1] - d.xr[0]) / 400;
  const onP = (vx: number, kind: string) => { if (kind === 'down' || kind === 'move') setX(Math.max(d.xr[0], Math.min(d.xr[1], vx))); };
  const lo = Math.max(d.xr[0], d.lo), hiS = Math.min(d.xr[1], Number.isFinite(d.hi) ? d.hi : d.xr[1]);
  const piece = (p: number, q: number) => { const A = Math.max(p, lo), B = Math.min(q, hiS); return A < B ? sample(d.f, A, B, 200) : []; };
  const A = Math.min(a, b), B = Math.max(a, b);
  return (
    <div className="space-y-2">
      <Formula tex={d.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <Plot xr={d.xr} yr={d.yr} h={160} yl="f(x)"
            areas={[{ pts: iv ? piece(A, B) : piece(d.xr[0], x), color: ACC, opacity: 0.4 }]}
            series={[{ pts: sample(d.f, d.xr[0], d.xr[1], 500), color: 'rgb(var(--t-ink))', width: 2 }]}
            vlines={iv ? [{ v: A, color: CY }, { v: B, color: CY }] : [{ v: x, color: CY }]} onPointer={(vx, _y, kind) => onP(vx, kind)} />
          <Plot xr={d.xr} yr={[0, 1.12]} h={190} yticks={[0, 0.25, 0.5, 0.75, 1]} xl="x" yl="F(x)"
            series={[{ pts: sample(F, d.xr[0], d.xr[1], 500), color: ACC, width: 2.4 }]}
            hlines={iv ? [{ v: F(B), color: CY }, { v: F(A), color: CY }] : [{ v: F(x), color: CY, label: `F(${fx(x)}) = ${n4(F(x))}` }, { v: 1, color: 'rgb(var(--t-ink) / 0.18)' }]}
            vlines={iv ? [{ v: A, color: CY, label: 'a' }, { v: B, color: CY, label: 'b' }] : [{ v: x, color: CY }]}
            dots={iv ? [{ x: A, y: F(A), r: 4, color: CY }, { x: B, y: F(B), r: 4, color: CY }] : [{ x, y: F(x), r: 5, color: CY }]}
            extra={iv ? (S) => <g><line x1={S.x(B) + 10} x2={S.x(B) + 10} y1={S.y(F(A))} y2={S.y(F(B))} stroke={ACC} strokeWidth={2.5} /><text x={S.x(B) + 16} y={(S.y(F(A)) + S.y(F(B))) / 2 + 4} fontSize="11.5" fill={ACC} fontFamily="JetBrains Mono, monospace">{n4(F(B) - F(A))}</text></g> : undefined}
            onPointer={(vx, _y, kind) => onP(vx, kind)} />
        </div>
        <div className="space-y-2">
          <Seg size="sm" value={iv ? 'iv' : 'x'} onChange={(v) => setIv(v === 'iv')} options={[{ v: 'x', label: 'Read F(x)' }, { v: 'iv', label: 'An interval' }]} />
          <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[13px]"><Tex>{d.Ftex ?? 'F(x)'}</Tex></div>
          {!iv ? (
            <>
              <Slider label="x" value={x} min={d.xr[0]} max={d.xr[1]} step={st} onChange={setX} display={fx(x)} />
              <Readout label={`F(${fx(x)}) = P(X ≤ ${fx(x)})`} value={both(F(x))} tone="ac" />
              <Readout label={`P(X > ${fx(x)}) = 1 − F`} value={both(1 - F(x))} tone="cy" />
              <Readout label={`slope F′(${fx(x)}) = f(${fx(x)})`} value={n4(d.f(x))} />
            </>
          ) : (
            <>
              <Slider label="a" value={a} min={d.xr[0]} max={d.xr[1]} step={st} onChange={setA} display={fx(a)} />
              <Slider label="b" value={b} min={d.xr[0]} max={d.xr[1]} step={st} onChange={setB} display={fx(b)} />
              <div className="overflow-x-auto text-[12.5px]"><Tex>{`P(${fx(A)}<X\\le ${fx(B)})=F(${fx(B)})-F(${fx(A)})`}</Tex></div>
              <Readout label="probability" value={both(F(B) - F(A))} tone="ac" />
            </>
          )}
          {k === 'profit' && <p className="text-[12px] leading-relaxed" style={{ color: CO }}>Profit is in thousands of GH¢ and never exceeds 1 (GH¢1 000), so “less than GH¢2 000” is certain: F(2) = 1.</p>}
        </div>
      </div>
    </div>
  );
}

function minGap(xs: number[]) { const s = [...xs].sort((a, b) => a - b); let g = Infinity; for (let i = 1; i < s.length; i++) g = Math.min(g, s[i] - s[i - 1]); return Number.isFinite(g) ? g : 1; }
