import { useEffect, useState } from 'react';
import { PROBLEMS, Problem, isExprField, Field } from '../lab/problems';
import { TOPICS } from '../lab/topics';
import { Rich, Inline } from '../components/Rich';
import { Tex } from '../components/Tex';
import { Btn, Icon } from '../components/ui';
import { LabPath, type StepKind } from '../components/LabPath';
import { PlayFrame, type Outcome, type Place } from '../components/PlayFrame';
import { tryEvaluate, exprEquivalent, exprToTeX } from '../math/expr';
import { useStore } from '../store/createStore';
import { progress, markProblem } from '../store/progress';
import { answers } from '../hot';
import { lessonById } from '../lessons';
import { COURSE } from '../course';

const kindOf = (p: Problem): StepKind => (p.kind === 'mcq' ? 'concept' : p.fields?.some(isExprField) ? 'expression' : 'number');
const place = (list: Problem[], p: Problem, status: Record<string, string>): Place => {
  const unit = list.filter((x) => x.topic === p.topic), next = list[list.indexOf(p) + 1];
  return { id: p.id, unitId: p.topic, at: unit.indexOf(p) + 1, of: unit.length, done: unit.filter((x) => status[x.id] === 'correct').length, nextId: next?.topic === p.topic ? next.id : undefined };
};
const ORDERED = TOPICS.flatMap((t) => PROBLEMS.filter((p) => p.topic === t.id));

export function LabView({ topic }: { topic?: string }) {
  const status = useStore(progress, (p) => p.problems);
  useEffect(() => { document.title = `Mastery Lab | Linear Electronics | ${COURSE.site}`; }, []);
  const list = ORDERED;
  const units = TOPICS.map((t) => ({
    id: t.id, label: t.label, lessons: t.lessons.flatMap((id) => { const l = lessonById(id); return l ? [{ href: `#l-${id}`, label: l.nav }] : []; }),
    steps: list.filter((p) => p.topic === t.id).map((p) => ({ id: p.id, title: p.title, kind: kindOf(p), hard: p.level !== 'core', status: status[p.id] })),
  })).filter((u) => u.steps.length > 0);
  return <LabPath units={units} topic={TOPICS.find((t) => t.id === topic)?.id} title={<h1 className="font-serif text-[2.2rem] leading-tight text-ink">Mastery Lab</h1>} />;
}

export function ProblemPage({ id }: { id: string }) {
  const status = useStore(progress, (s) => s.problems);
  const p = PROBLEMS.find((x) => x.id === id);
  useEffect(() => { document.title = `Mastery Lab | Linear Electronics | ${COURSE.site}`; }, []);
  if (!p) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Problem not found. <a className="text-ac" href="#lab">Back to the Mastery Lab</a></div>;
  return <ProblemCard p={p} place={place(ORDERED, p, status)} />;
}

// ------------------------------------------------------------------------------------------------
function checkField(f: Field, typed: string): boolean | null {
  if (isExprField(f)) return exprEquivalent(typed, f.expr, f.vars, { tol: f.tol, ranges: f.ranges }).ok;
  const v = tryEvaluate(typed);
  if (v === null) return null;
  if (!Number.isFinite(f.answer)) return v === f.answer;
  const tol = f.abs !== undefined ? f.abs : (f.tol ?? 0.02) * Math.abs(f.answer);
  return Math.abs(v - f.answer) <= tol + 1e-9;
}

