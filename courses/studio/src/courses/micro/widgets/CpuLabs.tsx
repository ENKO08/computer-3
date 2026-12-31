// Lecture 4: the inside of the simple microprocessor (registers and buses), tri-state buffers on a
// shared bus, and the fetch–decode–execute cycle one microcycle at a time on the trainer's teaching CPU.
import { useMemo, useState } from 'react';
import { Panel, Seg, Readout } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { triState, resolveWire, BUFFER_LABEL, isEnabled, type BufferType, type Level } from '../engine/signals';
import { assemble, boot, tick, nameByte, opDef, type CpuState } from '../engine/cpu';
import { fade, Picker, Note, Row, Sub, hex, bin, ACC, CY, AU, CO, INK, MUTE, MONO } from './common';

// ================================================================================================ the datapath
type Part = 'CR' | 'MAR' | 'MDR' | 'IR' | 'CL' | 'B' | 'C' | 'D' | 'E' | 'PC' | 'DP' | 'SP' | 'A' | 'TMP' | 'ALU' | 'PSW';
const INFO: Record<Part, { name: string; full: string; role: string; bus: string }> = {
  MAR: { name: 'MAR', full: 'Memory Address Register', role: 'Holds the address of the memory location (or I/O device) about to be read or written. Memory only ever sees the address in the MAR.', bus: 'Drives the address bus (one-way, out of the CPU).' },
  MDR: { name: 'MDR', full: 'Memory Data Register', role: 'Holds the word on its way to or from memory: what was just read, or what is about to be written.', bus: 'Connected to the data bus (two-way).' },
  IR: { name: 'IR', full: 'Instruction Register', role: 'Holds the instruction being executed, so the control logic can decode it.', bus: 'Loaded from the MDR over the internal bus.' },
  PC: { name: 'PC', full: 'Program Counter', role: 'Holds the address of the NEXT instruction. It is copied to the MAR at the start of every fetch and then incremented.', bus: 'On the internal bus.' },
  CR: { name: 'CR', full: 'Control Register', role: 'Loaded by the control logic to manage memory and I/O operations (read, write, memory or I/O).', bus: 'Drives the control bus.' },
  CL: { name: 'Control logic', full: 'Control Unit (CU)', role: 'The manager: fetches instructions, decodes them, generates the control signals for the ALU, registers and memory, and keeps everything in step with the clock.', bus: 'Sends control lines to every register (which one drives the bus, which one latches it).' },
  A: { name: 'A', full: 'Accumulator', role: 'The main working register of the ALU: one ALU input comes from A, and the result usually returns to A.', bus: 'On the internal bus; feeds the ALU.' },
  TMP: { name: 'TmpR', full: 'Temporary Register', role: 'Holds the ALU’s second operand for one operation, so A and the second value reach the ALU together.', bus: 'Loaded from the internal bus; feeds the ALU.' },
  ALU: { name: 'ALU', full: 'Arithmetic Logic Unit', role: 'The mathematical brain: addition, subtraction, AND, OR, NOT, XOR, shifts and comparisons. It takes data from registers and returns the result to a register.', bus: 'Its output goes back onto the internal bus.' },
  PSW: { name: 'PSW', full: 'Process Status Word', role: 'Stores status and error flags set by the last ALU operation: zero (Z), carry (C), negative/sign (N), overflow (V), parity (P).', bus: 'Written by the ALU; read by conditional jumps.' },
  DP: { name: 'DP', full: 'Data Pointer', role: 'Holds the address of an operand needed for an operation (a pointer into memory).', bus: 'On the internal bus; copied to the MAR when the operand is fetched.' },
  SP: { name: 'SP', full: 'Stack Pointer', role: 'Holds the address of the top of the stack, used for subroutine calls, interrupts and temporary storage.', bus: 'On the internal bus.' },
  B: { name: 'B', full: 'General-purpose register', role: 'Temporary storage and data manipulation (B, C, D, E …).', bus: 'On the internal bus.' },
  C: { name: 'C', full: 'General-purpose register', role: 'Temporary storage and data manipulation (B, C, D, E …).', bus: 'On the internal bus.' },
  D: { name: 'D', full: 'General-purpose register', role: 'Temporary storage and data manipulation (B, C, D, E …).', bus: 'On the internal bus.' },
  E: { name: 'E', full: 'General-purpose register', role: 'Temporary storage and data manipulation (B, C, D, E …).', bus: 'On the internal bus.' },
};
const TRANSFERS: Record<string, { label: string; parts: Part[]; ext?: 'address' | 'data' | 'control'; note: string }> = {
  none: { label: 'Just explore', parts: [], note: 'Pick a transfer from the menu (for example stage 1 of the fetch, MAR ← PC) to light up the parts it uses. Click any block to read its job on the left.' },
  f1: { label: 'MAR ← PC', parts: ['PC', 'MAR'], note: 'Fetch, stage 1: the PC drives the internal bus and the MAR latches it.' },
  f2: { label: 'PC ← PC + 1', parts: ['PC'], note: 'Fetch, stage 2: the PC steps on to the next instruction straight away.' },
  f3: { label: 'MDR ← M[MAR]', parts: ['MAR', 'MDR', 'CR'], ext: 'data', note: 'Fetch, stages 3–4: the MAR drives the address bus, the CR asserts “read”, and memory answers on the data bus into the MDR.' },
  f4: { label: 'IR ← MDR', parts: ['MDR', 'IR', 'CL'], note: 'Fetch, stage 5: the instruction goes to the IR, where the control logic decodes it.' },
  ex: { label: 'A ← A + TmpR', parts: ['A', 'TMP', 'ALU', 'PSW'], note: 'Execute: the ALU adds A and TmpR, the result returns to A and the flags go to the PSW.' },
  sp: { label: 'SP ← SP − 1', parts: ['SP'], note: 'A push: the stack pointer moves down to make room.' },
};

