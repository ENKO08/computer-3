import { useCallback, useEffect, useState } from 'react';
import { Rich } from './components/Tex';
import { Button, cx } from './components/ui';
import { WatchOuts } from './components/WatchOuts';
import type { Question } from './data/types';
import { clock } from './exam/engine';
import { ExamPage, useExam, useNow } from './exam/ExamPage';
import { LABS, LabsPage, type LabTab } from './labs/LabsPage';
import { loadPreset } from './lib/storage';
import { Simulator } from './simulator/Simulator';
import { CalmMark } from './components/CalmMark';

type Tab = 'simulator' | 'labs' | 'exam' | 'watch-outs';
interface Route {
  tab: Tab;
  lab: LabTab;
}

/** #simulator, #lab-laplace, #exam, #watch-outs */
function parse(hash: string, old: Route): Route {
  const h = hash.replace(/^#/, '');
  const lab = LABS.find((l) => h === `lab-${l.id}`);
  if (lab) return { tab: 'labs', lab: lab.id };
  if (h === 'exam' || h === 'watch-outs' || h === 'simulator') return { ...old, tab: h };
  return { ...old, tab: 'simulator' };
}
const toHash = (r: Route) => (r.tab === 'labs' ? `lab-${r.lab}` : r.tab);

/** Icons for the tab bar on phones. */
const icon = (d: React.ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const TAB_ICON: Record<Tab, React.ReactNode> = {
  'simulator': icon(<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>),
  'labs': icon(<><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9" /></>),
  'exam': icon(<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2h5" /></>),
  'watch-outs': icon(<><path d="M12 4l9 16H3zM12 10v4M12 17v.01" /></>),
};

export function App() {
  const [route, setRoute] = useState<Route>(() => parse(location.hash, { tab: 'simulator', lab: 'classify' }));
  const [nonce, setNonce] = useState(0);
  /** Set while the user is looking at a question's values in a lab. */
  const [from, setFrom] = useState<Question | null>(null);
  const exam = useExam();
  const live = exam.session && !exam.session.submittedAt ? exam.session : null;
  const timed = live?.endsAt ?? null;
  const now = useNow(!!timed);

  useEffect(() => {
    if (live && timed && now >= timed) exam.finish(live);
  }, [now, timed]);

  useEffect(() => {
    const on = () => setRoute((r) => parse(location.hash, r));
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  const go = useCallback((r: Route) => {
    setRoute(r);
    try {
      history.pushState(null, '', '#' + toHash(r));
    } catch {
      /* some frames refuse history changes; the view still switches */
    }
    scrollTo(0, 0);
  }, []);

  const simulate = (q: Question) => {
    if (!q.sim) return;
    loadPreset(q.sim);
    setNonce((n) => n + 1);
    setFrom(q);
    go(q.sim.lab === 'sim' ? { ...route, tab: 'simulator' } : { tab: 'labs', lab: q.sim.lab });
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'simulator', label: 'Simulator' },
    { id: 'labs', label: 'Labs' },
    { id: 'exam', label: 'Exam' },
    { id: 'watch-outs', label: 'Watch-outs' },
  ];
  const position = from && exam.session ? exam.session.order.indexOf(from.id) : -1;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-card">
        <div className="mx-auto flex max-w-[1240px] items-center gap-x-3 px-4 sm:gap-x-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <a href="../../index.html" className="flex min-h-11 items-center gap-2 font-head text-lg font-semibold" title="CALMA home: all courses" aria-label="CALMA home: all courses">
              <CalmMark className="h-7 w-7" />
              <span className="phone-hide">CALMA</span>
            </a>
            <span className="phone-hide text-mute" aria-hidden="true">/</span>
            <a href="../index.html" className="font-head text-lg font-semibold hover:text-data" title="TE 385 lessons">TE 385</a>
            <span className="text-mute" aria-hidden="true">/</span>
            <span className="font-head text-lg font-semibold text-mute">Trainer</span>
          </div>
          <nav aria-label="Main" className="phone-hide scroll-x flex flex-1 gap-1">
            <a href="../index.html" className="flex min-h-14 shrink-0 items-center border-b-2 border-transparent px-2.5 font-semibold text-mute hover:text-ink sm:px-4" title="Back to the TE 385 lessons">← Lessons</a>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={route.tab === t.id ? 'page' : undefined}
                onClick={() => go({ ...route, tab: t.id })}
                className={cx('min-h-14 shrink-0 border-b-2 px-2.5 font-semibold sm:px-4', route.tab === t.id ? 'border-data text-ink' : 'border-transparent text-mute hover:text-ink')}
              >
                {t.label}
              </button>
            ))}
          </nav>
          {live && route.tab !== 'exam' && (
            <button type="button" onClick={() => go({ ...route, tab: 'exam' })} className="min-h-11 shrink-0 font-mono font-bold text-data" aria-label="Back to the paper in progress">
              {timed ? clock((timed - now) / 1000) : 'Resume'}
            </button>
          )}
          <theme-toggle className="max-[860px]:ml-auto" />
        </div>
      </header>

      {/* on phones; it gives way to the "What to watch" bar */}
      {!(from && (route.tab === 'simulator' || route.tab === 'labs')) && (
        <nav aria-label="Main" className="calm-tabs">
          <a href="../index.html">{icon(<path d="M12 7c-2-1.8-4.5-2.3-8-2.3v13c3.5 0 6 .5 8 2.3 2-1.8 4.5-2.3 8-2.3v-13c-3.5 0-6 .5-8 2.3zM12 7v13" />)}Lessons</a>
          {tabs.map((t) => <button key={t.id} type="button" aria-current={route.tab === t.id ? 'page' : undefined} onClick={() => go({ ...route, tab: t.id })}>{TAB_ICON[t.id]}{t.label}</button>)}
        </nav>
      )}

      <main className={cx('mx-auto max-w-[1240px] px-4 pt-6', from && route.tab !== 'exam' ? 'pb-40' : 'pb-16')}>
        {route.tab === 'simulator' && <Simulator key={`sim${nonce}`} />}
        {route.tab === 'labs' && <LabsPage lab={route.lab} nonce={nonce} onLab={(lab) => go({ tab: 'labs', lab })} />}
        {route.tab === 'exam' && <ExamPage exam={exam} onSimulate={simulate} />}
        {route.tab === 'watch-outs' && <WatchOuts />}
      </main>

      {from && (route.tab === 'simulator' || route.tab === 'labs') && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-data bg-card">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
            <p className="min-w-0 flex-1 basis-64">
              <strong>{position >= 0 ? `Question ${position + 1}. ` : ''}What to watch: </strong>
              <Rich>{from.watch!}</Rich>
            </p>
            <div className="flex gap-2">
              <Button kind="main" onClick={() => { setFrom(null); go({ ...route, tab: 'exam' }); }}>Back to question</Button>
              <Button onClick={() => setFrom(null)}>Dismiss</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
