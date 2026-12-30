import { useEffect, useState } from 'react';

export function useHash(): string {
  const [h, setH] = useState(() => window.location.hash.replace(/^#/, ''));
  useEffect(() => {
    const on = () => setH(window.location.hash.replace(/^#/, ''));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return h;
}

export const go = (hash: string) => {
  if (window.location.hash === `#${hash}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else window.location.hash = hash;
};
