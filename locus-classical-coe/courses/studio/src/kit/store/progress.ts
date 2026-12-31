// Learner progress, kept in this browser only (wrapped: storage can be unavailable).
import { createStore } from './createStore';

export interface QuizScore { s: number; n: number; best: number }
export interface Progress {
  lessons: Record<string, boolean>;
  problems: Record<string, 'correct' | 'tried'>;
  quiz: Record<string, QuizScore>;
}

const obj = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, any>) : {});
let KEY = '';

export const progress = createStore<Progress>({ lessons: {}, problems: {}, quiz: {} });

/** Load the saved progress for this course and keep saving it. Called once by mount(). */
export function initProgress(key: string) {
  KEY = key;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = obj(JSON.parse(raw));
      progress.set({ lessons: obj(p.lessons), problems: obj(p.problems), quiz: obj(p.quiz) });
    }
  } catch { /* storage unavailable or damaged */ }
  progress.subscribe(() => {
    try { localStorage.setItem(KEY, JSON.stringify(progress.get())); } catch { /* ignore */ }
  });
}

export const markLesson = (id: string, done = true) => progress.set((p) => ({ lessons: { ...p.lessons, [id]: done } }));
export const markProblem = (id: string, r: 'correct' | 'tried') =>
  progress.set((p) => (p.problems[id] === 'correct' ? {} : { problems: { ...p.problems, [id]: r } }));
export const recordQuiz = (id: string, s: number, n: number) =>
  progress.set((p) => ({
    quiz: { ...p.quiz, [id]: { s, n, best: Math.max(s, p.quiz[id]?.best ?? 0) } },
    lessons: { ...p.lessons, [id]: true },
  }));
