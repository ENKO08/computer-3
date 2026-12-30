// COE 381 additions to the trainer's engine (radix, bits, decode, cpu, serial, pipeline, interrupts,
// perf and signals are the trainer's own files, copied unchanged). Pure functions and data only.
import { parseRadix, convert, type Base, type Rational } from './radix';

// ---------------------------------------------------------------------------- number conversions

/** Exact conversion of a typed number between bases; null when it cannot be read. */
export function convertText(text: string, from: Base, to: Base, maxFrac = 16): { text: string; exact: boolean } | null {
  const p = parseRadix(text, from);
  if (!p.ok) return null;
  const c = convert(p.value, to, maxFrac);
  return { text: c.text, exact: c.exact };
}

/** A rational as a decimal string with up to maxFrac digits (exact when it terminates). */
export function decimalOf(v: Rational, maxFrac = 12): string {
  const c = convert(v, 10, maxFrac);
  return c.text + (c.exact ? '' : '…');
}

/** The fraction part of a value, reduced: 27/256. */
export function fractionPart(v: Rational): Rational {
  const r = v.num % v.den;
  const g = gcd(r, v.den) || 1n;
  return { num: r / g, den: v.den / g };
}
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));

export const BASE_NAME: Record<Base, string> = { 2: 'binary', 8: 'octal', 10: 'decimal', 16: 'hexadecimal' };
export const GROUP: Record<Base, number> = { 2: 1, 8: 3, 10: 0, 16: 4 };

/** Binary groups for each digit of an octal or hexadecimal number (Axiom 3). */
export function digitGroups(digits: string, base: 8 | 16): { digit: string; bits: string }[] {
  const size = base === 8 ? 3 : 4;
  return [...digits.toUpperCase()].map((d) => ({ digit: d, bits: parseInt(d, 16).toString(2).padStart(size, '0') }));
}

// ---------------------------------------------------------------------------- history (Lecture 2)

export interface Chip { name: string; year: number; maker: string; bits: number; transistors: number; gen: 1 | 2 | 3 | 4 | 5; note: string }

/** Published transistor counts, rounded; sources differ slightly for some chips. */
export const CHIPS: Chip[] = [
  { name: 'Intel 4004', year: 1971, maker: 'Intel', bits: 4, transistors: 2300, gen: 1, note: 'The first commercially available microprocessor: 4-bit, about 2,300 transistors, designed for a calculator by Federico Faggin, Ted Hoff and Stanley Mazor, then recognised as a general-purpose CPU.' },
  { name: 'Intel 8008', year: 1972, maker: 'Intel', bits: 8, transistors: 3500, gen: 1, note: 'The first 8-bit microprocessor. It was not widely used.' },
  { name: 'Intel 8080', year: 1974, maker: 'Intel', bits: 8, transistors: 6000, gen: 2, note: 'A much more powerful 8-bit processor, used in early personal computers such as the Altair 8800.' },
  { name: 'Motorola 6800', year: 1974, maker: 'Motorola', bits: 8, transistors: 4100, gen: 2, note: 'An 8-bit alternative to the 8080.' },
  { name: 'Zilog Z80', year: 1976, maker: 'Zilog', bits: 8, transistors: 8500, gen: 2, note: 'An 8-bit processor that ran 8080 programs; it powered many home computers.' },
  { name: 'Intel 8086', year: 1978, maker: 'Intel', bits: 16, transistors: 29000, gen: 3, note: 'A 16-bit processor that laid the foundation of the x86 architecture still used today.' },
  { name: 'Intel 8088', year: 1979, maker: 'Intel', bits: 16, transistors: 29000, gen: 3, note: 'A cheaper version of the 8086 (an 8-bit external data bus). It went into the first IBM PC in 1981.' },
  { name: 'Motorola 68000', year: 1979, maker: 'Motorola', bits: 16, transistors: 68000, gen: 3, note: 'A 16/32-bit design used in the first Apple Macintosh.' },
  { name: 'Intel 80286', year: 1982, maker: 'Intel', bits: 16, transistors: 134000, gen: 4, note: 'A faster 16-bit x86 with memory protection.' },
  { name: 'Intel 80386', year: 1985, maker: 'Intel', bits: 32, transistors: 275000, gen: 4, note: 'The first 32-bit x86 processor, and the first to support multitasking.' },
  { name: 'ARM1', year: 1985, maker: 'Acorn', bits: 32, transistors: 25000, gen: 4, note: 'The first ARM (Acorn RISC Machine): a RISC processor. ARM designs later came to dominate embedded and mobile devices.' },
  { name: 'Intel 80486', year: 1989, maker: 'Intel', bits: 32, transistors: 1200000, gen: 4, note: 'A 32-bit x86 with an on-chip cache and a pipelined design.' },
  { name: 'Intel Pentium', year: 1993, maker: 'Intel', bits: 32, transistors: 3100000, gen: 5, note: 'The Pentium series (1993–1999) brought more processing power, multimedia features and efficiency.' },
  { name: 'Pentium 4', year: 2000, maker: 'Intel', bits: 32, transistors: 42000000, gen: 5, note: 'The end of the race for clock speed: very deep pipelines, high power.' },
  { name: 'AMD Athlon 64', year: 2003, maker: 'AMD', bits: 64, transistors: 105900000, gen: 5, note: '64-bit computing on the desktop: larger memory addressing and better performance.' },
  { name: 'Intel Core 2 Duo', year: 2006, maker: 'Intel', bits: 64, transistors: 291000000, gen: 5, note: 'Two cores on one chip: makers stopped chasing clock speed and added cores instead.' },
  { name: 'Apple M1', year: 2020, maker: 'Apple', bits: 64, transistors: 16000000000, gen: 5, note: 'An ARM-based (RISC) system on a chip with CPU cores, a GPU and a neural engine (NPU) together.' },
  { name: 'Apple M2', year: 2022, maker: 'Apple', bits: 64, transistors: 20000000000, gen: 5, note: 'The next ARM-based Apple chip: more transistors, the same idea.' },
];

