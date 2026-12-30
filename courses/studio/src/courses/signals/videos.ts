// "Watch" videos for each lesson. Neso Academy's Signals and Systems series first, as asked; where
// it has no video on exactly the lesson's topic, the clearest well-regarded alternative (Barry Van
// Veen, John Buck, 3Blue1Brown, IllinoisDSP). Titles and channels were checked against YouTube's
// oEmbed data (noembed.com) on 29 Dec 2026.
import type { Video } from '../../kit/types';

const N = 'Neso Academy';
export const VIDEOS: Record<string, Video[]> = {
  signals: [
    { id: 'H4hk6N5vC1Q', title: 'Continuous and Discrete Time Signals', channel: N, why: 'How continuous- and discrete-time signals are defined, written and drawn.' },
    { id: 'c_YLkvk_ZXI', title: 'Even and Odd Signals', channel: N, why: 'Symmetry about t = 0 and the even/odd decomposition.' },
    { id: 'bb_z42C-1-E', title: 'Even and Odd Signals (Solved Problem 1)', channel: N, why: 'Working out even and odd parts with the formulas.' },
  ],
  periodic: [
    { id: 'Gj9pDC_OBQU', title: 'Periodic and Non-Periodic Signals', channel: N, why: 'The definition, the fundamental period and the condition for a sum to be periodic.' },
    { id: 'A3Il3OyNoso', title: 'Periodic and Non-Periodic Signals (Solved Problems)', channel: N, why: 'Exam-style questions on fundamental periods of sums, like Q2(b) of the past papers.' },
    { id: 'dD_67ZmfPTc', title: 'Periodic Discrete Time Signals (Solved Problems)', channel: N, why: 'When a sampled sinusoid repeats, and how many samples it takes.' },
  ],
  energy: [
    { id: 'b7lpVBTSVIU', title: 'Energy Signals', channel: N, why: 'Why finite energy forces zero average power.' },
    { id: '7ajS31nqD78', title: 'Power Signals', channel: N, why: 'Average power, RMS value and why the energy of a power signal is infinite.' },
  ],
  elementary: [
    { id: 'suFh1FTETRI', title: 'Unit Impulse Signal', channel: N, why: 'The impulse as a pulse of unit area squeezed to zero width.' },
    { id: 'NjLTwEPjllI', title: 'Unit Step & Unit Ramp Sequences', channel: N, why: 'The discrete step and ramp and how they relate to the impulse.' },
    { id: 'Vdqq8LUhGG8', title: 'Impulse Signal (Solved Problems) | Part 2', channel: N, why: 'Sifting and scaling in integrals, like the ones in this lesson.' },
  ],
  operations: [
    { id: '9Cd5nVCFfc0', title: 'Time Shifting of Continuous-Time Signals', channel: N, why: 'Delay and advance, and which way the graph moves.' },
    { id: 'jnB-U5KBvN4', title: 'Time Scaling of Continuous-Time Signals', channel: N, why: 'Compression and expansion of the time axis.' },
  ],
  systems: [
    { id: 'wOQDGvCLOs8', title: 'Linear and Non-Linear Systems', channel: N, why: 'Superposition: additivity and homogeneity.' },
    { id: 'LezLNMznZm4', title: 'Time-Invariant and Time-Variant Systems', channel: N, why: 'The delayed-input versus delayed-output test.' },
    { id: 'mqwUtn5cip8', title: 'Causal and Non-Causal Systems', channel: N, why: 'Past, present and future inputs, with examples.' },
    { id: 'xJHJbo3VnmY', title: 'Static and Dynamic Systems', channel: N, why: 'Systems with and without memory.' },
  ],
  convolution: [
    { id: '-oNqg6JH0eI', title: 'Impulse Response and Convolution', channel: N, why: 'Where the convolution formula comes from for an LTI system.' },
    { id: 'A6qR7UhLvng', title: 'Discrete Time Convolution', channel: N, why: 'A discrete convolution worked out step by step.' },
    { id: 'KuXjwB4LzSA', title: 'But what is a convolution?', channel: '3Blue1Brown', why: 'A beautiful visual intuition for flip-and-slide.' },
  ],
  difference: [
    { id: 'MtHpbGUIGaA', title: 'Difference Equation Descriptions for Systems', channel: 'Barry Van Veen', why: 'How a difference equation describes a system, and the role of initial conditions.' },
    { id: 'Xfp7KkLLV1w', title: 'Block Diagrams for Linear Constant-Coefficient Difference Equations', channel: 'John Buck', why: 'Turning an equation into delays, gains and adders, and back.' },
  ],
  fseries: [
    { id: '9R3-0-Xg_Ro', title: 'Introduction to Fourier Series', channel: N, why: 'What a Fourier series is and why it works for periodic signals.' },
    { id: '0d-xE2SvsSo', title: 'Trigonometric Fourier Series', channel: N, why: 'The formulas for a₀, aₙ and bₙ.' },
    { id: 'Ck6k1ulzgec', title: 'Trigonometric Fourier Series (Example 1)', channel: N, why: 'The series of a rectangular wave, worked in full.' },
    { id: 'r6sGWTCMz2k', title: 'But what is a Fourier series? From heat flow to drawing with circles | DE4', channel: '3Blue1Brown', why: 'Rotating vectors that add up to any shape — the complex form, visually.' },
  ],
  spectra: [
    { id: 'oXrbcRyXj84', title: 'Complex Exponential Fourier Series', channel: N, why: 'The Xₙ formula and the exponential form of the series.' },
    { id: '1kvuy_t4lCM', title: 'Relation between Fourier Coefficients', channel: N, why: 'Moving between aₙ, bₙ and Xₙ.' },
  ],
  ftransform: [
    { id: 'rCw-FVegWJA', title: 'Introduction to Fourier Transform', channel: N, why: 'From the Fourier series to the transform, and when it exists.' },
    { id: 'M10lkIuJmTs', title: 'Fourier Transform of Basic Signals (Rectangular Function)', channel: N, why: 'The rectangular pulse and its sinc spectrum.' },
    { id: 'WjOlJ2lPZOg', title: 'Fourier Transform of Basic Signals (Exponential Signals)', channel: N, why: 'e^{−at}u(t) and the two-sided exponential of the midsem question.' },
    { id: 'ihfm31HOYJ8', title: 'Properties of Fourier Transform (Part 4)', channel: N, why: 'The time-shifting and frequency-shifting properties.' },
  ],
  laplace: [
    { id: '1wWiA0l2GQk', title: 'Introduction to Laplace Transform', channel: N, why: 'The Laplace transform as a generalised Fourier transform, bilateral and unilateral.' },
    { id: '06DQVFZtfGw', title: 'Condition for Existence of Laplace Transform', channel: N, why: 'How the ROC is found from the convergence of the integral.' },
    { id: 'bsPWkSYxm_k', title: 'Laplace Transform (Solved Problem 5)', channel: N, why: 'The common ROC of a sum of right- and left-sided terms.' },
  ],
  ilaplace: [
    { id: 'M9kt5ZSjX_I', title: 'Inverse Laplace Transform', channel: N, why: 'Partial fractions and the ROC in the inverse transform.' },
    { id: 'EkgwD4_RZnE', title: 'Inverse Laplace Transform (Solved Problem)', channel: N, why: 'An exam question solved from start to finish.' },
  ],
  ztransform: [
    { id: 'mJgVOV9jRZU', title: 'Introduction to Z-Transform', channel: N, why: 'The definition of the z-transform and what it is used for.' },
    { id: '4ZYlHTcdB8Q', title: 'Region of Convergence for the z-Transform', channel: 'Barry Van Veen', why: 'Why the ROC is a ring, for right-, left- and two-sided sequences.' },
    { id: 'TeNEZ_mTamM', title: 'z-transform: Example 2', channel: 'John Buck', why: 'The left-sided sequence −aⁿu[−n−1] and how its ROC differs.' },
  ],
  zinverse: [
    { id: 'zmePmNjga4E', title: '15 - Inverse 2-sided z-transform', channel: 'IllinoisDSP', why: 'How the ROC changes the inverse z-transform of the same X(z).' },
    { id: '93wJT3qIoH8', title: 'Inverse z Transform Explained Using Partial Fraction Expansion Method | 4.5b', channel: 'AK Hassan', why: 'Partial fractions of X(z)/z with a table of pairs, step by step.' },
    { id: 'qYENYgbIDzg', title: 'Properties of Z-Transform (Part 2)', channel: N, why: 'The scaling property, used with the differentiation property in this lesson.' },
  ],
};
