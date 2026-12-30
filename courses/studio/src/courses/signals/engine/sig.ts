// TE 385 helpers that the trainer's engine did not need: numerical integrals, Fourier series of any
// periodic wave from the notes and past papers, and the waves themselves with their exact
// coefficients (test/sig.test.ts checks the two against each other).

/** Midpoint rule. Steady at jumps, which is what the piecewise signals in the notes have. */
export function integrate(f: (t: number) => number, a: number, b: number, n = 4000): number {
  if (b <= a) return 0;
  const w = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * w);
  return s * w;
}

/** Energy over [-T, T]. */
export const energyOn = (x: (t: number) => number, T: number, n = 6000) => integrate((t) => x(t) ** 2, -T, T, n);

/** sin(x)/x, the Lecture 4 sinc. */
export const sincX = (x: number) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(x) / x);
/** sin(pi x)/(pi x), the Lecture 3 sinc. */
export const sincPi = (x: number) => sincX(Math.PI * x);

/** Bring t into [-T/2, T/2). */
export const wrap = (t: number, T: number) => t - T * Math.floor(t / T + 0.5);

/** One period of a wave, its exact coefficients in the Lecture 3 form x = a0 + sum(a_n cos + b_n sin). */
export interface Wave {
  key: string;
  name: string;
  /** where it comes from */
  from: string;
  /** definition over one period (LaTeX) */
  def: string;
  T: number;
  /** label of the period for axes, e.g. "2\\pi" */
  Ttex: string;
  /** the value on [-T/2, T/2) */
  f: (t: number) => number;
  a0: number;
  an: (n: number) => number;
  bn: (n: number) => number;
  /** exact coefficients as LaTeX */
  coef: { a0: string; an: string; bn: string };
  /** the series, written out */
  series: string;
  /** y-range for plots */
  yr: [number, number];
}

const odd = (n: number) => n % 2 === 1;
const PI = Math.PI;

export const WAVES: Record<string, Wave> = {
  square01: {
    key: 'square01', name: 'Square wave, 0 and 1', from: 'Lecture 3, Example 1',
    def: 'f(x)=\\begin{cases}0, & -\\pi<x<0\\\\ 1, & 0<x<\\pi\\end{cases}', T: 2 * PI, Ttex: '2\\pi',
    f: (t) => (t > 0 ? 1 : t < 0 ? 0 : 0.5),
    a0: 0.5, an: () => 0, bn: (n) => (odd(n) ? 2 / (n * PI) : 0),
    coef: { a0: '\\tfrac12', an: '0', bn: '\\dfrac{2}{n\\pi}\\ (n\\text{ odd}),\\quad 0\\ (n\\text{ even})' },
    series: 'f(x)=\\tfrac12+\\tfrac{2}{\\pi}\\Big(\\sin x+\\tfrac13\\sin 3x+\\tfrac15\\sin 5x+\\cdots\\Big)',
    yr: [-0.4, 1.4],
  },
  midsem: {
    key: 'midsem', name: 'Pulse of height 4 (midsem Q3)', from: 'Midsem paper, Q3',
    def: 'f(x)=\\begin{cases}0, & -\\pi<x<-\\tfrac{\\pi}{2}\\\\ 4, & -\\tfrac{\\pi}{2}<x<\\tfrac{\\pi}{2}\\\\ 0, & \\tfrac{\\pi}{2}<x<\\pi\\end{cases}', T: 2 * PI, Ttex: '2\\pi',
    f: (t) => (Math.abs(t) < PI / 2 ? 4 : Math.abs(t) > PI / 2 ? 0 : 2),
    a0: 2, an: (n) => (8 / (n * PI)) * Math.sin((n * PI) / 2), bn: () => 0,
    coef: { a0: '2', an: '\\dfrac{8}{n\\pi}\\sin\\dfrac{n\\pi}{2}', bn: '0' },
    series: 'f(x)=2+\\tfrac{8}{\\pi}\\Big(\\cos x-\\tfrac13\\cos 3x+\\tfrac15\\cos 5x-\\cdots\\Big)',
    yr: [-1, 5.4],
  },
  oddsq: {
    key: 'oddsq', name: 'Square wave, +A and −A (A = 1)', from: 'Past paper B, Q1(a)',
    def: 'f(t)=\\begin{cases}-A, & -\\pi<t<0\\\\ A, & 0<t<\\pi\\end{cases}', T: 2 * PI, Ttex: '2\\pi',
    f: (t) => (t > 0 ? 1 : t < 0 ? -1 : 0),
    a0: 0, an: () => 0, bn: (n) => (odd(n) ? 4 / (n * PI) : 0),
    coef: { a0: '0', an: '0', bn: '\\dfrac{4A}{n\\pi}\\ (n\\text{ odd}),\\quad 0\\ (n\\text{ even})' },
    series: 'f(t)=\\tfrac{4A}{\\pi}\\Big(\\sin t+\\tfrac13\\sin 3t+\\tfrac15\\sin 5t+\\cdots\\Big)',
    yr: [-1.5, 1.5],
  },
  tri: {
    key: 'tri', name: 'Triangle wave |x| (period 2)', from: 'Past paper A, Q1(a)',
    def: 'f(x)=|x|,\\ -1\\le x\\le 1,\\quad f(x+2)=f(x)', T: 2, Ttex: '2',
    f: (t) => Math.abs(t),
    a0: 0.5, an: (n) => (odd(n) ? -4 / (n * n * PI * PI) : 0), bn: () => 0,
    coef: { a0: '\\tfrac12', an: '-\\dfrac{4}{n^2\\pi^2}\\ (n\\text{ odd}),\\quad 0\\ (n\\text{ even})', bn: '0' },
    series: 'f(x)=\\tfrac12-\\tfrac{4}{\\pi^2}\\Big(\\cos \\pi x+\\tfrac19\\cos 3\\pi x+\\tfrac1{25}\\cos 5\\pi x+\\cdots\\Big)',
    yr: [-0.25, 1.25],
  },
  step24: {
    key: 'step24', name: 'Square wave, −2 and 4', from: 'Extra practice',
    def: 'x(t)=\\begin{cases}-2, & -\\pi\\le t<0\\\\ 4, & 0\\le t<\\pi\\end{cases}', T: 2 * PI, Ttex: '2\\pi',
    f: (t) => (t > 0 ? 4 : t < 0 ? -2 : 1),
    a0: 1, an: () => 0, bn: (n) => (odd(n) ? 12 / (n * PI) : 0),
    coef: { a0: '1', an: '0', bn: '\\dfrac{12}{n\\pi}\\ (n\\text{ odd}),\\quad 0\\ (n\\text{ even})' },
    series: 'x(t)=1+\\tfrac{12}{\\pi}\\Big(\\sin t+\\tfrac13\\sin 3t+\\tfrac15\\sin 5t+\\cdots\\Big)',
    yr: [-3, 5.4],
  },
  saw: {
    key: 'saw', name: 'Sawtooth x(t) = t', from: 'Extra practice',
    def: 'x(t)=t,\\ -\\pi<t<\\pi,\\quad x(t+2\\pi)=x(t)', T: 2 * PI, Ttex: '2\\pi',
    f: (t) => (Math.abs(Math.abs(t) - PI) < 1e-12 ? 0 : t),
    a0: 0, an: () => 0, bn: (n) => (2 * (n % 2 ? 1 : -1)) / n,
    coef: { a0: '0', an: '0', bn: '\\dfrac{2(-1)^{n+1}}{n}' },
    series: 'x(t)=2\\Big(\\sin t-\\tfrac12\\sin 2t+\\tfrac13\\sin 3t-\\cdots\\Big)',
    yr: [-4.2, 4.2],
  },
};
export const WAVE_KEYS = Object.keys(WAVES);

