// Mastery Lab: small-signal models, the CS amplifier, high-frequency response and the two-stage op amp.
import type { Problem } from './problems';
import { R, VT, sig, par, deg } from './fmt';

// ---------------------------------------------------------------- small signal
const ss1 = (() => {
  const kWL = 4e-3, ID = 0.5e-3;
  const Vov = Math.sqrt((2 * ID) / kWL), gm = (2 * ID) / Vov;
  return {
    id: 'ss1', topic: 'amps', lesson: 'small-signal', kind: 'num', level: 'core', title: R`Finding $g_m$ from the bias`,
    prompt: R`A MOSFET with $k_n'W/L = 4\ \text{mA/V}^2$ is biased in saturation at $I_D = 0.5$ mA. Find its overdrive and $g_m$.`,
    fields: [{ label: R`$V_{OV}$ (V)`, answer: Vov }, { label: R`$g_m$ (mA/V)`, answer: gm * 1e3 }],
    hint: R`$I_D = \tfrac12 k_n'\tfrac{W}{L}V_{OV}^2$; then any of the three forms of $g_m$.`,
    steps: [
      R`$V_{OV} = \sqrt{2I_D/(k_n'W/L)} = \sqrt{1\ \text{mA}/4\ \text{mA/V}^2} = ${sig(Vov)}$ V.`,
      R`$g_m = 2I_D/V_{OV} = 1\ \text{mA}/${sig(Vov)}\ \text{V} = ${sig(gm * 1e3)}$ mA/V.`,
      R`Check: $\sqrt{2k_n'\tfrac{W}{L}I_D} = \sqrt{2 \times 4\times10^{-3} \times 0.5\times10^{-3}} = ${sig(Math.sqrt(2 * kWL * ID) * 1e3)}$ mA/V.`,
    ],
    solution: R`$V_{OV} = ${sig(Vov)}$ V and $g_m = ${sig(gm * 1e3)}$ mA/V.`,
    source: 'Small-signal models', sim: 'small-signal',
  } satisfies Problem;
})();

const ss2: Problem = {
  id: 'ss2', topic: 'amps', lesson: 'small-signal', kind: 'mcq', level: 'core', title: R`Scaling $g_m$`,
  prompt: R`A MOSFET's bias current is held fixed while its $W/L$ is made four times larger. What happens to $g_m$?`,
  options: ['It stays the same', 'It doubles', 'It quadruples', 'It halves'],
  correct: 1,
  hint: R`Use the form of $g_m$ that contains $W/L$ and $I_D$.`,
  solution: R`$g_m = \sqrt{2k_n'(W/L)I_D}$, so four times the $W/L$ gives $\sqrt4 = 2$ times the $g_m$. The overdrive halves.`,
  source: 'Small-signal models',
};

const ss3 = (() => {
  const Vov = 0.25, Vp = 0.02;
  const mos = (Vp / (4 * Vov)) * 100, bjt = (Vp / (4 * VT)) * 100;
  return {
    id: 'ss3', topic: 'amps', lesson: 'small-signal', kind: 'num', level: 'core', title: 'Second-harmonic distortion',
    prompt: R`A 20 mV peak sine drives a MOSFET biased at $V_{OV} = ${Vov}$ V, and separately a BJT ($V_T = 25.9$ mV). Find the second-harmonic distortion of each.`,
    fields: [{ label: R`MOSFET $HD_2$ (%)`, answer: mos }, { label: R`BJT $HD_2$ (%)`, answer: bjt }],
    hint: R`$HD_2 = V_p/(4V_{OV})$ for the MOSFET and $V_p/(4V_T)$ for the BJT.`,
    steps: [R`MOSFET: $20\ \text{mV}/(4\times250\ \text{mV}) = ${sig(mos)}\%$.`, R`BJT: $20\ \text{mV}/(4\times25.9\ \text{mV}) = ${sig(bjt)}\%$: this signal is far too big to be "small" for a BJT.`],
    solution: R`$${sig(mos)}\%$ for the MOSFET and $${sig(bjt)}\%$ for the BJT.`,
    source: 'Small-signal models', sim: 'small-signal',
  } satisfies Problem;
})();

