// The distributions that appear in the STAT 392 slides and tutorial sheets, as data: widgets draw
// them by name, lessons point at them with "@widget pmf | ex1b", and the tests recompute the answers.
import { pmf, Pmf, Pdf, comb } from './prob';

export interface PmfPreset { label: string; tex: string; d: Pmf; note?: string; from?: string; infinite?: boolean }
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const fromF = (xs: number[], f: (x: number) => number) => pmf(xs.map((x) => [x, f(x)]));

export const PMFS: Record<string, PmfPreset> = {
  digits: { label: 'Uniform digit 0–9', tex: 'P(X=x)=\\tfrac1{10},\\; x=0,1,\\dots,9', d: fromF(range(0, 9), () => 0.1), from: 'Discrete distributions slides · Discrete uniform example' },
  bern: { label: 'Bernoulli die: W = 1 if a 2', tex: 'P(W=1)=\\tfrac16,\\;P(W=0)=\\tfrac56', d: pmf([[0, 5 / 6], [1, 1 / 6]]), from: 'Discrete distributions slides · Bernoulli example' },
  defects: { label: 'Defective components', tex: 'X = 0, 1, 2', d: pmf([[0, 0.25], [1, 0.5], [2, 0.25]]), from: 'Slides · the opening example' },
  ex1a: { label: 'Example 1(a)', tex: 'f(x)=\\tfrac12(x-2),\\; x=1,2,3,4', d: fromF(range(1, 4), (x) => (x - 2) / 2), from: 'Slides · Example 1(a)' },
  ex1b: { label: 'Example 1(b)', tex: 'g(x)=\\tfrac{x+1}{10},\\; x=0,1,2,3', d: fromF(range(0, 3), (x) => (x + 1) / 10), from: 'Slides · Example 1(b)' },
  ex1c: { label: 'Example 1(c)', tex: 'h(t)=\\tfrac{t^2}{20},\\; t=1,2,3,4', d: fromF(range(1, 4), (t) => (t * t) / 20), from: 'Slides · Example 1(c)' },
  ex2: { label: 'Example 2 (k = 1/8)', tex: 'P(Y=y):\\ \\tfrac14,\\ k,\\ \\tfrac12,\\ \\tfrac18', d: pmf([[1, 0.25], [2, 0.125], [3, 0.5], [4, 0.125]]), from: 'Slides · Example 2' },
  try1a: { label: 'Try 1 · 1(a)', tex: 'f(t)=1-t,\\; t=0,\\tfrac12,\\tfrac23', d: fromF([0, 0.5, 2 / 3], (t) => 1 - t), from: 'Slides · Try 1' },
  try1b: { label: 'Try 1 · 1(b)', tex: 'g(x)=(\\tfrac12)^x,\\; x=1,2,\\dots', d: fromF(range(1, 14), (x) => 0.5 ** x), infinite: true, from: 'Slides · Try 1' },
  try1z: { label: 'Try 1 · 2 (λ = 2/3)', tex: 'f(z)=\\tfrac23(\\tfrac13)^{z-1},\\; z=1,2,\\dots', d: fromF(range(1, 10), (z) => (2 / 3) * (1 / 3) ** (z - 1)), infinite: true, from: 'Slides · Try 1 · Tutorial 2 PMF Q9' },
  t2p2: { label: 'Tutorial 2 · PMF Q2 (c = 1/10)', tex: 'f(x)=c(x+1),\\; x=0,1,2,3', d: fromF(range(0, 3), (x) => (x + 1) / 10), from: 'Tutorial Set 2 · PMF Q2' },
  t2p3a: { label: 'Tutorial 2 · Q3(a)', tex: 'f(x)=\\tfrac12(x-1),\\; x=0,1,2,3', d: fromF(range(0, 3), (x) => (x - 1) / 2), from: 'Tutorial Set 2 · PMF Q3' },
  t2p3b: { label: 'Tutorial 2 · Q3(b)', tex: 'g(x)=\\tfrac{x}{10},\\; x=1,2,3,4', d: fromF(range(1, 4), (x) => x / 10), from: 'Tutorial Set 2 · PMF Q3' },
  t2p3c: { label: 'Tutorial 2 · Q3(c)', tex: 'h(x)=\\tfrac{x^2}{6},\\; x=-1,0,1,2', d: fromF([-1, 0, 1, 2], (x) => (x * x) / 6), from: 'Tutorial Set 2 · PMF Q3' },
  t2p4: { label: 'Tutorial 2 · Q4', tex: 'f(-2)=\\tfrac1{10},\\ f(0)=\\tfrac2{10},\\ f(4)=\\tfrac4{10},\\ f(11)=\\tfrac3{10}', d: pmf([[-2, 0.1], [0, 0.2], [4, 0.4], [11, 0.3]]), from: 'Tutorial Set 2 · PMF Q4' },
  t2p5a: { label: 'Tutorial 2 · Q5(a)', tex: 'f(x)=\\tfrac14,\\; x=-3,0,1,4', d: fromF([-3, 0, 1, 4], () => 0.25), from: 'Tutorial Set 2 · PMF Q5' },
  t2p5b: { label: 'Tutorial 2 · Q5(b)', tex: 'f(x)=\\tfrac1x,\\; x=1,2,3,4', d: fromF(range(1, 4), (x) => 1 / x), from: 'Tutorial Set 2 · PMF Q5' },
  t2p5c: { label: 'Tutorial 2 · Q5(c)', tex: 'f(x)=1-x,\\; x=0,\\tfrac12,\\tfrac32', d: fromF([0, 0.5, 1.5], (x) => 1 - x), from: 'Tutorial Set 2 · PMF Q5' },
  t2p5d: { label: 'Tutorial 2 · Q5(d)', tex: 'f(x)=(\\tfrac12)^x,\\; x=1,2,3,\\dots', d: fromF(range(1, 14), (x) => 0.5 ** x), infinite: true, from: 'Tutorial Set 2 · PMF Q5' },
  dice: { label: 'Sum of two dice', tex: 'f(x)=\\tfrac{6-|x-7|}{36},\\; x=2,\\dots,12', d: fromF(range(2, 12), (x) => (6 - Math.abs(x - 7)) / 36), from: 'Tutorial Set 2 · PMF Q6' },
  t2p7: { label: 'Tutorial 2 · Q7', tex: 'x = 0,\\ 1.5,\\ 2,\\ 3', d: pmf([[0, 1 / 3], [1.5, 1 / 3], [2, 1 / 6], [3, 1 / 6]]), from: 'Tutorial Set 2 · PMF Q7' },
  t2p8a: { label: 'Tutorial 2 · Q8(a) (c = 1/30)', tex: 'f(x)=c(x^2+4),\\; x=0,1,2,3', d: fromF(range(0, 3), (x) => (x * x + 4) / 30), from: 'Tutorial Set 2 · PMF Q8' },
  t2p8b: { label: 'Tutorial 2 · Q8(b) (c = 1/10)', tex: 'f(x)=c\\binom2x\\binom3{3-x},\\; x=0,1,2', d: fromF(range(0, 2), (x) => (comb(2, x) * comb(3, 3 - x)) / 10), from: 'Tutorial Set 2 · PMF Q8' },
  ex5: { label: 'Example 5 · Tutorial 3 Q1', tex: 'f(1)=\\tfrac14,\\ f(2)=\\tfrac12,\\ f(5)=\\tfrac14', d: pmf([[1, 0.25], [2, 0.5], [5, 0.25]]), from: 'Slides · Example 5 · Tutorial 3 CDF Q1' },
  ex6: { label: 'Example 6', tex: 'F \\text{ jumps at } -2,\\ 0,\\ 2', d: pmf([[-2, 0.2], [0, 0.5], [2, 0.3]]), from: 'Slides · Example 6' },
  try3: { label: 'Try 3 as printed', tex: 'f(-5)=0.3,\\ f(-1)=0.1,\\ f(0)=0.1,\\ f(7)=0.4', d: pmf([[-5, 0.3], [-1, 0.1], [0, 0.1], [7, 0.4]]), note: 'adds to 0.9', from: 'Slides · Try 3' },
  t3c4: { label: 'Tutorial 3 · Q4 (f(0) = 0.2)', tex: 'f(-5)=0.3,\\ f(-1)=0.1,\\ f(0)=0.2,\\ f(7)=0.4', d: pmf([[-5, 0.3], [-1, 0.1], [0, 0.2], [7, 0.4]]), from: 'Tutorial Set 3 · CDF Q4' },
  t3c2: { label: 'Tutorial 3 · Q2', tex: 'F \\text{ jumps at } -3,\\ 6,\\ 10', d: pmf([[-3, 1 / 6], [6, 1 / 3], [10, 1 / 2]]), from: 'Tutorial Set 3 · CDF Q2' },
  t3c3: { label: 'Tutorial 3 · Q3', tex: 'F \\text{ jumps at } 1,\\ 3,\\ 5,\\ 5.5', d: pmf([[1, 0.1], [3, 0.3], [5, 0.5], [5.5, 0.1]]), from: 'Tutorial Set 3 · CDF Q3' },
  ex9: { label: 'Examples 9 and 11', tex: 'x=-3,0,8:\\ \\tfrac19,\\tfrac29,\\tfrac69', d: pmf([[-3, 1 / 9], [0, 2 / 9], [8, 6 / 9]]), from: 'Slides · Examples 9 and 11' },
  try4: { label: 'Try 4 · 1', tex: 'y=1,4,9:\\ 0.1,\\ 0.4,\\ 0.5', d: pmf([[1, 0.1], [4, 0.4], [9, 0.5]]), from: 'Slides · Try 4' },
  try5: { label: 'Try 5 · Tutorial 3 M&V Q7', tex: 'y=-3,6,9:\\ \\tfrac16,\\tfrac12,\\tfrac13', d: pmf([[-3, 1 / 6], [6, 1 / 2], [9, 1 / 3]]), from: 'Slides · Try 5 · Tutorial 3 Mean & Variance Q7' },
  t3m2a: { label: 'Tutorial 3 · M&V Q2(a)', tex: 'f(3)=f(5)=\\tfrac12', d: pmf([[3, 0.5], [5, 0.5]]), from: 'Tutorial Set 3 · Mean & Variance Q2' },
  try6a: { label: 'Try 6 · 1', tex: 'f(y)=\\tfrac15(y-3)^2,\\; y=3,4,5', d: fromF([3, 4, 5], (y) => ((y - 3) ** 2) / 5), from: 'Slides · Try 6' },
};

