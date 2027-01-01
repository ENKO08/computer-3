import { useEffect } from 'react';
import { useHash } from './hooks';
import { Home } from './views/Home';
import { LessonView } from './views/LessonView';
import { SimsView, SimPage } from './views/SimsView';
import { LabView, ProblemPage } from './views/LabView';
import { useStore } from './store/createStore';
import { progress } from './store/progress';
import { LESSONS } from './lessons';
import { CalmMark } from './components/CalmMark';
import { Shell } from './components/Shell';
import { Icon } from './components/ui';
import { ChipMark } from './components/ChipMark';
import { COURSE } from './course';
import { L } from './legacy/engine';

function Brand() {
  if (COURSE.standalone) {
    return (
      <a href="#home" className="flex items-center gap-2.5" title="Course map">
        <ChipMark />
        <span className="font-serif text-[1.35rem] leading-none text-ink">COE371</span>
        <span className="hidden whitespace-nowrap text-[12.5px] text-ink-dim sm:inline">Linear Electronics</span>
      </a>
    );
  }
  return (
    <>
      <a href="../index.html" className="flex items-center gap-2.5" title="CALMA home: all courses">
        <CalmMark />
        <span className="hidden font-serif text-[1.35rem] leading-none text-ink min-[420px]:inline">CALMA</span>
      </a>
      <span className="text-ink/20">/</span>
      <a href="#home" className="flex min-h-11 items-center gap-2 whitespace-nowrap text-[14.5px] text-ink-dim hover:text-ink min-[861px]:text-[12.5px]"><span className="font-semibold text-ink">Linear Electronics</span><span className="hidden xl:inline">COE 371</span></a>
    </>
  );
}

/** The course's own pages, for the top bar and the sidebar. */
const navFor = (route: string) => [
  { href: '#home', label: 'Roadmap', icon: Icon.flag, on: route === 'home' || route.startsWith('l-') },
  { href: '#sims', label: 'Simulators', icon: Icon.sim, on: route === 'sims' || route.startsWith('sim-') },
  { href: '#lab', label: 'Mastery Lab', icon: Icon.target, on: route.startsWith('lab') || route.startsWith('p-') },
];

function Header({ route }: { route: string }) {
  const lessonsDone = useStore(progress, (p) => LESSONS.filter((l) => p.lessons[l.id]).length);
  const nav = navFor(route);
  return (
    <header className="sticky top-0 z-30 border-b xl:hidden border-ink/[0.07] bg-bg/85 backdrop-blur-md">
      <div className="top-bar mx-auto flex h-14 max-w-[1500px] items-center gap-4 px-4 lg:px-6">
        <Brand />
        <nav className="phone-hide ml-auto flex items-center gap-1">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors sm:px-3 sm:text-[13.5px] ${n.on ? 'bg-ac/[0.13] text-ac' : 'text-ink-dim hover:text-ink'}`}>{n.label}</a>
          ))}
        </nav>
        <span className="hidden font-mono text-[11.5px] text-ink-mute md:inline" title="Lessons completed">{lessonsDone}/{LESSONS.length}</span>
        <theme-toggle class="-mx-2 max-[860px]:ml-auto" />
      </div>
    </header>
  );
}

export function App() {
  const done = useStore(progress, (p) => LESSONS.filter((l) => p.lessons[l.id]).length);
  const raw = useHash();
  // Links from the original COE371 site used the bare lesson id (#mosfet-iv) and #about.
  const legacy = raw && L[raw] ? `l-${raw}` : raw === 'about' ? 'home' : null;
  useEffect(() => { if (legacy) location.replace(`#${legacy}`); }, [legacy]);
  const route = legacy ?? (raw || 'home');
  useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);
  const playing = route.startsWith('p-'); // one problem on its own: no top bar or footer
  let page;
  if (route.startsWith('l-')) page = <LessonView id={route.slice(2)} />;
  else if (route === 'sims') page = <SimsView />;
  else if (route.startsWith('sim-')) page = <SimPage id={route.slice(4)} />;
  else if (route.startsWith('p-')) page = <ProblemPage key={route} id={route.slice(2)} />;
  else if (route === 'lab') page = <LabView />;
  else if (route.startsWith('lab-')) page = <LabView topic={route.slice(4)} />;
  else page = <Home />;
  return (
    <Shell current={COURSE.standalone ? null : 'coe371'} brand={COURSE.standalone ? <a href="#home" title="Course map"><ChipMark className="h-9 w-9" /></a> : undefined} nav={navFor(route)} done={done} total={LESSONS.length} narrow={route.startsWith('l-') || playing} tabs={!playing}>
      {!playing && <Header route={route} />}
      <main className={playing ? '' : 'page-in'} key={playing ? route : route.startsWith('l-') || route.startsWith('sim-') ? route : route.split('-')[0]}>{page}</main>
      {!playing && <footer className="border-t border-ink/[0.06] px-4 py-8 text-center text-[12px] text-ink-mute">
        Your progress is saved on this device only.
        {!COURSE.standalone && <> <a href="../index.html" className="text-ac hover:underline">All courses</a></>}
      </footer>}
    </Shell>
  );
}
