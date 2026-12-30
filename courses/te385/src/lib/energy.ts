/** Energy and power of the textbook signals, with the running values over a window from -T to T. */
export type EnergyKind = 'decay' | 'twosided' | 'pulse' | 'step' | 'sine' | 'dc' | 'ramp' | 'grow';

export interface EnergyInfo {
  name: string;
  tex: string;
  /** Meaning of the second slider, or null when there is none. */
  second: string | null;
}

export const ENERGY: Record<EnergyKind, EnergyInfo> = {
  decay: { name: 'Decaying exponential', tex: 'A e^{-at}u(t)', second: 'a' },
  twosided: { name: 'Two-sided decay', tex: 'A e^{-a|t|}', second: 'a' },
  pulse: { name: 'Pulse', tex: 'A \\text{ for } 0\\le t\\le w', second: 'w' },
  step: { name: 'Step', tex: 'A u(t)', second: null },
  sine: { name: 'Sinusoid', tex: 'A\\cos(\\omega t)', second: '\\omega' },
  dc: { name: 'Constant', tex: 'A', second: null },
  ramp: { name: 'Ramp', tex: 'A\\,t\\,u(t)', second: null },
  grow: { name: 'Growing exponential', tex: 'A e^{at}u(t)', second: 'a' },
};

export function sample(k: EnergyKind, A: number, b: number, t: number): number {
  switch (k) {
    case 'decay': return t < 0 ? 0 : A * Math.exp(-b * t);
    case 'twosided': return A * Math.exp(-b * Math.abs(t));
    case 'pulse': return t >= 0 && t <= b ? A : 0;
    case 'step': return t < 0 ? 0 : A;
    case 'sine': return A * Math.cos(b * t);
    case 'dc': return A;
    case 'ramp': return t < 0 ? 0 : A * t;
    case 'grow': return t < 0 ? 0 : A * Math.exp(b * t);
  }
}

/** Integral of x squared from -T to T, in closed form. */
export function windowEnergy(k: EnergyKind, A: number, b: number, T: number): number {
  const q = A * A;
  switch (k) {
    case 'decay': return (q * (1 - Math.exp(-2 * b * T))) / (2 * b);
    case 'twosided': return (q * (1 - Math.exp(-2 * b * T))) / b;
    case 'pulse': return q * Math.min(b, T);
    case 'step': return q * T;
    case 'sine': return q * (T + Math.sin(2 * b * T) / (2 * b));
    case 'dc': return 2 * q * T;
    case 'ramp': return (q * T ** 3) / 3;
    case 'grow': return (q * (Math.exp(2 * b * T) - 1)) / (2 * b);
  }
}

export function classify(k: EnergyKind, A: number, b: number): { E: number; P: number; verdict: 'energy' | 'power' | 'neither' } {
  const q = A * A;
  switch (k) {
    case 'decay': return { E: q / (2 * b), P: 0, verdict: 'energy' };
    case 'twosided': return { E: q / b, P: 0, verdict: 'energy' };
    case 'pulse': return { E: q * b, P: 0, verdict: 'energy' };
    case 'step': return { E: Infinity, P: q / 2, verdict: 'power' };
    case 'sine': return { E: Infinity, P: q / 2, verdict: 'power' };
    case 'dc': return { E: Infinity, P: q, verdict: 'power' };
    case 'ramp':
    case 'grow': return { E: Infinity, P: Infinity, verdict: 'neither' };
  }
}
