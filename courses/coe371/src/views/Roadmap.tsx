// The study roadmap on the course home: how to work through a lesson, then the route through the
// five parts with a practice checkpoint after each, then exam readiness. Same layout as the other
// CALMA courses, in this course's purple accent.
import type { ReactNode } from 'react';
import { LESSONS, PARTS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { PROBLEMS } from '../lab/problems';
import { TOPICS } from '../lab/topics';
import { Inline } from '../components/Rich';
import { Icon } from '../components/ui';

const svg = (d: ReactNode) => <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const I = {
  read: svg(<><path d="M2 3.5h4.5A1.5 1.5 0 0 1 8 5v8a1.5 1.5 0 0 0-1.5-1.5H2z" /><path d="M14 3.5H9.5A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5H14z" /></>),
  sim: svg(<><path d="M2 12c2.5 0 3-8 6-8s3.5 8 6 8" /><circle cx="8" cy="4" r="1.3" /></>),
  pen: svg(<><path d="M10.5 2.5l3 3L6 13H3v-3z" /><path d="M9 4l3 3" /></>),
  quiz: svg(<><circle cx="8" cy="8" r="6" /><path d="M6.3 6.2a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1v.4" /><circle cx="8" cy="11.6" r=".4" fill="currentColor" /></>),
  video: svg(<><rect x="1.8" y="3.5" width="12.4" height="9" rx="2" /><path d="M7 6.2v3.6L10 8z" fill="currentColor" /></>),
  target: svg(<><circle cx="8" cy="8" r="6" /><circle cx="8" cy="8" r="3" /><circle cx="8" cy="8" r=".6" fill="currentColor" /></>),
  flag: svg(<><path d="M3.5 14V2.5" /><path d="M3.5 3h8l-1.8 2.8 1.8 2.7h-8" /></>),
};

const LOOP = [
  { icon: I.read, t: 'Read', d: 'Start with “In plain words”, then the key ideas and the Sedra & Smith sections named at the top.' },
  { icon: I.sim, t: 'Simulate', d: 'Move the simulator’s sliders. Predict what will change first, then check.' },
  { icon: I.pen, t: 'Work', d: 'Try the worked example on paper before you open each step of its solution.' },
  { icon: I.quiz, t: 'Check', d: 'Answer the five quick questions under “Check yourself”.' },
  { icon: I.video, t: 'Watch', d: 'One or two short videos explain the same idea another way.' },
  { icon: I.target, t: 'Practise', d: 'Solve the lesson’s Mastery Lab problems, with hints and step-by-step solutions.' },
];

const EXAM = 'COE 371 papers ask you to **analyse op-amp circuits** (closed-loop gain with finite A, bandwidth, slew rate and offsets), **solve diode circuits** with the right model, find the **DC operating point and small-signal gain** of MOSFET and BJT amplifiers, estimate the **high-frequency response** with the Miller effect, and work out the **CMOS inverter’s** switching threshold, noise margins, delay and power. Draw the circuit, state the model you use, and carry the units.';

export function Roadmap() {
  const prog = useStore(progress, (p) => p);
  const done = (id: string) => !!prog.lessons[id];
  const doneLessons = LESSONS.filter((l) => done(l.id)).length;
  const nextUp = LESSONS.find((l) => !done(l.id));
  const countIn = (t: string) => PROBLEMS.filter((p) => p.topic === t).length;
  const solvedIn = (t: string) => PROBLEMS.filter((p) => p.topic === t && prog.problems[p.id] === 'correct').length;
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const tried = TOPICS.filter((t) => countIn(t.id) > 0);
  const weakest = tried.length ? tried.reduce((a, b) => (solvedIn(b.id) / countIn(b.id) < solvedIn(a.id) / countIn(a.id) ? b : a)) : null;

  return (
    <>
      <section className="mx-auto max-w-[1240px] px-5 pt-14">
        <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ac">How to study</div>
        <h2 className="mt-1 font-serif text-[2rem] text-ink">Every lesson, the same six steps</h2>
        <p className="mt-1 max-w-3xl text-ink-dim">Each lesson page is laid out in this order, so you always know what comes next. Follows the chapters and notation of Sedra &amp; Smith’s <i>Microelectronic Circuits</i>.</p>
        <ol className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {LOOP.map((s, i) => (
            <li key={s.t} className="reveal relative rounded-2xl border border-white/[0.08] bg-bg-panel p-4" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-ac/50 bg-ac/10 font-mono text-[12px] text-ac">{i + 1}</span>
                <span className="text-ac">{s.icon}</span>
                <span className="text-[15px] font-semibold text-ink">{s.t}</span>
              </div>
              <p className="mt-2 text-[12.8px] leading-relaxed text-ink-dim">{s.d}</p>
              {i < LOOP.length - 1 && <span className="absolute -right-2.5 top-1/2 hidden h-px w-3 bg-ac/40 lg:block" />}
            </li>
          ))}
        </ol>
      </section>

      <section id="course" className="mx-auto max-w-[1240px] scroll-mt-16 px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ac">Study roadmap</div>
            <h2 className="mt-1 font-serif text-[2rem] text-ink">Your route through the course</h2>
            <p className="mt-1 max-w-3xl text-ink-dim">{LESSONS.length} lessons in {PARTS.length} stages, in Sedra &amp; Smith’s chapter order. Work through them in order: each stage ends with a practice checkpoint before you move on.</p>
          </div>
          <div className="w-60">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-ac transition-all" style={{ width: `${(doneLessons / LESSONS.length) * 100}%` }} /></div>
            <div className="mt-1 text-right text-[11.5px] text-ink-mute">{doneLessons} of {LESSONS.length} lessons complete</div>
          </div>
        </div>

        <div className="relative mt-9">
          <div className="absolute bottom-6 left-[19px] top-2 w-px bg-gradient-to-b from-ac/60 via-ac/25 to-transparent" />
          {PARTS.map((pt, si) => {
            const ls = LESSONS.filter((l) => l.part === pt.n);
            const d = ls.filter((l) => done(l.id)).length;
            const mins = ls.reduce((a, l) => a + l.minutes, 0);
            const topics = TOPICS.filter((t) => t.lessons.some((id) => ls.some((l) => l.id === id)));
            const complete = d === ls.length;
            return (
              <div key={pt.n} className="relative mb-8 pl-14">
                <span className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border font-serif text-[1.15rem] ${complete ? 'border-mi/70 bg-mi/15 text-mi' : 'border-ac/60 bg-bg text-ac shadow-[0_0_18px_-6px_#C297FF]'}`}>{complete ? Icon.check : si + 1}</span>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-[1.15rem] font-semibold text-ink">Stage {si + 1} · {pt.title}</h3>
                  <span className="font-mono text-[11.5px] text-ink-mute">{d}/{ls.length} lessons · about {mins} min</span>
                </div>
                <p className="mt-1 max-w-3xl text-[13.5px] text-ink-dim">{pt.blurb}</p>
                <ol className="mt-3 grid gap-2 md:grid-cols-2">
                  {ls.map((l) => {
                    const isNext = nextUp?.id === l.id;
                    const n = LESSONS.indexOf(l) + 1;
                    return (
                      <li key={l.id}>
                        <a href={`#l-${l.id}`} className={`group flex h-full items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors ${isNext ? 'border-ac/55 bg-ac/[0.07]' : 'border-white/[0.07] bg-bg-panel hover:border-white/20'}`}>
                          <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10.5px] ${done(l.id) ? 'border-mi bg-mi/20 text-mi' : isNext ? 'border-ac text-ac' : 'border-white/20 text-ink-mute'}`}>{done(l.id) ? Icon.check : n}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-medium leading-snug text-ink group-hover:text-ac">{l.nav}</span>
                              {isNext && <span className="rounded bg-ac/15 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-ac">Next up</span>}
                            </span>
                            <span className="mt-0.5 block text-[12.3px] leading-snug text-ink-mute"><Inline text={l.short} /></span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-ink-mute">{l.minutes}′</span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
                {topics.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-ac/30 bg-ac/[0.03] px-3 py-2.5 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ac">{I.flag}Checkpoint</span>
                    <span className="text-ink-dim">Before {si + 2 <= PARTS.length ? `stage ${si + 2}` : 'exam prep'}, practise:</span>
                    {topics.map((t) => (
                      <a key={t.id} href={`#lab-${t.id}`} className="rounded-full border border-white/[0.12] px-2.5 py-0.5 text-[12.5px] text-ink hover:border-ac/50 hover:text-ac">
                        {t.label} <span className="font-mono text-[11px] text-ink-mute">{solvedIn(t.id)}/{countIn(t.id)}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="relative pl-14">
            <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-au/60 bg-bg text-au shadow-[0_0_18px_-6px_rgba(240,198,116,0.9)]">{I.flag}</span>
            <h3 className="text-[1.15rem] font-semibold text-ink">Final stage · Exam readiness</h3>
            <p className="mt-1 max-w-3xl text-[13.5px] text-ink-dim"><Inline text={EXAM} /></p>
            <div className="mt-3 grid gap-2.5 md:grid-cols-3">
              <a href="#lab" className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-ac/40">
                <div className="text-[13.5px] font-semibold text-ink">Mixed practice</div>
                <div className="mt-0.5 text-[12.5px] text-ink-dim">All {PROBLEMS.length} Mastery Lab problems; {solved} solved so far.</div>
              </a>
              {weakest && (
                <a href={`#lab-${weakest.id}`} className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-ac/40">
                  <div className="text-[13.5px] font-semibold text-ink">Your weakest topic</div>
                  <div className="mt-0.5 text-[12.5px] text-ink-dim">{weakest.label}: {solvedIn(weakest.id)} of {countIn(weakest.id)} solved. Go back to its lessons, then try again.</div>
                </a>
              )}
              <a href="#sims" className="rounded-xl border border-white/[0.08] bg-bg-panel p-3.5 hover:border-ac/40">
                <div className="text-[13.5px] font-semibold text-ink">Replay the simulators</div>
                <div className="mt-0.5 text-[12.5px] text-ink-dim">All eighteen simulators on one page, for a quick revision run the night before.</div>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
