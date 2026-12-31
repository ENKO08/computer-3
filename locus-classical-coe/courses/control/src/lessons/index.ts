import { PART0 } from './part0';
import { PART1 } from './part1';
import { PART2 } from './part2';
import { PART3 } from './part3';
import { PART4 } from './part4';
import { RLC_LESSON, BD_PRACTICE_LESSON, FIND_TIME_LESSON } from './extra';
import { PLAIN } from './plain';
import type { Lesson } from './types';
export { PARTS } from './types';
export type { Lesson } from './types';

/** Insert a lesson right after the lesson with the given id. */
function after(list: Lesson[], id: string, add: Lesson): Lesson[] {
  const i = list.findIndex((l) => l.id === id);
  return i < 0 ? [...list, add] : [...list.slice(0, i + 1), add, ...list.slice(i + 1)];
}

let all: Lesson[] = [...PART0, ...PART1, ...PART2, ...PART3, ...PART4];
all = after(all, 'transfer-functions', RLC_LESSON);
all = after(all, 'block-diagrams', BD_PRACTICE_LESSON);
all = after(all, 'specs', FIND_TIME_LESSON);

export const LESSONS: Lesson[] = all.map((l) => ({ ...l, plain: l.plain ?? PLAIN[l.id]?.text, prereq: l.prereq ?? PLAIN[l.id]?.prereq ?? [] }));
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
