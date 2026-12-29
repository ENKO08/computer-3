import { describe, expect, it } from 'vitest';
import { classify, ENERGY, type EnergyKind, sample, windowEnergy } from '../src/lib/energy';
import { a0, an, bn, cAbs, cArg, coefficient, ft, partialSum, sinc, waveAt, type Wave } from '../src/lib/fourier';
import { area, at, energy, SHAPES, stepRamp, support, transform } from '../src/lib/pw';
import { expand, forward, invert, merge, mulPoly, possibleRocs, roots, rocOf, signalAt, texRational, texRoc, type Term } from '../src/lib/pz';
import { cases, convolve, convolveAt, evenOdd, parseSeq, recurse, runFilter, shapeAt, val, type Shape } from '../src/lib/seq';
import { SYSTEMS, systemById, testSystem } from '../src/lib/systems';
import { analyse, discretePeriod, periodValue, sumAt, type Tone } from '../src/lib/tones';
import { parseNum, toText } from '../src/lib/num';
import { tex } from '../src/lib/frac';

const integral = (f: (t: number) => number, a: number, b: number, N = 20000) => {
  const w = (b - a) / N;
  let s = 0;
  for (let i = 0; i < N; i++) s += f(a + (i + 0.5) * w);
  return s * w;
};
const R = (c: number, p: number): Term => ({ kind: 'exp', c, p, w: 0, side: 'R' });
const L = (c: number, p: number): Term => ({ kind: 'exp', c, p, w: 0, side: 'L' });
const delta = (c: number): Term => ({ kind: 'delta', c, p: 0, w: 0, side: 'R' });
const tone = (amp: number, kind: 'cos' | 'sin', n: number, d = 1, pi = true, phaseDeg = 0): Tone => ({ amp, kind, w: { n, d, pi }, phaseDeg });

describe('Lecture 1', () => {
  it('sum of periodic signals: slide 15 and slide 17', () => {
    const p = analyse(0, [tone(1, 'cos', 2, 1, true, 45), tone(1, 'sin', 7)]);
    expect(periodValue(p.T0!)).toBe(2);
    expect(analyse(0, [tone(1, 'sin', 1), tone(1, 'sin', 1, 1, false)]).periodic).toBe(false);
  });
  it('T0 is a period and nothing smaller is', () => {
    const tones = [tone(1, 'cos', 4, 3), tone(1, 'sin', 1, 2)];
    const T = periodValue(analyse(0, tones).T0!);
    const same = (P: number) => Array.from({ length: 200 }, (_, i) => i * 0.137).every((t) => Math.abs(sumAt(0, tones, t) - sumAt(0, tones, t + P)) < 1e-9);
    expect(same(T)).toBe(true);
    for (let m = 2; m <= 24; m++) expect(same(T / m)).toBe(false);
  });
  it('discrete sinusoids', () => {
    expect(discretePeriod({ n: 8, d: 7, pi: true })!.N).toBe(7);
    expect(discretePeriod({ n: 1, d: 4, pi: false })).toBeNull();
  });
  it('power: slide 27, and tones of equal frequency', () => {
    expect(analyse(0, [tone(3, 'sin', 1), tone(5, 'sin', 2)]).power).toBeCloseTo((9 + 25) / 2);
    const mix = [tone(3, 'cos', 1), tone(4, 'cos', 1), tone(2, 'sin', 3)];
    expect(analyse(2, mix).power).toBeCloseTo(integral((t) => sumAt(2, mix, t) ** 2, 0, 2) / 2, 6);
  });
  it('slide 24: energy of cos(3 pi t) on -3..3 is 3', () => expect(integral((t) => Math.cos(3 * Math.PI * t) ** 2, -3, 3)).toBeCloseTo(3, 6));
  it('energy and power formulas match integration', () => {
    (Object.keys(ENERGY) as EnergyKind[]).forEach((k) => {
      expect(windowEnergy(k, 3, 0.7, 5) / integral((t) => sample(k, 3, 0.7, t) ** 2, -5, 5, 200000)).toBeCloseTo(1, 3);
      const c = classify(k, 3, 0.7);
      if (c.verdict === 'energy') expect(windowEnergy(k, 3, 0.7, 60)).toBeCloseTo(c.E, 6);
      if (c.verdict === 'power') expect(windowEnergy(k, 3, 0.7, 1e5) / 2e5).toBeCloseTo(c.P, 3);
    });
  });
  it('even and odd parts rebuild the signal', () => {
    const x = { start: -2, values: [2, 1, 0, 4, 3] };
    const { even, odd } = evenOdd(x);
    for (let n = -2; n <= 2; n++) {
      expect(val(even, n) + val(odd, n)).toBe(val(x, n));
      expect(val(even, n)).toBe(val(even, -n));
      expect(val(odd, n) + 0).toBe(-val(odd, -n) + 0);
    }
  });
});

