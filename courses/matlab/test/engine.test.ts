// Checks for the MATLAB-syntax engine: the Command Window text MATLAB prints, numbers against
// independent calculations, Control System Toolbox and signal results against textbook values,
// symbolic transforms against MATLAB's printed answers, and the figures that plot commands build.
import { createSession, registry, type Interp } from '../engine/index';
import type { Value } from '../engine/values';
import { SIGNAL_EXAMPLES } from '../examples/signals';
import { CONTROL_EXAMPLES } from '../examples/control';
import { REFERENCE } from '../ui/reference';
import { buildSignalCode, buildControlCode } from '../ui/build';
import { explicitTimes, tidyFunction, vectorize } from '../ui/quick';
import { linearTicks, niceRange, texParts } from '../ui/layout';
import { KEYWORDS } from '../engine/lexer';

type Ok = (cond: unknown, msg: string) => void;

const run = (src: string): { ip: Interp; out: string; err: string } => {
  const ip = createSession();
  ip.run(src);
  const out = ip.out.filter((c) => c.kind === 'out').map((c) => c.text).join('');
  const err = ip.out.filter((c) => c.kind === 'err').map((c) => c.text).join('');
  return { ip, out, err };
};
const num = (v: Value | undefined): number[] => (v && v.k === 'mat' ? Array.from(v.re) : []);
const close = (a: number, b: number, rel = 1e-9, abs = 1e-12) => Math.abs(a - b) <= Math.max(abs, rel * Math.abs(b));
const allClose = (a: number[], b: number[], rel = 1e-9, abs = 1e-12) => a.length === b.length && a.every((x, i) => close(x, b[i], rel, abs));

