import { useState } from 'react';
import { cx, Panel, Pin, Seg } from '../components/ui';
import { type Bit, hex, parseOperand, toBits } from '../lib/bits';
import { BUFFER_LABEL, type BufferType, busCycle, type ControlPins, decodeControl, isEnabled, type Level, resolveWire, triState } from '../lib/signals';
import { useSaved } from '../lib/storage';

interface Saved {
  panel: 'buffer' | 'bus' | 'control' | 'timing';
  busType: BufferType;
  drivers: { name: string; value: number; en: Bit }[];
  pins: ControlPins;
  input: Bit;
  en: Bit;
  kind: 'read' | 'write';
  space: 'memory' | 'io';
}

const TYPES = (Object.keys(BUFFER_LABEL) as BufferType[]).map((v) => ({ value: v, label: BUFFER_LABEL[v] }));
const LEVEL: Record<string, string> = { '0': 'bg-well text-ink', '1': 'bg-data text-bg', Z: 'border border-dashed border-mute text-mute', X: 'bg-alert text-bg' };

export function SignalsLab() {
  const [s, set] = useSaved<Saved>('signals', {
    panel: 'bus',
    busType: 'low',
    drivers: [
      { name: 'B', value: 0x3c, en: 0 },
      { name: 'C', value: 0x5a, en: 1 },
      { name: 'D', value: 0x4a, en: 1 },
    ],
    pins: { iom: 0, rd: 1, wr: 0 },
    input: 1,
    en: 0,
    kind: 'read',
    space: 'memory',
  });
  const upd = (p: Partial<Saved>) => set((x) => ({ ...x, ...p }));
  return (
    <div className="grid gap-4">
      <Seg
        hideLabel
        label="Lab"
        value={s.panel}
        options={[
          { value: 'bus', label: 'Shared bus' },
          { value: 'buffer', label: 'One buffer' },
          { value: 'control', label: 'Control pins' },
          { value: 'timing', label: 'Read and write timing' },
        ]}
        onChange={(panel) => upd({ panel })}
      />
      {s.panel === 'bus' && <SharedBus s={s} upd={upd} />}
      {s.panel === 'buffer' && <OneBuffer s={s} upd={upd} />}
      {s.panel === 'control' && <Control pins={s.pins} onChange={(pins) => upd({ pins })} />}
      {s.panel === 'timing' && <Timing s={s} upd={upd} />}
    </div>
  );
}

type P = { s: Saved; upd: (p: Partial<Saved>) => void };

function SharedBus({ s, upd }: P) {
  const bits = [7, 6, 5, 4, 3, 2, 1, 0];
  const out = s.drivers.map((d) => toBits(d.value, 8).map((b) => triState(s.busType, b, d.en)));
  const bus = bits.map((b) => resolveWire(out.map((o) => o[b])));
  const on = s.drivers.filter((d) => isEnabled(s.busType, d.en));
  const fights = bits.filter((_, i) => bus[i] === 'X');
  const verdict =
    on.length === 0
      ? 'No driver is on. The bus floats at Hi-Z, which is not the same as 0.'
      : fights.length
        ? `${on.map((d) => d.name).join(' and ')} fight over bit${fights.length > 1 ? 's' : ''} ${fights.join(', ')}. The level there is undefined and the output stages can be damaged.`
        : on.length > 1
          ? `${on.map((d) => d.name).join(' and ')} are both on but agree on every bit, so the fault stays hidden until their values differ.`
          : `${on[0].name} drives the bus. The value is 0x${hex(parseInt(bus.join(''), 2))}.`;
  return (
    <>
      <Panel>
        <Seg label="Buffers fitted" value={s.busType} options={TYPES} onChange={(busType) => upd({ busType })} />
      </Panel>
      <Panel title="Who is driving the bus?">
        <div className="grid gap-3">
          <div className="hidden text-sm text-mute sm:grid sm:grid-cols-[15.5rem_1fr] sm:gap-5">
            <span>Register and enable</span>
            <span className="grid grid-cols-8 gap-1 text-center">{bits.map((b) => <span key={b}>{b}</span>)}</span>
          </div>
          {s.drivers.map((d, i) => (
            <div key={d.name} className="grid items-center gap-2 border-b border-line pb-3 sm:grid-cols-[15.5rem_1fr] sm:gap-5 sm:border-0 sm:pb-0">
              <div className="grid grid-cols-2 items-center gap-3">
                <HexCell name={d.name} value={d.value} onChange={(value) => upd({ drivers: s.drivers.map((x, j) => (j === i ? { ...x, value } : x)) })} />
                <Pin label="EN" activeLow={s.busType.startsWith('low')} value={d.en} active={isEnabled(s.busType, d.en)} onChange={(en) => upd({ drivers: s.drivers.map((x, j) => (j === i ? { ...x, en } : x)) })} />
              </div>
              <div className="grid grid-cols-8 gap-1">{bits.map((b) => <LevelCell key={b} v={out[i][b]} />)}</div>
            </div>
          ))}
          <div className="grid items-center gap-2 border-t border-line pt-3 sm:grid-cols-[15.5rem_1fr] sm:gap-5">
            <span className="text-lg font-semibold">On the bus</span>
            <div className="grid grid-cols-8 gap-1">{bus.map((v, i) => <LevelCell key={i} v={v} />)}</div>
          </div>
        </div>
        <p className={cx('mt-3 max-w-[70ch] text-lg', fights.length ? 'text-alert' : on.length === 1 ? 'text-ctrl' : 'text-addr')} aria-live="polite">{verdict}</p>
        <p className="mt-1 text-sm text-mute">Z means disconnected. X means two outputs are pulling in opposite directions.</p>
      </Panel>
    </>
  );
}

