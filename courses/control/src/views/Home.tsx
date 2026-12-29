import { useEffect, useMemo } from 'react';
import { LESSONS, PARTS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { createSimStore } from '../store/sim';
import { SPlane } from '../components/SPlane';
import { ResponsePlot } from '../components/ResponsePlot';
import { PROBLEMS } from '../lab/problems';
import { CHALLENGES } from '../lab/challenges';
import { Icon } from '../components/ui';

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
    <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.08] bg-bg-panel/80 p-2 shadow-glow backdrop-blur">
      <SPlane store={store} height={250} interactive={false} compact />
      <ResponsePlot store={store} height={250} compact playhead={false} />
    </div>
  );
}

export function Home() {
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = 'Classical Control Systems · CALM'; }, []);
  const doneLessons = LESSONS.filter((l) => prog.lessons[l.id]).length;
  const solved = Object.values(prog.problems).filter((v) => v === 'correct').length;
  const chDone = Object.keys(prog.challenges).length;
  const firstOpen = LESSONS.find((l) => !prog.lessons[l.id]) ?? LESSONS[0];
  const midsem = PROBLEMS.filter((p) => p.topic.startsWith('midsem'));
  const midsemSolved = midsem.filter((p) => prog.problems[p.id] === 'correct').length;
  return (
    <div>
      <section className="backdrop-grid relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(88,196,221,0.10),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(240,198,116,0.07),transparent_50%)]" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 lg:grid-cols-[1fr_1.05fr] lg:py-20">
          <div>
            <div className="reveal text-[12px] font-semibold uppercase tracking-[0.18em] text-cy">Classical Control Systems</div>
            <h1 className="reveal mt-4 font-serif text-[3.2rem] leading-[1.04] text-ink sm:text-[3.8rem]" style={{ animationDelay: '80ms' }}>
              See the poles.<br /><span className="text-au glow-text">Feel the response.</span>
            </h1>
            <p className="reveal mt-5 max-w-xl text-[1.06rem] leading-relaxed text-ink-dim" style={{ animationDelay: '160ms' }}>
              An animated companion to your lecture notes — from Laplace transforms to root locus. Every curve is computed live: drag a pole and the step response, the specs and a mass–spring–damper all move with it.
            </p>
            <div className="reveal mt-7 flex flex-wrap gap-2.5" style={{ animationDelay: '240ms' }}>
              <a href={`#l-${firstOpen.id}`} className="inline-flex items-center gap-2 rounded-lg border border-au/60 bg-au/15 px-4 py-2.5 text-[14px] font-semibold text-au shadow-[0_0_24px_-8px_rgba(240,198,116,0.8)] hover:bg-au/25">{doneLessons ? 'Continue the lessons' : 'Start the lessons'}{Icon.next}</a>
              <a href="#sim" className="inline-flex items-center gap-2 rounded-lg border border-cy/50 bg-cy/10 px-4 py-2.5 text-[14px] font-semibold text-cy hover:bg-cy/20">{Icon.sim}Open the simulator</a>
              <a href="#lab" className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-2.5 text-[14px] font-semibold text-ink hover:bg-white/5">Mastery Lab</a>
            </div>
            <div className="reveal mt-7 flex flex-wrap gap-5 font-mono text-[12px] text-ink-mute" style={{ animationDelay: '300ms' }}>
              <span><span className="text-ink">{doneLessons}</span>/{LESSONS.length} lessons</span>
              <span><span className="text-ink">{solved}</span>/{PROBLEMS.length} problems</span>
              <span><span className="text-ink">{chDone}</span>/{CHALLENGES.length} challenges</span>
            </div>
          </div>
          <div className="reveal" style={{ animationDelay: '200ms' }}>
            <HeroAnim />
            <p className="mt-2 text-center text-[12px] text-ink-mute">ζ sweeping from 0.12 to 1.12 at ωn = 3: the poles circle the origin, meet on the real axis and split.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pt-12">
        <div className="rounded-2xl border border-au/30 bg-gradient-to-r from-au/[0.08] via-transparent to-cy/[0.05] p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-au">Midsem prep</div>
              <h2 className="mt-1 font-serif text-[1.7rem] leading-tight text-ink">Feedback diagrams, finding the time, RLC circuits</h2>
            </div>
            <span className="font-mono text-[12px] text-ink-mute">{midsemSolved}/{midsem.length} solved</span>
          </div>
          <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-ink-dim">The three kinds of question that came up most: reduce a feedback diagram, use it to find the rise, peak and settling times, and model an RLC circuit. Each has a lesson that works the method from the ground up and a practice set with step-by-step solutions you can open one step at a time.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {[
              { l: 'bd-practice', t: 'midsem-bd', label: 'Reduce feedback diagrams', d: 'A routine for every diagram, eight worked reductions.' },
              { l: 'find-the-time', t: 'midsem-time', label: 'Find the time', d: 'Diagram → T(s) → ζ, ωn → tr, tp, %OS, ts and c(t).' },
              { l: 'rlc-impedance', t: 'midsem-rlc', label: 'Model RLC circuits', d: 'Impedances R, Ls, 1/(Cs) and the voltage divider.' },
            ].map((x) => (
              <div key={x.l} className="rounded-xl border border-white/[0.08] bg-bg/60 p-4">
                <div className="text-[15px] font-semibold text-ink">{x.label}</div>
                <p className="mt-1 text-[12.5px] leading-snug text-ink-mute">{x.d}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
                  <a href={`#l-${x.l}`} className="text-au hover:underline">Lesson →</a>
                  <a href={`#lab-${x.t}`} className="text-cy hover:underline">Practice ({PROBLEMS.filter((p) => p.topic === x.t).length}) →</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="course" className="mx-auto max-w-[1240px] px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-[2rem] text-ink">The course</h2>
            <p className="mt-1 text-ink-dim">{LESSONS.length} lessons in {PARTS.length} parts, in the order of your notes — starting with the foundations they take for granted.</p>
          </div>
          <div className="w-56">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-mi transition-all" style={{ width: `${(doneLessons / LESSONS.length) * 100}%` }} /></div>
            <div className="mt-1 text-right text-[11.5px] text-ink-mute">{doneLessons} of {LESSONS.length} complete</div>
          </div>
        </div>
        <div className="mt-8 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PARTS.map((pt) => {
            const ls = LESSONS.filter((l) => l.part === pt.n);
            return (
              <div key={pt.n} className="rounded-2xl border border-white/[0.08] bg-bg-panel p-5">
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-[1.6rem] text-au">{pt.n}</span>
                  <h3 className="text-[1.05rem] font-semibold text-ink">{pt.title}</h3>
                </div>
                <p className="mt-1 text-[13px] text-ink-mute">{pt.blurb}</p>
                <ol className="mt-4 space-y-1">
                  {ls.map((l) => (
                    <li key={l.id}>
                      <a href={`#l-${l.id}`} className="group flex items-start gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]">
                        <span className={`mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${prog.lessons[l.id] ? 'border-mi bg-mi/20 text-mi' : 'border-white/20 text-transparent'}`}>{Icon.check}</span>
                        <span>
                          <span className="block text-[13.5px] leading-snug text-ink group-hover:text-au">{l.title}</span>
                          <span className="block text-[12px] leading-snug text-ink-mute">{l.short}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-bg-panel/40">
        <div className="mx-auto grid max-w-[1240px] gap-4 px-5 py-14 md:grid-cols-3">
          {[
            { t: 'Real math, nothing faked', d: 'Responses come from closed-form solutions for first and second order and fourth-order Runge–Kutta for everything else. Root loci, Routh tables, partial fractions and Mason’s formula are all computed, not drawn.', c: 'text-au' },
            { t: 'Grounded in your notes', d: 'Every lesson follows the lecture notes — Laplace and models, block diagrams and signal flow, time response, stability, steady-state error, root locus and compensation — with the same worked examples.', c: 'text-cy' },
            { t: 'Practise until it sticks', d: `${PROBLEMS.length} problems from the notes' examples and midsem-style questions — numbers or whole expressions, checked instantly, with step-by-step solutions — plus ${CHALLENGES.length} sandbox challenges that check your pole placement live, and a video list after every lesson.`, c: 'text-mi' },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl border border-white/[0.08] bg-bg p-5">
              <div className={`text-[15px] font-semibold ${x.c}`}>{x.t}</div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-dim">{x.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
