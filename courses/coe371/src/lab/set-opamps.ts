// Mastery Lab: op amps (ideal circuits, finite gain, bandwidth, large-signal limits, DC errors).
import type { Problem } from './problems';
import { R, sig, par, deg } from './fmt';

// ---------------------------------------------------------------- ideal op amp
const oi1 = (() => {
  const R1 = 10, R2 = 82, Vcc = 15, head = 1.5;
  const G = -R2 / R1, vmax = (Vcc - head) / Math.abs(G);
  return {
    id: 'oi1', topic: 'opamp-ideal', lesson: 'opamp-ideal', kind: 'num', level: 'core', title: 'Inverting amplifier and clipping',
    prompt: R`An inverting amplifier has $R_1 = ${R1}\ \text{k}\Omega$ and $R_2 = ${R2}\ \text{k}\Omega$, with $\pm${Vcc}$ V supplies. Its output can reach within ${head} V of each rail. Find the gain, the input resistance the source sees, and the largest input peak before the output clips.`,
    fields: [{ label: R`$G$ (V/V)`, answer: G }, { label: R`$R_{in}$ (kΩ)`, answer: R1 }, { label: R`largest $\hat v_I$ (V)`, answer: vmax }],
    hint: R`The far end of $R_1$ is a virtual ground. The output can swing to $\pm(${Vcc} - ${head})$ V.`,
    steps: [
      R`Virtual ground at $v_-$: the input current is $v_I/R_1$ and all of it flows through $R_2$, so $G = -R_2/R_1 = -${R2}/${R1} = ${sig(G)}$ V/V.`,
      R`The source drives $R_1$ into a virtual ground, so $R_{in} = R_1 = ${R1}\ \text{k}\Omega$.`,
      R`The output can reach $\pm${sig(Vcc - head)}$ V, so the input must stay below $${sig(Vcc - head)}/${sig(-G)} = ${sig(vmax)}$ V peak.`,
    ],
    solution: R`$G = ${sig(G)}$ V/V, $R_{in} = ${R1}\ \text{k}\Omega$, clipping above $${sig(vmax)}$ V peak.`,
    source: 'The ideal op amp', sim: 'opamp-ideal',
  } satisfies Problem;
})();

const oi2 = (() => {
  const R1 = 2.2, R2 = 18, vi = 0.25;
  const G = 1 + R2 / R1;
  return {
    id: 'oi2', topic: 'opamp-ideal', lesson: 'opamp-ideal', kind: 'num', level: 'core', title: 'Noninverting amplifier',
    prompt: R`A noninverting amplifier has $R_1 = ${R1}\ \text{k}\Omega$ (to ground) and $R_2 = ${R2}\ \text{k}\Omega$ (feedback). Find its gain and the output for a ${vi} V input.`,
    fields: [{ label: R`$G$ (V/V)`, answer: G }, { label: R`$v_O$ (V)`, answer: G * vi }],
    hint: R`$v_-$ follows $v_+ = v_I$, and $R_1$, $R_2$ divide the output down to $v_-$.`,
    steps: [
      R`Virtual short: $v_- = v_I$. The divider gives $v_- = v_O\,R_1/(R_1 + R_2)$.`,
      R`So $G = 1 + R_2/R_1 = 1 + ${R2}/${R1} = ${sig(G)}$ V/V.`,
      R`$v_O = ${sig(G)} \times ${vi} = ${sig(G * vi)}$ V, not inverted.`,
    ],
    solution: R`$G = ${sig(G)}$ V/V and $v_O = ${sig(G * vi)}$ V.`,
    source: 'The ideal op amp', sim: 'opamp-ideal',
  } satisfies Problem;
})();

const oi3 = (() => {
  const Rf = 40, R1 = 10, R2 = 20, v1 = 0.3, v2 = 0.2;
  const vo = -Rf * (v1 / R1 + v2 / R2);
  return {
    id: 'oi3', topic: 'opamp-ideal', lesson: 'opamp-ideal', kind: 'num', level: 'core', title: 'Weighted summer',
    prompt: R`A summing amplifier has $R_f = ${Rf}\ \text{k}\Omega$. Input $v_1 = ${v1}$ V arrives through $R_1 = ${R1}\ \text{k}\Omega$ and $v_2 = ${v2}$ V through $R_2 = ${R2}\ \text{k}\Omega$. Find $v_O$.`,
    fields: [{ label: R`$v_O$ (V)`, answer: vo }],
    hint: R`Each input pushes its own current into the virtual ground; the currents add in $R_f$.`,
    steps: [
      R`Input currents: $i_1 = ${v1}/${R1}\ \text{k}\Omega = ${sig(v1 / R1 * 1000)}\ \mu\text{A}$ and $i_2 = ${v2}/${R2}\ \text{k}\Omega = ${sig(v2 / R2 * 1000)}\ \mu\text{A}$.`,
      R`Both flow through $R_f$, from the virtual ground towards the output: $v_O = -R_f(i_1 + i_2)$.`,
      R`$v_O = -${Rf}\ \text{k}\Omega \times ${sig((v1 / R1 + v2 / R2) * 1000)}\ \mu\text{A} = ${sig(vo)}$ V.`,
    ],
    solution: R`$v_O = -R_f\left(\dfrac{v_1}{R_1} + \dfrac{v_2}{R_2}\right) = ${sig(vo)}$ V.`,
    source: 'The ideal op amp',
  } satisfies Problem;
})();

