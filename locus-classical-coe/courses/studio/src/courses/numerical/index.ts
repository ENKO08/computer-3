import type { CourseDef } from '../../kit/types';
import { PART1 } from './lessons/part1';
import { PART2 } from './lessons/part2';
import { PART3 } from './lessons/part3';
import { PART4 } from './lessons/part4';
import { PART5 } from './lessons/part5';
import { TOPICS, PROBLEMS, SOURCES } from './lab';
import { VIDEOS } from './videos';
import { WIDGETS } from './widgets';
import { NumHero } from './widgets/Basics';
import { createElement } from 'react';

export const NUM: CourseDef = {
  key: 'math351',
  code: 'MATH 351',
  name: 'Numerical Analysis',
  short: 'Numerical Analysis',
  accent: '#FF7EB6',
  accentRgb: '255 126 182',
  storageKey: 'calm-math351-progress-v1',
  tagline: ['Approximate. Iterate. Converge.', 'Then watch the error shrink.'],
  intro: 'Interactive lessons for MATH 351: naive Gaussian elimination and its pitfalls, partial pivoting and determinants, LU decomposition, inverses and many right-hand sides, Cholesky and tridiagonal systems, Jacobi, Gauss–Seidel and SOR iteration, fixed-point and Newton’s methods for nonlinear systems, direct, Lagrange and divided-difference interpolation, and the trapezium, Simpson’s 1/3 and 3/8 rules. **Every worked example in the twelve lecture notes** is solved step by step in the Mastery Lab, and slips in the printed notes are flagged and corrected.',
  follows: 'the twelve MATH 351 supplementary lecture notes (direct methods 1.1–1.4, iterative methods 2.1–2.2, interpolation 3.1–3.3 and numerical integration 4.1–4.3)',
  parts: [
    { n: 1, title: 'Gaussian elimination', blurb: 'Forward elimination and back substitution, the two pitfalls (zero pivots and round-off with chopped digits), and partial pivoting with determinants read off the pivots. Lectures 1.1 and 1.2.' },
    { n: 2, title: 'Factorisations', blurb: 'LU decomposition and when it pays, inverses and many right-hand sides, elimination written as matrices with partial and complete pivoting, Cholesky for symmetric positive definite matrices, and tridiagonal systems in about 4n operations. Lectures 1.3 and 1.4.' },
    { n: 3, title: 'Iterative methods', blurb: 'Jacobi, Gauss–Seidel and SOR, diagonal dominance and the spectral-radius test for convergence; then nonlinear systems by fixed-point iteration and Newton’s method, full and modified. Lectures 2.1 and 2.2.' },
    { n: 4, title: 'Interpolation', blurb: 'The direct method, Lagrange’s weights and Newton’s divided differences, all on the rocket data, with derivatives and integrals from the interpolant. Lectures 3.1 to 3.3.' },
    { n: 5, title: 'Numerical integration', blurb: 'The trapezium rule, Simpson’s 1/3 and 3/8 rules, single and multiple segment, their error formulas, and mixing the Simpson rules for any number of segments. Lectures 4.1 to 4.3.' },
  ],
  lessons: [...PART1, ...PART2, ...PART3, ...PART4, ...PART5],
  topics: TOPICS,
  problems: PROBLEMS,
  sources: SOURCES,
  videos: VIDEOS,
  preferredChannel: 'SkanCity Academy',
  widgets: WIDGETS,
  hero: () => createElement(NumHero),
  heroCaption: 'Cut the area under the rocket’s velocity into trapeziums and the estimate of the distance closes in on the exact 11 061 m: four times closer each time the strips are halved. Part 5 explains why.',
  extra: { href: './cbe/index.html', label: 'MATH 351 Practice CBE', nav: 'CBE', blurb: 'The original MATH 351 practice CBE, kept beside the lessons: the 2022 midsem and three mock papers or any single lecture topic, timed, marked at once, with a review of every answer.' },
  features: [
    { t: 'Step through every method', d: 'Watch elimination row by row with chopping to k digits, pivot and read the determinant, build L, U and H, sweep Jacobi, Gauss–Seidel and SOR with the error on a log scale, follow Newton’s method across two zero curves, fit and weight interpolants, and refine trapeziums and parabolas under the rocket curve.' },
    { t: 'Every lecture example, solved', d: 'All the worked examples of the twelve notes and the Lecture 2.2 exercises, plus midsem-style questions and extra practice, with answers checked instantly and solutions you open one step at a time. Slips in the printed notes, such as a wrong f₂ in Exercise 5 or the swapped digits in 11,601.47, are flagged and corrected.' },
    { t: 'SkanCity Academy for each lesson', d: 'Hand-picked SkanCity Academy videos for twelve of the eighteen lessons, and the Holistic Numerical Methods series that many of the notes’ examples come from where SkanCity has no video on the topic.' },
  ],
  examNote: 'MATH 351 papers ask you to **carry out a method by hand**: forward elimination with a stated number of chopped digits, partial pivoting and determinants, L and U or H, a few Jacobi, Gauss–Seidel or SOR sweeps with their errors, one or two Newton steps for a nonlinear system, an interpolated value with its error, and an integral by the trapezium or Simpson’s rules. Show every intermediate number, state the formula first, and give relative errors as percentages.',
};
