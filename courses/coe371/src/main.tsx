import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import 'katex/dist/katex.min.css';
import './index.css';
import './legacy/legacy.css';
import { App } from './App';
import { boot } from './hot';

boot(() => createRoot(document.getElementById('root')!).render(<App />));