const oi4 = (() => {
  const R1 = 10, R2 = 50, v1 = 1.0, v2 = 1.02;
  const vo = (R2 / R1) * (v2 - v1);
  return {
    id: 'oi4', topic: 'opamp-ideal', lesson: 'opamp-ideal', kind: 'num', level: 'core', title: 'Difference amplifier',
    prompt: R`A difference amplifier has $R_1 = R_3 = ${R1}\ \text{k}\Omega$ and $R_2 = R_4 = ${R2}\ \text{k}\Omega$. The inputs are $v_1 = ${v1}$ V and $v_2 = ${v2}$ V. Find $v_O$ and the differential gain.`,
    fields: [{ label: R`$v_O$ (V)`, answer: vo }, { label: R`$A_d$ (V/V)`, answer: R2 / R1 }],
    hint: R`With $R_4/R_3 = R_2/R_1$, $v_O = \dfrac{R_2}{R_1}(v_2 - v_1)$: only the difference matters.`,
    steps: [
      R`The ratios match ($${R2}/${R1} = ${R2}/${R1}$), so the common-mode part (about 1 V) is rejected.`,
      R`$A_d = R_2/R_1 = ${sig(R2 / R1)}$ V/V and $v_2 - v_1 = ${sig(v2 - v1)}$ V.`,
      R`$v_O = ${sig(R2 / R1)} \times ${sig(v2 - v1)} = ${sig(vo)}$ V.`,
    ],
    solution: R`$v_O = ${sig(vo)}$ V with $A_d = ${sig(R2 / R1)}$ V/V.`,
    source: 'The ideal op amp', sim: 'opamp-ideal',
  } satisfies Problem;
})();

