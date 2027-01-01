// Hands this course's lessons, practice topics and exam notes to the course map shared by all CALMA courses.
import { LESSONS, PARTS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { PROBLEMS } from '../lab/problems';
import { TOPICS } from '../lab/topics';
import { Inline } from '../components/Rich';
import { CourseMap } from '../components/CourseMap';

const LOOP = [
  { t: 'Read', d: 'Start with “In plain words”, then the key ideas and the Sedra & Smith sections named at the top.' },
  { t: 'Simulate', d: 'Move the simulator’s sliders. Predict what will change first, then check.' },
  { t: 'Work', d: 'Try the worked example on paper before you open each step of its solution.' },
  { t: 'Check', d: 'Answer the five quick questions under “Check yourself”.' },
  { t: 'Watch', d: 'One or two short videos explain the same idea another way.' },
  { t: 'Practise', d: 'Solve the lesson’s Mastery Lab problems, with hints and step-by-step solutions.' },
];

const EXAM = 'COE 371 papers ask you to **analyse op-amp circuits** (closed-loop gain with finite A, bandwidth, slew rate and offsets), **solve diode circuits** with the right model, find the **DC operating point and small-signal gain** of MOSFET and BJT amplifiers, estimate the **high-frequency response** with the Miller effect, and work out the **CMOS inverter’s** switching threshold, noise margins, delay and power. Draw the circuit, state the model you use, and carry the units.';

export function Roadmap() {
  const prog = useStore(progress, (p) => p);
  const countIn = (t: string) => PROBLEMS.filter((p) => p.topic === t).length;
  const solvedIn = (t: string) => PROBLEMS.filter((p) => p.topic === t && prog.problems[p.id] === 'correct').length;
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const core = TOPICS.filter((t) => countIn(t.id) > 0);
  const weakest = core.reduce((a, b) => (solvedIn(b.id) / countIn(b.id) < solvedIn(a.id) / countIn(a.id) ? b : a));
  return (
    <CourseMap
      nextId={LESSONS.find((l) => !prog.lessons[l.id])?.id}
      stages={PARTS.map((pt) => {
        const ls = LESSONS.filter((l) => l.part === pt.n);
        return {
          title: pt.title, blurb: <>{pt.blurb}</>,
          lessons: ls.map((l) => ({ id: l.id, title: l.nav, short: <Inline text={l.short} />, minutes: l.minutes, done: !!prog.lessons[l.id] })),
          practise: core.filter((t) => t.lessons.some((id) => ls.some((l) => l.id === id))).map((t) => ({ href: `#lab-${t.id}`, label: t.label, solved: solvedIn(t.id), total: countIn(t.id) })),
        };
      })}
      exam={<Inline text={EXAM} />}
      examLinks={[
        { href: '#lab', title: 'Mixed practice', text: `${solved} of ${PROBLEMS.length} problems solved` },
        ...(solved ? [{ href: `#lab-${weakest.id}`, title: 'Your weakest topic', text: `${weakest.label}: ${solvedIn(weakest.id)} of ${countIn(weakest.id)} solved` }] : []),
        { href: '#sims', title: 'Replay the simulators', text: 'All of them on one page, for a last revision run' },
      ]}
      steps={LOOP}
      about={<>
        <p>The lessons use the chapter order and notation of Sedra &amp; Smith’s <i>Microelectronic Circuits</i>, so you can read them side by side. Each one ends with a “Beyond the course” section for going deeper.</p>
        <p>The curves come from the device models in the lessons, from the square law and Ebers–Moll to short-channel and subthreshold models, solved live in your browser.</p>
      </>}
    />
  );
}
