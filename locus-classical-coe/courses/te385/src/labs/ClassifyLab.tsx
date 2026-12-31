import { Curve, curve, FILL, intTicks, Plot, room, Stems } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Button, Check, cx, Num, Panel, Seg, Select, SeqInput, Slider, Stat } from '../components/ui';
import { classify, ENERGY, type EnergyKind, sample, windowEnergy } from '../lib/energy';
import { frac, num, tex } from '../lib/frac';
import { evenOdd, end, type Seq, val } from '../lib/seq';
import { useSaved } from '../lib/storage';
import { analyse, discretePeriod, type Freq, periodOf, periodValue, rad, sumAt, texFreq, texPeriod, type Tone, toneAt } from '../lib/tones';

interface State {
  panel: 'sum' | 'sampled' | 'energy' | 'evenodd';
  dc: number;
  tones: Tone[];
  omega: Freq;
  energy: EnergyKind;
  A: number;
  b: number;
  T: number;
  seq: Seq;
}

export function ClassifyLab() {
  const [s, set] = useSaved<State>('classify', {
    panel: 'sum',
    dc: 0,
    tones: [{ amp: 1, kind: 'cos', w: { n: 2, d: 1, pi: true }, phaseDeg: 45 }, { amp: 1, kind: 'sin', w: { n: 7, d: 1, pi: true }, phaseDeg: 0 }],
    omega: { n: 3, d: 4, pi: true },
    energy: 'decay',
    A: 2,
    b: 1,
    T: 4,
    seq: { start: -2, values: [1, 3, 2, 0, -1] },
  });
  const upd = (p: Partial<State>) => set((o) => ({ ...o, ...p }));
  return (
    <div className="grid gap-4">
      <Seg hideLabel label="What to look at" value={s.panel} options={[{ value: 'sum', label: 'Sum of sinusoids' }, { value: 'sampled', label: 'Sampled sinusoid' }, { value: 'energy', label: 'Energy and power' }, { value: 'evenodd', label: 'Even and odd' }]} onChange={(panel) => upd({ panel })} />
      {s.panel === 'sum' && <SumPanel dc={s.dc} tones={s.tones} upd={upd} />}
      {s.panel === 'sampled' && <SampledPanel w={s.omega} onChange={(omega) => upd({ omega })} />}
      {s.panel === 'energy' && <EnergyPanel s={s} upd={upd} />}
      {s.panel === 'evenodd' && <EvenOddPanel seq={s.seq} onChange={(seq) => upd({ seq })} />}
    </div>
  );
}

function FreqInput({ w, onChange, name }: { w: Freq; onChange: (w: Freq) => void; name: string }) {
  return (
    <>
      <Num label={<><M>{name}</M> top</>} value={w.n} min={1} max={40} onChange={(n) => onChange({ ...w, n: Math.max(1, Math.round(n)) })} />
      <Num label={<><M>{name}</M> bottom</>} value={w.d} min={1} max={24} onChange={(d) => onChange({ ...w, d: Math.max(1, Math.round(d)) })} />
      <div className="self-end"><Check label={<>times <M>\pi</M></>} checked={w.pi} onChange={(pi) => onChange({ ...w, pi })} /></div>
    </>
  );
}

const TONES = ['data', 'addr', 'mute'] as const;

