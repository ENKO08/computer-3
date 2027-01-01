import { useEffect, useState } from 'react';
import { C, lessonById } from '../course';
import type { Problem, Field } from '../types';
import { isExprField, isTextField } from '../types';
import { Rich, Inline, RichContext } from '../components/Rich';
import { renderWidget } from '../widgets';
import { Tex } from '../components/Tex';
import { Btn, Icon } from '../components/ui';
import { LabPath, type StepKind } from '../components/LabPath';
import { PlayFrame, type Outcome, type Place } from '../components/PlayFrame';
import { exprToTeX } from '../math/expr';
import { checkField } from '../answers';
import { useStore } from '../store/createStore';
import { progress, markProblem } from '../store/progress';
import { answers } from '../hot';

type Level = 'all' | 'core' | 'stretch' | 'exam';

const kindOf = (p: Problem): StepKind => (p.kind === 'mcq' ? 'concept' : p.fields?.some(isTextField) ? 'trace' : p.fields?.some(isExprField) ? 'expression' : 'number');
const place = (list: Problem[], p: Problem, status: Record<string, string>): Place => {
  const unit = list.filter((x) => x.topic === p.topic), next = list[list.indexOf(p) + 1];
  return { id: p.id, unitId: p.topic, at: unit.indexOf(p) + 1, of: unit.length, done: unit.filter((x) => status[x.id] === 'correct').length, nextId: next?.topic === p.topic ? next.id : undefined };
};

// The filters stay as they were when a student comes back from a problem, and "Continue" follows them.
const chosen: { level: Level; from: string } = { level: 'all', from: 'all' };
const filtered = () => {
  const { problems, topics, sources = [] } = C();
  const match = sources.find((x) => x.label === chosen.from)?.match;
  return topics.flatMap((t) => problems.filter((p) => p.topic === t.id && (chosen.level === 'all' || p.level === chosen.level) && (!match || p.source.includes(match))));
};

export function LabView({ topic }: { topic?: string }) {
  const course = C();
  const { problems: PROBLEMS, topics: TOPICS } = course;
  const status = useStore(progress, (p) => p.problems);
  const [, redraw] = useState(0);
  const pick = (x: Partial<typeof chosen>) => { Object.assign(chosen, x); redraw((n) => n + 1); };
  useEffect(() => { document.title = `Mastery Lab | ${course.short} | CALMA`; }, [course]);
  const list = filtered();
  const levels = (['core', 'stretch', 'exam'] as const).filter((lv) => PROBLEMS.some((p) => p.level === lv));
  const sources = (course.sources ?? []).map((x) => ({ ...x, n: PROBLEMS.filter((p) => p.source.includes(x.match)).length })).filter((x) => x.n);
  const select = 'chunky mt-1 block w-full px-3 py-2 text-[14px] text-ink';
  return (
    <LabPath key={chosen.level + chosen.from} topic={TOPICS.find((t) => t.id === topic)?.id}
      title={<h1 className="font-serif text-[2.2rem] leading-tight text-ink">Mastery Lab</h1>}
      units={TOPICS.map((t) => ({
        id: t.id, label: t.label, lessons: t.lessons.flatMap((id) => { const l = lessonById(id); return l ? [{ href: `#l-${id}`, label: l.nav }] : []; }),
        steps: list.filter((p) => p.topic === t.id).map((p) => ({ id: p.id, title: p.title, kind: kindOf(p), hard: p.level !== 'core', status: status[p.id] })),
      })).filter((u) => u.steps.length > 0)}
      filters={(levels.length > 1 || sources.length > 0) && (
        <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] text-ink-dim lg:grid-cols-1">
          {levels.length > 1 && <label>Level<select className={select} value={chosen.level} onChange={(e) => pick({ level: e.target.value as Level })}>
            <option value="all">All levels</option>
            {levels.map((lv) => <option key={lv} value={lv}>{lv === 'core' ? 'Core' : lv === 'stretch' ? 'Stretch' : 'Exam style'}</option>)}
          </select></label>}
          {sources.length > 0 && <label>Questions from<select className={select} value={chosen.from} onChange={(e) => pick({ from: e.target.value })}>
            <option value="all">Everything</option>
            {sources.map((x) => <option key={x.label} value={x.label}>{x.label} ({x.n})</option>)}
          </select></label>}
        </div>
      )}
      empty={<p className="py-16 text-ink-dim">No problems match both choices. <button type="button" className="font-semibold text-accent underline underline-offset-4" onClick={() => pick({ level: 'all', from: 'all' })}>Show everything</button></p>} />
  );
}

