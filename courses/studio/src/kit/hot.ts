// Keeps typed Mastery Lab answers across a republish of the artifact (claude.hot), when available.
const hot = (window as any).claude?.hot;

export const answers: Record<string, string[]> = {};

function restore(d: any) {
  try {
    if (d?.answers && typeof d.answers === 'object') Object.assign(answers, d.answers);
  } catch { /* ignore a malformed snapshot */ }
}

export function boot(start: () => void) {
  const go = (d: any) => { restore(d ?? {}); hot?.snapshot?.(() => JSON.parse(JSON.stringify({ answers }))); start(); };
  if (hot?.ready) hot.ready(go);
  else go(hot?.data ?? {});
}