/** The generation bands on the Lecture 2 chart. */
export const GENERATIONS = [
  { gen: 1, from: 1971, to: 1973, tech: 'PMOS', bits: '4–8 bit' },
  { gen: 2, from: 1974, to: 1977, tech: 'NMOS', bits: '8 bit' },
  { gen: 3, from: 1978, to: 1980, tech: 'HMOS', bits: '16 bit' },
  { gen: 4, from: 1981, to: 1994, tech: 'HCMOS', bits: '32 bit' },
  { gen: 5, from: 1995, to: 2026, tech: 'CMOS, multi-core', bits: '64 bit' },
] as const;

// ---------------------------------------------------------------------------- Von Neumann vs Harvard

export interface BusInstr { text: string; data: boolean; what: string }
export interface Slot { t: number; lane: 'shared' | 'instr' | 'data'; kind: 'F' | 'D'; i: number }

/**
 * One memory transfer per bus per slot. Every instruction needs one fetch; some also read or write
 * a data word. Von Neumann: fetches and data share one bus, so they queue. Harvard: the next fetch
 * uses the instruction bus while the data bus serves the current instruction.
 */
export function busSchedule(prog: BusInstr[]) {
  const vn: Slot[] = [];
  let t = 0;
  prog.forEach((p, i) => {
    vn.push({ t: t++, lane: 'shared', kind: 'F', i });
    if (p.data) vn.push({ t: t++, lane: 'shared', kind: 'D', i });
  });
  const hv: Slot[] = [];
  prog.forEach((p, i) => {
    hv.push({ t: i, lane: 'instr', kind: 'F', i });
    if (p.data) hv.push({ t: i + 1, lane: 'data', kind: 'D', i });
  });
  const vnTotal = t;
  const hvTotal = prog.length ? Math.max(...hv.map((s) => s.t)) + 1 : 0;
  return { vn, hv, vnTotal, hvTotal, dataCount: prog.filter((p) => p.data).length };
}

