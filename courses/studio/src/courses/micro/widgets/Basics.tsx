// Lecture 1: the whole microprocessor system on one diagram (CPU, memory, I/O and the three buses),
// with a key press traced from keyboard to screen — and the animated hero for the course home page.
import { useEffect, useState } from 'react';
import { Panel } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { fade, ACC, CY, AU, PU, CO, INK, MUTE, MONO } from './common';

type Block = 'cpu' | 'alu' | 'cu' | 'regs' | 'mem' | 'io' | 'abus' | 'dbus' | 'cbus';
const BLOCK_INFO: Record<Block, { t: string; d: string; where: string }> = {
  cpu: { t: 'The microprocessor (CPU)', d: 'One integrated circuit that fetches instructions from memory and carries them out: computation, decisions and data processing.', where: 'Lessons 6 and 9–11' },
  alu: { t: 'ALU', d: 'Arithmetic Logic Unit: adds, subtracts, compares and does bit-by-bit logic.', where: 'Lesson 9' },
  cu: { t: 'Control unit', d: 'Fetches and decodes instructions and sends the control signals that make everything else happen in step with the clock.', where: 'Lessons 9 and 11' },
  regs: { t: 'Registers', d: 'Tiny, very fast storage inside the CPU: the program counter, the accumulator, the memory address and data registers …', where: 'Lesson 9' },
  mem: { t: 'Memory', d: 'Holds the program and its data. In a Von Neumann machine both live in the same memory.', where: 'Lessons 12–14' },
  io: { t: 'Input / output', d: 'Keyboards, displays, sensors, serial links: how the CPU talks to the world.', where: 'Lessons 12, 16 and 17' },
  abus: { t: 'Address bus', d: 'Carries the address the CPU wants to use. One-way: out of the CPU.', where: 'Lesson 10' },
  dbus: { t: 'Data bus', d: 'Carries the data itself, in either direction.', where: 'Lesson 10' },
  cbus: { t: 'Control bus', d: 'Carries read, write and timing signals — and requests such as interrupts back to the CPU.', where: 'Lessons 10 and 16' },
};
const JOURNEY: { lit: Block[]; flow?: { bus: 'abus' | 'dbus' | 'cbus'; to: 'mem' | 'io' | 'cpu' }[]; say: string }[] = [
  { lit: ['cpu', 'mem', 'io'], say: 'A microprocessor system is three parts — the **CPU**, **memory** and **input/output** — joined by three buses. Press Next to follow one key press from the keyboard to the screen.' },
  { lit: ['io'], say: 'You press **A**. The keyboard’s controller holds the key’s code, **41h**, ready to be read.' },
  { lit: ['io', 'cbus', 'cpu'], flow: [{ bus: 'cbus', to: 'cpu' }], say: 'The keyboard raises an **interrupt request** on the control bus: “I have something for you.”' },
  { lit: ['cpu', 'abus', 'cbus', 'io'], flow: [{ bus: 'abus', to: 'io' }, { bus: 'cbus', to: 'io' }], say: 'The CPU puts the keyboard’s **address** on the address bus and a **read** signal on the control bus.' },
  { lit: ['io', 'dbus', 'regs'], flow: [{ bus: 'dbus', to: 'cpu' }], say: 'The keyboard places **41h** on the data bus, and the CPU copies it into a register.' },
  { lit: ['cpu', 'abus', 'dbus', 'cbus', 'mem'], flow: [{ bus: 'abus', to: 'mem' }, { bus: 'dbus', to: 'mem' }, { bus: 'cbus', to: 'mem' }], say: 'The CPU stores 41h in memory: the buffer’s address on the address bus, 41h on the data bus, **write** on the control bus.' },
  { lit: ['cpu', 'abus', 'dbus', 'cbus', 'io'], flow: [{ bus: 'abus', to: 'io' }, { bus: 'dbus', to: 'io' }, { bus: 'cbus', to: 'io' }], say: 'Finally it writes 41h to the display. **A** appears on the screen — four bus transactions for one key press, all in well under a microsecond.' },
];

