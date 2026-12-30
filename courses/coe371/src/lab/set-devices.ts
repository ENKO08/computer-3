// Mastery Lab: semiconductors, pn junctions, diodes, MOSFETs, short-channel effects and BJTs.
import type { Problem } from './problems';
import { R, VT, sig, sci } from './fmt';

const q = 1.602e-19, ni = 1e10, eps = 1.04e-12;

// ---------------------------------------------------------------- carriers
const ca1 = (() => {
  const NA = 5e16;
  const n = (ni * ni) / NA;
  return {
    id: 'ca1', topic: 'semis', lesson: 'carriers', kind: 'num', level: 'core', title: 'Minority carriers',
    prompt: R`Silicon at 300 K ($n_i = 10^{10}\ \text{cm}^{-3}$) is doped with $N_A = 5\times10^{16}\ \text{cm}^{-3}$ boron atoms. Find the hole and electron concentrations.`,
    fields: [{ label: R`$p$ (cm⁻³)`, answer: NA }, { label: R`$n$ (cm⁻³)`, answer: n }],
    hint: R`Majority carriers follow the doping; the mass-action law $np = n_i^2$ gives the minority.`,
    steps: [R`$N_A \gg n_i$, so $p \approx N_A = ${sci(NA)}\ \text{cm}^{-3}$.`, R`$n = n_i^2/p = 10^{20}/(${sci(NA)}) = ${sig(n)}\ \text{cm}^{-3}$.`],
    solution: R`$p = ${sci(NA)}$ and $n = ${sig(n)}\ \text{cm}^{-3}$. Type answers like 5e16.`,
    source: 'Carriers and doping', sim: 'carriers',
  } satisfies Problem;
})();

const ca2 = (() => {
  const ND = 1e17;
  const dE = VT * Math.log(ND / ni);
  return {
    id: 'ca2', topic: 'semis', lesson: 'carriers', kind: 'num', level: 'core', title: 'Where is the Fermi level?',
    prompt: R`n-type silicon has $N_D = 10^{17}\ \text{cm}^{-3}$ at 300 K. How far above midgap ($E_i$) is the Fermi level? Use $kT/q = 0.0259$ V and $n_i = 10^{10}\ \text{cm}^{-3}$.`,
    fields: [{ label: R`$E_F - E_i$ (eV)`, answer: dE }],
    hint: R`$E_F - E_i = kT\ln(n/n_i)$.`,
    steps: [R`$n \approx N_D = 10^{17}$, so $n/n_i = 10^7$ and $\ln 10^7 = ${sig(Math.log(1e7), 4)}$.`, R`$E_F - E_i = 0.0259 \times ${sig(Math.log(1e7), 4)} = ${sig(dE)}$ eV.`],
    solution: R`$${sig(dE)}$ eV above midgap, about two-thirds of the way to the conduction band.`,
    source: 'Carriers and doping', sim: 'carriers',
  } satisfies Problem;
})();

const ca3 = (() => {
  const ND = 3e16, NA = 1e16;
  const n = ND - NA, p = (ni * ni) / n;
  return {
    id: 'ca3', topic: 'semis', lesson: 'carriers', kind: 'num', level: 'core', title: 'Compensated silicon',
    prompt: R`A sample contains $N_D = 3\times10^{16}$ and $N_A = 10^{16}\ \text{cm}^{-3}$. Find $n$ and $p$ at 300 K.`,
    fields: [{ label: R`$n$ (cm⁻³)`, answer: n }, { label: R`$p$ (cm⁻³)`, answer: p }],
    hint: R`The dopants cancel each other: only $N_D - N_A$ counts.`,
    steps: [R`Net doping $N_D - N_A = ${sci(n)}\ \text{cm}^{-3}$, n-type: $n = ${sci(n)}$.`, R`$p = n_i^2/n = 10^{20}/(${sci(n)}) = ${sig(p)}\ \text{cm}^{-3}$.`],
    solution: R`$n = ${sci(n)}$ and $p = ${sig(p)}\ \text{cm}^{-3}$.`,
    source: 'Carriers and doping', sim: 'carriers',
  } satisfies Problem;
})();

const ca4 = (() => {
  const ND = 1e15, mu = 1350;
  const rho = 1 / (q * ND * mu);
  return {
    id: 'ca4', topic: 'semis', lesson: 'carriers', kind: 'num', level: 'core', title: 'Resistivity',
    prompt: R`Find the resistivity of n-type silicon with $N_D = 10^{15}\ \text{cm}^{-3}$ and $\mu_n = 1350\ \text{cm}^2/\text{V}\cdot\text{s}$.`,
    fields: [{ label: R`$\rho$ (Ω·cm)`, answer: rho }],
    hint: R`$\sigma = q(n\mu_n + p\mu_p)$; the holes contribute nothing here.`,
    steps: [R`$\sigma \approx qN_D\mu_n = 1.602\times10^{-19} \times 10^{15} \times 1350 = ${sig(1 / rho)}\ (\Omega\cdot\text{cm})^{-1}$.`, R`$\rho = 1/\sigma = ${sig(rho)}\ \Omega\cdot\text{cm}$.`],
    solution: R`$\rho = ${sig(rho)}\ \Omega\cdot\text{cm}$.`,
    source: 'Carriers and doping',
  } satisfies Problem;
})();