export function ProblemPage({ id }: { id: string }) {
  const course = C();
  const status = useStore(progress, (s) => s.problems);
  const p = course.problems.find((x) => x.id === id);
  useEffect(() => { document.title = p ? `Mastery Lab | ${course.short} | CALMA` : course.name; }, [p, course]);
  if (!p) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Problem not found. <a className="text-accent" href="#lab">Back to the Mastery Lab</a></div>;
  const list = filtered();
  return <RichContext.Provider value={{ widget: renderWidget }}><ProblemCard p={p} place={place(list.includes(p) ? list : course.problems.filter((x) => x.topic === p.topic), p, status)} /></RichContext.Provider>;
}

// ------------------------------------------------------------------------------------------------
function ExprPreview({ typed, vars }: { typed: string; vars: string[] }) {
  if (!typed.trim()) return null;
  const tex = exprToTeX(typed, vars);
  return (
    <div className="mt-1 min-h-[1.6em] overflow-x-auto text-[13.5px] text-ink-dim">
      {tex ? <span className="flex items-center gap-2"><span className="text-[12.5px] text-ink-mute">reads as</span><Tex>{tex}</Tex></span>
        : <span className="text-[12px] text-au">Can’t read that yet. Use {vars.slice(0, 6).join(', ')}, numbers, + − * / ^ and brackets.</span>}
    </div>
  );
}

