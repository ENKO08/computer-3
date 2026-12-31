import { Suspense, lazy, useEffect } from 'react';
import { useHash } from './hooks';
import { Home } from './views/Home';
import { LessonView } from './views/LessonView';
import { SimView } from './views/SimView';
import { LabView, ChallengeView } from './views/LabView';
import { useStore } from './store/createStore';
import { progress } from './store/progress';
import { LESSONS } from './lessons';
import { CalmMark } from './components/CalmMark';
// the MATLAB Lab (engine and page) loads only when it is opened
const MatlabLab = lazy(() => import('../../matlab/ui/MatlabLab').then((m) => ({ default: m.MatlabLab })));
import { CONTROL_EXAMPLES } from '../../matlab/examples/control';

function Header({ route }: { route: string }) {
  const lessonsDone = useStore(progress, (p) => Object.values(p.lessons).filter(Boolean).length);
  const nav = [
    { href: '#home', label: 'Roadmap', on: route === 'home' || route.startsWith('l-') },
    { href: '#sim', label: 'Simulator', on: route === 'sim' },
    { href: '#lab', label: 'Mastery Lab', on: route.startsWith('lab') || route === 'challenges' || route.startsWith('ch-') },
    { href: '#matlab', label: 'MATLAB', on: route === 'matlab' || route.startsWith('matlab-') },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-4 px-4 lg:px-6">
        <a href="../index.html" className="flex items-center gap-2.5" title="CALMA home — all courses">
          <CalmMark />
          <span className="hidden font-serif text-[1.35rem] leading-none text-ink min-[420px]:inline">CALMA</span>
        </a>
        <span className="hidden text-white/20 sm:inline">/</span>
        <a href="#home" className="hidden items-center gap-2 whitespace-nowrap text-[12.5px] text-ink-dim hover:text-ink sm:flex"><span className="h-2 w-2 shrink-0 rounded-full bg-cy shadow-[0_0_8px_#58C4DD]" /><span className="font-semibold text-ink">Classical Control</span><span className="hidden xl:inline">Systems</span></a>
        <nav className="ml-auto flex items-center gap-1">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors sm:px-3 sm:text-[13.5px] ${n.on ? 'bg-cy/[0.13] text-cy' : 'text-ink-dim hover:text-ink'}`}>{n.label}</a>
          ))}
        </nav>
        <span className="hidden font-mono text-[11.5px] text-ink-mute md:inline">{lessonsDone}/{LESSONS.length}</span>
      </div>
    </header>
  );
}

export function App() {
  const raw = useHash();
  const route = raw || 'home';
  useEffect(() => { window.scrollTo({ top: 0 }); }, [route]);
  let page;
  if (route.startsWith('l-')) page = <LessonView id={route.slice(2)} />;
  else if (route === 'sim') page = <SimView />;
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
    <div className="min-h-screen">
      <Header route={route} />
      <main key={route.startsWith('l-') || route.startsWith('ch-') ? route : route.startsWith('matlab') ? 'matlab' : route.split('-')[0]}>{page}</main>
      <footer className="border-t border-white/[0.06] py-8 text-center text-[12px] text-ink-mute">
        CALMA · Classical Control Systems — an interactive companion to the lecture notes. All plots are computed in your browser; progress is saved on this device only. <a href="../index.html" className="text-cy hover:underline">All courses</a>
      </footer>
    </div>
  );
}
