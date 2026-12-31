// Learner progress, kept in this browser only (wrapped: storage can be unavailable).
import { createStore } from './createStore';

export interface QuizScore { s: number; n: number; best: number }
export interface Progress {
  lessons: Record<string, boolean>;
  problems: Record<string, 'correct' | 'tried'>;
  quiz: Record<string, QuizScore>;
}

const KEY = 'calm-coe371-progress-v1';
/** The original COE371 site stored finished quizzes as { lessonId: { s, n, best } }. */
const OLD_KEY = 'coe371-progress';

const obj = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, any>) : {});

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = obj(JSON.parse(raw));
      return { lessons: obj(p.lessons), problems: obj(p.problems), quiz: obj(p.quiz) };
    }
    const old = obj(JSON.parse(localStorage.getItem(OLD_KEY) || '{}'));
    const quiz: Record<string, QuizScore> = {}, lessons: Record<string, boolean> = {};
    for (const [id, v] of Object.entries(old)) {
      const q = obj(v);
      if (typeof q.n === 'number') { quiz[id] = { s: +q.s || 0, n: q.n, best: +q.best || +q.s || 0 }; lessons[id] = true; }
    }
    return { lessons, problems: {}, quiz };
  } catch { /* storage unavailable or damaged */ }
  return { lessons: {}, problems: {}, quiz: {} };
}

export const progress = createStore<Progress>(load());
progress.subscribe(() => {
  try { localStorage.setItem(KEY, JSON.stringify(progress.get())); } catch { /* ignore */ }
});

export const markLesson = (id: string, done = true) => progress.set((p) => ({ lessons: { ...p.lessons, [id]: done } }));
export const markProblem = (id: string, r: 'correct' | 'tried') =>
  progress.set((p) => (p.problems[id] === 'correct' ? {} : { problems: { ...p.problems, [id]: r } }));
export const recordQuiz = (id: string, s: number, n: number) =>
  progress.set((p) => ({
    quiz: { ...p.quiz, [id]: { s, n, best: Math.max(s, p.quiz[id]?.best ?? 0) } },
    lessons: { ...p.lessons, [id]: true },
  }));
export const resetProgress = () => progress.set({ lessons: {}, problems: {}, quiz: {} });
