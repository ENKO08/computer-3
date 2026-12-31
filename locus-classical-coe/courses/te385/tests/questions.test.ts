/** Works out every answer with the simulator's own helpers and compares it with the marked option. */
import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { classify } from '../src/lib/energy';
import { a0, bn, cAbs, coefficient, ft, sinc } from '../src/lib/fourier';
import { tex } from '../src/lib/frac';
import { area, energy, SHAPES, stepRamp, support, transform } from '../src/lib/pw';
import { expand, finiteZ, forward, invert, possibleRocs, signalAt, texRational, texRoc, texSignal, type Term } from '../src/lib/pz';
import { convolve, convolveAt, evenOdd, recurse, runFilter, val } from '../src/lib/seq';
import { systemById, testSystem } from '../src/lib/systems';
import { analyse, discretePeriod, periodOf, periodValue } from '../src/lib/tones';
import { CONFLICTS } from '../src/data/watchouts';
import { QUESTIONS, questionById } from '../src/data/questions';
import { TOPICS } from '../src/data/topics';
import type { SimPreset } from '../src/data/types';

const q = (id: string) => questionById.get(id)!;
const right = (id: string) => q(id).options.find((o) => o.id === q(id).correct)!.text;
const opt = (id: string, o: string) => q(id).options.find((x) => x.id === o)!.text;
const sim = <T extends SimPreset>(id: string) => q(id).sim as T;
type S<K extends string, V> = Extract<SimPreset, Record<K, V>>;
type PZ = Extract<SimPreset, { lab: 'laplace' | 'ztrans'; panel: 'build' }>;
const integral = (f: (t: number) => number, a: number, b: number, N = 40000) => {
  const w = (b - a) / N;
  let s = 0;
  for (let i = 0; i < N; i++) s += f(a + (i + 0.5) * w);
  return s * w;
};
/** Compare LaTeX without caring about spacing or fraction style. */
const plain = (s: string) =>
  s
    .replace(/\\[,;!: ]|\\left|\\right|\\cdot|\s|\$/g, '')
    .replace(/\\[dt]frac/g, '\\frac')
    .replace(/\{(\w)\}/g, '$1');

describe('question bank structure', () => {
  it('has unique ids, complete explanations and LaTeX that compiles', () => {
    expect(new Set(QUESTIONS.map((x) => x.id)).size).toBe(QUESTIONS.length);
    const compile = (s: string, where: string) => {
      const parts = s.split('$');
      expect(parts.length % 2, `${where}: unbalanced $`).toBe(1);
      parts.forEach((m, i) => i % 2 && expect(() => katex.renderToString(m, { throwOnError: true, strict: 'error' }), `${where}: ${m}`).not.toThrow());
    };
    for (const x of QUESTIONS) {
      const ids = x.options.map((o) => o.id);
      expect(ids, x.id).toContain(x.correct);
      expect(ids, x.id).toContain(x.trap);
      expect(x.trap, x.id).not.toBe(x.correct);
      expect(x.steps.length, x.id).toBeGreaterThan(2);
      x.options.forEach((o) => (o.id === x.correct ? expect(o.why, x.id).toBeUndefined() : expect(o.why?.length, `${x.id}${o.id}`).toBeGreaterThan(20)));
      expect(new Set(x.options.map((o) => o.text)).size).toBe(x.options.length);
      expect(x.sim, x.id).toBeTruthy();
      expect(x.watch, x.id).toBeTruthy();
      [x.stem, x.takeaway, x.watch ?? '', ...x.steps, ...x.options.flatMap((o) => [o.text, o.why ?? ''])].forEach((s) => compile(s, x.id));
    }
    CONFLICTS.forEach((c) => [c.title, c.says, c.really, c.exam].forEach((s) => compile(s, c.title)));
  });
  it('covers every topic, spreads the correct letters and does not favour the longest option', () => {
    TOPICS.forEach((t) => expect(QUESTIONS.filter((x) => x.topic === t.id).length, t.id).toBeGreaterThan(3));
    'abcd'.split('').forEach((l) => expect(QUESTIONS.filter((x) => x.correct === l).length, l).toBeGreaterThan(2));
    const longest = QUESTIONS.filter((x) => {
      const n = x.options.map((o) => o.text.length);
      const m = Math.max(...n);
      return x.options.find((o) => o.id === x.correct)!.text.length === m && n.filter((v) => v === m).length === 1;
    });
    expect(longest.length / QUESTIONS.length).toBeLessThan(0.35);
  });
});

