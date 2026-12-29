// Keeps the simulator and typed answers across a republish of the artifact (claude.hot), when available.
import { simStore, SimState } from './store/sim';

const hot = (window as any).claude?.hot;

export const answers: Record<string, string[]> = {};

const KEYS: (keyof SimState)[] = ['mode', 'items', 'normalize', 'gain', 'K', 'kMax', 'input', 'view', 'showZeta', 'showWn', 'showSigma', 'showGeometry', 'showLocusRules', 'band', 'showError', 'region', 'banner', 'presetId'];

function snapshot() {
  const s = simStore.get();
  const sim: Record<string, unknown> = {};
  for (const k of KEYS) sim[k] = s[k];
  return JSON.parse(JSON.stringify({ sim, answers }));
}

function restore(d: any) {
  try {
    if (d?.sim && Array.isArray(d.sim.items)) simStore.update({ ...d.sim, tween: null });
    if (d?.answers && typeof d.answers === 'object') Object.assign(answers, d.answers);
  } catch { /* ignore a malformed snapshot */ }
}

export function boot(start: () => void) {
  const go = (d: any) => { restore(d ?? {}); hot?.snapshot?.(snapshot); start(); };
  if (hot?.ready) hot.ready(go);
  else go(hot?.data ?? {});
}
