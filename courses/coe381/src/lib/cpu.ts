/**
 * A teaching CPU built from the block diagram in Lecture 4 (MAR, MDR, IR, CR, A, TmpR, ALU, PSW,
 * B-E, PC, DP, SP on one internal bus). 8-bit data, 8-bit addresses, 8085-style opcodes.
 *
 * Every instruction expands into micro-operations. One transfer or one register operation is one
 * microcycle and takes one clock, which is the definition on the microcycle slide. Decoding is
 * combinational logic in the control unit, so it is shown but not counted.
 */
import { alu, type AluOp, type Flags } from './alu';
import { hex, wrap } from './bits';

export type Reg = 'A' | 'TMP' | 'B' | 'C' | 'D' | 'E' | 'PC' | 'SP' | 'DP' | 'MAR' | 'MDR' | 'IR';
export type Cond = 'Z' | 'NZ' | 'C' | 'NC' | 'N' | 'P' | 'V';

export type MicroOp =
  | { k: 'move'; dst: Reg; src: Reg }
  | { k: 'jump'; cond: Cond }
  | { k: 'step'; reg: 'PC' | 'SP'; by: 1 | -1 }
  | { k: 'read' }
  | { k: 'write' }
  | { k: 'ioWrite' }
  | { k: 'alu'; op: AluOp; keep?: boolean }
  | { k: 'pushPsw' }
  | { k: 'popPsw' }
  | { k: 'vector'; irq: number }
  | { k: 'iff'; on: boolean }
  | { k: 'decode' }
  | { k: 'halt' };

interface OpDef {
  mnemonic: string;
  /** 1 when an operand byte follows the opcode. */
  extra: 0 | 1;
  body: MicroOp[];
}

const move = (dst: Reg, src: Reg): MicroOp => ({ k: 'move', dst, src });
const READ: MicroOp = { k: 'read' };
const WRITE: MicroOp = { k: 'write' };
const step = (reg: 'PC' | 'SP', by: 1 | -1): MicroOp => ({ k: 'step', reg, by });
/** Fetch the operand byte at PC into the MDR. */
const OPERAND: MicroOp[] = [move('MAR', 'PC'), step('PC', 1), READ];
/** Then use that byte as an address and read what it points at. */
const DIRECT: MicroOp[] = [...OPERAND, move('MAR', 'MDR'), READ];

export const FETCH: MicroOp[] = [move('MAR', 'PC'), step('PC', 1), READ, move('IR', 'MDR'), { k: 'decode' }];

const OPS = new Map<number, OpDef>();
const def = (code: number, mnemonic: string, extra: 0 | 1, body: MicroOp[]) => OPS.set(code, { mnemonic, extra, body });

