// Mastery Lab topics and problems for STAT 392. Every question in the Random Variables and Special
// Discrete Distributions slides and in Tutorial Sets 2 and 3 appears here (exact duplicates merged,
// both sources named), followed by a few extra practice questions.
import type { Topic } from '../../../kit/types';
import { P1 } from './problems1';
import { P2 } from './problems2';
import { P3 } from './problems3';

export const TOPICS: Topic[] = [
  { id: 'bayes', label: 'Probability & Bayes', lessons: ['intro', 'bayes'] },
  { id: 'pmf', label: 'Random variables & PMFs', lessons: ['rv', 'pmf'] },
  { id: 'pdf', label: 'Densities (PDFs)', lessons: ['pdf'] },
  { id: 'cdf', label: 'Distribution functions (CDFs)', lessons: ['cdf'] },
  { id: 'expect', label: 'Expectation & variance', lessons: ['expectation', 'variance'] },
  { id: 'mgf', label: 'Moments & MGFs', lessons: ['mgf'] },
  { id: 'binom', label: 'Uniform, Bernoulli & binomial', lessons: ['bernoulli', 'binomial'] },
  { id: 'hyper', label: 'Multinomial & hypergeometric', lessons: ['sampling'] },
  { id: 'waiting', label: 'Geometric & negative binomial', lessons: ['geometric'] },
  { id: 'poisson', label: 'Poisson', lessons: ['poisson'] },
  { id: 'mixed', label: 'Choosing the model', lessons: ['choosing'] },
];

export const PROBLEMS = [...P1, ...P2, ...P3];

/** The documents the questions come from, for the Lab's "from" filter (matched anywhere in Problem.source). */
export const SOURCES = [
  { label: 'Slides: Random Variables', match: 'Slides: Random Variables' },
  { label: 'Slides: Discrete Distributions', match: 'Slides: Discrete Distributions' },
  { label: 'Tutorial Set 2', match: 'Tutorial Set 2' },
  { label: 'Tutorial Set 3', match: 'Tutorial Set 3' },
  { label: 'Extra practice', match: 'Practice' },
];
