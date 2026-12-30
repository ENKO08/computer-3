// Mastery Lab: the CMOS inverter, delay and power, and fabrication.
import type { Problem } from './problems';
import { R, VT, sig } from './fmt';

// ---------------------------------------------------------------- VTC
const VDD = 1.2, Vt = 0.35, kn = 300e-6, kp = 120e-6;

const cv1 = (() => {
  const r = Math.sqrt(kp / kn), VM = (Vt + r * (VDD - Vt)) / (1 + r);
  return {
    id: 'cv1', topic: 'cmos', lesson: 'cmos-vtc', kind: 'num', level: 'core', title: R`Switching threshold $V_M$`,
    prompt: R`An inverter runs from ${VDD} V with $V_{tn} = |V_{tp}| = ${Vt}$ V, $k_n' = 300$ and $k_p' = 120\ \mu\text{A/V}^2$, and equal $W/L$ for both transistors. Find $V_M$.`,
    fields: [{ label: R`$V_M$ (V)`, answer: VM }],
    hint: R`$V_M = \dfrac{V_{tn} + r(V_{DD} - |V_{tp}|)}{1 + r}$ with $r = \sqrt{\dfrac{k_p'(W/L)_p}{k_n'(W/L)_n}}$.`,
    steps: [R`$r = \sqrt{120/300} = ${sig(r, 4)}$.`, R`$V_M = \dfrac{${Vt} + ${sig(r, 4)}\times${sig(VDD - Vt)}}{${sig(1 + r, 4)}} = \dfrac{${sig(Vt + r * (VDD - Vt), 4)}}{${sig(1 + r, 4)}} = ${sig(VM)}$ V.`],
    solution: R`$V_M = ${sig(VM)}$ V, below $V_{DD}/2 = ${VDD / 2}$ V because the NMOS is stronger.`,
    source: 'The CMOS inverter', sim: 'cmos-vtc',
  } satisfies Problem;
})();

const cv2: Problem = {
  id: 'cv2', topic: 'cmos', lesson: 'cmos-vtc', kind: 'num', level: 'core', title: 'Sizing for a centred threshold',
  prompt: R`For the same process ($k_n' = 300$, $k_p' = 120\ \mu\text{A/V}^2$, $V_{tn} = |V_{tp}|$), what ratio $(W/L)_p/(W/L)_n$ puts $V_M$ at exactly $V_{DD}/2$?`,
  fields: [{ label: R`$(W/L)_p/(W/L)_n$`, answer: kn / kp }],
  hint: R`With equal thresholds, $V_M = V_{DD}/2$ needs $r = 1$.`,
  steps: [R`$r = 1$ means $k_p'(W/L)_p = k_n'(W/L)_n$.`, R`$(W/L)_p/(W/L)_n = k_n'/k_p' = 300/120 = ${sig(kn / kp)}$.`],
  solution: R`A PMOS ${sig(kn / kp)} times wider than the NMOS.`,
  source: 'The CMOS inverter', sim: 'cmos-vtc',
};

const cv3 = (() => {
  const VIL = (3 * VDD + 2 * Vt) / 8;
  return {
    id: 'cv3', topic: 'cmos', lesson: 'cmos-vtc', kind: 'num', level: 'core', title: 'Noise margins',
    prompt: R`A matched inverter ($V_{tn} = |V_{tp}| = ${Vt}$ V, $r = 1$) runs from ${VDD} V. Using the square-law results, find $V_{IL}$, $V_{IH}$ and the noise margins.`,
    fields: [{ label: R`$V_{IL}$ (V)`, answer: VIL }, { label: R`$V_{IH}$ (V)`, answer: VDD - VIL }, { label: R`$NM_L = NM_H$ (V)`, answer: VIL }],
    hint: R`$V_{IL} = \tfrac18(3V_{DD} + 2V_t)$ and, by symmetry, $V_{IH} = V_{DD} - V_{IL}$.`,
    steps: [R`$V_{IL} = \tfrac18(3\times${VDD} + 2\times${Vt}) = \tfrac18(${sig(3 * VDD + 2 * Vt)}) = ${sig(VIL, 4)}$ V.`, R`$V_{IH} = ${VDD} - ${sig(VIL, 4)} = ${sig(VDD - VIL, 4)}$ V.`, R`$NM_L = V_{IL} - 0 = ${sig(VIL, 4)}$ V and $NM_H = ${VDD} - V_{IH} = ${sig(VIL, 4)}$ V.`],
    solution: R`$V_{IL} = ${sig(VIL, 4)}$ V, $V_{IH} = ${sig(VDD - VIL, 4)}$ V, both noise margins $${sig(VIL, 4)}$ V.`,
    source: 'The CMOS inverter', sim: 'cmos-vtc',
  } satisfies Problem;
})();

