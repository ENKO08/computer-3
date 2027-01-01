import type { ReactNode } from 'react';
import { CalmMark } from './CalmMark';

/** The CALMA sidebar, shared in style with the home page. It takes over from the top bar on wide screens. */
export interface NavItem { href: string; label: string; on?: boolean; icon: ReactNode }

const COURSES = [
  { dir: 'control', name: 'Classical Control' },
  { dir: 'te385', name: 'Signals and Systems' },
  { dir: 'coe381', name: 'Microprocessors' },
  { dir: 'math351', name: 'Numerical Analysis' },
  { dir: 'coe363', name: 'Data Structures' },
  { dir: 'stat392', name: 'Probability & Statistics' },
  { dir: 'coe371', name: 'Linear Electronics' },
];

const HomeIcon = <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M2 7l6-5 6 5v6.5H10V9.5H6v4H2z" /></svg>;

/** Phone tabs have room for one word each. */
const SHORT: Record<string, string> = { 'All courses': 'Courses', 'Mastery Lab': 'Lab' };
const Sliders = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>;

export function Shell({ current, nav, done, total, narrow = false, tabs = true, brand, children }: {
  /** folder of the open course, or null for a standalone site with no CALMA links */
  current: string | null;
  nav: NavItem[]; done: number; total: number;
  /** lesson pages have their own contents list, so the sidebar shrinks to icons there */
  narrow?: boolean;
  /** the tab bar on phones; off while one problem fills the screen */
  tabs?: boolean;
  brand?: ReactNode; children: ReactNode;
}) {
  const rows: NavItem[] = [...(current ? [{ href: '../index.html', label: 'All courses', icon: HomeIcon }] : []), ...nav];
  const on = rows.findIndex((r) => r.on);
  const course = COURSES.find((c) => c.dir === current);
  return (
    <div className={`min-h-screen ${narrow ? 'xl:pl-[72px]' : 'xl:pl-[228px]'}`}>
      <aside className={`calm-side fixed inset-y-0 left-0 z-40 hidden flex-col overflow-y-auto border-r border-ink/[0.08] bg-bg-panel py-6 xl:flex ${narrow ? 'w-[72px] items-center px-3' : 'w-[228px] px-4'}`}>
        <div className={narrow ? '' : 'flex items-center justify-between'}>
        {brand ?? (
          <a href="../index.html" title="CALMA home: all courses" className={`flex items-center gap-2.5 ${narrow ? '' : 'px-2'}`}>
            <CalmMark className="h-9 w-9" />
            <span className={narrow ? 'sr-only' : 'font-serif text-[1.55rem] leading-none text-ink'}>CALMA</span>
          </a>
        )}
        {!narrow && <theme-toggle class="-my-1" />}
        </div>
        {course && !narrow && (
          <details className="switch mt-7">
            <summary className="flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-[14px] font-semibold leading-tight text-ink hover:bg-brand-tint">
              {course.name}
              <svg viewBox="0 0 16 16" className="chev h-3.5 w-3.5 shrink-0 text-ink-mute" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
            </summary>
            <nav aria-label="Switch course" className="grid py-1">
              {COURSES.filter((c) => c !== course).map((c) => <a key={c.dir} href={`../${c.dir}/index.html`} className="rounded-xl px-3 py-1.5 text-[13.5px] text-ink-dim hover:bg-brand-tint hover:text-ink">{c.name}</a>)}
            </nav>
          </details>
        )}
        <nav aria-label="This course" className={`relative grid gap-1 ${narrow ? 'mt-8' : 'mt-3'}`}>
          {/* one highlight that slides to the open page */}
          <span aria-hidden="true" className="nav-pill absolute inset-x-0 top-0 h-10 rounded-xl bg-brand" style={{ transform: `translateY(${Math.max(0, on) * 44}px)`, opacity: on < 0 ? 0 : 1 }} />
          {rows.map((n) => (
            <a key={n.href} href={n.href} title={narrow ? n.label : undefined} aria-current={n.on ? 'page' : undefined}
              className={`relative flex h-10 items-center gap-3 rounded-xl text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-deep ${narrow ? 'w-10 justify-center' : 'px-3'} ${n.on ? 'font-semibold text-on' : 'text-ink-dim hover:text-ink'}`}>
              <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{n.icon}</span><span className={narrow ? 'sr-only' : ''}>{n.label}</span>
            </a>
          ))}
        </nav>
        {narrow && <theme-toggle class="mt-auto" />}
        <div className={`${narrow ? 'pt-3' : 'mt-auto pt-6'} ${narrow ? 'w-full text-center' : 'px-3'}`} title="Lessons completed">
          <div className="mb-2 text-[13px] tabular-nums text-ink-dim">{narrow ? `${done}/${total}` : `${done} of ${total} lessons done`}</div>
          <div className="h-1.5 overflow-hidden rounded-full bg-brand-tint"><div className="grow-x h-full rounded-full bg-brand" style={{ transform: `scaleX(${total ? done / total : 0})` }} /></div>
        </div>
      </aside>
      {children}
      {tabs && (
        <nav aria-label="Main" className="calm-tabs">
          {rows.map((n) => <a key={n.href} href={n.href} aria-current={n.on ? 'page' : undefined}>{n.label.startsWith('Simulator') ? Sliders : n.icon}{SHORT[n.label] ?? n.label}</a>)}
        </nav>
      )}
    </div>
  );
}
