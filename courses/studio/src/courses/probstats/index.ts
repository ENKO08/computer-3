import type { CourseDef } from '../../kit/types';
import { PART1 } from './lessons/part1';
import { PART2 } from './lessons/part2';
import { PART3 } from './lessons/part3';
import { PART4 } from './lessons/part4';
import { PART5 } from './lessons/part5';
import { TOPICS, PROBLEMS, SOURCES } from './lab';
import { VIDEOS } from './videos';
import { WIDGETS } from './widgets';
import { PsHero } from './widgets/Basics';
import { createElement } from 'react';

export const PS: CourseDef = {
  key: 'stat392',
  code: 'STAT 392',
  name: 'Probability & Statistics',
  short: 'P&S',
  accent: '#EBD14E',
  accentRgb: '235 209 78',
  storageKey: 'calm-stat392-progress-v1',
  tagline: ['See the probability.', 'Then calculate it.'],
  intro: 'Interactive lessons for STAT 392: Bayes’ theorem, random variables, PMFs, PDFs and CDFs, expectation, variance and moment generating functions, and the special discrete distributions. Every chart is live, and **every question from your slides and Tutorial Sets 2 and 3** is in the Mastery Lab with a step-by-step solution.',
  follows: 'Dr. John Kwadey Okutu’s STAT 392 slides and Tutorial Sets 2 and 3',
  parts: [
    { n: 1, title: 'Probability foundations', blurb: 'Sample spaces, events and conditional probability, then the law of total probability and Bayes’ theorem — Tutorial Set 2’s first section.' },
    { n: 2, title: 'Random variables and distributions', blurb: 'Discrete and continuous random variables, probability mass and density functions, and cumulative distribution functions.' },
    { n: 3, title: 'Expectation, variance and moments', blurb: 'The mean and variance of any random variable, rules for aX + b, moments, and moment generating functions.' },
    { n: 4, title: 'Counting successes', blurb: 'The discrete uniform, Bernoulli, binomial, multinomial and hypergeometric distributions.' },
    { n: 5, title: 'Waiting times and rare events', blurb: 'The geometric and negative binomial distributions, the Poisson and its approximation to the binomial, and how to choose a model.' },
  ],
  lessons: [...PART1, ...PART2, ...PART3, ...PART4, ...PART5],
  topics: TOPICS,
  problems: PROBLEMS,
  sources: SOURCES,
  videos: VIDEOS,
  preferredChannel: 'jbstatistics',
  widgets: WIDGETS,
  hero: () => createElement(PsHero),
  heroCaption: 'As x sweeps along, the shaded area under the rainfall density is exactly the height of the CDF below it.',
  features: [
    { t: 'Every chart is live', d: 'Drag interval ends to shade areas, step through Bayes trees, slide parameters of the binomial, Poisson and geometric, and watch CDFs, means and variances update.' },
    { t: 'Every slide question, solved', d: 'All the Examples and Try questions from the slides and every question in Tutorial Sets 2 and 3, with answers checked instantly and solutions you open one step at a time. Slips in the printed notes are flagged and corrected.' },
    { t: 'Clear videos for each lesson', d: 'Hand-picked explanations from jbstatistics, 3Blue1Brown, StatQuest, Khan Academy and others, so you can hear each idea a second way.' },
  ],
  examNote: 'STAT 392 questions usually give a PMF, PDF or CDF and ask you to **check it, find a constant, compute probabilities, and find the mean and variance** — or describe a situation and expect you to **choose the right distribution** and use it. Show the formula, the substitution and the answer, and keep 4 significant figures.',
};
