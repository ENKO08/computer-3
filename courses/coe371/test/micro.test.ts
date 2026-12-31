/* Checks the Linear Electronics course: lesson content, links, videos, and every practice answer.
   Numeric answers are recomputed here with the simulators' own device models or an independent method. Run: npm test */
import * as E from '../src/legacy/engine';
import { LESSONS, PARTS, lessonById } from '../src/lessons';
import { META } from '../src/lessons/meta';
import { VIDEOS } from '../src/lessons/videos';
import { PROBLEMS, isExprField, type Problem } from '../src/lab/problems';
import { TOPICS } from '../src/lab/topics';
import { tryEvaluate } from '../src/math/expr';

let pass = 0, fail = 0;
function ok(name: string, cond: boolean, detail = '') {
  cond ? pass++ : fail++;
  if (!cond || process.env.VERBOSE) console.log(`${cond ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
function near(name: string, got: number, want: number, tol = 0.01) {
  const good = Math.abs(got - want) <= tol * Math.max(1e-30, Math.abs(want));
  ok(name, good, `got ${+got.toPrecision(5)} want ${+want.toPrecision(5)}`);
}
const prob = (id: string) => {
  const p = PROBLEMS.find((x) => x.id === id);
  if (!p) throw new Error(`no problem ${id}`);
  return p;
};
const ans = (id: string, i = 0) => {
  const f = prob(id).fields![i];
  if (isExprField(f)) throw new Error('expr field');
  return f.answer;
};

// ------------------------------------------------------------------ lessons
console.log('— lessons');
const ids = new Set(LESSONS.map((l) => l.id));
ok('18 lessons', LESSONS.length === 18, String(LESSONS.length));
ok('lesson order follows the original site', JSON.stringify(LESSONS.map((l) => l.id)) === JSON.stringify(E.order()));
ok('every meta id has content', META.every((m) => !!E.L[m.id]));
for (const l of LESSONS) {
  const where = LESSONS.findIndex((x) => x.id === l.id);
  ok(`${l.id}: part exists`, PARTS.some((p) => p.n === l.part));
  ok(`${l.id}: plain words`, !!l.plain && l.plain.length > 120);
  ok(`${l.id}: prerequisites exist and come earlier`, l.prereq.every((p) => ids.has(p) && LESSONS.findIndex((x) => x.id === p) < where), l.prereq.join(','));
  ok(`${l.id}: five quiz questions with valid answers`, l.legacy.quiz.length === 5 && l.legacy.quiz.every((q) => q.a >= 0 && q.a < q.o.length && q.w.length > 10));
  ok(`${l.id}: simulator has controls and defaults`, l.legacy.sim.ctl.length > 0 && l.legacy.sim.ctl.every((c) => c.k in l.legacy.sim.P));
  ok(`${l.id}: chapter found`, !!l.chapter);
  ok(`${l.id}: minutes sensible`, l.minutes >= 10 && l.minutes <= 30, String(l.minutes));
  ok(`${l.id}: practice topic exists`, TOPICS.some((t) => t.id === l.practice && t.lessons.includes(l.id)));
  ok(`${l.id}: no stray underscores in titles`, !/_/.test(l.nav) && !/[a-z]_[a-z]/i.test(l.title));
}
ok('parts are in order', LESSONS.every((l, i) => i === 0 || l.part >= LESSONS[i - 1].part));

// ------------------------------------------------------------------ videos
console.log('— videos');
for (const l of LESSONS) ok(`${l.id}: has videos`, (VIDEOS[l.id]?.length ?? 0) > 0);
for (const k of Object.keys(VIDEOS)) ok(`videos key ${k} is a lesson`, ids.has(k));
const allVids = Object.values(VIDEOS).flat();
ok('video ids look like YouTube ids', allVids.every((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id)), allVids.filter((v) => !/^[A-Za-z0-9_-]{11}$/.test(v.id)).map((v) => v.id).join(','));
ok('every video has a reason', allVids.every((v) => v.why.length > 10 && v.title.length > 3));

// ------------------------------------------------------------------ problems: structure
console.log('— problems');
ok('90 problems', PROBLEMS.length === 90, String(PROBLEMS.length));
ok('unique ids', new Set(PROBLEMS.map((p) => p.id)).size === PROBLEMS.length);
for (const t of TOPICS) ok(`topic ${t.id} has problems`, PROBLEMS.some((p) => p.topic === t.id));
for (const l of LESSONS) ok(`${l.id}: five problems`, PROBLEMS.filter((p) => p.lesson === l.id).length === 5);
for (const p of PROBLEMS) {
  const l = lessonById(p.lesson);
  ok(`${p.id}: lesson and topic agree`, !!l && l.practice === p.topic);
  if (p.sim) ok(`${p.id}: simulator exists`, ids.has(p.sim));
  if (p.kind === 'mcq') ok(`${p.id}: mcq answer in range`, !!p.options && p.correct !== undefined && p.correct >= 0 && p.correct < p.options.length);
  else {
    ok(`${p.id}: numeric fields finite`, !!p.fields?.length && p.fields.every((f) => !isExprField(f) && Number.isFinite(f.answer)));
    ok(`${p.id}: has steps`, (p.steps?.length ?? 0) >= 1);
  }
  ok(`${p.id}: no unfilled template text`, ![p.prompt, p.solution, ...(p.steps ?? [])].some((s) => /undefined|NaN|Infinity|\$\{/.test(s)));
}

// Every numeric answer must appear (to 1%) among the numbers shown in its own steps or solution,
// so what a student reads always matches what the checker accepts.
function numbersIn(text: string): number[] {
  const out: number[] = [];
  const t = text.replace(/\\,/g, '').replace(/−/g, '-');
  for (const m of t.matchAll(/(-?\d+(?:\.\d+)?)\s*\\times\s*10\^\{(-?\d+)\}/g)) out.push(+m[1] * 10 ** +m[2]);
  for (const m of t.matchAll(/(?<![\d.])10\^\{(-?\d+)\}/g)) out.push(10 ** +m[1]);
  for (const m of t.matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)) out.push(+m[0]);
  return out;
}
for (const p of PROBLEMS.filter((x) => x.kind === 'num')) {
  const shown = numbersIn([p.solution, ...(p.steps ?? [])].join(' '));
  p.fields!.forEach((f, i) => {
    if (isExprField(f)) return;
    const hit = shown.some((x) => Math.abs(Math.abs(x) - Math.abs(f.answer)) <= 0.011 * Math.abs(f.answer) + 1e-12);
    ok(`${p.id}: answer ${i + 1} (${+f.answer.toPrecision(4)}) is shown in the working`, hit);
  });
}

// The checker accepts the answer typed the way a student would: rounded to 3 significant figures.
for (const p of PROBLEMS.filter((x) => x.kind === 'num')) {
  p.fields!.forEach((f, i) => {
    if (isExprField(f)) return;
    const typed = f.answer.toPrecision(3);
    const v = tryEvaluate(typed)!;
    const tol = f.abs !== undefined ? f.abs : (f.tol ?? 0.02) * Math.abs(f.answer);
    ok(`${p.id}: 3-figure answer ${i + 1} accepted`, Math.abs(v - f.answer) <= tol + 1e-9, typed);
  });
}

// ------------------------------------------------------------------ problems: independent recomputation
console.log('— answers recomputed');
// op amps: solve the inverting amplifier with finite gain by nodal analysis
{
  const R1 = 5e3, R2 = 100e3, A = 5000;
  // node v-: (vi - vn)/R1 + (vo - vn)/R2 = 0, vo = -A vn  →  vo/vi
  const vn = (vi: number) => vi / R1 / (1 / R1 + 1 / R2 + A / R2);
  near('og2 nodal solution', -A * vn(1), ans('og2'), 1e-6);
}
near('og1 exact gain', 2e4 / (1 + 2e4 / 50), ans('og1'), 1e-9);
near('ob1 bandwidth from the single-pole model', 4e6 / 20 / 1e3, ans('ob1'), 1e-9);
near('ol1 slope limit', 2e6 / (2 * Math.PI * 8) / 1e3, ans('ol1'));
// bandwidth model in the simulator: closed-loop -3 dB of A0/(1+s/wb) with beta
{
  const m = E.bwModel({ NG: 20, ft: 4e6, AdB: 200, p2: false, f2: 1e9 } as any);
  near('ob1 against the simulator model (900-point sweep)', m.f3 / 1e3, ans('ob1'), 0.03);
}
// carriers: the simulator's carrier model at 300 K
{
  const a = E.carriers(0, 5e16, 300), b = E.carriers(3e16, 1e16, 300), c = E.carriers(1e17, 0, 300);
  near('ca1 electrons (simulator model)', a.n, ans('ca1', 1), 0.01);
  near('ca3 electrons (simulator model)', b.n, ans('ca3', 0), 0.01);
  near('ca3 holes (simulator model)', b.p, ans('ca3', 1), 0.01);
  near('ca2 Fermi level (simulator model)', c.EF, ans('ca2'), 0.005);
}
// pn junction: the simulator's junction model
{
  const j = E.pnj(1e16, 1e16, 0);
  near('pj1 built-in voltage (simulator model)', j.V0, ans('pj1'), 0.005);
  near('pj2 depletion width (simulator model)', j.W * 1e4, ans('pj2'), 0.005);
  near('pj5 peak field (simulator model)', j.Em / 1e3, ans('pj5'), 0.01);
  const k = E.pnj(1e18, 1e16, 0);
  near('pj3 share on the n side (simulator model)', (k.xn / k.W) * 100, ans('pj3'), 1e-4);
}
// diode: solve the exact equation by bisection
{
  const IS = 1e-14, VT = 0.0259;
  let lo = 0, hi = 2;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; IS * (Math.exp(m / VT) - 1) > (2 - m) / 1e3 ? (hi = m) : (lo = m); }
  near('dm4 diode voltage (bisection)', lo, ans('dm4', 0), 1e-4);
  near('dm4 diode current (bisection)', ((2 - lo) / 1e3) * 1e3, ans('dm4', 1), 1e-4);
  near('dm1 exponential law', 1e-15 * (Math.exp(0.7 / VT) - 1) * 1e3, ans('dm1'), 1e-9);
}
// MOSFET: the simulator's drain-current model
near('mi1 triode current (simulator model)', E.mosId(0.95, 0.3, 0.45, 200e-6 * 8, 0) * 1e6, ans('mi1'), 1e-6);
near('mi2 saturation current (simulator model)', E.mosId(0.8, 1.2, 0.5, 2e-3, 0.05) * 1e6, ans('mi2', 0), 1e-6);
{
  // g_m by numerical differentiation of the simulator model
  const h = 1e-5, gm = (E.mosId(0.8 + h, 1.2, 0.5, 2e-3, 0.05) - E.mosId(0.8 - h, 1.2, 0.5, 2e-3, 0.05)) / (2 * h);
  near('mi2 g_m by differentiation', gm * 1e3, ans('mi2', 1), 1e-4);
  // W/L that gives 100 µA at V_OV = 0.2 V
  near('mi5 sizing gives 100 µA', E.mosId(0.7, 1.5, 0.5, 200e-6 * ans('mi5', 0), 0) * 1e6, 100, 1e-6);
}
near('mi4 body effect (formula with the problem values)', 0.5 + 0.5 * (Math.sqrt(2.1) - Math.sqrt(0.6)), ans('mi4'), 1e-9);
// short channel
near('sc1 swing', 1.5 * 0.0259 * Math.LN10 * 1e3, ans('sc1'), 1e-9);
near('sc3 leakage factor', 10 ** (95 / 85), ans('sc3', 1), 1e-6);
// BJT: Ebers–Moll from the simulator, at the operating point of bj3 with a huge Early voltage
{
  const P = { bF: 100, VA: 1e9 } as any;
  const IC = E.bjtIC(15e-6, ans('bj3', 1), P);
  near('bj3 collector current (simulator model)', IC * 1e3, ans('bj3', 0), 0.01);
}
near('bj1 g_m', (0.5e-3 / 0.0259) * 1e3, ans('bj1', 0), 1e-9);
// small signal: g_m of the square law by differentiation
{
  const k = 4e-3, I = (v: number) => 0.5 * k * v * v, Vov = Math.sqrt(1e-3 / k), h = 1e-6;
  near('ss1 g_m by differentiation', ((I(Vov + h) - I(Vov - h)) / (2 * h)) * 1e3, ans('ss1', 1), 1e-5);
  // HD2 from a Fourier analysis of the square law with a 20 mV sine at V_OV = 0.25 V
  const N = 4096; let a1 = 0, a2 = 0;
  for (let i = 0; i < N; i++) { const t = (2 * Math.PI * i) / N, y = I(0.25 + 0.02 * Math.sin(t)); a1 += y * Math.sin(t); a2 += y * Math.cos(2 * t); }
  near('ss3 MOSFET HD2 by Fourier analysis', (Math.abs(a2) / Math.abs(a1)) * 100, ans('ss3', 0), 1e-3);
}
// CS amplifier
near('cs1 gain', -1.5e-3 * ((8e3 * 40e3) / 48e3), ans('cs1'), 1e-9);
{
  // cs2: solve the drain voltage from the square law
  const ID = 0.5 * 4e-3 * 0.2 ** 2;
  near('cs2 drain voltage', 1.8 - ID * 1e4, ans('cs2', 1), 1e-9);
}
// frequency response: exact two-pole response, -3 dB found numerically, compared with the OCTC estimate
{
  const gm = 4e-3, RL = 5e3, Rs = 10e3, Cgs = 50e-15, Cgd = 10e-15, CL = 100e-15;
  const b1 = Rs * (Cgs + Cgd * (1 + gm * RL)) + RL * (CL + Cgd), b2 = Rs * RL * (Cgs * Cgd + Cgs * CL + Cgd * CL);
  near('hf3 b1', b1 * 1e9, ans('hf3', 0), 1e-6);
  const mag = (f: number) => { const w = 2 * Math.PI * f; const nr = 1, ni = -w * Cgd / gm; const dr = 1 - b2 * w * w, di = b1 * w; return Math.hypot(nr, ni) / Math.hypot(dr, di); };
  let lo = 1e6, hi = 1e10;
  for (let i = 0; i < 100; i++) { const m = Math.sqrt(lo * hi); mag(m) > Math.SQRT1_2 ? (lo = m) : (hi = m); }
  ok('hf3 OCTC estimate within 15% of the exact −3 dB frequency', Math.abs(lo / 1e6 - ans('hf3', 1)) / (lo / 1e6) < 0.15, `exact ${(lo / 1e6).toFixed(1)} MHz`);
}
// two-stage: the simulator's model
{
  const m = E.twoStage({ I: 20e-6, Vov1: 0.15, k6: 4, Cc: 1.5e-12, CL: 5e-12, lam: 0.1, null: false } as any);
  near('ts1 g_m1 (simulator model)', m.gm1 * 1e6, ans('ts1', 0), 1e-9);
  near('ts1 A1 (simulator model)', m.A1, ans('ts1', 1), 1e-9);
  near('ts2 f_t (simulator model)', m.ft / 1e6, ans('ts2', 0), 1e-9);
  near('ts2 slew rate (input stage)', (20e-6 / 1.5e-12) / 1e6, ans('ts2', 1), 1e-9);
}
near('ts3 phase margin', 90 - (Math.atan(1 / 3) + Math.atan(0.1)) * (180 / Math.PI), ans('ts3'), 1e-9);
// CMOS inverter: find V_M by bisection on equal saturation currents
{
  const kn = 300e-6, kp = 120e-6, Vt = 0.35, VDD = 1.2;
  let lo = Vt, hi = VDD - Vt;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; kn * (m - Vt) ** 2 > kp * (VDD - m - Vt) ** 2 ? (hi = m) : (lo = m); }
  near('cv1 V_M by bisection', lo, ans('cv1'), 1e-6);
  // V_IL from the VTC slope of a matched square-law inverter, found numerically
  // square-law currents with both regions, matched devices (k = 1), solved for v_O by bisection
  const iD = (vov: number, vds: number) => (vov <= 0 ? 0 : vds >= vov ? 0.5 * vov * vov : vov * vds - 0.5 * vds * vds);
  const vout = (vi: number) => {
    let a = 0, b = VDD;
    for (let i = 0; i < 80; i++) { const vo = (a + b) / 2; iD(VDD - vi - Vt, VDD - vo) > iD(vi - Vt, vo) ? (a = vo) : (b = vo); }
    return (a + b) / 2;
  };
  let x0 = Vt + 0.01, x1 = VDD / 2 - 0.01;
  const slope = (v: number) => (vout(v + 1e-5) - vout(v - 1e-5)) / 2e-5;
  for (let i = 0; i < 60; i++) { const m = (x0 + x1) / 2; slope(m) > -1 ? (x0 = m) : (x1 = m); }
  near('cv3 V_IL where the slope is −1', x0, ans('cv3', 0), 2e-3);
}
// delay and power: the simulator's gate model (K_N fixed at 250 µA/V², so scale W/L to match k_n' = 300)
{
  const g = E.gate({ WLn: (300e-6 * 3) / E.KN, Vt: 0.35, CL: 15e-15, r: 1, a: 0.15, f: 2e9 } as any, 1.0);
  near('dp3 t_PHL (simulator model)', g.tHL * 1e12, ans('dp3', 1), 1e-6);
  const g2 = E.gate({ WLn: 1, Vt: 0.3, CL: 20e-15, r: 1, a: 0.15, f: 2e9 } as any, 1.0);
  near('dp1 dynamic power (simulator model)', g2.Pdyn * 1e6, ans('dp1', 0), 1e-9);
  const t = (v: number) => E.gate({ WLn: 1, Vt: 0.3, CL: 1e-15, r: 1, a: 0, f: 0 } as any, v).tHL;
  near('dp5 delay ratio (simulator model)', t(0.7) / t(1.0), ans('dp5', 0), 1e-9);
}
// fabrication: oxide capacitance from the simulator's constants
near('fb1 C_ox (simulator constants)', (E.EPS_OX / 1.8e-7) * 1e7, ans('fb1', 0), 0.005);

console.log(`\n${pass} passed, ${fail} failed`);
console.log(`   ${LESSONS.length} lessons, ${PROBLEMS.length} problems, ${allVids.length} video links`);
if (fail) process.exit(1);