describe('every keyed answer is what the helpers compute', () => {
  it('1-01 to 1-06 signals', () => {
    const t = sim<S<'panel', 'sum'>>('1-01');
    expect(right('1-01')).toBe(`${periodValue(analyse(0, t.tones).T0!)} s`);
    const w = sim<S<'panel', 'sampled'>>('1-02').omega;
    expect(right('1-02')).toBe(`$T_0=${periodValue(periodOf(w))}$ s and $N_0=${discretePeriod(w)!.N}$`);
    const c = classify('step', 3, 1);
    expect(c.verdict).toBe('power');
    expect(right('1-03')).toContain(`average power of ${c.P}`);
    const o = sim<S<'panel', 'transform'>>('1-04');
    const s = SHAPES[o.shape].s;
    expect(right('1-04')).toBe(`${Number(((6 * energy(transform(s, o.A, o.alpha, o.beta))) / energy(s)).toFixed(9))} J`);
    const p = sim<S<'panel', 'sum'>>('1-05');
    expect(right('1-05')).toBe(String(analyse(p.dc, p.tones).power));
    const quadrature = p.tones.map((x, i) => (i === 1 ? { ...x, kind: 'sin' as const } : x));
    expect(analyse(p.dc, quadrature).power).toBeCloseTo(18.5); // the "watch" hint
    const e = evenOdd({ start: -2, values: [2, 1, 0, 4, 3] });
    expect(right('1-06')).toBe(`$x_e[1]=${val(e.even, 1)}$ and $x_o[-2]=${val(e.odd, -2)}$`);
  });
  it('1-07 to 1-10 operations', () => {
    const o = sim<S<'panel', 'transform'>>('1-07');
    const [a, b] = support(transform(SHAPES.pulse4.s, 1, o.alpha, o.beta));
    expect(right('1-07')).toBe(`$${a}\\le t\\le${b}$`);
    // 1-08: follow each option's operations on the argument t -> m t + c
    const steps: Record<string, [string, number][]> = { a: [['c', 3], ['d', 6]], b: [['d', 2], ['c', 3]], c: [['c', 3], ['d', 2]], d: [['c', 1 / 3], ['d', 2]] };
    const ok = Object.entries(steps).filter(([, ops]) => {
      let m = 1;
      let k = 0;
      ops.forEach(([op, v]) => (op === 'c' ? (m *= v) : (k -= m * v)));
      return m === 3 && k === -6;
    });
    expect(ok.map(([id]) => id)).toEqual([q('1-08').correct]);
    // 1-09: a narrow pulse standing in for the impulse
    const d = (u: number) => (Math.abs(u) < 0.005 ? 100 : 0);
    expect(integral((t) => (t * t + 3 * t + 2) * d(t - 2), -1, 1) + integral((t) => 3 * d(4 * t), -1, 1, 400000)).toBeCloseTo(Number(right('1-09')), 3);
    const narrow = sim<S<'panel', 'transform'>>('1-09');
    expect(area(transform(SHAPES[narrow.shape].s, narrow.A, narrow.alpha, narrow.beta)) / area(SHAPES[narrow.shape].s)).toBeCloseTo(0.75);
    // 1-10: evaluate every option against the figure
    const fig = q('1-10').figure as Extract<(typeof QUESTIONS)[number]['figure'], { kind: 'steps' }>;
    const parse = (s: string) => [...s.replace(/\$/g, '').matchAll(/([+-]?\d*)([ru])\(t(?:-(\d))?\)/g)].map((m) => ({ kind: m[2] as 'r' | 'u', c: m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : Number(m[1]), d: Number(m[3] ?? 0) }));
    const same = q('1-10').options.filter((x) => [-0.5, 1, 3, 4.5, 6, 9].every((t) => Math.abs(stepRamp(parse(x.text), t) - stepRamp(fig.terms, t)) < 1e-9));
    expect(same.map((x) => x.id)).toEqual([q('1-10').correct]);
  });
  it('1-11 to 1-14 series', () => {
    const w = sim<S<'lab', 'series'>>('1-11').wave;
    expect(a0(w)).toBeCloseTo(1);
    expect(bn(w, 3)).toBeCloseTo(4 / Math.PI);
    expect(right('1-11')).toBe(String.raw`$a_0=1,\ b_3=\dfrac{4}{\pi}$`);
    const train = (T: number) => ({ kind: 'rect' as const, T, lo: 0, hi: 1, width: 1, centre: 0 });
    expect(coefficient(train(10), 1).re / coefficient(train(5), 0).re).toBeLessThan(0.55);
    expect(coefficient(train(10), 0).re / coefficient(train(5), 0).re).toBeCloseTo(0.5);
    expect([coefficient(train(5), 5).re, coefficient(train(10), 10).re]).toEqual([expect.closeTo(0), expect.closeTo(0)]);
    expect(coefficient(train(10), 5).re).toBeGreaterThan(0.05); // 500 Hz is not a null
    const h = sim<S<'panel', 'sum'>>('1-13');
    const X2 = analyse(0, h.tones).lines.find((l) => l.k === 2)!;
    expect([X2.mag, X2.deg]).toEqual([expect.closeTo(3), expect.closeTo(-45)]);
    const m = sim<S<'panel', 'sum'>>('1-14');
    const r = analyse(m.dc, m.tones);
    expect(r.w0).toEqual({ n: 1, d: 1, pi: true });
    const X5 = r.lines.find((l) => l.k === 5)!;
    expect([X5.re, X5.im]).toEqual([expect.closeTo(0), expect.closeTo(-3)]);
  });
  it('1-15 to 1-18 transform', () => {
    const x = sim<S<'lab', 'transform'>>('1-15').x;
    for (const w of [0.3, 1.4, 2.2]) {
      expect(ft(x, w).re).toBeCloseTo(30 * sinc(3 * w));
      [10 * sinc(3 * w), (5 / w ** 2) * sinc(3 * w), 30 * sinc(6 * w)].forEach((v) => expect(Math.abs(ft(x, w).re - v)).toBeGreaterThan(0.05));
    }
    expect(right('1-15')).toBe(String.raw`$30\,\mathrm{sinc}(3\omega)$`);
    const pulse = (tau: number) => ({ kind: 'pulse' as const, A: 6, width: tau, t0: 0, w0: 0 });
    expect(cAbs(ft(pulse(0.002), 0)) / cAbs(ft(pulse(0.004), 0))).toBeCloseTo(0.5);
    expect(cAbs(ft(pulse(0.002), 2 * Math.PI * 500))).toBeCloseTo(0, 9);
    expect(cAbs(ft(pulse(0.002), 2 * Math.PI * 250))).toBeGreaterThan(0.005);
    // 1-17 against the defining integral of e^(j5t) x(t-2), with x a pulse of width 2
    for (const w of [0.7, 4.1, 6.3]) {
      const y = { re: integral((t) => Math.cos((5 - w) * t), 1, 3), im: integral((t) => Math.sin((5 - w) * t), 1, 3) };
      const X = 2 * sinc(w - 5);
      expect(X * Math.cos(-2 * (w - 5))).toBeCloseTo(y.re, 5);
      expect(X * Math.sin(-2 * (w - 5))).toBeCloseTo(y.im, 5);
    }
    expect(cAbs(ft(sim<S<'lab', 'transform'>>('1-18').x, 4))).toBeCloseTo(Number(right('1-18')));
  });
  it('1-19 to 1-25 Laplace', () => {
    const b = forward(sim<PZ>('1-19').terms, 's').roc;
    expect(right('1-19')).toBe(`$${texRoc(b, 's')}$, and it does${b.fourier ? '' : ' not'}`);
    const i = sim<S<'panel', 'invert'>>('1-20');
    const x = invert(expand([...i.num].reverse(), i.poles, 's'), possibleRocs(i.poles, 's')[i.roc], 's');
    expect(texRoc(possibleRocs(i.poles, 's')[i.roc], 's')).toBe('-3<\\mathrm{Re}\\{s\\}<-1');
    for (const t of [-1.3, -0.2, 0.4, 2]) expect(signalAt(x, 's', t)).toBeCloseTo((t >= 0 ? Math.exp(-3 * t) : 0) - (t < 0 ? Math.exp(-t) : 0));
    const E = (c: number, p: number, side: 'R' | 'L'): Term => ({ kind: 'exp', c, p, w: 0, side });
    const choices: Record<string, Term[]> = { a: [E(1, 4, 'R')], b: [E(1, -2, 'R'), E(1, -5, 'L')], c: [E(1, -3, 'R'), E(1, 2, 'L')], d: [E(1, -1, 'R'), E(1, 1, 'L')] };
    expect(Object.entries(choices).filter(([, t]) => !forward(t, 's').roc.exists).map(([k]) => k)).toEqual([q('1-21').correct]);
    const m = sim<S<'panel', 'invert'>>('1-22');
    const e = expand([...m.num].reverse(), m.poles, 's');
    expect([e.direct, ...e.parts.map((p) => p.residue)]).toEqual([1, 2, 1]);
    expect(right('1-22')).toBe(String.raw`$\delta(t)+(2e^{-t}+e^{-2t})\,u(t)$`);
    // 1-23: x = e^-2t u(t), so x(3t) = e^-6t u(t)
    expect(forward([E(1, -6, 'R')], 's').roc.lo).toBe(-6);
    for (const s of [-5, 0, 2]) expect(1 / (s + 6)).toBeCloseTo(1 / 3 / (s / 3 + 2));
    expect(right('1-23')).toContain('>-6');
    const f = forward(sim<PZ>('1-24').terms, 's');
    expect(f.N.map((v) => Number(v.toFixed(9)))).toEqual([5, 1]);
    expect(f.D).toEqual([13, 4, 1]);
    const before = forward(sim<PZ>('1-25').terms, 's');
    expect(before.roc.lo).toBe(-2);
    expect((before.N[0] / 3.5) * Math.exp(-4.5)).toBeCloseTo(Math.exp(-3 * 3.5) / 3.5, 9); // at s = 1.5
    for (const s of [0, 1.5]) {
      const direct = integral((t) => Math.exp(-(s + 2) * t), 3, 40);
      expect(Math.exp(-3 * (s + 2)) / (s + 2)).toBeCloseTo(direct, 6);
      expect(Math.abs(Math.exp(-3 * s) / (s + 2) - direct)).toBeGreaterThan(0.001);
    }
  });
  it('1-26 to 1-32 z-transform', () => {
    const t = forward(sim<PZ>('1-26').terms, 'z');
    expect(plain(right('1-26'))).toBe(plain(`${texRational(t, 'z')},${texRoc(t.roc, 'z')}`));
    const i = sim<S<'panel', 'invert'>>('1-27');
    const roc = possibleRocs(i.poles, 'z')[i.roc];
    expect(possibleRocs(i.poles, 'z').map((r) => r.fourier)).toEqual([false, true, false]);
    const x = invert(expand([...i.num].reverse(), i.poles, 'z'), roc, 'z');
    expect(plain(texSignal(x, 'z'))).toBe(plain(right('1-27')));
    const E = (p: number, side: 'R' | 'L'): Term => ({ kind: 'exp', c: 1, p, w: 0, side });
    const seqs = { P: [E(1 / 2, 'R'), E(1 / 3, 'R')], Q: [E(1 / 3, 'R'), E(1 / 2, 'L')], R: [E(1 / 2, 'R'), E(1 / 3, 'L')] };
    const good = Object.entries(seqs).filter(([, s]) => forward(s, 'z').roc.exists).map(([k]) => k);
    expect(right('1-28')).toBe(`${good.join(' and ')} only`);
    const fz = finiteZ(0, [1, 0, -2, 4]);
    expect(plain(right('1-29'))).toContain(plain(fz.text));
    expect([fz.excludesZero, fz.excludesInfinity]).toEqual([true, false]);
    expect(finiteZ(-2, [1, 0, -2, 4]).roc).toBe('0<|z|<\\infty');
    const j = sim<S<'panel', 'invert'>>('1-30');
    const y = invert(expand([...j.num].reverse(), j.poles, 'z'), possibleRocs(j.poles, 'z')[j.roc], 'z');
    const v = [0, 1].map((n) => Number(signalAt(y, 'z', n).toFixed(9)) + 0);
    expect(right('1-30')).toBe(`$x[0]=${v[0]},\\ x[1]=${v[1]}$`);
    const wrong = [0, 1].map((n) => (4 / 3) * (-1) ** n - (1 / 3) * (-4) ** n);
    expect(wrong).toEqual([expect.closeTo(1), expect.closeTo(0)]); // the trap really gives option a
    expect(opt('1-30', 'a')).toBe('$x[0]=1,\\ x[1]=0$');
    const s = forward(sim<PZ>('1-31').terms, 'z');
    expect(right('1-31')).toBe(`Pole at $${s.poles[0].re}$, ROC $|z|>${s.roc.lo}$, and it does${s.roc.fourier ? '' : ' not'}`);
    const z = 0.9;
    let sum = 0;
    for (let n = 0; n < 200; n++) sum += 0.5 ** (n + 2) * z ** -n;
    expect(sum).toBeCloseTo(0.25 / (1 - 0.5 / z), 9);
  });
  it('1-33 to 1-40 systems', () => {
    const ids: Record<string, string[]> = { '1-33': ['offset', 'echo', 'modulate', 'fmlike'], '1-34': ['expand', 'reverse', 'lateintegral', 'tsquared'] };
    const pass = (id: string, f: (r: ReturnType<typeof testSystem>) => boolean) => ids[id].map((s, i) => (f(testSystem(systemById(s).op)) ? 'abcd'[i] : '')).join('');
    expect(pass('1-33', (r) => r.linear && !r.timeInvariant)).toBe(q('1-33').correct);
    expect(pass('1-34', (r) => r.causal)).toBe(q('1-34').correct);
    const c = sim<S<'mode', 'sum'>>('1-35');
    const { y } = convolve(c.x, c.h);
    expect(right('1-35')).toBe(`$y[0]=${val(y, 0)}$, last at $n=${y.start + y.values.length - 1}$`);
    expect(y.values.reduce((a, b) => a + b)).toBe(12);
    const g = sim<S<'mode', 'integral'>>('1-36');
    expect([2, 2.6, 3, 4].map((t) => Number(convolveAt(g.xs, g.hs, t).y.toFixed(9)))).toEqual([4, 4, 4, 2]);
    const d = sim<S<'mode', 'sum'>>('1-37');
    expect(convolve(d.x, d.h).y.values).toEqual([0, 4, 12, 8]);
    const f = sim<S<'mode', 'filter'>>('1-38');
    const xs = [1, -2, 0.5, 3, 0, 1];
    const run = runFilter(f.filter, (n) => xs[n] ?? 0, 6);
    run.forEach((s, n) => expect(s.y + 0.5 * (run[n - 1]?.y ?? 0)).toBeCloseTo(xs[n] + 4 * (xs[n - 1] ?? 0)));
    expect(runFilter(f.filter, (n) => (n === 0 ? 1 : 0), 4).map((s) => s.y)).toEqual([1, 3.5, -1.75, 0.875]);
    const k = sim<S<'mode', 'recur'>>('1-39');
    expect(plain(right('1-39'))).toBe(plain(tex(recurse(k.c, k.init, k.force, 4)[4])));
    const h = runFilter(sim<S<'mode', 'filter'>>('1-40').filter, (n) => (n === 0 ? 1 : 0), 4);
    expect(right('1-40')).toBe(String(h[3].y));
  });
});