function SumPanel({ dc, tones, upd }: { dc: number; tones: Tone[]; upd: (p: Partial<State>) => void }) {
  const r = analyse(dc, tones);
  const live = tones.filter((t) => t.amp !== 0);
  const T0 = r.T0 ? periodValue(r.T0) : null;
  const slowest = Math.max(...r.periods.map(periodValue), 1e-3);
  const span = T0 ? Math.min(T0 * 1.6, 60) : slowest * 8;
  const amp = Math.abs(dc) + tones.reduce((a, t) => a + Math.abs(t.amp), 0);
  const change = (i: number, p: Partial<Tone>) => upd({ tones: tones.map((t, j) => (j === i ? { ...t, ...p } : t)) });
  const term = (t: Tone) => `${t.amp === 1 ? '' : tex(t.amp)}\\${t.kind}\\left(${texFreq(t.w)}\\,t${t.phaseDeg ? `${t.phaseDeg > 0 ? '+' : '-'}${Math.abs(t.phaseDeg)}^\\circ` : ''}\\right)`;
  const ratio = r.periodic && r.periods.length === 2 ? frac(r.periods[0].f.n * r.periods[1].f.d, r.periods[0].f.d * r.periods[1].f.n) : null;
  const top = Math.max(...r.lines.map((l) => l.mag), Math.abs(dc), 0.1);
  const W = Math.max(...r.lines.map((l) => l.w), 1) * 1.2;
  return (
    <>
      <Panel title="Terms" aside={tones.length < 3 && <Button kind="quiet" onClick={() => upd({ tones: [...tones, { amp: 1, kind: 'cos', w: { n: 3, d: 1, pi: true }, phaseDeg: 0 }] })}>Add a term</Button>}>
        <Line className="mb-4 text-lg">{`x(t)=${dc ? `${tex(dc)}+` : ''}${live.map(term).join('+') || '0'}`}</Line>
        <div className="grid gap-4">
          {tones.map((t, i) => (
            <div key={i} className="grid grid-cols-2 items-end gap-3 border-b border-line pb-4 sm:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1fr_6rem_1fr_auto]">
              <Num label="Amplitude" value={t.amp} min={0} max={20} onChange={(amp) => change(i, { amp })} />
              <Select label="Kind" value={t.kind} options={[{ value: 'cos', label: 'cosine' }, { value: 'sin', label: 'sine' }]} onChange={(kind) => change(i, { kind })} />
              <FreqInput name="\omega" w={t.w} onChange={(w) => change(i, { w })} />
              <Num label="Phase, degrees" value={t.phaseDeg} min={-180} max={180} step={15} onChange={(phaseDeg) => change(i, { phaseDeg })} />
              {tones.length > 1 && <Button kind="quiet" className="justify-self-start px-2" onClick={() => upd({ tones: tones.filter((_, j) => j !== i) })}>Remove</Button>}
            </div>
          ))}
          <Num className="max-w-52" label="Constant (DC) term" value={dc} min={-10} max={10} onChange={(v) => upd({ dc: v })} />
        </div>
      </Panel>
      <Panel>
        <Plot
          x={[0, span]}
          y={room([amp, dc - (amp - Math.abs(dc))])}
          height={240}
          xName="t (s)"
          label={T0 ? `The sum repeats every ${num(T0)} seconds` : 'The sum never repeats'}
          legend={[{ name: <M>x(t)</M>, tone: 'ctrl' }, ...live.map((_, i) => ({ name: `term ${i + 1}`, tone: TONES[i], dashed: true }))]}
          hover={(t) => ({ x: t, head: `t = ${num(t, 3)} s`, rows: [{ name: 'x(t)', value: num(sumAt(dc, tones, t), 3), tone: 'ctrl' }, ...live.map((o, i) => ({ name: `term ${i + 1}`, value: num(toneAt(o, t), 3), tone: TONES[i] }))] })}
        >
          {(f) => (
            <>
              {T0 && T0 < span && <rect x={f.X(0)} width={f.X(T0) - f.X(0)} y={f.top} height={f.bottom - f.top} className="fill-ctrl opacity-10" />}
              {T0 && T0 < span && <line x1={f.X(T0)} x2={f.X(T0)} y1={f.top} y2={f.bottom} className="stroke-ctrl" strokeDasharray="5 4" />}
              {live.map((o, i) => <path key={i} d={curve(f, (t) => toneAt(o, t))} fill="none" strokeWidth={1.25} className={cx('opacity-60', i === 0 ? 'stroke-data' : i === 1 ? 'stroke-addr' : 'stroke-mute')} />)}
              <Curve d={curve(f, (t) => sumAt(dc, tones, t))} tone="ctrl" width={2.5} />
            </>
          )}
        </Plot>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Is it periodic?">
          {r.periods.map((p, i) => <Line key={i}>{`T_${i + 1}=\\dfrac{2\\pi}{${texFreq(live[i].w)}}=${texPeriod(p)}\\text{ s}`}</Line>)}
          {ratio && <Line>{`\\dfrac{T_1}{T_2}=\\dfrac{${ratio.n}}{${ratio.d}}\\text{, a ratio of integers}`}</Line>}
          {r.periodic && T0 ? (
            <>
              {live.length > 1 && <Line>{`T_0=${r.periods.map((p, i) => `${T0 === periodValue(p) ? '' : `${num(T0 / periodValue(p))}\\,`}T_${i + 1}`).join('=')}`}</Line>}
              <div className="mt-3 grid grid-cols-2 gap-4">
                <Stat label="Fundamental period" value={`${num(T0)} s`} tone="ctrl" />
                <Stat label={<M>{'\\omega_0'}</M>} value={<M>{texFreq(r.w0!)}</M>} />
              </div>
            </>
          ) : (
            <p className="mt-2 text-alert">Not periodic. One frequency contains <M>\pi</M> and another does not, so the ratio of the periods is irrational.</p>
          )}
        </Panel>
        <Panel title="Average power">
          {r.merged.length < live.length && <p className="mb-2 text-addr">Two terms share a frequency. They are combined into one sinusoid before squaring.</p>}
          <Line>{`P=${[...(dc ? [`${tex(dc)}^2`] : []), ...r.merged.map((m) => `\\dfrac{${tex(Number(m.amp.toFixed(6)))}^2}{2}`)].join('+') || '0'}=${tex(Number(r.power.toFixed(8)))}`}</Line>
          <div className="mt-3"><Stat label="Average power" value={num(r.power)} tone="ctrl" /></div>
        </Panel>
      </div>
      <Panel title="Two-sided line spectrum">
        <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
          <Plot x={[-W, W]} y={[0, top * 1.3]} height={210} xName="ω" ticksX={[...r.lines.flatMap((l) => [{ v: -l.w, t: l.k ? `−${l.k === 1 ? '' : l.k}ω₀` : num(-l.w, 3) }, { v: l.w, t: l.k ? `${l.k === 1 ? '' : l.k}ω₀` : num(l.w, 3) }]), { v: 0 }]} label="Magnitude of each complex coefficient" legend={[{ name: <M>|X_k|</M>, tone: 'data' }]}>
            {(f) => <Stems f={f} tone="data" labels points={[...(dc ? [{ n: 0, v: Math.abs(dc) }] : []), ...r.lines.flatMap((l) => [{ n: -l.w, v: l.mag }, { n: l.w, v: l.mag }])]} />}
          </Plot>
          <div className="scroll-x">
            <table className="w-full min-w-[300px] font-mono text-[15px]">
              <thead><tr className="text-left text-mute"><th scope="col" className="w-10 py-1 font-normal">k</th><th scope="col" className="font-normal"><M>X_k</M></th><th scope="col" className="font-normal"><M>|X_k|</M></th><th scope="col" className="font-normal">angle</th></tr></thead>
              <tbody>
                {dc !== 0 && <tr className="border-t border-line"><td className="py-1">0</td><td>{num(dc)}</td><td>{num(Math.abs(dc))}</td><td>{dc < 0 ? '180°' : '0°'}</td></tr>}
                {r.lines.map((l) => (
                  <tr key={l.w} className="border-t border-line">
                    <td className="py-1">{l.k ?? '–'}</td>
                    <td>{l.im === 0 ? num(l.re) : l.re === 0 ? `${Math.abs(l.im) === 1 ? (l.im < 0 ? '−' : '') : num(l.im)}j` : `${num(l.re, 3)} ${l.im < 0 ? '−' : '+'} ${num(Math.abs(l.im), 3)}j`}</td>
                    <td className="font-bold text-data">{num(l.mag)}</td>
                    <td>{`${num(l.deg, 3)}°`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-mute">At −k the magnitude is the same and the angle changes sign.</p>
          </div>
        </div>
      </Panel>
    </>
  );
}

function SampledPanel({ w, onChange }: { w: Freq; onChange: (w: Freq) => void }) {
  const p = discretePeriod(w);
  const T = periodValue(periodOf(w));
  const om = rad(w);
  const N = p?.N ?? null;
  const upto = N ? Math.min(40, Math.max(12, N * 2)) : 24;
  const pts = Array.from({ length: upto + 1 }, (_, n) => ({ n, v: Math.cos(om * n) }));
  return (
    <>
      <Panel>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[10rem_10rem_8rem]"><FreqInput name="\Omega" w={w} onChange={onChange} /></div>
        <Line className="mt-3 text-lg">{`x[n]=\\cos\\left(${texFreq(w)}\\,n\\right)\\quad\\text{from}\\quad x(t)=\\cos\\left(${texFreq(w)}\\,t\\right),\\ T_s=1\\text{ s}`}</Line>
      </Panel>
      <Panel>
        <Plot x={[-0.5, upto + 0.5]} y={[-1.25, 1.25]} height={240} xName="n" ticksX={intTicks(0, upto)} label={N ? `The sequence repeats every ${N} samples` : 'The sequence never repeats'} legend={[{ name: <M>x[n]</M>, tone: 'data' }, { name: <M>x(t)</M>, tone: 'mute' }]} hover={(v) => { const n = Math.max(0, Math.round(v)); return { x: n, head: `n = ${n}`, rows: [{ name: 'x[n]', value: num(Math.cos(om * n), 4), tone: 'data' }] }; }}>
          {(f) => (
            <>
              {N && N <= upto && <rect x={f.X(0)} width={f.X(N) - f.X(0)} y={f.top} height={f.bottom - f.top} className="fill-ctrl opacity-10" />}
              <path d={curve(f, (t) => Math.cos(om * t))} fill="none" className="stroke-mute opacity-60" strokeWidth={1.25} />
              <Stems f={f} points={pts} tone="data" />
            </>
          )}
        </Plot>
      </Panel>
      <Panel title="Does the sequence repeat?">
        {p ? (
          <>
            <Line>{`\\dfrac{\\Omega}{2\\pi}=\\dfrac{${p.ratio.n}}{${p.ratio.d}}=\\dfrac{k}{N}`}</Line>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Stat label="Period of x[n]" value={`${N} samples`} tone="ctrl" />
              <Stat label="Cycles in one repeat" value={p.ratio.n} />
              <Stat label="Period of x(t)" value={`${num(T)} s`} note={Number.isInteger(T) ? 'a whole number of samples' : 'not a whole number of samples'} />
            </div>
          </>
        ) : (
          <>
            <Line>{`\\dfrac{\\Omega}{2\\pi}=\\dfrac{${w.n}}{${2 * w.d}\\pi}`}</Line>
            <p className="mt-2 text-alert">This is irrational, so no whole number of samples ever completes a whole number of cycles. The continuous signal still repeats every {num(T)} s.</p>
          </>
        )}
      </Panel>
    </>
  );
}

function EnergyPanel({ s, upd }: { s: State; upd: (p: Partial<State>) => void }) {
  const info = ENERGY[s.energy];
  const c = classify(s.energy, s.A, s.b);
  const E = windowEnergy(s.energy, s.A, s.b, s.T);
  const view = Math.max(6, s.T * 1.15);
  const g = (t: number) => sample(s.energy, s.A, s.b, t);
  const inside = Array.from({ length: 81 }, (_, i) => g(-s.T + (2 * s.T * i) / 80) ** 2);
  const cap = Math.min(Math.max(...inside, s.A ** 2), s.A ** 2 * 12);
  const verdict = { energy: ['Energy signal', 'Energy settles at a finite value and power goes to 0.'], power: ['Power signal', 'Energy grows for ever, but its rate settles.'], neither: ['Neither', 'Both energy and power grow without limit.'] }[c.verdict];
  return (
    <>
      <Panel>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="col-span-2"><Select label="Signal" value={s.energy} options={Object.entries(ENERGY).map(([k, v]) => ({ value: k as EnergyKind, label: v.name }))} onChange={(energy) => upd({ energy })} /></div>
          <Num label={<M>A</M>} value={s.A} min={0.5} max={10} step={0.5} onChange={(A) => upd({ A })} />
          {info.second && <Num label={<M>{info.second}</M>} value={s.b} min={0.1} max={10} step={0.5} onChange={(b) => upd({ b })} />}
        </div>
        <Line className="mt-3 text-lg">{`x(t)=${info.tex}`}</Line>
        <div className="mt-2"><Slider label={<>Window: from <M>-T</M> to <M>T</M></>} min={0.5} max={60} step={0.5} value={s.T} show={`T = ${s.T} s`} tone="addr" onChange={(T) => upd({ T })} /></div>
      </Panel>
      <Panel>
        <Plot x={[-view, view]} y={[-cap * 0.06, cap * 1.15]} height={220} xName="t (s)" label={`x squared, with the window from ${-s.T} to ${s.T} shaded`} legend={[{ name: <M>x^2(t)</M>, tone: 'ctrl' }]} hover={(t) => ({ x: t, head: `t = ${num(t, 3)}`, rows: [{ name: 'x', value: num(g(t), 3), tone: 'data' }, { name: 'x²', value: num(g(t) ** 2, 3), tone: 'ctrl' }] })}>
          {(f) => (
            <>
              <rect x={f.X(-s.T)} width={f.X(s.T) - f.X(-s.T)} y={f.top} height={f.bottom - f.top} className="fill-addr opacity-10" />
              <path d={`${curve(f, (t) => g(t) ** 2, -s.T, s.T)}L${f.X(s.T)} ${f.Y(0)}L${f.X(-s.T)} ${f.Y(0)}Z`} className={cx(FILL.ctrl, 'opacity-40')} />
              <Curve d={curve(f, (t) => g(t) ** 2)} tone="ctrl" />
            </>
          )}
        </Plot>
      </Panel>
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel title="In this window">
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Energy, shaded area" value={num(E)} note={<M>{'\\int_{-T}^{T}x^2\\,dt'}</M>} />
            <Stat label="Average power" value={num(E / (2 * s.T))} note="energy ÷ 2T" />
          </div>
        </Panel>
        <Panel title="As T goes to infinity">
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Energy" value={num(c.E)} tone={Number.isFinite(c.E) ? 'ctrl' : 'mute'} />
            <Stat label="Average power" value={num(c.P)} tone={Number.isFinite(c.P) && c.P > 0 ? 'ctrl' : 'mute'} />
          </div>
          <p className="mt-3"><strong>{verdict[0]}.</strong> {verdict[1]}</p>
        </Panel>
      </div>
    </>
  );
}

function EvenOddPanel({ seq, onChange }: { seq: Seq; onChange: (s: Seq) => void }) {
  const { even, odd } = evenOdd(seq);
  const a = even.start - 1;
  const b = end(even) + 1;
  const y = room([...seq.values, ...even.values, ...odd.values], 0.3);
  const row = (name: string, tex_: string, s: Seq, tone: 'data' | 'ctrl' | 'addr') => (
    <Plot key={name} x={[a, b]} y={y} height={180} xName="n" ticksX={intTicks(a, b)} legend={[{ name: <M>{tex_}</M>, tone }]} label={`${name}: ${s.values.map((v, i) => `${num(v)} at ${s.start + i}`).join(', ')}`}>
      {(f) => <Stems f={f} tone={tone} labels points={s.values.map((v, i) => ({ n: s.start + i, v }))} />}
    </Plot>
  );
  const idx = even.values.map((_, i) => even.start + i);
  return (
    <>
      <Panel><SeqInput label={<M>x[n]</M>} seq={seq} onChange={onChange} /></Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          {row('x', 'x[n]', seq, 'data')}
          {row('even part', 'x_e[n]=\\tfrac12(x[n]+x[-n])', even, 'ctrl')}
          {row('odd part', 'x_o[n]=\\tfrac12(x[n]-x[-n])', odd, 'addr')}
        </Panel>
        <Panel title="Working">
          <div className="scroll-x">
            <table className="w-full min-w-[320px] text-right font-mono text-[15px]">
              <thead className="text-mute"><tr>{['n', 'x[n]', 'x[−n]', 'even', 'odd', 'sum'].map((h) => <th key={h} scope="col" className="px-2 py-1 font-normal">{h}</th>)}</tr></thead>
              <tbody>
                {idx.map((n) => (
                  <tr key={n} className={cx('border-t border-line', n === 0 && 'bg-raise')}>
                    <td className="px-2 py-1 text-mute">{num(n)}</td>
                    <td className="px-2 py-1 text-data">{num(val(seq, n))}</td>
                    <td className="px-2 py-1">{num(val(seq, -n))}</td>
                    <td className="px-2 py-1 font-bold text-ctrl">{num(val(even, n))}</td>
                    <td className="px-2 py-1 font-bold text-addr">{num(val(odd, n))}</td>
                    <td className="px-2 py-1">{num(val(even, n) + val(odd, n))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-mute">The last column always rebuilds <M>x[n]</M>. The odd part is always 0 at <M>n=0</M>.</p>
        </Panel>
      </div>
    </>
  );
}