def(0x00, 'NOP', 0, []);
def(0x76, 'HLT', 0, [{ k: 'halt' }]);
([['B', 0x06], ['C', 0x0e], ['D', 0x16], ['E', 0x1e], ['DP', 0x21], ['SP', 0x31], ['A', 0x3e]] as [Reg, number][]).forEach(([r, c]) =>
  def(c, `MVI ${r},n`, 1, [...OPERAND, move(r, 'MDR')]),
);
def(0x3a, 'LDA [n]', 1, [...DIRECT, move('A', 'MDR')]);
def(0x32, 'STA [n]', 1, [...OPERAND, move('MAR', 'MDR'), move('MDR', 'A'), WRITE]);
def(0x1a, 'LDA [DP]', 0, [move('MAR', 'DP'), READ, move('A', 'MDR')]);
def(0x12, 'STA [DP]', 0, [move('MAR', 'DP'), move('MDR', 'A'), WRITE]);
const REGS: Reg[] = ['B', 'C', 'D', 'E'];
REGS.forEach((r, i) => {
  def(0x78 + i, `MOV A,${r}`, 0, [move('A', r)]);
  def([0x47, 0x4f, 0x57, 0x5f][i], `MOV ${r},A`, 0, [move(r, 'A')]);
});
([['ADD', 0x80, 0xc6, 0x86], ['SUB', 0x90, 0xd6, 0x96], ['AND', 0xa0, 0xe6, 0xa6], ['XOR', 0xa8, 0xee, 0xae], ['OR', 0xb0, 0xf6, 0xb6]] as [AluOp, number, number, number][]).forEach(
  ([op, reg, imm, mem]) => {
    REGS.forEach((r, i) => def(reg + i, `${op} ${r}`, 0, [move('TMP', r), { k: 'alu', op }]));
    def(imm, `${op} n`, 1, [...OPERAND, move('TMP', 'MDR'), { k: 'alu', op }]);
    def(mem, `${op} [n]`, 1, [...DIRECT, move('TMP', 'MDR'), { k: 'alu', op }]);
  },
);
REGS.forEach((r, i) => def(0xb8 + i, `CMP ${r}`, 0, [move('TMP', r), { k: 'alu', op: 'SUB', keep: true }]));
def(0xfe, 'CMP n', 1, [...OPERAND, move('TMP', 'MDR'), { k: 'alu', op: 'SUB', keep: true }]);
/** The past-paper instruction: M[n] <- M[n] + A. */
def(0x88, 'ADD [n],A', 1, [...DIRECT, move('TMP', 'MDR'), { k: 'alu', op: 'ADD' }, move('MDR', 'A'), WRITE]);
def(0xc3, 'JMP n', 1, [...OPERAND, move('PC', 'MDR')]);
([['JNZ', 0xc2, 'NZ'], ['JZ', 0xca, 'Z'], ['JNC', 0xd2, 'NC'], ['JC', 0xda, 'C'], ['JP', 0xf2, 'P'], ['JN', 0xfa, 'N'], ['JV', 0xea, 'V']] as [string, number, Cond][]).forEach(([m, c, cond]) =>
  def(c, `${m} n`, 1, [...OPERAND, { k: 'jump', cond }]),
);
const PUSH = (from: Reg): MicroOp[] => [step('SP', -1), move('MAR', 'SP'), move('MDR', from), WRITE];
const POP = (to: Reg): MicroOp[] => [move('MAR', 'SP'), READ, move(to, 'MDR'), step('SP', 1)];
def(0xcd, 'CALL n', 1, [...OPERAND, move('TMP', 'MDR'), ...PUSH('PC'), move('PC', 'TMP')]);
def(0xc9, 'RET', 0, POP('PC'));
def(0xf5, 'PUSH A', 0, PUSH('A'));
def(0xf1, 'POP A', 0, POP('A'));
([['B', 0xc5, 0xc1], ['C', 0xd5, 0xd1]] as [Reg, number, number][]).forEach(([r, pu, po]) => {
  def(pu, `PUSH ${r}`, 0, PUSH(r));
  def(po, `POP ${r}`, 0, POP(r));
});
def(0xd3, 'OUT n', 1, [...OPERAND, move('MAR', 'MDR'), move('MDR', 'A'), { k: 'ioWrite' }]);
def(0xfb, 'EI', 0, [{ k: 'iff', on: true }]);
def(0xf3, 'DI', 0, [{ k: 'iff', on: false }]);
def(0xed, 'RETI', 0, [move('MAR', 'SP'), READ, { k: 'popPsw' }, step('SP', 1), ...POP('PC'), { k: 'iff', on: true }]);

export const opcodes = (): [number, OpDef][] => [...OPS.entries()];
export const opDef = (code: number): OpDef | undefined => OPS.get(code);

/** Microcycles for one whole instruction, fetch included. Decode is not a transfer, so it is left out. */
export const microcycles = (code: number): number => [...FETCH, ...(OPS.get(code)?.body ?? [])].filter((m) => m.k !== 'decode').length;

export const IRQS = [
  { name: 'Timer', vector: 0xf0 },
  { name: 'Keyboard', vector: 0xf1 },
  { name: 'UART', vector: 0xf2 },
] as const;
export const STACK_TOP = 0xf0;

const ACK = (irq: number): MicroOp[] => [
  { k: 'iff', on: false },
  ...PUSH('PC'),
  step('SP', -1),
  move('MAR', 'SP'),
  { k: 'pushPsw' },
  WRITE,
  { k: 'vector', irq },
  READ,
  move('PC', 'MDR'),
];

export type Phase = 'fetch' | 'decode' | 'execute' | 'interrupt';

export interface StepInfo {
  op: MicroOp;
  rtl: string;
  phase: Phase;
  note: string;
  /** Matching stage of the seven-stage cycle in Lecture 4, when there is one. */
  stage: string | null;
  value: number | null;
  address: number | null;
  changed: string[];
  counted: boolean;
}

export interface CpuState {
  regs: Record<Reg, number>;
  psw: Flags;
  mem: number[];
  io: Record<number, number>;
  iff: boolean;
  pending: boolean[];
  queue: { op: MicroOp; phase: Phase }[];
  /** Position in the current instruction, counted microcycles only. */
  cycle: number;
  instructions: number;
  instrCycles: number;
  current: string;
  halted: boolean;
  fault: string | null;
  last: StepInfo | null;
}