const ca5: Problem = {
  id: 'ca5', topic: 'semis', lesson: 'carriers', kind: 'mcq', level: 'core', title: 'More doping, fewer minorities',
  prompt: R`The donor doping of n-type silicon is raised from $10^{15}$ to $10^{17}\ \text{cm}^{-3}$. What happens to the hole concentration?`,
  options: ['It rises 100 times', 'It stays the same', 'It falls 100 times', 'It falls 10 times'],
  correct: 2,
  hint: R`$p = n_i^2/n$.`,
  solution: R`$n$ rises 100 times and $np = n_i^2$ is fixed, so $p$ falls 100 times, from $10^5$ to $10^3\ \text{cm}^{-3}$.`,
  source: 'Carriers and doping',
};

// ---------------------------------------------------------------- pn junction
const V0 = VT * Math.log((1e16 * 1e16) / (ni * ni));
const W0 = Math.sqrt(((2 * eps) / q) * (1 / 1e16 + 1 / 1e16) * V0); // cm

const pj1: Problem = {
  id: 'pj1', topic: 'semis', lesson: 'pn-junction', kind: 'num', level: 'core', title: 'Built-in voltage',
  prompt: R`A symmetric abrupt junction has $N_A = N_D = 10^{16}\ \text{cm}^{-3}$ at 300 K. Find $V_0$. Use $V_T = 0.0259$ V and $n_i = 10^{10}\ \text{cm}^{-3}$.`,
  fields: [{ label: R`$V_0$ (V)`, answer: V0 }],
  hint: R`$V_0 = V_T\ln\dfrac{N_AN_D}{n_i^2}$.`,
  steps: [R`$\dfrac{N_AN_D}{n_i^2} = \dfrac{10^{32}}{10^{20}} = 10^{12}$ and $\ln 10^{12} = ${sig(Math.log(1e12), 4)}$.`, R`$V_0 = 0.0259 \times ${sig(Math.log(1e12), 4)} = ${sig(V0)}$ V.`],
  solution: R`$V_0 = ${sig(V0)}$ V.`,
  source: 'The pn junction', sim: 'pn-junction',
};

const pj2: Problem = {
  id: 'pj2', topic: 'semis', lesson: 'pn-junction', kind: 'num', level: 'core', title: 'Depletion width',
  prompt: R`For the same junction ($N_A = N_D = 10^{16}\ \text{cm}^{-3}$, $V_0 = ${sig(V0)}$ V), find the depletion width at zero bias. Use $\epsilon_s = 1.04\times10^{-12}$ F/cm.`,
  fields: [{ label: R`$W$ (µm)`, answer: W0 * 1e4 }],
  hint: R`$W = \sqrt{\dfrac{2\epsilon_s}{q}\left(\dfrac{1}{N_A} + \dfrac{1}{N_D}\right)V_0}$; 1 µm $= 10^{-4}$ cm.`,
  steps: [
    R`$\dfrac{2\epsilon_s}{q} = \dfrac{2.08\times10^{-12}}{1.602\times10^{-19}} = ${sci((2 * eps) / q)}$ and $\dfrac{1}{N_A} + \dfrac{1}{N_D} = 2\times10^{-16}$.`,
    R`$W^2 = ${sci((2 * eps) / q)} \times 2\times10^{-16} \times ${sig(V0)} = ${sci(W0 * W0)}\ \text{cm}^2$.`,
    R`$W = ${sci(W0)}\ \text{cm} = ${sig(W0 * 1e4)}\ \mu\text{m}$, split equally between the two sides.`,
  ],
  solution: R`$W = ${sig(W0 * 1e4)}\ \mu\text{m}$.`,
  source: 'The pn junction', sim: 'pn-junction',
};

const pj3 = (() => {
  const NA = 1e18, ND = 1e16;
  const frac = (NA / (NA + ND)) * 100;
  return {
    id: 'pj3', topic: 'semis', lesson: 'pn-junction', kind: 'num', level: 'core', title: 'A one-sided junction',
    prompt: R`A $p^+n$ junction has $N_A = 10^{18}$ and $N_D = 10^{16}\ \text{cm}^{-3}$. What percentage of the depletion width lies on the n side?`,
    fields: [{ label: R`share on n side (%)`, answer: frac, tol: 0.002 }],
    hint: R`Charge balance: $N_Ax_p = N_Dx_n$.`,
    steps: [R`$x_n/x_p = N_A/N_D = 100$.`, R`$x_n/W = \dfrac{N_A}{N_A + N_D} = \dfrac{100}{101} = ${sig(frac / 100, 4)}$.`],
    solution: R`$${sig(frac)}\%$ of $W$ is on the lightly doped n side.`,
    source: 'The pn junction', sim: 'pn-junction',
  } satisfies Problem;
})();

