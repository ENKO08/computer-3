// The course home below its banner: the stages as one list you open a stage at a time, then exam
// preparation, then how a lesson works. Every CALMA course hands its own data to this one layout.
import type { ReactNode } from 'react';

export interface MapLesson { id: string; title: string; short: ReactNode; minutes: number; done: boolean }
export interface MapStage { title: string; blurb: ReactNode; lessons: MapLesson[]; practise: { href: string; label: string; solved: number; total: number }[] }
export interface MapLink { href: string; title: string; text: ReactNode }

const Check = <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-label="done"><path d="M3 8.5l3 3 7-7" /></svg>;
const Chevron = <svg viewBox="0 0 16 16" className="chev h-4 w-4 shrink-0 text-ink-mute" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>;

export function CourseMap({ stages, nextId, exam, examLinks, steps, about }: {
  stages: MapStage[]; nextId?: string; exam: ReactNode; examLinks: MapLink[];
  steps: readonly { t: string; d: string }[]; about: ReactNode;
}) {
  let n = 0;
  const openStage = Math.max(0, stages.findIndex((s) => s.lessons.some((l) => l.id === nextId)));
  return (
    <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
      <section id="route" className="scroll-mt-16 pt-16 max-[860px]:pt-10 sm:pt-20">
        <h2 className="font-serif text-[2.1rem] leading-tight text-ink">Your route through the course</h2>
        <div className="mt-6">
          {stages.map((s, i) => {
            const done = s.lessons.filter((l) => l.done).length;
            return (
              <details key={s.title} className="stage" open={i === openStage}>
                <summary className="group grid cursor-pointer grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-x-3 py-5 sm:gap-x-5">
                  <span className={`font-serif text-[1.5rem] leading-none ${done === s.lessons.length ? 'text-mi' : 'text-brand-deep'}`}>{i + 1}</span>
                  <h3 className="text-[1.1rem] font-semibold leading-snug text-ink group-hover:text-brand-deep">{s.title}</h3>
                  <span className="text-[13.5px] tabular-nums text-ink-mute">{done ? `${done} of ${s.lessons.length} done` : `${s.lessons.length} lessons`}</span>
                  {Chevron}
                  <span aria-hidden="true" className="line"><i style={{ transform: `scaleX(${done / s.lessons.length})` }} /></span>
                </summary>
                <div className="pb-7 sm:pl-[3.25rem]">
                  <p className="max-w-[62ch] text-[14.5px] leading-relaxed text-ink-dim">{s.blurb}</p>
                  <ol className="mt-4 grid gap-x-8 md:grid-cols-2">
                    {s.lessons.map((l) => {
                      n += 1;
                      const next = l.id === nextId;
                      return (
                        <li key={l.id} className={next ? 'md:col-span-2' : ''}>
                          <a href={`#l-${l.id}`} className={`group/l grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-baseline gap-x-2 rounded-xl py-2.5 text-[15px] ${next ? 'mb-2 bg-brand-tint px-4 py-3.5' : ''}`}>
                            <span className={`text-[13.5px] tabular-nums ${l.done ? 'self-center text-mi' : 'text-ink-mute'}`}>{l.done ? Check : n}</span>
                            <span className="min-w-0">
                              <span className={`leading-snug text-ink group-hover/l:text-brand-deep group-hover/l:underline group-hover/l:underline-offset-4 ${next ? 'font-semibold' : ''}`}>{l.title}</span>
                              {next && <span className="mt-0.5 block text-[13.5px] text-ink-dim">Next up. {l.short}</span>}
                            </span>
                            <span className="whitespace-nowrap text-[13px] tabular-nums text-ink-mute">{l.minutes} min</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                  {s.practise.length > 0 && (
                    <p className="phone-pills mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1.5 text-[14px]">
                      <span className="text-ink-mute max-[860px]:w-full">Then practise</span>
                      {s.practise.map((t) => <a key={t.href} href={t.href} className="text-brand-deep underline-offset-4 hover:underline">{t.label} <span className="tabular-nums text-ink-mute">{t.solved}/{t.total}</span></a>)}
                    </p>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <section className="grid gap-x-14 gap-y-6 pt-20 max-[860px]:pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 className="font-serif text-[2.1rem] leading-tight text-ink">Before the exam</h2>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-ink-dim">{exam}</p>
        </div>
        <ul className="phone-cards self-end border-t border-ink/[0.12]">
          {examLinks.map((l) => (
            <li key={l.href} className="phone-card border-b border-ink/[0.12]">
              <a href={l.href} className="group block py-4 max-[860px]:-m-4 max-[860px]:p-4">
                <span className="block text-[15.5px] font-semibold text-ink group-hover:text-brand-deep">{l.title}</span>
                <span className="mt-0.5 block text-[14px] leading-relaxed text-ink-dim">{l.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="pb-24 pt-16 max-[860px]:pb-10 max-[860px]:pt-10">
        <details className="stage">
          <summary className="flex cursor-pointer items-center justify-between py-5 text-[1.1rem] font-semibold text-ink hover:text-brand-deep">How each lesson works{Chevron}</summary>
          <ol className="grid gap-x-10 gap-y-5 pb-7 sm:grid-cols-2">
            {steps.map((s, i) => <li key={s.t} className="text-[14.5px] leading-relaxed text-ink-dim"><b className="font-semibold text-ink">{i + 1}. {s.t}.</b> {s.d}</li>)}
          </ol>
        </details>
        <details className="stage">
          <summary className="flex cursor-pointer items-center justify-between py-5 text-[1.1rem] font-semibold text-ink hover:text-brand-deep">About this course{Chevron}</summary>
          <div className="grid max-w-[68ch] gap-4 pb-7 text-[14.5px] leading-relaxed text-ink-dim">{about}</div>
        </details>
      </section>
    </div>
  );
}
