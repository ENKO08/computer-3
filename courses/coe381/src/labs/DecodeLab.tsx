import { Button, Check, cx, Panel, Seg, Select, Slider, Stat, TextInput } from '../components/ui';
import { addrHex, formatBytes, pow2 } from '../lib/bits';
import { aliases, chipRanges, chipSelects, decodeAddress, type DecodeConfig, decodeTable, info, linesFor, memoryMap, type Strategy } from '../lib/decode';
import { useSaved } from '../lib/storage';

interface Saved {
  panel: 'chips' | 'map';
  lines: number;
  chipLines: number;
  chips: number;
  strategy: Strategy;
  probe: string;
  inverters: boolean;
  dataWidth: number;
  devices: { name: string; bytes: number }[];
}

const PRESETS: { label: string; v: Partial<Saved> }[] = [
  { label: 'Lecture example', v: { lines: 10, chipLines: 7, chips: 4, probe: '$1A5' } },
  { label: 'Mid-sem, 13 lines', v: { lines: 13, chipLines: 9, chips: 8, probe: '$1200' } },
  { label: 'Mid-sem, 34 lines', v: { lines: 34, chipLines: 30, chips: 4, probe: '$140000000' } },
];

const chipLabel = (k: number, width: number) => {
  const n = pow2(k);
  const s = n >= 2 ** 30 ? `${n / 2 ** 30}G` : n >= 2 ** 20 ? `${n / 2 ** 20}M` : n >= 1024 ? `${n / 1024}K` : String(n);
  return `${s} × ${width}`;
};

export function DecodeLab() {
  const [s, set] = useSaved<Saved>('decode', {
    panel: 'chips',
    lines: 13,
    chipLines: 9,
    chips: 8,
    strategy: 'partial',
    probe: '$1200',
    inverters: true,
    dataWidth: 8,
    devices: [
      { name: 'ROM 1', bytes: 4096 },
      { name: 'RAM 1', bytes: 8192 },
      { name: 'ROM 2', bytes: 4096 },
      { name: 'PER 1', bytes: 4 },
      { name: 'PER 2', bytes: 2 },
    ],
  });
  const upd = (p: Partial<Saved>) => set((x) => ({ ...x, ...p }));
  return (
    <div className="grid gap-4">
      <Seg hideLabel label="Lab" value={s.panel} options={[{ value: 'chips', label: 'Chips and aliases' }, { value: 'map', label: 'Memory address map' }]} onChange={(panel) => upd({ panel })} />
      {s.panel === 'chips' ? <Chips s={s} upd={upd} /> : <MapBuilder devices={s.devices} onChange={(devices) => upd({ devices })} />}
    </div>
  );
}

function Chips({ s, upd }: { s: Saved; upd: (p: Partial<Saved>) => void }) {
  const c: DecodeConfig = { lines: s.lines, chipLines: s.chipLines, chips: s.chips, strategy: s.strategy };
  const i = info(c);
  const digits = Math.ceil(s.lines / 4);
  const text = s.probe.trim().replace(/^(\$|0x)/i, '').replace(/[\s_]/g, '');
  const probe = /^[0-9a-f]+$/i.test(text) ? parseInt(text, 16) : NaN;
  const probeError = Number.isNaN(probe) ? 'Type a hexadecimal address' : probe >= i.addressable ? `Above ${addrHex(i.addressable - 1, digits)}, the last address on ${s.lines} lines` : null;
  const hit = !i.error && !probeError ? decodeAddress(c, probe) : null;
  const unitBytes = s.dataWidth / 8;

  return (
    <>
      <Panel>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-mute">Examples</span>
          {PRESETS.map((p) => (
            <Button key={p.label} onClick={() => upd({ strategy: 'partial', inverters: true, dataWidth: 8, ...p.v })}>{p.label}</Button>
          ))}
        </div>
        <div className="grid-fit" style={{ '--min': '210px' } as React.CSSProperties}>
          <Slider label="Processor address lines" min={6} max={36} value={s.lines} tone="addr" onChange={(lines) => upd({ lines })} />
          <Slider label="Chip size" min={4} max={30} value={s.chipLines} show={chipLabel(s.chipLines, s.dataWidth)} onChange={(chipLines) => upd({ chipLines })} />
          <Slider label="Chips fitted" min={1} max={16} value={s.chips} onChange={(chips) => upd({ chips })} />
          <Select label="Bits per location" value={s.dataWidth} options={[8, 16, 32].map((v) => ({ value: v, label: `${v} bits` }))} onChange={(dataWidth) => upd({ dataWidth })} />
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
          <Seg label="Decoding strategy" value={s.strategy} options={[{ value: 'full', label: 'Full' }, { value: 'partial', label: 'Partial' }]} onChange={(strategy) => upd({ strategy })} />
          <Check label="Inverters between the decoder and CS*" checked={s.inverters} onChange={(inverters) => upd({ inverters })} />
        </div>
      </Panel>

      {i.error ? (
        <Panel>
          <p className="text-lg text-alert">{i.error}</p>
        </Panel>
      ) : (
        <>
          <Panel>
            <div className="grid-fit" style={{ '--min': '130px' } as React.CSSProperties}>
              <Stat label="Largest space" value={formatBytes(i.addressable * unitBytes)} note={<>2<sup>{s.lines}</sup> locations</>} />
              <Stat label="Fitted" value={formatBytes(i.implemented * unitBytes)} />
              <Stat label="Lines inside a chip" value={s.chipLines} tone="data" />
              <Stat label="Lines to select a chip" value={i.selectLines} tone="ctrl" />
              <Stat label="Lines left over" value={i.unusedLines} tone="mute" />
              <Stat label="Addresses per cell" value={i.copies} tone={i.copies > 1 ? 'addr' : 'ink'} />
            </div>
          </Panel>

          <Panel title="Follow one address">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,16rem)_1fr]">
              <TextInput label="Address" value={s.probe} onChange={(probe) => upd({ probe })} error={probeError} hint="Hexadecimal, such as $1200" />
              {hit && <Probe c={c} address={probe} hit={hit} digits={digits} />}
            </div>
            {!probeError && <Selects c={c} probe={probe} inverters={s.inverters} />}
          </Panel>

          <Panel title="Decoding table">
            <Table c={c} />
          </Panel>

          <Panel title="Memory map">
            <MapBar c={c} probe={probeError ? null : probe} digits={digits} />
          </Panel>
        </>
      )}
    </>
  );
}

