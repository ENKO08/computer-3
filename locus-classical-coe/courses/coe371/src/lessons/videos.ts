// "Watch next" videos for each lesson. Neso Academy first where its Analog Electronics series covers
// the topic; other channels fill the gaps. Every id, title and channel was checked against YouTube's
// oEmbed record (December 2026).
export interface Video { title: string; channel: string; id: string; why: string; min?: number }

const NESO = 'Neso Academy', AAE = 'ALL ABOUT ELECTRONICS', GEGNER = 'Joel Gegner', DANNER = 'Aaron Danner',
  EES = 'EEStream', REM = 'Stephen Remillard', IITK = 'SSCD IIT Kanpur';

export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const NESO_CHANNEL = NESO;

export const VIDEOS: Record<string, Video[]> = {
  'opamp-ideal': [
    { title: 'Operational Amplifiers - Inverting & Non Inverting Op-Amps', channel: 'The Organic Chemistry Tutor', id: 'idJEMYhrIfs', why: 'The two basic amplifiers, with plenty of worked numbers.' },
    { title: 'Op-Amp: Summing Amplifier (Inverting and Non-Inverting Summing Amplifiers)', channel: AAE, id: 'jsKSfaFQ4d4', why: 'The weighted summer, derived step by step.' },
    { title: 'Op-Amp Integrator (with Derivation and Solved Examples)', channel: AAE, id: 'OPvs7A554Rw', why: 'Why a capacitor in the feedback path integrates, with solved examples.' },
  ],
  'opamp-gain': [
    { title: 'Op-amp Finite Open-Loop Gain [Op-amp TS 13]', channel: 'electronevice', id: 'EhnKVOoTQqo', why: 'What happens to the basic circuits once $A$ is no longer infinite.' },
    { title: 'Derivation of Non-Inverting Op-Amp, Closed loop gain, Input Impedance, Output Impedance In English', channel: 'Learning Electronics', id: 'Ff_Top73fH0', why: 'The closed-loop gain, $R_{in}$ and $R_{out}$ of the noninverting amplifier, derived.' },
    { title: 'ECE 3110 - Lecture 13b: Finite Gain in Op-Amps', channel: EES, id: '_Crj4dqnBTQ', why: 'A university lecture on finite gain and how it falls with frequency.' },
  ],
  'opamp-bw': [
    { title: 'Op-Amp: Gain Bandwidth Product and Frequency Response', channel: AAE, id: 'wfkzz1rg-xk', why: 'The open-loop curve and why gain × bandwidth stays constant.' },
    { title: '#172: Basics of Op Amp Gain Bandwidth Product and Slew Rate Limit', channel: 'w2aew', id: 'UooUGC7tNRg', why: 'The same ideas measured on the bench with a real op amp and an oscilloscope.' },
  ],
  'opamp-large': [
    { title: 'Op-Amp Slew Rate Explained (with Examples)', channel: AAE, id: '2DFIr6t1hbc', why: 'Slew rate, what it does to sines and squares, and the $2\\pi fV_p$ limit.' },
    { title: 'Op-Amp AC imperfections - Slew rate, full power bandwidth, gain bandwidth product (OP08)', channel: GEGNER, id: 'vSRyoloLQ6o', why: 'Slew rate and full-power bandwidth worked through as a lecture.' },
  ],
  'opamp-dc': [
    { title: 'Op-Amp: Input Offset Voltage Explained', channel: AAE, id: 'hUu3SqRSYyA', why: 'Where offset voltage comes from and how the noise gain multiplies it.' },
    { title: 'Op-amp DC Imperfections - VOS, IB, and IOS with examples (OP07)', channel: GEGNER, id: 'RpQcBt_DNxk', why: 'All three DC errors, the compensation resistor, and worked examples.' },
  ],
  carriers: [
    { title: 'Intrinsic and Extrinsic Semiconductors', channel: NESO, id: 'z3MlkNUuq9w', why: 'Pure silicon, doping, and n-type and p-type material.' },
    { title: 'Fermi level in semiconductors', channel: 'Engineering Physics by Sanjiv', id: 'eSTu7G-0pgg', why: 'Where the Fermi level sits in intrinsic, n-type and p-type silicon.' },
  ],
  'pn-junction': [
    { title: 'PN Junction Diode (No Applied Bias)', channel: NESO, id: 'cAu_Qv6rsM8', why: 'How diffusion builds the depletion region and the barrier.' },
    { title: 'PN Junction Diode (Forward-Bias Condition)', channel: NESO, id: 'yvH4tgqqu2U', why: 'What forward bias does to the depletion layer and the barrier.' },
  ],
  'diode-models': [
    { title: 'V-I Characteristics of PN Junction Diode', channel: NESO, id: '_vKeaPHXF9U', why: 'The forward and reverse curve that every model approximates.' },
    { title: 'Diode Equivalent Circuits', channel: NESO, id: '06Or9jeeZPM', why: 'Piecewise-linear, constant-drop and ideal models side by side.' },
  ],
  'mosfet-iv': [
    { title: 'Drain Characteristics of Enhancement-Type MOSFET', channel: NESO, id: 'CwFc6rRMg24', why: 'The output curves: where triode ends and saturation begins.' },
    { title: 'MOSFET - Enhancement Type MOSFET Explained (Construction, Working and Characteristics Explained)', channel: AAE, id: 'l9LBIy9Ioxo', why: 'How the channel forms, from construction to the transfer curve.' },
  ],
  'short-channel': [
    { title: 'The Effect of Velocity Saturation on the IV Model of a MOSFET, Lecture 56', channel: REM, id: '4t7v0UcNAPA', why: 'The square law modified step by step for velocity saturation.' },
    { title: 'Drain Induced Barrier Lowering (DIBL) in Short-Channel MOSFETs, Lecture 73', channel: REM, id: 'SjxVE0oZlL4', why: 'How the drain lowers the threshold in a short device.' },
  ],
  'bjt-iv': [
    { title: 'CB Transistor (Input Characteristics & Early Effect)', channel: NESO, id: 'D4J9Yc8oJ34', why: 'The transistor as two junctions, and base-width modulation.' },
    { title: 'BJT- Early Effect (Base Width Modulation) Explained', channel: AAE, id: 'BOk501WULQs', why: 'The Early effect and the Early voltage on the output curves.' },
  ],
  'small-signal': [
    { title: 'Small-Signal Parameters of MOSFETs: Formulas and Equations for Transconductance and Output Impedance', channel: 'Institute of Electronics - TU Graz', id: 'wqXw0MWiL2A', why: 'Linearising the MOSFET around its bias point to get $g_m$ and $r_o$.' },
    { title: 'BJT Small signal model and example problems (BJT-A04)', channel: GEGNER, id: 'uWJPtWaSjvs', why: 'The hybrid-π and T models derived, then used on common-emitter stages.' },
  ],
  'cs-amp': [
    { title: 'MOSFET Common Source Amplifier - Small Signal Analysis ( Voltage Divider Bias )', channel: AAE, id: 'T-0X1N9N5V8', why: 'The gain with and without a source resistor, with a solved example.' },
    { title: 'Everything Explained: Common Source Amplifiers (26-Transistors)', channel: DANNER, id: 'zL4gPi0m1zg', why: 'A thorough tour of the common-source stage, from bias to gain.' },
  ],
  miller: [
    { title: 'Miller Effect (16-Transistors)', channel: DANNER, id: 'iGN5DV7nPHU', why: 'Why a small capacitor across an inverting stage limits its bandwidth.' },
    { title: 'What Is The Miller Effect - Clearly Explained', channel: 'Professor Govalla', id: 'A9aejddS1g0', why: 'Miller’s theorem and the multiplied capacitance, step by step.' },
  ],
  'two-stage': [
    { title: 'ECE 3110 - Lecture 17 - Part 1 - Op amp Compensation - Two stage Miller', channel: EES, id: 'k_BREAp08PA', why: 'Miller compensation of the two-stage op amp, as a lecture.' },
  ],
  'cmos-vtc': [
    { title: 'ECE 165 - Lecture 3: The Inverter and MOS Transistor Theory (2021)', channel: 'Patrick Mercier', id: '--GsFxXLE9Q', why: 'The inverter’s transfer curve and noise margins, from a UCSD course.' },
    { title: 'The Switching Threshold of the Inverter Is Not Always VDD/2 | The Model Explained', channel: 'Abhijit Pethe', id: '6OxUnlOYf_o', why: 'Deriving $V_M$ and how transistor sizing moves it.' },
  ],
  'delay-power': [
    { title: 'Lecture 8: Propagation delay of a CMOS inverter', channel: IITK, id: 'JHrD9Kr3r08', why: 'How the load capacitance and drive current set the delay.' },
    { title: 'Lecture 10: Power consumption in CMOS inverter', channel: IITK, id: 's47GSEU10KE', why: 'Dynamic, short-circuit and leakage power.' },
  ],
  fabrication: [
    { title: 'How are Microchips Made? CPU Manufacturing Process Steps', channel: 'Branch Education', id: 'dX9CGRZwD-w', why: 'A 3D-animated tour of a fab: photolithography, deposition, etching and more.' },
  ],
};
