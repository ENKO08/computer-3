// One Mastery Lab problem on its own screen: how far through the unit at the top, the question, and
// a bar at the bottom that checks the answer, says how it went and moves on.
import { useEffect, useRef, type ReactNode } from 'react';
import { Cal, last } from './LabPath';

export interface Place { id: string; unitId: string; at: number; of: number; done: number; nextId?: string }
/** 'unread' means an answer was empty or could not be read, so it was not marked. */
export type Outcome = null | 'right' | 'wrong' | 'unread';

export function PlayFrame({ place, outcome, message, ready, onCheck, onRetry, children }: {
  place: Place; outcome: Outcome; message?: ReactNode; ready: boolean; onCheck: () => void; onRetry: () => void; children: ReactNode;
}) {
  const on = useRef<HTMLAnchorElement>(null);
  useEffect(() => { last.id = place.id; }, [place.id]);
  useEffect(() => { if (outcome === 'right') on.current?.focus({ preventScroll: true }); }, [outcome]);
  const back = `#lab-${place.unitId}`, onward = place.nextId ? `#p-${place.nextId}` : back;
  const word = place.nextId ? 'Continue' : 'Finish unit';
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <div className="mx-auto flex w-full max-w-[860px] items-center gap-4 px-4 pt-5 sm:px-6">
        <a href={back} aria-label="Close and go back to the path" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-mute hover:bg-ink/5 hover:text-ink">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </a>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-[rgb(var(--t-track))]" role="progressbar" aria-label="Solved in this unit" aria-valuemin={0} aria-valuemax={place.of} aria-valuenow={place.done}>
          <div className="play-bar h-full bg-brand" style={{ transform: `translateX(${(100 * place.done) / place.of - 100}%)` }} />
        </div>
        <span className="shrink-0 text-[14px] font-semibold tabular-nums text-ink-dim">{place.at} of {place.of}</span>
      </div>
      <div className="play mx-auto w-full max-w-[720px] flex-1 px-4 pb-10 pt-8 sm:px-6">{children}</div>
      <div className={`sticky bottom-0 z-20 border-t-2 ${outcome === 'right' ? 'border-mi/25 bg-[rgb(var(--t-okbg))]' : outcome === 'wrong' ? 'border-co/25 bg-[rgb(var(--t-nobg))]' : 'border-ink/10 bg-bg-panel'}`}>
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <div role="status" className={outcome ? 'min-w-0 flex-1 basis-60' : 'shrink-0'}>
            {outcome && (
              <div key={outcome} className="verdict flex items-center gap-3">
                {outcome === 'right' && <Cal happy className="h-14 w-14 shrink-0" />}
                <div>
                  <p className={`text-[1.1rem] font-bold ${outcome === 'right' ? 'text-[rgb(var(--t-okfg))]' : outcome === 'wrong' ? 'text-[rgb(var(--t-nofg))]' : 'text-ink'}`}>{outcome === 'right' ? 'Correct' : outcome === 'wrong' ? 'Not quite' : 'Check what you typed'}</p>
                  {message && <p className="text-[13.5px] leading-snug text-ink-dim">{message}</p>}
                </div>
              </div>
            )}
            {!outcome && <a href={onward} className="inline-flex min-h-11 items-center rounded-xl px-3 text-[15px] font-semibold text-ink-dim hover:bg-ink/5 hover:text-ink">Skip</a>}
          </div>
          <div className={`flex gap-3 sm:w-auto sm:flex-none ${outcome ? 'w-full' : 'flex-1'}`}>
            {outcome === 'right' ? <a ref={on} href={onward} className="push push-main flex-1 sm:min-w-40">{word}</a>
              : outcome === 'wrong' ? <><a href={onward} className="push flex-1 sm:min-w-32">{word}</a><button type="button" onClick={onRetry} className="push push-main flex-1 sm:min-w-32">Try again</button></>
                : <button type="button" disabled={!ready} onClick={onCheck} className="push push-main flex-1 sm:min-w-40">Check</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