const ss4 = (() => {
  const Vov = 0.3;
  return {
    id: 'ss4', topic: 'amps', lesson: 'small-signal', kind: 'num', level: 'core', title: 'How small is small?',
    prompt: R`What is the largest input peak each device can take for 1% second-harmonic distortion: a BJT ($V_T = 25.9$ mV), and a MOSFET at $V_{OV} = ${Vov}$ V?`,
    fields: [{ label: R`BJT (mV)`, answer: 0.04 * VT * 1e3 }, { label: R`MOSFET (mV)`, answer: 0.04 * Vov * 1e3 }],
    hint: R`Set $HD_2 = 0.01$ and solve for $V_p$.`,
    steps: [R`$V_p = 4 \times 0.01 \times V_T = 0.04 \times 25.9\ \text{mV} = ${sig(0.04 * VT * 1e3)}$ mV for the BJT.`, R`$V_p = 0.04 \times ${Vov * 1000}\ \text{mV} = ${sig(0.04 * Vov * 1e3)}$ mV for the MOSFET.`],
    solution: R`About $${sig(0.04 * VT * 1e3)}$ mV for the BJT and $${sig(0.04 * Vov * 1e3)}$ mV for the MOSFET.`,
    source: 'Small-signal models', sim: 'small-signal',
  } satisfies Problem;
})();

