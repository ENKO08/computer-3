import { useEffect } from 'react';
import { useHash } from './hooks';
import { Home } from './views/Home';
import { LessonView } from './views/LessonView';
import { SimsView, SimPage } from './views/SimsView';
import { LabView } from './views/LabView';
import { useStore } from './store/createStore';
import { progress } from './store/progress';
import { LESSONS } from './lessons';
import { CalmMark } from './components/CalmMark';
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
      <a href="../index.html" className="flex items-center gap-2.5" title="CALMA home — all courses">
        <CalmMark />
        <span className="hidden font-serif text-[1.35rem] leading-none text-ink min-[420px]:inline">CALMA</span>
      </a>
      <span className="hidden text-white/20 sm:inline">/</span>
      <a href="#home" className="hidden items-center gap-2 whitespace-nowrap text-[12.5px] text-ink-dim hover:text-ink sm:flex"><span className="h-2 w-2 shrink-0 rounded-full bg-ac shadow-[0_0_8px_#C297FF]" /><span className="font-semibold text-ink">Linear Electronics</span><span className="hidden xl:inline">COE 371</span></a>
    </>
  );
}

function Header({ route }: { route: string }) {
  const lessonsDone = useStore(progress, (p) => LESSONS.filter((l) => p.lessons[l.id]).length);
  const nav = [
    { href: '#home', label: 'Roadmap', on: route === 'home' || route.startsWith('l-') },
    { href: '#sims', label: 'Simulators', on: route === 'sims' || route.startsWith('sim-') },
    { href: '#lab', label: 'Mastery Lab', on: route.startsWith('lab') },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-4 px-4 lg:px-6">
        <Brand />
        <nav className="ml-auto flex items-center gap-1">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors sm:px-3 sm:text-[13.5px] ${n.on ? 'bg-ac/[0.13] text-ac' : 'text-ink-dim hover:text-ink'}`}>{n.label}</a>
          ))}
        </nav>
        <span className="hidden font-mono text-[11.5px] text-ink-mute md:inline" title="Lessons completed">{lessonsDone}/{LESSONS.length}</span>
      </div>
    </header>
  );
}

export function App() {
  const raw = useHash();
  // Links from the original COE371 site used the bare lesson id (#mosfet-iv) and #about.
  const legacy = raw && L[raw] ? `l-${raw}` : raw === 'about' ? 'home' : null;
  useEffect(() => { if (legacy) location.replace(`#${legacy}`); }, [legacy]);
  const route = legacy ?? (raw || 'home');
  useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);
  let page;
  if (route.startsWith('l-')) page = <LessonView id={route.slice(2)} />;
  else if (route === 'sims') page = <SimsView />;
  else if (route.startsWith('sim-')) page = <SimPage id={route.slice(4)} />;
  else if (route === 'lab') page = <LabView />;
  else if (route.startsWith('lab-')) page = <LabView topic={route.slice(4)} />;
  else page = <Home />;
  return (
    <div className="min-h-screen">
      <Header route={route} />
      <main key={route.startsWith('l-') || route.startsWith('sim-') ? route : route.split('-')[0]}>{page}</main>
      <footer className="border-t border-white/[0.06] px-4 py-8 text-center text-[12px] text-ink-mute">
        {COURSE.standalone ? 'COE371' : 'CALMA'} · Linear Electronics — interactive lessons that follow the topics and notation of Sedra &amp; Smith’s <i>Microelectronic Circuits</i>. Every plot is computed in your browser; progress is saved on this device only.
        {!COURSE.standalone && <> <a href="../index.html" className="text-ac hover:underline">All courses</a></>}
      </footer>
    </div>
  );
}