export interface PdfPreset extends Pdf {
  label: string; tex: string; xr: [number, number]; yr: [number, number];
  /** a default interval to shade */
  a: number; b: number; from?: string;
  /** an exact CDF, when the lesson gives one, for the CDF lab */
  F?: (x: number) => number; Ftex?: string;
  /** places where the formula changes, drawn as faint guides */
  kinks?: number[];
}
const P = (o: PdfPreset) => o;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const PDFS: Record<string, PdfPreset> = {
  ex3: P({ label: 'Example 3: mail-order replies', tex: 'f(y)=\\tfrac19y^2,\\;0<y<3', f: (y) => (y > 0 && y < 3 ? (y * y) / 9 : 0), lo: 0, hi: 3, xr: [-0.5, 3.5], yr: [0, 1.15], a: 1, b: 3, F: (y) => clamp01(y ** 3 / 27), Ftex: 'F(y)=\\tfrac{y^3}{27}', from: 'Slides · Example 3' }),
  ex4: P({ label: 'Example 4: c√x with c = 3/2', tex: 'f(x)=\\tfrac32\\sqrt x,\\;0<x<1', f: (x) => (x > 0 && x < 1 ? 1.5 * Math.sqrt(x) : 0), lo: 0, hi: 1, xr: [-0.2, 1.2], yr: [0, 1.7], a: 0, b: 0.25, F: (x) => clamp01(x <= 0 ? 0 : x ** 1.5), Ftex: 'F(x)=x^{3/2}', from: 'Slides · Example 4' }),
  call: P({ label: 'Phone calls (mean 10 min)', tex: 'f(y)=\\tfrac1{10}e^{-y/10},\\;y>0', f: (y) => (y > 0 ? Math.exp(-y / 10) / 10 : 0), lo: 0, hi: Infinity, tail: 160, xr: [-2, 45], yr: [0, 0.115], a: 7, b: 45, F: (y) => (y <= 0 ? 0 : 1 - Math.exp(-y / 10)), Ftex: 'F(y)=1-e^{-y/10}', from: 'Slides · Try 2 · Tutorial 2 PDF Q5' }),
  rain: P({ label: 'Daily rainfall', tex: 'f(x)=\\tfrac34(2x-x^2),\\;0<x<2', f: (x) => (x > 0 && x < 2 ? 0.75 * (2 * x - x * x) : 0), lo: 0, hi: 2, xr: [-0.3, 2.3], yr: [0, 0.9], a: 0, b: 1, F: (x) => clamp01(x <= 0 ? 0 : 0.75 * (x * x - x ** 3 / 3)), Ftex: 'F(x)=\\tfrac34\\left(x^2-\\tfrac{x^3}3\\right)', from: 'Tutorial Set 2 · PDF Q2' }),
  vee: P({ label: 'A V-shaped density', tex: 'f(x)=\\begin{cases}-4x,&-0.5<x<0\\\\4x,&0<x<0.5\\end{cases}', f: (x) => (x > -0.5 && x < 0.5 ? 4 * Math.abs(x) : 0), lo: -0.5, hi: 0.5, xr: [-0.7, 0.7], yr: [0, 2.3], a: -0.5, b: -0.3, kinks: [0], F: (x) => (x <= -0.5 ? 0 : x <= 0 ? 0.5 - 2 * x * x : x < 0.5 ? 0.5 + 2 * x * x : 1), Ftex: 'F(x)=\\tfrac12\\mp2x^2', from: 'Tutorial Set 2 · PDF Q3' }),
  valve: P({ label: 'Valve pressure', tex: 'f(x)=\\tfrac6{27}(3x-x^2),\\;0<x<3', f: (x) => (x > 0 && x < 3 ? (6 / 27) * (3 * x - x * x) : 0), lo: 0, hi: 3, xr: [-0.4, 3.4], yr: [0, 0.6], a: 0, b: 2, F: (x) => clamp01(x <= 0 ? 0 : (6 / 27) * (1.5 * x * x - x ** 3 / 3)), Ftex: 'F(x)=\\tfrac6{27}\\left(\\tfrac32x^2-\\tfrac{x^3}3\\right)', from: 'Tutorial Set 2 · PDF Q4' }),
  t2d6: P({ label: 'A ramp on (2, 5)', tex: 'f(x)=\\tfrac2{27}(1+x),\\;2<x<5', f: (x) => (x > 2 && x < 5 ? (2 / 27) * (1 + x) : 0), lo: 2, hi: 5, xr: [1.5, 5.5], yr: [0, 0.5], a: 2, b: 4, F: (x) => clamp01(x <= 2 ? 0 : (2 / 27) * (x + x * x / 2 - 4)), Ftex: 'F(x)=\\tfrac2{27}\\left(x+\\tfrac{x^2}2-4\\right)', from: 'Tutorial Set 2 · PDF Q6' }),
  mail: P({ label: 'Mail-order response rate', tex: 'f(x)=\\tfrac25(x+2),\\;0<x<1', f: (x) => (x > 0 && x < 1 ? 0.4 * (x + 2) : 0), lo: 0, hi: 1, xr: [-0.2, 1.2], yr: [0, 1.4], a: 0, b: 0.8, F: (x) => clamp01(x <= 0 ? 0 : 0.4 * (x * x / 2 + 2 * x)), Ftex: 'F(x)=\\tfrac25\\left(\\tfrac{x^2}2+2x\\right)', from: 'Tutorial Set 2 · PDF Q7' }),
  u13: P({ label: 'Uniform on (1, 3)', tex: 'f(x)=\\tfrac12,\\;1<x<3', f: (x) => (x > 1 && x < 3 ? 0.5 : 0), lo: 1, hi: 3, xr: [0.5, 3.5], yr: [0, 0.75], a: 2, b: 2.5, F: (x) => clamp01((x - 1) / 2), Ftex: 'F(x)=\\tfrac{x-1}2', from: 'Tutorial Set 2 · PDF Q8' }),
  hinge: P({ label: 'Hinge length (mm)', tex: 'f(x)=1.25,\\;74.6<x<75.4', f: (x) => (x > 74.6 && x < 75.4 ? 1.25 : 0), lo: 74.6, hi: 75.4, xr: [74.4, 75.6], yr: [0, 1.6], a: 74.7, b: 75.3, F: (x) => clamp01((x - 74.6) * 1.25), Ftex: 'F(x)=1.25(x-74.6)', from: 'Tutorial Set 2 · PDF Q9' }),
  rod: P({ label: 'Metal rod length (m)', tex: 'f(y)=2,\\;2.3<y<2.8', f: (y) => (y > 2.3 && y < 2.8 ? 2 : 0), lo: 2.3, hi: 2.8, xr: [2.15, 2.95], yr: [0, 2.6], a: 2.25, b: 2.75, F: (y) => clamp01((y - 2.3) * 2), Ftex: 'F(y)=2(y-2.3)', from: 'Tutorial Set 2 · PDF Q10' }),
  assembly: P({ label: 'Assembly time (s)', tex: 'f(x)=0.1,\\;30<x<40', f: (x) => (x > 30 && x < 40 ? 0.1 : 0), lo: 30, hi: 40, xr: [28, 42], yr: [0, 0.14], a: 35, b: 40, F: (x) => clamp01((x - 30) / 10), Ftex: 'F(x)=\\tfrac{x-30}{10}', from: 'Tutorial Set 2 · PDF Q11' }),
  u030: P({ label: 'Uniform on (0, 30)', tex: 'f(x)=\\tfrac1{30},\\;0<x<30', f: (x) => (x > 0 && x < 30 ? 1 / 30 : 0), lo: 0, hi: 30, xr: [-2, 32], yr: [0, 0.05], a: 25, b: 30, F: (x) => clamp01(x / 30), Ftex: 'F(x)=\\tfrac{x}{30}', from: 'Tutorial Set 2 · PDF Q13' }),
  twoblock: P({ label: 'Two blocks', tex: 'h(x)=\\begin{cases}\\tfrac13,&0<x<1\\\\\\tfrac23,&2<x<3\\end{cases}', f: (x) => (x > 0 && x < 1 ? 1 / 3 : x > 2 && x < 3 ? 2 / 3 : 0), lo: 0, hi: 3, xr: [-0.3, 3.3], yr: [0, 0.9], a: 0, b: 3, kinks: [1, 2], from: 'Tutorial Set 2 · PDF Q12(d)' }),
  ex7: P({ label: 'Example 7 · Tutorial 3 M&V Q5', tex: 'f(y)=\\tfrac13y^2,\\;-1<y<2', f: (y) => (y > -1 && y < 2 ? (y * y) / 3 : 0), lo: -1, hi: 2, xr: [-1.5, 2.5], yr: [0, 1.5], a: -1, b: 1, F: (y) => clamp01((y ** 3 + 1) / 9), Ftex: 'F(y)=\\tfrac{y^3+1}9', from: 'Slides · Example 7 · Tutorial 3 Mean & Variance Q5' }),
  tri: P({ label: 'Example 8: a triangle', tex: 'f(x)=\\begin{cases}x+1,&-1\\le x\\le0\\\\1-x,&0\\le x\\le1\\end{cases}', f: (x) => (x >= -1 && x <= 1 ? 1 - Math.abs(x) : 0), lo: -1, hi: 1, xr: [-1.4, 1.4], yr: [0, 1.15], a: -0.5, b: 0.5, kinks: [0], F: (x) => (x <= -1 ? 0 : x <= 0 ? 0.5 * (x + 1) ** 2 : x < 1 ? 1 - 0.5 * (1 - x) ** 2 : 1), Ftex: 'F(x)=\\tfrac12(x+1)^2 \\;\\big|\\; 1-\\tfrac12(1-x)^2', from: 'Slides · Example 8 · Tutorial 3 CDF Q16' }),
  try4: P({ label: 'Try 4 · Tutorial 3 Q14', tex: 'f(z)=\\begin{cases}\\tfrac18,&0<z<2\\\\\\tfrac z8,&2<z<4\\end{cases}', f: (z) => (z > 0 && z < 2 ? 1 / 8 : z >= 2 && z < 4 ? z / 8 : 0), lo: 0, hi: 4, xr: [-0.4, 4.4], yr: [0, 0.6], a: 1, b: 3, kinks: [2], F: (z) => (z <= 0 ? 0 : z <= 2 ? z / 8 : z < 4 ? (z * z) / 16 : 1), Ftex: 'F(z)=\\tfrac z8 \\;\\big|\\; \\tfrac{z^2}{16}', from: 'Slides · Try 4 · Tutorial 3 CDF Q14' }),
  sq: P({ label: 'Tutorial 3 · Q5: F = x²', tex: 'f(x)=2x,\\;0<x<1', f: (x) => (x > 0 && x < 1 ? 2 * x : 0), lo: 0, hi: 1, xr: [-0.2, 1.2], yr: [0, 2.3], a: 0.2, b: 0.5, F: (x) => clamp01(x <= 0 ? 0 : x * x), Ftex: 'F(x)=x^2', from: 'Tutorial Set 3 · CDF Q5' }),
  motor: P({ label: 'Motor life (years)', tex: 'f(x)=\\tfrac{32}{x^3},\\;x>4', f: (x) => (x > 4 ? 32 / x ** 3 : 0), lo: 4, hi: Infinity, tail: 600, xr: [3, 16], yr: [0, 0.55], a: 5, b: 7, F: (x) => (x <= 4 ? 0 : 1 - 16 / (x * x)), Ftex: 'F(x)=1-\\tfrac{16}{x^2}', from: 'Tutorial Set 3 · CDF Q6' }),
  profit: P({ label: 'Weekly profit (GH¢ thousands)', tex: 'f(x)=3(1-x)^2,\\;0<x<1', f: (x) => (x > 0 && x < 1 ? 3 * (1 - x) ** 2 : 0), lo: 0, hi: 1, xr: [-0.2, 1.3], yr: [0, 3.3], a: 0.5, b: 1, F: (x) => clamp01(x <= 0 ? 0 : 3 * x - 3 * x * x + x ** 3), Ftex: 'F(x)=3x-3x^2+x^3', from: 'Tutorial Set 3 · CDF Q7' }),
  kx: P({ label: 'Tutorial 3 · Q8: kx (k = 1/12)', tex: 'f(x)=\\tfrac{x}{12},\\;1\\le x\\le5', f: (x) => (x >= 1 && x <= 5 ? x / 12 : 0), lo: 1, hi: 5, xr: [0.4, 7.6], yr: [0, 0.5], a: 2, b: 3, F: (x) => clamp01(x <= 1 ? 0 : (x * x - 1) / 24), Ftex: 'F(x)=\\tfrac{x^2-1}{24}', from: 'Tutorial Set 3 · CDF Q8' }),
  inv9: P({ label: 'Tutorial 3 · Q9 (k = 9)', tex: 'f(x)=\\tfrac{18}{x^3},\\;x>3', f: (x) => (x > 3 ? 18 / x ** 3 : 0), lo: 3, hi: Infinity, tail: 600, xr: [2, 12], yr: [0, 0.75], a: 4, b: 5, F: (x) => (x <= 3 ? 0 : 1 - 9 / (x * x)), Ftex: 'F(x)=1-\\tfrac9{x^2}', from: 'Tutorial Set 3 · CDF Q9' }),
  react: P({ label: 'Reaction time (ms)', tex: 'f(x)=0.01e^{-0.01x},\\;x\\ge0', f: (x) => (x >= 0 ? 0.01 * Math.exp(-0.01 * x) : 0), lo: 0, hi: Infinity, tail: 1600, xr: [-20, 520], yr: [0, 0.0115], a: 0, b: 200, F: (x) => (x <= 0 ? 0 : 1 - Math.exp(-0.01 * x)), Ftex: 'F(x)=1-e^{-0.01x}', from: 'Tutorial Set 3 · CDF Q11' }),
  u22: P({ label: 'Tutorial 3 · Q12: uniform on (−2, 2)', tex: 'f(x)=0.25,\\;-2<x<2', f: (x) => (x > -2 && x < 2 ? 0.25 : 0), lo: -2, hi: 2, xr: [-2.6, 2.6], yr: [0, 0.35], a: -1.5, b: 2, F: (x) => clamp01(0.25 * x + 0.5), Ftex: 'F(x)=0.25x+0.5', from: 'Tutorial Set 3 · CDF Q12' }),
  exp1: P({ label: 'Tutorial 3 · Q13: e^(−x)', tex: 'f(x)=e^{-x},\\;x\\ge0', f: (x) => (x >= 0 ? Math.exp(-x) : 0), lo: 0, hi: Infinity, tail: 40, xr: [-0.5, 9], yr: [0, 1.1], a: 3, b: 9, F: (x) => (x <= 0 ? 0 : 1 - Math.exp(-x)), Ftex: 'F(x)=1-e^{-x}', from: 'Tutorial Set 3 · CDF Q13' }),
  shelf: P({ label: 'Medicine shelf life (days)', tex: 'f(x)=\\tfrac{20000}{(x+100)^3},\\;x>0', f: (x) => (x > 0 ? 20000 / (x + 100) ** 3 : 0), lo: 0, hi: Infinity, tail: 20000, xr: [-20, 520], yr: [0, 0.022], a: 80, b: 120, F: (x) => (x <= 0 ? 0 : 1 - 10000 / (x + 100) ** 2), Ftex: 'F(x)=1-\\tfrac{10000}{(x+100)^2}', from: 'Tutorial Set 3 · CDF Q15' }),
  half: P({ label: 'Tutorial 3 · Q17: x/2', tex: 'f(x)=\\tfrac x2,\\;0\\le x\\le2', f: (x) => (x >= 0 && x <= 2 ? x / 2 : 0), lo: 0, hi: 2, xr: [-0.3, 3.3], yr: [0, 1.15], a: 1, b: 2, F: (x) => clamp01(x <= 0 ? 0 : (x * x) / 4), Ftex: 'F(x)=\\tfrac{x^2}4', from: 'Tutorial Set 3 · CDF Q17' }),
  cube: P({ label: 'Examples 10 and 12: 3y²', tex: 'f(y)=3y^2,\\;0<y<1', f: (y) => (y > 0 && y < 1 ? 3 * y * y : 0), lo: 0, hi: 1, xr: [-0.2, 1.2], yr: [0, 3.3], a: 0.5, b: 1, F: (y) => clamp01(y <= 0 ? 0 : y ** 3), Ftex: 'F(y)=y^3', from: 'Slides · Examples 10 and 12' }),
  dome: P({ label: 'A dome: ¾(1 − z²)', tex: 'f(z)=\\tfrac34(1-z^2),\\;-1<z<1', f: (z) => (z > -1 && z < 1 ? 0.75 * (1 - z * z) : 0), lo: -1, hi: 1, xr: [-1.4, 1.4], yr: [0, 0.9], a: -0.5, b: 0.5, F: (z) => (z <= -1 ? 0 : z >= 1 ? 1 : 0.75 * (z - z ** 3 / 3) + 0.5), Ftex: 'F(z)=\\tfrac12+\\tfrac34\\left(z-\\tfrac{z^3}3\\right)', from: 'Slides · Try 4, Try 5 · Tutorial 3 Mean & Variance Q3' }),
  gaps: P({ label: 'Tutorial 3 · M&V Q2(b)', tex: 'f(x)=\\tfrac12 \\text{ on } (0,1)\\cup(2,3)', f: (x) => ((x > 0 && x < 1) || (x > 2 && x < 3) ? 0.5 : 0), lo: 0, hi: 3, xr: [-0.3, 3.3], yr: [0, 0.75], a: 0, b: 3, kinks: [1, 2], from: 'Tutorial Set 3 · Mean & Variance Q2(b)' }),
  pepsi: P({ label: 'Weekly Pepsi demand', tex: 'f(x)=2(x-1),\\;1<x<2', f: (x) => (x > 1 && x < 2 ? 2 * (x - 1) : 0), lo: 1, hi: 2, xr: [0.8, 2.2], yr: [0, 2.3], a: 1.5, b: 2, F: (x) => clamp01(x <= 1 ? 0 : (x - 1) ** 2), Ftex: 'F(x)=(x-1)^2', from: 'Tutorial Set 3 · Mean & Variance Q4' }),
  clear: P({ label: 'Take-off clearance', tex: 'f(x)=\\tfrac14e^{-x/4},\\;x>0', f: (x) => (x > 0 ? Math.exp(-x / 4) / 4 : 0), lo: 0, hi: Infinity, tail: 70, xr: [-1, 20], yr: [0, 0.28], a: 0, b: 4, F: (x) => (x <= 0 ? 0 : 1 - Math.exp(-x / 4)), Ftex: 'F(x)=1-e^{-x/4}', from: 'Tutorial Set 3 · Mean & Variance Q6' }),
  exp3: P({ label: 'Examples 13 and 15: 3e^(−3y)', tex: 'f(y)=3e^{-3y},\\;y\\ge0', f: (y) => (y >= 0 ? 3 * Math.exp(-3 * y) : 0), lo: 0, hi: Infinity, tail: 14, xr: [-0.1, 2.2], yr: [0, 3.3], a: 0, b: 1 / 3, F: (y) => (y <= 0 ? 0 : 1 - Math.exp(-3 * y)), Ftex: 'F(y)=1-e^{-3y}', from: 'Slides · Examples 13 and 15' }),
  gam: P({ label: 'Try 6 · 2: z e^(−z)', tex: 'f(z)=ze^{-z},\\;z\\ge0', f: (z) => (z >= 0 ? z * Math.exp(-z) : 0), lo: 0, hi: Infinity, tail: 50, xr: [-0.3, 10], yr: [0, 0.42], a: 1, b: 3, F: (z) => (z <= 0 ? 0 : 1 - Math.exp(-z) * (1 + z)), Ftex: 'F(z)=1-(1+z)e^{-z}', from: 'Slides · Try 6' }),
};

