import { useState } from 'react';
import { Check, cx, Panel, Seg, Select, Slider, Stat, TextInput } from '../components/ui';
import { binGroups, hex, parseOperand, toBits } from '../lib/bits';
import { formatTime, trim } from '../lib/perf';
import { type FrameBit, i2cAddressByte, i2cTransfer, spiExchange, type UartConfig, uartFrame, uartReceive, uartTiming, wireCount } from '../lib/serial';
import { useSaved } from '../lib/storage';

interface Saved {
  panel: 'uart' | 'i2c' | 'spi' | 'pins';
  byte: string | number;
  bytes: number;
  config: UartConfig;
  rxError: number;
  address: string;
  read: boolean;
  present: boolean;
  data: string;
  master: string;
  slave: string;
  devices: number;
}

export function SerialLab() {
  const [s, set] = useSaved<Saved>('serial', {
    panel: 'uart',
    byte: '198',
    bytes: 100,
    config: { baud: 9600, parity: 'none', stopBits: 1, order: 'lsb' },
    rxError: 0,
    address: '0x68',
    read: false,
    present: true,
    data: '0x6B',
    master: '0xA5',
    slave: '0x3C',
    devices: 3,
  });
  const upd = (p: Partial<Saved>) => set((x) => ({ ...x, ...p }));
  return (
    <div className="grid gap-4">
      <Seg hideLabel label="Protocol" value={s.panel} options={[{ value: 'uart', label: 'UART' }, { value: 'i2c', label: 'I²C' }, { value: 'spi', label: 'SPI' }, { value: 'pins', label: 'Compare' }]} onChange={(panel) => upd({ panel })} />
      {s.panel === 'uart' && <Uart s={s} upd={upd} />}
      {s.panel === 'i2c' && <I2c s={s} upd={upd} />}
      {s.panel === 'spi' && <Spi s={s} upd={upd} />}
      {s.panel === 'pins' && <Compare s={s} upd={upd} />}
    </div>
  );
}

type P = { s: Saved; upd: (p: Partial<Saved>) => void };
const ROLE: Record<FrameBit['role'], string> = { start: 'var(--color-ctrl)', data: 'var(--color-data)', parity: 'var(--color-c3)', stop: 'var(--color-addr)' };
const char = (b: number) => (b >= 33 && b < 127 ? `, “${String.fromCharCode(b)}”` : '');

