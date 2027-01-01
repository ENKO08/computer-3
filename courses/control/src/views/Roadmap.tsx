// Hands this course's lessons, practice topics and exam notes to the course map shared by all CALMA courses.
import { LESSONS, PARTS } from '../lessons';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { PROBLEMS, TOPICS } from '../lab/problems';
import { CHALLENGES } from '../lab/challenges';
import { Inline } from '../components/Rich';
import { CourseMap } from '../components/CourseMap';

const LOOP = [
  { t: 'Read', d: 'Start with “In plain words” and the “Know this first” links, then the lesson itself.' },
  { t: 'Simulate', d: 'Drag the poles and zeros in the live figures, or load the example into the simulator.' },
  { t: 'Work', d: 'Try each example from your notes on paper before you read its solution.' },
  { t: 'Watch', d: 'One or two short videos explain the same idea another way.' },
  { t: 'Mark done', d: 'Tick the lesson complete so the roadmap shows what is next.' },
  { t: 'Practise', d: 'Solve the topic’s Mastery Lab problems, then try a sandbox challenge.' },
];

const EXAM = 'Classical control papers ask you to **model a system** as a transfer function, **reduce a block diagram** or use Mason’s rule, find the **time-response specifications** (rise, peak and settling time, percentage overshoot) from ζ and ωn, **test stability** with the Routh–Hurwitz criterion, find **steady-state errors** from the system type and error constants, and **sketch a root locus**. Show each reduction step, quote the formula before you use it, and keep track of signs.';

export function Roadmap() {
  const prog = useStore(progress, (p) => p);
  const countIn = (t: string) => PROBLEMS.filter((p) => p.topic === t).length;
  const solvedIn = (t: string) => PROBLEMS.filter((p) => p.topic === t && prog.problems[p.id] === 'correct').length;
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const core = TOPICS.filter((t) => !t.midsem && countIn(t.id) > 0);
  const weakest = core.reduce((a, b) => (solvedIn(b.id) / countIn(b.id) < solvedIn(a.id) / countIn(a.id) ? b : a));
  return (
    <CourseMap
      nextId={LESSONS.find((l) => !prog.lessons[l.id])?.id}
      stages={PARTS.map((pt) => {
        const ls = LESSONS.filter((l) => l.part === pt.n);
        return {
          title: pt.title, blurb: <>{pt.blurb}.</>,
          lessons: ls.map((l) => ({ id: l.id, title: l.title, short: <Inline text={l.short} />, minutes: l.minutes, done: !!prog.lessons[l.id] })),
          practise: core.filter((t) => t.lessons.some((id) => ls.some((l) => l.id === id))).map((t) => ({ href: `#lab-${t.id}`, label: t.label, solved: solvedIn(t.id), total: countIn(t.id) })),
        };
      })}
      exam={<Inline text={EXAM} />}
      examLinks={[
        { href: '#lab', title: 'Mixed practice', text: `${solved} of ${PROBLEMS.length} problems solved` },
        ...(solved ? [{ href: `#lab-${weakest.id}`, title: 'Your weakest topic', text: `${weakest.label}: ${solvedIn(weakest.id)} of ${countIn(weakest.id)} solved` }] : []),
        { href: '#challenges', title: 'Sandbox challenges', text: `${CHALLENGES.length} design goals to meet by dragging poles and zeros` },
      ]}
      steps={LOOP}
      about={<>
        <p>Every lesson follows the lecture notes, with the same worked examples: Laplace and models, block diagrams and signal flow, time response, stability, steady-state error, root locus and compensation.</p>
        <p>Nothing is drawn by hand. Responses come from closed-form solutions for first and second order and fourth-order Runge–Kutta for everything else. Root loci, Routh tables, partial fractions and Mason’s formula are all computed.</p>
      </>}
    />
  );
}
