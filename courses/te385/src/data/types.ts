import type { EnergyKind } from '../lib/energy';
import type { Aperiodic, Wave } from '../lib/fourier';
import type { StepRamp } from '../lib/pw';
import type { Term } from '../lib/pz';
import type { Filter, Forcing, Seq, Shape } from '../lib/seq';
import type { Freq, Tone } from '../lib/tones';

export type TopicId = 'signals' | 'ops' | 'series' | 'transform' | 'laplace' | 'ztrans' | 'systems';

export type FilterInput = 'impulse' | 'step' | 'custom';

/**
 * Values that "Simulate this" loads. Every lab reads its slice of this union, so a question can
 * only ask for something the simulator can really do.
 */
export type SimPreset =
  | { lab: 'sim'; mode: 'sum'; x: Seq; h: Seq }
  | { lab: 'sim'; mode: 'integral'; xs: Shape; hs: Shape; t: number }
  | { lab: 'sim'; mode: 'filter'; filter: Filter; input: FilterInput }
  | { lab: 'sim'; mode: 'recur'; c: [number, number, number]; init: [number, number]; force: Forcing }
  | { lab: 'classify'; panel: 'sum'; dc: number; tones: Tone[] }
  | { lab: 'classify'; panel: 'sampled'; omega: Freq }
  | { lab: 'classify'; panel: 'energy'; energy: EnergyKind; A: number; b: number }
  | { lab: 'classify'; panel: 'evenodd'; seq: Seq }
  | { lab: 'ops'; panel: 'transform'; shape: string; A: number; alpha: number; beta: number }
  | { lab: 'ops'; panel: 'build'; terms: StepRamp[] }
  | { lab: 'series'; wave: Wave; N: number }
  /** w is the frequency whose value is read out. */
  | { lab: 'transform'; x: Aperiodic; w: number }
  | { lab: 'laplace' | 'ztrans'; panel: 'build'; terms: Term[] }
  /** Numerator coefficients from the highest power down, as you would write them. */
  | { lab: 'laplace' | 'ztrans'; panel: 'invert'; num: number[]; poles: number[]; roc: number }
  | { lab: 'ztrans'; panel: 'finite'; seq: Seq }
  | { lab: 'systems'; id: string };

export type LabId = SimPreset['lab'];

export type Figure =
  | { kind: 'steps'; terms: StepRamp[]; label: string; from: number; to: number }
  | { kind: 'stem'; seq: Seq; label: string }
  | { kind: 'filter'; filter: Filter };

export interface Option {
  id: string;
  text: string;
  /** Why this option is wrong. Leave it out on the correct one. */
  why?: string;
  /** "None of the above" style options stay last when options are shuffled. */
  last?: boolean;
}

export interface Question {
  /** Stable: saved attempts refer to it. Never reuse or renumber. */
  id: string;
  topic: TopicId;
  difficulty: 2 | 3;
  /** Text between dollar signs is LaTeX. */
  stem: string;
  figure?: Figure;
  options: Option[];
  correct: string;
  /** The distractor most people fall for. */
  trap: string;
  /** Step-by-step working for the correct answer. */
  steps: string[];
  /** One line to remember. */
  takeaway: string;
  /** Where it comes from in the notes. */
  source: string;
  sim?: SimPreset;
  /** What to watch once the simulator opens. */
  watch?: string;
}
