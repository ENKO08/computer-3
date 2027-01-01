import { useEffect } from 'react';
import { LESSONS, PARTS, lessonById } from '../lessons';
import { Inline } from '../components/Rich';
import { Html } from '../components/Html';
import { SimPanel } from '../components/SimPanel';
import { Icon } from '../components/ui';
import { COURSE } from '../course';

const ACCENT = ['', 'text-cy', 'text-au', 'text-co', 'text-mi', 'text-pu'];

/** All eighteen simulators, grouped like the course map. */
export function SimsView() {
  useEffect(() => { document.title = `Simulators | Linear Electronics | ${COURSE.site}`; }, []);
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-24 pt-8 lg:px-6">
      <h1 className="font-serif text-[2.2rem] text-ink">Simulators</h1>
      <p className="mt-1 max-w-3xl text-ink-dim">One for every lesson. Each is a working model, not an animation: move a slider and every curve, cross-section and readout is recomputed from the device equations.</p>
      {PARTS.map((pt) => (
        <section key={pt.n} className="mt-10">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-[1.4rem] text-au">{pt.n}</span>
            <h2 className="text-[1.05rem] font-semibold text-ink">{pt.title}</h2>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {LESSONS.filter((l) => l.part === pt.n).map((l) => (
              <a key={l.id} href={`#sim-${l.id}`} className="group flex gap-3 rounded-2xl border border-ink/[0.08] bg-bg-panel p-4 transition-colors hover:border-ac/40">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink/10 bg-bg dark:bg-bg-raise ${ACCENT[pt.n]}`}>{Icon.sim}</span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-ink group-hover:text-ac">{l.simTitle}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-ink-dim"><Inline text={l.simBlurb} /></span>
                  <span className="mt-2 block text-[11.5px] text-ink-mute">Lesson: {l.nav}</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** One simulator on a page of its own, with room for the plots. */
export function SimPage({ id }: { id: string }) {
  const lesson = lessonById(id);
  useEffect(() => { document.title = lesson ? `${lesson.simTitle} | Simulators | ${COURSE.site}` : COURSE.site; }, [lesson]);
  if (!lesson) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Simulator not found. <a className="text-ac" href="#sims">All simulators</a></div>;
  const idx = LESSONS.findIndex((l) => l.id === id);
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-20 pt-6 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
        <a href="#sims" className="inline-flex items-center gap-1 text-ink-dim hover:text-ink">{Icon.back}All simulators</a>
        <span className="font-mono text-[11px] text-ink-mute">SIMULATOR {idx + 1} OF {LESSONS.length}</span>
        <span className="ml-auto flex gap-3">
          {prev && <a href={`#sim-${prev.id}`} className="text-ink-dim hover:text-ink">{prev.simTitle}</a>}
          {next && <a href={`#sim-${next.id}`} className="text-ink-dim hover:text-ink">{next.simTitle}</a>}
        </span>
      </div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-3xl">
          <h1 className="font-serif text-[2rem] leading-tight text-ink">{lesson.simTitle}</h1>
          {lesson.legacy.sim.intro && <Html html={lesson.legacy.sim.intro} as="p" className="mt-1.5 text-[14px] leading-relaxed text-ink-dim" />}
        </div>
        <a href={`#l-${lesson.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-au/50 bg-au/10 px-3 py-1.5 text-[13px] font-semibold text-au hover:bg-au/20">Read the lesson: {lesson.nav}{Icon.next}</a>
      </div>
      <SimPanel id={lesson.id} wide />
    </div>
  );
}
