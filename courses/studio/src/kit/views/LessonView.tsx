import { MatlabCard } from '../../../../matlab/ui/LessonCard';
import { ReactNode, useEffect } from 'react';
import { C, lessonById } from '../course';
import { Rich, Inline, RichContext, widgetsIn } from '../components/Rich';
import { Quiz } from '../components/Quiz';
import { WatchNext } from '../components/WatchNext';
import { useStore } from '../store/createStore';
import { progress, markLesson } from '../store/progress';
import { Btn, Icon } from '../components/ui';
import { renderWidget } from '../widgets';

function H2({ id, step, children, sub }: { id: string; step?: number; children: ReactNode; sub?: ReactNode }) {
  return (
    <div id={`s-${id}`} className="reveal mb-4 mt-14 scroll-mt-20">
      <div className="flex items-center gap-3">
        {step !== undefined && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/50 bg-accent/10 font-mono text-[12px] text-accent">{step}</span>}
        <h2 className="font-serif text-[1.6rem] leading-tight text-ink">{children}</h2>
      </div>
      {sub && <p className="mt-1 text-[13px] text-ink-mute">{sub}</p>}
    </div>
  );
}

export function LessonView({ id }: { id: string }) {
  const course = C();
  const { lessons: LESSONS, parts: PARTS, topics: TOPICS, problems: PROBLEMS } = course;
  const lesson = lessonById(id);
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = lesson ? `${lesson.nav} · ${course.short} · CALMA` : course.name; }, [lesson, course]);
  if (!lesson) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Lesson not found. <a className="text-accent" href="#home">Back to the roadmap</a></div>;
  const idx = LESSONS.findIndex((l) => l.id === id);
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  const part = PARTS.find((p) => p.n === lesson.part)!;
  const stage = PARTS.indexOf(part) + 1;
  const done = !!prog.lessons[lesson.id];
  const topic = TOPICS.find((t) => t.id === lesson.practice);
  const nProb = topic ? PROBLEMS.filter((p) => p.topic === topic.id).length : 0;
  const nSolved = topic ? PROBLEMS.filter((p) => p.topic === topic.id && prog.problems[p.id] === 'correct').length : 0;
  const prereqs = (lesson.prereq ?? []).map((pid) => lessonById(pid)).filter((l): l is NonNullable<typeof l> => !!l);
  const hasVideos = !!course.videos[lesson.id]?.length;
  const steps: [string, string][] = [
    ['ideas', 'Read'],
    ...(lesson.visual ? [['visual', 'Play'] as [string, string]] : []),
    ['worked', 'Work'],
    ...(hasVideos ? [['watch', 'Watch'] as [string, string]] : []),
    ['quiz', 'Check'],
    ['practise', 'Practise'],
  ];
  const stepNo = (k: string) => steps.findIndex((s) => s[0] === k) + 1;
  // When the key ideas already show the featured visual, that copy becomes step 2 instead of drawing it twice.
  const vis = lesson.visual;
  const inline = !!vis && widgetsIn(lesson.body).some((w) => w.name === vis.widget && w.arg === (vis.arg ?? ''));
  let anchored = false;
  const widget = (name: string, arg: string, key: string) => {
    if (inline && !anchored && vis && name === vis.widget && arg === (vis.arg ?? '')) {
      anchored = true;
      return (
        <div key={key} id="s-visual" className="scroll-mt-20">
          <div className="mb-2 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.13em] text-accent">
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-accent/50 bg-accent/10 font-mono text-[10.5px]">{stepNo('visual')}</span>Play · {vis.title}
          </div>
          {renderWidget(name, arg, key)}
          <div className="mt-1.5 text-right"><a href={`#v-${lesson.id}`} className="text-[12px] text-accent hover:underline">Open this visual on its own page →</a></div>
        </div>
      );
    }
    return renderWidget(name, arg, key);
  };
  const go = (k: string) => document.getElementById(`s-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <RichContext.Provider value={{ widget }}>
      <div className="mx-auto grid max-w-[1320px] gap-8 px-4 pb-24 pt-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:px-6">
        <aside className="hidden lg:block">
          <nav className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2 text-[13px]">
            <a href="#home" className="mb-4 flex items-center gap-1.5 text-[12.5px] text-ink-dim hover:text-accent">{Icon.back}Study roadmap</a>
            {PARTS.map((pt, si) => (
              <div key={pt.n} className="mb-4">
                <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">Stage {si + 1} · {pt.title}</div>
                {LESSONS.filter((l) => l.part === pt.n).map((l) => (
                  <a key={l.id} href={`#l-${l.id}`} className={`flex items-start gap-2 rounded-md px-2 py-1 leading-snug ${l.id === id ? 'bg-accent/[0.09] text-ink' : 'text-ink-dim hover:text-ink'}`}>
                    <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${prog.lessons[l.id] ? 'bg-mi' : l.id === id ? 'bg-accent' : 'bg-white/15'}`} />
                    {l.nav}
                  </a>
                ))}
              </div>
            ))}
          </nav>
        </aside>
        <article className="min-w-0">
          <div className="mx-auto max-w-[780px]">
            <div className="reveal flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
              <span className="text-accent">Stage {stage} · {part.title}</span>
              <span>Lesson {idx + 1} of {LESSONS.length}</span>
              <span>{lesson.minutes} min</span>
            </div>
            <h1 className="reveal mt-3 font-serif text-[2.25rem] leading-[1.12] text-ink" style={{ animationDelay: '60ms' }}><Inline text={lesson.title} /></h1>
            <p className="reveal mt-3 text-[1.06rem] leading-relaxed text-ink-dim" style={{ animationDelay: '120ms' }}><Inline text={lesson.short} /></p>
            <p className="reveal mt-2 text-[12.5px] text-ink-mute" style={{ animationDelay: '160ms' }}>From your notes: {lesson.source}</p>
            <div className="reveal mt-5 rounded-xl border border-mi/30 bg-mi/[0.05] px-4 py-3" style={{ animationDelay: '200ms' }}>
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-mi"><span className="h-1.5 w-1.5 rounded-full bg-mi" />In plain words</div>
              <p className="text-[14.5px] leading-relaxed text-ink/90"><Inline text={lesson.plain} /></p>
              {prereqs.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-ink-mute">Know this first:</span>
                  {prereqs.map((l) => (
                    <a key={l.id} href={`#l-${l.id}`} className={`rounded-full border px-2.5 py-0.5 transition-colors ${prog.lessons[l.id] ? 'border-mi/40 text-mi' : 'border-white/[0.12] text-ink-dim hover:border-accent/50 hover:text-accent'}`}>{prog.lessons[l.id] ? '✓ ' : ''}{l.nav}</a>
                  ))}
                </div>
              )}
            </div>
            <nav className="reveal mt-5 flex flex-wrap items-center gap-1.5" aria-label="Steps in this lesson" style={{ animationDelay: '240ms' }}>
              {steps.map(([k, t], i) => (
                <button key={k} onClick={() => go(k)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 py-1 pl-1 pr-3 text-[12.5px] text-ink-dim transition-colors hover:border-accent/45 hover:text-ink">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/[0.12] font-mono text-[10.5px] text-accent">{i + 1}</span>{t}
                </button>
              ))}
            </nav>
            <div className="mt-6 border-t border-white/[0.07]" />
            <H2 id="ideas" step={stepNo('ideas')}>Key ideas</H2>
            <Rich src={lesson.body} />
          </div>

          {lesson.visual && !inline && (
            <section className="mx-auto mt-2 max-w-[1060px]">
              <div className="mx-auto max-w-[780px]">
                <H2 id="visual" step={stepNo('visual')} sub="Predict first, then step through and see if you were right.">{lesson.visual.title}</H2>
                <p className="-mt-1 mb-4 text-[14.5px] leading-relaxed text-ink-dim"><Inline text={lesson.visual.blurb} /></p>
              </div>
              {renderWidget(lesson.visual.widget, lesson.visual.arg ?? '', 'feature')}
              <div className="mt-2 text-right"><a href={`#v-${lesson.id}`} className="text-[12.5px] text-accent hover:underline">Open this visual on its own page →</a></div>
            </section>
          )}

          <div className="mx-auto max-w-[780px]">
            <H2 id="worked" step={stepNo('worked')} sub="Exam style. Work each part on paper, then open its solution.">Worked example</H2>
            <Rich src={lesson.worked} />
            {course.matlab && <MatlabCard examples={course.matlab.examples.filter((e) => e.lesson === lesson.id)} />}

            {hasVideos && (
              <>
                <H2 id="watch" step={stepNo('watch')}>Watch</H2>
                <WatchNext id={lesson.id} />
              </>
            )}

            <H2 id="quiz" step={stepNo('quiz')} sub="Finishing these marks the lesson complete.">Check yourself</H2>
            <Quiz key={lesson.id} id={lesson.id} items={lesson.quiz} />

            {lesson.exam && (
              <>
                <h3 className="reveal mb-2 mt-12 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-au">{Icon.flag}Exam corner</h3>
                <div className="reveal rounded-xl border border-au/30 bg-au/[0.04] px-4 py-1"><Rich src={lesson.exam} /></div>
              </>
            )}

            <H2 id="practise" step={stepNo('practise')}>Practise</H2>
            <div className="rounded-xl border border-white/[0.08] bg-bg-panel p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Btn tone={done ? 'ghost' : 'primary'} onClick={() => markLesson(lesson.id, !done)}>{done ? <>{Icon.check}Completed</> : 'Mark as complete'}</Btn>
                {topic && <a href={`#lab-${topic.id}`} className="inline-flex items-center gap-1.5 text-[13.5px] text-accent hover:underline">{Icon.target}Practise “{topic.label}” in the Mastery Lab <span className="font-mono text-[11.5px] text-ink-mute">{nSolved}/{nProb} solved</span></a>}
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {prev ? <a href={`#l-${prev.id}`} className="rounded-xl border border-white/[0.08] px-4 py-3 hover:bg-white/[0.03]"><span className="text-[11px] uppercase tracking-[0.12em] text-ink-mute">Previous</span><span className="mt-0.5 block text-[14px] text-ink">{prev.nav}</span></a> : <span />}
              {next ? <a href={`#l-${next.id}`} className="rounded-xl border border-accent/25 px-4 py-3 text-right hover:bg-accent/[0.05]"><span className="text-[11px] uppercase tracking-[0.12em] text-ink-mute">Next lesson</span><span className="mt-0.5 block text-[14px] text-ink">{next.nav}</span></a>
                : <a href="#lab" className="rounded-xl border border-accent/25 px-4 py-3 text-right hover:bg-accent/[0.05]"><span className="text-[11px] uppercase tracking-[0.12em] text-ink-mute">Finished the lessons</span><span className="mt-0.5 block text-[14px] text-ink">On to exam practice</span></a>}
            </div>
          </div>
        </article>
      </div>
    </RichContext.Provider>
  );
}
