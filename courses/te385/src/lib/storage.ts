/**
 * Settings and exam progress. Kept in memory and mirrored to localStorage when the browser allows it,
 * so the app still works in a private window.
 */
import { useCallback, useState } from 'react';
import type { SimPreset } from '../data/types';

const PREFIX = 'te385:v1:';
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
  const { lab, ...rest } = p;
  write(lab, { ...read<object>(lab, {}), ...rest });
}
