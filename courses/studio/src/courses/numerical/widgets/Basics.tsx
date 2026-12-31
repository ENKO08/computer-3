// The course hero: the rocket's velocity curve, with trapezoids that keep halving in width while the
// estimate of the distance closes in on the exact 11 061 m. Respects reduced motion.
import { useEffect, useState } from 'react';
import { INTEGRANDS, trapezium, nodes } from '../engine/quad';
import { ACC, AU, INK, MUTE, MONO } from './common';

const F = INTEGRANDS.rocket;
const NS = [1, 2, 4, 8, 16];
const W = 420, H = 250, L = 18, R = 14, T = 18, B = 30;
const sx = (t: number) => L + ((t - F.a) / (F.b - F.a)) * (W - L - R);
const YMAX = 950;
const sy = (v: number) => H - B - (v / YMAX) * (H - T - B);

export function NumHero() {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setK(2); return; }
    const id = setInterval(() => setK((x) => (x + 1) % NS.length), 1700);
    return () => clearInterval(id);
  }, []);
  const n = NS[k];
  const xs = nodes(F.a, F.b, n);
  const I = trapezium(F.f, F.a, F.b, n);
  const curve = Array.from({ length: 121 }, (_, i) => F.a + ((F.b - F.a) * i) / 120).map((t) => `${sx(t)},${sy(F.f(t))}`).join(' ');
  const err = Math.abs(I - F.exact);

  return (
    <div className="mx-auto w-full max-w-[480px] rounded-2xl bg-bg-panel p-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Trapezoids under the rocket velocity curve, getting narrower">
        <defs>
          <linearGradient id="numhero" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={ACC} stopOpacity="0.35" /><stop offset="1" stopColor={ACC} stopOpacity="0.06" /></linearGradient>
        </defs>
        <line x1={L} x2={W - R} y1={sy(0)} y2={sy(0)} stroke="rgb(var(--t-ink) / 0.25)" />
        {xs.slice(0, -1).map((x, i) => (
          <polygon key={`${n}-${i}`} points={`${sx(x)},${sy(0)} ${sx(x)},${sy(F.f(x))} ${sx(xs[i + 1])},${sy(F.f(xs[i + 1]))} ${sx(xs[i + 1])},${sy(0)}`}
            fill="url(#numhero)" stroke={ACC} strokeWidth={1.2} style={{ transition: 'all 0.5s ease' }} />
        ))}
        <polyline points={curve} fill="none" stroke={INK} strokeWidth={2.2} />
        {xs.map((x) => <circle key={`${n}-d${x}`} cx={sx(x)} cy={sy(F.f(x))} r={3.2} fill={AU} />)}
        <text x={sx(F.a)} y={H - 10} fontSize="11" fill={MUTE} fontFamily={MONO}>t = 8 s</text>
        <text x={sx(F.b)} y={H - 10} fontSize="11" fill={MUTE} fontFamily={MONO} textAnchor="end">30 s</text>
        <text x={L + 4} y={T + 6} fontSize="12" fill={MUTE} fontFamily={MONO}>v(t), m/s</text>
      </svg>
      <div className="mt-1 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 font-mono text-[12.5px]">
        <span className="text-ink-dim">n = <span className="text-ink">{n}</span></span>
        <span className="text-ink-dim">distance ≈ <span className="text-accent">{Math.round(I).toLocaleString('en-GB')} m</span></span>
        <span className="text-ink-dim">error <span className="text-au">{err < 10 ? err.toFixed(1) : Math.round(err)} m</span></span>
      </div>
    </div>
  );
}