function Uart({ s, upd }: P) {
  const p = parseOperand(String(s.byte), 8);
  const cfg = (x: Partial<UartConfig>) => upd({ config: { ...s.config, ...x } });
  const byte = p.ok ? p.value : 0;
  const frame = uartFrame(byte, s.config);
  const rx = uartReceive(frame, s.config.order, s.rxError);
  const t = uartTiming(s.bytes, s.config);
  const cw = 54;
  const lead = 60;
  const W = lead * 2 + frame.length * cw;
  const hi = 52;
  const lo = 112;
  let path = `M0 ${hi}H${lead}`;
  frame.forEach((b, i) => {
    path += `V${b.level ? hi : lo}H${lead + (i + 1) * cw}`;
  });
  path += `V${hi}H${W}`;
  return (
    <>
      <Panel>
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,14rem)_1fr]">
          <TextInput label="Byte to send" value={String(s.byte)} onChange={(b) => upd({ byte: b })} error={p.ok ? null : p.error} hint={p.ok ? `${binGroups(byte, 8)} = 0x${hex(byte)}${char(byte)}` : ''} />
          <div className="flex flex-wrap gap-4">
            <Seg label="Parity" value={s.config.parity} options={[{ value: 'none', label: 'None' }, { value: 'even', label: 'Even' }, { value: 'odd', label: 'Odd' }]} onChange={(parity) => cfg({ parity })} />
            <Seg label="Stop bits" value={s.config.stopBits} options={[{ value: 1, label: '1' }, { value: 2, label: '2' }]} onChange={(stopBits) => cfg({ stopBits })} />
            <Seg label="First bit sent" value={s.config.order} options={[{ value: 'lsb', label: 'LSB (real UART)' }, { value: 'msb', label: 'MSB (as drawn in the video)' }]} onChange={(order) => cfg({ order })} />
          </div>
        </div>
      </Panel>
      <Panel title="On the wire">
        <div className="scroll-x">
          <svg viewBox={`0 0 ${W} 150`} style={{ minWidth: W * 0.9 }} className="block w-full" role="img" aria-label={`UART frame: ${frame.map((b) => `${b.role} ${b.level}`).join(', ')}`}>
            {frame.map((b, i) => (
              <g key={i}>
                <rect x={lead + i * cw + 1} y={28} width={cw - 2} height={96} fill={ROLE[b.role]} opacity={0.13} />
                <text x={lead + (i + 0.5) * cw} y={20} fontSize={13} textAnchor="middle" fill="var(--color-mute)">{b.role === 'data' ? `D${b.index}` : b.role}</text>
                <text x={lead + (i + 0.5) * cw} y={90} fontSize={20} fontWeight={700} textAnchor="middle" fill="var(--color-ink)">{b.level}</text>
              </g>
            ))}
            <text x={6} y={42} fontSize={13} fill="var(--color-mute)">idle</text>
            <path d={path} fill="none" stroke="var(--color-ink)" strokeWidth={3} />
            {rx.samples.map((x, i) => (
              <g key={i} transform={`translate(${lead + x.at * cw} 128)`}>
                <path d="M0 -4L6 8H-6Z" fill={x.correct ? 'var(--color-ctrl)' : 'var(--color-alert)'} />
              </g>
            ))}
          </svg>
        </div>
        <div className="mt-2 grid items-center gap-4 md:grid-cols-2">
          <Slider label="Receiver clock error" min={-10} max={10} step={0.5} value={s.rxError} show={`${s.rxError > 0 ? '+' : ''}${s.rxError}%`} tone={rx.samples.every((x) => x.correct) ? 'ctrl' : 'alert'} onChange={(rxError) => upd({ rxError })} />
          <p>
            Triangles show where the receiver samples. It reads{' '}
            <strong className={cx('font-mono', rx.byte === byte && !rx.framingError ? 'text-ctrl' : 'text-alert')}>{`0x${hex(rx.byte)}`}</strong>
            {rx.framingError ? ' and reports a framing error, because the stop bit is not high.' : rx.byte === byte ? ', which is correct.' : ', which is wrong.'}
          </p>
        </div>
      </Panel>
      <Panel title="How long does it take?">
        <div className="mb-3 grid gap-4 sm:grid-cols-2">
          <Select label="Baud rate" value={s.config.baud} options={[1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200].map((v) => ({ value: v, label: `${v} baud` }))} onChange={(baud) => cfg({ baud })} />
          <Slider label="Bytes to send" min={1} max={2000} value={s.bytes} onChange={(bytes) => upd({ bytes })} />
        </div>
        <div className="grid-fit" style={{ '--min': '130px' } as React.CSSProperties}>
          <Stat label="One bit" value={formatTime(t.bitTime)} />
          <Stat label="Bits per frame" value={t.bitsPerFrame} tone="data" />
          <Stat label="Whole transfer" value={formatTime(t.total)} tone="data" note={`${s.bytes} × ${t.bitsPerFrame} ÷ ${s.config.baud}`} />
          <Stat label="Bits that are data" value={`${trim(t.efficiency * 100, 3)}%`} note={`8 of ${t.bitsPerFrame}`} />
        </div>
      </Panel>
    </>
  );
}

