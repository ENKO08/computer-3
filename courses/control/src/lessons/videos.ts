// "Watch next" videos for each lesson. Neso Academy first; other channels where Neso's control
// series does not cover the topic. Every link was checked against its YouTube page or listing.
export interface Video { title: string; channel: string; id: string; why: string; min?: number }

const NESO = 'Neso Academy', BD = 'Brian Douglas', B3 = '3Blue1Brown', LUM = 'Christopher Lum', MIT = 'MIT OpenCourseWare', WELCH = 'Welch Labs';

export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const NESO_CHANNEL = NESO;

export const VIDEOS: Record<string, Video[]> = {
  'f-control': [
    { title: 'Introduction to Control Systems', channel: NESO, id: 'HcLYoCmWOjI', why: 'What a control system is, with everyday examples.' },
    { title: 'Open Loop Systems', channel: NESO, id: 'DE0hWLdkckg', why: 'Systems that never look at their output.' },
    { title: 'Closed Loop Systems', channel: NESO, id: '8m0VP5_feOY', why: 'Feedback: measure, compare, correct.' },
    { title: 'Control Systems Lectures - Closed Loop Control', channel: BD, id: 'O-OqgFE9SD4', why: 'An intuitive picture of why feedback works.', min: 9 },
  ],
  'f-complex': [
    { title: 'Imaginary Numbers Are Real [Part 1: Introduction]', channel: WELCH, id: 'T647CGsuOVU', why: 'Why we need imaginary numbers at all — short and visual.', min: 6 },
    { title: "The Physics of Euler's Formula | Laplace Transform Prelude", channel: B3, id: '-j8PzkZ70Lg', why: 'Why $e^{j\\omega t}$ goes round a circle — the idea behind every oscillating pole.', min: 28 },
  ],
  'f-roots': [
    { title: 'Zeros and Poles of a Transfer Function', channel: NESO, id: 'AZ7_MvANy_Q', why: 'Where roots show up in control: the poles and zeros.', min: 7 },
  ],
  'f-de': [
    { title: "Differential equations, a tourist's guide | DE1", channel: B3, id: 'p_di4Zn4wz4', why: 'What a differential equation says, with beautiful pictures.', min: 27 },
    { title: 'Review of Linear Time-Invariant (LTI) Systems', channel: NESO, id: 'O9VvhRPFsiY', why: 'The kind of system every lesson here assumes.' },
  ],
  laplace: [
    { title: 'Review of Laplace Transform (Part 1)', channel: NESO, id: 'O87pL_uS4B0', why: 'The definition, step by step.' },
    { title: 'Review of Laplace Transform (Part 2)', channel: NESO, id: 'oaKlziuYQek', why: 'Continues with the standard transforms.' },
    { title: 'But what is a Laplace Transform?', channel: B3, id: 'j0wJBEZdwLs', why: 'What the transform really measures, and what the s-plane means.', min: 35 },
    { title: 'Why Laplace transforms are so useful', channel: B3, id: 'FE-hM1kRK4Y', why: 'A mass on a spring solved through its poles — this course in miniature.', min: 23 },
  ],
  'partial-fractions': [
    { title: 'Partial Fractions and Laplace Inverse', channel: MIT, id: 'D6Rd1K93nSA', why: 'A worked inverse transform by partial fractions.' },
    { title: 'Review of Laplace Transform (Part 3)', channel: NESO, id: 'ondVQd-mJ5k', why: 'More transform pairs and properties used when inverting.' },
  ],
  'transfer-functions': [
    { title: 'Introduction to Transfer Function', channel: NESO, id: 'AvaZ_E-nFTk', why: 'The definition, with zero initial conditions.', min: 6 },
    { title: 'Transfer Function (Solved Problem 5)', channel: NESO, id: 'kAvFMo6uA14', why: 'The transfer function of an RLC circuit.', min: 5 },
    { title: 'Modelling of Physical Systems', channel: NESO, id: 'r8vfbfjJAmU', why: 'How physical laws turn into models.' },
    { title: 'Translational Mechanical Systems', channel: NESO, id: 'Ld3tHMCLEaE', why: 'Mass, spring and damper equations.' },
    { title: 'Analogous Systems', channel: NESO, id: 'RUwQkXroaig', why: 'The electrical–mechanical analogy.' },
  ],
  'rlc-impedance': [
    { title: 'Modelling of Electrical Systems (Solved Example 1)', channel: NESO, id: 'O8SBXQbicro', why: 'A series RLC circuit by the voltage-divider rule — exactly this lesson’s method.' },
    { title: 'Modelling of Electrical Systems (Solved Example 2)', channel: NESO, id: 'iDqH0Dvkd4w', why: 'A second circuit worked the same way.' },
    { title: 'Modelling of Electrical Systems (Solved Problem)', channel: NESO, id: 'flyWJzZUcik', why: 'Exam-style practice.' },
    { title: 'Transfer Function (Solved Problem 5)', channel: NESO, id: 'kAvFMo6uA14', why: 'An RLC transfer function and the order of the circuit.', min: 5 },
  ],
  'block-diagrams': [
    { title: 'Introduction to Block Diagrams', channel: NESO, id: 'IqxJpaKuQGo', why: 'Blocks, summing points and pickoff points.', min: 7 },
    { title: 'Block Diagram Reduction Rules - Part 1', channel: NESO, id: 't_k7oRICmWo', why: 'Cascade, parallel and feedback rules.', min: 10 },
    { title: 'Block Diagram Reduction Rules - Part 2', channel: NESO, id: 'iLSb89PK_ec', why: 'Moving summing and pickoff points.' },
    { title: 'Transfer Function of a Closed Loop System', channel: NESO, id: 'WOeMqgyJK-A', why: 'Where G/(1 + GH) comes from.' },
  ],
  'bd-practice': [
    { title: 'Block Diagram Reduction (Solved Example 1)', channel: NESO, id: 'Aabq8t9EE1M', why: 'A full reduction, start to finish.', min: 7 },
    { title: 'Block Diagram Reduction (Solved Example 2)', channel: NESO, id: 'bk5Lmk-mr-I', why: 'Another diagram with moved pickoff points.' },
    { title: 'Block Diagram Reduction (Solved Problem 1)', channel: NESO, id: 'p8WzG3rM9HY', why: 'An exam (GATE) problem, with a shortcut.' },
    { title: 'Block Diagram Reduction (Solved Problem 2)', channel: NESO, id: 'T3AD4rxIJxI', why: 'More exam practice.' },
    { title: 'Block Diagram Reduction (Solved Problem 3)', channel: NESO, id: '5dJCEiGrJkE', why: 'More exam practice.' },
    { title: 'Block Diagram Reduction (Solved Problem 4)', channel: NESO, id: 'aIQkm75f6fU', why: 'More exam practice.' },
  ],
  'signal-flow': [
    { title: 'Introduction to Signal Flow Graphs', channel: NESO, id: '10WwDd2QopQ', why: 'Nodes, branches, paths and loops.' },
    { title: "Mason's Gain Rule", channel: NESO, id: 'k0zeegbCa38', why: 'The formula, term by term.' },
    { title: "Mason's Gain Rule (Solved Example 1)", channel: NESO, id: 'kYhaqsCxltE', why: 'A first worked example.' },
    { title: "Mason's Gain Rule (Solved Example 2)", channel: NESO, id: 'HXzkI6spMD4', why: 'With non-touching loops.' },
    { title: "Limitations of Mason's Gain Rule", channel: NESO, id: 'x5BuhkauVsw', why: 'When to reach for block reduction instead.' },
  ],
  'poles-zeros': [
    { title: 'Zeros and Poles of a Transfer Function', channel: NESO, id: 'AZ7_MvANy_Q', why: 'Definitions and how to find them.', min: 7 },
    { title: 'DC Gain of a System', channel: NESO, id: 'xV1tCIGyTDk', why: 'The steady output for a unit step: G(0).' },
  ],
  'first-order': [
    { title: 'Time Constant Form of a Control System', channel: NESO, id: 'PDRw5vPwhVU', why: 'Writing a system as 1/(τs + 1).' },
    { title: 'Step Response of a System', channel: NESO, id: 'virn3Nnwb3A', why: 'The first-order step response.' },
    { title: 'Ramp Response of a System', channel: NESO, id: '140-u61J2NQ', why: 'And its response to a ramp.' },
    { title: 'Time Response Analysis', channel: NESO, id: 'i_b_Dv6uYZQ', why: 'Transient and steady-state parts of a response.' },
  ],
  'second-order': [
    { title: 'System Response Characteristics', channel: NESO, id: 'Euly5rHtex4', why: 'The words used to describe a response.' },
    { title: 'Deriving Percent Overshoot, Settling Time, and Other Performance Metrics', channel: LUM, id: 'QWCLthgJEbc', why: 'Neso’s series stops before second-order responses; this derives them from scratch.' },
    { title: 'Why Laplace transforms are so useful', channel: B3, id: 'FE-hM1kRK4Y', why: 'A damped, driven spring and its poles, animated.', min: 23 },
  ],
  's-plane': [
    { title: 'The Root Locus Method - Introduction', channel: BD, id: 'CRvVDoQJjYI', why: 'Its first half reads pole positions in the s-plane as behaviour.', min: 13 },
    { title: 'But what is a Laplace Transform?', channel: B3, id: 'j0wJBEZdwLs', why: 'Why each point of the s-plane is a time function.', min: 35 },
  ],
  specs: [
    { title: 'Deriving Percent Overshoot, Settling Time, and Other Performance Metrics', channel: LUM, id: 'QWCLthgJEbc', why: 'Every formula in this lesson, derived carefully.' },
    { title: 'Time Response Analysis', channel: NESO, id: 'i_b_Dv6uYZQ', why: 'Neso’s introduction to time response.' },
  ],
  'find-the-time': [
    { title: 'Transfer Function of a Closed Loop System', channel: NESO, id: 'WOeMqgyJK-A', why: 'Step 1 of the routine: get the closed-loop T(s).' },
    { title: 'Block Diagram Reduction (Solved Example 1)', channel: NESO, id: 'Aabq8t9EE1M', why: 'Reducing a diagram to a single block.', min: 7 },
    { title: 'Deriving Percent Overshoot, Settling Time, and Other Performance Metrics', channel: LUM, id: 'QWCLthgJEbc', why: 'Where tp, %OS and ts come from — Neso does not cover this part.' },
  ],
  'design-region': [
    { title: 'The Root Locus Method - Introduction', channel: BD, id: 'CRvVDoQJjYI', why: 'How requirements become regions of the s-plane.', min: 13 },
  ],
  'dominant-poles': [
    { title: 'The Concept of Dominant Pole', channel: NESO, id: '_s1Z33VXjbU', why: 'Why the slowest poles dominate.' },
    { title: 'Dominant Pole (Solved Problem)', channel: NESO, id: 'a3KUBu8NEr0', why: 'Approximating a higher-order system.' },
  ],
  stability: [
    { title: 'Introduction to Stability Analysis', channel: NESO, id: 'nzZ19jKm-jk', why: 'Stable, unstable and marginal, by pole location.' },
  ],
  routh: [
    { title: 'Routh-Hurwitz Criteria', channel: NESO, id: 'cyannwIgg1E', why: 'Building the array and reading the first column.', min: 30 },
    { title: 'Applications of R-H Criteria (Part 1)', channel: NESO, id: 'S0_Hd5M7aJY', why: 'Finding the range of K for stability.' },
    { title: 'Applications of R-H Criteria (Part 2)', channel: NESO, id: 'A6yoSixJ5eM', why: 'More on K ranges and marginal stability.' },
    { title: 'R-H Criteria (Solved Problem 1)', channel: NESO, id: 'HSNxlPDXyK0', why: 'Exam-style practice.' },
  ],
  'routh-special': [
    { title: 'Routh-Hurwitz Criteria - Special Case 1', channel: NESO, id: 'eP4Ymo785OI', why: 'A zero in the first column: the ε method and the reversed polynomial.' },
    { title: 'Routh-Hurwitz Criteria - Special Case 2', channel: NESO, id: 'yg1ZJccfoQE', why: 'A whole row of zeros and the auxiliary equation.' },
  ],
  sse: [
    { title: 'Initial Value and Final Value Theorems', channel: NESO, id: '5nQ03xrxkVw', why: 'The theorem behind every steady-state error.' },
    { title: 'Final Value Theorem (Solved Problem)', channel: NESO, id: 'I2PVznzwatU', why: 'Using it, and when it does not apply.' },
    { title: 'Final Value Theorem and Steady State Error', channel: BD, id: 'PXxveGoNRUw', why: 'Steady-state error intuitively — the part Neso’s series skips.', min: 12 },
  ],
  'error-constants': [
    { title: 'Types of Systems', channel: NESO, id: 'IRdDcSO_fQw', why: 'System type: counting poles at the origin.' },
    { title: 'Final Value Theorem and Steady State Error', channel: BD, id: 'PXxveGoNRUw', why: 'How integrators remove steady-state error.', min: 12 },
  ],
  'disturbance-sensitivity': [
    { title: 'Sensitivity of Control System (Part - 1)', channel: NESO, id: 'yHzXOcCelts', why: 'What sensitivity means.' },
    { title: 'Sensitivity of Control System (Part - 2)', channel: NESO, id: 'OHfMMwnDeoc', why: 'Open loop versus closed loop.' },
    { title: 'Sensitivity of Control System (Part - 3)', channel: NESO, id: 'K90ruEF31HA', why: 'Sensitivity to the feedback element.' },
    { title: 'Sensitivity of Control System (Solved Example)', channel: NESO, id: 'jvqNNilhzog', why: 'A worked example.' },
  ],
  'root-locus': [
    { title: 'The Root Locus Method - Introduction', channel: BD, id: 'CRvVDoQJjYI', why: 'What the locus is and why it is useful — not covered in Neso’s series.', min: 13 },
    { title: 'Sketching Root Locus Part 1', channel: BD, id: 'eTVddYCeiKI', why: 'The sketching rules, one at a time.', min: 13 },
  ],
  'root-locus-examples': [
    { title: 'Sketching Root Locus Part 2', channel: BD, id: 'jb_FiP5tKig', why: 'Break-away points, asymptotes and the jω crossing.', min: 17 },
    { title: 'Sketching Root Locus Part 1', channel: BD, id: 'eTVddYCeiKI', why: 'The rules again, if you need them.', min: 13 },
  ],
  compensation: [
    { title: 'What are Lead Lag Compensators? An Introduction.', channel: BD, id: 'xLhvil5sDcU', why: 'What adding a pole and a zero does.', min: 11 },
    { title: 'Designing a Lead Compensator with Root Locus', channel: BD, id: 'NMpmb0ihoFo', why: 'A full design on the root locus.', min: 14 },
  ],
};