const ROLE = { unused: 'text-mute', select: 'text-ctrl', internal: 'text-data' };

function Table({ c }: { c: DecodeConfig }) {
  const t = decodeTable(c);
  return (
    <>
      <div className="mb-2 flex flex-wrap gap-x-5 text-sm">
        <span className="text-mute">Left over</span>
        <span className="text-ctrl">Selects the chip</span>
        <span className="text-data">Goes to the chip</span>
      </div>
      <div className="scroll-x">
        <table className="border-collapse text-center font-mono text-[15px]">
          <thead>
            <tr>
              <th className="sticky left-0 bg-card pr-3 text-left font-sans text-sm font-normal text-mute">Chip</th>
              {t.head.map((h) => (
                <th key={h.line} className={cx('min-w-9 px-1 py-1 text-sm', ROLE[h.role])}>{`A${h.line}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                <th className="sticky left-0 bg-card pr-3 text-left font-normal whitespace-nowrap">{`MEM${i}`}</th>
                {r.map((v, j) => (
                  <td key={j} className={cx('py-1', ROLE[t.head[j].role], v !== 'X' && 'font-bold')}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Probe({ c, address, hit, digits }: { c: DecodeConfig; address: number; hit: ReturnType<typeof decodeAddress>; digits: number }) {
  const i = info(c);
  const bits = address.toString(2).padStart(c.lines, '0');
  const cut1 = i.unusedLines;
  const cut2 = i.unusedLines + i.selectLines;
  const same = aliases(c, address);
  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-lg font-bold break-all">
        {cut1 > 0 && <span className="text-mute">{bits.slice(0, cut1)}</span>}
        {cut2 > cut1 && <span className="text-ctrl">{bits.slice(cut1, cut2)}</span>}
        <span className="text-data">{bits.slice(cut2)}</span>
      </div>
      {hit.chip === null ? (
        <p className="text-lg text-alert">
          {hit.upper > 0 && c.strategy === 'full' ? 'No chip answers. Full decoding requires the left-over lines to be 0, so the data bus floats.' : 'No chip answers. That select code has no chip fitted, so the data bus floats.'}
        </p>
      ) : (
        <>
          <p className="text-lg">
            <strong className="text-ctrl">{`MEM${hit.chip}`}</strong>, internal cell <strong className="font-mono text-data">{addrHex(hit.offset, Math.ceil(c.chipLines / 4))}</strong>
          </p>
          <p className="mt-1 text-[15px] text-mute">
            {same.length > 1 ? 'The same cell also answers at ' : 'No other address reaches this cell.'}
            {same.length > 1 && <span className="font-mono text-addr">{same.filter((x) => x !== address).slice(0, 7).map((x) => addrHex(x, digits)).join(', ')}{same.length > 8 ? ` and ${same.length - 8} more` : ''}</span>}
          </p>
        </>
      )}
    </div>
  );
}

function Selects({ c, probe, inverters }: { c: DecodeConfig; probe: number; inverters: boolean }) {
  const cs = chipSelects(c, probe, inverters);
  const on = cs.filter((x) => x.enabled);
  return (
    <div className="mt-4 border-t border-line pt-3">
      <p className="mb-2 text-sm text-mute">Chip selects are active low: 0 switches a chip on.</p>
      <div className="flex flex-wrap gap-2">
        {cs.map((x) => (
          <div key={x.chip} className={cx('rounded-md border px-3 py-1 text-center font-mono', x.enabled ? (on.length > 1 ? 'border-alert text-alert' : 'border-ctrl text-ctrl') : 'border-line text-mute')}>
            <div className="text-sm">{`CS${x.chip}*`}</div>
            <div className="text-lg font-bold">{x.cs}</div>
          </div>
        ))}
      </div>
      {on.length > 1 && <p className="mt-2 text-alert">{`${on.length} chips are on at once and all drive the data bus. This is contention.`}</p>}
    </div>
  );
}

function MapBar({ c, probe, digits }: { c: DecodeConfig; probe: number | null; digits: number }) {
  const size = pow2(c.chipLines);
  const slots = pow2(c.lines - c.chipLines);
  const max = 32;
  const list = Array.from({ length: Math.min(slots, max) }, (_, k) => {
    const start = k * size;
    const d = decodeAddress(c, start);
    return { start, end: start + size - 1, chip: d.chip, image: d.chip !== null && d.upper > 0 };
  });
  return (
    <>
      <ol className="grid gap-1 font-mono text-[15px] sm:grid-cols-2 lg:grid-cols-3">
        {list.map((b) => {
          const here = probe !== null && probe >= b.start && probe <= b.end;
          return (
            <li key={b.start} className={cx('flex items-center justify-between gap-2 rounded border px-3 py-1.5', here ? 'border-ctrl' : 'border-line', b.chip === null ? 'text-mute' : b.image ? 'hatch bg-well' : 'bg-raise')}>
              <span className={cx(b.chip !== null && !b.image && 'font-bold text-data', b.image && 'text-addr')}>{b.chip === null ? 'empty' : `MEM${b.chip}`}</span>
              <span className="text-sm">{`${addrHex(b.start, digits)} to ${addrHex(b.end, digits)}`}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 max-w-[70ch] text-[15px] text-mute">
        {slots > max ? `Showing the first ${max} of ${slots.toLocaleString('en')} blocks. ` : ''}
        {c.strategy === 'partial' && info(c).copies > 1 ? 'Hatched blocks are images: the same chips answering again because the left-over lines are ignored.' : 'Lecture 5 calls the low addresses, starting at $0000, the upper half of the map, because they are drawn at the top.'}
      </p>
      <p className="mt-1 font-mono text-sm text-mute">{chipRanges(c, 0).slice(0, 2).map((r, i) => `MEM0 ${i ? 'image' : 'range'} ${addrHex(r.start, digits)} to ${addrHex(r.end, digits)}`).join(' · ')}</p>
    </>
  );
}

const SIZES = Array.from({ length: 24 }, (_, i) => pow2(i)).map((v) => ({ value: v, label: formatBytes(v) }));

function MapBuilder({ devices, onChange }: { devices: Saved['devices']; onChange: (d: Saved['devices']) => void }) {
  const m = memoryMap(devices);
  const last = m[m.length - 1];
  const digits = Math.max(4, last ? last.end.toString(16).length : 4);
  const edit = (i: number, p: Partial<Saved['devices'][number]>) => onChange(devices.map((d, j) => (j === i ? { ...d, ...p } : d)));
  const swap = (i: number, j: number) => {
    const d = [...devices];
    [d[i], d[j]] = [d[j], d[i]];
    onChange(d);
  };
  return (
    <Panel title="Devices in order, starting at $0000" aside={<Button onClick={() => onChange([...devices, { name: `DEV ${devices.length + 1}`, bytes: 1024 }])} disabled={devices.length >= 10}>Add device</Button>}>
      <ol className="grid gap-2">
        {m.map((d, i) => (
          <li key={i} className="grid items-center gap-2 rounded-md border border-line bg-well p-2 sm:grid-cols-[8rem_9rem_1fr_auto]">
            <input className="field" aria-label={`Name of device ${i + 1}`} value={d.name} maxLength={14} onChange={(e) => edit(i, { name: e.target.value })} />
            <Select hideLabel label={`Size of ${d.name}`} value={d.bytes} options={SIZES} onChange={(bytes) => edit(i, { bytes })} />
            <span className="px-1 font-mono text-lg">
              <span className="text-addr">{addrHex(d.start, digits)}</span> to <span className="text-addr">{addrHex(d.end, digits)}</span>
            </span>
            <span className="flex gap-1">
              <Button onClick={() => swap(i, i - 1)} disabled={i === 0} aria-label={`Move ${d.name} up`} className="px-3">↑</Button>
              <Button onClick={() => swap(i, i + 1)} disabled={i === m.length - 1} aria-label={`Move ${d.name} down`} className="px-3">↓</Button>
              <Button onClick={() => onChange(devices.filter((_, j) => j !== i))} disabled={m.length === 1}>Remove</Button>
            </span>
          </li>
        ))}
      </ol>
      {last && (
        <p className="mt-4 text-lg">
          The last address is <strong className="font-mono text-addr">{addrHex(last.end, digits)}</strong>, so the processor needs at least <strong className="font-mono text-addr">{Math.max(1, linesFor(last.end + 1))}</strong> address lines.
        </p>
      )}
      <p className="mt-1 text-[15px] text-mute">Every end is start + size − 1, and every start is the previous end + 1.</p>
    </Panel>
  );
}