describe('Lecture 2', () => {
  it('slides 18 and 21', () => {
    expect(support(transform(SHAPES.pulse1.s, 1, 1, -2))).toEqual([2, 3]);
    expect(support(transform(SHAPES.pulse1.s, 1, 1, 2))).toEqual([-2, -1]);
    expect(support(transform(SHAPES.pulse2.s, 1, 2, 0))).toEqual([0, 1]);
    expect(support(transform(SHAPES.pulse2.s, 1, 0.5, 0))).toEqual([0, 4]);
  });
  it('y(t) really equals A x(alpha t + beta), and energy scales by A^2/|alpha|', () => {
    for (const { s } of Object.values(SHAPES))
      for (const [A, al, be] of [[2, 3, -1], [1, -2, 6], [-1.5, 0.5, 2], [1, -1, 0]]) {
        const y = transform(s, A, al, be);
        for (let t = -9.03; t < 9; t += 0.37) expect(at(y, t)).toBeCloseTo(A * at(s, al * t + be), 9);
        expect(energy(y)).toBeCloseTo((A * A * energy(s)) / Math.abs(al), 9);
        expect(area(y)).toBeCloseTo((A * area(s)) / Math.abs(al), 9);
        expect(energy(s)).toBeCloseTo(integral((t) => at(s, t) ** 2, -10, 10), 2);
      }
  });
});

describe('Lecture 3', () => {
  const waves: Wave[] = [
    { kind: 'rect', T: 2 * Math.PI, lo: 0, hi: 1, width: Math.PI, centre: Math.PI / 2 },
    { kind: 'rect', T: 5, lo: -2, hi: 4, width: 1, centre: 0.3 },
    { kind: 'saw', T: 3, A: 2 },
    { kind: 'tri', T: 4, A: 1.5 },
  ];
  it('every coefficient matches numerical integration', () => {
    for (const w of waves)
      for (const n of [0, 1, 2, 3, 6]) {
        const k = (2 * Math.PI * n) / w.T;
        expect(coefficient(w, n).re).toBeCloseTo(integral((t) => waveAt(w, t) * Math.cos(k * t), 0, w.T) / w.T, 3);
        expect(coefficient(w, n).im).toBeCloseTo(-integral((t) => waveAt(w, t) * Math.sin(k * t), 0, w.T) / w.T, 3);
      }
  });
  it('slide 12: 1/2 + 2/pi sin x + 2/(3 pi) sin 3x + ...', () => {
    expect(a0(waves[0])).toBeCloseTo(0.5);
    expect([1, 2, 3].map((n) => bn(waves[0], n))).toEqual([expect.closeTo(2 / Math.PI), expect.closeTo(0), expect.closeTo(2 / (3 * Math.PI))]);
    expect(an(waves[0], 3)).toBeCloseTo(0);
    expect(partialSum(waves[0], 401, 1)).toBeCloseTo(1, 2);
  });
});