const REG_LABEL = (r: Reg) => (r === 'TMP' ? 'TmpR' : r);
export const COND_TEXT: Record<Cond, string> = { Z: 'Z=1', NZ: 'Z=0', C: 'C=1', NC: 'C=0', N: 'N=1', P: 'N=0', V: 'V=1' };

const condMet = (c: Cond, f: Flags): boolean =>
  ({ Z: f.Z === 1, NZ: f.Z === 0, C: f.C === 1, NC: f.C === 0, N: f.N === 1, P: f.N === 0, V: f.V === 1 })[c];

export const packPsw = (f: Flags): number => f.N * 128 + f.Z * 64 + f.V * 16 + f.P * 4 + f.C;
export const unpackPsw = (v: number): Flags => ({
  N: v & 128 ? 1 : 0,
  Z: v & 64 ? 1 : 0,
  V: v & 16 ? 1 : 0,
  P: v & 4 ? 1 : 0,
  C: v & 1 ? 1 : 0,
});

export function boot(mem: number[], start = 0): CpuState {
  return {
    regs: { A: 0, TMP: 0, B: 0, C: 0, D: 0, E: 0, PC: start, SP: STACK_TOP, DP: 0, MAR: 0, MDR: 0, IR: 0 },
    psw: { C: 0, Z: 0, N: 0, V: 0, P: 0 },
    mem: [...mem],
    io: {},
    iff: false,
    pending: [false, false, false],
    queue: [],
    cycle: 0,
    instructions: 0,
    instrCycles: 0,
    current: '',
    halted: false,
    fault: null,
    last: null,
  };
}

