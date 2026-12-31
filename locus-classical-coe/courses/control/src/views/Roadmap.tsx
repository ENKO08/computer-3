// The study roadmap on the course home: how to work through a lesson, then the route through the
// seven parts with a practice checkpoint after each, then exam readiness. Same layout as the other
// CALMA courses, in this course's cyan accent.
import type { ReactNode } from 'react';
import { LESSONS, PARTS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { PROBLEMS, TOPICS } from '../lab/problems';
import { CHALLENGES } from '../lab/challenges';
import { Icon } from '../components/ui';
import { Inline } from '../components/Rich';

const svg = (d: ReactNode) => <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const I = {
  read: svg(<><path d="M2 3.5h4.5A1.5 1.5 0 0 1 8 5v8a1.5 1.5 0 0 0-1.5-1.5H2z" /><path d="M14 3.5H9.5A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5H14z" /></>),
  sim: svg(<><path d="M2 12c2.5 0 3-8 6-8s3.5 8 6 8" /><circle cx="8" cy="4" r="1.3" /></>),
  pen: svg(<><path d="M10.5 2.5l3 3L6 13H3v-3z" /><path d="M9 4l3 3" /></>),
  video: svg(<><rect x="1.8" y="3.5" width="12.4" height="9" rx="2" /><path d="M7 6.2v3.6L10 8z" fill="currentColor" /></>),
  done: svg(<><circle cx="8" cy="8" r="6" /><path d="M5.2 8.2l2 2 3.8-4" /></>),
  target: svg(<><circle cx="8" cy="8" r="6" /><circle cx="8" cy="8" r="3" /><circle cx="8" cy="8" r=".6" fill="currentColor" /></>),
  flag: svg(<><path d="M3.5 14V2.5" /><path d="M3.5 3h8l-1.8 2.8 1.8 2.7h-8" /></>),
};

const LOOP = [
  { icon: I.read, t: 'Read', d: 'Start with “In plain words” and the “Know this first” links, then the lesson itself.' },
  { icon: I.sim, t: 'Simulate', d: 'Drag the poles and zeros in the live figures, or load the example into the simulator.' },
  { icon: I.pen, t: 'Work', d: 'Try each example from your notes on paper before you read its solution.' },
  { icon: I.video, t: 'Watch', d: 'One or two short videos explain the same idea another way.' },
  { icon: I.done, t: 'Mark done', d: 'Tick the lesson complete so the roadmap shows what is next.' },
  { icon: I.target, t: 'Practise', d: 'Solve the topic’s Mastery Lab problems, then try a sandbox challenge.' },
];

const EXAM = 'Classical control papers ask you to **model a system** as a transfer function, **reduce a block diagram** or use Mason’s rule, find the **time-response specifications** (rise, peak and settling time, percentage overshoot) from ζ and ωn, **test stability** with the Routh–Hurwitz criterion, find **steady-state errors** from the system type and error constants, and **sketch a root locus**. Show each reduction step, quote the formula before you use it, and keep track of signs.';

const bold = (s: string) => s.split(/\*\*/).map((x, i) => (i % 2 ? <strong key={i} className="font-semibold text-ink">{x}</strong> : x));

export function Roadmap() {
  const prog = useStore(progress, (p) => p);
  const done = (id: string) => !!prog.lessons[id];
  const doneLessons = LESSONS.filter((l) => done(l.id)).length;
  const nextUp = LESSONS.find((l) => !done(l.id));
  const countIn = (t: string) => PROBLEMS.filter((p) => p.topic === t).length;
  const solvedIn = (t: string) => PROBLEMS.filter((p) => p.topic === t && prog.problems[p.id] === 'correct').length;
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const core = TOPICS.filter((t) => !t.midsem && countIn(t.id) > 0);
  const weakest = core.length ? core.reduce((a, b) => (solvedIn(b.id) / countIn(b.id) < solvedIn(a.id) / countIn(a.id) ? b : a)) : null;

  return (
    <>
      <section className="mx-auto max-w-[1240px] px-5 pt-14">
        <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-cy">How to study</div>
        <h2 className="mt-1 font-serif text-[2rem] text-ink">Every lesson, the same six steps</h2>
        <p className="mt-1 max-w-3xl text-ink-dim">Each lesson follows your lecture notes in their order, with their worked examples, so you always know what comes next.</p>
        <ol className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {LOOP.map((s, i) => (
            <li key={s.t} className="reveal relative rounded-2xl border border-white/[0.08] bg-bg-panel p-4" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-cy/50 bg-cy/10 font-mono text-[12px] text-cy">{i + 1}</span>
                <span className="text-cy">{s.icon}</span>
                <span className="text-[15px] font-semibold text-ink">{s.t}</span>
              </div>
              <p className="mt-2 text-[12.8px] leading-relaxed text-ink-dim">{s.d}</p>
              {i < LOOP.length - 1 && <span className="absolute -right-2.5 top-1/2 hidden h-px w-3 bg-cy/40 lg:block" />}
            </li>
          ))}
        </ol>
      </section>

      <section id="course" className="mx-auto max-w-[1240px] scroll-mt-16 px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-cy">Study roadmap</div>
            <h2 className="mt-1 font-serif text-[2rem] text-ink">Your route through the course</h2>
            <p className="mt-1 max-w-3xl text-ink-dim">{LESSONS.length} lessons in {PARTS.length} stages, in the order of your notes, starting with the foundations they take for granted. Each stage ends with a practice checkpoint before you move on.</p>
          </div>
          <div className="w-60">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-cy transition-all" style={{ width: `${(doneLessons / LESSONS.length) * 100}%` }} /></div>
            <div className="mt-1 text-right text-[11.5px] text-ink-mute">{doneLessons} of {LESSONS.length} lessons complete</div>
          </div>
        </div>

        <div className="relative mt-9">
          <div className="absolute bottom-6 left-[19px] top-2 w-px bg-gradient-to-b from-cy/60 via-cy/25 to-transparent" />
          {PARTS.map((pt, si) => {
            const ls = LESSONS.filter((l) => l.part === pt.n);
            const d = ls.filter((l) => done(l.id)).length;
            const mins = ls.reduce((a, l) => a + l.minutes, 0);
            const topics = TOPICS.filter((t) => !t.midsem && t.lessons.some((id) => ls.some((l) => l.id === id)));
            const complete = d === ls.length;
            return (
              <div key={pt.n} className="relative mb-8 pl-14">
                <span className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border font-serif text-[1.15rem] ${complete ? 'border-mi/70 bg-mi/15 text-mi' : 'border-cy/60 bg-bg text-cy shadow-[0_0_18px_-6px_#58C4DD]'}`}>{complete ? Icon.check : si + 1}</span>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-[1.15rem] font-semibold text-ink">Stage {si + 1} · {pt.title}</h3>
                  <span className="font-mono text-[11.5px] text-ink-mute">{d}/{ls.length} lessons · about {mins} min</span>
                </div>
                <p className="mt-1 max-w-3xl text-[13.5px] text-ink-dim">{pt.blurb}.</p>
                <ol className="mt-3 grid gap-2 md:grid-cols-2">
                  {ls.map((l) => {
                    const isNext = nextUp?.id === l.id;
                    const n = LESSONS.indexOf(l) + 1;
                    return (
                      <li key={l.id}>
                        <a href={`#l-${l.id}`} className={`group flex h-full items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${isNext ? 'border-cy/55 bg-cy/[0.07]' : 'border-white/[0.07] bg-bg-panel hover:border-white/20'}`}>
                          <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10.5px] ${done(l.id) ? 'border-mi bg-mi/20 text-mi' : isNext ? 'border-cy text-cy' : 'border-white/20 text-ink-mute'}`}>{done(l.id) ? Icon.check : n}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-medium leading-snug text-ink group-hover:text-cy">{l.title}</span>
                              {isNext && <span className="rounded bg-cy/15 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-cy">Next up</span>}
                            </span>
                            <span className="mt-0.5 block text-[12.3px] leading-snug text-ink-mute"><Inline text={l.short} /></span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-ink-mute">{l.minutes}′</span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
                {topics.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-cy/30 bg-cy/[0.03] px-3 py-2.5 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-cy">{I.flag}Checkpoint</span>
                    <span className="text-ink-dim">Before {si + 2 <= PARTS.length ? `stage ${si + 2}` : 'exam prep'}, practise:</span>
                    {topics.map((t) => (
                      <a key={t.id} href={`#lab-${t.id}`} className="rounded-full border border-white/[0.12] px-2.5 py-0.5 text-[12.5px] text-ink hover:border-cy/50 hover:text-cy">
                        {t.label} <span className="font-mono text-[11px] text-ink-mute">{solvedIn(t.id)}/{countIn(t.id)}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="relative pl-14">
            <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-au/60 bg-bg text-au shadow-[0_0_18px_-6px_rgba(240,198,116,0.9)]">{I.flag}</span>
            <h3 className="text-[1.15rem] font-semibold text-ink">Final stage · Exam readiness</h3>
            <p className="mt-1 max-w-3xl text-[13.5px] text-ink-dim">{bold(EXAM)}</p>
            <div className="mt-3 grid gap-2.5 md:grid-cols-3">
              <a href="#lab" className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-cy/40">
                <div className="text-[13.5px] font-semibold text-ink">Mixed practice</div>
                <div className="mt-0.5 text-[12.5px] text-ink-dim">All {PROBLEMS.length} Mastery Lab problems, including the midsem sets; {solved} solved so far.</div>
              </a>
              {weakest && (
                <a href={`#lab-${weakest.id}`} className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-cy/40">
                  <div className="text-[13.5px] font-semibold text-ink">Your weakest topic</div>
                  <div className="mt-0.5 text-[12.5px] text-ink-dim">{weakest.label}: {solvedIn(weakest.id)} of {countIn(weakest.id)} solved. Go back to its lessons, then try again.</div>
                </a>
              )}
              <a href="#challenges" className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-cy/40">
                <div className="text-[13.5px] font-semibold text-ink">Sandbox challenges</div>
                <div className="mt-0.5 text-[12.5px] text-ink-dim">{CHALLENGES.length} design goals to meet by dragging poles and zeros in the simulator.</div>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
