import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import 'katex/dist/katex.min.css';
import './index.css';
import type { CourseDef } from './types';
import { setCourse } from './course';
import { initProgress } from './store/progress';
import { boot } from './hot';
import { App } from './App';

/** Start a course page. */
export function mount(course: CourseDef) {
  setCourse(course);
  document.documentElement.style.setProperty('--accent', course.accentRgb);
  initProgress(course.storageKey);
  boot(() => createRoot(document.getElementById('root')!).render(<App />));
}
