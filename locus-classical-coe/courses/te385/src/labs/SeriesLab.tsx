import { Curve, curve, niceTicks, Plot, room, Stems } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Button, Num, Panel, Select, Slider, Stat } from '../components/ui';
import { a0, an, bn, cAbs, cArg, coefficient, partialSum, sincPi, type Wave, waveAt } from '../lib/fourier';
import { num } from '../lib/frac';
import { toText } from '../lib/num';
import { useSaved } from '../lib/storage';

interface State { wave: Wave; N: number }
const SQUARE: Wave = { kind: 'rect', T: 2 * Math.PI, lo: 0, hi: 1, width: Math.PI, centre: Math.PI / 2 };
const TRAIN: Wave = { kind: 'rect', T: 5, lo: 0, hi: 1, width: 1, centre: 0 };
const deg = (r: number) => (r * 180) / Math.PI;

export function SeriesLab() {
  const [s, set] = useSaved<State>('series', { wave: SQUARE, N: 5 });
  const w = s.wave;
  const setW = (p: Partial<Extract<Wave, { kind: 'rect' }>>) => set((o) => ({ ...o, wave: { ...o.wave, ...p } as Wave }));
  const rect = w.kind === 'rect' ? w : null;
  const hi = rect ? Math.max(rect.hi, rect.lo) : (w as { A: number }).A;
  const lo = rect ? Math.min(rect.hi, rect.lo) : -(w as { A: number }).A;
  const pad = (hi - lo) * 0.25 || 1;
  const fmax = rect ? 3.4 / rect.width : 12.5 / w.T;
  const count = Math.min(80, Math.floor(fmax * w.T));
  const lines = Array.from({ length: count + 1 }, (_, n) => ({ n: n / w.T, v: cAbs(coefficient(w, n)), k: n }));
  const duty = rect ? rect.width / rect.T : 0;
  const env = rect ? (f: number) => Math.abs((rect.hi - rect.lo) * duty * sincPi(f * rect.width)) : null;
  const half = rect && Math.abs(duty - 0.5) < 1e-9;
  return (
    <div className="grid gap-4">
      <Panel title="Waveform" aside={<div className="flex flex-wrap gap-1"><Button kind="quiet" onClick={() => set({ wave: SQUARE, N: 5 })}>Square wave, slide 9</Button><Button kind="quiet" onClick={() => set({ wave: TRAIN, N: 15 })}>Pulse train, slide 13</Button></div>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <Select label="Shape" value={w.kind} options={[{ value: 'rect', label: 'Pulses' }, { value: 'saw', label: 'Sawtooth' }, { value: 'tri', label: 'Triangle' }]} onChange={(k) => set((o) => ({ ...o, wave: k === 'rect' ? SQUARE : { kind: k, T: 2, A: 1 } }))} />
          <Num label={<>Period <M>T</M></>} value={w.T} min={0.5} max={40} onChange={(T) => set((o) => ({ ...o, wave: { ...o.wave, T, ...(o.wave.kind === 'rect' ? { width: Math.min(o.wave.width, T) } : {}) } as Wave }))} />
          {rect ? (
            <>
              <Num label="Pulse width" value={rect.width} min={0.05} max={rect.T} step={0.5} onChange={(width) => setW({ width })} />
              <Num label="Pulse centre" value={rect.centre} min={-20} max={20} step={0.5} onChange={(centre) => setW({ centre })} />
              <Num label="High level" value={rect.hi} min={-20} max={20} onChange={(v) => setW({ hi: v })} />
              <Num label="Low level" value={rect.lo} min={-20} max={20} onChange={(v) => setW({ lo: v })} />
            </>
          ) : (
            <Num label="Peak" value={(w as { A: number }).A} min={0.5} max={20} onChange={(A) => set((o) => ({ ...o, wave: { ...o.wave, A } as Wave }))} />
          )}
        </div>
      </Panel>
      <Panel>
        <Slider label="Harmonics added" min={0} max={60} value={s.N} show={s.N} tone="ctrl" onChange={(N) => set((o) => ({ ...o, N }))} />
        <Plot x={[-w.T, w.T]} y={[Math.min(lo - pad, 0 - pad * 0.2), hi + pad]} height={260} xName="t (s)" label={`The waveform and the sum of its first ${s.N} harmonics`} legend={[{ name: <M>x(t)</M>, tone: 'mute' }, { name: `average + ${s.N} harmonics`, tone: 'ctrl' }]} hover={(t) => ({ x: t, head: `t = ${num(t, 3)}`, rows: [{ name: 'x(t)', value: num(waveAt(w, t), 3), tone: 'mute' }, { name: 'sum', value: num(partialSum(w, s.N, t), 4), tone: 'ctrl' }] })}>
          {(f) => <><Curve d={curve(f, (t) => waveAt(w, t))} tone="mute" width={1.75} /><Curve d={curve(f, (t) => partialSum(w, s.N, t))} tone="ctrl" width={2.5} /></>}
        </Plot>
      </Panel>
      <Panel title="Line spectrum">
        <Plot x={[-fmax * 0.03, fmax]} y={room([...lines.map((l) => l.v), Math.abs(a0(w))])} height={230} xName="frequency (Hz)" ticksX={niceTicks(0, fmax, 6)} label="Magnitude of each coefficient against frequency" legend={[{ name: <M>|X_n|</M>, tone: 'data' }, ...(env ? [{ name: 'envelope', tone: 'addr' as const, dashed: true }] : [])]} hover={(v) => { const l = lines[Math.max(0, Math.round(v * w.T))]; return l ? { x: l.n, head: `n = ${l.k}, ${num(l.n, 3)} Hz`, rows: [{ name: '|Xₙ|', value: num(l.v), tone: 'data' }] } : null; }}>
          {(f) => <>{env && <Curve d={curve(f, env, 0, fmax)} tone="addr" dashed width={1.75} />}<Stems f={f} points={lines} tone="data" /></>}
        </Plot>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label={<>Average <M>a_0</M></>} value={num(a0(w))} tone="ctrl" />
          <Stat label="Line spacing 1/T" value={`${num(1 / w.T)} Hz`} />
          {rect && <Stat label="First null 1/width" value={`${num(1 / rect.width)} Hz`} tone="addr" />}
          {rect && <Stat label="Width ÷ period" value={num(duty)} />}
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title="Coefficients">
          <div className="scroll-x">
            <table className="w-full min-w-[300px] text-right font-mono text-[15px]">
              <thead className="text-mute"><tr>{['n', 'aₙ', 'bₙ', '|Xₙ|', 'angle'].map((h) => <th key={h} scope="col" className="px-1.5 py-1 sm:px-2 font-normal">{h}</th>)}</tr></thead>
              <tbody>
                <tr className="border-t border-line"><td className="px-1.5 py-1 sm:px-2 text-mute">0</td><td className="px-1.5 sm:px-2">{num(a0(w))}</td><td className="px-1.5 sm:px-2">–</td><td className="px-1.5 font-bold sm:px-2 text-data">{num(Math.abs(a0(w)))}</td><td className="px-1.5 sm:px-2">{a0(w) < 0 ? '180°' : '0°'}</td></tr>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                  const c = coefficient(w, n);
                  const m = cAbs(c);
                  return (
                    <tr key={n} className="border-t border-line">
                      <td className="px-1.5 py-1 sm:px-2 text-mute">{n}</td>
                      <td className="px-1.5 sm:px-2">{num(an(w, n))}</td>
                      <td className="px-1.5 sm:px-2">{num(bn(w, n))}</td>
                      <td className="px-1.5 font-bold sm:px-2 text-data">{num(m)}</td>
                      <td className="px-1.5 sm:px-2">{m < 1e-10 ? '–' : `${num(deg(cArg(c)), 4)}°`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Where they come from">
          <Line>{'X_n=\\dfrac1T\\displaystyle\\int_T x(t)\\,e^{-jn\\omega_0t}\\,dt'}</Line>
          <Line>{'a_n=2\\,\\mathrm{Re}\\{X_n\\},\\quad b_n=-2\\,\\mathrm{Im}\\{X_n\\}'}</Line>
          {rect && <Line>{'|X_n|=\\text{jump}\\cdot\\dfrac{\\tau}{T}\\left|\\mathrm{sinc}\\left(\\dfrac{n\\tau}{T}\\right)\\right|'}</Line>}
          <ul className="mt-3 grid list-disc gap-1.5 pl-5">
            {rect && <li>The harmonics depend on the jump, {num(rect.hi - rect.lo)}, and not on the levels themselves.</li>}
            {half && <li>The width is half the period, so every even harmonic is 0.</li>}
            {rect && <li>Here sinc is <M>{'\\sin(\\pi x)/(\\pi x)'}</M>, the Lecture 3 version.</li>}
            {w.kind === 'saw' && <li>The sawtooth is an odd signal, so there are only sine terms.</li>}
            {w.kind === 'tri' && <li>The triangle is an even signal, so there are only cosine terms. They fall as <M>1/n^2</M>, because there are no jumps.</li>}
            <li><M>{'\\omega_0=2\\pi/T'}</M> is {toText(Number(((2 * Math.PI) / w.T).toFixed(9)))} rad/s.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
