// Practice problems for the Mastery Lab. Every numeric answer is computed here from the givens,
// and test/micro.test.ts recomputes them independently.
import type { Topic } from './topics';
import { PROBLEMS_ALL } from './sets';

/** A numeric answer, accepted within tol (relative, default 2 %) or abs. */
export interface NumField { label: string; answer: number; tol?: number; abs?: number; unit?: string }
/** A symbolic answer, checked by evaluating both expressions at random values of vars. */
export interface ExprField { label: string; expr: string; vars: string[]; tol?: number; ranges?: Record<string, [number, number]>; placeholder?: string }
export type Field = NumField | ExprField;
export const isExprField = (f: Field): f is ExprField => 'expr' in f;

export interface Problem {
  id: string;
  topic: Topic;
  /** the lesson it practises */
  lesson: string;
  kind: 'num' | 'mcq';
  level: 'core' | 'stretch';
  title: string;
  prompt: string;
  fields?: Field[];
  options?: string[];
  correct?: number;
  hint: string;
  /** step-by-step solution, revealed one step at a time */
  steps?: string[];
  solution: string;
  source: string;
  /** lesson id whose simulator shows this problem */
  sim?: string;
}

export const PROBLEMS: Problem[] = PROBLEMS_ALL;