const pj4 = (() => {
  const Cj0 = 2, V0b = 0.8, VR = 5;
  const Cj = Cj0 / Math.sqrt(1 + VR / V0b);
  return {
    id: 'pj4', topic: 'semis', lesson: 'pn-junction', kind: 'num', level: 'core', title: 'Junction capacitance under reverse bias',
    prompt: R`An abrupt junction has $C_{j0} = ${Cj0}$ pF and $V_0 = ${V0b}$ V. Find $C_j$ at a reverse bias of ${VR} V.`,
    fields: [{ label: R`$C_j$ (pF)`, answer: Cj }],
    hint: R`$C_j = C_{j0}/(1 + V_R/V_0)^m$ with $m = 1/2$ for an abrupt junction.`,
    steps: [R`$1 + V_R/V_0 = 1 + ${VR}/${V0b} = ${sig(1 + VR / V0b)}$.`, R`$C_j = ${Cj0}/\sqrt{${sig(1 + VR / V0b)}} = ${sig(Cj)}$ pF.`],
    solution: R`$C_j = ${sig(Cj)}$ pF.`,
    source: 'The pn junction', sim: 'pn-junction',
  } satisfies Problem;
})();

const pj5: Problem = {
  id: 'pj5', topic: 'semis', lesson: 'pn-junction', kind: 'num', level: 'stretch', title: 'Peak field',
  prompt: R`For the symmetric junction of the earlier problems ($V_0 = ${sig(V0)}$ V, $W = ${sig(W0 * 1e4)}\ \mu\text{m}$ at zero bias), find the peak electric field.`,
  fields: [{ label: R`$E_{max}$ (kV/cm)`, answer: (2 * V0) / W0 / 1e3 }],
  hint: R`The field is a triangle of base $W$ whose area is the voltage, so $E_{max} = 2V_0/W$.`,
  steps: [R`Area of the field triangle: $\tfrac12 E_{max}W = V_0$.`, R`$E_{max} = 2 \times ${sig(V0)}/(${sci(W0)}\ \text{cm}) = ${sig((2 * V0) / W0 / 1e3)}$ kV/cm.`],
  solution: R`$E_{max} \approx ${sig((2 * V0) / W0 / 1e3)}$ kV/cm, about a tenth of what causes avalanche breakdown.`,
  source: 'The pn junction', sim: 'pn-junction',
};

// ---------------------------------------------------------------- diodes
const dm1 = (() => {
  const IS = 1e-15, VD = 0.7;
  const ID = IS * (Math.exp(VD / VT) - 1);
  return {
    id: 'dm1', topic: 'diodes', lesson: 'diode-models', kind: 'num', level: 'core', title: 'Current at 0.7 V',
    prompt: R`A diode has $I_S = 10^{-15}$ A and $n = 1$. Find its current at $v_D = 0.70$ V, with $V_T = 25.9$ mV.`,
    fields: [{ label: R`$i_D$ (mA)`, answer: ID * 1e3 }],
    hint: R`$i_D = I_S(e^{v_D/V_T} - 1)$; the $-1$ is negligible here.`,
    steps: [R`$v_D/V_T = 0.70/0.0259 = ${sig(VD / VT, 4)}$.`, R`$e^{${sig(VD / VT, 4)}} = ${sci(Math.exp(VD / VT))}$.`, R`$i_D = 10^{-15} \times ${sci(Math.exp(VD / VT))} = ${sig(ID * 1e3)}$ mA.`],
    solution: R`$i_D \approx ${sig(ID * 1e3)}$ mA.`,
    source: 'Diode models', sim: 'diode-models',
  } satisfies Problem;
})();

const dm2: Problem = {
  id: 'dm2', topic: 'diodes', lesson: 'diode-models', kind: 'num', level: 'core', title: 'Volts per decade',
  prompt: R`How much must the forward voltage rise to multiply the current by 10, for $n = 1$ and for $n = 2$? Use $V_T = 25.9$ mV.`,
  fields: [{ label: R`$n = 1$ (mV)`, answer: VT * Math.log(10) * 1e3 }, { label: R`$n = 2$ (mV)`, answer: 2 * VT * Math.log(10) * 1e3 }],
  hint: R`$\Delta v_D = nV_T\ln(i_2/i_1)$.`,
  steps: [R`$\ln 10 = 2.303$, so for $n = 1$: $0.0259 \times 2.303 = ${sig(VT * Math.log(10) * 1e3)}$ mV.`, R`For $n = 2$ it doubles: $${sig(2 * VT * Math.log(10) * 1e3)}$ mV.`],
  solution: R`$${sig(VT * Math.log(10) * 1e3)}$ mV per decade for $n = 1$ and $${sig(2 * VT * Math.log(10) * 1e3)}$ mV for $n = 2$.`,
  source: 'Diode models', sim: 'diode-models',
};

const dm3 = (() => {
  const VDD = 3, Rk = 2.2;
  const ID = (VDD - 0.7) / Rk; // mA
  const rd = (VT / (ID * 1e-3));
  return {
    id: 'dm3', topic: 'diodes', lesson: 'diode-models', kind: 'num', level: 'core', title: R`Constant-drop model and $r_d$`,
    prompt: R`A diode in series with $R = ${Rk}\ \text{k}\Omega$ is connected across ${VDD} V. Using the constant-drop model ($V_D = 0.7$ V), find $I_D$, then the diode's small-signal resistance at that current ($n = 1$, $V_T = 25.9$ mV).`,
    fields: [{ label: R`$I_D$ (mA)`, answer: ID }, { label: R`$r_d$ (Ω)`, answer: rd }],
    hint: R`$I_D = (V_{DD} - 0.7)/R$, then $r_d = V_T/I_D$.`,
    steps: [R`$I_D = (${VDD} - 0.7)/${Rk}\ \text{k}\Omega = ${sig(ID)}$ mA.`, R`$r_d = 25.9\ \text{mV}/${sig(ID)}\ \text{mA} = ${sig(rd)}\ \Omega$.`],
    solution: R`$I_D = ${sig(ID)}$ mA and $r_d = ${sig(rd)}\ \Omega$.`,
    source: 'Diode models', sim: 'diode-models',
  } satisfies Problem;
})();