describe('Lecture 4', () => {
  it('pulse and exponential against numerical integration, with shifts', () => {
    for (const w of [0, 0.8, 2.5, -3]) {
      const p = { kind: 'pulse' as const, A: 3, width: 4, t0: 1.5, w0: 2 };
      const re = integral((t) => 3 * Math.cos((2 - w) * t) * Math.cos(-2 * 0) , -0.5, 3.5);
      const im = integral((t) => 3 * Math.sin((2 - w) * t), -0.5, 3.5);
      // x(t) = e^(j w0 t) p(t - t0); the lecture's order: delay first, then modulate
      const got = ft(p, w);
      expect(got.re).toBeCloseTo(re, 4);
      expect(got.im).toBeCloseTo(im, 4);
    }
    const e = ft({ kind: 'exp', A: 10, a: 3, t0: 1, w0: 0 }, 4);
    expect(cAbs(e)).toBeCloseTo(2);
  });
  it('slide 15: the pulse 3 on -2..2 gives 12 sinc(2w), not 3/w^2 sinc(2w)', () => {
    for (const w of [0.4, 1.1, 2.7]) {
      const X = ft({ kind: 'pulse', A: 3, width: 4, t0: 0, w0: 0 }, w).re;
      expect(X).toBeCloseTo((6 * Math.sin(2 * w)) / w);
      expect(X).toBeCloseTo(12 * sinc(2 * w));
      expect(Math.abs(X - (3 / w ** 2) * sinc(2 * w))).toBeGreaterThan(0.1);
    }
  });
  it('phase', () => expect((cArg(ft({ kind: 'exp', A: 1, a: 3, t0: 0, w0: 0 }, 4)) * 180) / Math.PI).toBeCloseTo(-53.13, 2));
});

describe('Lectures 5 and 12, Laplace', () => {
  const near = (z: { re: number }[]) => z.map((r) => Number(r.re.toFixed(6)) + 0);
  it('L12 slide 15: 3e^-2t u - 2e^-t u', () => {
    const X = forward([R(3, -2), R(-2, -1)], 's');
    expect(near(X.zeros)).toEqual([1]);
    expect(near(X.poles)).toEqual([-2, -1]);
    expect(texRoc(X.roc, 's')).toBe('\\mathrm{Re}\\{s\\}>-1');
  });
  it('transform equals the defining integral inside the ROC', () => {
    const cases: [Term[], number][] = [
      [[R(1, -2), R(1, -3)], 0.5],
      [[R(1, -3), L(1, 2)], -0.4],
      [[{ kind: 'cos', c: 2, p: -1, w: 3, side: 'R' }, { kind: 'sin', c: 1, p: -1, w: 3, side: 'R' }], 0.7],
      [[L(-1, -1), R(1, -3)], -2],
    ];
    for (const [terms, s] of cases) {
      const X = forward(terms, 's');
      expect(s > X.roc.lo && s < X.roc.hi).toBe(true);
      const direct = integral((t) => signalAt(terms, 's', t) * Math.exp(-s * t), -40, 40, 400000);
      const N = X.N.reduceRight((a, c) => a * s + c, 0);
      const D = X.D.reduceRight((a, c) => a * s + c, 0);
      expect(N / D).toBeCloseTo(direct, 3);
    }
  });
  it('partial fractions: L5 slides 16 and 21, L12 slide 27', () => {
    expect(expand([5, 1], [-1, -4], 's').parts.map((p) => p.residue)).toEqual([expect.closeTo(4 / 3), expect.closeTo(-1 / 3)]);
    expect(expand([4, 2], [-1, -3], 's').parts.map((p) => p.residue)).toEqual([1, 1]);
    expect(expand([1], [-1, -2], 's').parts.map((p) => p.residue)).toEqual([1, -1]);
  });
  it('improper case keeps an impulse', () => {
    const e = expand([7, 6, 1], [-1, -2], 's');
    expect([e.direct, ...e.parts.map((p) => p.residue)]).toEqual([1, 2, 1]);
  });
  it('three ROCs, and only one has a Fourier transform (L12 slides 23 to 25)', () => {
    expect(possibleRocs([-1, -2], 's').map((r) => r.fourier)).toEqual([false, false, true]);
  });
  it('forward undoes invert for every ROC', () => {
    for (const plane of ['s', 'z'] as const) {
      const poles = plane === 's' ? [-3, -1, 2] : [0.5, -0.8, 2];
      const e = expand([4, 1, 2], poles, plane);
      for (const roc of possibleRocs(poles, plane)) {
        const back = forward(invert(e, roc, plane), plane);
        expect([back.roc.lo, back.roc.hi]).toEqual([roc.lo, roc.hi]);
        for (const x of [0.3, 1.7, -4.2]) {
          const v = (p: number[]) => p.reduceRight((a, c) => a * x + c, 0);
          expect(v(back.N) / v(back.D)).toBeCloseTo((4 + x + 2 * x * x) / poles.reduce((m, p) => m * (x - p), 1), 8);
        }
      }
    }
  });
  it('cancelled poles enlarge the ROC', () => {
    expect(rocOf([R(1, -1), R(2, 3), R(-2, 3)], 's').lo).toBe(-1);
    expect(merge([R(1, 3), R(-1, 3)])).toEqual([]);
  });
});

