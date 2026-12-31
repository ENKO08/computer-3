import { type ReactNode, useEffect, useRef, useState } from 'react';
import { hex } from '../lib/bits';
import { type CpuState, IRQS, nameByte, opDef, type Reg } from '../lib/cpu';

/**
 * The block diagram from Lecture 4, slide 12, redrawn. Geometry lives in PORTS and WIRES;
 * which wires light up and what travels along them comes from the micro-operation just executed.
 */
type Pt = [number, number];
type Colour = 'data' | 'addr' | 'ctrl';

const INK: Record<Colour | 'line', string> = { data: 'var(--color-data)', addr: 'var(--color-addr)', ctrl: 'var(--color-ctrl)', line: 'var(--color-line)' };

const BUS_Y = 300;
const FILE: Pt[] = [[555, 340], [555, BUS_Y]];
/** Path from each register to where it joins the internal bus. */
const PORTS: Record<Reg | 'PSW', Pt[]> = {
  A: [[836, 340], [836, BUS_Y]],
  TMP: [[932, 340], [932, BUS_Y]],
  MAR: [[420, 235], [440, 235], [440, BUS_Y]],
  MDR: [[420, 365], [440, 365], [440, BUS_Y]],
  IR: [[505, 122], [505, BUS_Y]],
  B: FILE, C: FILE, D: FILE, E: FILE, PC: FILE, DP: FILE, SP: FILE,
  PSW: [[725, 430], [725, BUS_Y]],
};
const ADDRESS_BUS: Pt[] = [[330, 235], [150, 235]];
const DATA_OUT: Pt[] = [[330, 365], [150, 365]];
const DATA_IN: Pt[] = [[150, 365], [330, 365]];
const IO_OUT: Pt[] = [[330, 365], [170, 365], [170, 572], [150, 572]];
const CONTROL_BUS: Pt[] = [[330, 100], [150, 100]];
const CU_TO_CR: Pt[] = [[675, 66], [675, 44], [375, 44], [375, 78]];
const CU_TO_ALU: Pt[] = [[760, 100], [884, 100], [884, 430]];
const IR_TO_CU: Pt[] = [[550, 100], [590, 100]];
const A_TO_ALU: Pt[] = [[836, 384], [836, 416]];
const TMP_TO_ALU: Pt[] = [[932, 384], [932, 416]];
const ALU_OUT: Pt[] = [[884, 500], [884, 540], [984, 540], [984, BUS_Y], [836, BUS_Y], [836, 340]];
const ALU_FLAGS: Pt[] = [[818, 468], [782, 468]];
const VECTOR: Pt[] = [[640, 134], [640, BUS_Y], [440, BUS_Y], [440, 235], [420, 235]];

interface Travel {
  path: Pt[];
  colour: Colour;
  text: string;
  from: number;
  to: number;
}

