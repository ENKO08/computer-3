import { useEffect, useRef } from 'react';
import { LESSONS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { PROBLEMS } from '../lab/problems';
import { Icon } from '../components/ui';
import { COURSE } from '../course';
import { Roadmap } from './Roadmap';
import { drawXS, plot, lin, mosId, MOS } from '../legacy/engine';

/** Hero: the MOSFET cross-section and its output curve, with v_DS sweeping so the channel pinches off. */
function HeroAnim() {
  const xs = useRef<SVGSVGElement>(null);
  const iv = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const VGS = 1.0, Vt = MOS.Vt0, kn = MOS.kp * 10, lam = 0.08;
    const curves = [0.8, 1.0, 1.2].map((vg) => ({ vg, pts: lin(0, 1.8, 90).map((v) => [v, mosId(vg, v, Vt, kn, lam) * 1e3] as [number, number]) }));
    const ymax = mosId(1.2, 1.8, Vt, kn, lam) * 1.12e3;
    const edge = lin(0, 0.75, 40).map((vov) => [vov, 0.5 * kn * vov * vov * (1 + lam * vov) * 1e3] as [number, number]);
    const frame = (vds: number) => {
      if (!xs.current || !iv.current) return;
      drawXS(xs.current, VGS, vds, Vt, kn, lam);
      const id = mosId(VGS, vds, Vt, kn, lam) * 1e3;
      plot(iv.current, {
        xr: [0, 1.8], yr: [0, ymax], h: 200,
        xl: 'v<tspan font-size="9" dy="3">DS</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (mA)</tspan>',
        series: [
          { pts: edge, c: 'var(--mute)', w: 1.2, dash: '4 4', label: 'pinch-off', at: 0.62 },
          ...curves.map((c) => ({ pts: c.pts, c: c.vg === VGS ? 'var(--metal)' : 'rgba(88,196,221,0.35)', w: c.vg === VGS ? 2.4 : 1.4, label: `v<tspan font-size="9" dy="3">GS</tspan><tspan dy="-3"> = ${c.vg.toFixed(1)} V</tspan>` })),
        ],
        pts: [{ x: vds, y: id, c: 'var(--gold)', r: 6 }],
      });
    };
    let raf = 0, last = -1;
    const t0 = performance.now();
    const step = (now: number) => {
      // rAF timestamps can be slightly earlier than t0, so clamp: a negative phase would give NaN below
      const t = Math.max(0, (now - t0) / 1000);
      if (t - last > 1 / 30) {
        last = t;
        const ph = (t / 9) % 1; // 9 s: 0 → 1.6 V and back
        frame(0.02 + 1.58 * (ph < 0.5 ? ph * 2 : 2 - ph * 2) ** 1.15);
      }
      raf = requestAnimationFrame(step);
    };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    frame(0.9);
    if (!reduce) raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="legacy-vars rounded-2xl border border-white/[0.08] bg-bg-panel/80 p-3 shadow-glow backdrop-blur" style={{ ['--bg' as string]: '#141820' }}>
      <div className="rounded-xl border border-white/[0.06] bg-[#0f1a22] p-2" style={{ ['--bg' as string]: '#0f1a22' }}>
        <svg ref={xs} id="hero-xs" viewBox="0 0 640 250" className="block w-full" role="img" aria-label="Cross-section of an n-channel MOSFET: the channel thins towards the drain and pinches off" />
      </div>
      <svg ref={iv} id="hero-iv" height="200" className="mt-2 block w-full" role="img" aria-label="Output characteristic: drain current against drain voltage, with the operating point moving along it" />
    </div>
  );
}

export function Home() {
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = COURSE.homeTitle; }, []);
  const doneLessons = LESSONS.filter((l) => prog.lessons[l.id]).length;
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const quizzes = LESSONS.filter((l) => prog.quiz[l.id]).length;
  const firstOpen = LESSONS.find((l) => !prog.lessons[l.id]) ?? LESSONS[0];
  return (
    <div>
      <section className="backdrop-grid relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(194,151,255,0.10),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(240,198,116,0.07),transparent_50%)]" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 lg:grid-cols-[1fr_1.05fr] lg:py-20">
          <div>
            <div className="reveal text-[12px] font-semibold uppercase tracking-[0.18em] text-ac">{COURSE.standalone ? 'COE371 · Linear Electronics' : 'Linear Electronics'}</div>
            <h1 className="reveal mt-4 font-serif text-[3.2rem] leading-[1.04] text-ink sm:text-[3.8rem]" style={{ animationDelay: '80ms' }}>
              See the channel.<br /><span className="text-au glow-text">Feel the gain.</span>
            </h1>
            <p className="reveal mt-5 max-w-xl text-[1.06rem] leading-relaxed text-ink-dim" style={{ animationDelay: '160ms' }}>
              An interactive companion to Sedra &amp; Smith, from op amps and pn junctions to MOSFETs, amplifiers and CMOS logic. Every curve is computed live: move a slider and the cross-section, the characteristics and the numbers all follow.
            </p>
            <div className="reveal mt-7 flex flex-wrap gap-2.5" style={{ animationDelay: '240ms' }}>
              <a href={`#l-${firstOpen.id}`} className="inline-flex items-center gap-2 rounded-lg border border-au/60 bg-au/15 px-4 py-2.5 text-[14px] font-semibold text-au shadow-[0_0_24px_-8px_rgba(240,198,116,0.8)] hover:bg-au/25">{doneLessons ? 'Continue the lessons' : 'Start the lessons'}{Icon.next}</a>
              <a href="#sims" className="inline-flex items-center gap-2 rounded-lg border border-ac/50 bg-ac/10 px-4 py-2.5 text-[14px] font-semibold text-ac hover:bg-ac/20">{Icon.sim}Open the simulators</a>
              <a href="#lab" className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-2.5 text-[14px] font-semibold text-ink hover:bg-white/5">Mastery Lab</a>
            </div>
            <div className="reveal mt-7 flex flex-wrap gap-5 font-mono text-[12px] text-ink-mute" style={{ animationDelay: '300ms' }}>
              <span><span className="text-ink">{doneLessons}</span>/{LESSONS.length} lessons</span>
              <span><span className="text-ink">{quizzes}</span>/{LESSONS.length} quizzes</span>
              <span><span className="text-ink">{solved}</span>/{PROBLEMS.length} problems</span>
            </div>
          </div>
          <div className="reveal" style={{ animationDelay: '200ms' }}>
            <HeroAnim />
            <p className="mt-2 text-center text-[12px] text-ink-mute">An NMOS at v<sub>GS</sub> = 1 V with v<sub>DS</sub> sweeping: the channel thins towards the drain, pinches off at v<sub>DS</sub> = V<sub>OV</sub>, and the current levels off.</p>
          </div>
        </div>
      </section>

      <Roadmap />

      <section className="border-t border-white/[0.06] bg-bg-panel/40">
        <div className="mx-auto grid max-w-[1240px] gap-4 px-5 py-14 md:grid-cols-3">
          {[
            { t: 'Real device equations', d: 'Nothing is drawn by hand: the curves come from the device models in the lessons, from the square law and Ebers–Moll to short-channel and subthreshold models, solved live in your browser.', c: 'text-au' },
            { t: 'Follows Sedra & Smith', d: 'The lessons use the textbook’s chapter order and notation, so you can read them side by side. Each one ends with a “Beyond the course” section for going deeper.', c: 'text-ac' },
            { t: 'Practise until it sticks', d: `Five quick questions after every lesson, ${PROBLEMS.length} problems in the Mastery Lab with step-by-step solutions, and a short list of videos after each lesson.`, c: 'text-mi' },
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