function I2c({ s, upd }: P) {
  const a = parseOperand(s.address, 8);
  const addrErr = a.ok ? (a.value > 127 ? 'Addresses are 7 bits: 0x00 to 0x7F' : null) : a.error;
  const d = parseOperand(s.data, 8);
  const address = a.ok && !addrErr ? a.value : 0;
  const bits = i2cTransfer(address, s.read, d.ok ? d.value : 0, s.present);
  const cw = 40;
  const lead = 56;
  const W = lead * 2 + bits.length * cw;
  const Ysda = (v: number) => (v ? 46 : 86);
  const Yscl = (v: number) => (v ? 116 : 156);
  // START: SDA falls while SCL is high. STOP: SDA rises while SCL is high.
  let sda = `M0 ${Ysda(1)}H${lead - 30}V${Ysda(0)}H${lead}`;
  let scl = `M0 ${Yscl(1)}H${lead - 14}V${Yscl(0)}H${lead}`;
  bits.forEach((b, i) => {
    const x = lead + i * cw;
    sda += `V${Ysda(b.level)}H${x + cw}`;
    scl += `H${x + 11}V${Yscl(1)}H${x + 29}V${Yscl(0)}H${x + cw}`;
  });
  const end = lead + bits.length * cw;
  sda += `V${Ysda(0)}H${end + 28}V${Ysda(1)}H${W}`;
  scl += `H${end + 14}V${Yscl(1)}H${W}`;
  return (
    <>
      <Panel>
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextInput label="Slave address, 7 bits" value={s.address} onChange={(address) => upd({ address })} error={addrErr} hint="The video uses 0x68" />
          <TextInput label="Data byte" value={s.data} onChange={(data) => upd({ data })} error={d.ok ? null : d.error} hint={d.ok ? binGroups(d.value, 8) : ''} />
          <Seg label="Direction" value={s.read ? 'read' : 'write'} options={[{ value: 'write', label: 'Write' }, { value: 'read', label: 'Read' }]} onChange={(v) => upd({ read: v === 'read' })} />
          <Check label="A device has this address" checked={s.present} onChange={(present) => upd({ present })} />
        </div>
      </Panel>
      <Panel title="SDA and SCL">
        <div className="scroll-x">
          <svg viewBox={`0 0 ${W} 170`} style={{ minWidth: W * 0.85 }} className="block w-full" role="img" aria-label={`I2C transfer: ${bits.map((b) => `${b.label} ${b.level}`).join(', ')}`}>
            {bits.map((b, i) => (
              <g key={i}>
                <rect x={lead + i * cw + 1} y={24} width={cw - 2} height={140} opacity={0.12} fill={b.group === 'address' ? 'var(--color-addr)' : b.group === 'ack' ? 'var(--color-ctrl)' : b.group === 'rw' ? 'var(--color-c3)' : 'var(--color-data)'} />
                <text x={lead + (i + 0.5) * cw} y={17} fontSize={12} textAnchor="middle" fill={b.group === 'ack' ? 'var(--color-ctrl)' : 'var(--color-mute)'}>{b.label}</text>
              </g>
            ))}
            <text x={2} y={40} fontSize={13} fill="var(--color-ink)">SDA</text>
            <text x={2} y={110} fontSize={13} fill="var(--color-ink)">SCL</text>
            <path d={sda} fill="none" stroke="var(--color-data)" strokeWidth={2.5} />
            <path d={scl} fill="none" stroke="var(--color-ink)" strokeWidth={2.5} />
          </svg>
        </div>
        <p className="mt-3 max-w-[70ch]">
          The first byte is the address shifted left with the R/W bit: <strong className="font-mono text-addr">{`0x${hex(address)} × 2 + ${s.read ? 1 : 0} = 0x${hex(i2cAddressByte(address, s.read))}`}</strong>.{' '}
          {s.present ? 'The addressed slave pulls SDA low on the ninth clock. That is the acknowledge.' : 'Nobody pulls SDA low on the ninth clock, so the master sees NACK and stops.'}
        </p>
        <p className="mt-2 max-w-[70ch] text-[15px] text-mute">The table in the Lecture 7 video says I²C has no acknowledge. Real I²C does: one ACK bit after every byte. See Watch-outs before you answer a question on this.</p>
      </Panel>
    </>
  );
}

function Spi({ s, upd }: P) {
  const m = parseOperand(s.master, 8);
  const v = parseOperand(s.slave, 8);
  const [clock, setClock] = useState(3);
  const steps = spiExchange(m.ok ? m.value : 0, v.ok ? v.value : 0);
  const now = steps[clock];
  const cw = 52;
  const lead = 70;
  const W = lead + 8 * cw + 40;
  const wave = (get: (i: number) => number, y: number) => {
    let p = `M${lead} ${y + (get(1) ? 0 : 24)}`;
    for (let i = 1; i <= 8; i++) p += `V${y + (get(i) ? 0 : 24)}H${lead + i * cw}`;
    return p;
  };
  let clk = `M0 134H${lead}`;
  for (let i = 0; i < 8; i++) clk += `H${lead + i * cw + 14}V110H${lead + i * cw + 38}V134H${lead + (i + 1) * cw}`;
  return (
    <Panel title="Two shift registers in a ring">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Byte in the master" value={s.master} onChange={(master) => upd({ master })} error={m.ok ? null : m.error} />
        <TextInput label="Byte in the slave" value={s.slave} onChange={(slave) => upd({ slave })} error={v.ok ? null : v.error} />
      </div>
      <Slider label="Clock pulses" min={0} max={8} value={clock} onChange={setClock} tone="ctrl" show={`${clock} of 8`} />
      <div className="my-3 grid gap-3 md:grid-cols-2">
        <Shift name="Master" value={now.master} fresh={clock} out={now.mosi} wire="MOSI" />
        <Shift name="Slave" value={now.slave} fresh={clock} out={now.miso} wire="MISO" />
      </div>
      <div className="scroll-x">
        <svg viewBox={`0 0 ${W} 240`} className="block w-full min-w-[520px]" role="img" aria-label="SPI waveforms for SS, SCLK, MOSI and MISO">
          {clock > 0 && <rect x={lead + (clock - 1) * cw} y={36} width={cw} height={200} fill="var(--color-raise)" />}
          {['SS', 'SCLK', 'MOSI', 'MISO'].map((n, i) => (
            <text key={n} x={4} y={[76, 104, 170, 214][i]} fontSize={14} fill="var(--color-ink)" textDecoration={n === 'SS' ? 'overline' : undefined}>{n}</text>
          ))}
          <path d={`M0 52H${lead - 12}V82H${lead + 8 * cw + 14}V52H${W}`} fill="none" stroke="var(--color-ctrl)" strokeWidth={2.5} />
          <path d={clk + `H${W}`} fill="none" stroke="var(--color-ink)" strokeWidth={2.5} />
          <path d={wave((i) => steps[i].mosi ?? 0, 154)} fill="none" stroke="var(--color-data)" strokeWidth={2.5} />
          <path d={wave((i) => steps[i].miso ?? 0, 200)} fill="none" stroke="var(--color-addr)" strokeWidth={2.5} />
        </svg>
      </div>
      <p className="mt-2 max-w-[70ch]">Each clock pushes one bit out of each register and into the other, so both sides send and receive at once. After 8 clocks the bytes have changed places. Nothing in SPI tells the master that a slave is really there.</p>
    </Panel>
  );
}