const dm4 = (() => {
  const IS = 1e-14, VDD = 2, Rk = 1;
  let VD = 0.7, ID = 0;
  for (let i = 0; i < 40; i++) { ID = (VDD - VD) / (Rk * 1e3); VD = VT * Math.log(ID / IS); }
  ID = (VDD - VD) / (Rk * 1e3);
  const I1 = (VDD - 0.7) / 1e3, V1 = VT * Math.log(I1 / IS), I2 = (VDD - V1) / 1e3;
  return {
    id: 'dm4', topic: 'diodes', lesson: 'diode-models', kind: 'num', level: 'stretch', title: 'Operating point by iteration',
    prompt: R`A diode with $I_S = 10^{-14}$ A ($n = 1$, $V_T = 25.9$ mV) is in series with $1\ \text{k}\Omega$ across a ${VDD} V supply. Iterate to find $V_D$ and $I_D$.`,
    fields: [{ label: R`$V_D$ (V)`, answer: VD, abs: 0.002 }, { label: R`$I_D$ (mA)`, answer: ID * 1e3, tol: 0.005 }],
    hint: R`Alternate between the load line $I_D = (V_{DD} - V_D)/R$ and the diode law $V_D = V_T\ln(I_D/I_S)$, starting from 0.7 V.`,
    steps: [
      R`Start at $V_D = 0.7$ V: $I_D = (2 - 0.7)/1\ \text{k}\Omega = ${sig(I1 * 1e3, 4)}$ mA.`,
      R`Diode law: $V_D = 0.0259\ln\left(\dfrac{${sig(I1 * 1e3, 4)}\times10^{-3}}{10^{-14}}\right) = ${sig(V1, 4)}$ V.`,
      R`Load line again: $I_D = (2 - ${sig(V1, 4)})/1\ \text{k}\Omega = ${sig(I2 * 1e3, 4)}$ mA. One more round changes only the fourth digit.`,
    ],
    solution: R`$V_D \approx ${sig(VD, 3)}$ V and $I_D \approx ${sig(ID * 1e3, 4)}$ mA. The constant-drop model's 1.30 mA is ${sig(((ID * 1e3 - 1.3) / (ID * 1e3)) * 100, 2)}% low.`,
    source: 'Diode models', sim: 'diode-models',
  } satisfies Problem;
})();

const dm5: Problem = {
  id: 'dm5', topic: 'diodes', lesson: 'diode-models', kind: 'num', level: 'core', title: 'A diode thermometer',
  prompt: R`At 1 mA a diode drops 0.650 V at 25 °C. Using the usual $-2$ mV/°C, estimate its voltage at the same current at 75 °C.`,
  fields: [{ label: R`$V_D$ at 75 °C (V)`, answer: 0.65 - 0.002 * 50, abs: 0.002 }],
  hint: R`$\Delta V_D = -2\ \text{mV}/{}^\circ\text{C} \times \Delta T$.`,
  steps: [R`$\Delta T = 50$ °C, so $\Delta V_D = -100$ mV.`, R`$V_D = 0.650 - 0.100 = 0.550$ V.`],
  solution: R`About 0.55 V: $I_S$ grows so fast with temperature that less voltage is needed for the same current.`,
  source: 'Diode models', sim: 'diode-models',
};

// ---------------------------------------------------------------- MOSFET
const mi1 = (() => {
  const kp = 200e-6, WL = 8, Vt = 0.45, VGS = 0.95, VDS = 0.3;
  const Vov = VGS - Vt, ID = kp * WL * (Vov * VDS - 0.5 * VDS * VDS);
  return {
    id: 'mi1', topic: 'mosfet', lesson: 'mosfet-iv', kind: 'num', level: 'core', title: 'Triode current',
    prompt: R`An NMOS has $k_n' = 200\ \mu\text{A/V}^2$, $W/L = ${WL}$ and $V_t = ${Vt}$ V. With $V_{GS} = ${VGS}$ V and $V_{DS} = ${VDS}$ V, find $I_D$ (ignore λ).`,
    fields: [{ label: R`$I_D$ (µA)`, answer: ID * 1e6 }],
    hint: R`Check the region first: compare $V_{DS}$ with $V_{OV}$.`,
    steps: [
      R`$V_{OV} = ${VGS} - ${Vt} = ${sig(Vov)}$ V, and $V_{DS} = ${VDS}\ \text{V} < V_{OV}$: triode.`,
      R`$I_D = k_n'\tfrac{W}{L}\left(V_{OV}V_{DS} - \tfrac12V_{DS}^2\right) = 1.6\ \text{mA/V}^2 \times (${sig(Vov * VDS)} - ${sig(0.5 * VDS * VDS)})$.`,
      R`$I_D = 1.6\ \text{mA/V}^2 \times ${sig(Vov * VDS - 0.5 * VDS * VDS)}\ \text{V}^2 = ${sig(ID * 1e6)}\ \mu\text{A}$.`,
    ],
    solution: R`Triode, $I_D = ${sig(ID * 1e6)}\ \mu\text{A}$.`,
    source: 'MOSFET I–V characteristics', sim: 'mosfet-iv',
  } satisfies Problem;
})();