export const BUS_PROGRAMS: Record<string, { label: string; prog: BusInstr[] }> = {
  zxy: { label: 'Z = X + Y (Lecture 4)', prog: [
    { text: 'LOAD A, [X]', data: true, what: 'reads X from memory' },
    { text: 'ADD A, [Y]', data: true, what: 'reads Y from memory' },
    { text: 'STORE [Z], A', data: true, what: 'writes the sum to Z' },
    { text: 'HALT', data: false, what: 'no data needed' },
  ] },
  mixed: { label: 'A typical mix', prog: [
    { text: 'LOAD A, [X]', data: true, what: 'reads X' },
    { text: 'ADD A, B', data: false, what: 'registers only' },
    { text: 'INC B', data: false, what: 'registers only' },
    { text: 'STORE [Z], A', data: true, what: 'writes Z' },
    { text: 'CMP A, C', data: false, what: 'registers only' },
    { text: 'JUMP NZ, LOOP', data: false, what: 'changes the PC only' },
  ] },
  regs: { label: 'Registers only', prog: [
    { text: 'ADD A, B', data: false, what: 'registers only' },
    { text: 'SUB A, C', data: false, what: 'registers only' },
    { text: 'AND A, D', data: false, what: 'registers only' },
    { text: 'INC E', data: false, what: 'registers only' },
    { text: 'MOV B, A', data: false, what: 'registers only' },
  ] },
  copy: { label: 'Copying a table', prog: [
    { text: 'LOAD A, [T0]', data: true, what: 'reads T0' },
    { text: 'STORE [U0], A', data: true, what: 'writes U0' },
    { text: 'LOAD A, [T1]', data: true, what: 'reads T1' },
    { text: 'STORE [U1], A', data: true, what: 'writes U1' },
    { text: 'LOAD A, [T2]', data: true, what: 'reads T2' },
    { text: 'STORE [U2], A', data: true, what: 'writes U2' },
  ] },
};

// ---------------------------------------------------------------------------- CISC vs RISC (Lecture 3)

export interface IsaLine { text: string; cycles: number; bytes: number; does: string }
export interface IsaTask { id: string; title: string; goal: string; cisc: IsaLine[]; risc: IsaLine[] }

/** Cycle counts are illustrative (one memory access or one ALU operation per cycle). */
export const ISA_TASKS: IsaTask[] = [
  { id: 'mult', title: 'Multiply two numbers held in memory', goal: 'M[2:3] ← M[2:3] × M[5:2]',
    cisc: [{ text: 'MULT 2:3, 5:2', cycles: 6, bytes: 6, does: 'reads both operands from memory, multiplies, writes the product back — all in one instruction' }],
    risc: [
      { text: 'LOAD A, 2:3', cycles: 1, bytes: 4, does: 'copy the first number into register A' },
      { text: 'LOAD B, 5:2', cycles: 1, bytes: 4, does: 'copy the second number into register B' },
      { text: 'PROD A, B', cycles: 1, bytes: 4, does: 'A ← A × B, registers only' },
      { text: 'STORE 2:3, A', cycles: 1, bytes: 4, does: 'write the product back to memory' },
    ] },
  { id: 'add', title: 'Z = X + Y', goal: 'M[Z] ← M[X] + M[Y]',
    cisc: [{ text: 'ADD Z, X, Y', cycles: 5, bytes: 7, does: 'two memory reads, an addition and a memory write in one instruction' }],
    risc: [
      { text: 'LOAD R1, X', cycles: 1, bytes: 4, does: 'R1 ← M[X]' },
      { text: 'LOAD R2, Y', cycles: 1, bytes: 4, does: 'R2 ← M[Y]' },
      { text: 'ADD R3, R1, R2', cycles: 1, bytes: 4, does: 'R3 ← R1 + R2' },
      { text: 'STORE Z, R3', cycles: 1, bytes: 4, does: 'M[Z] ← R3' },
    ] },
  { id: 'inc', title: 'Add 1 to a counter in memory', goal: 'M[count] ← M[count] + 1',
    cisc: [{ text: 'INC [count]', cycles: 4, bytes: 3, does: 'read, add 1 and write back in one instruction' }],
    risc: [
      { text: 'LOAD R1, count', cycles: 1, bytes: 4, does: 'R1 ← M[count]' },
      { text: 'ADDI R1, R1, 1', cycles: 1, bytes: 4, does: 'R1 ← R1 + 1' },
      { text: 'STORE count, R1', cycles: 1, bytes: 4, does: 'M[count] ← R1' },
    ] },
];

export const isaTotals = (lines: IsaLine[]) => ({
  instructions: lines.length,
  cycles: lines.reduce((s, l) => s + l.cycles, 0),
  bytes: lines.reduce((s, l) => s + l.bytes, 0),
});