const ss5 = (() => {
  const IC = 1e-3, beta = 100;
  const gm = IC / VT, re = (beta / (beta + 1)) / gm, rpi = beta / gm;
  return {
    id: 'ss5', topic: 'amps', lesson: 'small-signal', kind: 'num', level: 'core', title: R`$r_e$ and $r_\pi$`,
    prompt: R`A BJT with $\beta = ${beta}$ runs at $I_C = 1$ mA. Find $r_e$ (for the T model) and $r_\pi$ (for the hybrid-π model). $V_T = 25.9$ mV.`,
    fields: [{ label: R`$r_e$ (Ω)`, answer: re }, { label: R`$r_\pi$ (kΩ)`, answer: rpi / 1e3 }],
    hint: R`$r_e = \alpha/g_m$ and $r_\pi = \beta/g_m = (\beta + 1)r_e$.`,
    steps: [R`$g_m = 1\ \text{mA}/25.9\ \text{mV} = ${sig(gm * 1e3)}$ mA/V.`, R`$r_e = \alpha/g_m = (100/101) \times 25.9\ \Omega = ${sig(re)}\ \Omega$.`, R`$r_\pi = 100/${sig(gm * 1e3)}\ \text{mA/V} = ${sig(rpi / 1e3)}\ \text{k}\Omega$, which is $(\beta + 1)r_e$.`],
    solution: R`$r_e = ${sig(re)}\ \Omega$ and $r_\pi = ${sig(rpi / 1e3)}\ \text{k}\Omega$.`,
    source: 'Small-signal models',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- CS amplifier
const cs1 = (() => {
  const gm = 1.5e-3, RD = 8e3, ro = 40e3;
  const Av = -gm * par(RD, ro);
  return {
    id: 'cs1', topic: 'amps', lesson: 'cs-amp', kind: 'num', level: 'core', title: R`Gain with $r_o$`,
    prompt: R`A common-source stage has $g_m = 1.5$ mA/V, $R_D = 8\ \text{k}\Omega$ and $r_o = 40\ \text{k}\Omega$. Find the voltage gain.`,
    fields: [{ label: R`$A_v$ (V/V)`, answer: Av }],
    hint: R`$A_v = -g_m(R_D\|r_o)$.`,
    steps: [R`$R_D\|r_o = \dfrac{8\times40}{48}\ \text{k}\Omega = ${sig(par(RD, ro) / 1e3)}\ \text{k}\Omega$.`, R`$A_v = -1.5\ \text{mA/V} \times ${sig(par(RD, ro) / 1e3)}\ \text{k}\Omega = ${sig(Av)}$ V/V.`],
    solution: R`$A_v = ${sig(Av)}$ V/V.`,
    source: 'The common-source amplifier', sim: 'cs-amp',
  } satisfies Problem;
})();

const cs2 = (() => {
  const VDD = 1.8, kWL = 4e-3, Vt = 0.45, VGS = 0.65, RD = 10e3;
  const Vov = VGS - Vt, ID = 0.5 * kWL * Vov * Vov, VD = VDD - ID * RD, gm = (2 * ID) / Vov;
  return {
    id: 'cs2', topic: 'amps', lesson: 'cs-amp', kind: 'num', level: 'core', title: 'Bias point and gain',
    prompt: R`A CS amplifier has $V_{DD} = ${VDD}$ V, $R_D = 10\ \text{k}\Omega$, $k_n'W/L = 4\ \text{mA/V}^2$, $V_t = ${Vt}$ V and $V_{GS} = ${VGS}$ V. Ignoring λ, find $I_D$, $V_D$ and the small-signal gain.`,
    fields: [{ label: R`$I_D$ (µA)`, answer: ID * 1e6 }, { label: R`$V_D$ (V)`, answer: VD }, { label: R`$A_v$ (V/V)`, answer: -gm * RD }],
    hint: R`Square law for $I_D$, then $V_D = V_{DD} - I_DR_D$; check $V_D > V_{OV}$; then $A_v = -g_mR_D$.`,
    steps: [
      R`$V_{OV} = ${sig(Vov)}$ V, so $I_D = \tfrac12 \times 4\ \text{mA/V}^2 \times ${sig(Vov)}^2 = ${sig(ID * 1e6)}\ \mu\text{A}$.`,
      R`$V_D = ${VDD} - ${sig(ID * 1e6)}\ \mu\text{A} \times 10\ \text{k}\Omega = ${sig(VD)}$ V, above $V_{OV}$: saturated.`,
      R`$g_m = 2I_D/V_{OV} = ${sig(gm * 1e3)}$ mA/V, so $A_v = -${sig(gm * 1e3)} \times 10 = ${sig(-gm * RD)}$ V/V.`,
    ],
    solution: R`$I_D = ${sig(ID * 1e6)}\ \mu\text{A}$, $V_D = ${sig(VD)}$ V, $A_v = ${sig(-gm * RD)}$ V/V.`,
    source: 'The common-source amplifier', sim: 'cs-amp',
  } satisfies Problem;
})();

const cs3 = (() => {
  const gm = 2e-3, RD = 10e3, RS = 1e3;
  const Av = (-gm * RD) / (1 + gm * RS);
  return {
    id: 'cs3', topic: 'amps', lesson: 'cs-amp', kind: 'num', level: 'core', title: 'Source degeneration',
    prompt: R`A CS stage with $g_m = 2$ mA/V and $R_D = 10\ \text{k}\Omega$ gets a $1\ \text{k}\Omega$ source resistor. Find the gain with and without it.`,
    fields: [{ label: R`without $R_s$ (V/V)`, answer: -gm * RD }, { label: R`with $R_s$ (V/V)`, answer: Av }],
    hint: R`$A_v = -\dfrac{g_mR_D}{1 + g_mR_s}$.`,
    steps: [R`Without: $-g_mR_D = -20$ V/V.`, R`$1 + g_mR_s = 1 + 2 = 3$, so with it: $-20/3 = ${sig(Av)}$ V/V.`],
    solution: R`$-20$ V/V without and $${sig(Av)}$ V/V with degeneration: a third of the gain, but more linear and less sensitive to $g_m$.`,
    source: 'The common-source amplifier', sim: 'cs-amp',
  } satisfies Problem;
})();

const cs4 = (() => {
  const VDD = 1.8, VD = 1.2, Vov = 0.2;
  const up = VDD - VD, down = VD - Vov;
  return {
    id: 'cs4', topic: 'amps', lesson: 'cs-amp', kind: 'num', level: 'core', title: 'Output swing',
    prompt: R`A CS stage runs from ${VDD} V with its drain biased at ${VD} V and $V_{OV} = ${Vov}$ V. How far can the output rise before cutoff and fall before triode? What is the largest symmetric swing?`,
    fields: [{ label: R`up (V)`, answer: up }, { label: R`down (V)`, answer: down }, { label: R`symmetric peak (V)`, answer: Math.min(up, down) }],
    hint: R`The output tops out at $V_{DD}$ and bottoms out near $V_{OV}$.`,
    steps: [R`Up: $${VDD} - ${VD} = ${sig(up)}$ V.`, R`Down: $${VD} - ${Vov} = ${sig(down)}$ V.`, R`A symmetric sine is limited by the smaller: $${sig(Math.min(up, down))}$ V peak. Moving the bias down to $(${VDD} + ${Vov})/2 = ${sig((VDD + Vov) / 2)}$ V would allow $${sig((VDD - Vov) / 2)}$ V.`],
    solution: R`$${sig(up)}$ V up, $${sig(down)}$ V down, so $${sig(Math.min(up, down))}$ V peak symmetric.`,
    source: 'The common-source amplifier', sim: 'cs-amp',
  } satisfies Problem;
})();

const cs5 = (() => {
  const gm = 4e-3, RL = 2e3;
  return {
    id: 'cs5', topic: 'amps', lesson: 'cs-amp', kind: 'num', level: 'core', title: 'Follower and common gate',
    prompt: R`A MOSFET has $g_m = 4$ mA/V (ignore $r_o$ and the body effect). Used as a source follower driving $R_L = 2\ \text{k}\Omega$, what is its gain? Used as a common-gate stage, what input resistance does it present?`,
    fields: [{ label: R`follower gain (V/V)`, answer: RL / (RL + 1 / gm) }, { label: R`CG $R_{in}$ (Ω)`, answer: 1 / gm }],
    hint: R`Looking into the source you see $1/g_m$.`,
    steps: [R`$1/g_m = 250\ \Omega$.`, R`Follower: a divider of $R_L$ against $1/g_m$: $\dfrac{2000}{2000 + 250} = ${sig(RL / (RL + 1 / gm))}$ V/V.`, R`Common gate: the signal enters at the source, $R_{in} = 1/g_m = 250\ \Omega$.`],
    solution: R`Follower gain $${sig(RL / (RL + 1 / gm))}$ V/V; common-gate input resistance $250\ \Omega$.`,
    source: 'The common-source amplifier',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- high frequency
const hf1 = (() => {
  const Cgs = 80, Cgd = 15, A = 25;
  return {
    id: 'hf1', topic: 'freq', lesson: 'miller', kind: 'num', level: 'core', title: 'Miller capacitance',
    prompt: R`A CS stage has $C_{gs} = ${Cgs}$ fF, $C_{gd} = ${Cgd}$ fF and a midband gain of $-${A}$. Find its input capacitance.`,
    fields: [{ label: R`$C_{in}$ (fF)`, answer: Cgs + Cgd * (1 + A) }],
    hint: R`$C_{in} = C_{gs} + C_{gd}(1 + g_mR_L')$.`,
    steps: [R`Miller multiplier: $1 + ${A} = ${1 + A}$, so $C_{gd}$ looks like $${Cgd} \times ${1 + A} = ${Cgd * (1 + A)}$ fF.`, R`$C_{in} = ${Cgs} + ${Cgd * (1 + A)} = ${Cgs + Cgd * (1 + A)}$ fF.`],
    solution: R`$C_{in} = ${Cgs + Cgd * (1 + A)}$ fF, more than five times $C_{gs}$.`,
    source: 'High-frequency response', sim: 'miller',
  } satisfies Problem;
})();

const hf2 = (() => {
  const Rsig = 20e3, Cin = 470e-15;
  const f = 1 / (2 * Math.PI * Rsig * Cin);
  return {
    id: 'hf2', topic: 'freq', lesson: 'miller', kind: 'num', level: 'core', title: 'The input pole',
    prompt: R`That stage ($C_{in} = 470$ fF) is driven from $R_{sig} = 20\ \text{k}\Omega$. Where is its input pole?`,
    fields: [{ label: R`$f_{P1}$ (MHz)`, answer: f / 1e6 }],
    hint: R`$f_{P1} = 1/(2\pi R_{sig}C_{in})$.`,
    steps: [R`$R_{sig}C_{in} = 20\ \text{k}\Omega \times 470\ \text{fF} = ${sig(Rsig * Cin * 1e9)}$ ns.`, R`$f_{P1} = 1/(2\pi \times ${sig(Rsig * Cin * 1e9)}\ \text{ns}) = ${sig(f / 1e6)}$ MHz.`],
    solution: R`$f_{P1} \approx ${sig(f / 1e6)}$ MHz.`,
    source: 'High-frequency response', sim: 'miller',
  } satisfies Problem;
})();

const hf3 = (() => {
  const Rsig = 10e3, RL = 5e3, gm = 4e-3, Cgs = 50e-15, Cgd = 10e-15, CL = 100e-15;
  const b1 = Rsig * (Cgs + Cgd * (1 + gm * RL)) + RL * (CL + Cgd), fH = 1 / (2 * Math.PI * b1);
  return {
    id: 'hf3', topic: 'freq', lesson: 'miller', kind: 'num', level: 'stretch', title: 'Open-circuit time constants',
    prompt: R`A CS stage has $g_m = 4$ mA/V, $R_L' = 5\ \text{k}\Omega$, $R_{sig} = 10\ \text{k}\Omega$, $C_{gs} = 50$ fF, $C_{gd} = 10$ fF and $C_L = 100$ fF. Find $b_1$ and estimate $f_H$.`,
    fields: [{ label: R`$b_1$ (ns)`, answer: b1 * 1e9 }, { label: R`$f_H$ (MHz)`, answer: fH / 1e6 }],
    hint: R`$b_1 = R_{sig}[C_{gs} + C_{gd}(1 + g_mR_L')] + R_L'(C_L + C_{gd})$, then $f_H \approx 1/(2\pi b_1)$.`,
    steps: [
      R`Gain $g_mR_L' = 20$, so the input term is $10\ \text{k}\Omega \times (50 + 10\times21)\ \text{fF} = 10\ \text{k}\Omega \times 260\ \text{fF} = 2.6$ ns.`,
      R`Output term: $5\ \text{k}\Omega \times 110\ \text{fF} = 0.55$ ns.`,
      R`$b_1 = ${sig(b1 * 1e9)}$ ns and $f_H \approx 1/(2\pi \times ${sig(b1 * 1e9)}\ \text{ns}) = ${sig(fH / 1e6)}$ MHz.`,
    ],
    solution: R`$b_1 = ${sig(b1 * 1e9)}$ ns, $f_H \approx ${sig(fH / 1e6)}$ MHz. The input (Miller) term dominates.`,
    source: 'High-frequency response', sim: 'miller',
  } satisfies Problem;
})();

const hf4 = (() => {
  const gm = 2e-3, Cgs = 100e-15, Cgd = 20e-15;
  const fT = gm / (2 * Math.PI * (Cgs + Cgd));
  return {
    id: 'hf4', topic: 'freq', lesson: 'miller', kind: 'num', level: 'core', title: R`Transition frequency $f_T$`,
    prompt: R`A MOSFET has $g_m = 2$ mA/V, $C_{gs} = 100$ fF and $C_{gd} = 20$ fF. Find its $f_T$.`,
    fields: [{ label: R`$f_T$ (GHz)`, answer: fT / 1e9 }],
    hint: R`$f_T = g_m/[2\pi(C_{gs} + C_{gd})]$.`,
    steps: [R`$f_T = \dfrac{2\times10^{-3}}{2\pi \times 120\times10^{-15}} = ${sig(fT / 1e9)}$ GHz.`],
    solution: R`$f_T \approx ${sig(fT / 1e9)}$ GHz.`,
    source: 'High-frequency response',
  } satisfies Problem;
})();

const hf5: Problem = {
  id: 'hf5', topic: 'freq', lesson: 'miller', kind: 'mcq', level: 'core', title: 'Beating the Miller effect',
  prompt: R`Which change most directly removes the Miller multiplication of $C_{gd}$ at the input of a gain stage?`,
  options: ['Doubling the drain resistor', 'Putting a common-gate stage on top (a cascode)', 'Lowering the source resistance to zero', 'Adding a larger load capacitor'],
  correct: 1,
  hint: R`The multiplier is $1 + $ (gain from gate to drain). What makes that gain small?`,
  solution: R`In a cascode the CS transistor's drain sees the low resistance $1/g_m$ of the common-gate device, so the gain from its gate to its drain is only about 1 and $C_{gd}$ is barely multiplied. Lowering $R_{sig}$ moves the pole up but doesn't remove the multiplication.`,
  source: 'High-frequency response', sim: 'miller',
};

// ---------------------------------------------------------------- two-stage op amp
const I1 = 20e-6, Vov1 = 0.15, lam = 0.1, Cc = 1.5e-12;
const gm1 = (2 * (I1 / 2)) / Vov1, ro2 = 1 / (lam * (I1 / 2)), A1 = gm1 * par(ro2, ro2), ft2 = gm1 / (2 * Math.PI * Cc);

const ts1: Problem = {
  id: 'ts1', topic: 'freq', lesson: 'two-stage', kind: 'num', level: 'core', title: 'First-stage gain',
  prompt: R`A two-stage op amp's input pair has a tail current of 20 µA and $V_{OV1} = ${Vov1}$ V. All devices have $\lambda = ${lam}\ \text{V}^{-1}$. Find $g_{m1}$ and the first-stage gain $A_1 = g_{m1}(r_{o2}\|r_{o4})$.`,
  fields: [{ label: R`$g_{m1}$ (µA/V)`, answer: gm1 * 1e6 }, { label: R`$A_1$ (V/V)`, answer: A1 }],
  hint: R`Each side of the pair carries half the tail current.`,
  steps: [R`Each input device carries 10 µA, so $g_{m1} = 2\times10\ \mu\text{A}/${Vov1}\ \text{V} = ${sig(gm1 * 1e6)}\ \mu\text{A/V}$.`, R`$r_{o2} = r_{o4} = 1/(${lam}\times10\ \mu\text{A}) = ${sig(ro2 / 1e6)}\ \text{M}\Omega$, in parallel $${sig(par(ro2, ro2) / 1e3)}\ \text{k}\Omega$.`, R`$A_1 = ${sig(gm1 * 1e6)}\ \mu\text{A/V} \times ${sig(par(ro2, ro2) / 1e3)}\ \text{k}\Omega = ${sig(A1)}$ V/V.`],
  solution: R`$g_{m1} = ${sig(gm1 * 1e6)}\ \mu\text{A/V}$ and $A_1 = ${sig(A1)}$ V/V.`,
  source: 'The two-stage CMOS op amp', sim: 'two-stage',
};

const ts2: Problem = {
  id: 'ts2', topic: 'freq', lesson: 'two-stage', kind: 'num', level: 'core', title: 'Unity-gain frequency and slew rate',
  prompt: R`The same op amp ($g_{m1} = ${sig(gm1 * 1e6)}\ \mu\text{A/V}$, tail current 20 µA) uses $C_c = 1.5$ pF. Find $f_t$ and the slew rate.`,
  fields: [{ label: R`$f_t$ (MHz)`, answer: ft2 / 1e6 }, { label: R`$SR$ (V/µs)`, answer: I1 / Cc / 1e6 }],
  hint: R`$f_t = g_{m1}/(2\pi C_c)$ and $SR = I/C_c$.`,
  steps: [R`$f_t = \dfrac{${sig(gm1 * 1e6)}\times10^{-6}}{2\pi\times1.5\times10^{-12}} = ${sig(ft2 / 1e6)}$ MHz.`, R`$SR = 20\ \mu\text{A}/1.5\ \text{pF} = ${sig(I1 / Cc / 1e6)}\ \text{V}/\mu\text{s}$.`],
  solution: R`$f_t \approx ${sig(ft2 / 1e6)}$ MHz and $SR \approx ${sig(I1 / Cc / 1e6)}\ \text{V}/\mu\text{s}$.`,
  source: 'The two-stage CMOS op amp', sim: 'two-stage',
};

const ts3 = (() => {
  const ft = 10, fp2 = 30, fz = 100;
  const pm = 90 - deg(Math.atan(ft / fp2)) - deg(Math.atan(ft / fz));
  return {
    id: 'ts3', topic: 'freq', lesson: 'two-stage', kind: 'num', level: 'core', title: 'Phase margin',
    prompt: R`An op amp has $f_t = ${ft}$ MHz, its second pole at ${fp2} MHz and a right-half-plane zero at ${fz} MHz. Estimate its phase margin as a unity-gain follower.`,
    fields: [{ label: R`PM (°)`, answer: pm, abs: 1 }],
    hint: R`$\text{PM} \approx 90^\circ - \tan^{-1}(f_t/f_{P2}) - \tan^{-1}(f_t/f_Z)$: the RHP zero adds lag, like a pole.`,
    steps: [R`$\tan^{-1}(${ft}/${fp2}) = ${sig(deg(Math.atan(ft / fp2)))}^\circ$ and $\tan^{-1}(${ft}/${fz}) = ${sig(deg(Math.atan(ft / fz)))}^\circ$.`, R`$\text{PM} \approx 90 - ${sig(deg(Math.atan(ft / fp2)))} - ${sig(deg(Math.atan(ft / fz)))} = ${sig(pm)}^\circ$.`],
    solution: R`About $${sig(pm)}^\circ$: comfortable.`,
    source: 'The two-stage CMOS op amp', sim: 'two-stage',
  } satisfies Problem;
})();

const ts4 = (() => {
  const ft = 20e6, CL = 4e-12;
  const gm6 = 2.2 * ft * 2 * Math.PI * CL;
  return {
    id: 'ts4', topic: 'freq', lesson: 'two-stage', kind: 'num', level: 'stretch', title: R`Sizing $g_{m6}$`,
    prompt: R`You want $f_t = 20$ MHz with about 60° of phase margin, driving $C_L = 4$ pF. Using $f_{P2} \approx g_{m6}/(2\pi C_L) \ge 2.2f_t$, what $g_{m6}$ is needed?`,
    fields: [{ label: R`$g_{m6}$ (mA/V)`, answer: gm6 * 1e3 }],
    hint: R`Set $g_{m6}/(2\pi C_L) = 2.2 \times 20$ MHz.`,
    steps: [R`$f_{P2} = 2.2 \times 20\ \text{MHz} = 44$ MHz.`, R`$g_{m6} = 2\pi \times 44\times10^6 \times 4\times10^{-12} = ${sig(gm6 * 1e3)}$ mA/V.`],
    solution: R`$g_{m6} \approx ${sig(gm6 * 1e3)}$ mA/V. At $V_{OV6} = 0.2$ V that means $I_6 = g_{m6}V_{OV6}/2 \approx ${sig((gm6 * 0.2) / 2 * 1e6)}\ \mu\text{A}$.`,
    source: 'The two-stage CMOS op amp', sim: 'two-stage',
  } satisfies Problem;
})();

const ts5: Problem = {
  id: 'ts5', topic: 'freq', lesson: 'two-stage', kind: 'mcq', level: 'core', title: R`What $C_c$ trades`,
  prompt: R`A designer doubles the compensation capacitor $C_c$ of a two-stage op amp. Which pair of changes follows?`,
  options: [R`$f_t$ doubles and the slew rate doubles`, R`$f_t$ halves and the phase margin improves`, R`$f_t$ halves and the DC gain halves`, R`Nothing changes but the RHP zero`],
  correct: 1,
  hint: R`$f_t = g_{m1}/(2\pi C_c)$, while $f_{P2}$ depends on $g_{m6}$ and the load, not on $C_c$.`,
  solution: R`$f_t$ halves, so it sits further below $f_{P2}$ and the zero: the phase margin improves. The slew rate $I/C_c$ halves too, and the DC gain is unchanged.`,
  source: 'The two-stage CMOS op amp', sim: 'two-stage',
};

export const AMP_PROBLEMS: Problem[] = [ss1, ss2, ss3, ss4, ss5, cs1, cs2, cs3, cs4, cs5, hf1, hf2, hf3, hf4, hf5, ts1, ts2, ts3, ts4, ts5];
