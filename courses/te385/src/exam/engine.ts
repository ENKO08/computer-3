import { QUESTIONS, questionById } from '../data/questions';
import type { Question, TopicId } from '../data/types';

export type Mode = 'exam' | 'practice';

export interface Session {
  mode: Mode;
  /** Question ids in the order shown. */
  order: string[];
  /** Option ids in the order shown, per question. */
  options: Record<string, string[]>;
  answers: Record<string, string>;
  /** Practice mode: questions whose answer has been checked and locked. */
  checked: Record<string, true>;
  flags: string[];
  current: number;
  startedAt: number;
  endsAt: number | null;
  submittedAt: number | null;
}

export interface Attempt {
  at: number;
  mode: Mode;
  score: number;
  total: number;
  seconds: number;
}

/** Latest result for each question, used by "only questions I got wrong". */
export type Record_ = Record<string, 'right' | 'wrong'>;

export interface Config {
  mode: Mode;
  topics: TopicId[];
  count: number;
  minutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  onlyWrong: boolean;
}

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pool = (c: Pick<Config, 'topics' | 'onlyWrong'>, record: Record_): Question[] =>
  QUESTIONS.filter((q) => c.topics.includes(q.topic) && (!c.onlyWrong || record[q.id] === 'wrong'));

/** Take questions evenly across the chosen topics, so a short paper still covers all of them. */
export function pick(list: Question[], count: number, random = Math.random): Question[] {
  const byTopic = new Map<TopicId, Question[]>();
  shuffle(list, random).forEach((q) => byTopic.set(q.topic, [...(byTopic.get(q.topic) ?? []), q]));
  const out: Question[] = [];
  const groups = shuffle([...byTopic.values()], random);
  while (out.length < Math.min(count, list.length)) {
    for (const g of groups) {
      const q = g.pop();
      if (q && out.length < count) out.push(q);
    }
  }
  return out;
}

export function start(c: Config, record: Record_, now = Date.now()): Session {
  const chosen = pick(pool(c, record), c.count);
  const rank = new Map(QUESTIONS.map((q, i) => [q.id, i]));
  const order = (c.shuffleQuestions ? shuffle(chosen) : [...chosen].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)).map((q) => q.id);
  const options = Object.fromEntries(
    chosen.map((q) => {
      const free = q.options.filter((o) => !o.last).map((o) => o.id);
      const last = q.options.filter((o) => o.last).map((o) => o.id);
      return [q.id, [...(c.shuffleOptions ? shuffle(free) : free), ...last]];
    }),
  );
  return {
    mode: c.mode,
    order,
    options,
    answers: {},
    checked: {},
    flags: [],
    current: 0,
    startedAt: now,
    endsAt: c.mode === 'exam' ? now + c.minutes * 60_000 : null,
    submittedAt: null,
  };
}

/** A saved session can outlive a question bank edit. */
export const usable = (s: Session | null): s is Session => !!s && Array.isArray(s.order) && s.order.length > 0 && s.order.every((id) => questionById.has(id) && Array.isArray(s.options[id]));

export const isRight = (s: Session, id: string): boolean => s.answers[id] === questionById.get(id)!.correct;

export function score(s: Session) {
  const byTopic = new Map<TopicId, { right: number; total: number }>();
  let right = 0;
  for (const id of s.order) {
    const q = questionById.get(id)!;
    const t = byTopic.get(q.topic) ?? { right: 0, total: 0 };
    t.total++;
    if (isRight(s, id)) {
      t.right++;
      right++;
    }
    byTopic.set(q.topic, t);
  }
  return { right, total: s.order.length, answered: s.order.filter((id) => s.answers[id]).length, byTopic };
}

export const LETTERS = 'ABCDEFGH';
export const clock = (seconds: number): string => {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return `${h ? h + ':' : ''}${mm}:${String(s % 60).padStart(2, '0')}`;
};
