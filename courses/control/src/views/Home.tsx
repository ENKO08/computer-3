import { useEffect, useMemo } from 'react';
import { LESSONS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { createSimStore } from '../store/sim';
import { SPlane } from '../components/SPlane';
import { ResponsePlot } from '../components/ResponsePlot';
import { PROBLEMS } from '../lab/problems';
import { CourseHero } from '../components/CourseHero';
import { Roadmap } from './Roadmap';

/** Hero: a real simulation whose damping ratio sweeps slowly, so the poles orbit the ωn circle. */
function HeroAnim() {
  const store = useMemo(() => createSimStore({
    items: [{ id: 'h', type: 'pole', kind: 'pair', re: -1, q: 8 }],
    view: { cx: -1.6, cy: 0, span: 6.4, spanY: 7 }, showSigma: false, showWn: true, showZeta: true,
  }), []);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const wn = 3;
    const step = (now: number) => {
      const t = (now - t0) / 1000;
      const z = 0.62 + 0.5 * Math.sin(t * 0.42); // 0.12 … 1.12
      store.update({ items: [{ id: 'h', type: 'pole', kind: 'pair', re: -z * wn, q: wn * wn * (1 - z * z) }] });
      raf = requestAnimationFrame(step);
    };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [store]);
  return (
    <div className="grid grid-cols-2 gap-2 rounded-2xl border border-ink/[0.08] bg-bg-panel p-2">
      <SPlane store={store} height={250} interactive={false} compact />
      <ResponsePlot store={store} height={250} compact playhead={false} />
    </div>
  );
}

const MIDSEM = [
  { l: 'bd-practice', t: 'midsem-bd', label: 'Reduce feedback diagrams', d: 'A routine that works on every diagram.' },
  { l: 'find-the-time', t: 'midsem-time', label: 'Find the time', d: 'From the diagram to rise, peak and settling times.' },
  { l: 'rlc-impedance', t: 'midsem-rlc', label: 'Model RLC circuits', d: 'Impedances and the voltage divider.' },
];

export function Home() {
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = 'Classical Control Systems | CALMA'; }, []);
  const started = LESSONS.some((l) => prog.lessons[l.id]);
  const firstOpen = LESSONS.find((l) => !prog.lessons[l.id]) ?? LESSONS[0];
  return (
    <div>
      <CourseHero lines={['See the poles.', 'Feel the response.']}
        text="Classical control from Laplace transforms to root locus. Drag a pole and watch the step response follow."
        action={{ href: `#l-${firstOpen.id}`, label: started ? 'Continue the lessons' : 'Start the lessons' }}
        second={{ href: '#sim', label: 'Open the simulator' }}
        stats={{ done: LESSONS.filter((l) => prog.lessons[l.id]).length, total: LESSONS.length, solved: PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length, problems: PROBLEMS.length }}
        picture={<HeroAnim />}
        caption="Damping ratio ζ sweeping from 0.12 to 1.12 at ωn = 3. The poles circle the origin, meet on the real axis and split." />

      <section className="mx-auto max-w-[1000px] px-5 pt-16 max-[860px]:pt-10 sm:px-8 sm:pt-20">
        <h2 className="font-serif text-[2.1rem] leading-tight text-ink">Midsem prep</h2>
        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-ink-dim">The three kinds of question that came up most. Each has a lesson and a practice set with step-by-step solutions.</p>
        <ul className="phone-cards mt-5 border-t border-ink/[0.12]">
          {MIDSEM.map((x) => {
            const ps = PROBLEMS.filter((p) => p.topic === x.t);
            return (
              <li key={x.l} className="phone-card flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-b border-ink/[0.12] py-4">
                <div><h3 className="text-[1.05rem] font-semibold text-ink">{x.label}</h3><p className="text-[14.5px] text-ink-dim">{x.d}</p></div>
                <div className="phone-pills flex gap-6 text-[14.5px] text-brand-deep">
                  <a href={`#l-${x.l}`} className="py-1.5 underline-offset-4 hover:underline">Lesson</a>
                  <a href={`#lab-${x.t}`} className="py-1.5 underline-offset-4 hover:underline">Practice <span className="tabular-nums text-ink-mute">{ps.filter((p) => prog.problems[p.id] === 'correct').length}/{ps.length}</span></a>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <Roadmap />
    </div>
  );
}