const cv4: Problem = {
  id: 'cv4', topic: 'cmos', lesson: 'cmos-vtc', kind: 'mcq', level: 'core', title: R`Regions at $V_M$`,
  prompt: R`When the input of a CMOS inverter sits exactly at $V_M$, which regions are the transistors in?`,
  options: ['NMOS in triode, PMOS off', 'Both in saturation', 'Both in triode', 'NMOS off, PMOS in triode'],
  correct: 1,
  hint: R`$V_M$ is defined where $v_O = v_I$ in the steep part of the curve.`,
  solution: R`At $V_M$ both transistors are in saturation: that's why the gain there is high and why $V_M$ comes from equating two square-law currents.`,
  source: 'The CMOS inverter', sim: 'cmos-vtc',
};

const cv5 = (() => {
  const knWL = 600e-6, I = 0.5 * knWL * (VDD / 2 - Vt) ** 2;
  return {
    id: 'cv5', topic: 'cmos', lesson: 'cmos-vtc', kind: 'num', level: 'stretch', title: 'Peak short-circuit current',
    prompt: R`A matched inverter from ${VDD} V has $V_t = ${Vt}$ V and $k_n'(W/L)_n = 600\ \mu\text{A/V}^2$. Ignoring λ, what current flows straight through when the input sits at $V_M = V_{DD}/2$?`,
    fields: [{ label: R`$I_{peak}$ (µA)`, answer: I * 1e6 }],
    hint: R`At $V_M$ the NMOS is saturated with $v_{GS} = V_M$.`,
    steps: [R`$V_{OV} = ${VDD / 2} - ${Vt} = ${sig(VDD / 2 - Vt)}$ V.`, R`$I = \tfrac12 \times 600\ \mu\text{A/V}^2 \times ${sig(VDD / 2 - Vt)}^2 = ${sig(I * 1e6)}\ \mu\text{A}$.`],
    solution: R`About $${sig(I * 1e6)}\ \mu\text{A}$, flowing only while the input crosses the transition.`,
    source: 'The CMOS inverter', sim: 'cmos-vtc',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- delay and power
const dp1 = (() => {
  const a = 0.15, C = 20e-15, V = 1.0, f = 2e9;
  const P = a * C * V * V * f;
  return {
    id: 'dp1', topic: 'cmos', lesson: 'delay-power', kind: 'num', level: 'core', title: 'Dynamic power',
    prompt: R`A gate drives 20 fF at $V_{DD} = 1.0$ V with a 2 GHz clock and an activity factor of 0.15. Find its dynamic power, and the total for a million such gates.`,
    fields: [{ label: R`per gate (µW)`, answer: P * 1e6 }, { label: R`$10^6$ gates (W)`, answer: P * 1e6 }],
    hint: R`$P_{dyn} = \alpha C_LV_{DD}^2f$.`,
    steps: [R`$P = 0.15 \times 20\ \text{fF} \times 1^2 \times 2\times10^9 = ${sig(P * 1e6)}\ \mu\text{W}$.`, R`A million gates: $${sig(P * 1e6)}\ \mu\text{W} \times 10^6 = ${sig(P * 1e6)}$ W.`],
    solution: R`$${sig(P * 1e6)}\ \mu\text{W}$ per gate, $${sig(P * 1e6)}$ W for the million.`,
    source: 'Delay and power', sim: 'delay-power',
  } satisfies Problem;
})();

const dp2: Problem = {
  id: 'dp2', topic: 'cmos', lesson: 'delay-power', kind: 'num', level: 'core', title: 'Where the energy goes',
  prompt: R`A 20 fF load is charged from 0 to 1.0 V through a PMOS and later discharged through an NMOS. How much energy does the supply deliver, and how much is stored on the capacitor at the top?`,
  fields: [{ label: R`from supply (fJ)`, answer: 20 }, { label: R`stored (fJ)`, answer: 10 }],
  hint: R`The supply delivers $Q V_{DD} = C_LV_{DD}^2$; a capacitor stores $\tfrac12CV^2$.`,
  steps: [R`From the supply: $C_LV_{DD}^2 = 20\ \text{fF} \times 1^2 = 20$ fJ.`, R`Stored: $\tfrac12 \times 20\ \text{fF} \times 1^2 = 10$ fJ. The other 10 fJ heats the PMOS; the stored 10 fJ heats the NMOS on discharge.`],
  solution: R`20 fJ delivered, 10 fJ stored, all of it ending up as heat by the end of the cycle.`,
  source: 'Delay and power', sim: 'delay-power',
};

const dp3 = (() => {
  const knp = 300e-6, WL = 3, V = 1.0, Vth = 0.35, C = 15e-15;
  const Isat = 0.5 * knp * WL * (V - Vth) ** 2, Req = (0.75 * V) / Isat, t = 0.69 * Req * C;
  return {
    id: 'dp3', topic: 'cmos', lesson: 'delay-power', kind: 'num', level: 'core', title: 'Propagation delay',
    prompt: R`An NMOS with $k_n' = 300\ \mu\text{A/V}^2$ and $W/L = ${WL}$ discharges a 15 fF load from $V_{DD} = 1.0$ V; $V_t = ${Vth}$ V. Using $R_{eq} \approx \tfrac34V_{DD}/I_{D,sat}$, find $R_{eq}$ and $t_{PHL}$.`,
    fields: [{ label: R`$R_{eq}$ (kΩ)`, answer: Req / 1e3 }, { label: R`$t_{PHL}$ (ps)`, answer: t * 1e12 }],
    hint: R`$I_{D,sat} = \tfrac12k_n'\tfrac{W}{L}(V_{DD} - V_t)^2$ and $t_{PHL} = 0.69R_{eq}C_L$.`,
    steps: [R`$I_{D,sat} = \tfrac12 \times 300\ \mu\text{A/V}^2 \times ${WL} \times ${sig(V - Vth)}^2 = ${sig(Isat * 1e6)}\ \mu\text{A}$.`, R`$R_{eq} = 0.75 \times 1.0/${sig(Isat * 1e6)}\ \mu\text{A} = ${sig(Req / 1e3)}\ \text{k}\Omega$.`, R`$t_{PHL} = 0.69 \times ${sig(Req / 1e3)}\ \text{k}\Omega \times 15\ \text{fF} = ${sig(t * 1e12)}$ ps.`],
    solution: R`$R_{eq} \approx ${sig(Req / 1e3)}\ \text{k}\Omega$ and $t_{PHL} \approx ${sig(t * 1e12)}$ ps.`,
    source: 'Delay and power', sim: 'delay-power',
  } satisfies Problem;
})();

const dp4 = (() => {
  const dV = 0.08, n = 1.3;
  const k = Math.exp(dV / (n * VT));
  return {
    id: 'dp4', topic: 'cmos', lesson: 'delay-power', kind: 'num', level: 'core', title: 'The price of a lower threshold',
    prompt: R`Lowering $V_t$ by 80 mV speeds a gate up. By what factor does its leakage rise, if $n = 1.3$ ($V_T = 25.9$ mV)?`,
    fields: [{ label: R`leakage factor`, answer: k }],
    hint: R`$I_{off} \propto e^{-V_t/nV_T}$.`,
    steps: [R`$nV_T = 1.3 \times 25.9 = ${sig(n * VT * 1e3)}$ mV.`, R`Factor $= e^{80/${sig(n * VT * 1e3)}} = e^{${sig(dV / (n * VT))}} = ${sig(k)}$.`],
    solution: R`About $${sig(k)}$ times more leakage.`,
    source: 'Delay and power', sim: 'delay-power',
  } satisfies Problem;
})();

const dp5 = (() => {
  const Vth = 0.3, Va = 1.0, Vb = 0.7;
  const d = (v: number) => v / (v - Vth) ** 2;
  const tRatio = d(Vb) / d(Va), eRatio = (Vb / Va) ** 2;
  return {
    id: 'dp5', topic: 'cmos', lesson: 'delay-power', kind: 'num', level: 'stretch', title: 'Lowering the supply',
    prompt: R`Using the square law ($t_P \propto V_{DD}/(V_{DD} - V_t)^2$) with $V_t = ${Vth}$ V, compare a gate at $V_{DD} = 0.7$ V with one at 1.0 V. Find the delay ratio $t_P(0.7)/t_P(1.0)$ and the energy ratio.`,
    fields: [{ label: R`delay ratio`, answer: tRatio }, { label: R`energy ratio`, answer: eRatio }],
    hint: R`Energy per transition goes as $V_{DD}^2$.`,
    steps: [R`Delay: $\dfrac{0.7/0.4^2}{1.0/0.7^2} = \dfrac{${sig(d(Vb), 4)}}{${sig(d(Va), 4)}} = ${sig(tRatio)}$.`, R`Energy: $(0.7/1.0)^2 = ${sig(eRatio)}$.`, R`Energy × delay: $${sig(tRatio)} \times ${sig(eRatio)} = ${sig(tRatio * eRatio)}$, so the product barely changes.`],
    solution: R`$${sig(tRatio)}$ times slower for $${sig(eRatio)}$ of the energy: near the energy–delay optimum, the two trade almost evenly.`,
    source: 'Delay and power', sim: 'delay-power',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- fabrication
const epsOx = 3.45e-13;
const fb1 = (() => {
  const tox = 1.8e-7; // cm
  const Cox = epsOx / tox; // F/cm²
  return {
    id: 'fb1', topic: 'fab', lesson: 'fabrication', kind: 'num', level: 'core', title: 'Oxide capacitance',
    prompt: R`A process has a 1.8 nm gate oxide ($\epsilon_{ox} = 3.45\times10^{-13}$ F/cm). Find $C_{ox}$ in fF/µm², and the gate capacitance $WLC_{ox}$ of a transistor with $W = 0.5\ \mu\text{m}$ and $L = 0.1\ \mu\text{m}$.`,
    fields: [{ label: R`$C_{ox}$ (fF/µm²)`, answer: Cox * 1e7 }, { label: R`$WLC_{ox}$ (fF)`, answer: Cox * 1e7 * 0.05 }],
    hint: R`$1\ \mu\text{F/cm}^2 = 10\ \text{fF}/\mu\text{m}^2$, and 1.8 nm $= 1.8\times10^{-7}$ cm.`,
    steps: [R`$C_{ox} = 3.45\times10^{-13}/1.8\times10^{-7} = ${sig(Cox * 1e6)}\ \mu\text{F/cm}^2 = ${sig(Cox * 1e7)}\ \text{fF}/\mu\text{m}^2$.`, R`$WL = 0.05\ \mu\text{m}^2$, so $WLC_{ox} = ${sig(Cox * 1e7 * 0.05)}$ fF.`],
    solution: R`$C_{ox} = ${sig(Cox * 1e7)}\ \text{fF}/\mu\text{m}^2$ and the gate is about $${sig(Cox * 1e7 * 0.05)}$ fF.`,
    source: 'How a chip is made',
  } satisfies Problem;
})();

const fb2: Problem = {
  id: 'fb2', topic: 'fab', lesson: 'fabrication', kind: 'mcq', level: 'core', title: 'What comes after the gate?',
  prompt: R`In a standard CMOS flow, which step comes straight after the polysilicon gates are patterned?`,
  options: ['Growing the gate oxide', 'Implanting the n+ and p+ sources and drains', 'Forming the n-well', 'Depositing the first metal'],
  correct: 1,
  hint: R`The gate is used as a mask for something.`,
  solution: R`The source and drain implants come next, using the gate itself as the mask, so they line up with its edges (self-alignment). Wells and gate oxide come before the gate; contacts and metal come after the implants.`,
  source: 'How a chip is made', sim: 'fabrication',
};

const fb3: Problem = {
  id: 'fb3', topic: 'fab', lesson: 'fabrication', kind: 'mcq', level: 'core', title: 'Reading a layout',
  prompt: R`On a layout, a polysilicon line 0.13 µm wide crosses an active rectangle 0.8 µm wide. What are the transistor's $W$ and $L$?`,
  options: [R`$W = 0.13\ \mu\text{m}$, $L = 0.8\ \mu\text{m}$`, R`$W = 0.8\ \mu\text{m}$, $L = 0.13\ \mu\text{m}$`, R`$W = L = 0.8\ \mu\text{m}$`, R`$W = 0.93\ \mu\text{m}$, $L = 0.13\ \mu\text{m}$`],
  correct: 1,
  hint: R`The channel runs under the poly, from one side of it to the other.`,
  solution: R`$L$ is the poly width (0.13 µm) and $W$ is the width of active under it (0.8 µm), giving $W/L \approx 6.2$.`,
  source: 'How a chip is made',
};

const fb4: Problem = {
  id: 'fb4', topic: 'fab', lesson: 'fabrication', kind: 'mcq', level: 'core', title: 'Design rules in λ',
  prompt: R`Why are many design rules written in units of λ (half the minimum feature) rather than in nanometres?`,
  options: ['It makes the masks cheaper', 'A layout can be moved to another process by rescaling λ', 'It improves the transistor speed', 'It is required by the lithography tool'],
  correct: 1,
  hint: R`Think about what happens when a design moves to a smaller process.`,
  solution: R`Rules written in λ scale together, so the same layout can be shrunk to a new process by changing one number. Real modern processes add many exceptions, but the idea remains.`,
  source: 'How a chip is made',
};

const fb5: Problem = {
  id: 'fb5', topic: 'fab', lesson: 'fabrication', kind: 'mcq', level: 'core', title: 'Latch-up',
  prompt: R`What keeps the parasitic pnpn structure of a CMOS chip from latching up?`,
  options: ['A thicker gate oxide', 'Frequent substrate and well taps, plus guard rings', 'Wider metal lines', 'A higher supply voltage'],
  correct: 1,
  hint: R`The parasitic BJTs turn on when the substrate or well voltage drifts.`,
  solution: R`Taps tie the substrate to ground and the well to $V_{DD}$ everywhere, and guard rings collect stray current, so the parasitic transistors' base–emitter junctions never forward-bias.`,
  source: 'How a chip is made',
};

export const DIGITAL_PROBLEMS: Problem[] = [cv1, cv2, cv3, cv4, cv5, dp1, dp2, dp3, dp4, dp5, fb1, fb2, fb3, fb4, fb5];
