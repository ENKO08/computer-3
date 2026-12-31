import type { ReactNode } from 'react';

/** The banner at the top of a course: what it is, one thing to press, and one live picture. */
export function CourseHero({ lines, text, action, second, picture, caption, stats }: {
  lines: [ReactNode, ReactNode]; text: ReactNode; action: { href: string; label: string }; second: { href: string; label: string };
  picture?: ReactNode; caption?: ReactNode;
  /** progress so far, shown as two tiles on phones */
  stats?: { done: number; total: number; solved: number; problems: number };
}) {
  return (
    <>
    <section className="mx-3 mt-3 rounded-3xl bg-hero sm:mx-5 sm:mt-5">
      <div className={`mx-auto grid max-w-[1240px] items-center gap-8 px-5 py-8 max-[860px]:gap-5 max-[860px]:py-6 sm:px-10 sm:py-10 ${picture ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : ''}`}>
        <div className="py-2">
          <h1 className="reveal text-balance font-serif text-[2.4rem] leading-[1.08] text-ink sm:text-[2.8rem]">{lines[0]}<br />{lines[1]}</h1>
          <p className="reveal mt-4 max-w-[46ch] text-[1.05rem] leading-relaxed text-ink" style={{ animationDelay: '80ms' }}>{text}</p>
          <div className="reveal mt-7 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: '160ms' }}>
            <a href={action.href} className="press inline-flex min-h-11 items-center max-[860px]:min-h-[52px] max-[860px]:w-full max-[860px]:justify-between rounded-full bg-hero-button px-6 py-2.5 text-[15px] font-semibold text-hero-label hover:bg-hero-button/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-hero">{action.label}<svg viewBox="0 0 24 24" className="phone-only h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a>
            <a href={second.href} className="phone-hide py-2 text-[15px] font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{second.label}</a>
          </div>
        </div>
        {picture && (
          <figure className="reveal min-w-0" style={{ animationDelay: '120ms' }}>
            {picture}
            {caption && <figcaption className="phone-hide mx-auto mt-3 max-w-[60ch] text-[13px] leading-relaxed text-ink">{caption}</figcaption>}
          </figure>
        )}
      </div>
    </section>
    {stats && (
      <div className="phone-only">
        <div className="tiles mx-3 mt-3 sm:mx-5">
          <a className="tile" href="#route" onClick={(e) => { e.preventDefault(); document.getElementById('route')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}><b>{stats.done}</b><small>of {stats.total} lessons done</small><i style={{ ['--p' as string]: stats.done / stats.total }} /></a>
          <a className="tile tile-gold" href="#lab"><b>{stats.solved}</b><small>of {stats.problems} problems solved</small><i style={{ ['--p' as string]: stats.solved / stats.problems }} /></a>
        </div>
      </div>
    )}
    </>
  );
}
