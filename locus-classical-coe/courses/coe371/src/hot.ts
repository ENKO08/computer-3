// Keeps simulator settings and typed answers across a republish of the artifact (claude.hot), when available.
import { PS } from './simState';
import { L } from './legacy/engine';

const hot = (window as any).claude?.hot;

export const answers: Record<string, string[]> = {};

function snapshot() {
  return JSON.parse(JSON.stringify({ P: PS, answers }));
}

function restore(d: any) {
  try {
    if (d?.P && typeof d.P === 'object') {
      for (const [id, p] of Object.entries(d.P)) if (L[id] && p && typeof p === 'object') PS[id] = { ...L[id].sim.P, ...(p as object) };
    }
    if (d?.answers && typeof d.answers === 'object') Object.assign(answers, d.answers);
  } catch { /* ignore a malformed snapshot */ }
}

export function boot(start: () => void) {
  const go = (d: any) => { restore(d ?? {}); hot?.snapshot?.(snapshot); start(); };
  if (hot?.ready) hot.ready(go);
  else go(hot?.data ?? {});
}
