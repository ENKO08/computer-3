// Mastery Lab topics and problems for TE 385. Every worked example and exercise in Lectures 1–7, 12
// and 13, every question of the two past papers and the midsem paper, and some extra practice.
import type { Topic } from '../../../kit/types';
import { P1 } from './problems1';
import { P2 } from './problems2';

export const TOPICS: Topic[] = [
  { id: 'classify', label: 'Classifying signals', lessons: ['signals'] },
  { id: 'periodic', label: 'Periodicity', lessons: ['periodic'] },
  { id: 'energy', label: 'Energy & power', lessons: ['energy'] },
  { id: 'elementary', label: 'Impulse, step & ramp', lessons: ['elementary'] },
  { id: 'ops', label: 'Shift, scale, reverse', lessons: ['operations'] },
  { id: 'systems', label: 'System properties', lessons: ['systems'] },
  { id: 'conv', label: 'Convolution', lessons: ['convolution'] },
  { id: 'diffeq', label: 'Difference equations', lessons: ['difference'] },
  { id: 'fseries', label: 'Fourier series', lessons: ['fseries'] },
  { id: 'spectra', label: 'Line spectra', lessons: ['spectra'] },
  { id: 'ft', label: 'Fourier transform', lessons: ['ftransform'] },
  { id: 'laplace', label: 'Laplace & the ROC', lessons: ['laplace'] },
  { id: 'ilaplace', label: 'Inverse Laplace', lessons: ['ilaplace'] },
  { id: 'ztrans', label: 'z-transform', lessons: ['ztransform'] },
  { id: 'izt', label: 'Inverse z & systems', lessons: ['zinverse'] },
];

export const PROBLEMS = [...P1, ...P2];

/** The documents the questions come from, for the Lab's "from" filter (matched anywhere in Problem.source). */
export const SOURCES = [
  { label: 'Lecture examples', match: 'Lecture' },
  { label: 'Past paper A', match: 'Past paper A' },
  { label: 'Past paper B', match: 'Past paper B' },
  { label: 'Midsem paper', match: 'Midsem' },
  { label: 'Extra practice', match: 'Extra practice' },
];