describe('Lectures 6 and 13, z-transform', () => {
  const sum = (terms: Term[], z: number, N = 400) => {
    let s = 0;
    for (let n = -N; n <= N; n++) s += signalAt(terms, 'z', n) * z ** -n;
    return s;
  };
  const value = (terms: Term[], z: number) => {
    const X = forward(terms, 'z');
    const v = (p: number[]) => p.reduceRight((a, c) => a * z + c, 0);
    return v(X.N) / v(X.D);
  };
  it('transform equals the defining sum inside the ROC', () => {
    const cases: [Term[], number][] = [
      [[R(7, 1 / 3), R(-6, 1 / 2)], 0.9],
      [[R(1, 1 / 3), L(1, 1 / 2)], 0.4],
      [[L(1, 2), delta(1)], 1.3],
      [[{ kind: 'cos', c: 1, p: 0.9, w: 0.7, side: 'R' }, { kind: 'sin', c: 2, p: 0.9, w: 0.7, side: 'R' }], 1.4],
    ];
    for (const [t, z] of cases) expect(value(t, z)).toBeCloseTo(sum(t, z), 6);
  });
  it('L13 slide 14: zeros 0 and 3/2, poles 1/3 and 1/2', () => {
    const X = forward([R(7, 1 / 3), R(-6, 1 / 2)], 'z');
    expect(X.zeros.map((r) => r.re)).toEqual([0, 1.5]);
    expect(X.poles.map((r) => Number(r.re.toFixed(6)))).toEqual([0.333333, 0.5]);
    expect(X.roc.lo).toBe(0.5);
  });
  it('L6 slides 12 and 13: a^n u[-n] is -a/(z-a), not z/(z-a)', () => {
    const t = [L(1, 2), delta(1)]; // 2^n u[-n]
    for (const z of [0.5, -1.1, 1.6]) {
      expect(sum(t, z)).toBeCloseTo(-2 / (z - 2), 8);
      expect(Math.abs(sum(t, z) - z / (z - 2))).toBeGreaterThan(0.1);
    }
  });
  it('L6 slide 28 and L13 slides 28 to 33', () => {
    const e = expand([0, 1], [2, 3], 'z');
    const right = invert(e, possibleRocs([2, 3], 'z')[2], 'z');
    for (let k = 0; k < 6; k++) expect(signalAt(right, 'z', k)).toBeCloseTo(3 ** k - 2 ** k);
    const g = expand([0, -5 / 6, 3], [1 / 4, 1 / 3], 'z');
    expect(g.parts.map((p) => p.residue)).toEqual([expect.closeTo(1), expect.closeTo(2)]);
    const mid = invert(g, possibleRocs([1 / 4, 1 / 3], 'z')[1], 'z');
    expect(signalAt(mid, 'z', -1)).toBeCloseTo(-6);
    expect(signalAt(mid, 'z', 2)).toBeCloseTo(1 / 16);
  });
  it('L13 slide 49: the left-sided h[n] needs a minus sign on both parts', () => {
    // y[n] - y[n-1]/2 = x[n] + x[n-1]/3 with |z| < 1/2
    const slide = (n: number) => (n <= -1 ? 0.5 ** n : 0) - (n <= 0 ? 0.5 ** (n - 1) / 3 : 0);
    const fixed = (n: number) => -(n <= -1 ? 0.5 ** n : 0) - (n <= 0 ? 0.5 ** (n - 1) / 3 : 0);
    const obeys = (h: (n: number) => number) => [-4, -3, -2, -1, 0, 1, 2].every((n) => Math.abs(h(n) - h(n - 1) / 2 - ((n === 0 ? 1 : 0) + (n === 1 ? 1 / 3 : 0))) < 1e-9);
    expect(obeys(slide)).toBe(false);
    expect(obeys(fixed)).toBe(true);
  });
  it('roots', () => {
    expect(roots([6, -5, 1]).map((r) => r.re)).toEqual([2, 3]);
    expect(roots([13, 4, 1])).toEqual([{ re: -2, im: -3 }, { re: -2, im: 3 }]);
    expect(roots([0, 0, 1]).length).toBe(2);
  });
});