/** densities with an unknown constant, for "find the constant" mode: the slider moves c until the area is 1 */
export interface ConstPreset { label: string; tex: string; fc: (c: number, x: number) => number; lo: number; hi: number; tail?: number; c: number; ctex: string; cr: [number, number]; xr: [number, number]; yr: [number, number]; from: string; log?: boolean }
export const CONSTANTS: Record<string, ConstPreset> = {
  ce4x: { label: 'Q1(a): c e^(−4x)', tex: 'f(x)=ce^{-4x},\\;x\\ge0', fc: (c, x) => (x >= 0 ? c * Math.exp(-4 * x) : 0), lo: 0, hi: Infinity, tail: 12, c: 4, ctex: 'c=4', cr: [0.5, 8], xr: [-0.1, 1.6], yr: [0, 6], from: 'Tutorial Set 2 · PDF Q1(a)' },
  cx2: { label: 'Q1(b): c x² on (−1, 10)', tex: 'f(x)=cx^2,\\;-1<x<10', fc: (c, x) => (x > -1 && x < 10 ? c * x * x : 0), lo: -1, hi: 10, c: 3 / 1001, ctex: 'c=\\tfrac3{1001}', cr: [0.0005, 0.008], xr: [-1.5, 10.5], yr: [0, 0.5], from: 'Tutorial Set 2 · PDF Q1(b)' },
  c12x: { label: 'Q1(c): c(1 + 2x) on (0, 2)', tex: 'f(x)=c(1+2x),\\;0<x<2', fc: (c, x) => (x > 0 && x < 2 ? c * (1 + 2 * x) : 0), lo: 0, hi: 2, c: 1 / 6, ctex: 'c=\\tfrac16', cr: [0.02, 0.4], xr: [-0.3, 2.3], yr: [0, 1.6], from: 'Tutorial Set 2 · PDF Q1(c)' },
  halfecx: { label: 'Q1(d): ½e^(−cx)', tex: 'f(x)=\\tfrac12e^{-cx},\\;x\\ge0', fc: (c, x) => (x >= 0 ? 0.5 * Math.exp(-c * x) : 0), lo: 0, hi: Infinity, tail: 80, c: 0.5, ctex: 'c=\\tfrac12', cr: [0.15, 2], xr: [-0.3, 10], yr: [0, 0.65], from: 'Tutorial Set 2 · PDF Q1(d)' },
  sqrt: { label: 'Example 4: c√x', tex: 'f(x)=c\\sqrt x,\\;0<x<1', fc: (c, x) => (x > 0 && x < 1 ? c * Math.sqrt(x) : 0), lo: 0, hi: 1, c: 1.5, ctex: 'c=\\tfrac32', cr: [0.2, 3], xr: [-0.2, 1.2], yr: [0, 3.2], from: 'Slides · Example 4' },
  kx: { label: 'Tutorial 3 · Q8: kx', tex: 'f(x)=kx,\\;1\\le x\\le5', fc: (c, x) => (x >= 1 && x <= 5 ? c * x : 0), lo: 1, hi: 5, c: 1 / 12, ctex: 'k=\\tfrac1{12}', cr: [0.01, 0.2], xr: [0.4, 5.6], yr: [0, 1.05], from: 'Tutorial Set 3 · CDF Q8' },
  ecx: { label: 'Tutorial 3 · Q13: e^(−cx)', tex: 'f(x)=e^{-cx},\\;x\\ge0', fc: (c, x) => (x >= 0 ? Math.exp(-c * x) : 0), lo: 0, hi: Infinity, tail: 80, c: 1, ctex: 'c=1', cr: [0.25, 3], xr: [-0.3, 8], yr: [0, 1.15], from: 'Tutorial Set 3 · CDF Q13' },
};
