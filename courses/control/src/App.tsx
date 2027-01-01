import { Suspense, lazy, useEffect } from 'react';
import { useHash } from './hooks';
import { Home } from './views/Home';
import { LessonView } from './views/LessonView';
import { SimView } from './views/SimView';
import { LabView, ProblemPage, ChallengeView } from './views/LabView';
import { useStore } from './store/createStore';
import { progress } from './store/progress';
import { LESSONS } from './lessons';
import { CalmMark } from './components/CalmMark';
import { Shell } from './components/Shell';
import { Icon } from './components/ui';
import { CONTROL_EXAMPLES } from '../../matlab/examples/control';
// the MATLAB Lab (engine and page) loads only when it is opened
const MatlabLab = lazy(() => import('../../matlab/ui/MatlabLab').then((m) => ({ default: m.MatlabLab })));

/** a plotted peak, for the MATLAB Lab */
const MatlabIcon = <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M1.5 12.5L5 7.5l3 2.5 3.5-7 3 9.5z" /></svg>;

/** The course's own pages, for the top bar and the sidebar. */
const navFor = (route: string) => [
  { href: '#home', label: 'Roadmap', icon: Icon.flag, on: route === 'home' || route.startsWith('l-') },
  { href: '#sim', label: 'Simulator', icon: Icon.sim, on: route === 'sim' },
  { href: '#lab', label: 'Mastery Lab', icon: Icon.target, on: route.startsWith('lab') || route.startsWith('p-') || route === 'challenges' || route.startsWith('ch-') },
  { href: '#matlab', label: 'MATLAB', icon: MatlabIcon, on: route === 'matlab' || route.startsWith('matlab-') },
];

function Header({ route }: { route: string }) {
  const lessonsDone = useStore(progress, (p) => Object.values(p.lessons).filter(Boolean).length);
  const nav = navFor(route);
  return (
    <header className="sticky top-0 z-30 border-b xl:hidden border-ink/[0.07] bg-bg/85 backdrop-blur-md">
      <div className="top-bar mx-auto flex h-14 max-w-[1500px] items-center gap-4 px-4 lg:px-6">
        <a href="../index.html" className="flex items-center gap-2.5" title="CALMA home: all courses">
          <CalmMark />
          <span className="hidden font-serif text-[1.35rem] leading-none text-ink min-[420px]:inline">CALMA</span>
        </a>
        <span className="text-ink/20">/</span>
        <a href="#home" className="flex min-h-11 items-center gap-2 whitespace-nowrap text-[14.5px] text-ink-dim hover:text-ink min-[861px]:text-[12.5px]"><span className="font-semibold text-ink">Classical Control</span><span className="hidden xl:inline">Systems</span></a>
        <nav className="phone-hide ml-auto flex items-center gap-1">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors sm:px-3 sm:text-[13.5px] ${n.on ? 'bg-cy/[0.13] text-cy' : 'text-ink-dim hover:text-ink'}`}>{n.label}</a>
          ))}
        </nav>
        <span className="hidden font-mono text-[11.5px] text-ink-mute md:inline">{lessonsDone}/{LESSONS.length}</span>
        <theme-toggle class="-mx-2 max-[860px]:ml-auto" />
      </div>
    </header>
  );
}

export function App() {
  const done = useStore(progress, (p) => LESSONS.filter((l) => p.lessons[l.id]).length);
  const raw = useHash();
  const route = raw || 'home';
  useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);
  const playing = route.startsWith('p-'); // one problem on its own: no top bar or footer
  let page;
  if (route.startsWith('l-')) page = <LessonView id={route.slice(2)} />;
  else if (route === 'sim') page = <SimView />;
  else if (route.startsWith('p-')) page = <ProblemPage key={route} id={route.slice(2)} />;
  else if (route === 'lab') page = <LabView tab="practice" />;
  else if (route.startsWith('lab-')) page = <LabView tab="practice" topic={route.slice(4)} />;
  else if (route === 'challenges') page = <LabView tab="challenges" />;
  else if (route.startsWith('ch-')) page = <ChallengeView id={route.slice(3)} />;
  else if (route === 'matlab' || route.startsWith('matlab-')) {
    page = (
      <Suspense fallback={<div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Opening the MATLAB Lab…</div>}>
        <MatlabLab kind="control" courseName="Classical Control Systems" examples={CONTROL_EXAMPLES} lessons={LESSONS.map((l) => ({ id: l.id, title: l.title }))} initial={route.startsWith('matlab-') ? route.slice(7) : null} />
      </Suspense>
    );
  }
  else page = <Home />;
  return (
    <Shell current="control" nav={navFor(route)} done={done} total={LESSONS.length} narrow={route.startsWith('l-') || playing} tabs={!playing}>
      {!playing && <Header route={route} />}
      <main className={playing ? '' : 'page-in'} key={playing ? route : route.startsWith('l-') || route.startsWith('ch-') ? route : route.split('-')[0]}>{page}</main>
      {!playing && <footer className="border-t border-ink/[0.06] py-8 text-center text-[12px] text-ink-mute">
        Your progress is saved on this device only. <a href="../index.html" className="text-cy hover:underline">All courses</a>
      </footer>}
    </Shell>
  );
}
