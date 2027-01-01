// The course home: a short banner, then the course map shared by all CALMA courses.
import { useEffect } from 'react';
import { C } from '../course';
import { useStore } from '../store/createStore';
import { progress } from '../store/progress';
import { Inline } from '../components/Rich';
import { Icon } from '../components/ui';
import { CourseHero } from '../components/CourseHero';
import { CourseMap } from '../components/CourseMap';

export const LOOP = [
  { k: 'read', icon: Icon.read, t: 'Read', d: 'Start with “In plain words”, then the key ideas. Don’t skip the small diagrams.' },
  { k: 'play', icon: Icon.visual, t: 'Play', d: 'Open the interactive visual. Predict what will happen, then step through and check.' },
  { k: 'work', icon: Icon.pen, t: 'Work', d: 'Attempt each part of the worked example on paper before you open its solution.' },
  { k: 'watch', icon: Icon.video, t: 'Watch', d: 'One or two short videos explain the same idea another way.' },
  { k: 'check', icon: Icon.quiz, t: 'Check', d: 'Answer the quick questions. Finishing them marks the lesson complete.' },
  { k: 'practise', icon: Icon.target, t: 'Practise', d: 'Solve Mastery Lab problems, with hints and step-by-step solutions.' },
] as const;

export function Home() {
  const course = C();
  const { lessons: LESSONS, parts: PARTS, problems: PROBLEMS, topics: TOPICS } = course;
  const prog = useStore(progress, (p) => p);
  useEffect(() => { document.title = `${course.name} (${course.code}) | CALMA`; }, [course]);
  const nextUp = LESSONS.find((l) => !prog.lessons[l.id]);
  const started = LESSONS.some((l) => prog.lessons[l.id]);
  const solved = PROBLEMS.filter((p) => prog.problems[p.id] === 'correct').length;
  const solvedIn = (topic: string) => PROBLEMS.filter((p) => p.topic === topic && prog.problems[p.id] === 'correct').length;
  const countIn = (topic: string) => PROBLEMS.filter((p) => p.topic === topic).length;
  const weakest = [...TOPICS].filter((t) => countIn(t.id) > 0).sort((a, b) => solvedIn(a.id) / countIn(a.id) - solvedIn(b.id) / countIn(b.id))[0];
  const hero = course.hero?.();
  return (
    <div>
      <CourseHero lines={course.tagline}
        text={`${course.name} in ${LESSONS.length} lessons with live visuals, and ${PROBLEMS.length} practice problems solved step by step.`}
        action={{ href: `#l-${(nextUp ?? LESSONS[0]).id}`, label: !started ? 'Start lesson 1' : nextUp ? 'Continue the lessons' : 'Review the lessons' }}
        second={{ href: '#lab', label: 'Practise problems' }}
        stats={{ done: LESSONS.filter((l) => prog.lessons[l.id]).length, total: LESSONS.length, solved, problems: PROBLEMS.length }}
        picture={hero} caption={hero && course.heroCaption ? <Inline text={course.heroCaption} /> : undefined} />
      <CourseMap
        nextId={nextUp?.id}
        stages={PARTS.map((pt) => {
          const ls = LESSONS.filter((l) => l.part === pt.n);
          return {
            title: pt.title, blurb: <Inline text={pt.blurb} />,
            lessons: ls.map((l) => ({ id: l.id, title: l.nav, short: <Inline text={l.short} />, minutes: l.minutes, done: !!prog.lessons[l.id] })),
            practise: TOPICS.filter((t) => t.lessons.some((id) => ls.some((l) => l.id === id))).map((t) => ({ href: `#lab-${t.id}`, label: t.label, solved: solvedIn(t.id), total: countIn(t.id) })),
          };
        })}
        exam={<Inline text={course.examNote} />}
        examLinks={[
          { href: '#lab', title: 'Mixed practice', text: `${solved} of ${PROBLEMS.length} problems solved` },
          ...(solved && weakest ? [{ href: `#lab-${weakest.id}`, title: 'Your weakest topic', text: `${weakest.label}: ${solvedIn(weakest.id)} of ${countIn(weakest.id)} solved` }] : []),
          course.extra
            ? { href: course.extra.href, title: course.extra.label, text: <Inline text={course.extra.blurb} /> }
            : { href: '#visuals', title: 'Replay the visuals', text: 'All of them on one page, for a last revision run' },
        ]}
        steps={LOOP}
        about={<>
          <p><Inline text={course.intro} /></p>
          <p>Follows <Inline text={course.follows} />.</p>
          {course.features.map((x) => <p key={x.t}><b className="font-semibold text-ink">{x.t}.</b> <Inline text={x.d} /></p>)}
        </>} />
    </div>
  );
}