export type InstrClass = 'transfer' | 'arithmetic' | 'logical' | 'control';
export const CLASS_LABEL: Record<InstrClass, string> = { transfer: 'Data transfer', arithmetic: 'Arithmetic', logical: 'Logical', control: 'Control flow' };
export const INSTR_CLASSES: { text: string; cls: InstrClass; does: string }[] = [
  { text: 'MOV B, A', cls: 'transfer', does: 'copies A into B' },
  { text: 'LOAD A, [50h]', cls: 'transfer', does: 'copies a memory byte into A' },
  { text: 'ADD A, B', cls: 'arithmetic', does: 'A ← A + B' },
  { text: 'AND A, 0Fh', cls: 'logical', does: 'clears the top four bits of A' },
  { text: 'JUMP 0200h', cls: 'control', does: 'continues at 0200h' },
  { text: 'SUB A, C', cls: 'arithmetic', does: 'A ← A − C' },
  { text: 'OUT 01h', cls: 'transfer', does: 'sends A to I/O port 01h' },
  { text: 'XOR A, A', cls: 'logical', does: 'bitwise exclusive-OR (a quick way to clear A)' },
  { text: 'CALL PRINT', cls: 'control', does: 'jumps to a subroutine and remembers where to come back' },
  { text: 'STORE [60h], A', cls: 'transfer', does: 'copies A into memory' },
  { text: 'NOT A', cls: 'logical', does: 'inverts every bit of A' },
  { text: 'INC B', cls: 'arithmetic', does: 'B ← B + 1' },
];

// ---------------------------------------------------------------------------- CPU performance model

export interface PerfSetting { ghz: number; cores: number; cacheKB: number; parallel: number }
export const PERF_JOB = { instructions: 2e9, baseCpi: 1, memShare: 0.3, missPenalty: 100 };
export const RATED_GHZ = 3.5;

/** A teaching model: miss rate falls with the square root of cache size (2 % at 1 MB). */
export const missRate = (cacheKB: number) => Math.min(0.2, 0.02 * Math.sqrt(1024 / cacheKB));

export function perfModel(s: PerfSetting) {
  const miss = missRate(s.cacheKB);
  const cpi = PERF_JOB.baseCpi + PERF_JOB.memShare * miss * PERF_JOB.missPenalty;
  const oneCore = (PERF_JOB.instructions * cpi) / (s.ghz * 1e9);
  const p = s.parallel;
  const time = oneCore * (1 - p + p / s.cores);
  // dynamic power grows with f·V², and V has to rise with f: roughly f³, relative to the rated clock
  const power = Math.pow(s.ghz / RATED_GHZ, 3) * (0.6 + 0.4 * s.cores / 4);
  return { miss, cpi, oneCore, time, speedupCores: oneCore / time, power, overclocked: s.ghz > RATED_GHZ + 1e-9 };
}

// ---------------------------------------------------------------------------- memory sizes (Lecture 5)

export const UNITS = [
  { name: 'Kilobyte', short: 'KB', pow: 10 },
  { name: 'Megabyte', short: 'MB', pow: 20 },
  { name: 'Gigabyte', short: 'GB', pow: 30 },
  { name: 'Terabyte', short: 'TB', pow: 40 },
  { name: 'Petabyte', short: 'PB', pow: 50 },
];

/** "4 KB" → 4096; accepts K/M/G with or without B, and plain numbers. */
export function parseSize(text: string): number | null {
  const m = text.trim().toUpperCase().replace(/\s+/g, '').match(/^(\d+(?:\.\d+)?)(K|M|G|T)?(B|BYTES?)?$/);
  if (!m) return null;
  const k = { K: 10, M: 20, G: 30, T: 40 }[m[2] as 'K' | 'M' | 'G' | 'T'] ?? 0;
  const v = Number(m[1]) * 2 ** k;
  return Number.isFinite(v) && v > 0 ? Math.round(v) : null;
}

export const hexDigitsFor = (maxAddress: number) => Math.max(2, Math.ceil(Math.log2(maxAddress + 1) / 4));
export const addr = (v: number, digits: number) => '$' + v.toString(16).toUpperCase().padStart(digits, '0');
