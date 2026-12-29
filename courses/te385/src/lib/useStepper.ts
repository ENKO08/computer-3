import { useEffect, useState } from 'react';
import { useSaved } from './storage';

/** Position in a list of steps, with Run, Pause and speed. Goes back to 0 when `key` changes. */
export function useStepper(total: number, key: string, base = 1500) {
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useSaved('speed', 2);
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setPos(0);
    setPlaying(false);
  }
  useEffect(() => {
    if (!playing) return;
    if (pos >= total) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setPos((p) => Math.min(total, p + 1)), base / speed);
    return () => clearTimeout(id);
  }, [playing, pos, total, speed, base]);
  return {
    pos,
    setPos,
    transport: {
      playing,
      speed,
      onSpeed: setSpeed,
      atStart: pos === 0,
      atEnd: pos >= total,
      onRun: () => setPlaying((p) => !p),
      onStep: () => setPos((p) => Math.min(total, p + 1)),
      onBack: () => setPos((p) => Math.max(0, p - 1)),
      onReset: () => {
        setPlaying(false);
        setPos(0);
      },
      onEnd: () => {
        setPlaying(false);
        setPos(total);
      },
    },
  };
}
