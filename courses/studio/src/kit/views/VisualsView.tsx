import { useEffect } from 'react';
import { C, lessonById } from '../course';
import { Inline, RichContext } from '../components/Rich';
import { renderWidget } from '../widgets';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { Icon } from '../components/ui';

export function VisualsView() {
  const course = C();
  const prog = useStore(progress, (p) => p.lessons);
  useEffect(() => { document.title = `Interactive visuals · ${course.short} · CALMA`; }, [course]);
  const withVisual = course.lessons.filter((l) => l.visual);
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-8">
      <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent">{course.code} · Step 2 of every lesson</div>
      <h1 className="mt-1 font-serif text-[2.2rem] text-ink">Interactive visuals</h1>
      <p className="mt-1 max-w-2xl text-ink-dim">The main visual from each lesson, in course order. Open one to play with it full width — every step is computed live in your browser.</p>
      {course.parts.map((pt, si) => {
        const ls = withVisual.filter((l) => l.part === pt.n);
        if (!ls.length) return null;
        return (
          <section key={pt.n} className="mt-10">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-mute">Stage {si + 1} · {pt.title}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ls.map((l) => (
                <a key={l.id} href={`#v-${l.id}`} className="group rounded-2xl border border-white/[0.08] bg-bg-panel p-4 transition-colors hover:border-accent/45">
                  <div className="flex items-center gap-2 text-accent">{Icon.visual}<span className="text-[11px] font-semibold uppercase tracking-[0.12em]">{l.nav}</span>{prog[l.id] && <span className="ml-auto text-mi">{Icon.check}</span>}</div>
                  <div className="mt-2 text-[15px] font-semibold leading-snug text-ink group-hover:text-accent">{l.visual!.title}</div>
                  <p className="mt-1 text-[12.8px] leading-relaxed text-ink-dim"><Inline text={l.visual!.blurb} /></p>
                </a>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function VisualPage({ id }: { id: string }) {
  const course = C();
  const l = lessonById(id);
  useEffect(() => { document.title = l?.visual ? `${l.visual.title} · ${course.short} · CALMA` : course.name; }, [l, course]);
  if (!l?.visual) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Visual not found. <a className="text-accent" href="#visuals">All visuals</a></div>;
  const list = course.lessons.filter((x) => x.visual);
  const k = list.indexOf(l);
  const next = list[k + 1];
  return (
    <RichContext.Provider value={{ widget: renderWidget }}>
      <div className="mx-auto max-w-[1180px] px-4 pb-24 pt-6 lg:px-6">
        <div className="mb-4 flex flex-wrap items-center gap-3 text-[13px]">
          <a href="#visuals" className="inline-flex items-center gap-1 text-ink-dim hover:text-ink">{Icon.back}All visuals</a>
          <span className="text-white/20">/</span>
          <a href={`#l-${l.id}`} className="text-accent hover:underline">Lesson: {l.nav}</a>
          {next && <a href={`#v-${next.id}`} className="ml-auto inline-flex items-center gap-1 text-ink-dim hover:text-ink">Next visual{Icon.next}</a>}
        </div>
        <h1 className="font-serif text-[1.9rem] text-ink">{l.visual.title}</h1>
        <p className="mb-5 mt-1 max-w-3xl text-ink-dim"><Inline text={l.visual.blurb} /></p>
        {renderWidget(l.visual.widget, l.visual.arg ?? '', 'page')}
      </div>
    </RichContext.Provider>
  );
}