function ProblemCard({ p, place }: { p: Problem; place: Place }) {
  const [vals, setValsRaw] = useState<string[]>(() => answers[p.id] ?? (p.fields ?? []).map(() => ''));
  const setVals = (v: string[]) => { answers[p.id] = v; setValsRaw(v); };
  const [res, setRes] = useState<(boolean | null)[] | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [marked, setMarked] = useState(false); // a multiple-choice pick has been checked
  const [hint, setHint] = useState(false);
  const [sol, setSol] = useState(false);
  const [vis, setVis] = useState(false);
  const [shown, setShown] = useState(0);
  const steps = p.steps ?? [];
  const fields = p.fields ?? [];
  const check = () => {
    const r = fields.map((f, i) => checkField(f, vals[i] ?? ''));
    setRes(r);
    markProblem(p.id, r.every((x) => x === true) ? 'correct' : 'tried');
  };
  const submit = () => {
    if (p.kind !== 'mcq') return check();
    if (pick === null) return;
    setMarked(true);
    markProblem(p.id, pick === p.correct ? 'correct' : 'tried');
  };
  const retry = () => { setRes(null); setMarked(false); setPick(null); };
  const outcome: Outcome = p.kind === 'mcq' ? (marked ? (pick === p.correct ? 'right' : 'wrong') : null)
    : !res ? null : res.every((x) => x === true) ? 'right' : res.some((x) => x === null) ? 'unread' : 'wrong';
  const wide = (f: Field) => isExprField(f) || (isTextField(f) && f.mode !== 'word');
  const input = (f: Field, i: number) => {
    const w = wide(f);
    return (
      <label key={i} className={w ? 'block w-full' : 'block'}>
        <span className="mb-1.5 block text-[14px] text-ink-dim"><Inline text={f.label} big /></span>
        <span className="flex items-center gap-1.5">
          <input
            value={vals[i] ?? ''}
            onChange={(e) => { const v = vals.slice(); v[i] = e.target.value; setVals(v); setRes(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } }}
            inputMode={isTextField(f) || isExprField(f) ? 'text' : 'decimal'}
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
            placeholder={isTextField(f) ? (f.placeholder ?? (f.mode === 'word' ? 'a word' : 'e.g. 5, 9, 11')) : isExprField(f) ? (f.placeholder ?? 'an expression') : 'e.g. 0.5 or 5/21'}
            className={`${w ? 'w-full max-w-[34rem]' : 'w-full sm:w-44'} rounded-xl border-2 bg-bg-panel px-3.5 py-2.5 font-mono text-[15px] outline-none ${res?.[i] === true ? 'border-mi/70' : res?.[i] === false ? 'border-co/70' : res && res[i] === null ? 'border-au/60' : 'border-ink/[0.12] focus:border-brand-deep'}`}
          />
          {res?.[i] === true && <span className="text-mi">{Icon.check}</span>}
          {res?.[i] === false && <span className="text-co">{Icon.cross}</span>}
        </span>
        {isExprField(f) && <ExprPreview typed={vals[i] ?? ''} vars={f.vars} />}
      </label>
    );
  };
  const lessonLink = p.lesson ? lessonById(p.lesson) : undefined;
  const message = p.kind === 'mcq' ? (outcome === 'wrong' ? 'Think it through again, or open the hint.' : undefined)
    : !res || outcome === 'right' ? undefined
      : res.some((x) => x === null) ? (fields.some((f) => isTextField(f) && f.mode === 'radix') ? 'One answer is empty or could not be read. Type the digits of the number in the base asked for, such as 12AE.2 or 1011.01. A 0x prefix or a trailing h is fine.' : 'One answer is empty or could not be read. Numbers can be fractions or expressions such as 5/21 or sqrt(10); lists are items separated by commas or spaces.')
            : 'Numbers are accepted within about 2 %; lists must be in the right order. Try the hint, or open the first step.';
  return (
    <PlayFrame place={place} outcome={outcome} message={message} onCheck={submit} onRetry={retry}
      ready={p.kind === 'mcq' ? pick !== null : fields.some((_, i) => !!vals[i]?.trim())}>
      <h1 className="text-[1.45rem] font-bold leading-snug text-ink"><Inline text={p.title} /></h1>
      <div className="mt-4 text-[17px]"><Rich src={p.prompt} big /></div>
      {p.kind === 'num' && (
        <div className="mt-6 space-y-4">
          {fields.filter(wide).length > 0 && <div className="space-y-3">{fields.map((f, i) => (wide(f) ? input(f, i) : null))}</div>}
          <div className="flex flex-wrap items-end gap-3">
            {fields.map((f, i) => (wide(f) ? null : input(f, i)))}
          </div>
        </div>
      )}
      {p.kind === 'mcq' && (
        <div className="mt-6 grid gap-3">
          {p.options!.map((o, i) => {
            const chosen = pick === i;
            const isRight = i === p.correct;
            return (
              <button key={i} type="button" disabled={marked} aria-pressed={pick === i} data-s={!marked ? (chosen ? 'picked' : undefined) : chosen ? (isRight ? 'right' : 'wrong') : undefined} onClick={() => setPick(i)} className="option">
                <Inline text={o} big />
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-7 flex flex-wrap items-center gap-1.5">
        <Btn tone="quiet" onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</Btn>
        {steps.length > 0 ? (
          <>
            {shown < steps.length && <Btn tone="quiet" onClick={() => setShown(shown + 1)}>{shown === 0 ? 'Show step 1' : `Next step (${shown + 1} of ${steps.length})`}</Btn>}
            {shown < steps.length && <Btn tone="quiet" onClick={() => setShown(steps.length)}>Show all steps</Btn>}
            {shown > 0 && <Btn tone="quiet" onClick={() => setShown(0)}>Hide steps</Btn>}
          </>
        ) : (
          <Btn tone="quiet" onClick={() => setSol(!sol)}>{sol ? 'Hide solution' : 'Worked solution'}</Btn>
        )}
        {p.visual && <Btn tone="quiet" onClick={() => setVis(!vis)}>{Icon.visual}{vis ? 'Hide the visual' : 'See it in the visual'}</Btn>}
        <span className="w-full pt-3 text-[13px] text-ink-mute">{p.source}{lessonLink && <>, <a href={`#l-${lessonLink.id}`} className="text-accent hover:underline">{lessonLink.nav}</a></>}</span>
      </div>
      {hint && <div className="reveal mt-2 rounded-lg border border-au/25 bg-au/[0.05] px-3 py-2 text-[15px]"><Rich src={p.hint} big /></div>}
      {shown > 0 && (
        <ol className="mt-2 space-y-2">
          {steps.slice(0, shown).map((st, i) => (
            <li key={i} className="reveal flex gap-3 rounded-lg border border-pu/30 bg-pu/[0.06] px-4 py-3 text-[15px]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-pu/50 font-mono text-[10px] text-pu">{i + 1}</span>
              <div className="min-w-0 flex-1"><Rich src={st} big /></div>
            </li>
          ))}
          {shown === steps.length && (
            <li className="reveal rounded-lg border border-mi/30 bg-mi/[0.06] px-4 py-3 text-[15px]">
              <div className="mb-0.5 text-[12.5px] font-semibold text-mi">Answer</div>
              <Rich src={p.solution} big />
            </li>
          )}
        </ol>
      )}
      {sol && <div className="reveal mt-2 rounded-lg border border-pu/30 bg-pu/[0.06] px-4 py-3 text-[15px]"><Rich src={p.solution} big /></div>}
      {vis && p.visual && <div className="reveal mt-3">{renderWidget(p.visual[0], p.visual[1], `pv-${p.id}`)}</div>}
    </PlayFrame>
  );
}