export function matlabTests(ok: Ok) {
  bindOk(ok);
  // ---- display, as MATLAB's Command Window prints it (format short, loose) ----
  const disp: [string, string][] = [
    ['x = 5', 'x =\n\n     5\n\n'],
    ['A = [1 2; 3 4]', 'A =\n\n     1     2\n     3     4\n\n'],
    ['y = pi', 'y =\n\n    3.1416\n\n'],
    ['z = 3+4i', 'z =\n\n   3.0000 + 4.0000i\n\n'],
    ['v = [1 1000.5]', 'v =\n\n   1.0e+03 *\n\n    0.0010    1.0005\n\n'],
    ['w = [0 0.5]', 'w =\n\n         0    0.5000\n\n'],
    ['b = 3 > 2', 'b =\n\n  logical\n\n   1\n\n'],
    ["s = 'hello'", "s =\n\n    'hello'\n\n"],
    ['e = []', 'e =\n\n     []\n\n'],
    ['q = 1e-5', 'q =\n\n   1.0000e-05\n\n'],
    ['r = 1234.56', 'r =\n\n   1.2346e+03\n\n'],
    ['f = @(t) exp(-t).*cos(2*pi*t)', 'f =\n\n  function_handle with value:\n\n    @(t)exp(-t).*cos(2*pi*t)\n\n'],
    ["c = {1, 'a', [1 2 3]}", "c =\n\n  1×3 cell array\n\n    {[1]}    {'a'}    {[1 2 3]}\n\n"],
    ['n = -7', 'n =\n\n    -7\n\n'],
    ['m = [1.5 -2.25; 100 0.001]', 'm =\n\n    1.5000   -2.2500\n  100.0000    0.0010\n\n'],
    ['format long\np = pi', 'p =\n\n   3.141592653589793\n\n'],
    ['format compact\nx = 2', 'x =\n     2\n'],
    ['x = 1:3;\nx(2)', 'ans =\n\n     2\n\n'],
    ['disp(pi)', '    3.1416\n'],
    ["disp('done')", 'done\n'],
    ["fprintf('%d apples and %.2f pears\\n', 3, 2.5)", '3 apples and 2.50 pears\n'],
    ["fprintf('%5.1f|', [1 2 3]); fprintf('\\n')", '  1.0|  2.0|  3.0|\n'],
    ["s = sprintf('%g', 0.0001)", "s =\n\n    '0.0001'\n\n"],
    ["num2str(pi)", "ans =\n\n    '3.1416'\n\n"],
    ["mat2str([1 2;3 4])", "ans =\n\n    '[1 2;3 4]'\n\n"],
    ['S.a = 1;\nS.name = "x";\nS', 'S = \n\n  struct with fields:\n\n       a: 1\n    name: "x"\n\n'],
    ['zeros(1, 0)', 'ans =\n\n  1×0 empty double row vector\n\n'],
  ];
  for (const [src, want] of disp) {
    const { out, err } = run(src);
    ok(!err && out === want, `display of ${JSON.stringify(src)}: got ${JSON.stringify(out || err)}, want ${JSON.stringify(want)}`);
  }

  // ---- language ----
  const val = (src: string, name = 'ans') => { const r = run(src); return { v: r.ip.getVar(name), err: r.err, ip: r.ip }; };
  const expect = (src: string, want: number[], name = 'ans', rel = 1e-12) => {
    const { v, err } = val(src, name);
    ok(!err && allClose(num(v), want, rel, 1e-12), `${JSON.stringify(src)} gives ${JSON.stringify(want)}: got ${JSON.stringify(num(v))} ${err}`);
  };
  expect('-2^2', [-4]);
  expect('2^-1', [0.5]);
  expect('2^3^2', [64]);
  expect('[1 -2]', [1, -2]);
  expect('[1 - 2]', [-1]);
  expect('a = 3; [a -1]', [3, -1]);
  expect("[1 2]'", [1, 2]);
  expect('x = 0:0.1:1; numel(x)', [11]);
  expect('x = 0:0.1:1; x(end)', [1]);
  expect('x = 10:-3:1', [10, 7, 4, 1], 'x');
  expect('x = [5 6 7]; x(end-1)', [6]);
  expect('x = []; x(3) = 2', [0, 0, 2], 'x');
  expect('x = 1:5; x([1 3]) = []', [2, 4, 5], 'x');
  expect('x = 1:6; x(x > 3)', [4, 5, 6]);
  expect('A = magic(3); A(2, :)', [3, 5, 7]);
  expect('A = magic(3); A(:, end)', [6, 7, 2]);
  expect('A = eye(2); A(3, 3) = 5; size(A)', [3, 3]);
  expect('s = 0; for k = 1:10, s = s + k; end', [55], 's');
  expect('k = 0; while k < 7, k = k + 2; end', [8], 'k');
  expect('x = 3; if x > 5, y = 1; elseif x > 2, y = 2; else, y = 3; end', [2], 'y');
  expect("c = 'b'; switch c, case 'a', y = 1; case {'b','c'}, y = 2; otherwise, y = 3; end", [2], 'y');
  expect('f = @(t, a) a*t.^2; f(3, 2)', [18]);
  expect('a = 2; f = @(x) a*x; a = 100; f(3)', [6]);
  expect('sum([1 2; 3 4])', [4, 6]);
  expect('sum([1 2; 3 4], 2)', [3, 7]);
  expect('[m, i] = max([3 9 2]);', [2], 'i');
  expect('cumsum(1:4)', [1, 3, 6, 10]);
  expect('mod(-7, 3)', [2]);
  expect('rem(-7, 3)', [-1]);
  expect('round(2.5)', [3]);
  expect('round(-2.5)', [-3]);
  expect('linspace(0, 1, 5)', [0, 0.25, 0.5, 0.75, 1]);
  expect('sqrt(-4)', [0]);
  expect('imag(sqrt(-4))', [2]);
  expect('abs(3+4i)', [5]);
  expect('(-8)^(1/3)', [1]);
  expect('real((-8)^(1/3))', [1], 'ans', 1e-12);
  expect('(1i)^2', [-1]);
  expect('A = [2 1; 1 3]; b = [3; 5]; x = A\\b', [0.8, 1.4], 'x', 1e-12);
  expect('det([1 2; 3 4])', [-2], 'ans', 1e-12);
  expect('inv([4 7; 2 6])', [0.6, -0.2, -0.7, 0.4], 'ans', 1e-12);
  expect('roots([1 -6 11 -6])', [3, 2, 1], 'ans', 1e-9);
  expect('poly([1 2 3])', [1, -6, 11, -6], 'ans', 1e-12);
  expect('polyval([1 2 3], 2)', [11]);
  expect('p = polyfit([0 1 2 3], [1 3 5 7], 1)', [2, 1], 'p', 1e-9);
  expect('interp1([0 1 2], [0 10 20], 1.5)', [15]);
  expect('trapz(0:0.5:2, (0:0.5:2).^2)', [2.75], 'ans', 1e-12);
  expect("strcmp('abc', 'abc')", [1]);
  expect("length('hello')", [5]);
  expect('numel(zeros(3, 4))', [12]);
  expect('x = rand; x', [0.8147236863931789], 'x', 1e-15);
  expect('rng(1); rand', [0.417022004702574], 'ans', 1e-12);
  expect('isempty([])', [1]);
  expect('any([0 0 1])', [1]);
  expect('all([1 1 0])', [0]);
  expect('find([0 3 0 5])', [2, 4]);
  expect('fliplr([1 2 3])', [3, 2, 1]);
  expect('y = 2*(1 + 2)', [6], 'y');
  expect('function y = sq(x)\n y = x.^2;\nend', []);
  expect('r = sq(3);\nfunction y = sq(x)\n  y = x.^2;\nend', [9], 'r');
  expect('[a, b] = two();\nfunction [p, q] = two()\n  p = 1; q = 2;\nend', [2], 'b');
  expect('n = numel(1:0)', [0], 'n');
  expect('x = 3; x(2) = 4', [3, 4], 'x');
  expect('a.b.c = 5; a.b.c', [5]);
  expect("c = {}; c{3} = 'x'; numel(c)", [3]);
  expect('v = arrayfun(@(k) k^2, 1:4)', [1, 4, 9, 16], 'v');
  expect('integral(@(t) exp(-t), 0, Inf)', [1], 'ans', 1e-8);
  expect('fzero(@(x) x.^2 - 2, 1)', [Math.SQRT2], 'ans', 1e-9);

  // errors print MATLAB's messages, with a tip where it helps
  const errs: [string, RegExp][] = [
    ['t = 0:0.1:1; y = t^2;', /^Error using \^\nIncorrect dimensions for raising a matrix to a power/],
    ['[1 2]*[3 4]', /^Error using \*\nIncorrect dimensions for matrix multiplication/],
    ['[1 2 3] + [1 2]', /^Arrays have incompatible sizes for this operation\./],
    ['x = [1 2 3]; x(5)', /Index exceeds the number of array elements\. Index must not exceed 3\./],
    ['x = [1 2 3]; x(0)', /Array indices must be positive integers or logical values\./],
    ['y = foo(3)', /Unrecognized function or variable 'foo'\./],
    ['x = 2t', /Invalid expression\. Check for missing multiplication operator/],
    ['x = (1 + 2', /a '\(' is never closed/],
    ['x = [1 2; 3]', /Dimensions of arrays being concatenated are not consistent\./],
    ['plot([1 2 3], [1 2])', /Vectors must be the same length\./],
    ['if 1\n x = 2;', /At least one END is missing/],
    ['while true, end', /Execution stopped/],
  ];
  for (const [src, re] of errs) {
    const ip = createSession();
    const e = ip.run(src, { timeLimitMs: 300 });
    const text = ip.out.filter((c) => c.kind === 'err').map((c) => c.text).join('');
    ok(!!e && re.test(text), `error for ${JSON.stringify(src)}: got ${JSON.stringify(text)}`);
  }
  {
    const ip = createSession();
    ip.run('y = heavyside(2)');
    ok(ip.out.some((c) => c.kind === 'hint' && /heaviside/.test(c.text)), 'misspelt function names get a "Did you mean" tip');
  }

  // ---- control: models print as MATLAB prints them ----
  const tfDisp: [string, string][] = [
    ["s = tf('s');\nG = 10/(s^2 + 2*s + 10)", 'G =\n \n        10\n  --------------\n  s^2 + 2 s + 10\n \nContinuous-time transfer function.\n\n'],
    ['H = tf([1 2], [1 3 2])', 'H =\n \n      s + 2\n  -------------\n  s^2 + 3 s + 2\n \nContinuous-time transfer function.\n\n'],
    ['Z = zpk([-1], [-2 -3], 5)', 'Z =\n \n    5 (s+1)\n  -----------\n  (s+2) (s+3)\n \nContinuous-time zero/pole/gain model.\n\n'],
    ['K = tf(5)', 'K =\n \n  5\n \nStatic gain.\n\n'],
    ['D = c2d(tf(1, [1 1]), 0.1)', 'D =\n \n   0.09516\n  ----------\n  z - 0.9048\n \nSample time: 0.1 seconds\nDiscrete-time transfer function.\n\n'],
    ['Q = zpk([], [-1+2i -1-2i], 3)', 'Q =\n \n        3\n  --------------\n  (s^2 + 2s + 5)\n \nContinuous-time zero/pole/gain model.\n\n'],
  ];
  for (const [src, want] of tfDisp) {
    const { out, err } = run(src);
    const shown = out.slice(out.lastIndexOf(src.split('\n').pop()!.split(' =')[0] + ' ='));
    ok(!err && shown === want, `model display of ${JSON.stringify(src)}: got ${JSON.stringify(shown || err)}`);
  }
  expect("s = tf('s'); T = feedback(10/(s^2 + 2*s + 10), 1); [n, d] = tfdata(T, 'v'); d", [1, 2, 20], 'd');
  expect("s = tf('s'); G = (s + 1)/(s*(s + 2)); [n, d] = tfdata(G*G, 'v'); d", [1, 4, 4, 0, 0], 'd');
  expect("G = tf(1, [1 3 2]) + tf(1, [1 3 2]); [n, d] = tfdata(G, 'v'); n", [0, 0, 2], 'n');
  expect('dcgain(tf([1 3], [1 4 3]))', [1]);
  expect('real(pole(tf(1, [1 2 5])))', [-1, -1]);
  expect('isstable(tf(1, [1 -1]))', [0]);
  {
    // stepinfo on MATLAB's own documentation example (MATLAB measures on samples; these are exact)
    const { ip } = run('S = stepinfo(tf([1 5 5], [1 1.65 5 6.5 2]));');
    const S = ip.getVar('S');
    const f = (k: string) => (S && S.k === 'struct' ? num(S.f.get(k))[0] : NaN);
    ok(close(f('RiseTime'), 3.8456, 2e-3), `stepinfo RiseTime ${f('RiseTime')} ≈ 3.8456`);
    ok(close(f('SettlingTime'), 27.9762, 1e-3), `stepinfo SettlingTime ${f('SettlingTime')} ≈ 27.9762`);
    ok(close(f('Overshoot'), 7.4915, 5e-3), `stepinfo Overshoot ${f('Overshoot')} ≈ 7.4915`);
    ok(close(f('Peak'), 2.6873, 5e-4) && close(f('PeakTime'), 8.0530, 5e-3), `stepinfo Peak ${f('Peak')} at ${f('PeakTime')}`);
    ok(f('Undershoot') === 0 && close(f('SettlingMin'), 2.0689, 1e-3) && close(f('SettlingMax'), 2.6873, 5e-4), 'stepinfo SettlingMin/Max and Undershoot');
    // a standard second-order system: zeta = 0.5, wn = 2 → overshoot e^(-pi zeta/sqrt(1-zeta^2)) = 16.30 %
    const r2 = run('S = stepinfo(tf(4, [1 2 4]));').ip.getVar('S');
    const os = r2 && r2.k === 'struct' ? num(r2.f.get('Overshoot'))[0] : NaN, tp = r2 && r2.k === 'struct' ? num(r2.f.get('PeakTime'))[0] : NaN;
    ok(close(os, 100 * Math.exp((-Math.PI * 0.5) / Math.sqrt(0.75)), 1e-6) && close(tp, Math.PI / Math.sqrt(3), 1e-6), `second-order overshoot ${os} and peak time ${tp}`);
  }
  {
    // margins of K/(s(s+1)(s+2)) with K = 1: Gm = 6 at sqrt(2) rad/s
    const r = run('[Gm, Pm, Wcg, Wcp] = margin(tf(1, [1 3 2 0]));');
    const g = (n: string) => num(r.ip.getVar(n))[0];
    ok(close(g('Gm'), 6, 1e-6) && close(g('Wcg'), Math.SQRT2, 1e-6), `margin Gm ${g('Gm')} at ${g('Wcg')}`);
    ok(close(g('Pm'), 53.4108, 1e-5) && close(g('Wcp'), Math.sqrt(0.198691), 1e-4), `margin Pm ${g('Pm')} at ${g('Wcp')}`);
  }
  {
    // the step response settles to the DC gain, and impulse is the derivative of step
    const r = run('[y, t] = step(tf(2, [1 3 2])); [h, t2] = impulse(tf(2, [1 3 2]));');
    const y = num(r.ip.getVar('y')), t = num(r.ip.getVar('t')), h = num(r.ip.getVar('h'));
    ok(close(y[y.length - 1], 1, 1e-2) && y[0] === 0, 'step settles at the DC gain');
    const exact = (x: number) => 1 - 2 * Math.exp(-x) + Math.exp(-2 * x);
    ok(t.every((x, k) => close(y[k], exact(x), 1e-9, 1e-12)), 'step response is exact at the samples');
    ok(t.every((x, k) => close(h[k], 2 * Math.exp(-x) - 2 * Math.exp(-2 * x), 1e-9, 1e-12)), 'impulse response is exact at the samples');
  }
  {
    // root locus: every point is a closed-loop root for its gain
    const r = run('[R, K] = rlocus(tf([1 2], [1 4 3 0]));');
    const R = r.ip.getVar('R'), K = num(r.ip.getVar('K'));
    let worst = 0;
    if (R && R.k === 'mat') {
      for (let j = 0; j < R.c; j += 7) for (let i = 0; i < R.r; i++) {
        const re = R.re[i + j * R.r], im = R.im ? R.im[i + j * R.r] : 0;
        if (!Number.isFinite(re)) continue;
        // s^3 + 4 s^2 + 3 s + K (s + 2)
        const s2r = re * re - im * im, s2i = 2 * re * im;
        const s3r = s2r * re - s2i * im, s3i = s2r * im + s2i * re;
        const pr = s3r + 4 * s2r + 3 * re + K[j] * (re + 2), pi = s3i + 4 * s2i + 3 * im + K[j] * im;
        worst = Math.max(worst, Math.hypot(pr, pi) / (1 + K[j] + Math.hypot(re, im) ** 3));
      }
    }
    ok(K.length > 100 && worst < 1e-8, `root locus points solve the characteristic equation (worst ${worst})`);
  }
  expect("[A, B, C, D] = tf2ss([1 2], [1 3 2]); A", [-3, 1, -2, 0], 'A');
  expect("[n, d] = ss2tf([0 1; -2 -3], [0; 1], [1 0], 0); d", [1, 3, 2], 'd', 1e-12);
  expect("Gd = c2d(tf(1, [1 0]), 0.5); [n, d] = tfdata(Gd, 'v'); n", [0, 0.5], 'n', 1e-12);

  // ---- signals ----
  expect('conv([1 2 3], [1 1])', [1, 3, 5, 3]);
  expect('[q, r] = deconv([1 5 6], [1 2]); q', [1, 3], 'q');
  expect('[r, p, k] = residue([-4 8], [1 6 8]); r', [-12, 8], 'r', 1e-12);
  expect('[r, p, k] = residue([-4 8], [1 6 8]); p', [-4, -2], 'p', 1e-12);
  expect('[r, p, k] = residue([1 0 0], [1 2 1]); r', [-2, 1], 'r', 1e-9);
  expect('[r, p] = residuez(1, [1 -1.5 0.5]); r', [2, -1], 'r', 1e-9);
  expect('filter(1, [1 -0.5], [1 0 0 0])', [1, 0.5, 0.25, 0.125]);
  expect('y = filter([1 1], 1, [1 2 3])', [1, 3, 5], 'y');
  expect('h = impz(1, [1 -0.9], 3);', [1, 0.9, 0.81], 'h', 1e-12);
  expect('heaviside([-1 0 2])', [0, 0.5, 1]);
  expect('rectpuls([-1 -0.5 0 0.49 0.5])', [0, 1, 1, 1, 0]);
  expect('tripuls([-0.5 -0.25 0 0.25])', [0, 0.5, 1, 0.5]);
  expect('sinc([0 0.5 1])', [1, 2 / Math.PI, 0], 'ans', 1e-12);
  expect('square([0 1 4])', [1, 1, -1]);
  expect('fftshift([1 2 3 4 5])', [4, 5, 1, 2, 3]);
  expect('real(ifft(fft([1 2 3 4 5 6 7])))', [1, 2, 3, 4, 5, 6, 7], 'ans', 1e-12);
  {
    // FFT against a direct DFT, power-of-two and other lengths
    for (const n of [8, 7, 12, 1100]) {
      const x = Array.from({ length: n }, (_, k) => Math.sin(1.3 * k) + 0.25 * k);
      const r = run(`X = fft([${x.join(' ')}]);`);
      const X = r.ip.getVar('X');
      let worst = 0;
      for (let k = 0; k < n; k += Math.max(1, Math.floor(n / 50))) {
        let sr = 0, si = 0;
        for (let j = 0; j < n; j++) { sr += x[j] * Math.cos((-2 * Math.PI * j * k) / n); si += x[j] * Math.sin((-2 * Math.PI * j * k) / n); }
        if (X && X.k === 'mat') worst = Math.max(worst, Math.hypot(X.re[k] - sr, (X.im ? X.im[k] : 0) - si) / (1 + Math.hypot(sr, si)));
      }
      ok(worst < 1e-9, `fft of length ${n} matches the DFT sum (worst ${worst})`);
    }
  }
  {
    const r = run('X = fft([1 2 3 4])');
    ok(r.out.includes('  10.0000 + 0.0000i  -2.0000 + 2.0000i  -2.0000 + 0.0000i  -2.0000 - 2.0000i'), `fft display: ${JSON.stringify(r.out)}`);
  }

  // ---- symbolic transforms print what MATLAB prints ----
  const symCases: [string, string][] = [
    ['laplace(exp(-2*t)*cos(3*t))', '(s + 2)/((s + 2)^2 + 9)'],
    ['laplace(t*exp(-t))', '1/(s + 1)^2'],
    ['laplace(sin(3*t))', '3/(s^2 + 9)'],
    ['laplace(heaviside(t - 2))', 'exp(-2*s)/s'],
    ['laplace(t*cos(3*t))', '(2*s^2)/(s^2 + 9)^2 - 1/(s^2 + 9)'],
    ['laplace(dirac(t))', '1'],
    ['laplace(exp(-t) - exp(-2*t))', '1/(s + 1) - 1/(s + 2)'],
    ['laplace(t^2)', '2/s^3'],
    ['laplace(2*exp(-3*t)*sin(4*t) + 5)', '8/((s + 3)^2 + 16) + 5/s'],
    ['laplace((t - 1)*heaviside(t - 1))', 'exp(-s)/s^2'],
    ['ilaplace(1/(s^2 + 3*s + 2))', 'exp(-t) - exp(-2*t)'],
    ['ilaplace((s + 2)/((s + 2)^2 + 9))', 'exp(-2*t)*cos(3*t)'],
    ['ilaplace(1/(s^2 + 2*s + 5))', '(exp(-t)*sin(2*t))/2'],
    ['ilaplace(1/(s*(s + 1)^2))', '1 - t*exp(-t) - exp(-t)'],
    ['ilaplace(10/(s*(s^2 + 2*s + 10)))', '1 - exp(-t)*(cos(3*t) + sin(3*t)/3)'],
    ['ilaplace(exp(-2*s)/s)', 'heaviside(t - 2)'],
    ['ilaplace(1/(s^2 + s + 1))', '(2*3^(1/2)*exp(-t/2)*sin((3^(1/2)*t)/2))/3'],
    ['ilaplace(1/s^3)', 't^2/2'],
    ['ztrans(0.5^n)', 'z/(z - 1/2)'],
    ['ztrans(n)', 'z/(z - 1)^2'],
    ['ztrans(n*2^n)', '(2*z)/(z - 2)^2'],
    ['iztrans(z/(z - 1/2))', '(1/2)^n'],
    ['iztrans(z/((z - 1)*(z - 2)))', '2^n - 1'],
    ['diff(t^3*exp(-t))', '3*t^2*exp(-t) - t^3*exp(-t)'],
    ['int(exp(-2*t), t, 0, Inf)', '1/2'],
    ['int(t*exp(-t), t)', '-exp(-t)*(t + 1)'],
    ['subs(exp(-2*t)*cos(3*t), t, 1)', 'exp(-2)*cos(3)'],
    ['partfrac((s + 3)/(s^2 + 3*s + 2))', '2/(s + 1) - 1/(s + 2)'],
    ['simplify((s^2 - 1)/(s + 1))', 's - 1'],
    ['expand((s + 1)^3)', 's^3 + 3*s^2 + 3*s + 1'],
    ['fourier(exp(-2*t)*heaviside(t))', '1/(w*1i + 2)'],
  ];
  for (const [src, want] of symCases) {
    const { out, err } = run(`syms t s n z w\nans = ${src}`);
    const got = out.trim().split('\n').filter((l) => l.trim() && !/^ans =$/.test(l.trim())).pop()?.trim() ?? '';
    ok(!err && got === want, `${src} = ${want}: got ${JSON.stringify(got || err)}`);
  }
  {
    // ilaplace undoes laplace at sample times
    const r = run("syms t\nf = exp(-t)*sin(2*t) + 3*t*exp(-2*t) + 4;\nF = laplace(f);\ng = ilaplace(F);\ntt = 0:0.37:4;\na = subs(f, t, tt);\nb = subs(g, t, tt);");
    ok(!r.err && allClose(num(r.ip.getVar('a')), num(r.ip.getVar('b')), 1e-9, 1e-12), `ilaplace(laplace(f)) = f ${r.err}`);
    const m = run("syms t\nf = exp(-2*t)*cos(3*t);\nh = matlabFunction(f);\nv = h([0 1 2]);");
    ok(!m.err && allClose(num(m.ip.getVar('v')), [0, 1, 2].map((x) => Math.exp(-2 * x) * Math.cos(3 * x)), 1e-12), `matlabFunction evaluates ${m.err}`);
  }

  // ---- figures ----
  {
    const r = run("t = 0:0.01:1;\nplot(t, sin(2*pi*t), 'r--', 'LineWidth', 2)\nhold on\nplot(t, cos(2*pi*t))\ntitle('Two waves'); xlabel('t'); grid on; legend('sin', 'cos')");
    const ax = r.ip.plot.figures[0]?.axes[0];
    ok(!!ax && ax.series.length === 2 && ax.series[0].color === '#FF0000' && ax.series[0].lineStyle === '--' && ax.series[0].lineWidth === 2, 'plot reads a line spec and properties');
    ok(!!ax && ax.series[1].color === '#0072BD' && ax.gridOn && ax.title[0] === 'Two waves' && ax.legend.on && ax.legend.labels?.join() === 'sin,cos', 'hold on, grid, title and legend');
    const r2 = run('plot(1:3); title(\'a\'); grid on; plot(1:4)');
    const a2 = r2.ip.plot.figures[0].axes[0];
    ok(a2.series.length === 1 && !a2.title.length && !a2.gridOn, 'a new plot without hold on replaces the old one, as in MATLAB');
    const r3 = run('subplot(2,1,1); plot(1:3); subplot(2,1,2); stem(1:3); figure; fplot(@(t) t.^2, [0 2])');
    ok(r3.ip.plot.figures.length === 2 && r3.ip.plot.figures[0].axes.length === 2 && r3.ip.plot.figures[0].axes[1].series[0].type === 'stem', 'subplot, stem and figure');
    const fp = r3.ip.plot.figures[1].axes[0].series[0];
    ok(fp.x[0] === 0 && fp.x[fp.x.length - 1] === 2 && fp.x.length >= 800, 'fplot samples the interval finely');
    const r4 = run('bode(tf(10, [1 2 10])); grid on');
    const kinds = r4.ip.plot.figures[0].axes.map((a) => a.kind).join();
    ok(kinds === 'bode-mag,bode-phase' && r4.ip.plot.figures[0].axes.every((a) => a.gridOn), 'bode draws magnitude and phase, and grid on reaches both');
    const r5 = run('step(tf(1, [1 2 5]))');
    const a5 = r5.ip.plot.figures[0].axes[0];
    ok(a5.kind === 'step' && a5.title[0] === 'Step Response' && a5.xlabel === 'Time (seconds)' && a5.ylabel === 'Amplitude' && a5.xlim![0] === 0, 'step plot labels');
    ok(!!a5.stepMarks?.[0]?.peak && !!a5.stepMarks[0].settle, 'step plot carries its characteristics');
    const r6 = run("plot(@(t) t)");
    ok(/numeric, not a function handle/.test(r6.err), 'plotting a function handle explains fplot');
  }

  // ---- every lesson example runs, and the ones that plot open a figure ----
  for (const ex of [...SIGNAL_EXAMPLES, ...CONTROL_EXAMPLES]) {
    const ip = createSession();
    const e = ip.run(ex.code, { timeLimitMs: 20000 });
    const text = ip.out.map((c) => c.text).join('');
    const plots = /\b(plot|stem|fplot|step|impulse|bode|margin|rlocus|pzmap|nyquist|zplane|freqz|lsim)\s*\(/.test(ex.code);
    ok(!e, `example ${ex.id} runs without errors: ${text.slice(0, 300)}`);
    ok(!plots || ip.plot.figures.length > 0, `example ${ex.id} opens a figure`);
    ok(!ip.out.some((c) => c.kind === 'warn'), `example ${ex.id} prints no warnings: ${text.slice(0, 200)}`);
  }
  ok(new Set([...SIGNAL_EXAMPLES, ...CONTROL_EXAMPLES].map((e) => e.id)).size === SIGNAL_EXAMPLES.length + CONTROL_EXAMPLES.length, 'example ids are unique');
  {
    const r = run(CONTROL_EXAMPLES.find((e) => e.id === 'ctl-mason')!.code);
    const T = r.ip.getVar('T'), Tm = r.ip.getVar('Tm');
    ok(T?.k === 'lti' && Tm?.k === 'lti' && allClose(Tm.den.map((x) => x / Tm.den[0]), [1, 3.5, 12.5], 1e-6) && allClose(T.den, [1, 3.5, 12.5], 1e-9), `Mason's rule and block reduction agree: ${T?.k === 'lti' ? T.den : ''} / ${Tm?.k === 'lti' ? Tm.den : ''}`);
    const c = run(CONTROL_EXAMPLES.find((e) => e.id === 'ctl-constants')!.code);
    ok(close(num(c.ip.getVar('Kv'))[0], 2.5, 1e-9) && num(c.ip.getVar('Kp'))[0] === Infinity && close(num(c.ip.getVar('Ka'))[0], 0, 0, 1e-9), 'error constants Kp, Kv, Ka');
    const sse = run(CONTROL_EXAMPLES.find((e) => e.id === 'ctl-sse')!.code);
    ok(close(num(sse.ip.getVar('e_final'))[0], 0.2, 1e-3), `ramp error 1/Kv = 0.2: ${num(sse.ip.getVar('e_final'))}`);
    const en = run(SIGNAL_EXAMPLES.find((e) => e.id === 'sig-energy')!.code);
    ok(close(num(en.ip.getVar('E_numeric'))[0], 0.25, 1e-4) && close(num(en.ip.getVar('P'))[0], 4.5, 1e-3) && en.out.includes('E_exact =\n \n1/4'), 'energy and power example values');
    const iz = run(SIGNAL_EXAMPLES.find((e) => e.id === 'sig-iztrans')!.code);
    ok(iz.out.includes('x =\n \n2 - (1/2)^n'), `iztrans example prints 2 - (1/2)^n: ${iz.out.slice(-200)}`);
  }

  // ---- the function list on the page names only things the lab defines ----
  for (const g of REFERENCE) for (const n of g.names) ok(registry.has(n) || KEYWORDS.has(n), `reference lists ${n}, which exists`);

  // ---- quick boxes ----
  eq(explicitTimes('2t + 3exp(-t)', ['t']).code, '2*t + 3*exp(-t)', 'explicit times for 2t and 3exp');
  eq(explicitTimes('(s+1)(s+2)', ['s']).code, '(s+1)*(s+2)', 'explicit times between brackets');
  eq(explicitTimes('s(s+2)', ['s']).code, 's*(s+2)', 's(s+2) is a product when s is the variable');
  eq(explicitTimes('u(t-1) + 1e-3t + 2i', ['t']).code, 'u(t-1) + 1e-3*t + 2i', 'calls, exponents and imaginary units are kept');
  eq(vectorize('exp(-2*t)*cos(t)/t^2'), 'exp(-2.*t).*cos(t)./t.^2', 'vectorize');
  eq(vectorize('a.*b'), 'a.*b', 'vectorize leaves dotted operators');
  const tf1 = tidyFunction('e^(-2t)u(t)', 't', false);
  eq(tf1.expr, 'exp(-2.*t).*u(t)', 'textbook input becomes MATLAB');
  ok(tf1.helpers.length === 1 && tf1.notes.some((n) => n.includes('exp(x)')), 'textbook input explains exp and defines u');
  eq(tidyFunction('x[n] = 0.5^n u[n-1]', 'n', true).expr, '0.5.^n.*u(n-1)', 'brackets become parentheses in discrete time');
  {
    const b = buildSignalCode('ct', ['exp(-t).*u(t)', 'cos(2*pi*t)'], -1, 3);
    const r = run(b.code);
    ok(!b.error && !r.err && r.ip.plot.figures[0].axes[0].series.length === 2 && r.ip.plot.figures[0].axes[0].legend.on, `signal quick box code runs: ${r.err}`);
    const d = buildSignalCode('dt', ['0.8.^n.*u(n)'], -5, 20);
    const rd = run(d.code);
    ok(!rd.err && rd.ip.plot.figures[0].axes[0].series[0].type === 'stem' && rd.ip.plot.figures[0].axes[0].series[0].x.length === 26, 'discrete quick box stems 26 samples');
    ok(!!buildSignalCode('dt', ['exp(-t)'], 0, 5).error, 'discrete box asks for n');
    for (const plot of ['step', 'cl', 'impulse', 'bode', 'margin', 'rlocus', 'nyquist', 'pzmap'] as const) {
      const c = buildControlCode('expr', '10/(s(s+2))', '', '', plot, true);
      const rc = run(c.code);
      ok(!c.error && !rc.err && rc.ip.plot.figures.length === 1, `control quick box ${plot} runs: ${rc.err}`);
    }
    const nd = buildControlCode('nd', '', '[4]', '[1 1.2 4]', 'step', false);
    ok(!run(nd.code).err, 'control quick box with num/den');
  }

  // ---- figure layout helpers ----
  eq(niceRange(-0.37, 1, 8), { lo: -0.4, hi: 1 }, 'automatic limits round out to ticks');
  eq(linearTicks({ lo: 0, hi: 1 }, 5).labels, ['0', '0.2', '0.4', '0.6', '0.8', '1'], 'tick labels drop trailing zeros');
  eq(linearTicks({ lo: 0, hi: 50000 }, 5).exponent, 4, 'large ticks share a ×10^4 factor');
  eq(texParts('e^{-2t}u(t)').map((p) => [p.text, p.shift]), [['e', 0], ['-2t', 1], ['u(t)', 0]], 'TeX superscript');
  eq(texParts('\\omega_n').map((p) => p.text), ['ω', 'n'], 'TeX Greek letter and subscript');
}

function eq(a: unknown, b: unknown, msg: string) {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  okRef(A === B, `${msg}: got ${A}, want ${B}`);
}
let okRef: Ok = () => {};
export function bindOk(f: Ok) { okRef = f; }
