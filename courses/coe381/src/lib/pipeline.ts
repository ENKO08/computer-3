/** Classic five-stage pipeline: IF, ID, EX, MEM, WB. */

export type InstrKind = 'alu' | 'load' | 'store' | 'branch';

export interface PipeInstr {
  kind: InstrKind;
  dst: string | null;
  src: string[];
  /** Branch only. A taken branch throws away the instructions fetched behind it. */
  taken?: boolean;
}

export interface PipeOptions {
  forwarding: boolean;
  /** One memory port shared by fetch and data access (a Von Neumann machine with no split cache). */
  sharedMemory: boolean;
}

export interface PipeRow {
  instr: PipeInstr;
  /** First cycle in each stage, counted from 1. */
  IF: number;
  ID: number;
  EX: number;
  MEM: number;
  WB: number;
  dataStall: number;
  structuralStall: number;
  controlStall: number;
}

export interface PipeResult {
  rows: PipeRow[];
  cycles: number;
  ideal: number;
  stalls: number;
  cpi: number;
}

/**
 * Rules: one instruction enters IF per cycle; registers are written in the first half of WB and
 * read in the second half of ID; branches resolve at the end of EX with predict-not-taken fetch.
 */
export function schedule(program: PipeInstr[], opt: PipeOptions): PipeResult {
  const rows: PipeRow[] = [];
  const producer = new Map<string, number>();
  const busy = new Set<number>();

  program.forEach((instr, i) => {
    const prev = rows[i - 1];
    // IF frees up when the previous instruction moves into ID.
    let fetch = prev ? prev.ID : 1;
    let controlStall = 0;
    if (prev && prev.instr.kind === 'branch' && prev.instr.taken) {
      const redirected = prev.EX + 1;
      controlStall = Math.max(0, redirected - fetch);
      fetch = Math.max(fetch, redirected);
    }
    let structuralStall = 0;
    while (opt.sharedMemory && busy.has(fetch)) {
      fetch++;
      structuralStall++;
    }
    // ID frees up when the previous instruction moves into EX.
    const enterID = Math.max(fetch + 1, prev ? prev.EX : 0);
    let readReady = enterID;
    for (const s of instr.src) {
      const p = producer.get(s);
      if (p === undefined) continue;
      const from = rows[p];
      if (!opt.forwarding) readReady = Math.max(readReady, from.WB);
      else if (from.instr.kind === 'load') readReady = Math.max(readReady, from.MEM);
    }
    const EX = readReady + 1;
    const row: PipeRow = {
      instr,
      IF: fetch,
      ID: enterID,
      EX,
      MEM: EX + 1,
      WB: EX + 2,
      dataStall: readReady - enterID,
      structuralStall,
      controlStall,
    };
    rows.push(row);
    if (instr.kind === 'load' || instr.kind === 'store') busy.add(row.MEM);
    if (instr.dst) producer.set(instr.dst, i);
  });

  const cycles = rows.length ? rows[rows.length - 1].WB : 0;
  const ideal = rows.length ? rows.length + 4 : 0;
  return { rows, cycles, ideal, stalls: cycles - ideal, cpi: rows.length ? cycles / rows.length : 0 };
}

/** What a given instruction is doing in a given cycle; lower-case means it is being held. */
export function stageAt(r: PipeRow, cycle: number): string | null {
  if (cycle < r.IF || cycle > r.WB) return null;
  if (cycle === r.IF) return 'IF';
  if (cycle < r.ID) return 'hold';
  if (cycle < r.EX - 1) return 'stall';
  if (cycle === r.EX - 1) return 'ID';
  if (cycle === r.EX) return 'EX';
  return cycle === r.MEM ? 'MEM' : 'WB';
}

export function pipeTiming(stageNs: number[], latchNs: number, n: number) {
  const unpipedLatency = stageNs.reduce((a, b) => a + b, 0);
  const clock = Math.max(...stageNs) + latchNs;
  const k = stageNs.length;
  const cycles = k + n - 1;
  const unpiped = n * unpipedLatency;
  const piped = cycles * clock;
  return { k, clock, unpipedLatency, pipedLatency: k * clock, cycles, unpiped, piped, speedup: unpiped / piped, limit: unpipedLatency / clock };
}

/** Average ns per instruction when a fraction of instructions flush the pipeline. */
export function branchCost(clockGHz: number, flushFraction: number, penalty: number, baseCpi = 1) {
  const cpi = baseCpi + flushFraction * penalty;
  return { cpi, ns: cpi / clockGHz, mips: (clockGHz * 1000) / cpi };
}
