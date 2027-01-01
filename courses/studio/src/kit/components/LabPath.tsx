// The Mastery Lab as a path: one unit per topic, one round step per problem. Every step is open,
// so a student can go straight to the question they need; the marked one is simply the next unsolved.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Inline } from './Rich';

export type StepKind = 'concept' | 'number' | 'expression' | 'trace';
export interface Step { id: string; title: string; kind: StepKind; hard: boolean; status?: 'correct' | 'tried' }
export interface Unit { id: string; label: string; gold?: boolean; lessons: { href: string; label: string }[]; steps: Step[] }

/** The problem just played, so the path opens where the student left it. */
export const last = { id: '' };

const line = (d: ReactNode) => <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const ICON: Record<StepKind | 'done' | 'star', ReactNode> = {
  concept: line(<><path d="M9 18h6M10 21h4" /><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-1 1-1 1.5h-5c0-.5-.4-.9-1-1.5z" /></>),
  number: line(<><path d="M5 7h6M8 4v6M14 7h5M5.5 14.5l5 5M10.5 14.5l-5 5M14 15.5h5M14 19h5" /></>),
  expression: <span aria-hidden="true" className="font-serif text-[1.9rem] leading-none">x<sup className="text-[.62em]">2</sup></span>,
  trace: line(<><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth="3.6" /></>),
  done: line(<path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="3.4" />),
  star: <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3L2.9 9.4l6.3-.8z" /></svg>,
};
const plain = (t: string) => t.replace(/[$*\\{}]/g, '');
const WIND = [0, 1, 1.6, 1, 0, -1, -1.6, -1];

/** Cal, the CALMA logo with eyes. */
export function Cal({ happy = false, className = '' }: { happy?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <ellipse cx="48" cy="89" rx="32" ry="6" fill="rgb(var(--t-line))" />
      <path d="M30 76v10M66 76v10" stroke="rgb(var(--t-tile))" strokeWidth="8" strokeLinecap="round" />
      <path d={happy ? 'M13 48L4 32M83 48l9-16' : 'M13 50L5 60M83 50l8 10'} stroke="rgb(var(--t-tile))" strokeWidth="8" strokeLinecap="round" />
      <rect x="12" y="10" width="72" height="70" rx="21" fill="rgb(var(--t-tile))" />
      <g className="cal-eyes"><circle cx="34" cy="36" r="10" fill="#fff" /><circle cx="62" cy="36" r="10" fill="#fff" /><circle cx="36" cy="37" r="4.5" fill="#0E1117" /><circle cx="60" cy="37" r="4.5" fill="#0E1117" /></g>
      <path d="M26 64c4-15 8-15 12-4s7 10 10 1 6-7 9-1 6 0 6 0" fill="none" stroke="#58C4DD" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M63 60h8" stroke="#F0C674" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function Chest({ open }: { open: boolean }) {
  const [a, b, c] = open ? ['rgb(var(--t-gold))', 'rgb(var(--t-goldedge))', 'rgb(var(--t-on))'] : ['rgb(var(--t-line))', 'rgb(var(--t-lockedge))', 'rgb(var(--t-lock))'];
  return (
    <svg viewBox="0 0 80 72" className="h-[72px] w-20" role="img" aria-label={open ? 'Unit complete' : 'Solve every step to open the chest'}>
      {open && <path d="M40 2v9M18 8l5 7M62 8l-5 7" stroke="rgb(var(--t-brand))" strokeWidth="4" strokeLinecap="round" />}
      <path d={open ? 'M12 32L17 18h46l5 14z' : 'M10 34v-6a14 14 0 0 1 14-14h32a14 14 0 0 1 14 14v6z'} fill={a} stroke={b} strokeWidth="3" strokeLinejoin="round" />
      <rect x="10" y="34" width="60" height="32" rx="5" fill={a} stroke={b} strokeWidth="3" />
      <path d="M22 35v30M58 35v30" stroke={b} strokeWidth="4" /><rect x="33" y="29" width="14" height="15" rx="4" fill={c} />
    </svg>
  );
}

const solvedIn = (u: Unit) => u.steps.filter((s) => s.status === 'correct').length;

export function LabPath({ units, topic, title, filters, empty }: { units: Unit[]; topic?: string; title: ReactNode; filters?: ReactNode; empty?: ReactNode }) {
  const all = units.flatMap((u) => u.steps);
  const next = all.find((s) => s.status !== 'correct');
  const nextRef = useRef<HTMLAnchorElement>(null);
  const [away, setAway] = useState<'up' | 'down' | null>(null);
  const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth') as ScrollBehavior;

  // Open at the step just played, or at the unit in the address.
  useEffect(() => {
    const el = (last.id && document.getElementById(`step-${last.id}`)) || null;
    last.id = '';
    const unit = topic ? document.getElementById(`unit-${topic}`) : null;
    if (!el && !unit) return;
    const f = requestAnimationFrame(() => (el ? el.scrollIntoView({ block: 'center' }) : unit!.scrollIntoView({ block: 'start' })));
    return () => cancelAnimationFrame(f);
  }, [topic]);
  useEffect(() => {
    const el = nextRef.current;
    if (!el) { setAway(null); return; }
    const io = new IntersectionObserver(([e]) => setAway(e.isIntersecting ? null : e.boundingClientRect.top < 0 ? 'up' : 'down'));
    io.observe(el);
    return () => io.disconnect();
  }, [next?.id]);

  return (
    <div className="mx-auto grid max-w-[1000px] grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-9 px-4 pb-28 pt-8 lg:grid-cols-[minmax(0,1fr)_250px] lg:px-8">
      <aside className="lg:order-2">
        <div className="lg:sticky lg:top-6">
          {title}
          <p className="mt-2 text-[14px] tabular-nums text-ink-dim">{all.filter((s) => s.status === 'correct').length} of {all.length} problems solved</p>
          {filters}
          <nav aria-label="Units" className="phone-only">
            <div className="chips">
              {units.map((u, i) => <a key={u.id} href={`#lab-${u.id}`} aria-current={u.id === topic ? 'true' : undefined} onClick={() => document.getElementById(`unit-${u.id}`)?.scrollIntoView({ behavior: calm() })}>{i + 1}. {u.label}</a>)}
            </div>
          </nav>
          <label className="phone-hide mt-4 block text-[13px] text-ink-dim lg:hidden">Unit
            <select className="chunky mt-1 block w-full px-3 py-2.5 text-[15px] text-ink" value={topic ?? ''} onChange={(e) => { location.hash = `lab-${e.target.value}`; }}>
              {!topic && <option value="">Jump to a unit</option>}
              {units.map((u, i) => <option key={u.id} value={u.id}>{i + 1}. {u.label}</option>)}
            </select>
          </label>
          <nav aria-label="Units" className="-mx-3 mt-5 hidden max-h-[calc(100vh-15rem)] overflow-y-auto lg:block">
            {units.map((u, i) => (
              <a key={u.id} href={`#lab-${u.id}`} onClick={() => document.getElementById(`unit-${u.id}`)?.scrollIntoView({ behavior: calm() })}
                className={`grid grid-cols-[1.5rem_1fr_auto] rounded-xl px-3 py-1.5 text-[13.5px] hover:bg-brand-tint ${topic === u.id ? 'bg-brand-tint font-semibold text-ink' : 'text-ink-dim'}`}>
                <span className="tabular-nums">{i + 1}</span><span>{u.label}</span><span className="pl-2 tabular-nums text-ink-mute">{solvedIn(u)}/{u.steps.length}</span>
              </a>
            ))}
          </nav>
        </div>
      </aside>

      <div className="mx-auto w-full max-w-[600px]">
        {!units.length && empty}
        {units.map((u, ui) => {
          const got = solvedIn(u), full = got === u.steps.length, side = ui % 2 ? -1 : 1;
          const stars = full ? 3 : got >= (u.steps.length * 2) / 3 ? 2 : got >= u.steps.length / 3 ? 1 : 0;
          return (
            <section key={u.id} id={`unit-${u.id}`} aria-label={`Unit ${ui + 1}: ${u.label}`} className={`scroll-mt-16 pb-10 xl:scroll-mt-3 ${u.gold ? 'unit-gold' : ''}`}>
              <div className="unit-bar sticky top-[60px] z-20 flex rounded-2xl text-ink xl:top-3">
                <div className="min-w-0 flex-1 px-5 py-3">
                  <p className="text-[13px] font-semibold">Unit {ui + 1}</p>
                  <h2 className="text-[1.15rem] font-bold leading-snug">{u.label}</h2>
                </div>
                {u.lessons[0] && (
                  <a href={u.lessons[0].href} title={`Read the lesson: ${plain(u.lessons[0].label)}`} aria-label={`Read the lesson: ${plain(u.lessons[0].label)}`} className="flex w-16 items-center justify-center rounded-r-2xl border-l-2 border-ink/15 hover:bg-white/25">
                    {line(<><path d="M12 7c-2-1.8-4.5-2.3-8-2.3v13c3.5 0 6 .5 8 2.3 2-1.8 4.5-2.3 8-2.3v-13c-3.5 0-6 .5-8 2.3zM12 7v13" /></>)}
                  </a>
                )}
              </div>
              <div className="relative">
                {u.steps.length > 3 && (
                  <div className={`pointer-events-none absolute top-[150px] w-[84px] sm:w-[104px] ${side > 0 ? 'left-1 sm:left-10' : 'right-1 sm:right-10'}`}>
                    <Cal happy={full} className="w-full" />
                    <div className="mt-1 flex justify-center gap-1" role="img" aria-label={`${stars} of 3 stars for this unit`}>
                      {[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 24" className={`h-6 w-6 ${i < stars ? 'text-gold' : 'text-[rgb(var(--t-star))]'}`} fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3L2.9 9.4l6.3-.8z" /></svg>)}
                    </div>
                  </div>
                )}
                <ol className="flex flex-col items-center gap-[18px] pt-12">
                  {u.steps.map((s, i) => {
                    const cur = s.id === next?.id, done = s.status === 'correct';
                    return (
                      <li key={s.id} style={{ transform: `translateX(calc(${WIND[i % 8] * side} * clamp(30px, 10vw, 46px)))` }} className={`step-row relative ${cur ? (i ? 'mb-3 mt-12' : 'my-3') : ''}`}>
                        {cur && <span aria-hidden="true" className="start-tag">{all.some((x) => x.status) ? 'Next' : 'Start'}</span>}
                        <a id={`step-${s.id}`} ref={cur ? nextRef : undefined} href={`#p-${s.id}`}
                          aria-label={`${plain(s.title)}${done ? ', solved' : s.status ? ', tried' : ''}${cur ? ', next' : ''}`}
                          className={`step ${done || cur ? 'step-on' : ''} ${cur ? 'step-cur' : ''} ${s.status === 'tried' ? 'step-tried' : ''}`}>
                          {done ? ICON.done : s.hard ? ICON.star : ICON[s.kind]}
                        </a>
                        <span aria-hidden="true" className="step-tip"><Inline text={s.title} /></span>
                      </li>
                    );
                  })}
                  <li className={full ? 'chest-open mt-2' : 'mt-2'}><Chest open={full} /></li>
                </ol>
              </div>
            </section>
          );
        })}
      </div>
      {away && (
        <button type="button" aria-label="Go to your next problem" onClick={() => nextRef.current?.scrollIntoView({ block: 'center', behavior: calm() })} className="chunky fixed bottom-6 max-[860px]:bottom-[100px] right-5 z-30 flex h-12 w-12 items-center justify-center text-brand-deep lg:right-8">
          <svg viewBox="0 0 24 24" className={`h-6 w-6 ${away === 'down' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V5M5.5 11.5L12 5l6.5 6.5" /></svg>
        </button>
      )}
    </div>
  );
}