/** Run exactly one step (one microcycle, or the uncounted decode). Pure: returns a new state. */
export function tick(s: CpuState): CpuState {
  if (s.halted || s.fault) return s;
  const regs = { ...s.regs };
  let { psw, mem, io, iff, pending, instructions, instrCycles, current, fault } = s;
  let halted: boolean = s.halted;
  let queue = s.queue;

  if (!queue.length) {
    const irq = iff ? pending.findIndex(Boolean) : -1;
    instrCycles = 0;
    if (irq >= 0) {
      pending = pending.map((p, i) => (i === irq ? false : p));
      queue = ACK(irq).map((op) => ({ op, phase: 'interrupt' as const }));
      current = `${IRQS[irq].name} interrupt`;
    } else {
      queue = FETCH.map((op) => ({ op, phase: op.k === 'decode' ? ('decode' as const) : ('fetch' as const) }));
      current = '';
    }
  }

  const [{ op, phase }, ...rest] = queue;
  queue = rest;
  let rtl = '';
  let note = '';
  let stage: string | null = null;
  let value: number | null = null;
  let address: number | null = null;
  const changed: string[] = [];
  const set = (r: Reg, v: number) => {
    if (regs[r] !== v) changed.push(r);
    regs[r] = v;
  };

  switch (op.k) {
    case 'move': {
      value = regs[op.src];
      set(op.dst, value);
      rtl = `${REG_LABEL(op.dst)} ← ${REG_LABEL(op.src)}`;
      if (phase === 'fetch' && op.dst === 'MAR') {
        note = 'The address of the next instruction is copied into the MAR.';
        stage = 'Stage 1';
      } else if (op.dst === 'IR') {
        note = 'The byte that was fetched is an instruction, so it goes to the IR.';
        stage = 'Stage 5';
      } else if (op.dst === 'MAR') note = 'Memory only ever sees the address in the MAR, so the address must be put there first.';
      else if (op.dst === 'MDR') note = 'Anything going out to memory waits in the MDR.';
      else if (op.dst === 'TMP') note = 'The ALU takes one input from A and the other from TmpR.';
      else if (op.dst === 'PC') note = 'Overwriting the PC is what a jump, call or return really is.';
      else note = `${REG_LABEL(op.src)} drives the internal bus and ${REG_LABEL(op.dst)} latches it. Every other register stays Hi-Z.`;
      break;
    }
    case 'jump': {
      const take = condMet(op.cond, psw);
      value = regs.MDR;
      rtl = `if ${COND_TEXT[op.cond]}: PC ← MDR`;
      if (take) set('PC', value);
      note = take ? 'Condition met, so the PC is overwritten with the target.' : 'Condition not met. The PC already points at the next instruction.';
      break;
    }
    case 'step': {
      value = wrap(regs[op.reg] + op.by, 8);
      set(op.reg, value);
      rtl = `${op.reg} ← ${op.reg} ${op.by > 0 ? '+' : '−'} 1`;
      if (op.reg === 'PC') {
        note = phase === 'fetch' ? 'The PC moves on before the current instruction has even been decoded.' : 'The PC steps past the operand byte too.';
        stage = phase === 'fetch' ? 'Stage 2' : null;
      } else note = op.by < 0 ? 'The stack grows downwards, so make room first.' : 'The top of the stack moves back up. The old byte is still in memory but no longer counts.';
      break;
    }
    case 'read': {
      address = regs.MAR;
      value = mem[address];
      set('MDR', value);
      rtl = 'MDR ← M[MAR]';
      note = 'MAR drives the address bus, RD goes low, and memory answers on the data bus.';
      stage = phase === 'fetch' ? 'Stages 3 and 4' : null;
      break;
    }
    case 'write': {
      address = regs.MAR;
      value = regs.MDR;
      mem = mem.slice();
      if (mem[address] !== value) changed.push('M');
      mem[address] = value;
      rtl = 'M[MAR] ← MDR';
      note = 'MAR drives the address bus, MDR drives the data bus, and WR goes low.';
      break;
    }
    case 'ioWrite': {
      address = regs.MAR;
      value = regs.MDR;
      io = { ...io, [address]: value };
      rtl = 'IO[MAR] ← MDR';
      note = 'Same buses, but IO/M is high, so an I/O port listens and memory ignores it.';
      break;
    }
    case 'alu': {
      const r = alu(op.op, regs.A, regs.TMP, 8);
      value = r.result;
      (['C', 'Z', 'N', 'V', 'P'] as const).forEach((f) => r.flags[f] !== psw[f] && changed.push(f));
      psw = r.flags;
      const sign = { ADD: '+', SUB: '−', AND: 'AND', OR: 'OR', XOR: 'XOR', SHL: '<<', SHR: '>>', SAR: '>>' }[op.op];
      if (op.keep) {
        rtl = `PSW ← flags of (A ${sign} TmpR)`;
        note = 'A compare is a subtraction that throws the answer away and keeps the flags.';
      } else {
        set('A', value);
        rtl = `A ← A ${sign} TmpR`;
        note = 'The ALU result returns to A and the PSW is updated in the same clock.';
      }
      break;
    }
    case 'pushPsw': {
      value = packPsw(psw);
      set('MDR', value);
      rtl = 'MDR ← PSW';
      note = 'The flags are part of the saved state, or the interrupted program could branch wrongly.';
      break;
    }
    case 'popPsw': {
      value = regs.MDR;
      const f = unpackPsw(value);
      (['C', 'Z', 'N', 'V', 'P'] as const).forEach((k) => f[k] !== psw[k] && changed.push(k));
      psw = f;
      rtl = 'PSW ← MDR';
      note = 'State comes back in reverse order: last in, first out.';
      break;
    }
    case 'vector': {
      value = IRQS[op.irq].vector;
      set('MAR', value);
      rtl = `MAR ← ${hex(value)}h (vector)`;
      note = 'The vector location does not hold the ISR. It holds the ADDRESS of the ISR.';
      break;
    }
    case 'iff': {
      iff = op.on;
      rtl = `I ← ${op.on ? 1 : 0}`;
      note = op.on ? 'Interrupts are unmasked.' : 'Interrupts are masked.';
      changed.push('I');
      break;
    }
    case 'decode': {
      const d = OPS.get(regs.IR);
      rtl = 'Decode IR';
      stage = 'Stage 6';
      if (!d) {
        fault = `${hex(regs.IR)}h at address ${hex(wrap(regs.PC - 1, 8))}h is not a valid opcode`;
        note = 'The control unit cannot tell data from instructions. It decodes whatever the PC pointed at.';
      } else {
        current = d.mnemonic;
        queue = d.body.map((o) => ({ op: o, phase: 'execute' as const }));
        note = `${hex(regs.IR)}h means ${d.mnemonic}. This is logic inside the control unit, not a transfer, so it is not counted as a microcycle.`;
      }
      break;
    }
    case 'halt': {
      halted = true;
      rtl = 'HALT';
      note = 'The control unit stops issuing microcycles.';
      break;
    }
  }

  const counted = op.k !== 'decode';
  if (counted) instrCycles++;
  if (!queue.length && phase !== 'interrupt') instructions++;

  return {
    regs,
    psw,
    mem,
    io,
    iff,
    pending,
    queue,
    cycle: s.cycle + (counted ? 1 : 0),
    instructions,
    instrCycles,
    current,
    halted,
    fault,
    last: { op, rtl, phase, note, stage, value, address, changed, counted },
  };
}

