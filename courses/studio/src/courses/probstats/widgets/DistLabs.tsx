// Explorers for the named discrete distributions in the slides: binomial (with the paths behind
// the coefficient), hypergeometric draws from an urn, the multinomial triangle, waiting times
// (geometric and negative binomial) and the Poisson, with the Poisson approximation to the binomial.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider, Readout, Btn, Icon } from '../../../kit/components/ui';
import { Plot } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import * as D from '../engine/prob';
import { ACC, CY, CO, MI, REL, Rel, Legend, both, n4 } from './common';

const relSeg = (rel: Rel, set: (r: Rel) => void) => <Seg size="sm" value={rel} onChange={set} options={(['eq', 'lt', 'le', 'gt', 'ge'] as Rel[]).map((r) => ({ v: r, label: REL[r].s }))} />;

// ================================================================================================ binomial
const BIN: Record<string, { n: number; p: number; rel: Rel; k: number; title: string; from: string }> = {
  coins: { n: 4, p: 0.5, rel: 'eq', k: 2, title: 'Four fair coins: two heads', from: 'Discrete slides · Binomial example 1' },
  defect: { n: 3, p: 0.1, rel: 'le', k: 1, title: 'Three items, 10% defective: at most one', from: 'Discrete slides · Binomial example 2' },
  mgf: { n: 6, p: 0.6, rel: 'ge', k: 1, title: 'From the MGF: Bin(6, 3/5), at least one', from: 'Discrete slides · Binomial example 3' },
  exam: { n: 12, p: 0.6, rel: 'eq', k: 7, title: 'Bin(12, 0.6) from Examples 14 and 16', from: 'Random variables slides · Examples 14 and 16' },
};

