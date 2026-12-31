// Lectures 4.1–4.3: the trapezoidal rule, Simpson's 1/3 rule and Simpson's 3/8 rule (with the mixed
// scheme), drawn as the straight lines, parabolas and cubics they really integrate.
import { ReactElement, useMemo, useState } from 'react';
import { Panel, Slider } from '../../../kit/components/ui';
import { Plot, sample, type Scales } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { Tex } from '../../../kit/components/Tex';
import { INTEGRANDS, trapezium, simpson13, simpson38, mixedSimpson, splitSegments, nodes, trueErr, type Integrand } from '../engine/quad';
import { lagrangeEval } from '../engine/interp';
import { Picker, Row, Sub, Note, fmt, MiniBtn, ACC, AU } from './common';

const IDS = ['rocket', 'hump', 'rsqrt', 'gauss', 'cubic'];
const opts = IDS.map((v) => ({ v, label: INTEGRANDS[v].label }));

function yRange(F: Integrand): [number, number] {
  const ys = sample(F.f, F.a + (F.id === 'rsqrt' ? 0.02 : 0), F.b, 200).map((p) => p[1]);
  const hi = Math.max(...ys), lo = Math.min(0, ...ys);
  return [lo, F.id === 'rsqrt' ? 7.5 : hi * 1.1];
}

function Readouts({ F, approx, prev, label }: { F: Integrand; approx: number; prev?: number | null; label: string }) {
  const { Et, et } = trueErr(F.exact, approx);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[
        [label, fmt(approx, 7), 'text-accent'],
        ['exact', fmt(F.exact, 7), 'text-ink'],
        ['true error Eₜ', fmt(Et, 4), Math.abs(et) < 0.1 ? 'text-mi' : 'text-au'],
        ['|εₜ|', `${fmt(et, 4)} %`, Math.abs(et) < 0.1 ? 'text-mi' : 'text-au'],
      ].map(([k, v, c]) => (
        <div key={k} className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5"><div className="text-[11px] text-ink-mute">{k}</div><div className={`font-mono text-[13.5px] ${c}`}>{v}{F.unit && k !== '|εₜ|' ? ` ${F.unit}` : ''}</div></div>
      ))}
      {prev !== undefined && prev !== null && <div className="col-span-2 text-[11.5px] text-ink-mute sm:col-span-4">approximate error against the previous n: {fmt(Math.abs((approx - prev) / approx) * 100, 4)} %</div>}
    </div>
  );
}

/** Shaded pieces: each piece integrates a polynomial through k + 1 nodes (k = 1 straight line, 2 parabola, 3 cubic). */
function pieces(F: Integrand, xs: number[], k: number, from: number, to: number, color: string) {
  return (s: Scales) => {
    const out: ReactElement[] = [];
    for (let i = from; i + k <= to; i += k) {
      const px = xs.slice(i, i + k + 1);
      const py = px.map(F.f);
      const curve = sample((x) => lagrangeEval(px, py, x), px[0], px[px.length - 1], 40);
      const d = `M${s.x(px[0])},${s.y(0)} ` + curve.map(([x, y]) => `L${s.x(x)},${s.y(y)}`).join(' ') + ` L${s.x(px[px.length - 1])},${s.y(0)} Z`;
      out.push(<path key={`a${i}`} d={d} fill={color} fillOpacity={(i / k) % 2 ? 0.16 : 0.26} stroke={color} strokeWidth={1.3} />);
    }
    xs.slice(from, to + 1).forEach((x, j) => out.push(<line key={`l${j}`} x1={s.x(x)} x2={s.x(x)} y1={s.y(0)} y2={s.y(F.f(x))} stroke={color} strokeOpacity={0.5} strokeWidth={1} />));
    return <g>{out}</g>;
  };
}