export function DatapathLab() {
  const [sel, setSel] = useState<Part>('MAR');
  const [tr, setTr] = useState('none');
  const T = TRANSFERS[tr];
  const hot = (p: Part) => T.parts.includes(p);
  const box = (p: Part, x: number, y: number, w: number, h: number, label = INFO[p].name) => (
    <g key={p} onClick={() => setSel(p)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={hot(p) ? 'rgb(var(--t-deep) / 0.22)' : sel === p ? 'rgb(var(--t-ink) / 0.10)' : 'rgb(var(--t-ink) / 0.035)'} stroke={hot(p) ? ACC : sel === p ? INK : 'rgb(var(--t-ink) / 0.35)'} strokeWidth={hot(p) || sel === p ? 1.8 : 1.1} />
      <text x={x + w / 2} y={y + h / 2 + 4.5} textAnchor="middle" fontSize={label.length > 6 ? 11.5 : 13} fill={INK} fontFamily={label.length > 4 ? 'Inter, sans-serif' : MONO} fontWeight={600}>{label}</text>
    </g>
  );
  const internalHot = T.parts.length > 1 || tr === 'ex';
  const busCol = (k: 'address' | 'data' | 'control') => ((tr === 'f3' && (k === 'address' || k === 'data' || k === 'control')) ? ACC : 'rgb(var(--t-ink) / 0.28)');
  const info = INFO[sel];
  return (
    <Panel
      title="Inside the simple microprocessor"
      sub="The block diagram from Lecture 4. Click a register to see its job; pick a transfer to see which parts take part."
      right={<Picker value={tr} onChange={setTr} label="Transfer" options={Object.entries(TRANSFERS).map(([v, t]) => ({ v, label: t.label }))} />}
      foot="Only one register may drive the internal bus at a time; every other register’s tri-state buffer is switched off (Hi-Z). The control logic decides who drives and who latches in each clock cycle."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 660 360" className="mx-auto block w-full min-w-[520px] max-w-[720px]">
          {([['control', 26, 'Control bus'], ['address', 58, 'Address bus'], ['data', 90, 'Data bus']] as const).map(([k, x, lab]) => (
            <g key={k}>
              <rect x={x - 7} y={24} width={14} height={310} rx={3} fill={busCol(k) === ACC ? 'rgb(var(--t-deep) / 0.25)' : 'rgb(var(--t-ink) / 0.05)'} stroke={busCol(k)} />
              <text x={x + 4} y={300} transform={`rotate(-90 ${x + 4} 300)`} fontSize="10.5" fill={MUTE}>{lab}</text>
            </g>
          ))}
          <line x1={33} x2={130} y1={44} y2={44} stroke={busCol('control')} strokeWidth={1.4} />
          <line x1={65} x2={130} y1={124} y2={124} stroke={busCol('address')} strokeWidth={1.4} />
          <line x1={97} x2={130} y1={184} y2={184} stroke={busCol('data')} strokeWidth={1.4} />
          <rect x={118} y={226} width={500} height={9} rx={3} fill={internalHot ? 'rgb(var(--t-deep) / 0.35)' : 'rgb(var(--t-ink) / 0.10)'} stroke={internalHot ? ACC : 'rgb(var(--t-ink) / 0.3)'} />
          <text x={330} y={222} textAnchor="middle" fontSize="11" fill={MUTE}>internal bus</text>
          {[[160, 138], [160, 198], [245, 98]].map(([x, y], i) => <line key={i} x1={x} x2={x} y1={y} y2={226} stroke="rgb(var(--t-ink) / 0.3)" />)}
          <line x1={300} x2={300} y1={235} y2={262} stroke="rgb(var(--t-ink) / 0.3)" />
          <line x1={455} x2={455} y1={235} y2={262} stroke="rgb(var(--t-ink) / 0.3)" />
          <line x1={530} x2={530} y1={235} y2={262} stroke="rgb(var(--t-ink) / 0.3)" />
          <path d="M600 316 L600 235" stroke={tr === 'ex' ? ACC : 'rgb(var(--t-ink) / 0.3)'} strokeWidth={1.4} />
          <line x1={455} x2={470} y1={286} y2={300} stroke="rgb(var(--t-ink) / 0.3)" />
          <line x1={530} x2={515} y1={286} y2={300} stroke="rgb(var(--t-ink) / 0.3)" />
          <line x1={330} x2={300} y1={50} y2={70} stroke="rgb(var(--t-ink) / 0.2)" strokeDasharray="3 3" />
          <text x={196} y={60} fontSize="10" fill={CO} opacity={0.8}>control lines</text>
          {box('CR', 130, 30, 60, 28)}
          {box('MAR', 130, 110, 60, 28)}
          {box('MDR', 130, 170, 60, 28)}
          {box('IR', 220, 70, 50, 28)}
          {box('CL', 290, 46, 120, 42, 'Control logic')}
          {box('B', 240, 262, 60, 20)}{box('C', 300, 262, 60, 20)}
          {box('D', 240, 282, 60, 20)}{box('E', 300, 282, 60, 20)}
          {box('PC', 240, 302, 120, 18)}{box('DP', 240, 320, 120, 18)}{box('SP', 240, 338, 120, 18)}
          {box('A', 430, 262, 50, 24)}
          {box('TMP', 500, 262, 60, 24, 'TmpR')}
          <g onClick={() => setSel('ALU')} style={{ cursor: 'pointer' }}>
            <path d="M440 300 L590 300 L565 336 L465 336 Z" fill={hot('ALU') ? 'rgb(var(--t-deep) / 0.22)' : sel === 'ALU' ? 'rgb(var(--t-ink) / 0.10)' : 'rgb(var(--t-ink) / 0.035)'} stroke={hot('ALU') ? ACC : sel === 'ALU' ? INK : 'rgb(var(--t-ink) / 0.35)'} strokeWidth={hot('ALU') || sel === 'ALU' ? 1.8 : 1.1} />
            <text x={515} y={323} textAnchor="middle" fontSize="13" fill={INK} fontWeight={600} fontFamily={MONO}>ALU</text>
          </g>
          <line x1={565} x2={600} y1={318} y2={318} stroke={tr === 'ex' ? ACC : 'rgb(var(--t-ink) / 0.3)'} />
          {box('PSW', 380, 306, 46, 24)}
          <line x1={426} x2={452} y1={318} y2={318} stroke="rgb(var(--t-ink) / 0.3)" />
        </svg>
      </div>
      <div className="mt-2 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-ink/[0.08] bg-bg/60 p-3">
          <div className="text-[15px] font-semibold text-ink">{info.name} <span className="text-[13px] font-normal text-ink-mute">· {info.full}</span></div>
          <div className="mt-1 text-[13.5px] leading-relaxed text-ink-dim">{info.role}</div>
          <div className="mt-1.5 text-[12.5px] text-cy">{info.bus}</div>
        </div>
        <Note tone={tr === 'none' ? 'cy' : 'ac'}>{T.note}</Note>
      </div>
    </Panel>
  );
}

// ================================================================================================ tri-state buffers
const TYPES: BufferType[] = ['high', 'low', 'high-inv', 'low-inv'];
const SOURCES = [{ name: 'A', value: 0x3c }, { name: 'B', value: 0xa5 }, { name: 'C', value: 0x0f }];

export function TriStateLab({ arg }: { arg: string }) {
  const [mode, setMode] = useState<'one' | 'bus'>(arg === 'bus' ? 'bus' : 'one');
  const [type, setType] = useState<BufferType>('low');
  const [inp, setInp] = useState<0 | 1>(1);
  const [en, setEn] = useState<0 | 1>(0);
  const [ens, setEns] = useState<(0 | 1)[]>([1, 0, 1]);
  const out = triState(type, inp, en);
  const low = type.startsWith('low');
  const inv = type.endsWith('inv');
  const wire = (l: Level) => (l === 'Z' ? 'rgb(var(--t-ink) / 0.3)' : l === 1 ? ACC : l === 'X' ? CO : 'rgb(var(--t-mute))');
  const busBits = useMemo(() => Array.from({ length: 8 }, (_, k) => {
    const bit = 7 - k;
    return resolveWire(SOURCES.map((src, i) => (ens[i] === 0 ? (((src.value >> bit) & 1) as 0 | 1) : 'Z')));
  }), [ens]);
  const drivers = SOURCES.filter((_, i) => ens[i] === 0);
  const clash = busBits.includes('X');

  return (
    <Panel
      title={mode === 'one' ? 'A tri-state buffer: 0, 1 or switched off' : 'Three registers, one bus'}
      sub={mode === 'one' ? 'A tri-state buffer is a switch controlled by its enable input. Enabled, it passes its input; disabled, its output is disconnected — high impedance, Hi-Z.' : 'Each register reaches the bus through an active-low tri-state buffer. Pull an enable LOW to let that register drive the bus.'}
      right={<Seg value={mode} onChange={setMode} size="sm" options={[{ v: 'one', label: 'One buffer' }, { v: 'bus', label: 'Shared bus' }]} />}
      foot="Active-low buffers are the usual choice: switching one on only needs the enable pulled to 0 V, while an active-high buffer needs a proper voltage generated every time it is enabled."
    >
      {mode === 'one' ? (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
          <div>
            <Row className="mb-2">
              <Seg value={type} onChange={setType} size="sm" options={TYPES.map((t) => ({ v: t, label: BUFFER_LABEL[t].replace('Active-', '').replace(' inverting', ' inv.') }))} />
            </Row>
            <svg viewBox="0 0 300 150" className="block w-full max-w-[380px]">
              <line x1={20} x2={90} y1={80} y2={80} stroke={wire(inp)} strokeWidth={3} />
              <text x={20} y={70} fontSize="12" fill={MUTE}>IN = {inp}</text>
              <path d="M90 45 L90 115 L165 80 Z" fill="rgb(var(--t-ink) / 0.04)" stroke={INK} strokeWidth={1.6} />
              {inv && <circle cx={170} cy={80} r={5} fill="rgb(var(--t-panel))" stroke={INK} strokeWidth={1.6} />}
              <line x1={inv ? 175 : 165} x2={280} y1={80} y2={80} stroke={wire(out)} strokeWidth={3} strokeDasharray={out === 'Z' ? '6 5' : undefined} />
              <text x={215} y={70} fontSize="12" fill={out === 'Z' ? MUTE : INK} fontWeight={600}>OUT = {out === 'Z' ? 'Hi-Z' : out}</text>
              <line x1={127} x2={127} y1={14} y2={low ? 51 : 63} stroke={wire(en)} strokeWidth={2.4} />
              {low && <circle cx={127} cy={57} r={5} fill="rgb(var(--t-panel))" stroke={INK} strokeWidth={1.6} />}
              <text x={136} y={24} fontSize="12" fill={MUTE}>{low ? 'EN̄' : 'EN'} = {en}</text>
              <text x={20} y={140} fontSize="11.5" fill={isEnabled(type, en) ? ACC : MUTE}>{isEnabled(type, en) ? `enabled: the input ${inv ? 'is inverted and ' : ''}passes through` : 'disabled: output disconnected (high impedance)'}</text>
            </svg>
            <Row className="mt-1">
              <span className="text-[12.5px] text-ink-dim">IN</span><Seg value={String(inp) as '0' | '1'} onChange={(v) => setInp(Number(v) as 0 | 1)} size="sm" options={[{ v: '0', label: '0' }, { v: '1', label: '1' }]} />
              <span className="ml-2 text-[12.5px] text-ink-dim">{low ? 'EN̄' : 'EN'}</span><Seg value={String(en) as '0' | '1'} onChange={(v) => setEn(Number(v) as 0 | 1)} size="sm" options={[{ v: '0', label: '0' }, { v: '1', label: '1' }]} />
            </Row>
          </div>
          <div>
            <Sub>Truth table · {BUFFER_LABEL[type]}</Sub>
            <table className="w-full text-center font-mono text-[13px]">
              <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 font-medium">{low ? 'EN̄' : 'EN'}</th><th className="font-medium">IN</th><th className="font-medium">OUT</th></tr></thead>
              <tbody>
                {([0, 1] as const).flatMap((e) => ([0, 1] as const).map((i) => {
                  const o = triState(type, i, e);
                  const on = e === en && i === inp;
                  return <tr key={`${e}${i}`} className={`border-t border-ink/[0.06] ${on ? 'bg-accent/10' : ''}`}><td className="py-1">{e}</td><td>{i}</td><td className={o === 'Z' ? 'text-ink-mute' : 'text-ink'}>{o === 'Z' ? 'Z' : o}</td></tr>;
                }))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div>
          <div className="grid gap-2 sm:grid-cols-3">
            {SOURCES.map((src, i) => (
              <div key={src.name} className={`rounded-xl border p-2.5 ${ens[i] === 0 ? 'border-accent/45 bg-accent/[0.06]' : 'border-ink/[0.08] bg-bg/50'}`}>
                <div className="flex items-center justify-between"><span className="font-mono text-[14px] font-semibold text-ink">Register {src.name}</span><span className="font-mono text-[12px] text-ink-mute">{hex(src.value)}h</span></div>
                <div className="mt-1 font-mono text-[13px] tracking-[0.18em] text-ink-dim">{bin(src.value, 8)}</div>
                <div className="mt-2 flex items-center gap-2 text-[12px] text-ink-dim">EN̄
                  <Seg value={String(ens[i]) as '0' | '1'} onChange={(v) => setEns(ens.map((x, j) => (j === i ? (Number(v) as 0 | 1) : x)))} size="sm" options={[{ v: '0', label: '0 drive' }, { v: '1', label: '1 off' }]} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 text-center">
            <Sub>The 8 bus wires</Sub>
            <div className="inline-flex gap-1.5">
              {busBits.map((b, k) => (
                <span key={k} className={`inline-flex h-10 w-9 items-center justify-center rounded-md border font-mono text-[16px] ${b === 'X' ? 'border-co/60 bg-co/15 text-co' : b === 'Z' ? 'border-ink/10 text-ink-mute' : 'border-accent/50 bg-accent/10 text-accent'}`}>{b}</span>
              ))}
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-ink-mute">D7 … D0</div>
          </div>
          <div className="mt-3">
            <Note tone={clash ? 'co' : drivers.length === 1 ? 'ac' : 'au'}>
              {drivers.length === 0 ? 'No register is enabled, so nothing drives the bus: every wire floats at high impedance (Z). Whatever latches it now reads garbage.'
                : drivers.length === 1 ? `Only register ${drivers[0].name} is enabled, so the bus carries ${hex(drivers[0].value)}h and any register told to latch (for example the MAR) gets a clean copy.`
                : clash ? `${drivers.map((d) => d.name).join(' and ')} are both driving. Where their bits differ the wire is pulled to 0 and 1 at once (X): bus contention — wrong data and wasted current. The control unit must enable exactly one driver.`
                : `${drivers.map((d) => d.name).join(' and ')} are both driving and happen to agree on every bit — still a design error, because the next pair of values will clash.`}
            </Note>
          </div>
        </div>
      )}
    </Panel>
  );
}

// ================================================================================================ fetch–decode–execute
const PROGS: Record<string, { label: string; about: string; source: string; data: { addr: number; label: string }[] }> = {
  zxy: {
    label: 'Z = X + Y (Lecture 4)',
    about: 'Two sources in memory, one destination: the instruction Z = X + Y from the notes, as three machine instructions.',
    source: `        LDA [X]\n        ADD [Y]\n        STA [Z]\n        HLT\n        ORG 50h\nX:      DB 2Ch\nY:      DB 19h\nZ:      DB 0`,
    data: [{ addr: 0x50, label: 'X' }, { addr: 0x51, label: 'Y' }, { addr: 0x52, label: 'Z' }],
  },
  imm: {
    label: 'Load, add a constant, store',
    about: 'An immediate operand: the number to add is the byte straight after the opcode.',
    source: `        LDA [X]\n        ADD 05h\n        STA [X]\n        HLT\n        ORG 50h\nX:      DB 10h`,
    data: [{ addr: 0x50, label: 'X' }],
  },
  jump: {
    label: 'A jump changes the PC',
    about: 'JMP simply overwrites the PC, so the next fetch comes from somewhere else.',
    source: `        MVI A,07h\n        JMP SKIP\n        MVI A,99h\nSKIP:   STA [X]\n        HLT\n        ORG 50h\nX:      DB 0`,
    data: [{ addr: 0x50, label: 'X' }],
  },
};
const STAGES = [
  'PC → MAR',
  'PC + 1 → PC',
  'MAR drives the address bus',
  'memory word → data bus → MDR',
  'MDR → IR',
  'decode and execute',
  'back to stage 1',
];
const stageIndex = (s: string | null): number[] => (!s ? [] : s === 'Stage 1' ? [0] : s === 'Stage 2' ? [1] : s === 'Stages 3 and 4' ? [2, 3] : s === 'Stage 5' ? [4] : s === 'Stage 6' ? [5] : []);

export function FdeLab({ arg }: { arg: string }) {
  const start = PROGS[arg] ? arg : 'zxy';
  const [key, setKey] = useState(start);
  const P = PROGS[key];
  const run = useMemo(() => {
    const asm = assemble(P.source);
    let st: CpuState = boot(asm.mem, asm.start);
    const trace: CpuState[] = [st];
    for (let i = 0; i < 400 && !st.halted && !st.fault; i++) { st = tick(st); trace.push(st); }
    return { asm, trace };
  }, [P.source]);
  const s = useSteps(run.trace.length, { resetKey: key, interval: 1000 });
  const st = run.trace[s.i];
  const last = st.last;
  const instrAddrs = new Set(run.asm.lines.map((l) => l.address));
  const progEnd = Math.max(...run.asm.lines.map((l) => l.address + 1 + (opDef(run.asm.mem[l.address])?.extra ?? 0)));
  const rows = [...Array.from({ length: progEnd }, (_, a) => a), ...P.data.map((d) => d.addr)];
  const touched = last && last.address !== null ? last.address : null;
  const changed = new Set(last?.changed ?? []);
  const reg = (k: 'PC' | 'MAR' | 'MDR' | 'IR' | 'A' | 'TMP', label: string, extra?: string) => (
    <div className={`rounded-lg border px-2.5 py-1.5 ${changed.has(k) ? 'border-accent/60 bg-accent/10' : 'border-ink/[0.08] bg-bg/60'}`}>
      <div className="text-[11px] text-ink-mute">{label}</div>
      <div className={`font-mono text-[15px] ${changed.has(k) ? 'text-accent' : 'text-ink'}`}>{hex(st.regs[k])}h</div>
      {extra && <div className="truncate font-mono text-[10.5px] text-ink-mute">{extra}</div>}
    </div>
  );
  const phase = last?.op.k === 'decode' ? 'decode' : last?.phase ?? 'fetch';
  const lit = stageIndex(last?.stage ?? null);
  const phaseCol = { fetch: CY, decode: AU, execute: ACC, interrupt: CO }[phase];

  return (
    <Panel
      title="The fetch–decode–execute cycle, one microcycle at a time"
      sub={P.about}
      right={<Picker value={key} onChange={setKey} label="Program" options={Object.entries(PROGS).map(([v, p]) => ({ v, label: p.label }))} />}
      foot="Each microcycle is one clock: one transfer between registers (destination ← source) or one register operation (PC ← PC + 1). Reaching memory always takes two: put the address in the MAR first, then move the word through the MDR. Decoding is logic inside the control unit, so it is shown but not counted."
    >
      <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div>
          <Sub>Memory</Sub>
          <div className="max-h-[19rem] overflow-y-auto rounded-lg border border-ink/[0.08]">
            <table className="w-full font-mono text-[12.5px]">
              <tbody>
                {rows.map((a, i) => {
                  const isPc = a === st.regs.PC && !st.halted;
                  const isMar = touched === a;
                  const dataLabel = P.data.find((d) => d.addr === a)?.label;
                  const gap = i > 0 && rows[i - 1] + 1 !== a;
                  return (
                    <tr key={`${a}-${i}`} className={`${gap ? 'border-t-4 border-ink/[0.06]' : 'border-t border-ink/[0.04]'} ${isMar ? 'bg-au/15' : isPc ? 'bg-cy/10' : ''}`}>
                      <td className="px-2 py-0.5 text-ink-mute">{hex(a)}</td>
                      <td className={`px-1 ${isMar ? 'text-au' : 'text-ink'}`}>{hex(st.mem[a])}</td>
                      <td className="truncate px-1 text-[11px] text-ink-mute">{dataLabel ? dataLabel : instrAddrs.has(a) ? nameByte(st.mem[a]) : a < progEnd ? 'operand' : ''}</td>
                      <td className="pr-1 text-right text-[10px]">{isPc && <span className="text-cy">PC</span>}{isMar && <span className="text-au"> MAR</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {reg('PC', 'PC')}{reg('MAR', 'MAR')}{reg('MDR', 'MDR')}
            {reg('IR', 'IR', nameByte(st.regs.IR) || undefined)}{reg('A', 'A')}{reg('TMP', 'TmpR')}
          </div>
          <div className="mt-3 rounded-xl border p-3" style={{ borderColor: fade(phaseCol, 0.4), background: 'rgb(var(--t-ink) / 0.02)' }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded px-1.5 py-0.5 text-[12.5px] font-semibold first-letter:uppercase" style={{ color: phaseCol, background: fade(phaseCol, 0.1216) }}>{s.i === 0 ? 'ready' : phase}</span>
              {last?.stage && <span className="text-[12px] text-ink-mute">{last.stage} of the seven</span>}
              <span className="ml-auto font-mono text-[11.5px] text-ink-mute">{st.current || '—'}</span>
            </div>
            <div className="mt-1.5 font-mono text-[19px] text-ink">{s.i === 0 ? 'PC = 00h' : last?.rtl}</div>
            <div className="mt-1 text-[13px] leading-relaxed text-ink-dim">{s.i === 0 ? 'The PC holds the address of the first instruction. Press Next to run one microcycle.' : last?.note}</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {STAGES.map((t, i) => (
              <span key={i} className={`rounded-md border px-1.5 py-0.5 text-[11px] ${lit.includes(i) ? 'border-cy/60 bg-cy/10 text-cy' : 'border-ink/[0.08] text-ink-mute'}`}>{i + 1}. {t}</span>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Readout label="Microcycles so far" value={String(st.cycle)} />
            <Readout label="…in this instruction" value={String(st.instrCycles)} tone="cy" />
            <Readout label="Instructions done" value={String(st.instructions)} tone="ac" />
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <StepBar s={s} compact />
        <Narration tone={st.halted ? 'mi' : 'ac'}>{st.halted ? `HALT reached after ${st.cycle} microcycles and ${st.instructions} instructions.${key === 'zxy' ? ` Memory now holds Z = ${hex(st.mem[0x52])}h = 2Ch + 19h.` : ''}` : s.i === 0 ? `Every instruction starts with the same fetch: stages 1–5. Watch the PC move on before the instruction is even decoded.` : `${last?.rtl} — ${last?.note}`}</Narration>
      </div>
    </Panel>
  );
}