/** Value of the periodic extension at any t. */
export const waveAt = (w: Wave, t: number) => w.f(wrap(t, w.T));

/** Partial sum with harmonics 1..N. */
export function partial(w: Wave, N: number, t: number): number {
  const w0 = (2 * PI) / w.T;
  let s = w.a0;
  for (let n = 1; n <= N; n++) s += w.an(n) * Math.cos(n * w0 * t) + w.bn(n) * Math.sin(n * w0 * t);
  return s;
}

/** Coefficients by numerical integration over one period (used to check the exact ones). */
export function numericCoef(f: (t: number) => number, T: number, n: number): { a: number; b: number } {
  const w0 = (2 * PI) / T;
  if (n === 0) return { a: integrate(f, -T / 2, T / 2, 20000) / T, b: 0 };
  return {
    a: (2 / T) * integrate((t) => f(t) * Math.cos(n * w0 * t), -T / 2, T / 2, 20000),
    b: (2 / T) * integrate((t) => f(t) * Math.sin(n * w0 * t), -T / 2, T / 2, 20000),
  };
}

/** Power of a periodic wave, and how much of it the first N harmonics carry (Parseval). */
export function powerShare(w: Wave, N: number): { total: number; kept: number } {
  const total = integrate((t) => w.f(t) ** 2, -w.T / 2, w.T / 2, 20000) / w.T;
  let kept = w.a0 ** 2;
  for (let n = 1; n <= N; n++) kept += (w.an(n) ** 2 + w.bn(n) ** 2) / 2;
  return { total, kept };
}

/** Fourier transforms used in Lecture 4 and the midsem. */
export const FT = {
  /** A on |t| < tau/2: A tau sinc(w tau / 2) with sinc x = sin x / x */
  rect: (A: number, tau: number, w: number) => A * tau * sincX((w * tau) / 2),
  /** e^{-a|t|}: 2a/(a^2 + w^2) */
  twoSided: (a: number, w: number) => (2 * a) / (a * a + w * w),
  /** |1/(a + jw)| */
  expMag: (a: number, w: number) => 1 / Math.hypot(a, w),
};

/** z-transforms of sampled signals (past paper A, Q3(a)) evaluated at a real z, for checking. */
export const sampledZ = {
  exp: (a: number, T: number, z: number) => z / (z - Math.exp(-a * T)),
  ramp: (T: number, z: number) => (T * z) / (z - 1) ** 2,
  cos: (T: number, z: number) => (z * (z - Math.cos(T))) / (z * z - 2 * z * Math.cos(T) + 1),
};

/** Sum of x[k] z^{-k} for k = 0..K, for checking closed forms inside the ROC. */
export const zSum = (x: (k: number) => number, z: number, from = 0, to = 400) => {
  let s = 0;
  for (let k = from; k <= to; k++) s += x(k) * z ** -k;
  return s;
};
