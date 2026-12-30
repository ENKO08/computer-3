import { Curve, curve, Plot, room, type Tick } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Num, Panel, Seg, Slider, Stat } from '../components/ui';
import { type Aperiodic, cAbs, cArg, envelope, ft } from '../lib/fourier';
import { num, tex } from '../lib/frac';
import { useSaved } from '../lib/storage';

interface State { x: Aperiodic; w: number }
const deg = (r: number) => (r * 180) / Math.PI;

export function TransformLab() {
  const [s, set] = useSaved<State>('transform', { x: { kind: 'pulse', A: 3, width: 4, t0: 0, w0: 0 }, w: 1 });
  const { x } = s;
  const upd = (p: object) => set((o) => ({ ...o, x: { ...o.x, ...p } as Aperiodic }));
  const pulse = x.kind === 'pulse' ? x : null;
  const exp = x.kind === 'exp' ? x : null;
  const area = pulse ? pulse.A * pulse.width : x.A / exp!.a;
  const reach = pulse ? (2 * Math.PI * 3.4) / pulse.width : exp!.a * 7;
  const from = Math.min(x.w0 - reach, -reach * 0.3);
  const to = Math.max(x.w0 + reach, reach * 0.3);
  const w = Math.min(to, Math.max(from, s.w));
  const X = ft(x, w);
  const mag = (v: number) => cAbs(ft(x, v));
  const ta = pulse ? x.t0 - pulse.width / 2 : x.t0;
  const tb = pulse ? x.t0 + pulse.width / 2 : x.t0 + 5 / exp!.a;
  const tr: [number, number] = [Math.min(0, ta) - 1, Math.max(0, tb) + 1];
  // Mark the nulls of a pulse in multiples of 2 pi / tau, as slide 13 does.
  const nulls: Tick[] | undefined = pulse ? [-3, -2, -1, 0, 1, 2, 3].map((k) => ({ v: x.w0 + (2 * Math.PI * k) / pulse.width })).map((t) => ({ v: t.v, t: num(t.v, 3) })) : undefined;
  const v = x.w0 ? `(\\omega-${tex(x.w0)})`.replace('--', '+') : '\\omega';
  const half = pulse ? pulse.width / 2 : 0;
  const shift = x.t0 ? `e^{${x.t0 > 0 ? '-' : ''}j${Math.abs(x.t0) === 1 ? '' : num(Math.abs(x.t0))}${v}}` : '';
  const bare = x.w0 ? v.slice(1, -1) : v;
  const inner = half === 1 ? bare : `${tex(half)}${v}`;
  return (
    <div className="grid gap-4">
      <Panel>
        <div className="grid gap-4">
          <Seg label="Signal" value={x.kind} options={[{ value: 'pulse', label: 'Rectangular pulse' }, { value: 'exp', label: 'Decaying exponential' }]} onChange={(k) => set((o) => ({ ...o, x: k === 'pulse' ? { kind: 'pulse', A: 3, width: 4, t0: 0, w0: 0 } : { kind: 'exp', A: 10, a: 3, t0: 0, w0: 0 } }))} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Num label={<>Height <M>A</M></>} value={x.A} min={0.5} max={20} onChange={(A) => upd({ A })} />
            {pulse ? <Num label={<>Width <M>{'\\tau'}</M></>} value={pulse.width} min={0.25} max={12} onChange={(width) => upd({ width })} /> : <Num label={<>Decay <M>a</M></>} value={exp!.a} min={0.25} max={12} onChange={(a) => upd({ a })} />}
            <Num label={<>Delay <M>t_0</M></>} value={x.t0} min={-6} max={6} step={0.5} onChange={(t0) => upd({ t0 })} />
            <Num label={<>Multiply by <M>{'e^{j\\omega_0t}'}</M>, <M>{'\\omega_0'}</M></>} value={x.w0} min={-12} max={12} onChange={(w0) => upd({ w0 })} />
          </div>
        </div>
      </Panel>
      <Panel>
        <Plot x={tr} y={room([x.A])} height={170} xName="t (s)" label={`The signal, from ${num(ta)} to ${num(tb)}`} legend={[{ name: x.w0 ? <><M>|x(t)|</M>, the rotation <M>{'e^{j\\omega_0t}'}</M> does not show here</> : <M>x(t)</M>, tone: 'data' }]}>
          {(f) => <Curve d={curve(f, (t) => envelope(x, t))} tone="data" width={2.75} />}
        </Plot>
        <Plot x={[from, to]} y={room([mag(x.w0)])} height={230} xName="ω (rad/s)" ticksX={nulls?.filter((t) => t.v >= from && t.v <= to)} label={`Magnitude spectrum with a peak of ${num(area)} at ${num(x.w0)}`} legend={[{ name: <M>{'|X(\\omega)|'}</M>, tone: 'ctrl' }]} hover={(u) => { const c = ft(x, u); return { x: u, head: `ω = ${num(u, 3)}`, rows: [{ name: 'magnitude', value: num(cAbs(c)), tone: 'ctrl' }, { name: 'angle', value: `${num(deg(cArg(c)), 3)}°`, tone: 'addr' }] }; }}>
          {(f) => (
            <>
              <Curve d={curve(f, mag)} tone="ctrl" width={2.5} />
              <line x1={f.X(w)} x2={f.X(w)} y1={f.Y(0)} y2={f.Y(mag(w))} className="stroke-ink" strokeDasharray="3 3" />
              <circle cx={f.X(w)} cy={f.Y(mag(w))} r={5.5} className="fill-ink stroke-card" strokeWidth={2} />
            </>
          )}
        </Plot>
        <Plot x={[from, to]} y={[-200, 200]} height={140} ticksY={[{ v: -180 }, { v: 0 }, { v: 180 }]} xName="ω" ticksX={nulls?.filter((t) => t.v >= from && t.v <= to)} label="Phase spectrum in degrees" legend={[{ name: 'angle, degrees', tone: 'addr' }]}>
          {(f) => <Curve d={curve(f, (u) => (mag(u) < area * 1e-4 ? NaN : deg(cArg(ft(x, u)))))} tone="addr" width={1.75} />}
        </Plot>
        <Slider label={<>Read the value at <M>{'\\omega'}</M></>} min={Number(from.toFixed(2))} max={Number(to.toFixed(2))} step={0.05} value={w} show={`${num(w, 3)} rad/s`} onChange={(nw) => set((o) => ({ ...o, w: nw }))} />
        <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Magnitude here" value={num(cAbs(X))} tone="ctrl" />
          <Stat label="Angle here" value={cAbs(X) < 1e-9 ? 'none' : `${num(deg(cArg(X)), 4)}°`} tone="addr" />
          <Stat label="Peak" value={num(area)} note={pulse ? 'height × width, the area' : 'A ÷ a, the area'} />
          {pulse ? <Stat label="First null from the peak" value={`${num((2 * Math.PI) / pulse.width)} rad/s`} note={`2π/τ, or ${num(1 / pulse.width)} Hz`} /> : <Stat label="0.707 of the peak at" value={`${num(exp!.a)} rad/s`} note="from the centre" />}
        </div>
      </Panel>
      <Panel title="The formula">
        {pulse ? (
          <>
            <Line>{`X(\\omega)=${shift ? `${shift}\\cdot` : ''}\\dfrac{${tex(2 * x.A)}\\sin\\left(${inner}\\right)}{${bare}}`}</Line>
            <p className="mt-3 text-mute">With the Lecture 4 sinc, <M>{'\\sin x/x'}</M>:</p>
            <Line>{`X(\\omega)=${shift ? `${shift}\\cdot ` : ''}${tex(area)}\\,\\mathrm{sinc}\\left(${inner}\\right)`}</Line>
            <p className="mt-2 text-mute">With the Lecture 3 sinc, <M>{'\\sin(\\pi x)/(\\pi x)'}</M>:</p>
            <Line>{`X(\\omega)=${shift ? `${shift}\\cdot ` : ''}${tex(area)}\\,\\mathrm{sinc}\\left(\\dfrac{${inner}}{\\pi}\\right)`}</Line>
          </>
        ) : (
          <Line>{`X(\\omega)=${shift ? `${shift}\\cdot` : ''}\\dfrac{${tex(x.A)}}{${tex(exp!.a)}+j${v}}`}</Line>
        )}
        <ul className="mt-3 grid list-disc gap-1.5 pl-5">
          <li>A delay changes the angle only. Move <M>t_0</M> and watch the magnitude stay still.</li>
          <li>Multiplying by <M>{'e^{j\\omega_0t}'}</M> slides the whole spectrum to <M>{'\\omega_0'}</M>.</li>
        </ul>
      </Panel>
    </div>
  );
}
