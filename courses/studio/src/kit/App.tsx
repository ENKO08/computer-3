import { Suspense, lazy, useEffect } from 'react';
import { useHash } from './hooks';
import { C } from './course';
import { Home } from './views/Home';
import { LessonView } from './views/LessonView';
import { LabView, ProblemPage } from './views/LabView';
import { VisualsView, VisualPage } from './views/VisualsView';
import { useStore } from './store/createStore';
import { progress } from './store/progress';
import { CalmMark } from './components/CalmMark';
import { Shell } from './components/Shell';
import { Icon } from './components/ui';
// the MATLAB Lab (engine and page) loads only when it is opened
const MatlabLab = lazy(() => import('../../../matlab/ui/MatlabLab').then((m) => ({ default: m.MatlabLab })));

/** a plotted peak, for the MATLAB Lab */
const MatlabIcon = <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M1.5 12.5L5 7.5l3 2.5 3.5-7 3 9.5z" /></svg>;

/** The course's own pages, for the top bar and the sidebar. */
const navFor = (route: string, matlab: boolean) => [
  { href: '#home', label: 'Roadmap', icon: Icon.flag, on: route === 'home' || route.startsWith('l-') },
  { href: '#visuals', label: 'Visuals', icon: Icon.visual, on: route === 'visuals' || route.startsWith('v-') },
  { href: '#lab', label: 'Mastery Lab', icon: Icon.target, on: route.startsWith('lab') || route.startsWith('p-') },
  ...(matlab ? [{ href: '#matlab', label: 'MATLAB', icon: MatlabIcon, on: route === 'matlab' || route.startsWith('matlab-') }] : []),
];

function Header({ route }: { route: string }) {
  const course = C();
  const done = useStore(progress, (p) => course.lessons.filter((l) => p.lessons[l.id]).length);
  const nav = navFor(route, !!course.matlab);
  return (
    <header className="sticky top-0 z-30 border-b xl:hidden border-ink/[0.07] bg-bg/85 backdrop-blur-md">
      <div className="top-bar mx-auto flex h-14 max-w-[1500px] items-center gap-3 px-4 lg:px-6">
        <a href="../index.html" className="flex items-center gap-2.5" title="CALMA home: all courses">
          <CalmMark />
          <span className="hidden font-serif text-[1.35rem] leading-none text-ink min-[480px]:inline">CALMA</span>
        </a>
        <span className="text-ink/20">/</span>
        <a href="#home" className="flex min-h-11 min-w-0 items-center gap-2 text-[14.5px] min-[861px]:text-[12.5px] text-ink-dim hover:text-ink">
          
          <span className="truncate whitespace-nowrap font-semibold text-ink"><span className="phone-only">{course.name}</span><span className="phone-hide">{course.short}</span></span>
          <span className="hidden whitespace-nowrap xl:inline">{course.code}</span>
        </a>
        <nav className="phone-hide ml-auto flex items-center gap-0.5 sm:gap-1">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[12.5px] font-medium transition-colors sm:px-3 sm:text-[13.5px] ${n.on ? 'bg-accent/[0.13] text-accent' : 'text-ink-dim hover:text-ink'}`}>{n.label}</a>
          ))}
          {course.extra && <a href={course.extra.href} className="hidden items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13.5px] font-medium text-au hover:bg-au/10 md:inline-flex">{course.extra.nav}{Icon.out}</a>}
        </nav>
        <div className="hidden w-24 md:block" title="Lessons completed">
          <div className="h-1 overflow-hidden rounded-full bg-ink/[0.08]"><div className="h-full rounded-full bg-accent" style={{ width: `${(done / course.lessons.length) * 100}%` }} /></div>
          <div className="mt-0.5 text-right font-mono text-[10.5px] text-ink-mute">{done}/{course.lessons.length}</div>
        </div>
        <theme-toggle class="-mx-2 max-[860px]:ml-auto" />
      </div>
    </header>
  );
}

export function App() {
  const course = C();
  const route = useHash() || 'home';
  const done = useStore(progress, (p) => course.lessons.filter((l) => p.lessons[l.id]).length);
  const nav = [...navFor(route, !!course.matlab), ...(course.extra ? [{ href: course.extra.href, label: course.extra.nav, icon: Icon.out }] : [])];
  useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);
  const playing = route.startsWith('p-'); // one problem on its own: no top bar or footer
  let page;
  if (route.startsWith('l-')) page = <LessonView id={route.slice(2)} />;
  else if (route === 'visuals') page = <VisualsView />;
  else if (route.startsWith('v-')) page = <VisualPage id={route.slice(2)} />;
  else if (route.startsWith('p-')) page = <ProblemPage key={route} id={route.slice(2)} />;
  else if (route === 'lab') page = <LabView />;
  else if (route.startsWith('lab-')) page = <LabView topic={route.slice(4)} />;
  else if (course.matlab && (route === 'matlab' || route.startsWith('matlab-'))) {
    page = (
      <Suspense fallback={<div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Opening the MATLAB Lab…</div>}>
        <MatlabLab kind={course.matlab.kind} courseName={course.name} examples={course.matlab.examples} lessons={course.lessons.map((l) => ({ id: l.id, title: l.nav }))} initial={route.startsWith('matlab-') ? route.slice(7) : null} />
      </Suspense>
    );
  }
  else page = <Home />;
  return (
    <Shell current={course.code.toLowerCase().replace(' ', '')} nav={nav} done={done} total={course.lessons.length} narrow={route.startsWith('l-') || playing} tabs={!playing}>
      {!playing && <Header route={route} />}
      <main className={playing ? '' : 'page-in'} key={playing ? route : route.startsWith('lab') ? 'lab' : route.startsWith('matlab') ? 'matlab' : route}>{page}</main>
      {!playing && <footer className="border-t border-ink/[0.06] px-4 py-8 text-center text-[12px] leading-relaxed text-ink-mute">
        Your progress is saved on this device only.{' '}
        <a href="../index.html" className="text-accent hover:underline">All courses</a>
      </footer>}
    </Shell>
  );
}
