// Lecture 5: memory sizes and the stored-program idea, memory-mapped versus port-mapped I/O,
// address decoding (full and partial) and memory address maps.
import { useMemo, useState } from 'react';
import { Panel, Seg, Readout, Slider, Field, Btn } from '../../../kit/components/ui';
import { formatBytes } from '../engine/bits';
import { info, decodeAddress, aliases, chipRanges, decodeTable, memoryMap, type DecodeConfig, type Strategy } from '../engine/decode';
import { decodeControl, busCycle } from '../engine/signals';
import { nameByte } from '../engine/cpu';
import { UNITS, parseSize, addr } from '../engine/mpu';
import { fade, Picker, Note, Row, Sub, hex, bin, group3, ACC, CY, AU, PU, PK, INK, MUTE } from './common';

// ================================================================================================ sizes and bytes
export function UnitsLab({ arg }: { arg: string }) {
  const [mode, setMode] = useState<'size' | 'byte'>(arg === 'byte' ? 'byte' : 'size');
  const [lines, setLines] = useState(16);
  const [word, setWord] = useState<1 | 2 | 4>(1);
  const [ask, setAsk] = useState('64K');
  const [byte, setByte] = useState(0x45);
  const locs = 2 ** lines;
  const digits = Math.max(1, Math.ceil(lines / 4));
  const asked = parseSize(ask);
  const need = asked ? Math.ceil(Math.log2(asked)) : null;
  const signed = byte >= 128 ? byte - 256 : byte;
  const ascii = byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : null;
  const op = nameByte(byte);
  return (
    <Panel
      title={mode === 'size' ? 'Address lines, locations and capacity' : 'One byte, many meanings'}
      sub={mode === 'size' ? 'n address lines can name 2ⁿ different locations, numbered 0 to 2ⁿ − 1. Each location holds one word.' : 'The stored-program idea: instructions are numbers stored exactly like data. The same bit pattern means different things to different readers.'}
      right={<Seg value={mode} onChange={setMode} size="sm" options={[{ v: 'size', label: 'Sizes' }, { v: 'byte', label: 'One byte' }]} />}
      foot={mode === 'size' ? 'Memory sizes use binary multiples: 1 KB = 2¹⁰ = 1,024 bytes, 1 MB = 2²⁰, 1 GB = 2³⁰ and so on — so 64 K words means 64 × 1,024 = 65,536 locations, addressed 0 to 65,535.' : 'Nothing in the byte says which meaning is right. The CPU treats whatever the PC points at as an instruction, and whatever a LOAD reads as data.'}
    >
      {mode === 'size' ? (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <Slider label={<span className="inline-block w-24">Address lines</span>} value={lines} min={1} max={32} step={1} onChange={(v) => setLines(Math.round(v))} display={`${lines}`} />
            <div className="flex items-center gap-2.5 text-[12.5px]"><span className="w-24 text-ink-dim">Word size</span><Seg value={String(word) as '1'} onChange={(v) => setWord(Number(v) as 1 | 2 | 4)} size="sm" options={[{ v: '1' as '1', label: '8-bit' }, { v: '2' as '1', label: '16-bit' }, { v: '4' as '1', label: '32-bit' }]} /></div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
            <Readout label="Locations (2ⁿ)" value={group3(locs)} tone="ac" />
            <Readout label="First address" value={`${addr(0, digits)}`} />
            <Readout label="Last address" value={`${addr(locs - 1, digits)} = ${group3(locs - 1)}`} tone="cy" />
            <Readout label="Capacity" value={formatBytes(locs * word)} tone="au" />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ink-dim">
            How many address lines for <Field value={ask} onChange={setAsk} width="w-24" placeholder="64K" /> locations?
            {need !== null ? <span className="text-ink">2<sup>{need}</sup> = {group3(2 ** need)} ≥ {group3(asked!)}, so <span className="font-semibold text-accent">{need} lines</span>{2 ** need !== asked ? <span className="text-au"> (not a power of 2: round up)</span> : null}</span> : <span className="text-co">type a number such as 512, 4K or 1M</span>}
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 text-left font-medium">unit</th><th className="text-left font-medium">power of 2</th><th className="text-right font-medium">bytes</th><th className="text-right font-medium">address lines</th></tr></thead>
              <tbody className="font-mono">
                {UNITS.map((u) => (
                  <tr key={u.short} className={`border-t border-ink/[0.06] ${u.pow === Math.floor(lines / 10) * 10 && lines >= 10 ? 'bg-accent/10' : ''}`}>
                    <td className="py-1 text-ink">1 {u.short}</td><td className="text-ink-dim">2^{u.pow}</td><td className="text-right text-ink">{group3(2n ** BigInt(u.pow))}</td><td className="text-right text-ink-dim">{u.pow}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-center gap-1.5">
            {Array.from({ length: 8 }, (_, k) => 7 - k).map((b) => {
              const on = (byte >> b) & 1;
              return (
                <button key={b} onClick={() => setByte(byte ^ (1 << b))} className={`flex h-12 w-10 flex-col items-center justify-center rounded-lg border font-mono ${on ? 'border-accent/60 bg-accent/15 text-accent' : 'border-ink/15 text-ink-dim'}`}>
                  <span className="text-[18px]">{on}</span><span className="text-[9.5px] text-ink-mute">b{b}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-1 text-center text-[11.5px] text-ink-mute">Click the bits. Lecture 5 uses 01000101.</div>
          <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-5">
            <Readout label="Binary" value={bin(byte, 8)} />
            <Readout label="Hexadecimal" value={`${hex(byte)}h`} tone="cy" />
            <Readout label="Unsigned number" value={String(byte)} tone="ac" />
            <Readout label="As a character (ASCII)" value={ascii ? `'${ascii}'` : 'not printable'} tone="au" />
            <Readout label="Signed (two’s complement)" value={String(signed)} />
          </div>
          <div className="mt-3"><Note tone="cy">{op ? `As an instruction for the teaching CPU used in this course, ${hex(byte)}h means **${op}**. The same byte read by a LOAD is just the number ${byte}.` : `On the teaching CPU used in this course ${hex(byte)}h is not an opcode — but on another processor it could be an instruction (the notes imagine a multiplication command). If the PC ever points at it, the CPU will try to execute it anyway.`}</Note></div>
        </>
      )}
    </Panel>
  );
}

// ================================================================================================ memory-mapped vs port-mapped
type Op = { label: string; kind: 'read' | 'write'; space: 'memory' | 'io'; address: number; digits: number; device: string; what: string };
const MM_OPS: Op[] = [
  { label: 'LDA [F000h]', kind: 'read', space: 'memory', address: 0xf000, digits: 4, device: 'Keyboard', what: 'reads the key code — the keyboard simply answers at a memory address' },
  { label: 'STA [F001h]', kind: 'write', space: 'memory', address: 0xf001, digits: 4, device: 'Display', what: 'sends a character to the display with an ordinary store' },
  { label: 'LDA [1234h]', kind: 'read', space: 'memory', address: 0x1234, digits: 4, device: 'RAM', what: 'an ordinary memory read' },
];
const PM_OPS: Op[] = [
  { label: 'IN 00h', kind: 'read', space: 'io', address: 0x00, digits: 2, device: 'Keyboard', what: 'a special I/O instruction reads port 00h' },
  { label: 'OUT 01h', kind: 'write', space: 'io', address: 0x01, digits: 2, device: 'Display', what: 'a special I/O instruction writes port 01h' },
  { label: 'LDA [1234h]', kind: 'read', space: 'memory', address: 0x1234, digits: 4, device: 'RAM', what: 'an ordinary memory read — the I/O ports cannot answer it' },
];

export function IoMapLab({ arg }: { arg: string }) {
  const [mode, setMode] = useState<'memory' | 'port'>(arg === 'port' ? 'port' : 'memory');
  const ops = mode === 'memory' ? MM_OPS : PM_OPS;
  const [pick, setPick] = useState(0);
  const op = ops[Math.min(pick, ops.length - 1)];
  const pins = { iom: (op.space === 'io' ? 1 : 0) as 0 | 1, rd: (op.kind === 'read' ? 0 : 1) as 0 | 1, wr: (op.kind === 'write' ? 0 : 1) as 0 | 1 };
  const ctl = decodeControl(pins);
  const cycle = busCycle(op.kind, op.space);
  const memSegs = mode === 'memory'
    ? [{ name: 'RAM', from: 0x0000, to: 0x7fff, c: CY }, { name: 'ROM', from: 0x8000, to: 0xefff, c: PU }, { name: 'I/O', from: 0xf000, to: 0xf0ff, c: AU }, { name: 'unused', from: 0xf100, to: 0xffff, c: 'rgb(var(--t-ink) / 0.08)' }]
    : [{ name: 'RAM', from: 0x0000, to: 0x7fff, c: CY }, { name: 'ROM', from: 0x8000, to: 0xffff, c: PU }];
  const hit = (s: { from: number; to: number }) => op.space === 'memory' && op.address >= s.from && op.address <= s.to;
  return (
    <Panel
      title="Where do the I/O devices live?"
      sub={mode === 'memory' ? 'Memory-mapped I/O: devices take a slice of the same address space as memory and are used with ordinary LOAD and STORE instructions.' : 'Port-mapped (isolated) I/O: devices have their own small address space, reached only with special IN and OUT instructions. A control line (IO/M̄) tells everyone which space is meant.'}
      right={<Seg value={mode} onChange={(v) => { setMode(v); setPick(0); }} size="sm" options={[{ v: 'memory', label: 'Memory-mapped' }, { v: 'port', label: 'Port-mapped' }]} />}
      foot="Memory-mapped I/O needs no special instructions but uses up addresses; port-mapped I/O keeps the whole memory space for memory but needs IN/OUT instructions and the extra IO/M̄ signal."
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Sub>{mode === 'memory' ? 'One address space: 0000h–FFFFh' : 'Memory space 0000h–FFFFh, plus a separate I/O space 00h–FFh'}</Sub>
          <div className="space-y-1">
            {memSegs.map((s) => (
              <div key={s.name} className={`flex items-center justify-between rounded-md border px-2 py-1.5 font-mono text-[12px] ${hit(s) ? 'border-ink/70' : 'border-ink/[0.06]'}`} style={{ background: s.c === 'rgb(var(--t-ink) / 0.08)' ? s.c : fade(s.c, 0.133) }}>
                <span className="text-ink">{s.name}{s.name === 'I/O' && <span className="text-ink-mute"> · keyboard F000, display F001, timer F002</span>}</span>
                <span className="text-ink-mute">{hex(s.from, 4)}–{hex(s.to, 4)}</span>
              </div>
            ))}
            {mode === 'port' && (
              <div className={`mt-2 rounded-md border px-2 py-1.5 font-mono text-[12px] ${op.space === 'io' ? 'border-ink/70' : 'border-ink/[0.06]'}`} style={{ background: fade(AU, 0.133) }}>
                <span className="text-ink">I/O ports</span><span className="text-ink-mute"> · keyboard 00h, display 01h, timer 02h</span>
              </div>
            )}
          </div>
          <Sub><span className="mt-3 block">Run an instruction</span></Sub>
          <div className="flex flex-wrap gap-1.5">
            {ops.map((o, i) => <Btn key={o.label} tone={i === pick ? 'primary' : 'ghost'} onClick={() => setPick(i)}><span className="font-mono">{o.label}</span></Btn>)}
          </div>
        </div>
        <div>
          <div className="grid grid-cols-2 gap-2">
            <Readout label="Address bus" value={`${hex(op.address, op.digits)}h`} tone="cy" />
            <Readout label="Device that answers" value={op.device} tone="ac" />
            <Readout label="IO/M̄ (1 = I/O)" value={String(pins.iom)} tone={pins.iom ? 'au' : 'ink'} />
            <Readout label="RD̄ · WR̄ (active low)" value={`${pins.rd} · ${pins.wr}`} />
          </div>
          <div className="mt-2 text-[13px] leading-relaxed text-ink-dim"><span className="font-mono text-ink">{op.label}</span> {op.what}. Control bus: <span className="text-ink">{ctl.op}</span>.</div>
          <table className="mt-2 w-full text-[11.5px]">
            <thead><tr className="text-ink-mute"><th className="py-1 text-left font-medium">phase</th><th className="font-medium">address</th><th className="font-medium">RD̄</th><th className="font-medium">WR̄</th><th className="text-left font-medium">data bus</th></tr></thead>
            <tbody>
              {cycle.map((ph) => (
                <tr key={ph.name} className="border-t border-ink/[0.06]" title={ph.note}>
                  <td className="py-1 text-ink">{ph.name}</td>
                  <td className="text-center font-mono">{ph.address ? <span className="text-cy">valid</span> : <span className="text-ink-mute">—</span>}</td>
                  <td className={`text-center font-mono ${ph.rd === 0 ? 'text-accent' : 'text-ink-mute'}`}>{ph.rd}</td>
                  <td className={`text-center font-mono ${ph.wr === 0 ? 'text-accent' : 'text-ink-mute'}`}>{ph.wr}</td>
                  <td className="text-ink-dim">{ph.data === 'Z' ? 'floating (Z)' : ph.data === 'device' ? `${op.device} drives` : 'CPU drives'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ address decoding
const DEC_PRE: Record<string, DecodeConfig & { label: string }> = {
  ex10: { label: '10 lines, 8 × 128 B (all of memory)', lines: 10, chipLines: 7, chips: 8, strategy: 'full' },
  full4: { label: 'Full decoding: 10 lines, 4 × 128 B', lines: 10, chipLines: 7, chips: 4, strategy: 'full' },
  part4: { label: 'Partial decoding: 10 lines, 4 × 128 B', lines: 10, chipLines: 7, chips: 4, strategy: 'partial' },
  try1: { label: 'Try question 1: 12 lines, 512 × 8 chips, all', lines: 12, chipLines: 9, chips: 8, strategy: 'full' },
  try2: { label: 'Try question 2: 12 lines, a quarter, partial', lines: 12, chipLines: 9, chips: 2, strategy: 'partial' },
  big: { label: '16 lines, 4 × 8 KB, full', lines: 16, chipLines: 13, chips: 4, strategy: 'full' },
};
const ROLE_COL = { unused: AU, select: ACC, internal: CY };

export function DecodeLab({ arg }: { arg: string }) {
  const start = DEC_PRE[arg] ? arg : 'full4';
  const [key, setKey] = useState(start);
  const [c, setC] = useState<DecodeConfig>(() => { const { label: _l, ...rest } = DEC_PRE[start]; void _l; return rest; });
  const [probe, setProbe] = useState('');
  const load = (k: string) => { const p = DEC_PRE[k]; if (!p) return; const { label: _l, ...rest } = p; void _l; setKey(k); setC(rest); setProbe(''); };
  const set = (patch: Partial<DecodeConfig>) => { setKey('custom'); setC((old) => { const n = { ...old, ...patch }; n.chips = Math.max(1, Math.min(n.chips, 2 ** Math.max(0, n.lines - n.chipLines))); return n; }); };
  const I = info(c);
  const table = useMemo(() => (I.error ? null : decodeTable(c)), [c, I.error]);
  const digits = Math.ceil(c.lines / 4);
  const probeVal = probe.trim() ? parseInt(probe.trim().replace(/^(0x|\$)/i, '').replace(/h$/i, ''), 16) : NaN;
  const probeOk = Number.isFinite(probeVal) && probeVal >= 0 && probeVal < I.addressable;
  const d = probeOk && !I.error ? decodeAddress(c, probeVal) : null;
  const al = probeOk && !I.error ? aliases(c, probeVal) : [];
  const maxChips = 2 ** Math.max(0, c.lines - c.chipLines);
  // map strip
  const segs = useMemo(() => {
    if (I.error) return [];
    const out: { start: number; end: number; chip: number | null; image: boolean }[] = [];
    for (let k = 0; k < c.chips; k++) chipRanges(c, k).forEach((r, i) => out.push({ ...r, chip: k, image: i > 0 }));
    out.sort((a, b) => a.start - b.start);
    const full: typeof out = [];
    let at = 0;
    for (const s of out) { if (s.start > at) full.push({ start: at, end: s.start - 1, chip: null, image: false }); full.push(s); at = s.end + 1; }
    if (at < I.addressable) full.push({ start: at, end: I.addressable - 1, chip: null, image: false });
    return full;
  }, [c, I.error, I.addressable]);
  const chipCols = [CY, ACC, AU, PU, PK, 'rgb(var(--t-slate))', 'rgb(var(--t-brown))', 'rgb(var(--t-teal))'];

  return (
    <Panel
      title="Address decoding: which chip answers?"
      sub="The high (most significant) address lines choose the chip; the low lines choose a cell inside it. Full decoding uses every line; partial decoding leaves some as don’t-cares (X)."
      right={<Picker value={key} onChange={load} options={[...Object.entries(DEC_PRE).map(([v, p]) => ({ v, label: p.label })), ...(key === 'custom' ? [{ v: 'custom', label: 'Your own system' }] : [])]} />}
      foot="With partial decoding the unused lines are ignored, so each cell answers to 2^(unused lines) different addresses — aliases or images. It saves decoding gates; the price is a memory map full of copies."
    >
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
        <Slider label={<span className="inline-block w-28">Address lines</span>} value={c.lines} min={6} max={16} step={1} onChange={(v) => set({ lines: Math.round(v) })} display={`${c.lines} → ${formatBytes(2 ** c.lines)}`} />
        <Slider label={<span className="inline-block w-28">Chip size</span>} value={c.chipLines} min={3} max={Math.min(13, c.lines)} step={1} onChange={(v) => set({ chipLines: Math.round(v) })} display={`${2 ** c.chipLines} × 8`} />
        <Slider label={<span className="inline-block w-28">Chips fitted</span>} value={c.chips} min={1} max={Math.max(1, Math.min(16, maxChips))} step={1} onChange={(v) => set({ chips: Math.round(v) })} display={`${c.chips}`} />
        <div className="flex items-center gap-2.5 text-[12.5px]"><span className="w-28 text-ink-dim">Strategy</span><Seg value={c.strategy} onChange={(v: Strategy) => set({ strategy: v })} size="sm" options={[{ v: 'full', label: 'Full' }, { v: 'partial', label: 'Partial' }]} /></div>
      </div>
      {I.error ? <div className="mt-3"><Note tone="co">{I.error}</Note></div> : table && (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 md:grid-cols-6">
            <Readout label="Largest memory" value={formatBytes(I.addressable)} />
            <Readout label="Implemented" value={formatBytes(I.implemented)} tone="ac" />
            <Readout label="Chips" value={`${c.chips} = ${formatBytes(I.implemented)} ÷ ${2 ** c.chipLines}`} />
            <Readout label="Select lines" value={`${I.selectLines}`} tone="ac" />
            <Readout label="Lines inside a chip" value={`${c.chipLines}`} tone="cy" />
            <Readout label={c.strategy === 'full' ? 'Unused lines (= 0)' : 'Don’t-care lines (X)'} value={`${I.unusedLines}`} tone="au" />
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="border-separate border-spacing-[3px] text-center font-mono text-[12px]">
              <thead>
                <tr className="text-[10.5px] text-ink-mute"><th />{table.head.map((h) => <th key={h.line} className="font-normal" style={{ color: ROLE_COL[h.role] }}>A{h.line}</th>)}<th className="pl-2 text-left font-normal">range</th></tr>
              </thead>
              <tbody>
                {table.rows.map((row, k) => (
                  <tr key={k}>
                    <td className="pr-2 text-left font-sans text-[12px] font-semibold" style={{ color: chipCols[k % chipCols.length] }}>MEM{k}</td>
                    {row.map((v, j) => {
                      const role = table.head[j].role;
                      return <td key={j} className="h-6 w-6 rounded" style={{ background: role === 'select' ? 'rgb(var(--t-deep) / 0.16)' : role === 'unused' ? 'rgb(var(--t-au) / 0.12)' : 'rgb(var(--t-blue) / 0.07)', color: role === 'internal' ? MUTE : role === 'unused' ? AU : 'rgb(var(--t-ink))' }}>{v}</td>;
                    })}
                    <td className="pl-2 text-left text-[11.5px] text-ink-dim">{chipRanges(c, k).slice(0, 4).map((r) => `${hex(r.start, digits)}–${hex(r.end, digits)}`).join(', ')}{chipRanges(c, k).length > 4 ? ' …' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-mute">
            <span><span style={{ color: ACC }}>■</span> chip-select lines (to the decoder)</span>
            <span><span style={{ color: CY }}>■</span> address inside the chip (X)</span>
            <span><span style={{ color: AU }}>■</span> {c.strategy === 'full' ? 'unused high lines, fixed at 0' : 'not used: don’t care (X)'}</span>
          </div>
          <div className="mt-3">
            <Sub>Memory map ({hex(0, digits)}h at the left, {hex(I.addressable - 1, digits)}h at the right)</Sub>
            <div className="flex h-9 w-full overflow-hidden rounded-md border border-ink/10">
              {segs.map((s, i) => {
                const w = ((s.end - s.start + 1) / I.addressable) * 100;
                return (
                  <div key={i} title={`${s.chip === null ? 'not used' : `MEM${s.chip}${s.image ? ' (image)' : ''}`}: ${hex(s.start, digits)}–${hex(s.end, digits)}`}
                    className="flex items-center justify-center border-r border-bg text-[10px] font-semibold"
                    style={{ width: `${w}%`, background: s.chip === null ? 'rgb(var(--t-ink) / 0.04)' : fade(chipCols[s.chip % chipCols.length], s.image ? 0.1882 : 0.4392), color: s.chip === null ? MUTE : INK, backgroundImage: s.image ? 'repeating-linear-gradient(45deg, rgb(var(--t-ink) / 0.18) 0 3px, transparent 3px 7px)' : undefined }}>
                    {w > 6 ? (s.chip === null ? 'not used' : `M${s.chip}`) : ''}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ink-dim">
            Probe an address: <Field value={probe} onChange={setProbe} width="w-24" placeholder={`${hex(Math.min(I.addressable - 1, 0x1a5), digits)}`} /> <span className="text-[11.5px] text-ink-mute">(hex)</span>
            {probe.trim() && !probeOk && <span className="text-co">use a hex address from 0 to {hex(I.addressable - 1, digits)}</span>}
            {d && (
              <span className="text-ink">
                <span className="font-mono"><span style={{ color: AU }}>{bin(probeVal, c.lines).slice(0, I.unusedLines)}</span><span style={{ color: ACC }}>{bin(probeVal, c.lines).slice(I.unusedLines, I.unusedLines + I.selectLines)}</span><span style={{ color: CY }}>{bin(probeVal, c.lines).slice(I.unusedLines + I.selectLines)}</span></span> → {d.chip === null ? <span className="text-co">no chip answers (the data bus floats)</span> : <>MEM{d.chip}, cell {d.offset} ({hex(d.offset, Math.ceil(c.chipLines / 4))}h){al.length > 1 && <span className="text-au"> · the same cell also answers at {al.filter((x) => x !== probeVal).map((x) => hex(x, digits) + 'h').join(', ')}</span>}</>}
              </span>
            )}
          </div>
        </>
      )}
    </Panel>
  );
}

// ================================================================================================ memory address map
type Unit = 'B' | 'KB' | 'MB';
interface Dev { name: string; size: number; unit: Unit }
const MAP_PRE: Record<string, { label: string; start: number; digits: number; devs: Dev[] }> = {
  ex1k: { label: 'Lecture 5 example: 4 RAMs + 1 ROM in 1 KB', start: 0, digits: 4, devs: [{ name: 'RAM 1', size: 128, unit: 'B' }, { name: 'RAM 2', size: 128, unit: 'B' }, { name: 'RAM 3', size: 128, unit: 'B' }, { name: 'RAM 4', size: 128, unit: 'B' }, { name: 'ROM', size: 512, unit: 'B' }] },
  ex5: { label: 'Lecture 5 exercise: ROM, RAM, ROM, PER 1, PER 2', start: 0, digits: 6, devs: [{ name: 'ROM 1', size: 4, unit: 'KB' }, { name: 'RAM 1', size: 8, unit: 'KB' }, { name: 'ROM 2', size: 4, unit: 'KB' }, { name: 'PER 1', size: 4, unit: 'B' }, { name: 'PER 2', size: 2, unit: 'B' }] },
  sys64: { label: 'A 64 KB system: ROM, RAM, I/O', start: 0, digits: 4, devs: [{ name: 'ROM', size: 16, unit: 'KB' }, { name: 'RAM', size: 32, unit: 'KB' }, { name: 'I/O', size: 256, unit: 'B' }] },
};
const bytesOf = (d: Dev) => d.size * { B: 1, KB: 1024, MB: 1024 * 1024 }[d.unit];

export function MemMapLab({ arg }: { arg: string }) {
  const start0 = MAP_PRE[arg] ? arg : 'ex5';
  const [key, setKey] = useState(start0);
  const [devs, setDevs] = useState<Dev[]>(MAP_PRE[start0].devs.map((d) => ({ ...d })));
  const [startText, setStartText] = useState(hex(MAP_PRE[start0].start, MAP_PRE[start0].digits));
  const [digits, setDigits] = useState(MAP_PRE[start0].digits);
  const [sel, setSel] = useState(0);
  const load = (k: string) => { const p = MAP_PRE[k]; if (!p) return; setKey(k); setDevs(p.devs.map((d) => ({ ...d }))); setStartText(hex(p.start, p.digits)); setDigits(p.digits); setSel(0); };
  const edit = (i: number, patch: Partial<Dev>) => { setKey('custom'); setDevs(devs.map((d, j) => (j === i ? { ...d, ...patch } : d))); };
  const move = (i: number, by: number) => { const j = i + by; if (j < 0 || j >= devs.length) return; const n = devs.slice(); [n[i], n[j]] = [n[j], n[i]]; setDevs(n); setKey('custom'); setSel(j); };
  const startVal = parseInt(startText.replace(/^(0x|\$)/i, '').replace(/h$/i, '') || '0', 16);
  const ok = Number.isFinite(startVal) && startVal >= 0;
  const map = memoryMap(devs.map((d) => ({ name: d.name, bytes: Math.max(1, Math.round(bytesOf(d))) })), ok ? startVal : 0);
  const top = 16 ** digits - 1;
  const over = map.length > 0 && map[map.length - 1].end > top;
  const total = map.reduce((s, m) => s + m.bytes, 0);
  const cols = [CY, PU, ACC, AU, PK, 'rgb(var(--t-slate))', 'rgb(var(--t-brown))'];
  const cur = map[Math.min(sel, map.length - 1)];
  return (
    <Panel
      title="Build a memory address map"
      sub="Devices are placed one after another from the start address. Each one ends at start + size − 1; the next starts one address later."
      right={<Picker value={key} onChange={load} options={[...Object.entries(MAP_PRE).map(([v, p]) => ({ v, label: p.label })), ...(key === 'custom' ? [{ v: 'custom', label: 'Your own map' }] : [])]} />}
      foot="Work in hexadecimal: 4 KB = 4,096 bytes = 1000h, so a 4 KB device starting at 000000h ends at 000FFFh and the next device starts at 001000h. The $ sign just means “hexadecimal”."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="min-w-0">
          <Row className="mb-2">
            <Field value={startText} onChange={(v) => { setStartText(v); setKey('custom'); }} width="w-28" label="Start at $" />
            <span className="text-[12.5px] text-ink-dim">hex digits</span>
            <Seg value={String(digits) as '4'} onChange={(v) => setDigits(Number(v))} size="sm" options={[{ v: '4' as '4', label: '4' }, { v: '6' as '4', label: '6' }]} />
            <Btn tone="quiet" onClick={() => { setDevs([...devs, { name: `DEV ${devs.length + 1}`, size: 1, unit: 'KB' }]); setKey('custom'); }}>+ device</Btn>
          </Row>
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 text-left font-medium">device</th><th className="text-left font-medium">size</th><th className="text-right font-medium">start</th><th className="text-right font-medium">end</th><th /></tr></thead>
              <tbody>
                {devs.map((d, i) => (
                  <tr key={i} onClick={() => setSel(i)} className={`border-t border-ink/[0.06] ${i === sel ? 'bg-ink/[0.04]' : ''}`}>
                    <td className="py-1 pr-1"><input value={d.name} onChange={(e) => edit(i, { name: e.target.value })} className="w-20 rounded border border-ink/10 bg-bg px-1.5 py-0.5 text-[12.5px] text-ink outline-none" style={{ borderLeft: `3px solid ${cols[i % cols.length]}` }} /></td>
                    <td className="pr-1"><span className="inline-flex gap-1"><input type="number" min={1} value={d.size} onChange={(e) => edit(i, { size: Math.max(1, Number(e.target.value) || 1) })} className="w-16 rounded border border-ink/10 bg-bg px-1.5 py-0.5 font-mono text-[12.5px] text-ink outline-none" />
                      <select value={d.unit} onChange={(e) => edit(i, { unit: e.target.value as Unit })} className="rounded border border-ink/10 bg-bg px-1 text-[12px] text-ink outline-none"><option>B</option><option>KB</option><option>MB</option></select></span></td>
                    <td className="text-right font-mono text-ink">{map[i] ? addr(map[i].start, digits) : ''}</td>
                    <td className={`text-right font-mono ${map[i] && map[i].end > top ? 'text-co' : 'text-accent'}`}>{map[i] ? addr(map[i].end, digits) : ''}</td>
                    <td className="whitespace-nowrap pl-1 text-right">
                      <button onClick={(e) => { e.stopPropagation(); move(i, -1); }} className="px-1 text-ink-mute hover:text-ink" aria-label="Move up">↑</button>
                      <button onClick={(e) => { e.stopPropagation(); move(i, 1); }} className="px-1 text-ink-mute hover:text-ink" aria-label="Move down">↓</button>
                      <button onClick={(e) => { e.stopPropagation(); if (devs.length > 1) { setDevs(devs.filter((_, j) => j !== i)); setKey('custom'); setSel(0); } }} className="px-1 text-ink-mute hover:text-co" aria-label="Remove">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {cur && (
            <div className="mt-3 rounded-lg border border-ink/[0.08] bg-bg/60 px-3 py-2 text-[13px] text-ink-dim">
              <span className="font-semibold text-ink">{cur.name}</span>: size {group3(cur.bytes)} bytes = {hex(cur.bytes)}h. End = start + size − 1 = {addr(cur.start, digits)} + {hex(cur.bytes)}h − 1 = <span className="font-mono text-accent">{addr(cur.end, digits)}</span>. The next device starts at {addr(cur.end + 1, digits)}.
            </div>
          )}
          {over && <div className="mt-2"><Note tone="co">{`The map runs past ${addr(top, digits)} — more hex digits (address lines) are needed.`}</Note></div>}
          <div className="mt-2 text-[12px] text-ink-mute">Total: {formatBytes(total)} ({group3(total)} bytes).</div>
        </div>
        <div>
          <Sub>Map (lowest address at the top)</Sub>
          <div className="flex flex-col overflow-hidden rounded-md border border-ink/10">
            {map.map((m, i) => {
              const h = Math.max(24, Math.min(110, (m.bytes / Math.max(1, total)) * 260));
              return (
                <button key={i} onClick={() => setSel(i)} className="relative flex items-center justify-between border-b border-bg px-2 text-left" style={{ height: h, background: fade(cols[i % cols.length], i === sel ? 0.4 : 0.2) }}>
                  <span className="text-[12px] font-semibold text-ink">{m.name}</span>
                  <span className="text-right font-mono text-[10px] leading-tight text-ink-dim dark:text-ink">{addr(m.start, digits)}<br />{addr(m.end, digits)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}
