// Visual sandbox challenges: target specs, validated live against the simulated response.
import { SimState, SystemView, Region, specToItem, ItemSpec, PZItem } from '../store/sim';
import { zetaFromOS, errorConstants, makeTF } from '../math/controlMath';
import { fromRoots } from '../math/poly';
import { fmt } from '../math/format';

export interface SpecResult { ok: boolean; value: string }
export interface Spec { label: string; check: (sys: SystemView, s: SimState) => SpecResult }

export interface Challenge {
  id: string;
  title: string;
  brief: string;
  source: string;
  setup: () => Partial<SimState>;
  allowEdit: boolean;
  specs: Spec[];
  tip: string;
}

const items = (poles: ItemSpec[], zeros: ItemSpec[] = [], lockPoles: number[] = []): PZItem[] => [
  ...poles.map((p, i) => ({ ...specToItem(p, 'pole'), locked: lockPoles.includes(i) })),
  ...zeros.map((z) => ({ ...specToItem(z, 'zero'), locked: true })),
];

const stable: Spec = {
  label: 'Closed loop stable',
  check: (sys) => ({ ok: sys.stability.kind === 'stable', value: sys.stability.kind }),
};
const osBelow = (x: number): Spec => ({
  label: `%OS < ${x} %`,
  check: (sys) => {
    const ok = sys.stability.kind === 'stable' && Number.isFinite(sys.final);
    return { ok: ok && sys.info.os < x, value: ok ? `${fmt(sys.info.os, 3)} %` : '—' };
  },
});
const tsBelow = (x: number): Spec => ({
  label: `ts (2 %) < ${x} s`,
  check: (sys) => {
    const t = sys.info.ts2;
    const ok = sys.stability.kind === 'stable' && t !== undefined && Number.isFinite(t);
    return { ok: ok && (t as number) < x, value: ok ? `${fmt(t as number, 3)} s` : '—' };
  },
});
const tpBelow = (x: number): Spec => ({
  label: `tp ≤ ${x} s`,
  check: (sys) => {
    const t = sys.info.tp;
    const ok = sys.stability.kind === 'stable' && t !== undefined;
    return { ok: ok && (t as number) <= x, value: ok ? `${fmt(t as number, 3)} s` : 'no peak' };
  },
});
const region = (r: Region) => r;

