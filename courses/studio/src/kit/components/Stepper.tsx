// Step-through controls shared by every algorithm animation: first / back / play / next / last,
// a scrubber, and a narration line that says what the current step does and why.
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Btn, Icon } from './ui';
import { Inline } from './Rich';

export interface Steps { i: number; n: number; set: (i: number) => void; next: () => void; prev: () => void; first: () => void; last: () => void; playing: boolean; toggle: () => void; stop: () => void }

export function useSteps(n: number, opts: { interval?: number; resetKey?: unknown; at?: 'start' | 'end'; autoplay?: boolean } = {}): Steps {
  const { interval = 1100, resetKey, at = 'start', autoplay = false } = opts;
  const [i, setI] = useState(at === 'end' ? Math.max(0, n - 1) : 0);
  const [playing, setPlaying] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; if (autoplay && n > 1) setPlaying(true); return; }
    setI(at === 'end' ? Math.max(0, n - 1) : 0);
    setPlaying(autoplay && n > 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);
  useEffect(() => { setI((x) => (x > n - 1 ? Math.max(0, n - 1) : x)); }, [n]);
  useEffect(() => {
    if (!playing) return;
    if (i >= n - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => Math.min(n - 1, x + 1)), interval);
    return () => clearTimeout(t);
  }, [playing, i, n, interval]);
  const clamp = (x: number) => Math.max(0, Math.min(n - 1, x));
  return {
    i: clamp(i), n,
    set: (x) => { setPlaying(false); setI(clamp(x)); },
    next: () => { setPlaying(false); setI((x) => clamp(x + 1)); },
    prev: () => { setPlaying(false); setI((x) => clamp(x - 1)); },
    first: () => { setPlaying(false); setI(0); },
    last: () => { setPlaying(false); setI(Math.max(0, n - 1)); },
    playing,
    toggle: () => { if (i >= n - 1 && !playing) setI(0); setPlaying(!playing); },
    stop: () => setPlaying(false),
  };
}

export function StepBar({ s, compact = false }: { s: Steps; compact?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Btn tone="quiet" onClick={s.first} disabled={s.i === 0} title="First step" aria-label="First step">{Icon.first}</Btn>
      <Btn tone="ghost" onClick={s.prev} disabled={s.i === 0} aria-label="Previous step">{Icon.back}{!compact && 'Back'}</Btn>
      <Btn tone="primary" onClick={s.toggle} disabled={s.n < 2} aria-label={s.playing ? 'Pause' : 'Play'}>{s.playing ? Icon.pause : Icon.play}{s.playing ? 'Pause' : 'Play'}</Btn>
      <Btn tone="ghost" onClick={s.next} disabled={s.i >= s.n - 1} aria-label="Next step">{!compact && 'Next'}{Icon.next}</Btn>
      <Btn tone="quiet" onClick={s.last} disabled={s.i >= s.n - 1} title="Last step" aria-label="Last step">{Icon.last}</Btn>
      <input type="range" className="range range-ac mx-1 w-28 min-w-0 flex-1 sm:max-w-[220px]" min={0} max={Math.max(0, s.n - 1)} step={1} value={s.i} onChange={(e) => s.set(Number(e.target.value))} aria-label="Scrub through the steps" />
      <span className="font-mono text-[11.5px] text-ink-mute">step {s.n ? s.i + 1 : 0}/{s.n}</span>
    </div>
  );
}

/** What the current step is doing, in words. */
export function Narration({ children, tone = 'ac' }: { children: ReactNode; tone?: 'ac' | 'mi' | 'co' | 'au' }) {
  const c = { ac: 'border-accent/30 bg-accent/[0.06]', mi: 'border-mi/35 bg-mi/[0.07]', co: 'border-co/35 bg-co/[0.06]', au: 'border-au/35 bg-au/[0.06]' }[tone];
  return <div className={`min-h-[2.75rem] rounded-lg border px-3 py-2 text-[13.5px] leading-relaxed text-ink ${c}`}>{typeof children === 'string' ? <Inline text={children} /> : children}</div>;
}