function ExprPreview({ typed, vars }: { typed: string; vars: string[] }) {
  if (!typed.trim()) return null;
  const tex = exprToTeX(typed, vars);
  return (
    <div className="mt-1 min-h-[1.6em] overflow-x-auto text-[13.5px] text-ink-dim">
      {tex ? <span className="flex items-center gap-2"><span className="text-[12.5px] text-ink-mute">reads as</span><Tex>{tex}</Tex></span>
        : <span className="text-[12px] text-au">Can’t read that yet. Use {vars.filter((v) => v.length < 3).slice(0, 6).join(', ')}, numbers, + − * / ^ and brackets.</span>}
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
  const [shown, setShown] = useState(0); // steps revealed
  const steps = p.steps ?? [];
  const check = () => {
    const r = (p.fields ?? []).map((f, i) => checkField(f, vals[i]));
    setRes(r);
    const all = r.every((x) => x === true);
    markProblem(p.id, all ? 'correct' : 'tried');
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
  const fields = p.fields ?? [];
  const hasExpr = fields.some(isExprField);
  const onlyExpr = hasExpr && fields.every(isExprField);
  const input = (f: Field, i: number) => {
    const expr = isExprField(f);
    return (
      <label key={i} className={expr ? 'block w-full' : 'block'}>
        <span className="mb-1.5 block text-[14px] text-ink-dim"><Inline text={f.label} big={expr} /></span>
        <span className="flex items-center gap-1.5">
          <input
            value={vals[i] ?? ''}
            onChange={(e) => { const v = vals.slice(); v[i] = e.target.value; setVals(v); setRes(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } }}
            inputMode={expr ? 'text' : 'decimal'}
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
            placeholder={expr ? (f.placeholder ?? 'an expression') : 'e.g. 0.5 or 2e16'}
            className={`${expr ? 'w-full max-w-[30rem]' : 'w-full sm:w-44'} rounded-xl border-2 bg-bg-panel px-3.5 py-2.5 font-mono text-[15px] outline-none ${res?.[i] === true ? 'border-mi/70' : res?.[i] === false ? 'border-co/70' : res && res[i] === null ? 'border-au/60' : 'border-ink/[0.12] focus:border-brand-deep'}`}
          />
          {res?.[i] === true && <span className="text-mi">{Icon.check}</span>}
          {res?.[i] === false && <span className="text-co">{Icon.cross}</span>}
        </span>
        {expr && <ExprPreview typed={vals[i] ?? ''} vars={f.vars} />}
      </label>
    );
  };
  const message = p.kind === 'mcq' ? (outcome === 'wrong' ? 'Think it through again, or open the hint.' : undefined)
    : !res || outcome === 'right' ? undefined
      : res.some((x) => x === null) ? (hasExpr ? 'Could not read one of the answers. For expressions use the symbols shown, * or nothing for multiplication, / for fractions, ^ for powers and brackets, for example G1G2/(1+G1G2H).' : 'Could not read one of the answers. Type a number without its unit, such as 0.288, -9.1, 5/21, 2e16 or 2*10^16.')
            : hasExpr ? 'Expressions are compared at random values, so any correct rearrangement is accepted; numbers within about 2 %. Try the next step of the solution.' : 'Answers are accepted within about 2 %. Try the hint.';
  return (
    <PlayFrame place={place} outcome={outcome} message={message} onCheck={submit} onRetry={retry}
      ready={p.kind === 'mcq' ? pick !== null : fields.some((_, i) => !!vals[i]?.trim())}>
      <h1 className="text-[1.45rem] font-bold leading-snug text-ink"><Inline text={p.title} /></h1>
      <div className="mt-4 text-[17px]"><Rich src={p.prompt} big /></div>
      {p.kind === 'num' && (
        <div className="mt-6 space-y-4">
          {hasExpr && <div className="space-y-3">{fields.map((f, i) => (isExprField(f) ? input(f, i) : null))}</div>}
          {!onlyExpr && (
            <div className="flex flex-wrap items-end gap-3">
              {fields.map((f, i) => (isExprField(f) ? null : input(f, i)))}
            </div>
          )}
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
        {p.sim && <a href={`#sim-${p.sim}`} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-ink-dim hover:bg-ink/5 hover:text-ink">{Icon.sim}Try it in the simulator</a>}
        <span className="w-full pt-3 text-[13px] text-ink-mute">{p.source}</span>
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
    </PlayFrame>
  );
}
