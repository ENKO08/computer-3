import type { CourseDef } from '../../kit/types';
import { PART1 } from './lessons/part1';
import { PART2 } from './lessons/part2';
import { PART3 } from './lessons/part3';
import { PART4 } from './lessons/part4';
import { PART5 } from './lessons/part5';
import { TOPICS, PROBLEMS, SOURCES } from './lab';
import { VIDEOS } from './videos';
import { WIDGETS } from './widgets';
import { SigHero } from './widgets/Basics';
import { createElement } from 'react';
import { SIGNAL_EXAMPLES } from '../../../../matlab/examples/signals';

export const SIG: CourseDef = {
  key: 'te385',
  code: 'TE 385',
  name: 'Signals & Systems',
  short: 'Signals',
  accent: '#6E8BFF',
  accentRgb: '110 139 255',
  storageKey: 'calm-te385-progress-v1',
  matlab: { kind: 'signals', examples: SIGNAL_EXAMPLES },
  tagline: ['Hear the harmonics.', 'Then transform them.'],
  intro: 'Interactive lessons for TE 385: classifying signals, periodicity, energy and power, the impulse, step and ramp, shifting and scaling, system properties, convolution, difference equations, Fourier series and transforms, and the Laplace and z-transforms with their regions of convergence. **Every lecture example, both past papers and the midsem paper** are worked in the Mastery Lab, step by step.',
  follows: 'the TE 385 lecture notes by Bright Yeboah-Akowuah (Lectures 1–7, 12 and 13), two past papers and the midsem paper',
  parts: [
    { n: 1, title: 'Signals', blurb: 'What signals are and how to classify them; periodic signals and fundamental periods; energy and power; the impulse, step and ramp; shifting, scaling and reversal. Lectures 1 and 2.' },
    { n: 2, title: 'Systems', blurb: 'Linearity, time invariance, causality and memory; the impulse response and convolution; difference equations and block diagrams. Lecture 7.' },
    { n: 3, title: 'Fourier analysis', blurb: 'Fourier series in trigonometric and complex form, line spectra, and the Fourier transform with its properties. Lectures 3 and 4.' },
    { n: 4, title: 'The Laplace transform', blurb: 'The bilateral Laplace transform, poles, zeros and the region of convergence, and inverse transforms by partial fractions. Lectures 5 and 12.' },
    { n: 5, title: 'The z-transform', blurb: 'The z-transform and its ROC, inverse z-transforms, and LTI systems described by difference equations. Lectures 6 and 13.' },
  ],
  lessons: [...PART1, ...PART2, ...PART3, ...PART4, ...PART5],
  topics: TOPICS,
  problems: PROBLEMS,
  sources: SOURCES,
  videos: VIDEOS,
  preferredChannel: 'Neso Academy',
  widgets: WIDGETS,
  hero: () => createElement(SigHero),
  heroCaption: 'Add sines at 1, 3, 5, … times the fundamental, each 1/n as tall, and a square wave appears. Part 3 explains exactly why.',
  extra: { href: './trainer/index.html', label: 'TE 385 Trainer', nav: 'Trainer', blurb: 'The original TE 385 trainer, kept beside the lessons: timed exams from 40 past-paper-style questions, seven concept labs and a convolution and recursion simulator.' },
  features: [
    { t: 'Every idea is live', d: 'Line up the periods of a sum, squeeze a pulse into an impulse, shift and scale signals corner by corner, test systems by experiment, convolve step by step, build waves from harmonics and drag poles across the ROC.' },
    { t: 'Every example and past question, solved', d: 'All the lecture examples and exercises, both past papers and the midsem paper, with answers checked instantly and solutions you open one step at a time. Slips in the printed notes are flagged and corrected.' },
    { t: 'Neso Academy for each lesson', d: 'Hand-picked Neso Academy videos for every lesson, with Barry Van Veen, 3Blue1Brown and others where they explain a topic better.' },
  ],
  examNote: 'TE 385 papers ask you to **find fundamental periods**, **sketch shifted and scaled signals**, compute **energy and power**, find **Fourier coefficients**, and find **Laplace or z-transforms with their ROC** and their inverses by **partial fractions**. Show each formula, the substitution and the answer, and always state the ROC.',
};