export const CHALLENGES: Challenge[] = [
  {
    id: 'os-ts',
    title: 'Fast and tidy',
    brief: 'Place the pole pair so the step response has **less than 10 % overshoot** and **settles within 2 s** (2 % band).',
    source: 'The classic second-order design problem (Time Domain Analysis)',
    setup: () => ({ mode: 'pz', items: items([{ p: [-0.5, 2.5] }]), view: { cx: -2.5, cy: 0, span: 9, spanY: 8 }, region: region({ zetaMin: zetaFromOS(10), sigmaMax: -2 }) }),
    allowEdit: false,
    specs: [stable, osBelow(10), tsBelow(2)],
    tip: '10 % overshoot needs ζ ≥ 0.59 (inside the wedge); a 2 s settling time needs σ ≤ −2 (left of the line).',
  },
  {
    id: 'notes-design',
    title: 'The notes’ design exercise',
    brief: 'Meet the exercise from the 1st & 2nd order lecture: **Mp ≤ 4.6 %** and **ts ≤ 1.43 s**. Then read off K = ωn² for the loop K/(s²+(2+Kk)s+K).',
    source: '1st & 2nd Order Systems, design exercise',
    setup: () => ({ mode: 'pz', items: items([{ p: [-1, 3] }]), view: { cx: -3, cy: 0, span: 10, spanY: 9 }, region: region({ zetaMin: 0.7, sigmaMax: -4 / 1.43 }) }),
    allowEdit: false,
    specs: [stable, osBelow(4.6), tsBelow(1.43)],
    tip: 'ζ = 0.7 is a 45.6° wedge; σ = −2.8 is the settling line. The corner of the region is the cheapest design (smallest ωn).',
  },
  {
    id: 'peak-time',
    title: 'Example #6 specs',
    brief: 'Reproduce Example #6: overshoot **no more than 20 %** and **peak time at most 1 s**.',
    source: 'Time Domain Analysis, Example #6',
    setup: () => ({ mode: 'pz', items: items([{ p: [-2.5, 1.5] }]), view: { cx: -2.5, cy: 0, span: 9, spanY: 9 }, region: region({ zetaMin: 0.456, wdMin: Math.PI }) }),
    allowEdit: false,
    specs: [stable, osBelow(20.5), tpBelow(1)],
    tip: 'Peak time depends only on ωd = π/tp: the poles must be at least π away from the real axis.',
  },
  {
    id: 'period-2',
    title: 'A 2-second clock',
    brief: 'Make the system **oscillate forever** with a **period of 2 s**.',
    source: 'Unit 3, marginal stability',
    setup: () => ({ mode: 'pz', items: items([{ p: [-0.8, 2] }]), view: { cx: -1.5, cy: 0, span: 7, spanY: 9 }, region: null }),
    allowEdit: false,
    specs: [
      { label: 'Marginally stable (poles on the jω-axis)', check: (sys) => ({ ok: sys.stability.kind === 'marginal', value: sys.stability.kind }) },
      {
        label: 'Period 2 s (ω = π rad/s, ±3 %)',
        check: (sys) => {
          const p = sys.clPoles.find((q) => q.im > 1e-9);
          const w = p ? Math.abs(p.im) : 0;
          return { ok: Math.abs(w - Math.PI) <= 0.03 * Math.PI, value: p ? `T = ${fmt((2 * Math.PI) / w, 3)} s` : 'no oscillation' };
        },
      },
    ],
    tip: 'Drag the pair onto the jω-axis (it snaps there), then slide it to ±jπ ≈ ±j3.14.',
  },
  {
    id: 'dominant',
    title: 'Make the pair dominant',
    brief: 'The pair at −1 ± j2 is fixed. Move the **third pole** until the overshoot is within **2.5 percentage points** of the pair-alone value (20.8 %).',
    source: 'Lecture 4 Stability, effect of a third pole',
    setup: () => ({ mode: 'pz', items: items([{ p: [-1, 2] }, { r: -1.5 }], [], [0]), view: { cx: -5, cy: 0, span: 14, spanY: 7 }, region: null }),
    allowEdit: false,
    specs: [
      stable,
      {
        label: '|%OS − 20.8 %| < 2.5 points',
        check: (sys) => ({ ok: sys.stability.kind === 'stable' && Math.abs(sys.info.os - 20.79) < 2.5, value: `${fmt(sys.info.os, 3)} %` }),
      },
    ],
    tip: 'This is the “five times farther” rule: about σ = −5 is enough for 2.5 points. For 1 point you would need about −8.5.',
  },
  {
    id: 'no-overshoot',
    title: 'Fast with no overshoot',
    brief: 'Get **essentially no overshoot (< 0.5 %)** and a **settling time below 1 s**.',
    source: 'Second-order cases: critical and overdamped responses',
    setup: () => ({ mode: 'pz', items: items([{ p: [-1, 1] }]), view: { cx: -4, cy: 0, span: 12, spanY: 8 }, region: region({ zetaMin: 0.83, sigmaMax: -4 }) }),
    allowEdit: false,
    specs: [stable, osBelow(0.5), tsBelow(1)],
    tip: 'Drag the pair onto the real axis (critical damping) and push it left of σ = −4. A slightly underdamped pair with ζ ≥ 0.83 also works.',
  },
  {
    id: 'locus-707',
    title: 'Root-locus gain design',
    brief: 'DC motor position loop K/(s(s+57.47)). Choose **K** so the overshoot is **between 4 % and 5 %** — the ζ ≈ 0.707 design.',
    source: 'Root Locus, Example 1',
    setup: () => ({ mode: 'locus', items: items([{ r: 0 }, { r: -57.47 }], [], [0, 1]), K: 300, kMax: 20000, view: { cx: -28, cy: 0, span: 80, spanY: 64 }, region: null }),
    allowEdit: false,
    specs: [stable, {
      label: '4 % ≤ %OS ≤ 5 %',
      check: (sys) => ({ ok: sys.info.os >= 4 && sys.info.os <= 5, value: `${fmt(sys.info.os, 3)} %` }),
    }],
    tip: 'Drag along a branch until the closed-loop poles sit on the .707 ray. Kp = K/27.58 ≈ 60.',
  },
  {
    id: 'locus-crossing',
    title: 'Find the stability limit',
    brief: 'For K/(s(s+4)(s²+4s+20)), set **K** so two closed-loop poles sit **on the jω-axis**.',
    source: 'Root Locus, Example 3',
    setup: () => ({ mode: 'locus', items: items([{ r: 0 }, { r: -4 }, { p: [-2, 4] }], [], [0, 1, 2]), K: 60, kMax: 1200, view: { cx: -2.4, cy: 0, span: 13, spanY: 11 }, region: null }),
    allowEdit: false,
    specs: [{
      label: 'Closed-loop poles on the jω-axis (|σ| < 0.05)',
      check: (sys) => {
        const m = Math.max(...sys.clPoles.map((p) => p.re));
        return { ok: Math.abs(m) < 0.05, value: `max σ = ${fmt(m, 3)}` };
      },
    }],
    tip: 'Rule 8 says K = 260 at ω = √10. Sweep K or drag a branch to the gold ring.',
  },
  {
    id: 'ramp-error',
    title: 'Ramp error within 10 %',
    brief: 'For K(s+5)/(s(s+6)(s+7)(s+8)), choose **K** so the **ramp error is at most 0.1** while the loop **stays stable**.',
    source: 'Lecture 7, gain design for steady-state error',
    setup: () => ({ mode: 'locus', items: items([{ r: 0 }, { r: -6 }, { r: -7 }, { r: -8 }], [{ r: -5 }], [0, 1, 2, 3]), K: 200, kMax: 5000, input: 'ramp', view: { cx: -5, cy: 0, span: 18, spanY: 16 }, region: null }),
    allowEdit: false,
    specs: [stable, {
      label: 'Ramp error 1/Kv ≤ 0.1',
      check: (sys, s) => {
        if (!sys.L) return { ok: false, value: '—' };
        const ec = errorConstants(makeTF(sys.L.num.map((c) => c * s.K), sys.L.den));
        const e = ec.Kv === 0 ? Infinity : 1 / ec.Kv;
        return { ok: e <= 0.1 + 1e-9, value: `${fmt(e, 3)}` };
      },
    }],
    tip: 'Kv = 5K/336, so K ≥ 672. Routh puts the upper limit near K = 1057. Notice how oscillatory the step response is at these gains.',
  },
];

export const challengeById = (id: string) => CHALLENGES.find((c) => c.id === id);
export { fromRoots };
