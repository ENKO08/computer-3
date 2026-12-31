// The course home: an overview and a study roadmap. It shows how to work through each lesson
// (the study loop), then the route through the parts with practice checkpoints, then exam readiness.
import { Fragment, useEffect } from 'react';
import { C } from '../course';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { Inline } from '../components/Rich';
import { Icon } from '../components/ui';

export const LOOP = [
  { k: 'read', icon: Icon.read, t: 'Read', d: 'Start with “In plain words”, then the key ideas. Don’t skip the small diagrams.' },
  { k: 'play', icon: Icon.visual, t: 'Play', d: 'Open the interactive visual. Predict what will happen, then step through and check.' },
  { k: 'work', icon: Icon.pen, t: 'Work', d: 'Attempt each part of the worked example on paper before you open its solution.' },
  { k: 'watch', icon: Icon.video, t: 'Watch', d: 'One or two short videos explain the same idea another way.' },
  { k: 'check', icon: Icon.quiz, t: 'Check', d: 'Answer the quick questions. Finishing them marks the lesson complete.' },
  { k: 'practise', icon: Icon.target, t: 'Practise', d: 'Solve Mastery Lab problems, with hints and step-by-step solutions.' },
] as const;

export function Home() {
  const course = C();
  const { lessons: LESSONS, parts: PARTS, problems: PROBLEMS, topics: TOPICS } = course;
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = `${course.name} · ${course.code} · CALMA`; }, [course]);
  const doneLessons = LESSONS.filter((l) => prog.lessons[l.id]).length;
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const quizzes = LESSONS.filter((l) => prog.quiz[l.id]).length;
  const nextUp = LESSONS.find((l) => !prog.lessons[l.id]);
  const totalMin = LESSONS.reduce((a, l) => a + l.minutes, 0);
  const solvedIn = (topic: string) => PROBLEMS.filter((p) => p.topic === topic && prog.problems[p.id] === 'correct').length;
  const countIn = (topic: string) => PROBLEMS.filter((p) => p.topic === topic).length;
  const weakest = [...TOPICS].filter((t) => countIn(t.id) > 0).sort((a, b) => solvedIn(a.id) / countIn(a.id) - solvedIn(b.id) / countIn(b.id))[0];
  const hero = course.hero?.();
  return (
    <div>
      <section className="backdrop-grid relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_18%,rgb(var(--accent)/0.13),transparent_55%),radial-gradient(ellipse_at_8%_92%,rgb(var(--accent)/0.07),transparent_50%)]" />
        <div className={`relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 lg:py-20 ${hero ? 'lg:grid-cols-[1fr_1.05fr]' : ''}`}>
          <div>
            <div className="reveal text-[12px] font-semibold uppercase tracking-[0.18em] text-accent">{course.code} · {course.name}</div>
            <h1 className="reveal mt-4 font-serif text-[2.9rem] leading-[1.05] text-ink sm:text-[3.6rem]" style={{ animationDelay: '80ms' }}>
              {course.tagline[0]}<br /><span className="text-accent accent-glow">{course.tagline[1]}</span>
            </h1>
            <p className="reveal mt-5 max-w-xl text-[1.06rem] leading-relaxed text-ink-dim" style={{ animationDelay: '160ms' }}><Inline text={course.intro} /></p>
            <div className="reveal mt-7 flex flex-wrap gap-2.5" style={{ animationDelay: '240ms' }}>
              <a href={`#l-${(nextUp ?? LESSONS[0]).id}`} className="inline-flex items-center gap-2 rounded-lg border border-accent/60 bg-accent/15 px-4 py-2.5 text-[14px] font-semibold text-accent shadow-[0_0_24px_-8px_rgb(var(--accent)/0.9)] hover:bg-accent/25">{doneLessons === 0 ? 'Start lesson 1' : nextUp ? `Continue: ${nextUp.nav}` : 'Review the lessons'}{Icon.next}</a>
              <a href="#route" className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2.5 text-[14px] font-semibold text-ink hover:bg-white/5">See the study roadmap</a>
              <a href="#lab" className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2.5 text-[14px] font-semibold text-ink hover:bg-white/5">{Icon.target}Mastery Lab</a>
            </div>
            <div className="reveal mt-7 flex flex-wrap gap-5 font-mono text-[12px] text-ink-mute" style={{ animationDelay: '300ms' }}>
              <span><span className="text-ink">{doneLessons}</span>/{LESSONS.length} lessons</span>
              <span><span className="text-ink">{quizzes}</span>/{LESSONS.length} quizzes</span>
              <span><span className="text-ink">{solved}</span>/{PROBLEMS.length} problems</span>
              <span>about {Math.round(totalMin / 60)} h of lessons</span>
            </div>
          </div>
          {hero && (
            <div className="reveal" style={{ animationDelay: '200ms' }}>
              {hero}
              {course.heroCaption && <p className="mt-2 text-center text-[12px] text-ink-mute"><Inline text={course.heroCaption} /></p>}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pt-14">
        <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent">How to study</div>
        <h2 className="mt-1 font-serif text-[2rem] text-ink">Every lesson, the same six steps</h2>
        <p className="mt-1 max-w-3xl text-ink-dim">Each lesson page is laid out in this order, so you always know what comes next. Follows {course.follows}.</p>
        <ol className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {LOOP.map((s, i) => (
            <li key={s.k} className="reveal relative rounded-2xl border border-white/[0.08] bg-bg-panel p-4" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-accent/50 bg-accent/10 font-mono text-[12px] text-accent">{i + 1}</span>
                <span className="text-accent">{s.icon}</span>
                <span className="text-[15px] font-semibold text-ink">{s.t}</span>
              </div>
              <p className="mt-2 text-[12.8px] leading-relaxed text-ink-dim">{s.d}</p>
              {i < LOOP.length - 1 && <span className="absolute -right-2.5 top-1/2 hidden h-px w-3 bg-accent/40 lg:block" />}
            </li>
          ))}
        </ol>
      </section>

      <section id="route" className="mx-auto max-w-[1240px] scroll-mt-16 px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent">Study roadmap</div>
            <h2 className="mt-1 font-serif text-[2rem] text-ink">Your route through the course</h2>
            <p className="mt-1 max-w-3xl text-ink-dim">{LESSONS.length} lessons in {PARTS.length} stages. Work through them in order: each stage ends with a practice checkpoint before you move on.</p>
          </div>
          <div className="w-60">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(doneLessons / LESSONS.length) * 100}%` }} /></div>
            <div className="mt-1 text-right text-[11.5px] text-ink-mute">{doneLessons} of {LESSONS.length} lessons complete</div>
          </div>
        </div>

        <div className="relative mt-9">
          <div className="absolute bottom-6 left-[19px] top-2 w-px bg-gradient-to-b from-accent/60 via-accent/25 to-transparent" />
          {PARTS.map((pt, si) => {
            const ls = LESSONS.filter((l) => l.part === pt.n);
            const done = ls.filter((l) => prog.lessons[l.id]).length;
            const mins = ls.reduce((a, l) => a + l.minutes, 0);
            const topics = TOPICS.filter((t) => t.lessons.some((id) => ls.some((l) => l.id === id)));
            const complete = done === ls.length;
            return (
              <div key={pt.n} className="relative mb-8 pl-14">
                <span className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border font-serif text-[1.15rem] ${complete ? 'border-mi/70 bg-mi/15 text-mi' : 'border-accent/60 bg-bg text-accent shadow-[0_0_18px_-6px_rgb(var(--accent))]'}`}>{complete ? Icon.check : si + 1}</span>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-[1.15rem] font-semibold text-ink">Stage {si + 1} · {pt.title}</h3>
                  <span className="font-mono text-[11.5px] text-ink-mute">{done}/{ls.length} lessons · about {mins} min</span>
                </div>
                <p className="mt-1 max-w-3xl text-[13.5px] text-ink-dim"><Inline text={pt.blurb} /></p>
                <ol className="mt-3 grid gap-2 md:grid-cols-2">
                  {ls.map((l) => {
                    const isNext = nextUp?.id === l.id;
                    const n = LESSONS.indexOf(l) + 1;
                    return (
                      <li key={l.id}>
                        <a href={`#l-${l.id}`} className={`group flex h-full items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${isNext ? 'border-accent/55 bg-accent/[0.07]' : 'border-white/[0.07] bg-bg-panel hover:border-white/20'}`}>
                          <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10.5px] ${prog.lessons[l.id] ? 'border-mi bg-mi/20 text-mi' : isNext ? 'border-accent text-accent' : 'border-white/20 text-ink-mute'}`}>{prog.lessons[l.id] ? Icon.check : n}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-medium leading-snug text-ink group-hover:text-accent">{l.nav}</span>
                              {isNext && <span className="rounded bg-accent/15 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-accent">Next up</span>}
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
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-accent/30 bg-accent/[0.03] px-3 py-2.5 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-accent">{Icon.flag}Checkpoint</span>
                    <span className="text-ink-dim">Before {si + 2 <= PARTS.length ? `stage ${si + 2}` : 'exam prep'}, practise:</span>
                    {topics.map((t) => (
                      <a key={t.id} href={`#lab-${t.id}`} className="rounded-full border border-white/[0.12] px-2.5 py-0.5 text-[12.5px] text-ink hover:border-accent/50 hover:text-accent">
                        {t.label} <span className="font-mono text-[11px] text-ink-mute">{solvedIn(t.id)}/{countIn(t.id)}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="relative pl-14">
            <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-au/60 bg-bg text-au shadow-[0_0_18px_-6px_rgba(240,198,116,0.9)]">{Icon.flag}</span>
            <h3 className="text-[1.15rem] font-semibold text-ink">Final stage · Exam readiness</h3>
            <p className="mt-1 max-w-3xl text-[13.5px] text-ink-dim"><Inline text={course.examNote} /></p>
            <div className="mt-3 grid gap-2.5 md:grid-cols-3">
              <a href="#lab" className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-accent/40">
                <div className="text-[13.5px] font-semibold text-ink">Mixed practice</div>
                <div className="mt-0.5 text-[12.5px] text-ink-dim">All {PROBLEMS.length} Mastery Lab problems; {solved} solved so far. Filter by “exam” level for the past-question style.</div>
              </a>
              {weakest && (
                <a href={`#lab-${weakest.id}`} className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-accent/40">
                  <div className="text-[13.5px] font-semibold text-ink">Your weakest topic</div>
                  <div className="mt-0.5 text-[12.5px] text-ink-dim">{weakest.label}: {solvedIn(weakest.id)} of {countIn(weakest.id)} solved. Go back to its lessons, then try again.</div>
                </a>
              )}
              {course.extra ? (
                <a href={course.extra.href} className="rounded-xl border border-au/30 bg-au/[0.04] p-3.5 hover:border-au/60">
                  <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-au">{course.extra.label}{Icon.out}</div>
                  <div className="mt-0.5 text-[12.5px] text-ink-dim"><Inline text={course.extra.blurb} /></div>
                </a>
              ) : (
                <a href="#visuals" className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-accent/40">
                  <div className="text-[13.5px] font-semibold text-ink">Replay the visuals</div>
                  <div className="mt-0.5 text-[12.5px] text-ink-dim">Every interactive visual on one page, for a quick revision run the night before.</div>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-bg-panel/40">
        <div className="mx-auto grid max-w-[1240px] gap-4 px-5 py-14 md:grid-cols-3">
          {course.features.map((x, i) => (
            <Fragment key={x.t}>
              <div className="rounded-2xl border border-white/[0.08] bg-bg p-5">
                <div className={`text-[15px] font-semibold ${['text-accent', 'text-au', 'text-mi'][i % 3]}`}>{x.t}</div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-dim"><Inline text={x.d} /></p>
              </div>
            </Fragment>
          ))}
        </div>
      </section>
    </div>
  );
}
