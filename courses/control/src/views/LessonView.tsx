import { useEffect } from 'react';
import { MatlabCard } from '../../../matlab/ui/LessonCard';
import { CONTROL_EXAMPLES } from '../../../matlab/examples/control';
import { LESSONS, PARTS, lessonById } from '../lessons';
import { Rich, RichContext, Inline } from '../components/Rich';
import { WatchNext } from '../components/WatchNext';
import { renderWidget } from '../widgets/registry';
import { simStore } from '../store/sim';
import { loadPreset } from '../components/Simulator';
import { presetById } from '../presets';
import { go } from '../hooks';
import { useStore } from '../store/createStore';
import { progress, markLesson } from '../store/progress';
import { Btn, Icon } from '../components/ui';
import { TOPICS } from '../lab/problems';

export function LessonView({ id }: { id: string }) {
  const lesson = lessonById(id);
  const prog = useStore(progress, (p) => p.lessons);
  useEffect(() => { document.title = lesson ? `${lesson.title} · CALMA` : 'Classical Control Systems · CALMA'; }, [lesson]);
  if (!lesson) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Lesson not found. <a className="text-cy" href="#home">Back to the course map</a></div>;
  const idx = LESSONS.findIndex((l) => l.id === id);
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  const part = PARTS.find((p) => p.n === lesson.part)!;
  const done = !!prog[lesson.id];
  const topic = TOPICS.find((t) => t.id === lesson.practice);
  const prereqs = (lesson.prereq ?? []).map((pid) => lessonById(pid)).filter((l): l is NonNullable<typeof l> => !!l);

  const sim = (pid: string, label: string, hint: string, key: string) => {
    const p = presetById(pid);
    return (
      <button
        key={key}
        onClick={() => {
          loadPreset(simStore, pid, { title: lesson.title, text: hint || label, back: `#l-${lesson.id}`, backLabel: 'Back to the lesson' });
          go('sim');
        }}
        className="group my-4 flex w-full items-center gap-3 rounded-xl border border-cy/30 bg-gradient-to-r from-cy/[0.09] to-transparent px-4 py-3 text-left transition-colors hover:border-cy/60 hover:from-cy/[0.14]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cy/40 bg-bg text-cy shadow-[0_0_14px_-4px_rgba(88,196,221,0.8)]">{Icon.sim}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-semibold text-cy">{label}</span>
          {hint && <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-dim">{hint}</span>}
          {!hint && p?.hint && <span className="mt-0.5 block text-[12.5px] text-ink-dim">{p.hint}</span>}
        </span>
        <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-cy/70 group-hover:text-cy sm:block">Load in Simulator →</span>
      </button>
    );
  };

  return (
    <div className="mx-auto grid max-w-[1320px] gap-8 px-4 pb-24 pt-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:px-6">
      <aside className="hidden lg:block">
        <nav className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2 text-[13px]">
          {PARTS.map((pt) => (
            <div key={pt.n} className="mb-4">
              <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">{pt.n} · {pt.title}</div>
              {LESSONS.filter((l) => l.part === pt.n).map((l) => (
                <a key={l.id} href={`#l-${l.id}`} className={`flex items-start gap-2 rounded-md px-2 py-1 leading-snug ${l.id === id ? 'bg-cy/[0.09] text-ink' : 'text-ink-dim hover:text-ink'}`}>
                  <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${prog[l.id] ? 'bg-mi' : l.id === id ? 'bg-cy' : 'bg-white/15'}`} />
                  {l.title}
                </a>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <article className="min-w-0">
        <div className="mx-auto max-w-[760px]">
          <div className="reveal flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
            <span className="text-cy">Part {part.n} · {part.title}</span>
            <span>Lesson {idx + 1} of {LESSONS.length}</span>
            <span>{lesson.minutes} min</span>
          </div>
          <h1 className="reveal mt-3 font-serif text-[2.3rem] leading-[1.12] text-ink" style={{ animationDelay: '60ms' }}>{lesson.title}</h1>
          <p className="reveal mt-3 text-[1.06rem] leading-relaxed text-ink-dim" style={{ animationDelay: '120ms' }}><Inline text={lesson.short} /></p>
          <p className="reveal mt-2 text-[12.5px] text-ink-mute" style={{ animationDelay: '160ms' }}>{lesson.part === 0 ? 'Background for' : 'From your notes'}: {lesson.source}</p>
          {lesson.plain && (
            <div className="reveal mt-5 rounded-xl border border-mi/30 bg-mi/[0.05] px-4 py-3" style={{ animationDelay: '200ms' }}>
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-mi"><span className="h-1.5 w-1.5 rounded-full bg-mi" />In plain words</div>
              <p className="text-[14.5px] leading-relaxed text-ink/90"><Inline text={lesson.plain} /></p>
              {prereqs.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-ink-mute">Know this first:</span>
                  {prereqs.map((l) => (
                    <a key={l.id} href={`#l-${l.id}`} className={`rounded-full border px-2.5 py-0.5 transition-colors ${prog[l.id] ? 'border-mi/40 text-mi' : 'border-white/12 text-ink-dim hover:border-cy/50 hover:text-cy'}`}>{prog[l.id] ? '✓ ' : ''}{l.title}</a>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="mt-6 border-t border-white/[0.07]" />
          <RichContext.Provider value={{ widget: renderWidget, sim }}>
            <Rich key={lesson.id} src={lesson.body} className="text-[15.5px]" />
          </RichContext.Provider>
          <MatlabCard examples={CONTROL_EXAMPLES.filter((e) => e.lesson === lesson.id)} />
          <WatchNext id={lesson.id} />
          <div className="mt-12 rounded-xl border border-white/[0.08] bg-bg-panel p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Btn tone={done ? 'ghost' : 'primary'} onClick={() => markLesson(lesson.id, !done)}>{done ? <>{Icon.check}Completed</> : 'Mark as complete'}</Btn>
              {topic && <a href={`#lab-${topic.id}`} className="text-[13.5px] text-cy hover:underline">Practise “{topic.label}” in the Mastery Lab →</a>}
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {prev ? <a href={`#l-${prev.id}`} className="rounded-xl border border-white/[0.08] px-4 py-3 hover:bg-white/[0.03]"><span className="text-[11px] uppercase tracking-[0.12em] text-ink-mute">Previous</span><span className="mt-0.5 block text-[14px] text-ink">{prev.title}</span></a> : <span />}
            {next && <a href={`#l-${next.id}`} className="rounded-xl border border-white/[0.08] px-4 py-3 text-right hover:bg-white/[0.03]"><span className="text-[11px] uppercase tracking-[0.12em] text-ink-mute">Next</span><span className="mt-0.5 block text-[14px] text-ink">{next.title}</span></a>}
          </div>
        </div>
      </article>
    </div>
  );
}
