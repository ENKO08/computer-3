// Running code for the page: a fresh session per Run (like clc; clear; close all), figures copied
// out as plain data for drawing, and a summary of the workspace.
import { createSession, type Interp, type OutChunk, type Figure } from '../engine/index';
import type { Value } from '../engine/values';
import { inline } from '../engine/format';

export interface Ran {
  out: OutChunk[];
  figs: Figure[];
  errorLine: number | null;
  ok: boolean;
  cleared: boolean;
}

export function snapshot(ip: Interp, out: OutChunk[], ok: boolean, errorLine: number | null): Ran {
  const cleared = !!(ip as Interp & { cleared?: boolean }).cleared;
  (ip as Interp & { cleared?: boolean }).cleared = false;
  return { out, figs: structuredClone(ip.plot.figures), errorLine, ok, cleared };
}

export function runScript(code: string, ip: Interp = createSession(), asCommand = false): { ip: Interp; ran: Ran } {
  const e = ip.run(code, { timeLimitMs: 8000, asCommand });
  const out = ip.takeOutput();
  return { ip, ran: snapshot(ip, out, !e, e && !asCommand ? e.line ?? null : null) };
}

export interface VarRow { name: string; value: string; cls: string }
export function workspace(ip: Interp): VarRow[] {
  return [...ip.vars.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, v]) => ({ name, value: summary(v), cls: kind(v) }));
}
function kind(v: Value): string {
  switch (v.k) {
    case 'mat': return v.cls;
    case 'lti': return v.form;
    default: return v.k === 'fn' ? 'function_handle' : v.k;
  }
}
function summary(v: Value): string {
  if (v.k === 'mat') {
    if (v.cls === 'char' && v.r <= 1) return inline(v);
    if (v.r * v.c === 1 || (v.r === 1 && v.c <= 6 && !v.im)) return inline(v);
    return `${v.r}×${v.c} ${v.im ? 'complex ' : ''}${v.cls}`;
  }
  if (v.k === 'sym') return '1×1 sym';
  if (v.k === 'fn') return inline(v);
  if (v.k === 'lti') return `1×1 ${v.form}${v.Ts ? ' (discrete)' : ''}`;
  if (v.k === 'cell') return `${v.r}×${v.c} cell`;
  if (v.k === 'struct') return '1×1 struct';
  return '1×1 graphics';
}
export { createSession };
