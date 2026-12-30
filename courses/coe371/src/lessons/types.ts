import type { LegacyLesson } from '../legacy/engine';
import type { Topic } from '../lab/topics';

export interface Part { n: number; title: string; blurb: string }

export const PARTS: Part[] = [
  { n: 1, title: 'Op amps', blurb: 'The ideal op amp’s two rules first, then each real limit in turn: finite gain, bandwidth, slew rate and DC offsets.' },
  { n: 2, title: 'Semiconductors and diodes', blurb: 'Electrons, holes and doping, the pn junction inside every device, and the diode models used in circuit work.' },
  { n: 3, title: 'Transistors', blurb: 'How MOSFETs and BJTs conduct, their current–voltage curves, and what changes when channels shrink to nanometres.' },
  { n: 4, title: 'Amplifiers', blurb: 'From the small-signal model to a complete two-stage CMOS op amp: gain, swing, bandwidth and stability.' },
  { n: 5, title: 'Digital CMOS and fabrication', blurb: 'The CMOS inverter’s transfer curve, its speed and power, and the process that builds it in silicon.' },
];

/** What each lesson adds to the ported content: where it sits, how it is listed, and what to practise. */
export interface LessonMeta {
  id: string;
  /** short title for menus, links and the browser tab */
  nav: string;
  part: number;
  /** one line for the course map */
  short: string;
  simTitle: string;
  simBlurb: string;
  practice: Topic;
}

export interface Lesson extends LessonMeta {
  /** full title, may hold <sub> */
  title: string;
  /** the lesson's opening summary */
  sum: string;
  /** Sedra & Smith chapter title */
  chapter: string;
  /** the sections to read alongside */
  read: string;
  minutes: number;
  plain?: string;
  prereq: string[];
  legacy: LegacyLesson;
}