function Shift({ name, value, fresh, out, wire }: { name: string; value: number; fresh: number; out: number | null; wire: string }) {
  const bits = toBits(value, 8).reverse();
  return (
    <div className="rounded-md border border-line bg-well p-3">
      <div className="mb-2 flex justify-between">
        <span className="font-semibold">{name}</span>
        <span className="font-mono font-bold text-data">0x{hex(value)}</span>
      </div>
      <div className="grid grid-cols-8 gap-1">
        {bits.map((b, i) => (
          <span key={i} className={cx('grid h-9 place-items-center rounded font-mono font-bold', i >= 8 - fresh ? 'bg-addr text-bg' : 'bg-raise')}>{b}</span>
        ))}
      </div>
      <p className="mt-2 text-sm text-mute">{out === null ? 'Nothing sent yet.' : `Last bit sent on ${wire}: ${out}. Gold bits came from the other side.`}</p>
    </div>
  );
}

function Compare({ s, upd }: P) {
  const n = s.devices;
  const rows = [
    { name: 'I²C', v: wireCount.i2c(n), how: 'SDA and SCL, shared by all. Slaves are chosen by address.' },
    { name: 'SPI', v: wireCount.spi(n), how: 'SCLK, MOSI and MISO shared, plus one select line per slave.' },
    { name: 'UART', v: wireCount.uart(n), how: 'One TX and RX pair for each device.' },
  ];
  const max = Math.max(...rows.map((r) => r.v), 8);
  const table: [string, string, string, string][] = [
    ['Topology', 'One to one', 'Master and many slaves', 'Master and many slaves'],
    ['Clock wire', 'No, asynchronous', 'Yes, synchronous', 'Yes, synchronous'],
    ['Direction', 'Both ways, separate wires', 'One way at a time', 'Both ways at once'],
    ['Speed in the video', '20 Mbps', '1 Mbps', '25 Mbps'],
    ['Distance in the video', '15 m', '1 m', '20 cm'],
    ['Slave chosen by', 'Not needed', '7-bit address', 'SS line, active low'],
  ];
  return (
    <>
      <Panel title="Microcontroller pins needed">
        <Slider label="Devices to connect" min={1} max={10} value={n} onChange={(devices) => upd({ devices })} />
        <div className="mt-2 grid gap-3">
          {rows.map((r) => (
            <div key={r.name} className="grid grid-cols-[3.5rem_1fr] gap-3">
              <span className="font-semibold">{r.name}</span>
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-5 rounded-r-sm bg-c1" style={{ width: `${(r.v / max) * 80}%` }} />
                  <span className="font-mono font-bold">{r.v}</span>
                </div>
                <p className="text-sm text-mute">{r.how}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-mute">Every link also needs a common ground.</p>
      </Panel>
      <Panel title="Side by side">
        <div className="scroll-x">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead>
              <tr className="text-mute">
                <th className="py-2 font-normal" />
                {['UART', 'I²C', 'SPI'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((r) => (
                <tr key={r[0]} className="border-t border-line">
                  {r.map((c, i) => (i ? <td key={i} className="py-2 pr-3">{c}</td> : <th key={i} className="pr-3 font-normal text-mute">{c}</th>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
