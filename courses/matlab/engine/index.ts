// The MATLAB-syntax engine used by the CALMA labs. It runs a teaching subset of MATLAB in the
// browser: numbers, matrices, complex values, plots, Control System Toolbox models (tf, step,
// bode, rlocus …), signal functions (conv, filter, fft …) and symbolic transforms (laplace …).
import './lib/math';
import './lib/text';
import './lib/plot';
import './lib/control';
import './lib/signal';
import './lib/symlib';
import { Interp } from './interp';

export { Interp, registry } from './interp';
export type { OutChunk } from './interp';
export type { Figure, Axes, Series, TextItem, RefLine, StepInfoMarks } from './plotting';
export { COLOR_ORDER } from './plotting';
export { parse, parseExpression, unparse } from './parser';
export { MError } from './values';

/** a fresh MATLAB session: its own workspace, figures and Command Window text */
export function createSession(): Interp {
  return new Interp();
}

/** the names this lab understands, for the help list and editor hints */
export async function functionNames(): Promise<string[]> {
  const { registry } = await import('./interp');
  return [...registry.keys()].filter((k) => !k.startsWith('__')).sort();
}
