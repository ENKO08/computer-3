// Shared playhead for a simulator instance (keeps the response plot and the mass–spring–damper in sync).
import { SimStore } from './sim';

export interface Play {
  t: number;
  playing: boolean;
  speed: number;
  lastNow: number;
  holdUntil: number;
  listeners: Set<() => void>;
}

const plays = new WeakMap<object, Play>();

export function getPlay(store: SimStore): Play {
  let p = plays.get(store);
  if (!p) {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    p = { t: 0, playing: !reduce, speed: 1, lastNow: 0, holdUntil: 0, listeners: new Set() };
    plays.set(store, p);
  }
  return p;
}

/** Advance the playhead once per animation frame. The whole window plays in about 4 seconds at 1×. */
export function tickPlay(store: SimStore, now: number, horizon: number): number {
  const p = getPlay(store);
  if (p.lastNow === now) return p.t;
  const dt = p.lastNow ? Math.min(0.1, (now - p.lastNow) / 1000) : 0;
  p.lastNow = now;
  if (!p.playing) return p.t;
  if (now < p.holdUntil) return p.t;
  if (p.t >= horizon) {
    p.t = 0;
    return 0;
  }
  p.t += dt * (horizon / 4.2) * p.speed;
  if (p.t >= horizon) {
    p.t = horizon;
    p.holdUntil = now + 900;
  }
  return p.t;
}

export function setPlay(store: SimStore, patch: Partial<Play>) {
  const p = getPlay(store);
  Object.assign(p, patch);
  p.lastNow = 0;
  p.listeners.forEach((l) => l());
}