/** Run until the program halts, faults, or uses up the budget. */
export function runToEnd(s: CpuState, budget = 5000): CpuState {
  let cur = s;
  for (let i = 0; i < budget && !cur.halted && !cur.fault; i++) cur = tick(cur);
  return cur;
}

// ---------------------------------------------------------------- assembler

export interface Assembled {
  mem: number[];
  start: number;
  /** Address of each assembled source line, for highlighting. */
  lines: { address: number; line: number; text: string }[];
  errors: { line: number; message: string }[];
}

const SYNTAX = new Map<string, number>(opcodes().map(([code, d]) => [d.mnemonic.replace(/\s+/g, ' ').toUpperCase(), code]));

function number(text: string): number | null {
  const t = text.trim();
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(?:0x|\$)([0-9a-f]+)$/i)) || (m = t.match(/^([0-9][0-9a-f]*|[0-9a-f]{1,2})h$/i))) return parseInt(m[1], 16);
  if (/^-?\d+$/.test(t)) return parseInt(t, 10);
  return null;
}

/** Two passes: collect labels, then emit bytes. Directives: ORG n, DB n[,n...]. */
export function assemble(source: string): Assembled {
  const mem = new Array<number>(256).fill(0);
  const errors: Assembled['errors'] = [];
  const labels = new Map<string, number>();
  const lines: Assembled['lines'] = [];
  const work: { line: number; at: number; text: string; code?: number; operand?: string; data?: string[] }[] = [];
  let at = 0;
  let start: number | null = null;

  source.split('\n').forEach((raw, i) => {
    let text = raw.replace(/;.*$/, '').trim();
    const label = text.match(/^([a-z_]\w*)\s*:/i);
    if (label) {
      labels.set(label[1].toUpperCase(), at);
      text = text.slice(label[0].length).trim();
    }
    if (!text) return;
    const org = text.match(/^ORG\s+(\S+)$/i);
    if (org) {
      const n = number(org[1]);
      if (n === null || n < 0 || n > 255) errors.push({ line: i, message: 'ORG needs an address from 00h to FFh' });
      else at = n;
      return;
    }
    const db = text.match(/^DB\s+(.+)$/i);
    if (db) {
      const data = db[1].split(',').map((x) => x.trim());
      work.push({ line: i, at, text, data });
      at += data.length;
      return;
    }
    const norm = text.toUpperCase().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ').replace(/\[\s*(.*?)\s*\]/g, '[$1]');
    let code = SYNTAX.get(norm);
    let operand: string | undefined;
    if (code === undefined) {
      // Replace the operand with n and look the shape up again.
      const tries: [RegExp, string][] = [
        [/\[([^\]]+)\]/, '[n]'],
        [/,([^,]+)$/, ',n'],
        [/ ([^ ,]+)$/, ' n'],
      ];
      for (const [re, to] of tries) {
        const m = norm.match(re);
        if (!m) continue;
        const c = SYNTAX.get(norm.replace(re, to.toUpperCase()));
        if (c !== undefined) {
          code = c;
          operand = m[1];
          break;
        }
      }
    }
    if (code === undefined) {
      errors.push({ line: i, message: `Not an instruction this CPU knows: ${text}` });
      return;
    }
    start ??= at;
    work.push({ line: i, at, text, code, operand });
    at += 1 + OPS.get(code)!.extra;
  });

  const valueOf = (t: string, line: number): number => {
    const n = number(t) ?? labels.get(t.toUpperCase()) ?? null;
    if (n === null) {
      errors.push({ line, message: `Unknown value or label: ${t}` });
      return 0;
    }
    if (n < -128 || n > 255) {
      errors.push({ line, message: `${t} does not fit in 8 bits` });
      return 0;
    }
    return wrap(n, 8);
  };

  for (const w of work) {
    const bytes = w.data ? w.data.map((d) => valueOf(d, w.line)) : [w.code!, ...(OPS.get(w.code!)!.extra ? [valueOf(w.operand ?? '', w.line)] : [])];
    if (w.at + bytes.length > 256) errors.push({ line: w.line, message: 'Runs past address FFh' });
    bytes.forEach((b, i) => (mem[(w.at + i) % 256] = b));
    if (w.code !== undefined) lines.push({ address: w.at, line: w.line, text: w.text });
  }
  return { mem, start: start ?? 0, lines, errors };
}

/** Mnemonic for the byte at an address, for the memory view. */
export const nameByte = (byte: number): string => OPS.get(byte)?.mnemonic ?? '';
