// Learner progress, kept in this browser only (wrapped: storage can be unavailable).
import { createStore } from './createStore';

export interface Progress {
  lessons: Record<string, boolean>;
  problems: Record<string, 'correct' | 'tried'>;
  challenges: Record<string, boolean>;
}

const KEY = 'locus-control-progress-v1';

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { lessons: p.lessons ?? {}, problems: p.problems ?? {}, challenges: p.challenges ?? {} };
    }
  } catch { /* storage unavailable */ }
  return { lessons: {}, problems: {}, challenges: {} };
}

export const progress = createStore<Progress>(load());
progress.subscribe(() => {
  try { localStorage.setItem(KEY, JSON.stringify(progress.get())); } catch { /* ignore */ }
});

export const markLesson = (id: string, done = true) => progress.set((p) => ({ lessons: { ...p.lessons, [id]: done } }));
export const markProblem = (id: string, r: 'correct' | 'tried') =>
  progress.set((p) => (p.problems[id] === 'correct' ? {} : { problems: { ...p.problems, [id]: r } }));
export const markChallenge = (id: string) => progress.set((p) => ({ challenges: { ...p.challenges, [id]: true } }));
export const resetProgress = () => progress.set({ lessons: {}, problems: {}, challenges: {} });
