// Simulator presets. Every number here comes from an example or exercise in the lecture notes
// unless it is marked as an illustration.
import { Preset } from './store/sim';

const SQ = Math.sqrt;

export const PRESETS: Preset[] = [
  // ---------------- second-order cases (Lecture 4: 9/(s² + a s + 9))
  { id: 'under-a3', group: 'Second-order cases', label: 'Underdamped: 9/(s²+3s+9)', poles: [{ p: [-1.5, 2.598] }], hint: 'a = 3 → s = −1.5 ± j2.598' },
  { id: 'crit-a6', group: 'Second-order cases', label: 'Critically damped: 9/(s²+6s+9)', poles: [{ p: [-3, 0] }], hint: 'a = 6 → s = −3, −3' },
  { id: 'over-a9', group: 'Second-order cases', label: 'Overdamped: 9/(s²+9s+9)', poles: [{ s: [-7.854, -1.146] }], hint: 'a = 9 → s = −7.854, −1.146' },
  { id: 'undamped-a0', group: 'Second-order cases', label: 'Undamped: 9/(s²+9)', poles: [{ p: [0, 3] }], hint: 'a = 0 → s = ±j3' },
  { id: 'ex1-4', group: 'Second-order cases', label: 'Example #1: 4/(s²+2s+4)', poles: [{ p: [-1, SQ(3)] }], hint: 'ωn = 2, ζ = 0.5' },
  { id: 'ex2-36', group: 'Second-order cases', label: 'Example 2: 36/(s²+4.2s+36)', poles: [{ p: [-2.1, SQ(36 - 2.1 * 2.1)] }], hint: 'ωn = 6, ζ = 0.35' },
  { id: 'ex3-100', group: 'Second-order cases', label: 'Example 3: 100/(s²+15s+100)', poles: [{ p: [-7.5, SQ(100 - 56.25)] }], hint: 'Ts = 0.533 s, %OS = 2.838 %, Tp = 0.475 s' },
  { id: 'ex5-z06', group: 'Second-order cases', label: 'Example #5: ζ = 0.6, ωn = 5', poles: [{ p: [-3, 4] }], hint: 'tr = 0.55 s, tp = 0.785 s, Mp = 9.5 %' },
  { id: 'ex6-K', group: 'Second-order cases', label: 'Example #6: K = 12.5, Kh = 0.178', poles: [{ p: [-0.456 * 3.53, Math.PI] }], hint: 'Mp = 0.2, tp = 1 s' },
  { id: 'ex4-double', group: 'Second-order cases', label: 'Example-4: ωn doubled, same ζ', poles: [{ p: [-2, 2 * SQ(3)] }], hint: 'ωn = 2 → 4 with ζ = 0.5' },
  { id: 'slide47', group: 'Second-order cases', label: 'Design: Mp ≤ 4.6 %, ts = 1.43 s', poles: [{ p: [-2.797, 2.854] }], region: { zetaMin: 0.7, sigmaMax: -2.797 }, hint: 'ζ = 0.7, ωn ≈ 4' },

  // ---------------- first order (Time Response lecture; 1st & 2nd order Example 1)
  { id: 'first-5s2', group: 'First order', label: '5/(s+2)', poles: [{ r: -2 }], normalize: false, gain: 5, view: { cx: -2, cy: 0, span: 7, spanY: 4 }, hint: 'DC gain 2.5, time constant 0.5 s' },
  { id: 'first-fit', group: 'First order', label: 'Identified: 5.54/(s+7.7)', poles: [{ r: -7.7 }], normalize: false, gain: 5.54, view: { cx: -4.5, cy: 0, span: 13, spanY: 6 } },
  { id: 'first-unstable', group: 'First order', label: 'b/(s+a) with a < 0', poles: [{ r: 0.8 }], normalize: false, gain: 1, view: { cx: -1.5, cy: 0, span: 6, spanY: 4 } },
  { id: 'integrator', group: 'First order', label: 'Pure integrator 1/s', poles: [{ r: 0 }], normalize: false, gain: 1, view: { cx: -1.5, cy: 0, span: 6, spanY: 4 } },

  // ---------------- extra pole / zero (Lecture 4 Stability, opening slides)
  { id: 'third-far', group: 'Dominant poles', label: 'Pair + far third pole (−10)', poles: [{ p: [-1, 2] }, { r: -10 }], view: { cx: -5, cy: 0, span: 13, spanY: 6.5 } },
  { id: 'third-near', group: 'Dominant poles', label: 'Pair + near third pole (−1.2)', poles: [{ p: [-1, 2] }, { r: -1.2 }], view: { cx: -2.5, cy: 0, span: 7, spanY: 6 } },
  { id: 'zero-far', group: 'Dominant poles', label: 'Pair + far zero (−10)', poles: [{ p: [-1, 2] }], zeros: [{ r: -10 }], view: { cx: -5, cy: 0, span: 13, spanY: 6.5 } },
  { id: 'zero-near', group: 'Dominant poles', label: 'Pair + zero near the poles (−1.2)', poles: [{ p: [-1, 2] }], zeros: [{ r: -1.2 }], view: { cx: -2.5, cy: 0, span: 7, spanY: 6 } },

  // ---------------- stability (Unit 3)
  { id: 'marginal-2j', group: 'Stability', label: 'Marginal: poles at ±j2', poles: [{ p: [0, 2] }] },
  { id: 'unstable-pair', group: 'Stability', label: 'Unstable: 0.4 ± j2', poles: [{ p: [0.4, 2] }] },
  { id: 'repeated-jw', group: 'Stability', label: 'Case IV: repeated ±j2', poles: [{ p: [0, 2] }, { p: [0, 2] }] },
  { id: 'routh-ex1', group: 'Stability', label: 'Ex.1: s³+6s²+12s+8 = (s+2)³', poles: [{ r: -2 }, { p: [-2, 0] }] },
  { id: 'routh-ex2', group: 'Stability', label: 'Ex.2: s³+s²+2s+24', poles: [{ r: -3 }, { p: [1, SQ(7)] }] },
  { id: 'routh-k8', group: 'Stability', label: 'Ex.10 at K = 8: (s+2)(s²+4)', poles: [{ r: -2 }, { p: [0, 2] }] },
  { id: 'routh-ex11', group: 'Stability', label: 'Ex.11: s⁵+s⁴+4s³+24s²+3s+63', poles: [{ r: -3 }, { p: [0, SQ(3)] }, { p: [1, SQ(6)] }] },

  // ---------------- root locus (Root Locus Method 2)
  { id: 'rl-ex1', group: 'Root locus', mode: 'locus', label: 'Ex.1 DC motor: K/(s(s+57.47))', poles: [{ r: 0 }, { r: -57.47 }], K: 300, kMax: 20000, view: { cx: -28, cy: 0, span: 80, spanY: 64 }, hint: 'K = 27.58·Kp' },
  { id: 'rl-ex2', group: 'Root locus', mode: 'locus', label: 'Ex.2: K(s+80)/(s(s+57.47))', poles: [{ r: 0 }, { r: -57.47 }], zeros: [{ r: -80 }], K: 60, kMax: 3000, view: { cx: -65, cy: 0, span: 165, spanY: 100 }, hint: 'K = 920·K_c' },
  { id: 'rl-ex3', group: 'Root locus', mode: 'locus', label: 'Ex.3: K/(s(s+4)(s²+4s+20))', poles: [{ r: 0 }, { r: -4 }, { p: [-2, 4] }], K: 150, kMax: 1200, view: { cx: -2.4, cy: 0, span: 13, spanY: 11 } },
  { id: 'rl-ex4', group: 'Root locus', mode: 'locus', label: 'Ex.4: K(s²+2s+101)/((s+2)(s²+2s+26))', poles: [{ r: -2 }, { p: [-1, 5] }], zeros: [{ p: [-1, 10] }], K: 0.5, kMax: 300, view: { cx: -4, cy: 0, span: 22, spanY: 23 } },

  // ---------------- compensation (Introduction to compensation)
  { id: 'comp-int', group: 'Compensation', mode: 'locus', label: 'K/s', poles: [{ r: 0 }], K: 1, kMax: 20, view: { cx: -1.2, cy: 0, span: 4, spanY: 3 } },
  { id: 'comp-p1', group: 'Compensation', mode: 'locus', label: 'K/(s(s+1)): add a pole at −1', poles: [{ r: 0 }, { r: -1 }], K: 1, kMax: 40, view: { cx: -0.8, cy: 0, span: 3.6, spanY: 3.6 } },
  { id: 'comp-p2', group: 'Compensation', mode: 'locus', label: 'K/(s(s+1)(s+2))', poles: [{ r: 0 }, { r: -1 }, { r: -2 }], K: 1, kMax: 60, view: { cx: -2, cy: 0, span: 8, spanY: 7 } },
  { id: 'comp-z1', group: 'Compensation', mode: 'locus', label: 'K(s+3)/(s(s+1)): add a zero at −3', poles: [{ r: 0 }, { r: -1 }], zeros: [{ r: -3 }], K: 1, kMax: 60, view: { cx: -4, cy: 0, span: 10, spanY: 6 } },
  { id: 'comp-z2', group: 'Compensation', mode: 'locus', label: 'K(s+3)/(s(s+1)(s+2))', poles: [{ r: 0 }, { r: -1 }, { r: -2 }], zeros: [{ r: -3 }], K: 2, kMax: 80, view: { cx: -2.5, cy: 0, span: 8, spanY: 8 } },

  // ---------------- steady-state error (Lecture 7 / Lecture 4 Stability)
  { id: 'sse-type0', group: 'Steady-state error', mode: 'locus', label: 'Type 0: 120(s+2)/((s+3)(s+4))', poles: [{ r: -3 }, { r: -4 }], zeros: [{ r: -2 }], K: 120, kMax: 2000, view: { cx: -3, cy: 0, span: 8, spanY: 5 }, hint: 'Kp = 20 → e(∞) = 1/21 per unit step' },
  { id: 'sse-ramp', group: 'Steady-state error', mode: 'locus', label: 'Type 1 ramp: 10(s+2)/(s(s+4)(s+20))', poles: [{ r: 0 }, { r: -4 }, { r: -20 }], zeros: [{ r: -2 }], K: 10, kMax: 3000, input: 'ramp', view: { cx: -10, cy: 0, span: 26, spanY: 16 }, hint: 'Kv = 0.25 → ramp error 4' },
  { id: 'sse-672', group: 'Steady-state error', mode: 'locus', label: 'K(s+5)/(s(s+6)(s+7)(s+8)), K = 672', poles: [{ r: 0 }, { r: -6 }, { r: -7 }, { r: -8 }], zeros: [{ r: -5 }], K: 672, kMax: 5000, input: 'ramp', view: { cx: -5, cy: 0, span: 18, spanY: 16 }, hint: 'Kv = 10 → 10 % ramp error' },
  { id: 'sse-type2', group: 'Steady-state error', mode: 'locus', label: 'Type 2: 5(s+1)/(s²(s+12))', poles: [{ r: 0 }, { r: 0 }, { r: -12 }], zeros: [{ r: -1 }], K: 5, kMax: 400, input: 'parabola', view: { cx: -5, cy: 0, span: 16, spanY: 8 }, hint: 'Ka = 5/12 → parabola error 2.4' },

  // ---------------- midsem practice (illustrations built for the practice problems)
  { id: 'mid-ft2', group: 'Midsem practice', label: '4/(s²+2s+2): sensor gain H = 0.5', poles: [{ p: [-1, 1] }], normalize: false, gain: 4, hint: 'ζ = 0.707, final value 2' },
  { id: 'mid-ft3a', group: 'Midsem practice', label: '10/(s²+s+10): no rate feedback', poles: [{ p: [-0.5, SQ(10 - 0.25)] }], hint: 'ζ = 0.158, about 60 % overshoot' },
  { id: 'mid-ft3b', group: 'Midsem practice', label: '10/(s²+3.162s+10): Kt = 0.216', poles: [{ p: [-1.5811, SQ(10 - 1.5811 * 1.5811)] }], hint: 'ζ = 0.5, 16.3 % overshoot' },
  { id: 'mid-ft7', group: 'Midsem practice', label: '10/(s²+5s+10): inner loop 0.4', poles: [{ p: [-2.5, SQ(10 - 6.25)] }], hint: 'ζ = 0.791, ts = 1.6 s' },
  { id: 'mid-rlc1', group: 'Midsem practice', label: 'Series RLC: 5/(s²+2s+5)', poles: [{ p: [-1, 2] }], hint: 'R = 2 Ω, L = 1 H, C = 0.2 F' },
  { id: 'mid-lrc', group: 'Midsem practice', label: 'L + (R ∥ C): 2/(s²+s+2)', poles: [{ p: [-0.5, SQ(2 - 0.25)] }], hint: 'ζ = 0.354, 30 % overshoot' },
];

export const presetById = (id: string) => PRESETS.find((p) => p.id === id);
export const PRESET_GROUPS = [...new Set(PRESETS.map((p) => p.group))];
