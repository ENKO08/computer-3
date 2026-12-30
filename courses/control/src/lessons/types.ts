export interface Lesson {
  id: string;
  part: number;
  title: string;
  short: string;
  source: string;
  minutes: number;
  practice?: string;
  body: string;
  /** "In plain words" summary shown at the top of the lesson */
  plain?: string;
  /** lessons worth reading first */
  prereq?: string[];
}

export const PARTS = [
  { n: 0, title: 'Foundations', blurb: 'The basic ideas the notes take for granted — start here if anything feels shaky' },
  { n: 1, title: 'Modelling', blurb: 'From physical laws and circuits to transfer functions' },
  { n: 2, title: 'System structure', blurb: "Block diagrams, signal-flow graphs, Mason's formula" },
  { n: 3, title: 'Time response', blurb: 'First and second order, specifications, finding the time, dominant poles' },
  { n: 4, title: 'Stability', blurb: 'Pole locations and the Routh–Hurwitz criterion' },
  { n: 5, title: 'Steady-state error', blurb: 'System type, error constants, disturbances, sensitivity' },
  { n: 6, title: 'Root locus and compensation', blurb: 'How closed-loop poles move with gain, and how to reshape the locus' },
];
