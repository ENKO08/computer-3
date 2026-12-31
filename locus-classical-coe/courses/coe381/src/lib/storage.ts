/**
 * Settings and exam progress. Kept in memory and mirrored to localStorage when the browser allows it,
 * so the app still works in a private window.
 */
import { useCallback, useState } from 'react';
import type { SimPreset } from '../data/types';
import { hex } from './bits';

const PREFIX = 'coe381:v1:';
const memory = new Map<string, unknown>();

export function read<T>(key: string, fallback: T): T {
  if (memory.has(key)) return memory.get(key) as T;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw !== null) {
      const v = JSON.parse(raw) as T;
      memory.set(key, v);
      return v;
    }
  } catch {
    /* storage blocked or damaged: use the fallback */
  }
  return fallback;
}

export function write(key: string, value: unknown): void {
  memory.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* memory copy is enough for this visit */
  }
}

export function clearAll(): void {
  memory.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* nothing stored */
  }
}

export const snapshot = (): Record<string, unknown> => Object.fromEntries(memory);
export const restore = (data: Record<string, unknown> | undefined): void => Object.entries(data ?? {}).forEach(([k, v]) => memory.set(k, v));

/** useState that remembers. Object state is merged over the defaults, so new fields are safe to add. */
export function useSaved<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    const saved = read<T>(key, initial);
    return isPlain(saved) && isPlain(initial) ? { ...initial, ...saved } : saved;
  });
  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        write(key, v);
        return v;
      }),
    [key],
  );
  return [value, set];
}

const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** "Simulate this": put a question's values where the lab will read them. */
export function loadPreset(p: SimPreset): void {
  const merge = (key: string, patch: object) => write(key, { ...read<object>(key, {}), ...patch });
  switch (p.lab) {
    case 'cpu':
      return merge('cpu', { program: p.program, source: null, autoSteps: 0 });
    case 'alu':
      return merge('alu', { op: p.op, width: p.width, a: '0x' + hex(p.a, p.width / 4), b: p.op.startsWith('S') && p.op !== 'SUB' ? String(p.b) : '0x' + hex(p.b, p.width / 4), subCarry: p.subCarry ?? 'borrow' });
    case 'radix':
      return merge('radix', { text: p.text, base: p.base, digits: p.digits });
    case 'perf':
      return p.panel === 'machines' ? merge('perf', { panel: p.panel, machines: p.machines }) : merge('perf', { panel: p.panel, fraction: p.fraction, local: p.local });
    case 'signals':
      return p.panel === 'bus' ? merge('signals', { panel: p.panel, busType: p.type, drivers: p.drivers }) : merge('signals', { panel: p.panel, pins: p.pins });
    case 'decode': {
      if (p.panel === 'map') return merge('decode', { panel: 'map', devices: p.devices });
      const { lab: _lab, probe, ...rest } = p;
      return merge('decode', { inverters: true, dataWidth: 8, ...rest, probe: '$' + hex(probe, Math.ceil(p.lines / 4)) });
    }
    case 'pipeline': {
      const { lab: _lab, ...rest } = p;
      return merge('pipeline', rest);
    }
    case 'serial':
      return p.panel === 'pins'
        ? merge('serial', { panel: p.panel, devices: p.devices })
        : merge('serial', { panel: p.panel, byte: '0x' + hex(p.byte), bytes: p.bytes, config: p.config, rxError: 0 });
    case 'irq': {
      const { lab: _lab, ...rest } = p;
      return merge('irq', rest);
    }
  }
}