describe('Lecture 7', () => {
  it('numerical recursion, slides 29 to 31', () => {
    expect(recurse([0, 1, -1], [1, 0], 'k', 3)).toEqual([1, 1, 2, 4]);
    expect(recurse([2, -1, 1], [1, 3], '-k2', 4)).toEqual([1, 3, 1, -1.5, -3.25]);
  });
  it('the exercise on slide 32 is y[n] - 2y[n-1] = x[n] + 3x[n-1]', () => {
    const x = [1, -2, 0.5, 3, 0, 1];
    const r = runFilter({ a: [2, 0], b: [1, 3, 0] }, (n) => x[n] ?? 0, 6);
    r.forEach((s, n) => expect(s.y - 2 * (r[n - 1]?.y ?? 0)).toBeCloseTo(x[n] + 3 * (x[n - 1] ?? 0)));
  });
  it('convolution', () => {
    const c = convolve({ start: 0, values: [1, 2, -1] }, { start: -1, values: [3, 1, 2] });
    expect(c.y).toEqual({ start: -1, values: [3, 7, 1, 3, -2] });
    const x: Shape = { kind: 'pulse', A: 1, from: 0, width: 2 };
    const h: Shape = { kind: 'pulse', A: 2, from: 0, width: 3 };
    expect([1, 2.5, 4, 5].map((t) => Number(convolveAt(x, h, t).y.toFixed(9)))).toEqual([2, 4, 2, 0]);
    const e: Shape = { kind: 'exp', A: 1, a: 1 };
    expect(convolveAt(x, e, 1).y).toBeCloseTo(1 - Math.exp(-1), 8);
    expect(convolveAt(e, x, 3).y).toBeCloseTo(integral((u) => shapeAt(e, u) * shapeAt(x, 3 - u), 0, 7), 3);
  });
  it('sequences parse', () => {
    expect(parseSeq('{5, 3, −2}')).toEqual({ ok: true, values: [5, 3, -2] });
    expect(parseSeq('1, a').ok).toBe(false);
  });
  it('system properties found by experiment match theory', () => {
    // id: linear, time-invariant, causal, memoryless
    const theory: Record<string, [boolean, boolean, boolean, boolean]> = {
      gain: [true, true, true, true], offset: [false, true, true, true], delay: [true, true, true, false], advance: [true, true, false, false],
      echo: [true, true, true, false], 'times-t': [true, false, true, true], modulate: [true, false, true, true], fmlike: [false, false, true, true],
      square: [false, true, true, true], abs: [false, true, true, true], reverse: [true, false, false, false], compress: [true, false, false, false],
      expand: [true, false, false, false], tsquared: [true, false, false, false], integral: [true, true, true, false], lateintegral: [true, true, true, false],
      ratio: [false, true, true, false],
    };
    expect(Object.keys(theory).sort()).toEqual(SYSTEMS.map((s) => s.id).sort());
    SYSTEMS.forEach((s) => {
      const r = testSystem(s.op);
      expect([r.linear, r.timeInvariant, r.causal, r.memoryless], s.id).toEqual(theory[s.id]);
    });
    expect(testSystem(systemById('ratio').op).scaling.pass).toBe(true);
  });
});