function CurvePlot({ F, layers, xsDots }: { F: Integrand; layers: ((s: Scales) => ReactElement)[]; xsDots: number[] }) {
  return (
    <Plot xr={[F.a, F.b]} yr={yRange(F)} h={250} xl={F.xname} yl={`f(${F.xname})`}
      under={(s) => <g>{layers.map((L, i) => <g key={i}>{L(s)}</g>)}</g>}
      series={[{ pts: sample(F.f, F.a + (F.id === 'rsqrt' ? 0.01 : 0), F.b, 300), color: '#E6EDF3', width: 2 }]}
      dots={xsDots.map((x) => ({ x, y: Math.min(F.f(x), yRange(F)[1]), color: AU, r: 3.4 }))} />
  );
}

// ================================================================================================ trapezium

export function TrapLab({ arg }: { arg: string }) {
  const [id, setId] = useState(INTEGRANDS[arg] ? arg : 'rocket');
  const [n, setN] = useState(2);
  const F = INTEGRANDS[id];
  const xs = nodes(F.a, F.b, n);
  const I = trapezium(F.f, F.a, F.b, n);
  const prev = n > 1 ? trapezium(F.f, F.a, F.b, n - 1) : null;
  const doubling = useMemo(() => [1, 2, 4, 8, 16, 32, 64].map((m) => ({ m, I: trapezium(F.f, F.a, F.b, m) })), [F]);

  return (
    <Panel
      title="The trapezoidal rule: straight lines under the curve"
      sub="One segment: (b − a)·[f(a) + f(b)]/2. With n segments of width h: (h/2)·[f(a) + 2Σ f(a + ih) + f(b)]."
      right={<Picker value={id} onChange={(v) => { setId(v); setN(2); }} options={opts} label="Integral" />}
      foot="The true error is −(b − a)³ f″(ζ)/(12n²): it falls like 1/n², so doubling the segments cuts it to about a quarter. That pattern is what Romberg integration later exploits."
    >
      <div className="mb-2 overflow-x-auto text-[13px]"><Tex>{F.tex}</Tex></div>
      <Row className="mb-2">
        <div className="w-72"><Slider value={n} min={1} max={64} step={1} onChange={(v) => setN(Math.round(v))} label="segments n" display={String(n)} /></div>
        <MiniBtn onClick={() => setN(Math.max(1, Math.floor(n / 2)))}>÷ 2</MiniBtn>
        <MiniBtn onClick={() => setN(Math.min(64, n * 2))}>× 2</MiniBtn>
      </Row>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0"><CurvePlot F={F} layers={[pieces(F, xs, 1, 0, n, ACC)]} xsDots={xs} /></div>
        <div className="min-w-0">
          <Sub>Doubling the segments</Sub>
          <div className="overflow-x-auto rounded-lg border border-white/[0.07]">
            <table className="w-full text-right font-mono text-[12px]">
              <thead><tr className="border-b border-white/[0.07] text-ink-mute"><th className="px-2 py-1.5 text-left font-normal">n</th><th className="px-2 py-1.5 font-normal">value</th><th className="px-2 py-1.5 font-normal">Eₜ</th><th className="px-2 py-1.5 font-normal">Eₜ(n/2) ÷ Eₜ(n)</th></tr></thead>
              <tbody>
                {doubling.map((r, i) => {
                  const E = F.exact - r.I;
                  const ratio = i ? (F.exact - doubling[i - 1].I) / E : NaN;
                  return (
                    <tr key={r.m} className={`border-b border-white/[0.04] ${r.m === n ? 'bg-accent/[0.08]' : ''}`}>
                      <td className="px-2 py-1 text-left text-ink-mute">{r.m}</td>
                      <td className="px-2 py-1 text-ink">{fmt(r.I, 7)}</td>
                      <td className="px-2 py-1 text-ink-dim">{fmt(E, 4)}</td>
                      <td className="px-2 py-1 text-cy">{Number.isNaN(ratio) ? '—' : fmt(ratio, 3)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {id === 'rsqrt' && <div className="mt-2 text-[12px] text-ink-dim"><Inline text="Here $f''$ is unbounded at 0, so the error falls only like $1/\sqrt n$ — the ratio is near $\sqrt2 \approx 1.41$, not 4." /></div>}
        </div>
      </div>
      <div className="mt-3"><Readouts F={F} approx={I} prev={prev} label={`trapezium, n = ${n}`} /></div>
    </Panel>
  );
}

// ================================================================================================ Simpson 1/3

export function SimpsonLab({ arg }: { arg: string }) {
  const [id, setId] = useState(INTEGRANDS[arg] ? arg : 'rocket');
  const [n, setN] = useState(2);
  const F = INTEGRANDS[id];
  const xs = nodes(F.a, F.b, n);
  const I = simpson13(F.f, F.a, F.b, n);
  const It = trapezium(F.f, F.a, F.b, n);
  const prev = n > 2 ? simpson13(F.f, F.a, F.b, n - 2) : null;
  const doubling = useMemo(() => [2, 4, 8, 16, 32].map((m) => ({ m, I: simpson13(F.f, F.a, F.b, m), T: trapezium(F.f, F.a, F.b, m) })), [F]);

  return (
    <Panel
      title="Simpson's 1/3 rule: a parabola over every pair of segments"
      sub="Two segments: (h/3)·[f(x₀) + 4f(x₁) + f(x₂)]. With n even: (h/3)·[f(x₀) + 4Σ odd + 2Σ even + f(xₙ)]."
      right={<Picker value={id} onChange={(v) => { setId(v); setN(2); }} options={opts} label="Integral" />}
      foot="The error is −(b − a)⁵ f⁗/(90n⁴): it falls like 1/n⁴, so doubling n divides it by about 16, and the rule is exact for cubics — one degree more than you might expect."
    >
      <div className="mb-2 overflow-x-auto text-[13px]"><Tex>{F.tex}</Tex></div>
      <Row className="mb-2">
        <div className="w-72"><Slider value={n} min={2} max={32} step={2} onChange={(v) => setN(Math.max(2, 2 * Math.round(v / 2)))} label="segments n (even)" display={String(n)} /></div>
        <MiniBtn onClick={() => setN(Math.max(2, n / 2 - ((n / 2) % 2)))}>÷ 2</MiniBtn>
        <MiniBtn onClick={() => setN(Math.min(32, n * 2))}>× 2</MiniBtn>
      </Row>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0"><CurvePlot F={F} layers={[pieces(F, xs, 2, 0, n, ACC)]} xsDots={xs} /></div>
        <div className="min-w-0">
          <Sub>Simpson against the trapezium, same points</Sub>
          <div className="overflow-x-auto rounded-lg border border-white/[0.07]">
            <table className="w-full text-right font-mono text-[12px]">
              <thead><tr className="border-b border-white/[0.07] text-ink-mute"><th className="px-2 py-1.5 text-left font-normal">n</th><th className="px-2 py-1.5 font-normal">Simpson Eₜ</th><th className="px-2 py-1.5 font-normal">ratio</th><th className="px-2 py-1.5 font-normal">trapezium Eₜ</th></tr></thead>
              <tbody>
                {doubling.map((r, i) => {
                  const E = F.exact - r.I;
                  const ratio = i ? (F.exact - doubling[i - 1].I) / E : NaN;
                  return (
                    <tr key={r.m} className={`border-b border-white/[0.04] ${r.m === n ? 'bg-accent/[0.08]' : ''}`}>
                      <td className="px-2 py-1 text-left text-ink-mute">{r.m}</td>
                      <td className="px-2 py-1 text-accent">{fmt(E, 4)}</td>
                      <td className="px-2 py-1 text-ink-dim">{Number.isNaN(ratio) || !Number.isFinite(ratio) ? '—' : fmt(ratio, 3)}</td>
                      <td className="px-2 py-1 text-cy">{fmt(F.exact - r.T, 4)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-[12px] text-ink-dim">Trapezium with n = {n}: <span className="font-mono text-cy">{fmt(It, 7)}</span> (error {fmt(F.exact - It, 4)}).</div>
        </div>
      </div>
      <div className="mt-3"><Readouts F={F} approx={I} prev={prev} label={`Simpson 1/3, n = ${n}`} /></div>
      {id === 'cubic' && <div className="mt-3"><Note tone="mi">{`For a cubic the fourth derivative is 0, so Simpson's 1/3 rule gives the exact answer, 8, even with n = 2.`}</Note></div>}
    </Panel>
  );
}

// ================================================================================================ Simpson 3/8 and mixed

export function Simpson38Lab({ arg }: { arg: string }) {
  const [id, setId] = useState(INTEGRANDS[arg] ? arg : 'rocket');
  const [n, setN] = useState(7);
  const F = INTEGRANDS[id];
  const split = splitSegments(n)!;
  const xs = nodes(F.a, F.b, n);
  const mixed = mixedSimpson(F.f, F.a, F.b, split.n1, split.n2);
  const pure13 = n % 2 === 0 ? simpson13(F.f, F.a, F.b, n) : null;
  const pure38 = n % 3 === 0 ? simpson38(F.f, F.a, F.b, n) : null;

  return (
    <Panel
      title="Simpson's 3/8 rule, and mixing it with the 1/3 rule"
      sub="Three segments: (3h/8)·[f(x₀) + 3f(x₁) + 3f(x₂) + f(x₃)]: a cubic through four points. It needs n to be a multiple of 3."
      right={<Picker value={id} onChange={setId} options={opts} label="Integral" />}
      foot="For an odd n that is not a multiple of 3 — say 7 — use the 1/3 rule on the first n − 3 segments and the 3/8 rule on the last 3. Each single 3/8 application has error −(b − a)⁵ f⁗/6480, a little smaller than the 1/3 rule's (b − a)⁵/2880 for its own interval, but it costs more function values."
    >
      <div className="mb-2 overflow-x-auto text-[13px]"><Tex>{F.tex}</Tex></div>
      <Row className="mb-2"><div className="w-72"><Slider value={n} min={2} max={15} step={1} onChange={(v) => setN(Math.round(v))} label="segments n" display={String(n)} /></div>
        <span className="text-[12px] text-ink-dim">{split.n1 ? <><span className="text-accent">1/3 rule</span> on {split.n1} segment{split.n1 > 1 ? 's' : ''}</> : null}{split.n1 && split.n2 ? ' + ' : ''}{split.n2 ? <><span className="text-au">3/8 rule</span> on {split.n2}</> : null}</span>
      </Row>
      <CurvePlot F={F} layers={[pieces(F, xs, 2, 0, split.n1, ACC), pieces(F, xs, 3, split.n1, n, AU)]} xsDots={xs} />
      <div className="mt-3"><Readouts F={F} approx={mixed.I} label={split.n1 && split.n2 ? `mixed, n = ${n}` : split.n2 ? `3/8 rule, n = ${n}` : `1/3 rule, n = ${n}`} /></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5 font-mono text-[12px]"><div className="text-[11px] text-ink-mute">I₁ (1/3 part)</div><span className="text-accent">{split.n1 ? fmt(mixed.I1, 7) : '—'}</span></div>
        <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5 font-mono text-[12px]"><div className="text-[11px] text-ink-mute">I₂ (3/8 part)</div><span className="text-au">{split.n2 ? fmt(mixed.I2, 7) : '—'}</span></div>
        <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5 font-mono text-[12px]"><div className="text-[11px] text-ink-mute">h = (b − a)/n</div><span className="text-ink">{fmt(mixed.h, 6)}</span></div>
      </div>
      <div className="mt-2 text-[12px] text-ink-dim">
        {pure13 !== null && <>All 1/3 with n = {n}: <span className="font-mono text-ink">{fmt(pure13, 7)}</span> (error {fmt(F.exact - pure13, 3)}). </>}
        {pure38 !== null && <>All 3/8 with n = {n}: <span className="font-mono text-ink">{fmt(pure38, 7)}</span> (error {fmt(F.exact - pure38, 3)}).</>}
      </div>
    </Panel>
  );
}

