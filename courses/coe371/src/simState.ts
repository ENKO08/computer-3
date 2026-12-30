// Simulator settings for each lesson, kept while the page is open (and across a republish, see hot.ts).
import { L, type Params } from './legacy/engine';

export const PS: Record<string, Params> = {};

/** The live, mutable parameter object for a lesson's simulator. */
export function simParams(id: string): Params {
  if (!PS[id]) PS[id] = { ...L[id].sim.P };
  return PS[id];
}

/** Put a simulator back to its starting values. */
export function resetParams(id: string): Params {
  const P = simParams(id);
  for (const k of Object.keys(P)) delete P[k];
  Object.assign(P, L[id].sim.P);
  return P;
}