export function BinomLab({ arg = '' }: { arg?: string }) {
  // a preset name, or "n:p[:rel:k]"
  const m = /^(\d+):([\d.]+)(?::(eq|lt|le|gt|ge):(\d+))?$/.exec(arg);
  const base = BIN[arg] ?? (m ? { n: +m[1], p: +m[2], rel: (m[3] as Rel) ?? 'ge', k: m[4] ? +m[4] : 2, title: '', from: '' } : BIN.coins);
  const [n, setN] = useState(base.n);
  const [p, setP] = useState(base.p);
  const [rel, setRel] = useState<Rel>(base.rel);
  const [k, setK] = useState(base.k);
  const [preset, setPreset] = useState(BIN[arg] ? arg : m ? '' : 'coins');
  const load = (key: string) => { const b = BIN[key]; setPreset(key); setN(b.n); setP(b.p); setRel(b.rel); setK(b.k); };
  const kk = Math.min(k, n);
  const d = D.binom(n, p);
  const hit = (x: number) => REL[rel].f(x, kk);
  const pr = D.prob(d, hit);
  const mu = n * p, v = n * p * (1 - p);
  const paths = n <= 4 ? Array.from({ length: 2 ** n }, (_, i) => Array.from({ length: n }, (_, j) => ((i >> (n - 1 - j)) & 1 ? 'S' : 'F')).join('')) : [];
  const withK = paths.filter((s) => s.split('').filter((c) => c === 'S').length === kk);
  const term = `\\binom{${n}}{${kk}}(${n4(p)})^{${kk}}(${n4(1 - p)})^{${n - kk}} = ${D.comb(n, kk)}\\times${n4(p ** kk * (1 - p) ** (n - kk))} = ${n4(D.binomPmf(n, p, kk))}`;
  return (
    <Panel
      title="The binomial: successes in n independent trials"
      sub={BIN[preset]?.from ?? 'Choose n and p'}
      right={<Seg size="sm" value={preset} onChange={load} options={Object.keys(BIN).map((v) => ({ v, label: v === 'coins' ? 'Coins' : v === 'defect' ? 'Defects' : v === 'mgf' ? 'From MGF' : 'Bin(12, .6)' }))} />}
      foot={<Inline text="Four conditions make a binomial: a **fixed** number of trials $n$, each a success or failure, the **same** $p$ every time, and **independent** trials. Then $P(X=k)=\binom nk p^k(1-p)^{n-k}$, $E(X)=np$, $\operatorname{Var}(X)=np(1-p)$." />}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-2">
          <Plot xr={[-0.8, n + 0.8]} yr={[0, Math.max(...d.ps) * 1.25]} h={230} xticks={n <= 20 ? d.xs : undefined} xl="number of successes k" yl="P(X = k)"
            bars={d.xs.map((x, i) => ({ x, y: d.ps[i], w: 0.62, color: hit(x) ? ACC : CY, opacity: hit(x) ? 0.9 : 0.4, label: n <= 8 ? n4(d.ps[i]) : undefined }))}
            vlines={[{ v: mu, color: 'rgb(var(--t-ink))', label: `np = ${n4(mu)}` }]}
            onPointer={(x, _y, kind) => { if (kind === 'down') setK(Math.max(0, Math.min(n, Math.round(x)))); }} />
          <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <Slider label="n" value={n} min={1} max={40} step={1} onChange={(v) => { setN(v); setPreset(''); }} display={n} />
            <Slider label="p" value={p} min={0.01} max={0.99} step={0.01} onChange={(v) => { setP(v); setPreset(''); }} display={n4(p)} accent="cy" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-mute">
            <span>Event: X</span>{relSeg(rel, setRel)}
            <Slider value={kk} min={0} max={n} step={1} onChange={setK} display={kk} />
          </div>
        </div>
        <div className="space-y-2">
          <Readout label={`P(X ${REL[rel].s} ${kk})`} value={both(pr)} tone="ac" />
          <div className="grid grid-cols-2 gap-2">
            <Readout label="E(X) = np" value={n4(mu)} />
            <Readout label="Var = np(1 − p)" value={n4(v)} tone="cy" />
          </div>
          <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[12.5px]"><Tex>{`P(X=${kk})=${term}`}</Tex></div>
          {paths.length > 0 && (
            <div className="rounded-lg border border-ink/[0.07] bg-bg/50 p-2">
              <div className="mb-1 text-[12.5px] text-ink-mute">All {paths.length} sequences · {withK.length} with {kk} successes</div>
              <div className="flex flex-wrap gap-1">
                {paths.map((s) => {
                  const on = withK.includes(s);
                  return <span key={s} className={`rounded px-1 font-mono text-[11px] ${on ? 'bg-accent/20 text-accent' : 'text-ink-mute'}`}>{s}</span>;
                })}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-ink-dim">Each lit sequence has probability {n4(p ** kk * (1 - p) ** (n - kk))}; there are C({n}, {kk}) = {withK.length} of them.</div>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ hypergeometric urn
export function UrnLab({ arg = '' }: { arg?: string }) {
  const [N0, K0, n0] = (arg && arg !== 'cars' ? arg : '30:10:5').split(':').map(Number);
  const [N, setN] = useState(N0 || 30);
  const [K, setK] = useState(K0 || 10);
  const [n, setNn] = useState(n0 || 5);
  const [seed, setSeed] = useState(3);
  const KK = Math.min(K, N), nn = Math.min(n, N);
  const order = useMemo(() => { const g = D.rng(seed * 101 + N * 7 + KK); const a = Array.from({ length: N }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, nn); }, [seed, N, KK, nn]);
  const s = useSteps(nn + 1, { interval: 900, resetKey: `${seed}-${N}-${KK}-${nn}` });
  const drawn = order.slice(0, s.i);
  const marked = (i: number) => i < KK;
  const got = drawn.filter(marked).length;
  const leftK = KK - got, leftN = N - drawn.length;
  const h = D.hyper(N, KK, nn), b = D.binom(nn, KK / N);
  const [k, setKk] = useState(1);
  const kk = Math.min(k, nn);
  const mean = (nn * KK) / N, varH = nn * (KK / N) * (1 - KK / N) * ((N - nn) / (N - 1));
  const cols = Math.min(15, N);
  return (
    <Panel
      title="Sampling without replacement: the hypergeometric"
      sub="Discrete slides · car dealer: 30 cars, 10 compact, the next 5 sales"
      foot={<Inline text={`Without replacement each draw changes the odds for the next, so the draws are **not** independent and the binomial is wrong. The hypergeometric counts instead: $P(X=k)=\\dfrac{\\binom Kk\\binom{N-K}{n-k}}{\\binom Nn}$. When $N$ is large compared with $n$ the two nearly agree.`} />}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="min-w-0 space-y-2">
          <div className="grid gap-1 rounded-xl border border-ink/[0.07] bg-bg/40 p-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: N }, (_, i) => {
              const di = drawn.indexOf(i);
              const isM = marked(i);
              return (
                <span key={i} title={isM ? 'compact' : 'other'} className={`flex aspect-square items-center justify-center rounded-full border text-[9px] font-semibold transition-all ${di >= 0 ? 'scale-90 opacity-35' : ''} ${isM ? 'border-accent/70 bg-accent/30 text-accent' : 'border-ink/15 bg-ink/[0.05] text-ink-mute'}`}>
                  {di >= 0 ? di + 1 : ''}
                </span>
              );
            })}
          </div>
          <StepBar s={s} compact />
          <Narration>{s.i === 0 ? `${KK} of the ${N} are marked (compact). Press Play to sell ${nn} cars one at a time.` : `Draw ${s.i}: ${marked(order[s.i - 1]) ? '**compact**' : 'not compact'}. So far ${got} compact. The next draw is compact with probability ${leftN ? `${leftK}/${leftN} = ${n4(leftK / leftN)}` : '—'} — it changes every time.`}</Narration>
          <div className="flex flex-wrap items-center gap-2"><Btn tone="quiet" onClick={() => setSeed(seed + 1)}>{Icon.reset}New shuffle</Btn></div>
        </div>
        <div className="space-y-2">
          <Plot xr={[-0.7, nn + 0.7]} yr={[0, Math.max(...h.ps, ...b.ps) * 1.25]} h={210} w={340} xticks={h.xs} xl="compact cars k"
            bars={h.xs.map((x, i) => ({ x, y: h.ps[i], w: 0.55, color: x === kk ? ACC : CY, opacity: 0.8 }))}
            dots={b.xs.map((x, i) => ({ x, y: b.ps[i], r: 3.5, color: 'rgb(var(--t-ink))' }))}
            onPointer={(x, _y, kind) => { if (kind === 'down') setKk(Math.max(0, Math.min(nn, Math.round(x)))); }} />
          <Legend items={[{ c: CY, label: 'hypergeometric', box: true }, { c: 'rgb(var(--t-ink))', label: 'binomial (with replacement)' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Readout label={`P(X = ${kk})`} value={n4(h.ps[kk] ?? 0)} tone="ac" />
            <Readout label="binomial would say" value={n4(b.ps[kk] ?? 0)} />
            <Readout label="E(X) = nK/N" value={n4(mean)} tone="cy" />
            <Readout label="Var (with (N−n)/(N−1))" value={n4(varH)} tone="cy" />
          </div>
          <Slider label="N" value={N} min={5} max={60} step={1} onChange={(v) => { setN(v); setK(Math.min(K, v)); setNn(Math.min(n, v)); }} display={N} />
          <Slider label="K" value={KK} min={0} max={N} step={1} onChange={setK} display={KK} accent="cy" />
          <Slider label="n" value={nn} min={1} max={Math.min(15, N)} step={1} onChange={setNn} display={nn} accent="mi" />
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ multinomial
export function MultiLab() {
  const probs = [0.6, 0.3, 0.1];
  const names = ['defect-free', 'type X defect', 'type Y defect'];
  const n = 10;
  const [y1, setY1] = useState(5);
  const [y2, setY2] = useState(2);
  const Y2 = Math.min(y2, n - y1);
  const y3 = n - y1 - Y2;
  const coef = D.fact(n) / (D.fact(y1) * D.fact(Y2) * D.fact(y3));
  const one = probs[0] ** y1 * probs[1] ** Y2 * probs[2] ** y3;
  const P = coef * one;
  const cells: { a: number; b: number; p: number }[] = [];
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) cells.push({ a, b, p: D.multinomPmf([a, b, n - a - b], probs) });
  const maxP = Math.max(...cells.map((c) => c.p));
  const S = 22;
  return (
    <Panel
      title="Three outcomes per trial: the multinomial"
      sub="Discrete slides · 10 items: 60% defect-free, 30% type X, 10% type Y"
      foot={<Inline text="Each square is one way to split the 10 items: across = defect-free, up = type X, and type Y gets the rest. Brightness is probability. Each count on its own is binomial: $E(Y_i)=np_i$, $\operatorname{Var}(Y_i)=np_i(1-p_i)$." />}
    >
      <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
        <svg viewBox={`0 0 ${S * (n + 1) + 40} ${S * (n + 1) + 34}`} className="block w-full max-w-[300px] select-none" role="img" aria-label="multinomial probabilities">
          {cells.map((c) => (
            <rect key={`${c.a}-${c.b}`} x={30 + c.a * S} y={4 + (n - c.b) * S} width={S - 2} height={S - 2} rx={3}
              fill={c.a === y1 && c.b === Y2 ? ACC : CY} opacity={c.a === y1 && c.b === Y2 ? 1 : 0.08 + 0.92 * Math.sqrt(c.p / maxP)}
              stroke={c.a === y1 && c.b === Y2 ? 'rgb(var(--t-ink))' : 'none'} style={{ cursor: 'pointer' }} onClick={() => { setY1(c.a); setY2(c.b); }} />
          ))}
          {[0, 5, 10].map((v) => <text key={`x${v}`} x={30 + v * S + S / 2} y={S * (n + 1) + 18} fontSize="10" fill="rgb(var(--t-mute))" textAnchor="middle">{v}</text>)}
          {[0, 5, 10].map((v) => <text key={`y${v}`} x={22} y={4 + (n - v) * S + S / 2 + 3} fontSize="10" fill="rgb(var(--t-mute))" textAnchor="end">{v}</text>)}
          <text x={30 + (S * (n + 1)) / 2} y={S * (n + 1) + 32} fontSize="10.5" fill="rgb(var(--t-dim))" textAnchor="middle">defect-free y₁ →</text>
        </svg>
        <div className="min-w-0 space-y-2">
          <Slider label="y₁ defect-free" value={y1} min={0} max={n} step={1} onChange={(v) => { setY1(v); setY2(Math.min(Y2, n - v)); }} display={y1} />
          <Slider label="y₂ type X" value={Y2} min={0} max={n - y1} step={1} onChange={setY2} display={Y2} accent="cy" />
          <div className="text-[12.5px] text-ink-dim">y₃ type Y = 10 − y₁ − y₂ = <span className="font-mono text-ink">{y3}</span></div>
          <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[13px]"><Tex>{`\\frac{10!}{${y1}!\\,${Y2}!\\,${y3}!}(0.6)^{${y1}}(0.3)^{${Y2}}(0.1)^{${y3}} = ${coef}\\times ${D.fmtP(one, 4)} = ${n4(P)}`}</Tex></div>
          <p className="text-[12.5px] text-ink-dim"><span className="font-mono text-accent">{coef}</span> orderings of the {n} items give these counts; each ordering has the same probability.</p>
          <div className="grid grid-cols-3 gap-2">
            {names.map((nm, i) => <Readout key={nm} label={nm} value={`E ${n4(n * probs[i])} · Var ${n4(n * probs[i] * (1 - probs[i]))}`} tone={i === 2 ? 'co' : 'ink'} />)}
          </div>
          <p className="text-[12px] leading-relaxed" style={{ color: CO }}>The slide's last line uses p = 0.2 for type Y, giving 2 and 1.6. With the question's p₃ = 0.1 the values are E(Y₃) = 1 and Var(Y₃) = 0.9.</p>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ waiting: geometric and negative binomial
const WAIT: Record<string, { p: number; k: number; rel: Rel; m: number; title: string; from: string }> = {
  consign: { p: 0.1, k: 1, rel: 'lt', m: 4, title: 'Draw until a defective: fewer than 4 draws', from: 'Discrete slides · Geometric example 1' },
  die: { p: 1 / 6, k: 1, rel: 'gt', m: 20, title: 'Throw until a 6: more than 20 throws', from: 'Discrete slides · Geometric example 2' },
  oil: { p: 0.3, k: 4, rel: 'eq', m: 8, title: 'The 4th oil strike on the 8th well', from: 'Discrete slides · Negative binomial example' },
};

export function WaitLab({ arg = '' }: { arg?: string }) {
  // a preset name, "geo:p" or "nb:p:k"
  const g = /^geo:([\d.]+)$/.exec(arg), nb = /^nb:([\d.]+):(\d+)$/.exec(arg);
  const base = WAIT[arg] ?? (g ? { p: +g[1], k: 1, rel: 'gt' as Rel, m: 3, title: '', from: '' } : nb ? { p: +nb[1], k: +nb[2], rel: 'eq' as Rel, m: +nb[2] + 2, title: '', from: '' } : WAIT.consign);
  const [preset, setPreset] = useState(WAIT[arg] ? arg : g || nb ? '' : 'consign');
  const [p, setP] = useState(base.p);
  const [k, setK] = useState(base.k);
  const [rel, setRel] = useState<Rel>(base.rel);
  const [m, setM] = useState(base.m);
  const [count, setCount] = useState<'trials' | 'failures'>('trials');
  const [seed, setSeed] = useState(1);
  const load = (key: string) => { const b = WAIT[key]; setPreset(key); setP(b.p); setK(b.k); setRel(b.rel); setM(b.m); };
  const shift = count === 'failures' ? k : 0;
  const maxX = Math.max(m + 4 + shift, Math.ceil((k / p) * 2.6 + 6));
  const xs = Array.from({ length: maxX - k + 1 }, (_, i) => k + i);
  const ps = xs.map((x) => D.nbPmf(p, k, x));
  const hit = (x: number) => REL[rel].f(x - shift, m);
  const pr = rel === 'gt' || rel === 'ge'
    ? 1 - xs.reduce((s, x, i) => s + (!hit(x) ? ps[i] : 0), 0)
    : xs.reduce((s, x, i) => s + (hit(x) ? ps[i] : 0), 0);
  const mean = k / p, v = (k * (1 - p)) / (p * p);
  // one simulated run of trials until the k-th success
  const run = useMemo(() => { const g = D.rng(seed * 31 + Math.round(p * 1000) + k); const r: boolean[] = []; let s = 0; while (s < k && r.length < 400) { const ok = g() < p; r.push(ok); if (ok) s++; } return r; }, [seed, p, k]);
  const label = (x: number) => String(x - shift);
  return (
    <Panel
      title={k === 1 ? 'Waiting for the first success: the geometric' : `Waiting for the ${k}th success: the negative binomial`}
      sub={WAIT[preset]?.from ?? 'Choose p and k'}
      right={<Seg size="sm" value={preset} onChange={load} options={[{ v: 'consign', label: 'Defective item' }, { v: 'die', label: 'A six' }, { v: 'oil', label: 'Oil wells' }]} />}
      foot={<Inline text={k === 1 ? "Counting **trials until** the first success gives $P(X=x)=p(1-p)^{x-1}$, $x=1,2,\\dots$, with $E(X)=1/p$. Counting **failures before** it shifts everything down by one. Either way $P(X>x)=(1-p)^x$ for trials — and the past never matters (lack of memory)." : "The $k$th success lands on trial $x$ when the first $x-1$ trials hold exactly $k-1$ successes and trial $x$ is a success: $P(X=x)=\\binom{x-1}{k-1}p^k(1-p)^{x-k}$, with $E(X)=k/p$ and $\\operatorname{Var}(X)=k(1-p)/p^2$."} />}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-2">
          <Plot xr={[k - 0.8, maxX + 0.8]} yr={[0, Math.max(...ps) * 1.25]} h={220} xticks={xs.length <= 26 ? xs.map((x) => ({ v: x, label: label(x) })) : undefined}
            xl={count === 'trials' ? 'trial on which it happens' : 'failures before it happens'} yl="probability"
            bars={xs.map((x, i) => ({ x, y: ps[i], w: 0.62, color: hit(x) ? ACC : CY, opacity: hit(x) ? 0.9 : 0.4 }))}
            vlines={[{ v: mean, color: 'rgb(var(--t-ink))', label: `mean ${n4(mean - shift)}` }]}
            onPointer={(x, _y, kind) => { if (kind === 'down') setM(Math.max(0, Math.round(x) - shift)); }} />
          <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <Slider label="p" value={p} min={0.05} max={0.9} step={0.01} onChange={(v) => { setP(v); setPreset(''); }} display={n4(p)} accent="cy" />
            <Slider label="k" value={k} min={1} max={6} step={1} onChange={(v) => { setK(v); setPreset(''); }} display={k} accent="mi" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-mute">
            <span>Event: X</span>{relSeg(rel, setRel)}
            <Slider value={m} min={0} max={maxX} step={1} onChange={setM} display={m} />
            <Seg size="sm" value={count} onChange={setCount} options={[{ v: 'trials', label: 'X = trials' }, { v: 'failures', label: 'X = failures' }]} />
          </div>
          <div className="rounded-lg border border-ink/[0.07] bg-bg/40 p-2">
            <div className="mb-1 flex items-center justify-between text-[12.5px] text-ink-mute"><span>One simulated run · {run.length} trials</span><Btn tone="quiet" onClick={() => setSeed(seed + 1)}>{Icon.play}Run again</Btn></div>
            <div className="flex flex-wrap gap-[3px]">
              {run.map((ok, i) => <span key={i} className={`h-3.5 w-3.5 rounded-[3px] ${ok ? 'bg-accent' : 'bg-ink/[0.12]'}`} title={`trial ${i + 1}: ${ok ? 'success' : 'failure'}`} />)}
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <Readout label={`P(X ${REL[rel].s} ${m})`} value={both(pr)} tone="ac" />
          <div className="grid grid-cols-2 gap-2">
            <Readout label={count === 'trials' ? 'E(X) = k/p' : 'E(X) = k(1−p)/p'} value={n4(mean - shift)} />
            <Readout label="Var = k(1−p)/p²" value={n4(v)} tone="cy" />
          </div>
          {k === 1 && count === 'trials' && (rel === 'gt' || rel === 'ge') && <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[12.5px]"><Tex>{`P(X>${rel === 'ge' ? m - 1 : m})=(1-p)^{${rel === 'ge' ? m - 1 : m}}=${n4((1 - p) ** (rel === 'ge' ? m - 1 : m))}`}</Tex></div>}
          {k === 1 && <p className="text-[12px] leading-relaxed text-ink-mute"><Inline text={`**No memory:** after 10 failures the chance of waiting more than ${m} further trials is still $(1-p)^{${m}}=${n4((1 - p) ** m)}$ — exactly as at the start.`} /></p>}
          {preset === 'oil' && <p className="text-[12px] leading-relaxed" style={{ color: MI }}>For five producing wells the question's mean and variance use k = 5: E = 5/0.3 ≈ 16.67 wells, Var = 5(0.7)/0.09 ≈ 38.89. (The slide works them with k = 4.)</p>}
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ Poisson
export function PoissonLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<'rate' | 'approx'>(arg === 'taxes' || arg.startsWith('approx') ? 'approx' : 'rate');
  return (
    <Panel
      title={mode === 'rate' ? 'The Poisson: counts in an interval' : 'Poisson as a stand-in for a big binomial'}
      sub={mode === 'rate' ? 'Discrete slides · power surges: one every 12 hours on average' : 'Discrete slides · 9 000 tax forms, error rate 1 in 1 000'}
      right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'rate', label: 'Rate × time' }, { v: 'approx', label: 'Approximation' }]} />}
      foot={mode === 'rate'
        ? <Inline text="Events that happen at a steady average rate, independently, one at a time: the count in an interval is Poisson with mean $\mu=\text{rate}\times\text{length}$. $P(X=x)=\dfrac{\mu^xe^{-\mu}}{x!}$ and $E(X)=\operatorname{Var}(X)=\mu$." />
        : <Inline text="When $n$ is large and $p$ small, $\binom nx p^x(1-p)^{n-x}\approx\dfrac{\mu^xe^{-\mu}}{x!}$ with $\mu=np$ — the bars and dots become indistinguishable." />}
    >
      {mode === 'rate' ? <PoisRate /> : <PoisApprox />}
    </Panel>
  );
}

function PoisRate() {
  const [rate, setRate] = useState(1 / 12);
  const [len, setLen] = useState(24);
  const [rel, setRel] = useState<Rel>('le');
  const [k, setK] = useState(1);
  const mu = rate * len;
  const maxX = Math.max(8, Math.ceil(mu + 4 * Math.sqrt(mu) + 2));
  const d = D.pois(mu, maxX);
  const hit = (x: number) => REL[rel].f(x, k);
  const pr = rel === 'gt' || rel === 'ge' ? 1 - D.prob(d, (x) => !hit(x)) : D.prob(d, hit);
  const terms = Array.from({ length: k + 1 }, (_, x) => x);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 space-y-2">
        <Plot xr={[-0.8, maxX + 0.8]} yr={[0, Math.max(...d.ps) * 1.25]} h={220} xticks={maxX <= 24 ? d.xs : undefined} xl="number of events x" yl="P(X = x)"
          bars={d.xs.map((x, i) => ({ x, y: d.ps[i], w: 0.62, color: hit(x) ? ACC : CY, opacity: hit(x) ? 0.9 : 0.4, label: maxX <= 12 ? n4(d.ps[i]) : undefined }))}
          vlines={[{ v: mu, color: 'rgb(var(--t-ink))', label: `μ = ${n4(mu)}` }]}
          onPointer={(x, _y, kind) => { if (kind === 'down') setK(Math.max(0, Math.round(x))); }} />
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          <Slider label="rate / hour" value={rate} min={0.01} max={0.5} step={0.0025} onChange={setRate} display={rate === 1 / 12 ? '1/12' : n4(rate)} accent="cy" />
          <Slider label="hours" value={len} min={1} max={72} step={1} onChange={setLen} display={len} accent="mi" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-mute">
          <span>Event: X</span>{relSeg(rel, setRel)}
          <Slider value={k} min={0} max={maxX} step={1} onChange={setK} display={k} />
        </div>
      </div>
      <div className="space-y-2">
        <Readout label="μ = rate × length" value={`${n4(rate)} × ${len} = ${n4(mu)}`} tone="cy" />
        <Readout label={`P(X ${REL[rel].s} ${k})`} value={both(pr)} tone="ac" />
        {(rel === 'le' || rel === 'gt') && k <= 4 && (
          <div className="overflow-x-auto rounded-lg border border-ink/[0.07] bg-bg/50 px-2 py-1.5 text-[12px]">
            <Tex>{`P(X\\le ${k})=e^{-${n4(mu)}}\\left(${terms.map((x) => (x === 0 ? '1' : `\\tfrac{${n4(mu)}^{${x}}}{${x}!}`)).join('+')}\\right)=${n4(D.prob(d, (x) => x <= k))}`}</Tex>
          </div>
        )}
        {rel === 'gt' && <p className="text-[12px] text-ink-mute">then P(X &gt; {k}) = 1 − that = {n4(pr)}.</p>}
        <Btn tone="quiet" onClick={() => { setRate(1 / 12); setLen(24); setRel('le'); setK(1); }}>{Icon.reset}The surge question</Btn>
      </div>
    </div>
  );
}

function PoisApprox() {
  const [lgN, setLgN] = useState(Math.log10(9000));
  const [mu, setMu] = useState(9);
  const n = Math.round(10 ** lgN);
  const p = Math.min(0.99, mu / n);
  const maxX = Math.max(10, Math.ceil(mu + 4 * Math.sqrt(mu) + 2));
  const xs = Array.from({ length: maxX + 1 }, (_, x) => x);
  const bp = xs.map((x) => D.binomPmf(n, p, x));
  const pp = xs.map((x) => D.poisPmf(n * p, x));
  const err = Math.max(...xs.map((x, i) => Math.abs(bp[i] - pp[i])));
  const lt3b = bp.slice(0, 3).reduce((a, b) => a + b, 0), lt3p = pp.slice(0, 3).reduce((a, b) => a + b, 0);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 space-y-2">
        <Plot xr={[-0.8, maxX + 0.8]} yr={[0, Math.max(...bp, ...pp) * 1.25]} h={220} xticks={maxX <= 24 ? xs : undefined} xl="x" yl="probability"
          bars={xs.map((x, i) => ({ x, y: bp[i], w: 0.6, color: x < 3 ? ACC : CY, opacity: 0.6 }))}
          dots={xs.map((x, i) => ({ x, y: pp[i], r: 3.8, color: 'rgb(var(--t-ink))' }))} />
        <Legend items={[{ c: CY, label: `binomial (n = ${n}, p = ${D.fmtP(p, 3)})`, box: true }, { c: 'rgb(var(--t-ink))', label: `Poisson (μ = ${n4(n * p)})` }]} />
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          <Slider label="n" value={lgN} min={1} max={4.3} step={0.01} onChange={setLgN} display={n} accent="cy" />
          <Slider label="μ = np" value={mu} min={0.5} max={Math.min(20, n * 0.9)} step={0.1} onChange={setMu} display={n4(mu)} accent="mi" />
        </div>
      </div>
      <div className="space-y-2">
        <Readout label="P(X < 3), exact binomial" value={n4(lt3b)} tone="cy" />
        <Readout label="P(X < 3), Poisson" value={n4(lt3p)} tone="ac" />
        <Readout label="largest gap between bars and dots" value={D.fmtP(err, 2)} tone={err < 0.005 ? 'mi' : 'co'} />
        <p className="text-[12px] leading-relaxed text-ink-mute">Slide n down to 20 with μ = 9 and the fit gets worse: p = 0.45 is not “small”. The rule of thumb is n large, p small, np moderate.</p>
        <Btn tone="quiet" onClick={() => { setLgN(Math.log10(9000)); setMu(9); }}>{Icon.reset}The tax-form question</Btn>
      </div>
    </div>
  );
}