function travels(s: CpuState): Travel[] {
  const l = s.last;
  if (!l) return [];
  const v = l.value === null ? '' : hex(l.value);
  const bus = (src: Reg | 'PSW', dst: Reg | 'PSW'): Pt[] => [...PORTS[src], ...[...PORTS[dst]].reverse()];
  const isAddress = (r: string) => r === 'MAR' || r === 'PC' || r === 'SP' || r === 'DP';
  const op = l.op;
  switch (op.k) {
    case 'move':
      return [{ path: bus(op.src, op.dst), colour: isAddress(op.dst) ? 'addr' : 'data', text: v, from: 0, to: 0.85 }];
    case 'jump':
      return l.changed.includes('PC') ? [{ path: bus('MDR', 'PC'), colour: 'addr', text: v, from: 0, to: 0.85 }] : [];
    case 'read':
      return [
        { path: CONTROL_BUS, colour: 'ctrl', text: 'RD', from: 0, to: 0.4 },
        { path: ADDRESS_BUS, colour: 'addr', text: hex(l.address ?? 0), from: 0, to: 0.4 },
        { path: DATA_IN, colour: 'data', text: v, from: 0.45, to: 0.88 },
      ];
    case 'write':
    case 'ioWrite':
      return [
        { path: CONTROL_BUS, colour: 'ctrl', text: 'WR', from: 0, to: 0.4 },
        { path: ADDRESS_BUS, colour: 'addr', text: hex(l.address ?? 0), from: 0, to: 0.4 },
        { path: op.k === 'write' ? DATA_OUT : IO_OUT, colour: 'data', text: v, from: 0.3, to: 0.88 },
      ];
    case 'alu':
      return [
        { path: A_TO_ALU, colour: 'data', text: '', from: 0, to: 0.3 },
        { path: TMP_TO_ALU, colour: 'data', text: '', from: 0, to: 0.3 },
        ...(op.keep ? [] : [{ path: ALU_OUT, colour: 'data' as const, text: v, from: 0.35, to: 0.88 }]),
        { path: ALU_FLAGS, colour: 'ctrl', text: '', from: 0.35, to: 0.7 },
      ];
    case 'pushPsw':
      return [{ path: bus('PSW', 'MDR'), colour: 'data', text: v, from: 0, to: 0.85 }];
    case 'popPsw':
      return [{ path: bus('MDR', 'PSW'), colour: 'data', text: v, from: 0, to: 0.85 }];
    case 'vector':
      return [{ path: VECTOR, colour: 'addr', text: v, from: 0, to: 0.85 }];
    case 'decode':
      return [{ path: IR_TO_CU, colour: 'ctrl', text: '', from: 0, to: 0.7 }];
    default:
      return [];
  }
}

/** Where the action is, 0 to 1 across the drawing, so a narrow screen can scroll to it. */
export function focus(s: CpuState): number {
  const op = s.last?.op;
  if (!op) return 0;
  const mid = (a: Reg, b: Reg) => (PORTS[a][0][0] + PORTS[b][0][0]) / 2;
  const x =
    op.k === 'read' || op.k === 'write' || op.k === 'ioWrite' ? 190
    : op.k === 'alu' ? 880
    : op.k === 'move' ? mid(op.dst, op.src)
    : op.k === 'decode' ? 600
    : op.k === 'pushPsw' || op.k === 'popPsw' ? 600
    : 555;
  return x / 1008;
}

const d = (p: Pt[]) => 'M' + p.map(([x, y]) => `${x} ${y}`).join('L');

function along(path: Pt[], t: number): Pt {
  const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  let left = seg.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, t));
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(1, left / seg[i]) : 1;
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k];
    }
    left -= seg[i];
  }
  return path[path.length - 1];
}

