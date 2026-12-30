import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Recover } from './components/Recover';
import './index.css';
import { restore, snapshot } from './lib/storage';

type Hot = { snapshot?: (f: () => unknown) => void; ready?: (f: (data: Record<string, unknown>) => void) => void; data?: Record<string, unknown> };
// Present only when the page is hosted as a Claude artifact. It carries progress over a page update.
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

const start = (data?: Record<string, unknown>) => {
  restore(data);
  hot?.snapshot?.(snapshot);
  createRoot(document.getElementById('root')!).render(
    <Recover>
      <App />
    </Recover>,
  );
};
if (hot?.ready) hot.ready(start);
else start(hot?.data);
