/** CPU performance equation, MIPS, speedup and Amdahl's Law. */

export interface InstrClass {
  name: string;
  /** Relative weight. Fractions are always weight / total, so a mix can never exceed 100%. */
  weight: number;
  cpi: number;
}

export interface Machine {
  classes: InstrClass[];
  /** Instructions executed (dynamic count). */
  instructions: number;
  clockHz: number;
}

export interface PerfResult {
  cpi: number;
  cycles: number;
  seconds: number;
  mips: number;
  rows: { name: string; fraction: number; cpi: number; contribution: number; cycleShare: number }[];
}

export function evaluate(m: Machine): PerfResult {
  const total = m.classes.reduce((s, c) => s + c.weight, 0) || 1;
  const parts = m.classes.map((c) => ({
    name: c.name,
    fraction: c.weight / total,
    cpi: c.cpi,
    contribution: (c.weight / total) * c.cpi,
  }));
  const cpi = parts.reduce((s, p) => s + p.contribution, 0);
  const cycles = m.instructions * cpi;
  const seconds = cycles / m.clockHz;
  return {
    cpi,
    cycles,
    seconds,
    mips: m.instructions / seconds / 1e6,
    rows: parts.map((p) => ({ ...p, cycleShare: cpi ? p.contribution / cpi : 0 })),
  };
}

export const cpuTime = (instructions: number, cpi: number, clockHz: number): number => (instructions * cpi) / clockHz;
export const mips = (clockHz: number, cpi: number): number => clockHz / cpi / 1e6;
export const speedup = (oldTime: number, newTime: number): number => oldTime / newTime;

/** fraction = share of ORIGINAL time that is improved. */
export const amdahl = (fraction: number, local: number): number => 1 / (1 - fraction + fraction / local);
export const amdahlLimit = (fraction: number): number => 1 / (1 - fraction);
/** Local speedup needed to hit an overall target, or null when it cannot be reached. */
export function localNeeded(fraction: number, target: number): number | null {
  const left = 1 / target - (1 - fraction);
  return left <= 1e-12 ? null : fraction / left;
}

export function formatTime(s: number): string {
  if (!Number.isFinite(s)) return 'not finite';
  const a = Math.abs(s);
  const [v, u] = a >= 1 ? [s, 's'] : a >= 1e-3 ? [s * 1e3, 'ms'] : a >= 1e-6 ? [s * 1e6, 'µs'] : [s * 1e9, 'ns'];
  return `${trim(v, 4)} ${u}`;
}

/** Up to `digits` significant digits with trailing zeros removed. */
export const trim = (v: number, digits = 4): string => String(Number(v.toPrecision(digits)));