export function SystemLab() {
  const [sel, setSel] = useState<Block>('cpu');
  const s = useSteps(JOURNEY.length, { interval: 2200 });
  const J = JOURNEY[s.i];
  const on = (b: Block) => J.lit.includes(b);
  const busY = { abus: 132, dbus: 162, cbus: 192 } as const;
  const busCol = { abus: CY, dbus: AU, cbus: PU } as const;
  const box = (b: Block, x: number, y: number, w: number, h: number, label: string, sub?: string) => (
    <g onClick={() => setSel(b)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={on(b) ? 'rgb(var(--t-deep) / 0.16)' : sel === b ? 'rgb(var(--t-ink) / 0.08)' : 'rgb(var(--t-ink) / 0.03)'} stroke={on(b) ? ACC : sel === b ? INK : 'rgb(var(--t-ink) / 0.3)'} strokeWidth={on(b) || sel === b ? 1.8 : 1.1} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 2 : h / 2 + 5)} textAnchor="middle" fontSize="13" fontWeight={600} fill={INK}>{label}</text>
      {sub && <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize="10.5" fill={MUTE}>{sub}</text>}
    </g>
  );
  const flowTo = (bus: 'abus' | 'dbus' | 'cbus', to: 'mem' | 'io' | 'cpu') => J.flow?.some((f) => f.bus === bus && f.to === to);
  const stub = (bus: 'abus' | 'dbus' | 'cbus', x: number, yTop: number, yBot: number, dir: 'down' | 'up' | 'both', target: 'mem' | 'io' | 'cpu') => {
    const lit = flowTo(bus, target) || (target === 'cpu' && J.flow?.some((f) => f.bus === bus));
    const col = lit ? busCol[bus] : 'rgb(var(--t-ink) / 0.25)';
    return (
      <g>
        <line x1={x} x2={x} y1={yTop} y2={yBot} stroke={col} strokeWidth={lit ? 2.6 : 1.4} />
        {(dir === 'down' || dir === 'both') && <path d={`M${x - 4} ${yBot - 7} L${x} ${yBot} L${x + 4} ${yBot - 7}`} fill="none" stroke={col} strokeWidth={1.4} />}
        {(dir === 'up' || dir === 'both') && <path d={`M${x - 4} ${yTop + 7} L${x} ${yTop} L${x + 4} ${yTop + 7}`} fill="none" stroke={col} strokeWidth={1.4} />}
      </g>
    );
  };
  const info = BLOCK_INFO[sel];
  return (
    <Panel
      title="A microprocessor system on one page"
      sub="Click any part to see what it does. Then step through one key press travelling from keyboard to screen."
      foot="Every lesson in this course zooms into one part of this picture: the numbers the buses carry (Part 1), the CPU’s design (Parts 2–3), memory and I/O (Part 4) and how instructions, interrupts and serial links keep it all moving (Part 5)."
    >
      <div className="overflow-x-auto">
        <svg viewBox="0 0 660 300" className="mx-auto block w-full min-w-[520px] max-w-[720px]">
          {box('cpu', 220, 8, 220, 90, '')}
          <text x={330} y={26} textAnchor="middle" fontSize="12.5" fontWeight={600} fill={on('cpu') ? ACC : INK}>Microprocessor (CPU)</text>
          {box('alu', 232, 38, 60, 46, 'ALU')}
          {box('cu', 300, 38, 60, 46, 'CU')}
          {box('regs', 368, 38, 62, 46, 'Regs')}
          {(['abus', 'dbus', 'cbus'] as const).map((b) => (
            <g key={b} onClick={() => setSel(b)} style={{ cursor: 'pointer' }}>
              <rect x={30} y={busY[b] - 5} width={600} height={10} rx={4} fill={on(b) ? fade(busCol[b], 1 / 3) : 'rgb(var(--t-ink) / 0.05)'} stroke={on(b) ? busCol[b] : 'rgb(var(--t-ink) / 0.18)'} />
              <text x={36} y={busY[b] - 9} fontSize="10.5" fill={on(b) ? busCol[b] : MUTE}>{BLOCK_INFO[b].t}</text>
            </g>
          ))}
          {stub('abus', 300, 98, busY.abus - 5, 'down', 'cpu')}
          {stub('dbus', 330, 98, busY.dbus - 5, 'both', 'cpu')}
          {stub('cbus', 360, 98, busY.cbus - 5, 'both', 'cpu')}
          {stub('abus', 140, busY.abus + 5, 236, 'down', 'mem')}
          {stub('dbus', 180, busY.dbus + 5, 236, 'both', 'mem')}
          {stub('cbus', 220, busY.cbus + 5, 236, 'down', 'mem')}
          {stub('abus', 440, busY.abus + 5, 236, 'down', 'io')}
          {stub('dbus', 480, busY.dbus + 5, 236, 'both', 'io')}
          {stub('cbus', 520, busY.cbus + 5, 236, 'both', 'io')}
          {box('mem', 90, 236, 180, 56, 'Memory', 'RAM · ROM')}
          {box('io', 390, 236, 180, 56, 'Input / output', 'keyboard · display')}
          {s.i >= 1 && <text x={588} y={270} fontSize="20" fontFamily={MONO} fill={s.i === JOURNEY.length - 1 ? ACC : 'rgb(var(--t-ink) / 0.3)'}>A</text>}
        </svg>
      </div>
      <div className="mt-2 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="rounded-xl border border-ink/[0.08] bg-bg/60 p-3">
          <div className="text-[14.5px] font-semibold text-ink">{info.t}</div>
          <div className="mt-1 text-[13px] leading-relaxed text-ink-dim">{info.d}</div>
          <div className="mt-1.5 text-[12px] text-cy">More in {info.where}</div>
        </div>
        <div className="space-y-2">
          <StepBar s={s} compact />
          <Narration tone={s.i === JOURNEY.length - 1 ? 'mi' : 'ac'}>{J.say}</Narration>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ hero
const HERO_PROG = [
  { pc: 0x00, ir: 'LDA [50h]', ex: 'A ← M[50h]' },
  { pc: 0x02, ir: 'ADD [51h]', ex: 'A ← A + M[51h]' },
  { pc: 0x04, ir: 'STA [52h]', ex: 'M[52h] ← A' },
  { pc: 0x06, ir: 'JMP 00h', ex: 'PC ← 00h' },
];
const STAGE = ['FETCH', 'DECODE', 'EXECUTE'];
const STAGE_COL = [CY, AU, ACC];

export function MpuHero() {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setT((x) => x + 1), 1100);
    return () => clearInterval(id);
  }, []);
  const stage = t % 3;
  const ins = HERO_PROG[Math.floor(t / 3) % HERO_PROG.length];
  const angle = -90 + stage * 120;
  const r = 62, cx = 160, cy = 130;
  const dot = { x: cx + r * Math.cos((angle * Math.PI) / 180), y: cy + r * Math.sin((angle * Math.PI) / 180) };
  const pins = Array.from({ length: 7 }, (_, i) => i);
  return (
    <svg viewBox="0 0 320 260" className="mx-auto block w-full max-w-[380px]" role="img" aria-label="A microprocessor running the fetch, decode, execute cycle">
      {pins.map((i) => (
        <g key={i}>
          <rect x={58 + i * 30} y={8} width={6} height={22} rx={2} fill={stage === 0 ? CY : 'rgb(var(--t-ink) / 0.25)'} opacity={stage === 0 ? 0.5 + 0.5 * ((i + t) % 2) : 1} />
          <rect x={58 + i * 30} y={230} width={6} height={22} rx={2} fill={stage === 2 && i % 2 ? ACC : 'rgb(var(--t-ink) / 0.25)'} />
          <rect x={8} y={58 + i * 22} width={22} height={6} rx={2} fill="rgb(var(--t-ink) / 0.25)" />
          <rect x={290} y={58 + i * 22} width={22} height={6} rx={2} fill="rgb(var(--t-ink) / 0.25)" />
        </g>
      ))}
      <rect x={30} y={30} width={260} height={200} rx={16} fill="rgb(var(--t-well))" stroke="rgb(var(--t-ink) / 0.25)" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgb(var(--t-ink) / 0.12)" strokeWidth={10} />
      {STAGE.map((name, i) => {
        const a = ((-90 + i * 120) * Math.PI) / 180;
        const lx = cx + (r + 0) * Math.cos(a), ly = cy + (r + 0) * Math.sin(a);
        return <circle key={name} cx={lx} cy={ly} r={7} fill={i === stage ? STAGE_COL[i] : 'rgb(var(--t-ink) / 0.18)'} />;
      })}
      <circle cx={dot.x} cy={dot.y} r={11} fill="none" stroke={STAGE_COL[stage]} strokeWidth={2} style={{ transition: 'cx 0.5s, cy 0.5s' }} />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="16" fontWeight={700} fill={STAGE_COL[stage]} letterSpacing="1.5">{STAGE[stage]}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="11.5" fill={MUTE} fontFamily={MONO}>{stage === 0 ? `PC = ${ins.pc.toString(16).toUpperCase().padStart(2, '0')}h` : stage === 1 ? ins.ir : ins.ex}</text>
      <text x={160} y={218} textAnchor="middle" fontSize="10" fill="rgb(var(--t-mute))" fontFamily={MONO}>COE 381 · {ins.ir}</text>
      <text x={252} y={52} textAnchor="end" fontSize="9" fill={CO} opacity={0.7} fontFamily={MONO}>CLK</text>
    </svg>
  );
}