const oi5 = (() => {
  const Rk = 10, CnF = 10, vin = 0.5, vlim = 10;
  const tau = Rk * 1e3 * CnF * 1e-9; // s
  const slope = -vin / tau / 1000; // V per ms
  const t = vlim / Math.abs(slope); // ms
  return {
    id: 'oi5', topic: 'opamp-ideal', lesson: 'opamp-ideal', kind: 'num', level: 'stretch', title: 'Integrator ramp',
    prompt: R`An integrator has $R = ${Rk}\ \text{k}\Omega$ and $C = ${CnF}$ nF, with $v_O(0) = 0$. A constant $+${vin}$ V is applied at $t = 0$. Find the output slope, and how long until the output reaches $-${vlim}$ V.`,
    fields: [{ label: R`slope (V/ms)`, answer: slope }, { label: R`time (ms)`, answer: t }],
    hint: R`$v_O(t) = -\dfrac{1}{RC}\displaystyle\int_0^t v_I\,dt$; a constant input gives a straight ramp.`,
    steps: [
      R`$RC = ${Rk}\ \text{k}\Omega \times ${CnF}\ \text{nF} = ${sig(tau * 1000)}$ ms.`,
      R`The constant current $v_I/R = ${sig(vin / Rk * 1000)}\ \mu\text{A}$ charges $C$, so $dv_O/dt = -v_I/RC = -${vin}/${sig(tau * 1000)}\ \text{ms} = ${sig(slope)}$ V/ms.`,
      R`Reaching $-${vlim}$ V takes $${vlim}/${sig(Math.abs(slope))} = ${sig(t)}$ ms.`,
    ],
    solution: R`The output ramps down at $${sig(-slope)}$ V/ms and reaches $-${vlim}$ V after $${sig(t)}$ ms.`,
    source: 'The ideal op amp', sim: 'opamp-ideal',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- finite gain
const og1 = (() => {
  const R1 = 1, R2 = 49, A = 2e4;
  const beta = R1 / (R1 + R2), G = A / (1 + A * beta), Gi = 1 / beta, err = ((Gi - G) / Gi) * 100;
  return {
    id: 'og1', topic: 'opamp-ideal', lesson: 'opamp-gain', kind: 'num', level: 'core', title: 'Gain error from finite A',
    prompt: R`A noninverting amplifier has $R_1 = ${R1}\ \text{k}\Omega$ and $R_2 = ${R2}\ \text{k}\Omega$. The op amp's open-loop gain is $A = 2\times10^4$. Find the actual gain and the gain error in percent.`,
    fields: [{ label: R`$G$ (V/V)`, answer: G, tol: 0.001 }, { label: R`error (%)`, answer: err, tol: 0.03 }],
    hint: R`$G = \dfrac{A}{1 + A\beta}$ with $\beta = \dfrac{R_1}{R_1 + R_2}$.`,
    steps: [
      R`$\beta = ${R1}/(${R1} + ${R2}) = ${sig(beta)}$, so the ideal gain is $1/\beta = ${sig(Gi)}$.`,
      R`Loop gain: $A\beta = 2\times10^4 \times ${sig(beta)} = ${sig(A * beta)}$.`,
      R`$G = 2\times10^4/(1 + ${sig(A * beta)}) = ${sig(G, 5)}$ V/V.`,
      R`Error $= (${sig(Gi)} - ${sig(G, 5)})/${sig(Gi)} = ${sig(err)}\%$, close to $1/(A\beta) = ${sig(100 / (A * beta))}\%$.`,
    ],
    solution: R`$G = ${sig(G, 5)}$ V/V, about $${sig(err)}\%$ below the ideal $${sig(Gi)}$.`,
    source: 'Finite open-loop gain', sim: 'opamp-gain',
  } satisfies Problem;
})();

const og2 = (() => {
  const R1 = 5, R2 = 100, A = 5000;
  const ideal = -R2 / R1, ng = 1 + R2 / R1, G = ideal / (1 + ng / A);
  return {
    id: 'og2', topic: 'opamp-ideal', lesson: 'opamp-gain', kind: 'num', level: 'core', title: 'Inverting amplifier with finite A',
    prompt: R`An inverting amplifier has $R_1 = ${R1}\ \text{k}\Omega$ and $R_2 = ${R2}\ \text{k}\Omega$, built with an op amp whose gain is $A = ${A}$. Find the closed-loop gain.`,
    fields: [{ label: R`$G$ (V/V)`, answer: G, tol: 0.001 }],
    hint: R`For the inverting amplifier the noise gain $1 + R_2/R_1$ plays the role of $1/\beta$.`,
    steps: [
      R`Ideal gain $-R_2/R_1 = ${ideal}$; noise gain $1 + R_2/R_1 = ${ng}$.`,
      R`$G = \dfrac{-R_2/R_1}{1 + (1 + R_2/R_1)/A} = \dfrac{${ideal}}{1 + ${ng}/${A}} = \dfrac{${ideal}}{${sig(1 + ng / A, 5)}}$.`,
    ],
    solution: R`$G = ${sig(G, 5)}$ V/V, about $${sig((ng / A) * 100)}\%$ short of $${ideal}$.`,
    source: 'Finite open-loop gain', sim: 'opamp-gain',
  } satisfies Problem;
})();

const og3 = (() => {
  const Gi = 10, A = 1e5, Rid = 1e6, Ro = 100;
  const lg = A / Gi, Rin = Rid * (1 + lg), Rout = Ro / (1 + lg);
  return {
    id: 'og3', topic: 'opamp-ideal', lesson: 'opamp-gain', kind: 'num', level: 'core', title: 'What feedback does to resistances',
    prompt: R`A noninverting amplifier with an ideal gain of ${Gi} uses an op amp with $A = 10^5$, $R_{id} = 1\ \text{M}\Omega$ and $R_o = ${Ro}\ \Omega$. Estimate the closed-loop input and output resistances.`,
    fields: [{ label: R`$R_{in}$ (GΩ)`, answer: Rin / 1e9 }, { label: R`$R_{out}$ (mΩ)`, answer: Rout * 1e3 }],
    hint: R`Both improve by $(1 + A\beta)$: $R_{in} \approx R_{id}(1 + A\beta)$, $R_{out} \approx R_o/(1 + A\beta)$.`,
    steps: [
      R`$\beta = 1/${Gi}$, so $A\beta = 10^5/${Gi} = ${sig(lg)}$.`,
      R`$R_{in} \approx 1\ \text{M}\Omega \times ${sig(1 + lg, 5)} = ${sig(Rin / 1e9)}\ \text{G}\Omega$.`,
      R`$R_{out} \approx ${Ro}\ \Omega/${sig(1 + lg, 5)} = ${sig(Rout * 1e3)}\ \text{m}\Omega$.`,
    ],
    solution: R`$R_{in} \approx ${sig(Rin / 1e9)}\ \text{G}\Omega$ and $R_{out} \approx ${sig(Rout * 1e3)}\ \text{m}\Omega$.`,
    source: 'Finite open-loop gain',
  } satisfies Problem;
})();

const og4 = (() => {
  const Gi = 100, A1 = 1e4, A2 = 6e3, beta = 1 / Gi;
  const G1 = A1 / (1 + A1 * beta), G2 = A2 / (1 + A2 * beta), ch = ((G2 - G1) / G1) * 100;
  return {
    id: 'og4', topic: 'opamp-ideal', lesson: 'opamp-gain', kind: 'num', level: 'stretch', title: 'Desensitivity',
    prompt: R`An amplifier with ideal gain ${Gi} is built with an op amp whose gain is nominally $10^4$. On a cold day the op amp's gain falls 40% to $6000$. By what percentage does the closed-loop gain change?`,
    fields: [{ label: R`change in $G$ (%)`, answer: ch, tol: 0.03 }],
    hint: R`Work out $G = A/(1 + A\beta)$ for both values of $A$, with $\beta = 0.01$.`,
    steps: [
      R`Nominal: $G_1 = 10^4/(1 + 100) = ${sig(G1, 5)}$.`,
      R`Cold: $G_2 = 6000/(1 + 60) = ${sig(G2, 5)}$.`,
      R`Change: $(${sig(G2, 5)} - ${sig(G1, 5)})/${sig(G1, 5)} = ${sig(ch)}\%$. A 40% drop in $A$ moves $G$ by well under 1%.`,
    ],
    solution: R`The gain changes by $${sig(ch)}\%$. The estimate $\dfrac{dG}{G} = \dfrac{1}{1 + A\beta}\dfrac{dA}{A}$ gives $-40\%/101 = -0.40\%$; the exact figure is larger because 40% is not a small change.`,
    source: 'Finite open-loop gain',
  } satisfies Problem;
})();

const og5 = (() => {
  const Gi = 20, err = 0.001;
  const Amin = (1 / err - 1) * Gi;
  return {
    id: 'og5', topic: 'opamp-ideal', lesson: 'opamp-gain', kind: 'num', level: 'core', title: 'How much open-loop gain?',
    prompt: R`You need a noninverting gain of ${Gi} accurate to 0.1%. What is the smallest open-loop gain $A$ that achieves it?`,
    fields: [{ label: R`$A_{min}$`, answer: Amin }],
    hint: R`The fractional error is $\dfrac{1}{1 + A\beta}$. Set it equal to 0.001.`,
    steps: [
      R`$\dfrac{1}{1 + A\beta} = 0.001$ gives $A\beta = 999$.`,
      R`$\beta = 1/${Gi}$, so $A = 999 \times ${Gi} = ${sig(Amin, 5)}$.`,
    ],
    solution: R`$A \ge ${sig(Amin, 5)}$, roughly $2\times10^4$ (86 dB).`,
    source: 'Finite open-loop gain',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- bandwidth
const ob1 = (() => {
  const ft = 4e6, G = 20;
  const f3 = ft / G, tr = 2.2 / (2 * Math.PI * f3);
  return {
    id: 'ob1', topic: 'opamp-real', lesson: 'opamp-bw', kind: 'num', level: 'core', title: 'Closed-loop bandwidth and rise time',
    prompt: R`An op amp with $f_t = 4$ MHz (one pole) is used as a noninverting amplifier with a gain of ${G}. Find the 3 dB bandwidth and the 10–90% rise time of a small step.`,
    fields: [{ label: R`$f_{3\text{dB}}$ (kHz)`, answer: f3 / 1e3 }, { label: R`$t_r$ (µs)`, answer: tr * 1e6 }],
    hint: R`$f_{3\text{dB}} = \beta f_t$, and a single pole has $t_r = 2.2\tau = 2.2/(2\pi f_{3\text{dB}})$.`,
    steps: [
      R`$\beta = 1/${G}$, so $f_{3\text{dB}} = 4\ \text{MHz}/${G} = ${sig(f3 / 1e3)}$ kHz.`,
      R`$\tau = 1/(2\pi \times ${sig(f3 / 1e3)}\ \text{kHz}) = ${sig(1e6 / (2 * Math.PI * f3))}\ \mu\text{s}$.`,
      R`$t_r = 2.2\tau = ${sig(tr * 1e6)}\ \mu\text{s}$.`,
    ],
    solution: R`$f_{3\text{dB}} = ${sig(f3 / 1e3)}$ kHz and $t_r = ${sig(tr * 1e6)}\ \mu\text{s}$.`,
    source: 'Finite bandwidth', sim: 'opamp-bw',
  } satisfies Problem;
})();

const ob2 = (() => {
  const ft = 10e6, Ginv = 4;
  const f3 = ft / (1 + Ginv);
  return {
    id: 'ob2', topic: 'opamp-real', lesson: 'opamp-bw', kind: 'num', level: 'core', title: 'Inverting bandwidth',
    prompt: R`A 10 MHz GBW op amp is used as an inverting amplifier with a gain of $-${Ginv}$. What is its bandwidth?`,
    fields: [{ label: R`$f_{3\text{dB}}$ (MHz)`, answer: f3 / 1e6 }],
    hint: R`Use the noise gain $1 + R_2/R_1$, not the signal gain.`,
    steps: [R`Noise gain $= 1 + ${Ginv} = ${1 + Ginv}$.`, R`$f_{3\text{dB}} = 10\ \text{MHz}/${1 + Ginv} = ${sig(f3 / 1e6)}$ MHz.`],
    solution: R`$${sig(f3 / 1e6)}$ MHz, less than the $10/${Ginv} = ${sig(10 / Ginv)}$ MHz the signal gain alone would suggest.`,
    source: 'Finite bandwidth', sim: 'opamp-bw',
  } satisfies Problem;
})();

const ob3 = (() => {
  const ft = 1e6, f = 50e3, A0 = 2e5;
  return {
    id: 'ob3', topic: 'opamp-real', lesson: 'opamp-bw', kind: 'num', level: 'core', title: 'Reading the open-loop curve',
    prompt: R`An op amp has $A_0 = 2\times10^5$ and $f_t = 1$ MHz with a single pole. Find its open-loop gain at 50 kHz and the frequency of its dominant pole.`,
    fields: [{ label: R`$|A|$ at 50 kHz (V/V)`, answer: ft / f }, { label: R`$f_b$ (Hz)`, answer: ft / A0 }],
    hint: R`Above the pole, $|A| \approx f_t/f$. The pole sits at $f_b = f_t/A_0$.`,
    steps: [R`On the −20 dB/decade slope: $|A| \approx 10^6/(5\times10^4) = ${sig(ft / f)}$ V/V (26 dB).`, R`$f_b = 10^6/(2\times10^5) = ${sig(ft / A0)}$ Hz.`],
    solution: R`$|A| \approx ${sig(ft / f)}$ V/V at 50 kHz; $f_b = ${sig(ft / A0)}$ Hz.`,
    source: 'Finite bandwidth',
  } satisfies Problem;
})();

const ob4 = (() => {
  const ft = 1, f2 = 2; // MHz
  const pmFollow = 90 - deg(Math.atan(ft / f2)), pm10 = 90 - deg(Math.atan((ft / 10) / f2));
  return {
    id: 'ob4', topic: 'opamp-real', lesson: 'opamp-bw', kind: 'num', level: 'stretch', title: 'Phase margin with a second pole',
    prompt: R`An op amp has $f_t = 1$ MHz and a second pole at 2 MHz. Estimate the phase margin when it is used as a unity-gain follower, and as a noninverting amplifier with a gain of 10. Take the loop's crossover frequency as $\beta f_t$.`,
    fields: [{ label: R`PM, follower (°)`, answer: pmFollow, abs: 1 }, { label: R`PM, gain 10 (°)`, answer: pm10, abs: 1 }],
    hint: R`The dominant pole gives 90° of lag at crossover; the second pole adds $\tan^{-1}(f_c/f_2)$.`,
    steps: [
      R`$\text{PM} = 180^\circ - 90^\circ - \tan^{-1}(f_c/f_2)$.`,
      R`Follower: $\beta = 1$, $f_c = 1$ MHz, so $\text{PM} = 90^\circ - \tan^{-1}(0.5) = ${sig(pmFollow)}^\circ$.`,
      R`Gain of 10: $f_c = 100$ kHz, so $\text{PM} = 90^\circ - \tan^{-1}(0.05) = ${sig(pm10)}^\circ$.`,
    ],
    solution: R`About $${sig(pmFollow)}^\circ$ as a follower and $${sig(pm10)}^\circ$ at a gain of 10: less feedback, more margin.`,
    source: 'Finite bandwidth', sim: 'opamp-bw',
  } satisfies Problem;
})();

const ob5: Problem = {
  id: 'ob5', topic: 'opamp-real', lesson: 'opamp-bw', kind: 'mcq', level: 'core', title: 'Which is faster?',
  prompt: R`The same op amp is wired as a noninverting amplifier with gain $+2$ and as an inverting amplifier with gain $-1$. Which has the wider bandwidth?`,
  options: ['The noninverting +2', 'The inverting −1', 'They have the same bandwidth', 'It depends on the resistor values'],
  correct: 2,
  hint: R`Compare the noise gains $1 + R_2/R_1$.`,
  solution: R`Both have a noise gain of 2 ($+2$: $R_2 = R_1$; $-1$: also $R_2 = R_1$), so both have $f_{3\text{dB}} = f_t/2$.`,
  source: 'Finite bandwidth',
};

// ---------------------------------------------------------------- large signal
const ol1 = (() => {
  const SR = 2e6, Vp = 8;
  const f = SR / (2 * Math.PI * Vp);
  return {
    id: 'ol1', topic: 'opamp-real', lesson: 'opamp-large', kind: 'num', level: 'core', title: 'When does a sine slew?',
    prompt: R`An op amp with $SR = 2\ \text{V}/\mu\text{s}$ drives an 8 V peak sine. Above what frequency does the output start to slew?`,
    fields: [{ label: R`$f$ (kHz)`, answer: f / 1e3 }],
    hint: R`A sine's steepest slope is $\omega V_p$, at its zero crossings.`,
    steps: [R`Slewing starts when $2\pi f V_p = SR$.`, R`$f = \dfrac{2\times10^6}{2\pi \times 8} = ${sig(f / 1e3)}$ kHz.`],
    solution: R`Above about $${sig(f / 1e3)}$ kHz the sine turns into a triangle.`,
    source: 'Large-signal limits', sim: 'opamp-large',
  } satisfies Problem;
})();

const ol2 = (() => {
  const SR = 13e6, Vmax = 13;
  const fM = SR / (2 * Math.PI * Vmax);
  return {
    id: 'ol2', topic: 'opamp-real', lesson: 'opamp-large', kind: 'num', level: 'core', title: 'Full-power bandwidth',
    prompt: R`An op amp has $SR = 13\ \text{V}/\mu\text{s}$ and its output saturates at $\pm13$ V. Find its full-power bandwidth.`,
    fields: [{ label: R`$f_M$ (kHz)`, answer: fM / 1e3 }],
    hint: R`$f_M = \dfrac{SR}{2\pi V_{O,\max}}$.`,
    steps: [R`$f_M = \dfrac{13\times10^6}{2\pi\times13} = \dfrac{10^6}{2\pi} = ${sig(fM / 1e3)}$ kHz.`],
    solution: R`$f_M = ${sig(fM / 1e3)}$ kHz.`,
    source: 'Large-signal limits', sim: 'opamp-large',
  } satisfies Problem;
})();

const ol3 = (() => {
  const SR = 0.5e6, f = 100e3;
  const Vp = SR / (2 * Math.PI * f);
  return {
    id: 'ol3', topic: 'opamp-real', lesson: 'opamp-large', kind: 'num', level: 'core', title: 'Largest clean sine',
    prompt: R`A 741-style op amp has $SR = 0.5\ \text{V}/\mu\text{s}$. What is the largest sine amplitude it can deliver at 100 kHz without slewing?`,
    fields: [{ label: R`$V_p$ (V)`, answer: Vp }],
    hint: R`Rearrange $2\pi f V_p = SR$.`,
    steps: [R`$V_p = \dfrac{SR}{2\pi f} = \dfrac{0.5\times10^6}{2\pi\times10^5} = ${sig(Vp)}$ V.`],
    solution: R`About $${sig(Vp)}$ V peak.`,
    source: 'Large-signal limits', sim: 'opamp-large',
  } satisfies Problem;
})();

const ol4 = (() => {
  const SR = 1.5, dv = 6;
  return {
    id: 'ol4', topic: 'opamp-real', lesson: 'opamp-large', kind: 'num', level: 'core', title: 'A slewing step',
    prompt: R`An amplifier's output must step by ${dv} V. The op amp slews at $${SR}\ \text{V}/\mu\text{s}$. How long does the edge take, and how long would a ${dv * 2} V step take?`,
    fields: [{ label: R`${dv} V step (µs)`, answer: dv / SR }, { label: R`${dv * 2} V step (µs)`, answer: (2 * dv) / SR }],
    hint: R`A slewing edge is a straight ramp at $SR$.`,
    steps: [R`$t = \Delta v/SR = ${dv}/${SR} = ${sig(dv / SR)}\ \mu\text{s}$.`, R`Twice the step takes twice as long: $${sig((2 * dv) / SR)}\ \mu\text{s}$. A bandwidth-limited edge would not change with step size.`],
    solution: R`$${sig(dv / SR)}\ \mu\text{s}$ and $${sig((2 * dv) / SR)}\ \mu\text{s}$.`,
    source: 'Large-signal limits', sim: 'opamp-large',
  } satisfies Problem;
})();

const ol5 = (() => {
  const ft = 5e6, Vov = 0.2, VTt = 0.026;
  const srMos = 2 * Math.PI * ft * Vov / 1e6, srBjt = 2 * Math.PI * ft * 2 * VTt / 1e6;
  return {
    id: 'ol5', topic: 'opamp-real', lesson: 'opamp-large', kind: 'num', level: 'stretch', title: R`Slew rate from $f_t$`,
    prompt: R`Two op amps both have $f_t = 5$ MHz. One has a MOS input pair at $V_{OV} = 0.2$ V; the other a BJT pair ($V_T = 26$ mV). Using $SR = 2\pi f_t V_{OV}$ and its BJT form, find both slew rates.`,
    fields: [{ label: R`MOS $SR$ (V/µs)`, answer: srMos }, { label: R`BJT $SR$ (V/µs)`, answer: srBjt }],
    hint: R`For a BJT pair the role of $V_{OV}$ is played by $2V_T$.`,
    steps: [
      R`MOS: $SR = 2\pi \times 5\times10^6 \times 0.2 = ${sig(srMos)}\ \text{V}/\mu\text{s}$.`,
      R`BJT: $SR = 2\pi \times 5\times10^6 \times 0.052 = ${sig(srBjt)}\ \text{V}/\mu\text{s}$.`,
    ],
    solution: R`$${sig(srMos)}$ and $${sig(srBjt)}\ \text{V}/\mu\text{s}$: the MOS input slews about ${sig(srMos / srBjt, 2)} times faster for the same $f_t$.`,
    source: 'Large-signal limits',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- DC errors
const od1 = (() => {
  const Vos = 3, R1 = 1, R2 = 20;
  return {
    id: 'od1', topic: 'opamp-real', lesson: 'opamp-dc', kind: 'num', level: 'core', title: R`Output offset from $V_{OS}$`,
    prompt: R`An op amp with $V_{OS} = ${Vos}$ mV is used in a noninverting amplifier with $R_1 = ${R1}\ \text{k}\Omega$ and $R_2 = ${R2}\ \text{k}\Omega$. What output offset does $V_{OS}$ cause?`,
    fields: [{ label: R`$V_O$ (mV)`, answer: Vos * (1 + R2 / R1) }],
    hint: R`$V_{OS}$ is multiplied by the noise gain.`,
    steps: [R`Noise gain $= 1 + ${R2}/${R1} = ${1 + R2 / R1}$.`, R`$V_O = ${Vos}\ \text{mV} \times ${1 + R2 / R1} = ${Vos * (1 + R2 / R1)}$ mV.`],
    solution: R`$${Vos * (1 + R2 / R1)}$ mV.`,
    source: 'DC imperfections', sim: 'opamp-dc',
  } satisfies Problem;
})();

const od2 = (() => {
  const R1 = 10, R2 = 470, IB = 50, IOS = 5;
  const R3 = par(R1, R2);
  return {
    id: 'od2', topic: 'opamp-real', lesson: 'opamp-dc', kind: 'num', level: 'core', title: 'Bias current and its cure',
    prompt: R`An inverting amplifier has $R_1 = ${R1}\ \text{k}\Omega$ and $R_2 = ${R2}\ \text{k}\Omega$. The op amp has $I_B = ${IB}$ nA and $I_{OS} = ${IOS}$ nA. Find the output error from bias current, the compensation resistor $R_3$, and the error that remains with it.`,
    fields: [{ label: R`error, no $R_3$ (mV)`, answer: (IB * R2) / 1e3 }, { label: R`$R_3$ (kΩ)`, answer: R3 }, { label: R`error with $R_3$ (mV)`, answer: (IOS * R2) / 1e3 }],
    hint: R`Without compensation $V_O \approx I_BR_2$. With $R_3 = R_1\|R_2$ only $I_{OS}R_2$ remains.`,
    steps: [
      R`$V_O = I_BR_2 = ${IB}\ \text{nA} \times ${R2}\ \text{k}\Omega = ${sig((IB * R2) / 1e3)}$ mV.`,
      R`$R_3 = R_1\|R_2 = \dfrac{${R1}\times${R2}}{${R1 + R2}} = ${sig(R3)}\ \text{k}\Omega$.`,
      R`Residual: $I_{OS}R_2 = ${IOS}\ \text{nA} \times ${R2}\ \text{k}\Omega = ${sig((IOS * R2) / 1e3)}$ mV.`,
    ],
    solution: R`$${sig((IB * R2) / 1e3)}$ mV uncompensated; $R_3 = ${sig(R3)}\ \text{k}\Omega$ cuts it to $${sig((IOS * R2) / 1e3)}$ mV.`,
    source: 'DC imperfections', sim: 'opamp-dc',
  } satisfies Problem;
})();

const od3 = (() => {
  const cmrrDb = 90, vcm = 2;
  const vin = (vcm / 10 ** (cmrrDb / 20)) * 1e6;
  return {
    id: 'od3', topic: 'opamp-real', lesson: 'opamp-dc', kind: 'num', level: 'core', title: 'CMRR as an input error',
    prompt: R`An op amp has a CMRR of ${cmrrDb} dB. Its inputs both sit at ${vcm} V. What differential input error does this look like?`,
    fields: [{ label: R`equivalent input (µV)`, answer: vin }],
    hint: R`Convert dB to a ratio: $10^{90/20}$.`,
    steps: [R`$\text{CMRR} = 10^{${cmrrDb}/20} = ${sig(10 ** (cmrrDb / 20))}$.`, R`$v_{err} = ${vcm}\ \text{V}/${sig(10 ** (cmrrDb / 20))} = ${sig(vin)}\ \mu\text{V}$.`],
    solution: R`About $${sig(vin)}\ \mu\text{V}$, which then gets multiplied by the noise gain like $V_{OS}$.`,
    source: 'DC imperfections', sim: 'opamp-dc',
  } satisfies Problem;
})();

const od4 = (() => {
  const R1 = 2, R2 = 100, Vos = 1, IOS = 20;
  const a = Vos * (1 + R2 / R1), b = (IOS * R2) / 1e3;
  return {
    id: 'od4', topic: 'opamp-real', lesson: 'opamp-dc', kind: 'num', level: 'stretch', title: 'Worst-case offset budget',
    prompt: R`An inverting amplifier has $R_1 = ${R1}\ \text{k}\Omega$ and $R_2 = ${R2}\ \text{k}\Omega$, with bias-current compensation fitted. The op amp has $V_{OS} = ${Vos}$ mV, $I_B = 200$ nA and $I_{OS} = ${IOS}$ nA. Find the worst-case output offset.`,
    fields: [{ label: R`$V_O$ (mV)`, answer: a + b }],
    hint: R`Add $V_{OS}(1 + R_2/R_1)$ and $I_{OS}R_2$ with the same sign.`,
    steps: [R`$V_{OS}$ term: $${Vos}\ \text{mV} \times ${1 + R2 / R1} = ${sig(a)}$ mV.`, R`Compensated bias term: $${IOS}\ \text{nA} \times ${R2}\ \text{k}\Omega = ${sig(b)}$ mV.`, R`Worst case: $${sig(a)} + ${sig(b)} = ${sig(a + b)}$ mV.`],
    solution: R`$${sig(a + b)}$ mV, dominated by $V_{OS}$.`,
    source: 'DC imperfections', sim: 'opamp-dc',
  } satisfies Problem;
})();

const od5: Problem = {
  id: 'od5', topic: 'opamp-real', lesson: 'opamp-dc', kind: 'mcq', level: 'core', title: 'The missing DC path',
  prompt: R`A noninverting amplifier's input is AC-coupled through a capacitor, with nothing else connected to $v_+$. The output drifts slowly to a supply rail. Why?`,
  options: ['The capacitor leaks', 'The input bias current has no DC path, so it charges the capacitor', 'The offset voltage is too large', 'The slew rate is too low'],
  correct: 1,
  hint: R`Where can $I_{B2}$ flow?`,
  solution: R`$I_{B2}$ can only flow into the capacitor, so $v_+$ ramps until the output saturates. A resistor from $v_+$ to ground (ideally equal to $R_1\|R_2$) fixes it.`,
  source: 'DC imperfections',
};

export const OPAMP_PROBLEMS: Problem[] = [oi1, oi2, oi3, oi4, oi5, og1, og2, og3, og4, og5, ob1, ob2, ob3, ob4, ob5, ol1, ol2, ol3, ol4, ol5, od1, od2, od3, od4, od5];
