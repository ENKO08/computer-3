import { useEffect } from 'react';
import { LESSONS, PARTS, lessonById } from '../lessons';
import { Inline } from '../components/Rich';
import { Html } from '../components/Html';
import { SimPanel } from '../components/SimPanel';
import { Quiz } from '../components/Quiz';
import { WatchNext } from '../components/WatchNext';
import { useStore } from '../store/createStore';
import { progress, markLesson } from '../store/progress';
import { Btn, Icon } from '../components/ui';
import { TOPICS } from '../lab/topics';
import { COURSE } from '../course';

const SECTIONS = [['ideas', 'Key ideas'], ['sim', 'Simulator'], ['ex', 'Worked example'], ['quiz', 'Check yourself'], ['beyond', 'Beyond the course']] as const;

function H2({ id, children }: { id: string; children: string }) {
  return <h2 id={`s-${id}`} className="reveal mb-3 mt-12 scroll-mt-20 font-serif text-[1.55rem] leading-tight text-ink">{children}</h2>;
}

export function LessonView({ id }: { id: string }) {
  const lesson = lessonById(id);
  const prog = useStore(progress, (p) => p.lessons);
  useEffect(() => { document.title = lesson ? `${lesson.nav} | ${COURSE.site}` : COURSE.site; }, [lesson]);
  if (!lesson) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Lesson not found. <a className="text-ac" href="#home">Back to the course map</a></div>;
  const idx = LESSONS.findIndex((l) => l.id === id);
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  const part = PARTS.find((p) => p.n === lesson.part)!;
  const done = !!prog[lesson.id];
  const topic = TOPICS.find((t) => t.id === lesson.practice);
  const prereqs = lesson.prereq.map((pid) => lessonById(pid)).filter((l): l is NonNullable<typeof l> => !!l);
  const L = lesson.legacy;
  const go = (k: string) => document.getElementById(`s-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="mx-auto grid max-w-[1320px] gap-8 px-4 pb-24 pt-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:px-6">
      <aside className="hidden lg:block">
        <nav className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2 text-[13px]">
          {PARTS.map((pt) => (
            <details key={pt.n} className="switch mb-1.5" open={pt.n === lesson.part}>
              <summary className="flex cursor-pointer items-center justify-between gap-2 py-1.5 text-[13px] font-semibold text-ink">{pt.title}<svg viewBox="0 0 16 16" className="chev h-3 w-3 shrink-0 text-ink-mute" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg></summary>
              {LESSONS.filter((l) => l.part === pt.n).map((l) => (
                <a key={l.id} href={`#l-${l.id}`} className={`flex items-start gap-2 rounded-md px-2 py-1 leading-snug ${l.id === id ? 'bg-ac/[0.09] text-ink' : 'text-ink-dim hover:text-ink'}`}>
                  <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${prog[l.id] ? 'bg-mi' : l.id === id ? 'bg-ac' : 'bg-ink/15'}`} />
                  {l.nav}
                </a>
              ))}
            </details>
          ))}
        </nav>
      </aside>
      <article className="min-w-0">
        <div className="mx-auto max-w-[760px]">
          <div className="reveal flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-semibold text-ink-mute">
            <span className="text-ac">{part.title}</span>
            <span>Lesson {idx + 1} of {LESSONS.length}</span>
            <span>{lesson.minutes} min</span>
          </div>
          <h1 className="reveal mt-3 font-serif text-[2.3rem] leading-[1.12] text-ink" style={{ animationDelay: '60ms' }} dangerouslySetInnerHTML={{ __html: lesson.title }} />
          <Html html={lesson.sum} as="p" className="reveal mt-3 text-[1.06rem] leading-relaxed text-ink-dim" />
          <p className="reveal mt-2 text-[12.5px] text-ink-mute" style={{ animationDelay: '160ms' }}>Read alongside Sedra &amp; Smith, <i>{lesson.chapter}</i>: {lesson.read}.</p>
          {lesson.plain && (
            <div className="reveal mt-5 rounded-xl border border-mi/30 bg-mi/[0.05] px-4 py-3" style={{ animationDelay: '200ms' }}>
              <div className="mb-1 flex items-center gap-2 text-[12.5px] font-semibold text-mi">In plain words</div>
              <p className="text-[14.5px] leading-relaxed text-ink/90"><Inline text={lesson.plain} /></p>
              {prereqs.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-ink-mute">Know this first:</span>
                  {prereqs.map((l) => (
                    <a key={l.id} href={`#l-${l.id}`} className={`rounded-full border px-2.5 py-0.5 transition-colors ${prog[l.id] ? 'border-mi/40 text-mi' : 'border-ink/[0.12] text-ink-dim hover:border-ac/50 hover:text-ac'}`}>{prog[l.id] ? '✓ ' : ''}{l.nav}</a>
                  ))}
                </div>
              )}
            </div>
          )}
          <nav className="reveal mt-5 flex flex-wrap gap-1.5" aria-label="On this page" style={{ animationDelay: '240ms' }}>
            {SECTIONS.map(([k, t]) => (
              <button key={k} onClick={() => go(k)} className="rounded-full border border-ink/10 px-3 py-1 text-[12px] text-ink-dim transition-colors hover:border-ink/25 hover:text-ink">{t}</button>
            ))}
          </nav>
          <div className="mt-6 border-t border-ink/[0.07]" />
          <H2 id="ideas">Key ideas</H2>
          <Html html={L.body} className="lx" />
        </div>

        <section className="mx-auto mt-2 max-w-[1040px]">
          <div className="mx-auto max-w-[760px]">
            <H2 id="sim">Simulator</H2>
            {L.sim.intro && <Html html={L.sim.intro} as="p" className="mb-4 text-[14.5px] leading-relaxed text-ink-dim" />}
          </div>
          <SimPanel id={lesson.id} />
          <div className="mt-2 text-right">
            <a href={`#sim-${lesson.id}`} className="text-[12.5px] text-ac hover:underline">Open the simulator on its own page</a>
          </div>
        </section>

        <div className="mx-auto max-w-[760px]">
          <H2 id="ex">Worked example</H2>
          <div className="reveal rounded-xl border border-ac/30 bg-ac/[0.045] px-4 py-3.5">
            <Html html={L.ex} className="lx lx-callout text-[15px]" />
          </div>

          <H2 id="quiz">Check yourself</H2>
          <Quiz key={lesson.id} id={lesson.id} items={L.quiz} />

          <H2 id="beyond">Beyond the course</H2>
          <div className="reveal rounded-xl border border-pu/35 bg-pu/[0.06] px-4 py-3.5">
            <Html html={L.beyond} className="lx lx-callout text-[15px]" />
          </div>

          <WatchNext id={lesson.id} />
          <div className="mt-12 rounded-xl border border-ink/[0.08] bg-bg-panel p-4">
            <div className="wide-row flex flex-wrap items-center gap-3">
              <Btn tone={done ? 'ghost' : 'primary'} onClick={() => markLesson(lesson.id, !done)}>{done ? <>{Icon.check}Completed</> : 'Mark as complete'}</Btn>
              {topic && <a href={`#lab-${topic.id}`} className="text-[13.5px] text-ac hover:underline">Practise “{topic.label}” in the Mastery Lab</a>}
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {prev ? <a href={`#l-${prev.id}`} className="rounded-xl border border-ink/[0.08] px-4 py-3 hover:bg-ink/[0.03]"><span className="text-[12.5px] text-ink-mute">Previous</span><span className="mt-0.5 block text-[14px] text-ink">{prev.nav}</span></a> : <span />}
            {next && <a href={`#l-${next.id}`} className="rounded-xl border border-ink/[0.08] px-4 py-3 text-right hover:bg-ink/[0.03]"><span className="text-[12.5px] text-ink-mute">Next</span><span className="mt-0.5 block text-[14px] text-ink">{next.nav}</span></a>}
          </div>
        </div>
      </article>
    </div>
  );
}
