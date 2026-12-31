import type { LabExample } from '../../../matlab/ui/MatlabLab';
// The shape of a CALMA course built on the studio kit. One course per page; the entry file passes
// its CourseDef to mount(), and every view reads it through C().
import type { ReactNode } from 'react';

export interface Part { n: number; title: string; blurb: string }

/** One "Check yourself" question. q, o and w are Rich inline text ($maths$, **bold**, `code`). */
export interface QuizItem { q: string; o: string[]; a: number; w: string }

/** The featured interactive visual of a lesson, drawn wide below the key ideas. */
export interface Visual { widget: string; arg?: string; title: string; blurb: string }

export interface Lesson {
  id: string;
  part: number;
  /** short title for menus, links and the browser tab */
  nav: string;
  /** full title */
  title: string;
  /** one line for the course map */
  short: string;
  /** where it comes from in the lecturer's notes */
  source: string;
  minutes: number;
  /** "In plain words": the idea with no jargon */
  plain: string;
  prereq?: string[];
  /** Key ideas (Rich markdown; may hold @widget lines) */
  body: string;
  visual?: Visual;
  /** Worked example(s), exam style (Rich; :::solution blocks open on click) */
  worked: string;
  quiz: QuizItem[];
  /** Exam corner: traps, checks and what examiners look for (Rich) */
  exam?: string;
  /** Mastery Lab topic id */
  practice?: string;
}

export interface Video { id: string; title: string; channel: string; why: string; min?: number }

export interface Topic { id: string; label: string; lessons: string[] }

/** A numeric answer, accepted within tol (relative, default 2 %) or abs. */
export interface NumField { label: string; answer: number; tol?: number; abs?: number; unit?: string }
/** A symbolic answer, checked by evaluating both expressions at random values of vars. */
export interface ExprField { label: string; expr: string; vars: string[]; tol?: number; ranges?: Record<string, [number, number]>; placeholder?: string }
/**
 * A typed answer that is not a number.
 *  seq:  an ordered list (traversal orders, heap arrays, probe sequences): "C, A, D" = "c a d" = "C→A→D"
 *  set:  the same items in any order
 *  word: a word or short phrase; any of the accepted spellings (case and spaces ignored)
 *  radix: a number written in base 2, 8, 10 or 16, marked by its exact value (0x, h and trailing zeros allowed)
 */
export interface TextField { label: string; text: string | string[]; mode: 'seq' | 'set' | 'word' | 'radix'; base?: 2 | 8 | 10 | 16; placeholder?: string }
export type Field = NumField | ExprField | TextField;
export const isExprField = (f: Field): f is ExprField => 'expr' in f;
export const isTextField = (f: Field): f is TextField => 'mode' in f;

export interface Problem {
  id: string;
  topic: string;
  /** the lesson it practises */
  lesson?: string;
  kind: 'num' | 'mcq';
  level: 'core' | 'stretch' | 'exam';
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
  /** a widget that shows this problem: [name, arg] */
  visual?: [string, string];
}

export interface Feature { t: string; d: string }

export interface CourseDef {
  /** folder and code: 'coe363' */
  key: string;
  /** 'COE 363' */
  code: string;
  /** 'Data Structures & Algorithms' */
  name: string;
  /** menu label: 'DSA' */
  short: string;
  /** accent colour, hex and "r g b" */
  accent: string;
  accentRgb: string;
  storageKey: string;
  /** hero headline: two lines, the second in the accent colour */
  tagline: [string, string];
  /** hero paragraph (Rich inline) */
  intro: string;
  /** "Follows Dr …'s COE 363 slides" */
  follows: string;
  parts: Part[];
  lessons: Lesson[];
  topics: Topic[];
  problems: Problem[];
  videos: Record<string, Video[]>;
  /** the channel asked for first, e.g. 'Neso Academy' */
  preferredChannel: string;
  widgets: Record<string, (arg: string) => ReactNode>;
  hero?: () => ReactNode;
  heroCaption?: string;
  /** an existing practice tool kept beside the lessons (trainer, CBE) */
  extra?: { href: string; label: string; nav: string; blurb: string };
  features: Feature[];
  /** how this course's exam questions usually look, for the roadmap's last stage (Rich inline) */
  examNote: string;
  /** optional: a MATLAB Lab page with examples tied to the lessons */
  matlab?: { kind: 'signals' | 'control'; examples: LabExample[] };
  /** optional: the documents the Lab's questions come from, as a "from" filter (matched anywhere in Problem.source) */
  sources?: { label: string; match: string }[];
}
