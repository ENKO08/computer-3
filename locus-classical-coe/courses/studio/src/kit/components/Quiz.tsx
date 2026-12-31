// "Check yourself": the lesson's multiple-choice questions. Finishing them marks the lesson complete.
import { useState } from 'react';
import type { QuizItem } from '../types';
import { Inline } from './Rich';
import { Btn, Icon } from './ui';
import { useStore } from '../store/createStore';
import { progress, recordQuiz } from '../store/progress';

export function Quiz({ id, items }: { id: string; items: QuizItem[] }) {
  const [ans, setAns] = useState<Record<number, number>>({});
  const best = useStore(progress, (p) => p.quiz[id]?.best);
  const n = items.length;
  const answered = Object.keys(ans).length;
  const got = items.filter((q, i) => ans[i] === q.a).length;
  const choose = (qi: number, oi: number) => {
    if (ans[qi] !== undefined) return;
    const next = { ...ans, [qi]: oi };
    setAns(next);
    if (Object.keys(next).length === n) recordQuiz(id, items.filter((q, i) => next[i] === q.a).length, n);
  };
  return (
    <div className="space-y-3">
      {items.map((q, qi) => {
        const pick = ans[qi];
        const done = pick !== undefined;
        return (
          <div key={qi} className="rounded-xl border border-white/[0.08] bg-bg-panel p-4" data-q={qi}>
            <div className="flex gap-3 text-[14.5px] leading-relaxed text-ink">
              <span className="mt-0.5 font-mono text-[12px] text-accent">{qi + 1}.</span>
              <span className="min-w-0 flex-1"><Inline text={q.q} big /></span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.o.map((o, oi) => {
                const right = oi === q.a;
                const cls = !done
                  ? 'border-white/10 hover:border-accent/40 hover:bg-accent/[0.04]'
                  : right ? 'border-mi/70 bg-mi/10' : oi === pick ? 'border-co/70 bg-co/10' : 'border-white/[0.06] opacity-60';
                return (
                  <button key={oi} disabled={done} onClick={() => choose(qi, oi)} className={`rounded-lg border px-3 py-2 text-left text-[14px] text-ink transition-colors disabled:cursor-default ${cls}`}>
                    <Inline text={o} big />
                  </button>
                );
              })}
            </div>
            {done && (
              <div className={`reveal mt-3 rounded-lg border px-3 py-2 text-[13.5px] leading-relaxed ${pick === q.a ? 'border-mi/30 bg-mi/[0.06]' : 'border-co/30 bg-co/[0.05]'}`}>
                <span className={`mr-1.5 font-semibold ${pick === q.a ? 'text-mi' : 'text-co'}`}>{pick === q.a ? 'Correct.' : 'Not quite.'}</span>
                <span className="text-ink/90"><Inline text={q.w} big /></span>
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3 pt-1 text-[13px]">
        {answered === n ? (
          <span className={got === n ? 'font-semibold text-mi' : 'text-ink'}>
            {got === n ? <span className="inline-flex items-center gap-1">{Icon.check}All {n} right — lesson complete.</span> : <>You scored <b>{got} of {n}</b>. The lesson is marked complete; have another go to improve your score.</>}
          </span>
        ) : (
          <span className="text-ink-dim">{answered} of {n} answered{best !== undefined ? ` · best so far ${best} of ${n}` : ''}</span>
        )}
        {answered > 0 && <Btn tone="quiet" onClick={() => setAns({})}>Start the questions again</Btn>}
      </div>
    </div>
  );
}