const mi2 = (() => {
  const kn = 2e-3, Vt = 0.5, VGS = 0.8, VDS = 1.2, lam = 0.05;
  const Vov = VGS - Vt, ID = 0.5 * kn * Vov * Vov * (1 + lam * VDS), gm = (2 * ID) / Vov;
  return {
    id: 'mi2', topic: 'mosfet', lesson: 'mosfet-iv', kind: 'num', level: 'core', title: R`Saturation current and $g_m$`,
    prompt: R`An NMOS has $k_n'W/L = 2\ \text{mA/V}^2$, $V_t = ${Vt}$ V and $\lambda = ${lam}\ \text{V}^{-1}$. It's biased at $V_{GS} = ${VGS}$ V, $V_{DS} = ${VDS}$ V. Find $I_D$ and $g_m$.`,
    fields: [{ label: R`$I_D$ (µA)`, answer: ID * 1e6 }, { label: R`$g_m$ (mA/V)`, answer: gm * 1e3 }],
    hint: R`$V_{DS} > V_{OV}$, so use $\tfrac12 k_n'\tfrac{W}{L}V_{OV}^2(1 + \lambda V_{DS})$, then $g_m = 2I_D/V_{OV}$.`,
    steps: [
      R`$V_{OV} = ${sig(Vov)}$ V and $V_{DS} = ${VDS}\ \text{V} > V_{OV}$: saturation.`,
      R`$I_D = \tfrac12 \times 2\ \text{mA/V}^2 \times ${sig(Vov)}^2 \times (1 + ${lam}\times${VDS}) = ${sig(0.5 * kn * Vov * Vov * 1e6)}\ \mu\text{A} \times ${sig(1 + lam * VDS)} = ${sig(ID * 1e6)}\ \mu\text{A}$.`,
      R`$g_m = 2I_D/V_{OV} = 2\times${sig(ID * 1e6)}\ \mu\text{A}/${sig(Vov)}\ \text{V} = ${sig(gm * 1e3)}$ mA/V.`,
    ],
    solution: R`$I_D = ${sig(ID * 1e6)}\ \mu\text{A}$, $g_m = ${sig(gm * 1e3)}$ mA/V.`,
    source: 'MOSFET I–V characteristics', sim: 'mosfet-iv',
  } satisfies Problem;
})();

const mi3 = (() => {
  const lam = 0.08, ID = 0.25e-3, Vov = 0.2;
  const ro = 1 / (lam * ID), gm = (2 * ID) / Vov;
  return {
    id: 'mi3', topic: 'mosfet', lesson: 'mosfet-iv', kind: 'num', level: 'core', title: 'Output resistance and intrinsic gain',
    prompt: R`A MOSFET in saturation carries 0.25 mA at $V_{OV} = ${Vov}$ V, with $\lambda = ${lam}\ \text{V}^{-1}$. Find $r_o$ and the intrinsic gain $g_mr_o$.`,
    fields: [{ label: R`$r_o$ (kΩ)`, answer: ro / 1e3 }, { label: R`$g_mr_o$ (V/V)`, answer: gm * ro }],
    hint: R`$r_o = 1/(\lambda I_D)$ and $g_m = 2I_D/V_{OV}$.`,
    steps: [R`$r_o = 1/(${lam} \times 0.25\ \text{mA}) = ${sig(ro / 1e3)}\ \text{k}\Omega$.`, R`$g_m = 2\times0.25/${Vov} = ${sig(gm * 1e3)}$ mA/V.`, R`$g_mr_o = ${sig(gm * 1e3)}\ \text{mA/V} \times ${sig(ro / 1e3)}\ \text{k}\Omega = ${sig(gm * ro)}$ V/V.`],
    solution: R`$r_o = ${sig(ro / 1e3)}\ \text{k}\Omega$ and $g_mr_o = ${sig(gm * ro)}$, the most this transistor can give as a single stage.`,
    source: 'MOSFET I–V characteristics', sim: 'mosfet-iv',
  } satisfies Problem;
})();

const mi4 = (() => {
  const Vt0 = 0.5, g = 0.5, phi = 0.6, VSB = 1.5;
  const Vt = Vt0 + g * (Math.sqrt(phi + VSB) - Math.sqrt(phi));
  return {
    id: 'mi4', topic: 'mosfet', lesson: 'mosfet-iv', kind: 'num', level: 'core', title: 'The body effect',
    prompt: R`An NMOS has $V_{t0} = ${Vt0}$ V, $\gamma = ${g}\ \text{V}^{1/2}$ and $2\phi_f = ${phi}$ V. Its source sits ${VSB} V above the substrate. Find $V_t$.`,
    fields: [{ label: R`$V_t$ (V)`, answer: Vt }],
    hint: R`$V_t = V_{t0} + \gamma\left(\sqrt{2\phi_f + V_{SB}} - \sqrt{2\phi_f}\right)$.`,
    steps: [R`$\sqrt{${phi} + ${VSB}} = ${sig(Math.sqrt(phi + VSB), 4)}$ and $\sqrt{${phi}} = ${sig(Math.sqrt(phi), 4)}$.`, R`$V_t = ${Vt0} + ${g}(${sig(Math.sqrt(phi + VSB), 4)} - ${sig(Math.sqrt(phi), 4)}) = ${sig(Vt)}$ V.`],
    solution: R`$V_t = ${sig(Vt)}$ V, ${sig((Vt - Vt0) * 1000)} mV higher than with the source on the body.`,
    source: 'MOSFET I–V characteristics', sim: 'mosfet-iv',
  } satisfies Problem;
})();