const LevelCell = ({ v }: { v: Level }) => <div className={cx('grid h-11 w-full place-items-center rounded font-mono text-lg font-bold', LEVEL[String(v)])}>{v}</div>;

function HexCell({ name, value, onChange }: { name: string; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState('0x' + hex(value));
  const p = parseOperand(text, 8);
  return (
    <label className="flex items-center gap-2">
      <span className="font-mono font-bold">{name}</span>
      <input
        className="field px-2 font-mono"
        value={text}
        aria-invalid={!p.ok}
        aria-label={`Value of ${name}`}
        onChange={(e) => {
          setText(e.target.value);
          const q = parseOperand(e.target.value, 8);
          if (q.ok) onChange(q.value);
        }}
      />
    </label>
  );
}

function OneBuffer({ s, upd }: P) {
  const out = triState(s.busType, s.input, s.en);
  const live = isEnabled(s.busType, s.en);
  const low = s.busType.startsWith('low');
  const inv = s.busType.endsWith('inv');
  const wire = (v: Level) => (v === 1 ? 'var(--color-data)' : v === 0 ? 'var(--color-ink)' : 'var(--color-mute)');
  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel>
        <Seg label="Type" value={s.busType} options={TYPES} onChange={(busType) => upd({ busType })} />
        <svg viewBox="0 0 460 210" className="my-3 block w-full max-w-xl" role="img" aria-label={`${BUFFER_LABEL[s.busType]} buffer, input ${s.input}, enable ${s.en}, output ${out}`}>
          <path d="M60 130H180" stroke={wire(s.input)} strokeWidth={5} />
          <path d={`M230 ${low ? 88 : 104}V36`} stroke={live ? 'var(--color-ctrl)' : 'var(--color-mute)'} strokeWidth={4} />
          <path d={`M${inv ? 294 : 280} 130H400`} stroke={wire(out)} strokeWidth={5} strokeDasharray={out === 'Z' ? '4 8' : undefined} />
          <path d="M180 76L280 130L180 184Z" fill="var(--color-well)" stroke={live ? 'var(--color-ctrl)' : 'var(--color-mute)'} strokeWidth={3} strokeLinejoin="round" />
          {low && <circle cx={230} cy={95} r={7} fill="var(--color-card)" stroke={live ? 'var(--color-ctrl)' : 'var(--color-mute)'} strokeWidth={3} />}
          {inv && <circle cx={287} cy={130} r={7} fill="var(--color-card)" stroke={live ? 'var(--color-ctrl)' : 'var(--color-mute)'} strokeWidth={3} />}
          <text x={56} y={116} fontSize={15} fill="var(--color-mute)">IN</text>
          <text x={30} y={138} fontSize={24} fontWeight={700} fill={wire(s.input)}>{s.input}</text>
          <text x={242} y={44} fontSize={15} fill="var(--color-mute)">{`EN = ${s.en}`}</text>
          <text x={372} y={116} fontSize={15} fill="var(--color-mute)">OUT</text>
          <text x={410} y={138} fontSize={24} fontWeight={700} fill={wire(out)}>{out === 'Z' ? 'Hi-Z' : out}</text>
        </svg>
        <div className="flex flex-wrap gap-3">
          <Pin label="IN" value={s.input} onChange={(input) => upd({ input })} />
          <Pin label="EN" activeLow={low} value={s.en} active={live} onChange={(en) => upd({ en })} />
        </div>
        <p className="mt-3 max-w-[65ch]">
          {live ? `EN = ${s.en} turns this buffer on, so the output ${inv ? 'is the opposite of' : 'follows'} the input.` : `EN = ${s.en} turns this buffer off. The output is disconnected, whatever the input does.`}
        </p>
      </Panel>
      <Panel title="Truth table">
        <table className="w-full text-center font-mono text-lg">
          <thead className="text-sm text-mute">
            <tr>
              <th className="py-1 font-normal">EN</th>
              <th className="font-normal">IN</th>
              <th className="font-normal">OUT</th>
            </tr>
          </thead>
          <tbody>
            {([[0, 0], [0, 1], [1, 0], [1, 1]] as [Bit, Bit][]).map(([en, input]) => {
              const here = en === s.en && input === s.input;
              return (
                <tr key={`${en}${input}`} className={cx('border-t border-line', here && 'bg-raise font-bold')}>
                  <td className="py-2">{en}</td>
                  <td>{input}</td>
                  <td className={triState(s.busType, input, en) === 'Z' ? 'text-mute' : 'text-data'}>{triState(s.busType, input, en) === 'Z' ? 'Hi-Z' : triState(s.busType, input, en)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-[15px] text-mute">Lecture 4 prefers active-low, because pulling a line to 0 V is easier than generating a solid high level.</p>
      </Panel>
    </div>
  );
}

function Control({ pins, onChange }: { pins: ControlPins; onChange: (p: ControlPins) => void }) {
  const r = decodeControl(pins);
  const bad = r.op === 'illegal';
  return (
    <Panel title="What is the CPU asking for?">
      <div className="flex flex-wrap gap-3">
        <Pin label="IO/M" value={pins.iom} onChange={(iom) => onChange({ ...pins, iom })} />
        <Pin label="RD" activeLow value={pins.rd} active={pins.rd === 0} onChange={(rd) => onChange({ ...pins, rd })} />
        <Pin label="WR" activeLow value={pins.wr} active={pins.wr === 0} onChange={(wr) => onChange({ ...pins, wr })} />
      </div>
      <p className={cx('mt-4 font-head text-3xl font-semibold first-letter:uppercase', bad ? 'text-alert' : r.op === 'idle' ? 'text-mute' : 'text-ctrl')} aria-live="polite">{r.op}</p>
      <p className="mt-1 max-w-[65ch]">{r.detail}</p>
      <div className="scroll-x mt-4">
        <table className="w-full min-w-[420px] text-left">
          <thead className="font-mono text-sm text-mute">
            <tr>
              <th className="py-1 font-normal">IO/M</th>
              <th className="font-normal"><span className="overline">RD</span></th>
              <th className="font-normal"><span className="overline">WR</span></th>
              <th className="font-sans font-normal">Operation</th>
              <th className="font-sans font-normal">Instruction</th>
            </tr>
          </thead>
          <tbody>
            {([[0, 0, 1, 'load'], [0, 1, 0, 'store'], [1, 0, 1, 'IN'], [1, 1, 0, 'OUT']] as [Bit, Bit, Bit, string][]).map(([iom, rd, wr, ins]) => (
              <tr key={ins} className={cx('border-t border-line', iom === pins.iom && rd === pins.rd && wr === pins.wr && 'bg-raise font-bold')}>
                <td className="py-2 font-mono">{iom}</td>
                <td className="font-mono">{rd}</td>
                <td className="font-mono">{wr}</td>
                <td>{decodeControl({ iom, rd, wr }).op}</td>
                <td className="font-mono">{ins}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Timing({ s, upd }: P) {
  const [phase, setPhase] = useState(2);
  const phases = busCycle(s.kind, s.space);
  const p = phases[phase];
  const L = 92;
  const W = 640;
  const cw = (W - L - 8) / 4;
  const x = (i: number) => L + i * cw;
  const slope = 10;
  const digital = (get: (i: number) => Bit, y: number) => {
    const Yv = (v: Bit) => (v ? y : y + 26);
    let path = `M${x(0)} ${Yv(1)}`;
    let last: Bit = 1;
    phases.forEach((_, i) => {
      const v = get(i);
      if (v !== last) path += `H${x(i)}L${x(i) + slope} ${Yv(v)}`;
      last = v;
    });
    return path + `H${W - 8}`;
  };
  const shape = (from: number, to: number, y: number) => `M${x(from)} ${y + 13}L${x(from) + slope} ${y}H${x(to) - slope}L${x(to)} ${y + 13}L${x(to) - slope} ${y + 26}H${x(from) + slope}Z`;
  const dataFrom = phases.findIndex((q) => q.data !== 'Z');
  const dataTo = phases.length - [...phases].reverse().findIndex((q) => q.data !== 'Z');
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap gap-4">
        <Seg label="Direction" value={s.kind} options={[{ value: 'read', label: 'Read' }, { value: 'write', label: 'Write' }]} onChange={(kind) => upd({ kind })} />
        <Seg label="Target" value={s.space} options={[{ value: 'memory', label: 'Memory' }, { value: 'io', label: 'I/O port' }]} onChange={(space) => upd({ space })} />
      </div>
      <div className="scroll-x">
        <svg viewBox={`0 0 ${W} 250`} className="block w-full min-w-[520px]" role="img" aria-label={`${s.kind} cycle timing diagram, ${p.name} phase selected`}>
          <rect x={x(phase)} y={0} width={cw} height={250} fill="var(--color-raise)" />
          {phases.map((q, i) => (
            <text key={i} x={x(i) + cw / 2} y={18} fontSize={13} textAnchor="middle" fill={i === phase ? 'var(--color-ink)' : 'var(--color-mute)'}>{q.name}</text>
          ))}
          {['Address', 'IO/M', 'RD', 'WR', 'Data'].map((n, i) => (
            <g key={n}>
              <text x={8} y={56 + i * 44} fontSize={14} fill="var(--color-ink)" textDecoration={n === 'RD' || n === 'WR' ? 'overline' : undefined}>{n}</text>
            </g>
          ))}
          <path d={`M${x(3)} 51H${W - 8}`} stroke="var(--color-mute)" strokeDasharray="4 5" />
          <path d={shape(0, 3, 38)} fill="none" stroke="var(--color-addr)" strokeWidth={2.5} />
          <text x={x(1.5)} y={56} fontSize={14} textAnchor="middle" fill="var(--color-addr)">valid address</text>
          <path d={`M${x(0)} ${s.space === 'io' ? 82 : 108}H${W - 8}`} stroke="var(--color-ctrl)" strokeWidth={2.5} />
          <path d={digital((i) => phases[i].rd, 126)} fill="none" stroke="var(--color-ctrl)" strokeWidth={2.5} />
          <path d={digital((i) => phases[i].wr, 170)} fill="none" stroke="var(--color-ctrl)" strokeWidth={2.5} />
          <path d={`M${x(0)} 227H${x(dataFrom)}M${x(dataTo)} 227H${W - 8}`} stroke="var(--color-mute)" strokeDasharray="4 5" />
          <path d={shape(dataFrom, dataTo, 214)} fill="none" stroke="var(--color-data)" strokeWidth={2.5} />
          <text x={(x(dataFrom) + x(dataTo)) / 2} y={232} fontSize={14} textAnchor="middle" fill="var(--color-data)">{s.kind === 'read' ? 'from device' : 'from CPU'}</text>
          {phases.map((_, i) => (
            <rect key={i} x={x(i)} y={0} width={cw} height={250} fill="transparent" className="cursor-pointer" onClick={() => setPhase(i)} />
          ))}
        </svg>
      </div>
      <div className="mt-3">
        <Seg hideLabel label="Phase" value={phase} options={phases.map((q, i) => ({ value: i, label: q.name }))} onChange={setPhase} />
      </div>
      <p className="mt-3 max-w-[65ch] text-lg">{p.note}</p>
      <p className="mt-1 font-mono text-[15px] text-mute">{`IO/M=${p.iom} RD=${p.rd} WR=${p.wr} data bus ${p.data === 'Z' ? 'Hi-Z' : `driven by the ${p.data === 'cpu' ? 'CPU' : 'device'}`}`}</p>
    </Panel>
  );
}
