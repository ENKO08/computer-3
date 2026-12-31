// Part 3 explorers: build a periodic wave from its harmonics, see the line spectrum of a pulse
// train turn into the Fourier transform as the period grows, and explore X(ω) for the pulse and
// exponential signals of Lecture 4 and the midsem.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider, Readout, Chip } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { WAVES, WAVE_KEYS, waveAt, partial, powerShare, sincPi, sincX } from '../engine/sig';
import { ft, envelope, cAbs, cArg, type Aperiodic } from '../engine/fourier';
import { ACC, CY, CO, MI, PU, DIM, Picker, Formula, Legend, fmt, piText } from './common';

// ================================================================================================ Fourier series builder
export function FourierLab({ arg = '' }: { arg?: string }) {
  const [key, setKey] = useState(WAVES[arg] ? arg : 'square01');
  const [N, setN] = useState(5);
  const [m, setM] = useState(1);
  const w = WAVES[key];
  const T = w.T, w0 = (2 * Math.PI) / T;
  const xr: [number, number] = [-T, T];
  const ticks = T === 2 ? [-2, -1, 0, 1, 2] : [{ v: -2 * Math.PI, label: '−2π' }, { v: -Math.PI, label: '−π' }, { v: 0, label: '0' }, { v: Math.PI, label: 'π' }, { v: 2 * Math.PI, label: '2π' }];
  const NB = 15;
  const coefs = Array.from({ length: NB + 1 }, (_, n) => ({ n, a: n === 0 ? w.a0 : w.an(n), b: n === 0 ? 0 : w.bn(n) }));
  const cmax = Math.max(...coefs.map((c) => Math.max(Math.abs(c.a), Math.abs(c.b)))) * 1.25;
  const share = useMemo(() => powerShare(w, N), [key, N]); // eslint-disable-line react-hooks/exhaustive-deps
  const even = coefs.every((c) => Math.abs(c.b) < 1e-12);
  const odd = Math.abs(w.a0) < 1e-12 && coefs.every((c) => Math.abs(c.a) < 1e-12);
  const halfwave = coefs.every((c) => c.n === 0 || c.n % 2 === 1 || (Math.abs(c.a) < 1e-12 && Math.abs(c.b) < 1e-12));
  const harm = (t: number) => (m === 0 ? w.a0 : w.an(m) * Math.cos(m * w0 * t) + w.bn(m) * Math.sin(m * w0 * t));
  return (
    <Panel
      title="Build a periodic signal from its harmonics"
      sub={w.from}
      right={<Picker value={key} onChange={(v) => { setKey(v); setN(5); setM(1); }} options={WAVE_KEYS.map((k) => ({ v: k, label: WAVES[k].name }))} />}
      foot={<Inline text="Lecture 3’s form: $x(t)=a_0+\sum_{n\ge1}\big(a_n\cos n\omega_0t+b_n\sin n\omega_0t\big)$ with $a_0=\frac1T\int_T x\,dt$ (the average), $a_n=\frac2T\int_T x\cos n\omega_0t\,dt$ and $b_n=\frac2T\int_T x\sin n\omega_0t\,dt$. Watch the overshoot at each jump: it never shrinks below about 9% of the jump, however many harmonics you add (the Gibbs phenomenon), but it gets narrower." />}
    >
      <div className="space-y-3">
        <Formula tex={w.def} />
        <Plot xr={xr} yr={w.yr} h={240} xl="t" xticks={ticks}
          series={[
            { pts: sample((t) => waveAt(w, t), xr[0], xr[1], 1200), color: DIM, width: 1.6 },
            { pts: sample(harm, xr[0], xr[1], 600), color: CY, width: 1.3, opacity: 0.8 },
            { pts: sample((t) => partial(w, N, t), xr[0], xr[1], 1400), color: ACC, width: 2.4 },
          ]} />
        <Legend items={[{ c: DIM, label: 'the wave' }, { c: ACC, label: `sum of harmonics 0 to ${N}` }, { c: CY, label: m === 0 ? 'the DC term a₀' : `harmonic ${m} on its own` }]} />
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          <Slider label="harmonics N" value={N} min={0} max={41} step={1} onChange={setN} display={N} />
          <Slider label="show harmonic" value={m} min={0} max={9} step={1} onChange={setM} display={m} accent="cy" />
        </div>
        <div>
          <div className="mb-0.5 text-[11.5px] tracking-[0.02em] text-ink-mute">coefficients: aₙ (cosine) and bₙ (sine)</div>
          <Plot xr={[-0.7, NB + 0.7]} yr={[-cmax, cmax]} h={160} xl="n" xticks={coefs.map((c) => c.n)}
            bars={[
              ...coefs.map((c) => ({ x: c.n - 0.18, y: c.a, w: 0.32, color: CY, opacity: c.n <= N ? 0.9 : 0.25 })),
              ...coefs.filter((c) => c.n > 0).map((c) => ({ x: c.n + 0.18, y: c.b, w: 0.32, color: PU, opacity: c.n <= N ? 0.9 : 0.25 })),
            ]} />
          <Legend items={[{ c: CY, label: 'aₙ (n = 0 is a₀)', box: true }, { c: PU, label: 'bₙ', box: true }]} />
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Readout label="a₀" value={<Inline text={`$${w.coef.a0}$`} />} tone="cy" />
          <Readout label="aₙ" value={<Inline text={`$${w.coef.an}$`} />} tone="cy" />
          <Readout label="bₙ" value={<Inline text={`$${w.coef.bn}$`} />} />
        </div>
        <Formula tex={w.series} className="text-[14px]" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Readout label={m === 0 ? 'a₀' : `a${m}`} value={fmt(m === 0 ? w.a0 : w.an(m))} />
          <Readout label={`b${m}`} value={m === 0 ? '—' : fmt(w.bn(m))} />
          <Readout label="power kept (Parseval)" value={`${fmt((100 * share.kept) / share.total, 4)} %`} tone="ac" />
          <Readout label="ω₀ = 2π/T" value={piText(w0)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={even} onClick={() => {}} color="cy">even → bₙ = 0</Chip>
          <Chip on={odd} onClick={() => {}} color="co">odd → a₀ = aₙ = 0</Chip>
          <Chip on={halfwave} onClick={() => {}} color="mi">only odd harmonics</Chip>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ line spectrum of a pulse train
const SP: Record<string, { label: string; from: string; A: number; tau: number; T0: number }> = {
  l3: { label: 'τ = 1, T₀ = 4', from: 'Lecture 3 · Example 2, the rectangular pulse train', A: 1, tau: 1, T0: 4 },
  a5: { label: '1 ms pulses every 5 ms', from: 'Extra practice · widths and periods in ms', A: 1, tau: 1, T0: 5 },
  a10: { label: '1 ms pulses every 10 ms', from: 'Extra practice · the same pulses, half as often', A: 1, tau: 1, T0: 10 },
  sq: { label: 'Square wave (τ = T₀/2)', from: 'Lecture 3 · 50% duty cycle', A: 1, tau: 2, T0: 4 },
};

export function SpectrumLab({ arg = '' }: { arg?: string }) {
  const init = SP[arg] ?? SP.l3;
  const [key, setKey] = useState(SP[arg] ? arg : 'l3');
  const [A, setA] = useState(init.A);
  const [tau, setTau] = useState(init.tau);
  const [T0, setT0] = useState(init.T0);
  const [scaled, setScaled] = useState(false);
  const load = (k: string) => { const p = SP[k]; if (!p) return; setKey(k); setA(p.A); setTau(p.tau); setT0(p.T0); };
  const TT = Math.max(T0, tau + 0.05);
  const w0 = (2 * Math.PI) / TT;
  const Wmax = Math.min((4 * 2 * Math.PI) / tau, 40);
  const nMax = Math.floor(Wmax / w0);
  const k = scaled ? TT : 1;
  const Xn = (n: number) => ((A * tau) / TT) * sincPi((n * tau) / TT);
  const lines = Array.from({ length: 2 * nMax + 1 }, (_, i) => i - nMax);
  const env = (w: number) => ((A * tau) / TT) * sincX((w * tau) / 2);
  const span = Math.min(1.6 * TT, 16);
  const train = (t: number) => { const u = t - TT * Math.round(t / TT); return Math.abs(u) <= tau / 2 ? A : 0; };
  const inLobe = 2 * Math.ceil(TT / tau - 1e-9) - 1;
  const top = (A * tau * (scaled ? 1 : 1 / TT)) * 1.2;
  return (
    <Panel
      title="The line spectrum of a pulse train"
      sub={SP[key]?.from ?? 'Your own pulse train'}
      right={<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own' }] : []), ...Object.entries(SP).map(([v, p]) => ({ v, label: p.label }))]} />}
      foot={<Inline text="A periodic signal has a spectrum only at the harmonics $n\omega_0$, $\omega_0=2\pi/T_0$. For pulses of height $A$ and width $\tau$: $X_n=\dfrac{A\tau}{T_0}\,\mathrm{sinc}\!\left(\dfrac{n\tau}{T_0}\right)$ with $\mathrm{sinc}\,x=\dfrac{\sin\pi x}{\pi x}$ (Lecture 3). The **width** sets the envelope and its nulls at $\omega = 2\pi k/\tau$; the **period** sets the spacing of the lines. Make $T_0$ large and the lines crowd together: $T_0X_n$ traces out the Fourier transform $A\tau\,\mathrm{sinc}$ of a single pulse." />}
    >
      <div className="space-y-3">
        <Plot xr={[-span, span]} yr={[-0.15 * A, A * 1.3]} h={150} xl="t"
          series={[{ pts: sample(train, -span, span, 1600), color: ACC, width: 2.2 }]} />
        <div className="flex flex-wrap items-center gap-2">
          <Seg size="sm" value={scaled ? 's' : 'x'} onChange={(v) => setScaled(v === 's')} options={[{ v: 'x', label: 'Xₙ' }, { v: 's', label: 'T₀ · Xₙ (towards the FT)' }]} />
        </div>
        <Plot xr={[-Wmax, Wmax]} yr={[-0.3 * top, top]} h={210} xl="ω (rad/s)"
          series={[{ pts: sample((w) => k * env(w), -Wmax, Wmax, 900), color: CY, width: 1.4, dash: '5 4' }]}
          bars={lines.map((n) => ({ x: n * w0, y: k * Xn(n), w: Math.min(w0 * 0.35, Wmax / 70), color: n === 0 ? MI : ACC, opacity: 0.95 }))}
          vlines={[{ v: (2 * Math.PI) / tau, color: CO, label: '2π/τ' }, { v: (-2 * Math.PI) / tau, color: CO }]} />
        <Legend items={[{ c: ACC, label: scaled ? 'T₀·Xₙ at ω = nω₀' : 'Xₙ at ω = nω₀', box: true }, { c: MI, label: 'DC line X₀', box: true }, { c: CY, label: 'envelope', dash: true }, { c: CO, label: 'first nulls ±2π/τ' }]} />
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-3">
          <Slider label="A" value={A} min={0.5} max={3} step={0.25} onChange={(v) => { setA(v); setKey(''); }} display={fmt(A)} accent="au" />
          <Slider label="τ" value={tau} min={0.2} max={4} step={0.1} onChange={(v) => { setTau(v); setKey(''); }} display={fmt(tau)} />
          <Slider label="T₀" value={TT} min={0.5} max={20} step={0.1} onChange={(v) => { setT0(v); setKey(''); }} display={fmt(TT)} accent="cy" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Readout label="line spacing ω₀" value={fmt(w0)} tone="cy" />
          <Readout label="X₀ = Aτ/T₀ (average)" value={fmt((A * tau) / TT)} tone="mi" />
          <Readout label="first null 2π/τ" value={fmt((2 * Math.PI) / tau)} />
          <Readout label="lines in main lobe" value={Number.isFinite(inLobe) && inLobe > 0 ? inLobe : '—'} tone="ac" />
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ Fourier transform explorer
type Kind = 'rect' | 'exp' | 'two';
const FTP: Record<string, { label: string; from: string; kind: Kind; A: number; p: number; t0: number; w0: number }> = {
  l4: { label: 'f = 3 on [−2, 2]', from: 'Lecture 4 · Example 2', kind: 'rect', A: 3, p: 4, t0: 0, w0: 0 },
  wide: { label: '5 on [−3, 3]', from: 'Extra practice', kind: 'rect', A: 5, p: 6, t0: 0, w0: 0 },
  mid: { label: 'e^{−a|t|} (midsem Q1)', from: 'Midsem paper · Q1, with a = 1', kind: 'two', A: 1, p: 1, t0: 0, w0: 0 },
  exp: { label: '10e^{−3t}u(t), delayed 1 s', from: 'Extra practice', kind: 'exp', A: 10, p: 3, t0: 1, w0: 0 },
  mod: { label: 'Pulse times e^{j5t}', from: 'Lecture 4 · frequency shift', kind: 'rect', A: 1, p: 2, t0: 0, w0: 5 },
};

export function FtLab({ arg = '' }: { arg?: string }) {
  const init = FTP[arg] ?? FTP.l4;
  const [key, setKey] = useState(FTP[arg] ? arg : 'l4');
  const [kind, setKind] = useState<Kind>(init.kind);
  const [A, setA] = useState(init.A);
  const [p, setP] = useState(init.p);
  const [t0, setT0] = useState(init.t0);
  const [w0, setW0] = useState(init.w0);
  const [view, setView] = useState<'mag' | 'phase'>('mag');
  const [wc, setWc] = useState(1);
  const load = (k: string) => { const q = FTP[k]; if (!q) return; setKey(k); setKind(q.kind); setA(q.A); setP(q.p); setT0(q.t0); setW0(q.w0); };
  const X = (w: number): { re: number; im: number } => {
    if (kind === 'two') {
      const v = w - w0;
      const m = (A * 2 * p) / (p * p + v * v);
      return { re: m * Math.cos(-v * t0), im: m * Math.sin(-v * t0) };
    }
    const ap: Aperiodic = kind === 'rect' ? { kind: 'pulse', A, width: p, t0, w0 } : { kind: 'exp', A, a: p, t0, w0 };
    return ft(ap, w);
  };
  const xt = (t: number) => (kind === 'two' ? A * Math.exp(-p * Math.abs(t - t0)) : envelope(kind === 'rect' ? { kind: 'pulse', A, width: p, t0, w0 } : { kind: 'exp', A, a: p, t0, w0 }, t));
  const W = kind === 'rect' ? Math.min(Math.max((6 * Math.PI) / p, 8), 30) + Math.abs(w0) : Math.max(4 * p, 10) + Math.abs(w0);
  const mags = sample((w) => cAbs(X(w)), -W, W, 900);
  const peak = Math.max(...mags.map((q) => q[1])) * 1.15;
  const area = kind === 'rect' ? A * p : kind === 'exp' ? A / p : (2 * A) / p;
  const tx: [number, number] = kind === 'rect' ? [-Math.max(p, 2) - Math.abs(t0) - 1, Math.max(p, 2) + Math.abs(t0) + 1] : [-Math.max(4 / p, 2) - 1, Math.max(5 / p, 2) + Math.abs(t0) + 1];
  const cur = X(wc);
  const formula = kind === 'rect'
    ? `X(\\omega)=A\\tau\\,\\mathrm{sinc}\\frac{\\omega\\tau}{2}=\\frac{2A\\sin(\\omega\\tau/2)}{\\omega}${t0 ? '\\,e^{-j\\omega t_0}' : ''}${w0 ? '\\quad(\\omega\\to\\omega-\\omega_0)' : ''}`
    : kind === 'exp' ? `X(\\omega)=\\frac{A}{a+j\\omega}${t0 ? '\\,e^{-j\\omega t_0}' : ''}${w0 ? '\\quad(\\omega\\to\\omega-\\omega_0)' : ''}`
    : `X(\\omega)=\\frac{2aA}{a^2+\\omega^2}${t0 ? '\\,e^{-j\\omega t_0}' : ''}${w0 ? '\\quad(\\omega\\to\\omega-\\omega_0)' : ''}`;
  const sig = kind === 'rect' ? `x(t)=${fmt(A)}\\ \\text{for}\\ |t${t0 ? `-${fmt(t0)}` : ''}|\\le ${fmt(p / 2)}` : kind === 'exp' ? `x(t)=${fmt(A)}e^{-${fmt(p)}(t${t0 ? `-${fmt(t0)}` : ''})}u(t${t0 ? `-${fmt(t0)}` : ''})` : `x(t)=${A === 1 ? '' : fmt(A)}e^{-${fmt(p)}|t${t0 ? `-${fmt(t0)}` : ''}|}`;
  return (
    <Panel
      title="The Fourier transform: from a pulse in time to a spectrum in frequency"
      sub={FTP[key]?.from ?? 'Your own signal'}
      right={<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own' }] : []), ...Object.entries(FTP).map(([v, q]) => ({ v, label: q.label }))]} />}
      foot={<Inline text="$X(\omega)=\int x(t)e^{-j\omega t}dt$. Three things to see: $X(0)$ is the **area** under $x(t)$; a **narrower** pulse has a **wider** spectrum (first null at $2\pi/\tau$); a **delay** $t_0$ multiplies by $e^{-j\omega t_0}$, which leaves $|X(\omega)|$ alone and only tilts the phase; multiplying by $e^{j\omega_0 t}$ **slides** the spectrum to $\omega_0$." />}
    >
      <div className="space-y-3">
        <Formula tex={`${sig}${w0 ? `\\cdot e^{j${fmt(w0)}t}` : ''}\\qquad ${formula}`} className="text-[14px]" />
        <Seg size="sm" value={kind} onChange={(v) => { setKind(v); setKey(''); setP(v === 'rect' ? 2 : 1); }} options={[{ v: 'rect', label: 'Pulse' }, { v: 'exp', label: 'e^{−at}u(t)' }, { v: 'two', label: 'e^{−a|t|}' }]} />
        <Plot xr={tx} yr={[-0.15 * A, A * 1.3]} h={150} xl="t" yl="|x(t)|"
          series={[{ pts: sample(xt, tx[0], tx[1], 900), color: ACC, width: 2.4 }]}
          areas={[{ pts: sample(xt, tx[0], tx[1], 600), color: ACC, opacity: 0.15 }]} />
        <Seg size="sm" value={view} onChange={setView} options={[{ v: 'mag', label: '|X(ω)|' }, { v: 'phase', label: '∠X(ω)' }]} />
        {view === 'mag' ? (
          <Plot xr={[-W, W]} yr={[0, peak]} h={200} xl="ω (rad/s)"
            series={[{ pts: mags, color: CY, width: 2.2 }]}
            vlines={[{ v: wc, color: 'rgb(var(--t-ink) / 0.4)' }, ...(kind === 'rect' ? [{ v: w0 + (2 * Math.PI) / p, color: CO, label: '2π/τ' }, { v: w0 - (2 * Math.PI) / p, color: CO }] : [])]}
            dots={[{ x: wc, y: cAbs(cur), color: CY }]} />
        ) : (
          <Plot xr={[-W, W]} yr={[-3.5, 3.5]} h={200} xl="ω (rad/s)" yticks={[{ v: -Math.PI, label: '−π' }, { v: 0, label: '0' }, { v: Math.PI, label: 'π' }]}
            series={[{ pts: sample((w) => (cAbs(X(w)) < 1e-9 ? NaN : cArg(X(w))), -W, W, 1400), color: PU, width: 1.8 }]}
            dots={[{ x: wc, y: cArg(cur), color: PU }]} />
        )}
        <Slider label="read ω" value={wc} min={-W} max={W} step={W / 200} onChange={setWc} display={fmt(wc, 3)} accent="cy" />
        <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          <Slider label="A" value={A} min={0.5} max={10} step={0.5} onChange={(v) => { setA(v); setKey(''); }} display={fmt(A)} accent="au" />
          <Slider label={kind === 'rect' ? 'width τ' : 'a'} value={p} min={kind === 'rect' ? 0.25 : 0.25} max={kind === 'rect' ? 8 : 6} step={0.05} onChange={(v) => { setP(v); setKey(''); }} display={fmt(p)} />
          <Slider label="delay t₀" value={t0} min={0} max={3} step={0.25} onChange={(v) => { setT0(v); setKey(''); }} display={fmt(t0)} accent="cy" />
          <Slider label="shift ω₀" value={w0} min={-8} max={8} step={0.5} onChange={(v) => { setW0(v); setKey(''); }} display={fmt(w0)} accent="pu" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Readout label="X at the centre = area" value={fmt(area)} tone="mi" />
          <Readout label={`|X(${fmt(wc, 3)})|`} value={fmt(cAbs(cur))} tone="cy" />
          <Readout label={`∠X(${fmt(wc, 3)})`} value={`${fmt(cArg(cur), 3)} rad`} />
          <Readout label={kind === 'rect' ? 'first null' : 'half-power ω'} value={kind === 'rect' ? fmt((2 * Math.PI) / p) : kind === 'exp' ? fmt(p) : fmt(p * Math.sqrt(Math.SQRT2 - 1))} />
        </div>
      </div>
    </Panel>
  );
}