it('prints rational functions the way they are written by hand', () => {
  const X = (N: number[], poles: number[]) => {
    const D = poles.reduce((d, p) => mulPoly(d, [-p, 1]), [1]);
    return texRational({ N, D, zeros: roots(N), poles: poles.map((re) => ({ re, im: 0 })), roc: possibleRocs(poles, 's')[0] }, 's');
  };
  expect(X([7, 6, 1], [-1, -2])).toBe('\\dfrac{s^{2} + 6s + 7}{(s+1)(s+2)}');
  expect(X([5, 1], [-1])).toBe('\\dfrac{s+5}{s+1}');
  expect(X([4, 2], [-1, -3])).toBe('\\dfrac{2(s+2)}{(s+1)(s+3)}');
  expect(X([0.5], [-1])).toBe('\\tfrac{1}{2}\\,\\dfrac{1}{s+1}');
  expect(X([-3], [-1])).toBe('\\dfrac{-3}{s+1}');
  expect(X([0, 1 / 6], [2, 3])).toBe('\\tfrac{1}{6}\\,\\dfrac{s}{(s-2)(s-3)}');
});

it('prints tidy LaTeX numbers', () => {
  expect([0.5, -4 / 3, 2, 0.123456].map(tex)).toEqual(['\\tfrac{1}{2}', '-\\tfrac{4}{3}', '2', '0.1235']);
  expect(stepRamp([{ kind: 'r', c: 1, d: 0 }, { kind: 'r', c: -1, d: 2 }, { kind: 'u', c: -2, d: 5 }], 6)).toBe(0);
});

it('reads numbers the way a student types them', () => {
  expect(['3', '-0.5', '−1/3', '2pi', '3π/4', 'pi', '.5'].map(parseNum)).toEqual([3, -0.5, -1 / 3, 2 * Math.PI, (3 * Math.PI) / 4, Math.PI, 0.5]);
  expect(['', 'x', '1/0', '--2', '.', '1e5'].map(parseNum)).toEqual([null, null, null, null, null, null]);
  for (const v of [3, -0.5, 1 / 3, -5 / 6, 2 * Math.PI, Math.PI / 2, 1.6]) expect(parseNum(toText(v))).toBeCloseTo(v, 9);
});

it('lists the cases of a convolution integral', () => {
  const x: Shape = { kind: 'pulse', A: 1, from: 0, width: 2 };
  const got = cases(x, { kind: 'pulse', A: 2, from: 0, width: 3 }).map((c) => [c.from, c.to, c.lower, c.upper]);
  expect(got).toEqual([[-Infinity, 0, null, null], [0, 2, '0', 't'], [2, 3, '0', '2'], [3, 5, 't-3', '2'], [5, Infinity, null, null]]);
  expect(cases(x, { kind: 'exp', A: 1, a: 1 }).map((c) => [c.lower, c.upper])).toEqual([[null, null], ['0', 't'], ['0', '2']]);
  // The limits in the table are the ones the integral really uses.
  const shapes: Shape[] = [x, { kind: 'pulse', A: 1, from: -1, width: 1.5 }, { kind: 'ramp', A: 2, width: 3 }];
  const read = (s: string, t: number) => (s.startsWith('t') ? t + Number(s.slice(1) || 0) : Number(s));
  for (const p of shapes) for (const q of shapes) for (const c of cases(p, q)) {
    if (c.lower === null || !Number.isFinite(c.from + c.to)) continue;
    const t = (c.from + c.to) / 2;
    const r = convolveAt(p, q, t);
    expect([read(c.lower, t), read(c.upper!, t)]).toEqual([expect.closeTo(r.from), expect.closeTo(r.to)]);
  }
});
