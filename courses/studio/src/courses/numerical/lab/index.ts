// Mastery Lab topics and problems for MATH 351. Every worked example in the twelve supplementary
// lecture notes, the exercises of Lecture 2.2, midsem-style questions and extra practice.
import type { Topic } from '../../../kit/types';
import { P1 } from './problems1';
import { P2 } from './problems2';
import { P3 } from './problems3';

export const TOPICS: Topic[] = [
  { id: 'naive', label: 'Naive Gaussian elimination', lessons: ['naive'] },
  { id: 'roundoff', label: 'Pitfalls & round-off', lessons: ['roundoff'] },
  { id: 'pivoting', label: 'Partial pivoting & determinants', lessons: ['pivoting'] },
  { id: 'lu', label: 'LU decomposition', lessons: ['lu'] },
  { id: 'inverse', label: 'Inverses & many right-hand sides', lessons: ['inverse'] },
  { id: 'cholesky', label: 'Cholesky', lessons: ['cholesky'] },
  { id: 'tridiagonal', label: 'Tridiagonal systems', lessons: ['tridiagonal'] },
  { id: 'jacobi', label: 'Jacobi iteration', lessons: ['jacobi'] },
  { id: 'gaussseidel', label: 'Gauss–Seidel', lessons: ['gaussseidel'] },
  { id: 'sor', label: 'SOR & convergence', lessons: ['sor'] },
  { id: 'fixedpoint', label: 'Fixed-point iteration (systems)', lessons: ['fixedpoint'] },
  { id: 'newton', label: 'Newton’s method (systems)', lessons: ['newton'] },
  { id: 'direct', label: 'Direct-method interpolation', lessons: ['direct'] },
  { id: 'lagrange', label: 'Lagrange interpolation', lessons: ['lagrange'] },
  { id: 'divided', label: 'Divided differences', lessons: ['divided'] },
  { id: 'trapezium', label: 'Trapezium rule', lessons: ['trapezium'] },
  { id: 'simpson13', label: 'Simpson’s 1/3 rule', lessons: ['simpson13'] },
  { id: 'simpson38', label: 'Simpson’s 3/8 & mixed rules', lessons: ['simpson38'] },
];

export const PROBLEMS = [...P1, ...P2, ...P3];

/** The documents the questions come from, for the Lab's "from" filter (matched anywhere in Problem.source). */
export const SOURCES = [
  { label: 'Lecture examples', match: 'Lecture' },
  { label: 'Exercises (Lecture 2.2)', match: 'Exercise' },
  { label: 'Midsem style', match: 'Midsem style' },
  { label: 'Extra practice', match: 'Extra practice' },
];