/** 0 to 1 over `ms`, restarted whenever `id` changes. */
function useProgress(id: number, ms: number): number {
  const [t, setT] = useState(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (ms <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return setT(1);
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      setT(k);
      if (k < 1) raf = requestAnimationFrame(loop);
    };
    setT(0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [id]); // the duration for a step is fixed when it starts
  return t;
}

const ROWS = 16;

export function Datapath({ state, prev, stepId, ms }: { state: CpuState; prev: CpuState | null; stepId: number; ms: number }) {
  const t = useProgress(stepId, ms);
  // Registers latch at the END of the clock, so show the old values until the data arrives.
  const settled = t > 0.88;
  const s = settled || !prev ? state : prev;
  const l = state.last;
  const list = travels(state);
  const op = l?.op;
  const changed = (n: string) => settled && !!l?.changed.includes(n);
  const active = (r: Reg) =>
    !!op &&
    ((op.k === 'move' && (op.src === r || op.dst === r)) ||
      (op.k === 'step' && op.reg === r) ||
      ((op.k === 'read' || op.k === 'write' || op.k === 'ioWrite') && (r === 'MAR' || r === 'MDR')) ||
      (op.k === 'alu' && (r === 'A' || r === 'TMP')) ||
      (op.k === 'jump' && (r === 'PC' || r === 'MDR')) ||
      (op.k === 'decode' && r === 'IR') ||
      (op.k === 'vector' && r === 'MAR') ||
      ((op.k === 'pushPsw' || op.k === 'popPsw') && r === 'MDR'));
  const onBus = !!op && ['move', 'pushPsw', 'popPsw', 'vector'].includes(op.k) ? list[0]?.colour : op?.k === 'jump' ? list[0]?.colour : op?.k === 'alu' && !op.keep ? 'data' : undefined;
  const memCycle = op?.k === 'read' || op?.k === 'write' || op?.k === 'ioWrite';
  const looking = l?.address ?? (op && 'dst' in op && op.dst === 'MAR' ? state.regs.MAR : state.regs.PC);
  const page = Math.min(256 - ROWS, Math.floor(looking / ROWS) * ROWS);
  const strobe = op?.k === 'read' ? 'RD=0 WR=1' : op?.k === 'write' || op?.k === 'ioWrite' ? 'RD=1 WR=0' : 'RD=1 WR=1';

  const Reg = ({ name, r, x, y, w, h = 44 }: { name: string; r: Reg; x: number; y: number; w: number; h?: number }) => {
    const hot = active(r);
    const ch = changed(r);
    const isAddr = ['PC', 'SP', 'DP', 'MAR'].includes(r);
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx={4} fill="var(--color-well)" stroke={ch ? 'var(--color-alert)' : hot ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={ch || hot ? 2.5 : 1.5} />
        <text x={x + 9} y={y + h / 2 + 5} fontSize={14} fill="var(--color-mute)">
          {name}
        </text>
        <text x={x + w - 9} y={y + h / 2 + 6} fontSize={18} fontWeight={700} textAnchor="end" fill={ch ? 'var(--color-alert)' : isAddr ? 'var(--color-addr)' : 'var(--color-data)'}>
          {hex(s.regs[r])}
        </text>
      </g>
    );
  };
  const Wire = ({ p, on, w = 3, dash }: { p: Pt[]; on?: Colour | false; w?: number; dash?: boolean }) => (
    <path d={d(p)} fill="none" stroke={on ? INK[on] : INK.line} strokeWidth={on ? w + 1.5 : w} strokeDasharray={dash ? '5 5' : undefined} strokeLinejoin="round" />
  );
  const Label = ({ x, y, children, fill = 'var(--color-mute)', size = 14, anchor = 'start' }: { x: number; y: number; children: ReactNode; fill?: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) => (
    <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor}>
      {children}
    </text>
  );
  const uses = (r: Reg | 'PSW') => list.find((v) => PORTS[r].every(([x, y]) => v.path.some((q) => q[0] === x && q[1] === y)))?.colour;

  return (
    <svg viewBox="0 0 1008 604" className="block w-full min-w-[720px]" role="img" aria-label={`CPU datapath. ${l ? `Last step: ${l.rtl}.` : 'Not started.'}`}>
      {/* memory */}
      <rect x={12} y={24} width={138} height={514} rx={6} fill="var(--color-card)" stroke={op?.k === 'read' || op?.k === 'write' ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={1.5} />
      <Label x={24} y={48} fill="var(--color-ink)" size={16}>Memory</Label>
      {Array.from({ length: ROWS }, (_, i) => {
        const a = page + i;
        const y = 78 + i * 29;
        const hit = memCycle && op?.k !== 'ioWrite' && l?.address === a;
        const isPc = s.regs.PC === a;
        const isSp = s.regs.SP === a;
        const code = settled ? state.mem[a] : s.mem[a];
        return (
          <g key={a}>
            {hit && <rect x={16} y={y - 18} width={130} height={26} rx={3} fill="var(--color-raise)" stroke="var(--color-addr)" />}
            <text x={24} y={y} fontSize={15} fill="var(--color-addr)">{hex(a)}</text>
            <text x={58} y={y} fontSize={15} fontWeight={hit ? 700 : 400} fill={hit && changed('M') ? 'var(--color-alert)' : code ? 'var(--color-data)' : 'var(--color-mute)'}>{hex(code)}</text>
            <text x={142} y={y} fontSize={13} textAnchor="end" fill={isPc ? 'var(--color-addr)' : 'var(--color-mute)'}>{isPc ? '◂ PC' : isSp ? '◂ SP' : ''}</text>
          </g>
        );
      })}
      {/* I/O */}
      <rect x={12} y={548} width={138} height={46} rx={6} fill="var(--color-card)" stroke={op?.k === 'ioWrite' ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={1.5} />
      <Label x={24} y={577}>I/O port</Label>
      <text x={140} y={577} fontSize={16} fontWeight={700} textAnchor="end" fill="var(--color-data)">
        {Object.keys(s.io).length ? hex(Object.values(s.io)[Object.values(s.io).length - 1]) : '--'}
      </text>

      {/* chip edge */}
      <rect x={300} y={18} width={700} height={578} rx={10} fill="rgb(var(--t-tint))" stroke="var(--color-mute)" strokeWidth={1.5} strokeDasharray="2 5" />
      <Label x={316} y={582} fill="var(--color-mute)">Microprocessor</Label>

      {/* external buses */}
      <Wire p={IO_OUT.slice(1)} on={op?.k === 'ioWrite' && 'data'} w={2} />
      <Wire p={CONTROL_BUS} on={memCycle && 'ctrl'} w={8} />
      <Wire p={ADDRESS_BUS} on={memCycle && 'addr'} w={8} />
      <Wire p={DATA_OUT} on={memCycle && 'data'} w={8} />
      <Label x={160} y={86} fill={memCycle ? 'var(--color-ctrl)' : undefined}>Control bus</Label>
      <Label x={160} y={125} size={13}>{strobe}</Label>
      <Label x={160} y={142} size={13}>{`IO/M=${op?.k === 'ioWrite' ? 1 : 0}`}</Label>
      <Label x={160} y={221} fill={memCycle ? 'var(--color-addr)' : undefined}>Address bus</Label>
      <Label x={180} y={351} fill={memCycle ? 'var(--color-data)' : undefined}>Data bus</Label>

      {/* internal wiring */}
      <Wire p={CU_TO_CR} on={memCycle && 'ctrl'} w={1.5} dash />
      <Wire p={CU_TO_ALU} on={op?.k === 'alu' && 'ctrl'} w={1.5} dash />
      <Wire p={IR_TO_CU} on={op?.k === 'decode' && 'ctrl'} />
      <Wire p={VECTOR.slice(0, 2)} on={op?.k === 'vector' && 'addr'} w={1.5} dash />
      {(['A', 'TMP', 'MAR', 'MDR', 'IR', 'PSW'] as const).map((r) => (
        <Wire key={r} p={PORTS[r]} on={uses(r)} />
      ))}
      <Wire p={FILE} on={(['B', 'C', 'D', 'E', 'PC', 'DP', 'SP'] as Reg[]).some(active) && op?.k !== 'step' ? onBus : undefined} />
      <Wire p={[[434, BUS_Y], [984, BUS_Y]]} on={onBus} w={10} />
      <Wire p={A_TO_ALU} on={op?.k === 'alu' && 'data'} />
      <Wire p={TMP_TO_ALU} on={op?.k === 'alu' && 'data'} />
      <Wire p={ALU_OUT.slice(0, 4)} on={op?.k === 'alu' && !op.keep && 'data'} />
      <Wire p={ALU_FLAGS} on={op?.k === 'alu' && 'ctrl'} w={2} />
      <Label x={576} y={289} fill={onBus ? INK[onBus] : undefined}>Internal bus</Label>

      {/* blocks */}
      <rect x={330} y={78} width={90} height={44} rx={4} fill="var(--color-well)" stroke={memCycle ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={memCycle ? 2.5 : 1.5} />
      <Label x={375} y={105} anchor="middle" fill={memCycle ? 'var(--color-ctrl)' : undefined}>CR</Label>
      <Reg name="IR" r="IR" x={460} y={78} w={90} />
      <rect x={590} y={66} width={170} height={68} rx={6} fill="var(--color-card)" stroke={op?.k === 'decode' ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={op?.k === 'decode' ? 2.5 : 1.5} />
      <Label x={675} y={91} anchor="middle" fill="var(--color-ink)" size={16}>Control unit</Label>
      <text x={675} y={117} fontSize={16} fontWeight={700} textAnchor="middle" fill="var(--color-ctrl)">
        {state.fault ? 'bad opcode' : state.halted ? 'halted' : state.current || 'fetching'}
      </text>
      <Reg name="MAR" r="MAR" x={330} y={212} w={90} h={46} />
      <Reg name="MDR" r="MDR" x={330} y={342} w={90} h={46} />
      <Reg name="B" r="B" x={470} y={340} w={83} h={36} />
      <Reg name="C" r="C" x={557} y={340} w={83} h={36} />
      <Reg name="D" r="D" x={470} y={380} w={83} h={36} />
      <Reg name="E" r="E" x={557} y={380} w={83} h={36} />
      <Reg name="PC" r="PC" x={470} y={426} w={170} h={38} />
      <Reg name="DP" r="DP" x={470} y={468} w={170} h={38} />
      <Reg name="SP" r="SP" x={470} y={510} w={170} h={38} />
      <Reg name="A" r="A" x={796} y={340} w={80} />
      <Reg name="TmpR" r="TMP" x={888} y={340} w={88} />

      {/* PSW */}
      <rect x={662} y={430} width={120} height={64} rx={4} fill="var(--color-well)" stroke={op?.k === 'alu' || op?.k === 'popPsw' || op?.k === 'pushPsw' ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={1.5} />
      <Label x={672} y={449}>PSW</Label>
      {(['C', 'Z', 'N', 'V', 'P'] as const).map((f, i) => (
        <g key={f}>
          <text x={676 + i * 23} y={467} fontSize={13} textAnchor="middle" fill="var(--color-mute)">{f}</text>
          <text x={676 + i * 23} y={486} fontSize={17} fontWeight={700} textAnchor="middle" fill={changed(f) ? 'var(--color-alert)' : s.psw[f] ? 'var(--color-ctrl)' : 'var(--color-mute)'}>{s.psw[f]}</text>
        </g>
      ))}
      <Label x={662} y={520} size={13}>{`Interrupts ${s.iff ? 'on' : 'off'}`}</Label>
      {state.pending.some(Boolean) && (
        <Label x={662} y={540} size={13} fill="var(--color-alert)">
          {`Pending: ${state.pending.map((p, i) => (p ? IRQS[i].name : '')).filter(Boolean).join(', ')}`}
        </Label>
      )}

      {/* ALU */}
      <path d="M796 416H866L884 438L902 416H976L946 500H822Z" fill="var(--color-card)" stroke={op?.k === 'alu' ? 'var(--color-ctrl)' : 'var(--color-line)'} strokeWidth={op?.k === 'alu' ? 2.5 : 1.5} strokeLinejoin="round" />
      <text x={884} y={478} fontSize={18} fontWeight={700} textAnchor="middle" fill={op?.k === 'alu' ? 'var(--color-ctrl)' : 'var(--color-ink)'}>
        {op?.k === 'alu' ? op.op : 'ALU'}
      </text>

      {op?.k === 'step' && !settled && (
        <text x={655} y={op.reg === 'PC' ? 450 : 534} fontSize={16} fontWeight={700} fill="var(--color-ctrl)">{op.by > 0 ? '+1' : '−1'}</text>
      )}

      {/* moving values */}
      {t < 1 &&
        list.map((v, i) => {
          if (t < v.from || t > v.to + 0.06) return null;
          const [x, y] = along(v.path, (t - v.from) / (v.to - v.from));
          return v.text ? (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect x={-19} y={-14} width={38} height={28} rx={5} fill={INK[v.colour]} stroke="var(--color-bg)" strokeWidth={2} />
              <text y={6} fontSize={17} fontWeight={700} textAnchor="middle" fill="var(--color-bg)">{v.text}</text>
            </g>
          ) : (
            <circle key={i} cx={x} cy={y} r={7} fill={INK[v.colour]} stroke="var(--color-bg)" strokeWidth={2} />
          );
        })}
      <title>{opDef(state.regs.IR)?.mnemonic ?? nameByte(state.regs.IR)}</title>
    </svg>
  );
}
