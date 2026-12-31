// Lectures 6, 7 and 8: pipelining (ideal timing and hazards), interrupts (the handling sequence,
// priority and masking) and serial links (UART frames, I²C transactions, SPI shift registers).
import { useMemo, useState, type ReactNode } from 'react';
import { Panel, Seg, Readout, Slider, Chip, Field } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Tex } from '../../../kit/components/Tex';
import { schedule, stageAt, type PipeInstr } from '../engine/pipeline';
import { runInterrupts, type IrqSource } from '../engine/interrupts';
import { uartFrame, uartTiming, uartReceive, i2cTransfer, i2cAddressByte, spiExchange, wireCount, type Parity } from '../engine/serial';
import { fade, Picker, Note, Row, Sub, hex, bin, fmt, ACC, CY, AU, CO, PU, PK, INK, MUTE, MONO } from './common';

// ================================================================================================ pipelining
const STAGE_COL: Record<string, string> = { IF: CY, ID: PU, EX: ACC, MEM: AU, WB: PK };
type HzInstr = PipeInstr & { text: string };
const HZ: Record<string, { label: string; prog: HzInstr[]; fwd: boolean; shared: boolean; knob: 'fwd' | 'shared' | null; note: string }> = {
  none: { label: 'No hazards', fwd: true, shared: false, knob: null, note: 'Independent instructions: one finishes every cycle once the pipe is full.', prog: [
    { text: 'ADD R1, R2, R3', kind: 'alu', dst: 'R1', src: ['R2', 'R3'] },
    { text: 'SUB R4, R5, R6', kind: 'alu', dst: 'R4', src: ['R5', 'R6'] },
    { text: 'AND R7, R8, R9', kind: 'alu', dst: 'R7', src: ['R8', 'R9'] },
    { text: 'OR  R10, R11, R12', kind: 'alu', dst: 'R10', src: ['R11', 'R12'] },
    { text: 'XOR R13, R14, R15', kind: 'alu', dst: 'R13', src: ['R14', 'R15'] },
  ] },
  raw: { label: 'Data hazard: SUB needs ADD’s result', fwd: false, shared: false, knob: 'fwd', note: 'SUB reads R1 before ADD has written it back. Without forwarding SUB waits; forwarding passes the ALU result straight to the next instruction.', prog: [
    { text: 'ADD R1, R2, R3', kind: 'alu', dst: 'R1', src: ['R2', 'R3'] },
    { text: 'SUB R4, R1, R5', kind: 'alu', dst: 'R4', src: ['R1', 'R5'] },
    { text: 'AND R6, R1, R7', kind: 'alu', dst: 'R6', src: ['R1', 'R7'] },
    { text: 'OR  R8, R9, R10', kind: 'alu', dst: 'R8', src: ['R9', 'R10'] },
  ] },
  load: { label: 'Load followed straight away by a use', fwd: true, shared: false, knob: 'fwd', note: 'A loaded value only exists after MEM, so even with forwarding the next instruction loses one cycle.', prog: [
    { text: 'LOAD R1, [A]', kind: 'load', dst: 'R1', src: [] },
    { text: 'ADD  R2, R1, R3', kind: 'alu', dst: 'R2', src: ['R1', 'R3'] },
    { text: 'SUB  R4, R5, R6', kind: 'alu', dst: 'R4', src: ['R5', 'R6'] },
    { text: 'OR   R7, R8, R9', kind: 'alu', dst: 'R7', src: ['R8', 'R9'] },
  ] },
  branch: { label: 'Control hazard: a taken branch', fwd: true, shared: false, knob: null, note: 'The branch is only resolved in EX. The instructions fetched behind it were the wrong ones, so they are flushed and fetching restarts at the target.', prog: [
    { text: 'SUB R1, R2, R3', kind: 'alu', dst: 'R1', src: ['R2', 'R3'] },
    { text: 'BEQ R4, R5, TARGET (taken)', kind: 'branch', dst: null, src: ['R4', 'R5'], taken: true },
    { text: 'TARGET: ADD R6, R7, R8', kind: 'alu', dst: 'R6', src: ['R7', 'R8'] },
    { text: 'OR  R9, R10, R11', kind: 'alu', dst: 'R9', src: ['R10', 'R11'] },
  ] },
  struct: { label: 'Structural hazard: one memory port', fwd: true, shared: true, knob: 'shared', note: 'With one memory for instructions and data, a LOAD’s MEM stage and a later fetch want memory in the same cycle. Split instruction and data memories (Harvard-style caches) remove the clash.', prog: [
    { text: 'LOAD R1, [A]', kind: 'load', dst: 'R1', src: [] },
    { text: 'ADD R2, R3, R4', kind: 'alu', dst: 'R2', src: ['R3', 'R4'] },
    { text: 'SUB R5, R6, R7', kind: 'alu', dst: 'R5', src: ['R6', 'R7'] },
    { text: 'AND R8, R9, R10', kind: 'alu', dst: 'R8', src: ['R9', 'R10'] },
  ] },
};

export function PipelineLab({ arg }: { arg: string }) {
  const [mode, setMode] = useState<'ideal' | 'hazard'>(HZ[arg] ? 'hazard' : 'ideal');
  return mode === 'ideal' ? <IdealPipe onMode={setMode} /> : <HazardPipe onMode={setMode} start={HZ[arg] ? arg : 'raw'} />;
}

