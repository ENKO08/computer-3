import { cx, Rich } from '../components/ui';
import type { Question } from '../data/types';
import { LETTERS } from './engine';

/** Stem, exhibit and options. `reveal` colours the right and wrong ones. */
export function QuestionView({ q, order, answer, onAnswer, reveal }: { q: Question; order: string[]; answer: string | undefined; onAnswer?: (id: string) => void; reveal: boolean }) {
  return (
    <div>
      <p id={`stem-${q.id}`} className="max-w-[75ch] text-lg leading-relaxed">
        <Rich>{q.stem}</Rich>
      </p>
      {q.exhibit && <pre className="scroll-x mt-4 rounded-md border border-line bg-well p-4 font-mono text-[15px] leading-relaxed">{q.exhibit}</pre>}
      <div role="radiogroup" aria-labelledby={`stem-${q.id}`} className="mt-5 grid gap-2">
        {order.map((id, i) => {
          const o = q.options.find((x) => x.id === id)!;
          const chosen = answer === id;
          const good = reveal && id === q.correct;
          const bad = reveal && chosen && id !== q.correct;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={reveal || !onAnswer}
              onClick={() => onAnswer?.(id)}
              className={cx(
                'grid min-h-13 w-full grid-cols-[2.25rem_1fr_auto] items-center gap-3 rounded-md border px-3 py-2.5 text-left disabled:cursor-default',
                good ? 'border-ctrl bg-raise' : bad ? 'border-alert bg-raise' : chosen ? 'border-data bg-raise' : 'border-line bg-well enabled:hover:border-mute',
              )}
            >
              <span className={cx('grid size-8 place-items-center rounded font-mono font-bold', good ? 'bg-ctrl text-bg' : bad ? 'bg-alert text-bg' : chosen ? 'bg-data text-bg' : 'bg-raise text-mute')}>{LETTERS[i]}</span>
              <span className="min-w-0 break-words">
                <Rich>{o.text}</Rich>
              </span>
              <span className={cx('text-sm font-semibold', good ? 'text-ctrl' : 'text-alert')}>{good ? 'Right' : bad ? 'Wrong' : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