const mi5 = (() => {
  const kp = 200e-6, ID = 100e-6, Vov = 0.2;
  const WL = (2 * ID) / (kp * Vov * Vov);
  return {
    id: 'mi5', topic: 'mosfet', lesson: 'mosfet-iv', kind: 'num', level: 'core', title: 'Sizing a transistor',
    prompt: R`You want an NMOS to carry 100 µA in saturation at $V_{OV} = ${Vov}$ V. With $k_n' = 200\ \mu\text{A/V}^2$ (ignore λ), what $W/L$ do you need? What is its $g_m$?`,
    fields: [{ label: R`$W/L$`, answer: WL }, { label: R`$g_m$ (mA/V)`, answer: ((2 * ID) / Vov) * 1e3 }],
    hint: R`Rearrange $I_D = \tfrac12 k_n'\tfrac{W}{L}V_{OV}^2$.`,
    steps: [R`$\tfrac{W}{L} = \dfrac{2I_D}{k_n'V_{OV}^2} = \dfrac{2\times100\ \mu\text{A}}{200\ \mu\text{A/V}^2 \times ${sig(Vov * Vov)}\ \text{V}^2} = ${sig(WL)}$.`, R`$g_m = 2I_D/V_{OV} = ${sig(((2 * ID) / Vov) * 1e3)}$ mA/V.`],
    solution: R`$W/L = ${sig(WL)}$, giving $g_m = ${sig(((2 * ID) / Vov) * 1e3)}$ mA/V.`,
    source: 'MOSFET I–V characteristics', sim: 'mosfet-iv',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- short channel
const sc1: Problem = {
  id: 'sc1', topic: 'mosfet', lesson: 'short-channel', kind: 'num', level: 'core', title: 'Subthreshold swing',
  prompt: R`A transistor has a subthreshold factor $n = 1.5$ at 300 K ($V_T = 25.9$ mV). Find its subthreshold swing.`,
  fields: [{ label: R`$S$ (mV/decade)`, answer: 1.5 * VT * Math.log(10) * 1e3 }],
  hint: R`$S = nV_T\ln10$.`,
  steps: [R`$S = 1.5 \times 25.9\ \text{mV} \times 2.303 = ${sig(1.5 * VT * Math.log(10) * 1e3)}$ mV/decade.`],
  solution: R`$S \approx ${sig(1.5 * VT * Math.log(10) * 1e3)}$ mV/decade, against the ideal 59.6.`,
  source: 'Short-channel effects', sim: 'short-channel',
};

const sc2 = (() => {
  const Vt = 0.3, S = 0.08;
  return {
    id: 'sc2', topic: 'mosfet', lesson: 'short-channel', kind: 'num', level: 'core', title: 'How off is off?',
    prompt: R`A transistor has $V_t = ${Vt}$ V and $S = 80$ mV/decade. By how many decades is its current at $v_{GS} = 0$ below its current at threshold?`,
    fields: [{ label: R`decades`, answer: Vt / S }],
    hint: R`Every $S$ volts below threshold costs one decade of current.`,
    steps: [R`Decades $= V_t/S = 0.3/0.08 = ${sig(Vt / S)}$.`, R`So $I_{off}/I(V_t) = 10^{-${sig(Vt / S)}} = ${sci(10 ** (-Vt / S), 2)}$.`],
    solution: R`$${sig(Vt / S)}$ decades.`,
    source: 'Short-channel effects', sim: 'short-channel',
  } satisfies Problem;
})();

const sc3 = (() => {
  const eta = 0.1, v1 = 0.05, v2 = 1.0, S = 85;
  const dVt = eta * (v2 - v1) * 1e3, factor = 10 ** (dVt / S);
  return {
    id: 'sc3', topic: 'mosfet', lesson: 'short-channel', kind: 'num', level: 'core', title: 'DIBL and leakage',
    prompt: R`A short transistor has a DIBL coefficient $\eta = 100$ mV/V and $S = ${S}$ mV/decade. Its drain voltage rises from ${v1} V to ${v2} V. How much does $V_t$ fall, and by what factor does the off current rise?`,
    fields: [{ label: R`$\Delta V_t$ (mV)`, answer: dVt }, { label: R`leakage factor`, answer: factor }],
    hint: R`$\Delta V_t = \eta\,\Delta v_{DS}$, and the current changes tenfold every $S$.`,
    steps: [R`$\Delta V_t = 0.1 \times (${v2} - ${v1}) = ${sig(dVt)}$ mV.`, R`Factor $= 10^{${sig(dVt)}/${S}} = 10^{${sig(dVt / S)}} = ${sig(factor)}$.`],
    solution: R`$V_t$ falls by $${sig(dVt)}$ mV and the leakage rises about $${sig(factor)}$ times.`,
    source: 'Short-channel effects', sim: 'short-channel',
  } satisfies Problem;
})();

const sc4 = (() => {
  const Ec = 4, L = 0.1, Vov = 0.6;
  const r = 1 / (1 + Vov / (Ec * L));
  return {
    id: 'sc4', topic: 'mosfet', lesson: 'short-channel', kind: 'num', level: 'core', title: 'Velocity saturation penalty',
    prompt: R`A transistor with $L = ${L}\ \mu\text{m}$ has $E_c = ${Ec}$ V/µm and runs at $V_{OV} = ${Vov}$ V. What fraction of the long-channel square-law current does it deliver?`,
    fields: [{ label: R`fraction`, answer: r }],
    hint: R`Divide the square-law current by $1 + V_{OV}/(E_cL)$.`,
    steps: [R`$E_cL = ${Ec} \times ${L} = ${sig(Ec * L)}$ V.`, R`$1 + V_{OV}/(E_cL) = 1 + ${Vov}/${sig(Ec * L)} = ${sig(1 + Vov / (Ec * L))}$, so the fraction is $1/${sig(1 + Vov / (Ec * L))} = ${sig(r)}$.`],
    solution: R`Only $${sig(r * 100)}\%$ of the square-law current.`,
    source: 'Short-channel effects', sim: 'short-channel',
  } satisfies Problem;
})();

const sc5 = (() => {
  const W = 1e-4, Cox = 1.5e-6, vsat = 1e7, Vov = 0.5;
  const I = W * Cox * vsat * Vov;
  return {
    id: 'sc5', topic: 'mosfet', lesson: 'short-channel', kind: 'num', level: 'stretch', title: 'The velocity-saturated limit',
    prompt: R`A fully velocity-saturated transistor has $W = 1\ \mu\text{m}$, $C_{ox} = 1.5\ \mu\text{F/cm}^2$, $v_{sat} = 10^7$ cm/s and $V_{OV} = ${Vov}$ V. Estimate $I_D$.`,
    fields: [{ label: R`$I_D$ (mA)`, answer: I * 1e3 }],
    hint: R`$I_D \approx WC_{ox}v_{sat}V_{OV}$; keep everything in cm.`,
    steps: [R`$W = 10^{-4}$ cm.`, R`$I_D = 10^{-4} \times 1.5\times10^{-6} \times 10^7 \times ${Vov} = ${sig(I * 1e3)}$ mA.`],
    solution: R`About $${sig(I * 1e3)}$ mA, independent of $L$: a shorter gate no longer buys more current.`,
    source: 'Short-channel effects',
  } satisfies Problem;
})();

// ---------------------------------------------------------------- BJT
const bj1 = (() => {
  const IC = 0.5e-3, beta = 120;
  const gm = IC / VT, rpi = beta / gm;
  return {
    id: 'bj1', topic: 'bjt', lesson: 'bjt-iv', kind: 'num', level: 'core', title: R`$g_m$ and $r_\pi$`,
    prompt: R`A BJT with $\beta = ${beta}$ is biased at $I_C = 0.5$ mA. Find $g_m$ and $r_\pi$ ($V_T = 25.9$ mV).`,
    fields: [{ label: R`$g_m$ (mA/V)`, answer: gm * 1e3 }, { label: R`$r_\pi$ (kΩ)`, answer: rpi / 1e3 }],
    hint: R`$g_m = I_C/V_T$ and $r_\pi = \beta/g_m$.`,
    steps: [R`$g_m = 0.5\ \text{mA}/25.9\ \text{mV} = ${sig(gm * 1e3)}$ mA/V.`, R`$r_\pi = ${beta}/${sig(gm * 1e3)}\ \text{mA/V} = ${sig(rpi / 1e3)}\ \text{k}\Omega$.`],
    solution: R`$g_m = ${sig(gm * 1e3)}$ mA/V and $r_\pi = ${sig(rpi / 1e3)}\ \text{k}\Omega$.`,
    source: 'BJT characteristics', sim: 'bjt-iv',
  } satisfies Problem;
})();

const bj2 = (() => {
  const IS = 1e-15;
  const v1 = VT * Math.log(1e-3 / IS), v3 = VT * Math.log(3e-3 / IS);
  return {
    id: 'bj2', topic: 'bjt', lesson: 'bjt-iv', kind: 'num', level: 'core', title: R`$v_{BE}$ for a given current`,
    prompt: R`A transistor has $I_S = 10^{-15}$ A. Find $v_{BE}$ for $i_C = 1$ mA and for $i_C = 3$ mA ($V_T = 25.9$ mV, ignore the Early effect).`,
    fields: [{ label: R`at 1 mA (V)`, answer: v1, abs: 0.002 }, { label: R`at 3 mA (V)`, answer: v3, abs: 0.002 }],
    hint: R`$v_{BE} = V_T\ln(i_C/I_S)$.`,
    steps: [R`$v_{BE} = 0.0259\ln(10^{-3}/10^{-15}) = 0.0259 \times ${sig(Math.log(1e12), 4)} = ${sig(v1, 4)}$ V.`, R`Tripling the current adds $V_T\ln3 = ${sig(VT * Math.log(3) * 1e3)}$ mV: $${sig(v3, 4)}$ V.`],
    solution: R`$${sig(v1, 3)}$ V and $${sig(v3, 3)}$ V.`,
    source: 'BJT characteristics', sim: 'bjt-iv',
  } satisfies Problem;
})();

const bj3 = (() => {
  const IB = 15e-6, beta = 100, RC = 3e3, VCC = 9;
  const IC = beta * IB, VCE = VCC - IC * RC;
  return {
    id: 'bj3', topic: 'bjt', lesson: 'bjt-iv', kind: 'num', level: 'core', title: 'Operating point on the load line',
    prompt: R`An npn with $\beta = ${beta}$ is driven with $I_B = 15\ \mu\text{A}$. Its collector connects through $R_C = 3\ \text{k}\Omega$ to $V_{CC} = ${VCC}$ V. Find $I_C$ and $V_{CE}$ (ignore the Early effect).`,
    fields: [{ label: R`$I_C$ (mA)`, answer: IC * 1e3 }, { label: R`$V_{CE}$ (V)`, answer: VCE }],
    hint: R`Assume active mode, find $V_{CE}$, then check it is above about 0.3 V.`,
    steps: [R`Active mode: $I_C = \beta I_B = ${beta} \times 15\ \mu\text{A} = ${sig(IC * 1e3)}$ mA.`, R`Load line: $V_{CE} = ${VCC} - ${sig(IC * 1e3)}\ \text{mA}\times3\ \text{k}\Omega = ${sig(VCE)}$ V, comfortably above 0.3 V, so the assumption holds.`],
    solution: R`$I_C = ${sig(IC * 1e3)}$ mA and $V_{CE} = ${sig(VCE)}$ V.`,
    source: 'BJT characteristics', sim: 'bjt-iv',
  } satisfies Problem;
})();

const bj4 = (() => {
  const beta = 100, VCC = 5, RC = 1e3, Vsat = 0.2, IB = 120e-6;
  const ICmax = (VCC - Vsat) / RC, IBedge = ICmax / beta, forced = ICmax / IB;
  return {
    id: 'bj4', topic: 'bjt', lesson: 'bjt-iv', kind: 'num', level: 'core', title: 'Driving into saturation',
    prompt: R`An npn switch has $\beta = ${beta}$, $R_C = 1\ \text{k}\Omega$ and $V_{CC} = ${VCC}$ V, with $V_{CE,sat} = ${Vsat}$ V. What base current just reaches saturation? If you drive $I_B = 120\ \mu\text{A}$, what is the forced β?`,
    fields: [{ label: R`$I_B$ at the edge (µA)`, answer: IBedge * 1e6 }, { label: R`forced β`, answer: forced }],
    hint: R`In saturation the resistor sets the current: $I_C = (V_{CC} - V_{CE,sat})/R_C$.`,
    steps: [R`Largest collector current: $(5 - ${Vsat})/1\ \text{k}\Omega = ${sig(ICmax * 1e3)}$ mA.`, R`Edge of saturation: $I_B = ${sig(ICmax * 1e3)}\ \text{mA}/${beta} = ${sig(IBedge * 1e6)}\ \mu\text{A}$.`, R`With $120\ \mu\text{A}$ the collector current stays at $${sig(ICmax * 1e3)}$ mA, so $\beta_{forced} = ${sig(ICmax * 1e3)}/0.12 = ${sig(forced)}$.`],
    solution: R`$${sig(IBedge * 1e6)}\ \mu\text{A}$ reaches the edge; at $120\ \mu\text{A}$ the forced β is $${sig(forced)}$, well below 100, so the switch is firmly on.`,
    source: 'BJT characteristics', sim: 'bjt-iv',
  } satisfies Problem;
})();

const bj5 = (() => {
  const VA = 80, IC = 0.4e-3;
  return {
    id: 'bj5', topic: 'bjt', lesson: 'bjt-iv', kind: 'num', level: 'stretch', title: 'Early voltage and intrinsic gain',
    prompt: R`A BJT has $V_A = ${VA}$ V and runs at $I_C = 0.4$ mA. Find $r_o$ and the intrinsic gain $g_mr_o$ ($V_T = 25.9$ mV).`,
    fields: [{ label: R`$r_o$ (kΩ)`, answer: VA / IC / 1e3 }, { label: R`$g_mr_o$ (V/V)`, answer: VA / VT }],
    hint: R`$r_o = V_A/I_C$, $g_m = I_C/V_T$, so $g_mr_o = V_A/V_T$, whatever the current.`,
    steps: [R`$r_o = ${VA}\ \text{V}/0.4\ \text{mA} = ${sig(VA / IC / 1e3)}\ \text{k}\Omega$.`, R`$g_mr_o = V_A/V_T = ${VA}/0.0259 = ${sig(VA / VT)}$.`],
    solution: R`$r_o = ${sig(VA / IC / 1e3)}\ \text{k}\Omega$ and $g_mr_o \approx ${sig(VA / VT)}$, far more than a short-channel MOSFET gives.`,
    source: 'BJT characteristics', sim: 'bjt-iv',
  } satisfies Problem;
})();

export const DEVICE_PROBLEMS: Problem[] = [ca1, ca2, ca3, ca4, ca5, pj1, pj2, pj3, pj4, pj5, dm1, dm2, dm3, dm4, dm5, mi1, mi2, mi3, mi4, mi5, sc1, sc2, sc3, sc4, sc5, bj1, bj2, bj3, bj4, bj5];