function ModeSwitch({ mode, onMode }: { mode: 'ideal' | 'hazard'; onMode: (m: 'ideal' | 'hazard') => void }) {
  return <Seg value={mode} onChange={onMode} size="sm" options={[{ v: 'ideal', label: 'Timing' }, { v: 'hazard', label: 'Hazards' }]} />;
}

function IdealPipe({ onMode }: { onMode: (m: 'ideal' | 'hazard') => void }) {
  const [k, setK] = useState(5);
  const [n, setN] = useState(4);
  const [piped, setPiped] = useState(true);
  const names = k === 5 ? ['IF', 'ID', 'EX', 'MEM', 'WB'] : Array.from({ length: k }, (_, i) => `S${i + 1}`);
  const cycles = piped ? k + n - 1 : n * k;
  const s = useSteps(cycles + 1, { resetKey: `${k}|${n}|${piped}`, at: 'end', interval: 450 });
  const cur = s.i;
  const colOf = (st: string, i: number) => STAGE_COL[st] ?? [CY, PU, ACC, AU, PK, CO, 'rgb(var(--t-slate))', 'rgb(var(--t-brown))'][i % 8];
  return (
    <Panel
      title="An assembly line for instructions"
      sub="Each instruction passes through k stages, one per clock cycle. Without a pipeline the next instruction waits for the previous one to finish; with one, a new instruction enters every cycle."
      right={<ModeSwitch mode="ideal" onMode={onMode} />}
      foot="Pipelining does not make one instruction faster (each still takes k cycles); it raises throughput. For many instructions the speed-up approaches k, the number of stages."
    >
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-3">
        <Slider label="Stages k" value={k} min={3} max={8} step={1} onChange={(v) => setK(Math.round(v))} display={`${k}`} />
        <Slider label="Instructions n" value={n} min={1} max={8} step={1} onChange={(v) => setN(Math.round(v))} display={`${n}`} />
        <div className="flex items-center gap-2"><Seg value={piped ? 'p' : 's'} onChange={(v) => setPiped(v === 'p')} size="sm" options={[{ v: 's', label: 'No pipeline' }, { v: 'p', label: 'Pipelined' }]} /></div>
      </div>
      <div className="mt-3 overflow-x-auto pb-1">
        <table className="border-separate border-spacing-[3px] text-center">
          <thead><tr><th />{Array.from({ length: cycles }, (_, c) => <th key={c} className={`font-mono text-[10px] font-normal ${c + 1 === cur ? 'text-ink' : 'text-ink-mute'}`}>{c + 1}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: n }, (_, i) => (
              <tr key={i}>
                <td className="pr-2 text-right font-mono text-[11.5px] text-ink-dim">I{i + 1}</td>
                {Array.from({ length: cycles }, (_, c) => {
                  const first = piped ? i : i * k;
                  const si = c - first;
                  const st = si >= 0 && si < k ? names[si] : null;
                  const lit = c < cur;
                  return <td key={c}><span className="inline-flex h-7 w-9 items-center justify-center rounded font-mono text-[10.5px] font-semibold transition-all" style={{ background: st ? (lit ? colOf(st, si) : 'rgb(var(--t-ink) / 0.05)') : 'transparent', color: st ? (lit ? 'rgb(var(--t-bg))' : MUTE) : 'transparent' }}>{st ?? '·'}</span></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Readout label="Without pipeline: n × k" value={`${n * k} cycles`} tone="au" />
        <Readout label="Pipelined: k + n − 1" value={`${k + n - 1} cycles`} tone="cy" />
        <Readout label="Speed-up" value={`${fmt((n * k) / (k + n - 1), 3)}×`} tone="ac" />
        <Readout label="Limit as n grows" value={`${k}×`} />
      </div>
      <div className="mt-3 space-y-2"><StepBar s={s} compact /></div>
      <div className="mt-2 text-center text-[13px] text-ink-dim"><Tex>{`\\text{speed-up} = \\dfrac{n\\,k}{k + n - 1} = \\dfrac{${n} \\times ${k}}{${k} + ${n} - 1} = ${fmt((n * k) / (k + n - 1), 4)}`}</Tex></div>
    </Panel>
  );
}

function HazardPipe({ onMode, start }: { onMode: (m: 'ideal' | 'hazard') => void; start: string }) {
  const [key, setKey] = useState(start);
  const H = HZ[key];
  const [fwd, setFwd] = useState(H.fwd);
  const [shared, setShared] = useState(H.shared);
  const load = (k: string) => { const h = HZ[k]; if (!h) return; setKey(k); setFwd(h.fwd); setShared(h.shared); };
  const res = useMemo(() => schedule(H.prog, { forwarding: fwd, sharedMemory: shared }), [H, fwd, shared]);
  const cols = res.cycles;
  return (
    <Panel
      title="Pipeline hazards: when the assembly line has to wait"
      sub={H.note}
      right={<><ModeSwitch mode="hazard" onMode={onMode} /><Picker value={key} onChange={load} label="Case" options={Object.entries(HZ).map(([v, h]) => ({ v, label: h.label }))} /></>}
      foot="Lecture 6’s best practices are the cures: forwarding and instruction reordering for data hazards, branch prediction for control hazards, and separate resources for structural hazards."
    >
      <Row className="mb-2">
        {H.knob === 'fwd' && <Chip on={fwd} onClick={() => setFwd(!fwd)}>forwarding {fwd ? 'on' : 'off'}</Chip>}
        {H.knob === 'shared' && <Chip on={!shared} onClick={() => setShared(!shared)}>{shared ? 'one shared memory port' : 'separate instruction and data memories'}</Chip>}
      </Row>
      <div className="overflow-x-auto pb-1">
        <table className="border-separate border-spacing-[3px] text-center">
          <thead><tr><th />{Array.from({ length: cols }, (_, c) => <th key={c} className="font-mono text-[10px] font-normal text-ink-mute">{c + 1}</th>)}</tr></thead>
          <tbody>
            {res.rows.map((r, i) => (
              <tr key={i}>
                <td className="whitespace-nowrap pr-2 text-left font-mono text-[11.5px] text-ink">{H.prog[i].text}</td>
                {Array.from({ length: cols }, (_, c) => {
                  const st = stageAt(r, c + 1);
                  const bubble = st === 'stall' || st === 'hold';
                  return <td key={c}><span className="inline-flex h-7 w-10 items-center justify-center rounded font-mono text-[10px] font-semibold" style={{ background: !st ? 'transparent' : bubble ? 'rgb(var(--t-co) / 0.14)' : STAGE_COL[st], color: !st ? 'transparent' : bubble ? CO : 'rgb(var(--t-bg))', border: bubble ? '1px dashed rgb(var(--t-co) / 0.5)' : undefined }}>{st ? (bubble ? 'stall' : st) : '·'}</span></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Readout label="Cycles taken" value={`${res.cycles}`} tone="au" />
        <Readout label="With no hazards: n + 4" value={`${res.ideal}`} tone="cy" />
        <Readout label="Lost to stalls" value={`${res.stalls}`} tone={res.stalls ? 'co' : 'ac'} />
        <Readout label="Cycles per instruction" value={fmt(res.cpi, 3)} />
      </div>
    </Panel>
  );
}

// ================================================================================================ interrupts
const VECTORS = [
  { name: 'Timer', vector: 'F0h', isr: 0x0200, code: ['INC [TICKS]', 'RETI'] },
  { name: 'Keyboard', vector: 'F1h', isr: 0x0300, code: ['IN 00h', 'STA [KEYBUF]', 'RETI'] },
  { name: 'UART', vector: 'F2h', isr: 0x0380, code: ['IN 10h', 'STA [RXBUF]', 'RETI'] },
];
const MAIN = [{ a: 0x0100, t: 'MVI A, 05h' }, { a: 0x0102, t: 'ADD B' }, { a: 0x0103, t: 'STA [60h]' }, { a: 0x0105, t: 'DCR C' }, { a: 0x0106, t: 'JNZ 0100h' }];

export function IrqLab({ arg }: { arg: string }) {
  const [mode, setMode] = useState<'sequence' | 'priority'>(arg === 'priority' ? 'priority' : 'sequence');
  return mode === 'sequence' ? <IrqSequence onMode={setMode} /> : <IrqPriority onMode={setMode} />;
}
function IrqSwitch({ mode, onMode }: { mode: 'sequence' | 'priority'; onMode: (m: 'sequence' | 'priority') => void }) {
  return <Seg value={mode} onChange={onMode} size="sm" options={[{ v: 'sequence', label: 'Handling steps' }, { v: 'priority', label: 'Priority & masking' }]} />;
}

function IrqSequence({ onMode }: { onMode: (m: 'sequence' | 'priority') => void }) {
  const [src, setSrc] = useState(1);
  const V = VECTORS[src];
  const steps = [
    { t: 'Running the main program', pc: 0x0103, run: 'main', line: 1, stack: [] as string[], vec: false, say: 'The CPU is in the middle of the main program: it has just executed ADD B, and the PC holds 0103h, the address of the next instruction.' },
    { t: `${V.name} requests an interrupt`, pc: 0x0103, run: 'main', line: 1, stack: [], vec: false, say: `The ${V.name.toLowerCase()} signals the CPU at a moment nobody could predict. The CPU finishes the instruction it is executing — it never abandons one half-way — and pauses the main program.` },
    { t: 'Save the current state', pc: 0x0103, run: 'main', line: 1, stack: ['PC = 0103h', 'PSW (flags)', 'A'], vec: false, say: 'The return address (the PC) and the registers and flags are pushed onto the stack, so the main program can later carry on exactly where it stopped.' },
    { t: 'Jump through the interrupt vector', pc: V.isr, run: 'isr', line: -1, stack: ['PC = 0103h', 'PSW (flags)', 'A'], vec: true, say: `The interrupt vector for the ${V.name.toLowerCase()} (location ${V.vector}) does not hold the routine itself — it holds its ADDRESS, ${hex(V.isr, 4)}h. That address is loaded into the PC.` },
    { t: 'Run the interrupt service routine', pc: V.isr + 1, run: 'isr', line: 0, stack: ['PC = 0103h', 'PSW (flags)', 'A'], vec: true, say: `The ISR does the minimum needed (${V.code.slice(0, -1).join(', ')}) and ends with a return-from-interrupt instruction. Short ISRs keep the disruption small.` },
    { t: 'Restore the saved state', pc: 0x0103, run: 'isr', line: V.code.length - 1, stack: [], vec: false, say: 'RETI pops the registers and flags back off the stack in reverse order (last in, first out), and finally pops the saved PC, 0103h.' },
    { t: 'Resume the main program', pc: 0x0105, run: 'main', line: 2, stack: [], vec: false, say: 'The main program continues with STA [60h] as if nothing had happened — it never knew it was interrupted.' },
  ];
  const s = useSteps(steps.length, { resetKey: src, interval: 1700 });
  const st = steps[s.i];
  return (
    <Panel
      title="What happens when an interrupt arrives"
      sub="Pick a source and step through the five-step handling process from Lecture 8."
      right={<><IrqSwitch mode="sequence" onMode={onMode} /><Seg value={String(src) as '0'} onChange={(v) => setSrc(Number(v))} size="sm" options={VECTORS.map((v, i) => ({ v: String(i) as '0', label: v.name }))} /></>}
      foot="Interrupts let the CPU respond to events without polling (checking each device again and again). The addresses here are an illustration; every processor fixes its own vector locations."
    >
      <div className="grid gap-3 md:grid-cols-4">
        <div className={`rounded-xl border p-2.5 md:col-span-1 ${st.run === 'main' ? 'border-accent/50' : 'border-ink/[0.08] opacity-70'}`}>
          <Sub>Main program</Sub>
          {MAIN.map((m, i) => <div key={m.a} className={`flex gap-2 rounded px-1 font-mono text-[12px] ${st.run === 'main' && i === st.line ? 'bg-accent/15 text-accent' : 'text-ink-dim'}`}><span className="text-ink-mute">{hex(m.a, 4)}</span>{m.t}</div>)}
        </div>
        <div className={`rounded-xl border p-2.5 ${st.run === 'isr' ? 'border-au/60' : 'border-ink/[0.08] opacity-70'}`}>
          <Sub>{V.name} ISR</Sub>
          {V.code.map((c, i) => <div key={i} className={`flex gap-2 rounded px-1 font-mono text-[12px] ${st.run === 'isr' && i === st.line ? 'bg-au/15 text-au' : 'text-ink-dim'}`}><span className="text-ink-mute">{hex(V.isr + i, 4)}</span>{c}</div>)}
        </div>
        <div className="rounded-xl border border-ink/[0.08] p-2.5">
          <Sub>Interrupt vector table</Sub>
          {VECTORS.map((v, i) => <div key={v.name} className={`flex justify-between rounded px-1 font-mono text-[12px] ${st.vec && i === src ? 'bg-cy/15 text-cy' : 'text-ink-dim'}`}><span>{v.vector} {v.name}</span><span>→ {hex(v.isr, 4)}h</span></div>)}
        </div>
        <div className="rounded-xl border border-ink/[0.08] p-2.5">
          <Sub>Stack (top first)</Sub>
          {st.stack.length ? [...st.stack].reverse().map((x, i) => <div key={i} className="mb-1 rounded border border-pu/40 bg-pu/10 px-1.5 py-0.5 font-mono text-[12px] text-ink">{x}</div>) : <div className="text-[12px] text-ink-mute">empty</div>}
          <div className="mt-2 font-mono text-[12px] text-ink-dim">PC = <span className="text-ink">{hex(st.pc, 4)}h</span></div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <StepBar s={s} compact />
        <Narration tone={s.i === steps.length - 1 ? 'mi' : s.i >= 3 && s.i <= 5 ? 'au' : 'ac'}>{`**${s.i + 1}. ${st.t}.** ${st.say}`}</Narration>
      </div>
    </Panel>
  );
}

function IrqPriority({ onMode }: { onMode: (m: 'sequence' | 'priority') => void }) {
  const [arr, setArr] = useState([4, 2, 1]);
  const [masked, setMasked] = useState([false, false, false]);
  const [nest, setNest] = useState(true);
  const [crit, setCrit] = useState(false);
  const durs = [2, 3, 3];
  const sources: IrqSource[] = VECTORS.map((v, i) => ({ name: v.name, priority: i + 1, arrival: arr[i], duration: durs[i], masked: masked[i] }));
  const out = useMemo(() => runInterrupts(sources, { nesting: nest, criticalStart: crit ? 0 : 0, criticalEnd: crit ? 6 : 0 }), [JSON.stringify(sources), nest, crit]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = Math.min(out.end, 22);
  const W = 640, L = 78, rowH = 30, Tt = 18;
  const sx = (t: number) => L + (t / end) * (W - L - 12);
  const lanes = ['Main', ...VECTORS.map((v) => v.name)];
  const laneCol = [MUTE, CY, AU, PK];
  return (
    <Panel
      title="Several interrupts at once: priority, nesting and masking"
      sub="Timer has the highest priority, then Keyboard, then UART. Move the arrival times, mask a source, or protect a critical section."
      right={<IrqSwitch mode="priority" onMode={onMode} />}
      foot="The interrupt controller prioritises simultaneous requests and holds masked ones until they are unmasked. A kernel doing critical work may mask everything for a while — the requests wait, they are not lost."
    >
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-3">
        {VECTORS.map((v, i) => (
          <div key={v.name} className="space-y-1">
            <Slider label={<span className="inline-block w-16">{v.name}</span>} value={arr[i]} min={0} max={12} step={1} onChange={(x) => setArr(arr.map((a, j) => (j === i ? Math.round(x) : a)))} display={`t = ${arr[i]}`} />
            <Chip on={masked[i]} color="co" onClick={() => setMasked(masked.map((m, j) => (j === i ? !m : m)))}>{masked[i] ? 'masked' : 'mask it'}</Chip>
          </div>
        ))}
      </div>
      <Row className="mt-2">
        <Chip on={nest} onClick={() => setNest(!nest)}>nesting {nest ? 'allowed' : 'off'}</Chip>
        <Chip on={crit} color="au" onClick={() => setCrit(!crit)}>critical section t = 0–6 {crit ? '(all masked)' : ''}</Chip>
      </Row>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${Tt + lanes.length * rowH + 20}`} className="mx-auto block w-full min-w-[520px] max-w-[720px]">
          {crit && <rect x={sx(0)} y={Tt - 4} width={sx(6) - sx(0)} height={lanes.length * rowH + 4} fill="rgb(var(--t-au) / 0.10)" />}
          {lanes.map((ln, i) => (
            <g key={ln}>
              <text x={L - 8} y={Tt + i * rowH + 18} textAnchor="end" fontSize="11.5" fill={laneCol[i]}>{ln}</text>
              <line x1={L} x2={W - 12} y1={Tt + i * rowH + 14} y2={Tt + i * rowH + 14} stroke="rgb(var(--t-ink) / 0.06)" />
            </g>
          ))}
          {out.segments.filter((sg) => sg.from < end).map((sg, i) => (
            <rect key={i} x={sx(sg.from)} y={Tt + (sg.lane + 1) * rowH + 5} width={Math.max(1, sx(Math.min(sg.to, end)) - sx(sg.from))} height={18} rx={3} fill={laneCol[sg.lane + 1]} opacity={sg.lane < 0 ? 0.45 : 0.85} />
          ))}
          {VECTORS.map((v, i) => arr[i] < end && (
            <g key={v.name}>
              <path d={`M${sx(arr[i])} ${Tt + (i + 1) * rowH + 2} l-5 -8 h10 z`} fill={masked[i] ? CO : INK} />
            </g>
          ))}
          {Array.from({ length: end + 1 }, (_, t) => t).filter((t) => t % 2 === 0).map((t) => (
            <text key={t} x={sx(t)} y={Tt + lanes.length * rowH + 14} textAnchor="middle" fontSize="9.5" fill={MUTE} fontFamily={MONO}>{t}</text>
          ))}
        </svg>
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <table className="w-full text-[12.5px]">
          <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 text-left font-medium">source</th><th className="text-right font-medium">arrives</th><th className="text-right font-medium">starts</th><th className="text-right font-medium">waits</th></tr></thead>
          <tbody className="font-mono">
            {VECTORS.map((v, i) => (
              <tr key={v.name} className="border-t border-ink/[0.06]">
                <td className="py-1 font-sans" style={{ color: laneCol[i + 1] }}>{v.name} <span className="text-[11px] text-ink-mute">(priority {i + 1})</span></td>
                <td className="text-right text-ink-dim">{arr[i]}</td>
                <td className="text-right text-ink">{out.results[i].start ?? 'never'}</td>
                <td className="text-right text-ink">{out.results[i].latency ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="max-h-40 overflow-y-auto rounded-lg border border-ink/[0.06] p-2 text-[11.5px] leading-relaxed text-ink-dim">
          {out.stackLog.map((l, i) => <div key={i}><span className="font-mono text-ink-mute">t={l.time}</span> {l.action}{l.stack.length ? <span className="text-ink-mute"> · stack: {l.stack.join(' → ')}</span> : null}</div>)}
          {masked.some(Boolean) && out.results.some((r, i) => masked[i] && r.start === null) && <div className="mt-1 text-co">A masked request is never serviced until it is unmasked.</div>}
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ serial links
export function SerialLab({ arg }: { arg: string }) {
  const [tab, setTab] = useState<'uart' | 'i2c' | 'spi' | 'compare'>((['uart', 'i2c', 'spi', 'compare'] as const).includes(arg as 'uart') ? (arg as 'uart') : 'uart');
  const sw = <Seg value={tab} onChange={setTab} size="sm" options={[{ v: 'uart', label: 'UART' }, { v: 'i2c', label: 'I²C' }, { v: 'spi', label: 'SPI' }, { v: 'compare', label: 'Compare' }]} />;
  if (tab === 'uart') return <Uart sw={sw} />;
  if (tab === 'i2c') return <I2c sw={sw} />;
  if (tab === 'spi') return <Spi sw={sw} />;
  return <Compare sw={sw} />;
}

function parseByte(t: string): number | null {
  const s = t.trim();
  if (s.length === 1) return s.charCodeAt(0) & 0xff;
  const m = s.match(/^(?:0x|\$)?([0-9a-f]{1,2})h?$/i);
  if (/^\d{1,3}$/.test(s) && Number(s) <= 255) return Number(s);
  if (m && (/[a-f]/i.test(m[1]) || /^0x|h$|^\$/i.test(s))) return parseInt(m[1], 16);
  return null;
}

function Uart({ sw }: { sw: ReactNode }) {
  const [text, setText] = useState('A');
  const [baud, setBaud] = useState(9600);
  const [parity, setParity] = useState<Parity>('none');
  const [stop, setStop] = useState<1 | 2>(1);
  const [order, setOrder] = useState<'lsb' | 'msb'>('lsb');
  const [err, setErr] = useState(0);
  const byte = parseByte(text) ?? 0x41;
  const cfg = { baud, parity, stopBits: stop, order };
  const frame = uartFrame(byte, cfg);
  const tm = uartTiming(1, cfg);
  const rx = uartReceive(frame, order, err);
  const cw = 40, X0 = 40, Y1 = 26, Y0 = 70, W = X0 + (frame.length + 2) * cw;
  const level = (b: 0 | 1) => (b ? Y1 : Y0);
  let d = `M0 ${Y1} L${X0} ${Y1}`;
  frame.forEach((f, i) => { const x = X0 + i * cw; d += ` L${x} ${level(f.level)} L${x + cw} ${level(f.level)}`; });
  d += ` L${X0 + frame.length * cw} ${Y1} L${W} ${Y1}`;
  const roleCol = { start: CO, data: CY, parity: PU, stop: AU };
  return (
    <Panel
      title="UART: one wire, no clock, an agreed speed"
      sub="The line rests high. A start bit (low) wakes the receiver; then the data bits, an optional parity bit and the stop bit (high). Both ends must agree the baud rate in advance."
      right={sw}
      foot="Real UARTs send the least significant bit first. The Lecture 7 video draws the bits of 198 = 11000110 in reading order for simplicity; switch the bit order to compare. Asynchronous means each side times the bits with its own clock — so the clocks must agree to within a few per cent."
    >
      <Row className="mb-2">
        <Field value={text} onChange={setText} width="w-20" label="Send" placeholder="A" />
        <span className="font-mono text-[12px] text-ink-mute">= {byte} = {hex(byte)}h = {bin(byte, 8)}</span>
      </Row>
      <Row className="mb-3">
        <Seg value={String(baud) as '9600'} onChange={(v) => setBaud(Number(v))} size="sm" options={[9600, 19200, 115200].map((b) => ({ v: String(b) as '9600', label: `${b} baud` }))} />
        <Seg value={parity} onChange={setParity} size="sm" options={[{ v: 'none', label: 'no parity' }, { v: 'even', label: 'even' }, { v: 'odd', label: 'odd' }]} />
        <Seg value={String(stop) as '1'} onChange={(v) => setStop(Number(v) as 1 | 2)} size="sm" options={[{ v: '1', label: '1 stop' }, { v: '2' as '1', label: '2 stop' }]} />
        <Seg value={order} onChange={setOrder} size="sm" options={[{ v: 'lsb', label: 'LSB first (real)' }, { v: 'msb', label: 'MSB first (as drawn)' }]} />
      </Row>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} 112`} className="block" style={{ width: Math.max(W, 420), maxWidth: '100%' }}>
          {frame.map((f, i) => <rect key={i} x={X0 + i * cw} y={14} width={cw} height={66} fill={roleCol[f.role]} opacity={0.09} />)}
          <path d={d} fill="none" stroke={INK} strokeWidth={2.2} />
          {frame.map((f, i) => (
            <g key={i}>
              <text x={X0 + i * cw + cw / 2} y={96} textAnchor="middle" fontSize="11" fill={roleCol[f.role]} fontFamily={MONO}>{f.role === 'start' ? 'S' : f.role === 'stop' ? 'SP' : f.role === 'parity' ? 'P' : `D${f.index}`}</text>
              <text x={X0 + i * cw + cw / 2} y={48} textAnchor="middle" fontSize="12" fill={MUTE} fontFamily={MONO}>{f.level}</text>
            </g>
          ))}
          {rx.samples.map((sm, i) => <circle key={i} cx={X0 + sm.at * cw} cy={level(sm.level)} r={3.5} fill={sm.correct ? ACC : CO} />)}
          <text x={4} y={20} fontSize="10" fill={MUTE}>idle</text>
        </svg>
      </div>
      <div className="mt-1"><Slider label={<span className="inline-block w-36">Receiver clock error</span>} value={err} min={-10} max={10} step={0.5} onChange={setErr} display={`${err > 0 ? '+' : ''}${err} %`} accent={Math.abs(err) > 4 ? 'co' : 'ac'} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-5">
        <Readout label="Bits per frame" value={`${tm.bitsPerFrame}`} />
        <Readout label="One bit lasts 1/baud" value={`${fmt(tm.bitTime * 1e6, 4)} µs`} tone="cy" />
        <Readout label="One frame" value={`${fmt(tm.frameTime * 1e3, 4)} ms`} />
        <Readout label="Bytes per second" value={`${fmt(tm.bytesPerSecond, 4)}`} tone="ac" />
        <Readout label="Receiver read" value={`${hex(rx.byte)}h${rx.framingError ? ' · framing error' : ''}`} tone={rx.byte === byte && !rx.framingError ? 'ac' : 'co'} />
      </div>
      {(rx.byte !== byte || rx.framingError) && <div className="mt-2"><Note tone="co">The receiver samples the middle of each bit with its own clock. With this much error the sampling points (dots) drift into the neighbouring bits, so it reads the wrong byte or finds no stop bit — a framing error.</Note></div>}
    </Panel>
  );
}

function I2c({ sw }: { sw: ReactNode }) {
  const [addrText, setAddrText] = useState('68');
  const [read, setRead] = useState(false);
  const [dataText, setDataText] = useState('3B');
  const [present, setPresent] = useState(true);
  const address = Math.min(127, parseInt(addrText || '0', 16) || 0);
  const data = Math.min(255, parseInt(dataText || '0', 16) || 0);
  const bits = i2cTransfer(address, read, data, present);
  const cw = 26, X0 = 46, W = X0 + (bits.length + 2) * cw + 30;
  const yH = (row: 0 | 1, lvl: number) => (row === 0 ? (lvl ? 22 : 46) : (lvl ? 76 : 100));
  // SCL: high at idle, a pulse per bit
  let scl = `M0 ${yH(0, 1)} L${X0 - 8} ${yH(0, 1)} L${X0 - 8} ${yH(0, 0)}`;
  bits.forEach((_, i) => { const x = X0 + i * cw; scl += ` L${x + 6} ${yH(0, 0)} L${x + 6} ${yH(0, 1)} L${x + cw - 6} ${yH(0, 1)} L${x + cw - 6} ${yH(0, 0)} L${x + cw} ${yH(0, 0)}`; });
  const xe = X0 + bits.length * cw;
  scl += ` L${xe + 8} ${yH(0, 0)} L${xe + 8} ${yH(0, 1)} L${W} ${yH(0, 1)}`;
  const groupCol = { address: CY, rw: PU, ack: AU, data: ACC };
  return (
    <Panel
      title="I²C: two shared wires and an address"
      sub="SDA carries data, SCL the clock, and every device hangs on the same two wires. The master starts, sends a 7-bit address and a read/write bit, and the addressed slave answers with ACK by pulling SDA low."
      right={sw}
      foot="START is SDA falling while SCL is high; STOP is SDA rising while SCL is high — the only times SDA may change while the clock is high. The MPU-6050 motion sensor in the Lecture 7 video answers at address 68h."
    >
      <Row className="mb-3">
        <Field value={addrText} onChange={setAddrText} width="w-16" label="Address (hex)" />
        <Seg value={read ? 'r' : 'w'} onChange={(v) => setRead(v === 'r')} size="sm" options={[{ v: 'w', label: 'write' }, { v: 'r', label: 'read' }]} />
        <Field value={dataText} onChange={setDataText} width="w-16" label="Data (hex)" />
        <Chip on={present} onClick={() => setPresent(!present)}>{present ? 'slave present' : 'no such slave'}</Chip>
      </Row>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} 150`} className="block" style={{ width: W, maxWidth: 'none' }}>
          <text x={4} y={30} fontSize="11" fill={MUTE} fontFamily={MONO}>SCL</text>
          <text x={4} y={84} fontSize="11" fill={MUTE} fontFamily={MONO}>SDA</text>
          <path d={scl} fill="none" stroke={MUTE} strokeWidth={1.8} />
          {/* START */}
          <path d={`M0 ${yH(1, 1)} L${X0 - 18} ${yH(1, 1)} L${X0 - 12} ${yH(1, 0)} L${X0} ${yH(1, 0)}`} fill="none" stroke={INK} strokeWidth={2} />
          <text x={X0 - 22} y={126} fontSize="9.5" fill={CO}>START</text>
          {bits.map((b, i) => {
            const x = X0 + i * cw;
            const prev = i ? bits[i - 1].level : 0;
            const col = b.driver === 'slave' ? AU : CY;
            return (
              <g key={i}>
                <path d={`M${x} ${yH(1, prev)} L${x + 3} ${yH(1, b.level)} L${x + cw} ${yH(1, b.level)}`} fill="none" stroke={col} strokeWidth={2.2} />
                <rect x={x + 1} y={112} width={cw - 2} height={14} rx={2} fill={groupCol[b.group]} opacity={0.18} />
                <text x={x + cw / 2} y={122} textAnchor="middle" fontSize="8.5" fill={groupCol[b.group]} fontFamily={MONO}>{b.label}</text>
                <text x={x + cw / 2} y={142} textAnchor="middle" fontSize="10" fill={MUTE} fontFamily={MONO}>{b.level}</text>
              </g>
            );
          })}
          {/* STOP */}
          <path d={`M${xe} ${yH(1, bits[bits.length - 1].level)} L${xe + 4} ${yH(1, 0)} L${xe + 14} ${yH(1, 0)} L${xe + 20} ${yH(1, 1)} L${W} ${yH(1, 1)}`} fill="none" stroke={INK} strokeWidth={2} />
          <text x={xe + 6} y={126} fontSize="9.5" fill={CO}>STOP</text>
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-mute"><span><span style={{ color: CY }}>━</span> master drives SDA</span><span><span style={{ color: AU }}>━</span> slave drives SDA</span></div>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Readout label="First byte = address × 2 + R/W̄" value={`${hex(i2cAddressByte(address, read))}h`} tone="cy" />
        <Readout label="Wires (plus ground)" value="2, shared by all" />
        <Readout label="Addresses with 7 bits" value="128" />
        <Readout label="Result" value={present ? (read ? `slave sent ${hex(data)}h` : `slave got ${hex(data)}h`) : 'NACK: nobody answered'} tone={present ? 'ac' : 'co'} />
      </div>
    </Panel>
  );
}

function Spi({ sw }: { sw: ReactNode }) {
  const [mText, setMText] = useState('A5');
  const [sText, setSText] = useState('3C');
  const m = Math.min(255, parseInt(mText || '0', 16) || 0);
  const sl = Math.min(255, parseInt(sText || '0', 16) || 0);
  const steps = useMemo(() => spiExchange(m, sl), [m, sl]);
  const s = useSteps(steps.length, { resetKey: `${m}|${sl}`, interval: 800 });
  const st = steps[s.i];
  const regRow = (v: number, col: string) => (
    <div className="inline-flex gap-1">{bin(v, 8).split('').map((b, i) => <span key={i} className="inline-flex h-8 w-7 items-center justify-center rounded border font-mono text-[14px]" style={{ borderColor: fade(col, 0.533), color: col, background: fade(col, 0.078) }}>{b}</span>)}</div>
  );
  return (
    <Panel
      title="SPI: two shift registers in a ring"
      sub="The master pulls SS̄ low to pick a slave, then drives the clock. On every clock edge one bit leaves the master on MOSI and one bit leaves the slave on MISO — after eight clocks the two bytes have swapped."
      right={sw}
      foot="SPI is full duplex and fast, but each slave needs its own SS̄ (slave select) line: 3 shared wires (SCLK, MOSI, MISO) plus one SS̄ per slave."
    >
      <Row className="mb-3">
        <Field value={mText} onChange={setMText} width="w-16" label="Master byte (hex)" />
        <Field value={sText} onChange={setSText} width="w-16" label="Slave byte (hex)" />
      </Row>
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="text-center"><Sub>Master shift register</Sub>{regRow(st.master, CY)}<div className="mt-1 font-mono text-[11.5px] text-ink-mute">{hex(st.master)}h</div></div>
        <div className="text-center font-mono text-[12px] text-ink-dim">
          <div style={{ color: CY }}>MOSI → {st.mosi ?? '·'}</div>
          <div style={{ color: AU }}>← MISO {st.miso ?? '·'}</div>
          <div className="mt-1 text-ink-mute">clock {st.clock}/8</div>
        </div>
        <div className="text-center"><Sub>Slave shift register</Sub>{regRow(st.slave, AU)}<div className="mt-1 font-mono text-[11.5px] text-ink-mute">{hex(st.slave)}h</div></div>
      </div>
      <div className="mt-3 space-y-2">
        <StepBar s={s} compact />
        <Narration tone={s.i === 8 ? 'mi' : 'ac'}>{s.i === 0 ? 'SS̄ goes low: the slave is selected. Both registers hold their own byte.' : s.i < 8 ? `Clock ${s.i}: the master’s top bit (${st.mosi}) goes out on MOSI into the slave, and the slave’s top bit (${st.miso}) comes back on MISO into the master.` : `After 8 clocks the master holds ${hex(sl)}h and the slave holds ${hex(m)}h: a full-duplex exchange. SS̄ goes high to end the transfer.`}</Narration>
      </div>
    </Panel>
  );
}

function Compare({ sw }: { sw: ReactNode }) {
  const [n, setN] = useState(3);
  const rows = [
    ['Wires (plus ground)', 'TX and RX per link', 'SDA and SCL, shared', 'SCLK, MOSI, MISO + one SS̄ per slave'],
    ['Clock', 'none — asynchronous, agreed baud rate', 'yes — synchronous (SCL)', 'yes — synchronous (SCLK)'],
    ['Direction', 'full duplex (separate TX, RX)', 'half duplex (one data wire)', 'full duplex (MOSI and MISO)'],
    ['Choosing a device', 'point to point: two devices', '7-bit address in the first byte', 'its own SS̄ line'],
    ['Framing', 'start bit, data, parity, stop bit', 'START, address, ACK, data, STOP', 'SS̄ low for the whole transfer'],
    ['Typical speed', '9,600–115,200 bit/s', '100 kHz or 400 kHz', 'several MHz and up'],
  ];
  const wires = [
    { name: 'UART', v: wireCount.uart(n), c: CY },
    { name: 'I²C', v: wireCount.i2c(n), c: AU },
    { name: 'SPI', v: wireCount.spi(n), c: PU },
    { name: 'Parallel (8-bit)', v: wireCount.parallel(8) * n, c: CO },
  ];
  const max = Math.max(...wires.map((w) => w.v));
  return (
    <Panel title="UART, I²C and SPI side by side" sub="All three send bits one after another on a few wires — the whole point of serial communication." right={sw}
      foot="Parallel links send all 8 bits at once on 8 wires: fast over a few centimetres, but costly in wires and pins. Serial links trade a little speed for far fewer wires.">
      <div className="overflow-x-auto">
        <table className="w-full text-[12.5px]">
          <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 text-left font-medium" /><th className="text-left font-medium" style={{ color: CY }}>UART</th><th className="text-left font-medium" style={{ color: AU }}>I²C</th><th className="text-left font-medium" style={{ color: PU }}>SPI</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-ink/[0.06]"><td className="py-1.5 pr-2 font-semibold text-ink">{r[0]}</td>{r.slice(1).map((c, i) => <td key={i} className="pr-2 text-ink-dim">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="mt-4">
        <Slider label={<span className="inline-block w-40">Devices to connect</span>} value={n} min={1} max={8} step={1} onChange={(v) => setN(Math.round(v))} display={`${n}`} />
        <div className="mt-2 space-y-1.5">
          {wires.map((w) => (
            <div key={w.name} className="flex items-center gap-2">
              <span className="w-28 text-[12px] text-ink-dim">{w.name}</span>
              <div className="h-3.5 flex-1 rounded bg-ink/[0.04]"><div className="h-3.5 rounded transition-all" style={{ width: `${(100 * w.v) / max}%`, background: w.c, opacity: 0.8 }} /></div>
              <span className="w-16 text-right font-mono text-[12px] text-ink">{w.v} wires</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
