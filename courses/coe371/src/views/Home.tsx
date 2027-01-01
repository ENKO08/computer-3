import { useEffect, useRef } from 'react';
import { LESSONS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { PROBLEMS } from '../lab/problems';
import { CourseHero } from '../components/CourseHero';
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
          ...curves.map((c) => ({ pts: c.pts, c: c.vg === VGS ? 'var(--metal)' : 'rgb(var(--t-blue) / 0.75)', w: c.vg === VGS ? 2.4 : 1.4, label: `v<tspan font-size="9" dy="3">GS</tspan><tspan dy="-3"> = ${c.vg.toFixed(1)} V</tspan>` })),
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
    <div className="legacy-vars rounded-2xl border border-ink/[0.08] bg-bg-panel p-3" style={{ ['--bg' as string]: 'rgb(var(--t-panel))' }}>
      <div className="rounded-xl border border-ink/[0.06] bg-bg-well p-2" style={{ ['--bg' as string]: 'rgb(var(--t-well))' }}>
        <svg ref={xs} id="hero-xs" viewBox="0 0 640 250" className="block w-full" role="img" aria-label="Cross-section of an n-channel MOSFET: the channel thins towards the drain and pinches off" />
      </div>
      <svg ref={iv} id="hero-iv" height="200" className="mt-2 block w-full" role="img" aria-label="Output characteristic: drain current against drain voltage, with the operating point moving along it" />
    </div>
  );
}

export function Home() {
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = COURSE.homeTitle; }, []);
  const started = LESSONS.some((l) => prog.lessons[l.id]);
  const firstOpen = LESSONS.find((l) => !prog.lessons[l.id]) ?? LESSONS[0];
  return (
    <div>
      <CourseHero lines={['See the channel.', 'Feel the gain.']}
        text="Linear Electronics from op amps to CMOS logic. Move a slider and the device, its curves and the numbers all follow."
        action={{ href: `#l-${firstOpen.id}`, label: started ? 'Continue the lessons' : 'Start the lessons' }}
        second={{ href: '#sims', label: 'Open the simulators' }}
        stats={{ done: LESSONS.filter((l) => prog.lessons[l.id]).length, total: LESSONS.length, solved: PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length, problems: PROBLEMS.length }}
        picture={<HeroAnim />}
        caption={<>An NMOS at v<sub>GS</sub> = 1 V with v<sub>DS</sub> sweeping. The channel pinches off at v<sub>DS</sub> = V<sub>OV</sub> and the current levels off.</>} />
      <Roadmap />
    </div>
  );
}
