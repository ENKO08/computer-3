import type { CourseDef, Lesson } from './types';

let current: CourseDef | null = null;

export function setCourse(c: CourseDef) { current = c; }

/** The course on this page. */
export function C(): CourseDef {
  if (!current) throw new Error('No course: call mount(course) first');
  return current;
}

export const lessonById = (id: string): Lesson | undefined => C().lessons.find((l) => l.id === id);
export const site = () => `${C().short} · CALMA`;
