import { L, chapterOf } from '../legacy/engine';
import { META } from './meta';
import { PLAIN } from './plain';
import type { Lesson } from './types';
export { PARTS } from './types';
export type { Lesson, Part } from './types';

const words = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

export const LESSONS: Lesson[] = META.map((m) => {
  const l = L[m.id];
  if (!l) throw new Error(`missing lesson ${m.id}`);
  const text = words(l.body) + words(l.ex) + words(l.beyond);
  return {
    ...m,
    title: l.t,
    sum: l.sum,
    chapter: chapterOf(m.id).c?.t ?? '',
    read: l.read,
    // reading at ~170 words a minute, plus time with the simulator and the questions
    minutes: Math.round((text / 170 + 8) / 5) * 5,
    plain: PLAIN[m.id]?.text,
    prereq: PLAIN[m.id]?.prereq ?? [],
    legacy: l,
  };
});

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
