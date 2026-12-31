import { Fragment, useEffect, useState } from 'react';
import { C, lessonById } from '../course';
import type { Problem, Field } from '../types';
import { isExprField, isTextField } from '../types';
import { Rich, Inline, RichContext } from '../components/Rich';
import { renderWidget } from '../widgets';
import { Tex } from '../components/Tex';
import { Btn, Icon, Chip } from '../components/ui';
import { exprToTeX } from '../math/expr';
import { checkField } from '../answers';
import { useStore } from '../store/createStore';
import { progress, markProblem } from '../store/progress';
import { answers } from '../hot';

type Level = 'all' | 'core' | 'stretch' | 'exam';

export function LabView({ topic }: { topic?: string }) {
  const course = C();
  const { problems: PROBLEMS, topics: TOPICS } = course;
  const prog = useStore(progress, (p) => p);
  const t = TOPICS.find((x) => x.id === topic)?.id ?? 'all';
  const [level, setLevel] = useState<Level>('all');
  const [from, setFrom] = useState('all');
  useEffect(() => { document.title = `Mastery Lab · ${course.short} · CALMA`; }, [course]);
  const sources = course.sources ?? [];
  const fromMatch = sources.find((x) => x.label === from)?.match;
  const inTopic = PROBLEMS.filter((p) => t === 'all' || p.topic === t);
  const list = inTopic.filter((p) => (level === 'all' || p.level === level) && (!fromMatch || p.source.includes(fromMatch)));
  const solved = (ps: Problem[]) => ps.filter((p) => prog.problems[p.id] === 'correct').length;
  const levels = (['core', 'stretch', 'exam'] as const).filter((lv) => inTopic.some((p) => p.level === lv));
  return (
    <RichContext.Provider value={{ widget: renderWidget }}>
      <div className="mx-auto max-w-[1240px] px-4 pb-24 pt-8 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent">{course.code} · Step 6 of every lesson</div>
            <h1 className="mt-1 font-serif text-[2.2rem] text-ink">Mastery Lab</h1>
            <p className="mt-1 max-w-2xl text-ink-dim">{PROBLEMS.length} problems built on your notes: numbers, sequences and concepts, checked instantly, with a hint and a solution you can open one step at a time.</p>
          </div>
          <div className="w-56">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(solved(PROBLEMS) / Math.max(1, PROBLEMS.length)) * 100}%` }} /></div>
            <div className="mt-1 text-right text-[11.5px] text-ink-mute">{solved(PROBLEMS)} of {PROBLEMS.length} solved</div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <div className="flex flex-wrap gap-1.5 lg:flex-col">
              {[{ id: 'all', label: 'All topics', lessons: [] as string[] }, ...TOPICS].map((x) => {
                const ps = PROBLEMS.filter((p) => x.id === 'all' || p.topic === x.id);
                return (
                  <a key={x.id} href={x.id === 'all' ? '#lab' : `#lab-${x.id}`} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-[13px] ${t === x.id ? 'bg-accent/[0.1] text-ink shadow-[inset_2px_0_0_rgb(var(--accent))]' : 'text-ink-dim hover:bg-white/[0.03] hover:text-ink'}`}>
                    <span>{x.label}</span>
                    <span className="font-mono text-[11px] text-ink-mute">{solved(ps)}/{ps.length}</span>
                  </a>
                );
              })}
            </div>
            {t !== 'all' && (
              <div className="mt-4 hidden text-[12px] leading-relaxed text-ink-mute lg:block">
                Lessons: {TOPICS.find((x) => x.id === t)!.lessons.map((l, i) => <Fragment key={l}>{i ? ', ' : ''}<a className="text-accent hover:underline" href={`#l-${l}`}>{lessonById(l)?.nav ?? l}</a></Fragment>)}
              </div>
            )}
          </aside>
          <div>
            {levels.length > 1 && (
              <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px]">
                <span className="mr-1 w-10 text-ink-mute">Show</span>
                <Chip on={level === 'all'} onClick={() => setLevel('all')}>All</Chip>
                {levels.map((lv) => <Chip key={lv} on={level === lv} onClick={() => setLevel(lv)} color={lv === 'exam' ? 'au' : lv === 'stretch' ? 'pu' : 'ac'}>{lv === 'core' ? 'Core' : lv === 'stretch' ? 'Stretch' : 'Exam style'}</Chip>)}
              </div>
            )}
            {sources.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[12px]">
                <span className="mr-1 w-10 text-ink-mute">From</span>
                <Chip on={from === 'all'} onClick={() => setFrom('all')} color="ink">Everything</Chip>
                {sources.map((x) => {
                  const n = inTopic.filter((p) => p.source.includes(x.match)).length;
                  return n ? <Chip key={x.label} on={from === x.label} onClick={() => setFrom(x.label)} color="ink">{x.label} · {n}</Chip> : null;
                })}
              </div>
            )}
            {list.length === 0 && <p className="rounded-xl border border-white/[0.08] bg-bg-panel p-5 text-[13.5px] text-ink-dim">No problems match these filters in this topic. Choose <b>All</b> or <b>Everything</b>, or another topic.</p>}
            <div className="space-y-4">
              {list.map((p, i) => <ProblemCard key={p.id} p={p} n={i + 1} />)}
            </div>
          </div>
        </div>
      </div>
    </RichContext.Provider>
  );
}

// ------------------------------------------------------------------------------------------------
function ExprPreview({ typed, vars }: { typed: string; vars: string[] }) {
  if (!typed.trim()) return null;
  const tex = exprToTeX(typed, vars);
  return (
    <div className="mt-1 min-h-[1.6em] overflow-x-auto text-[13.5px] text-ink-dim">
      {tex ? <span className="flex items-center gap-2"><span className="text-[11px] uppercase tracking-[0.1em] text-ink-mute">reads as</span><Tex>{tex}</Tex></span>
        : <span className="text-[12px] text-au">Can’t read that yet — use {vars.slice(0, 6).join(', ')}, numbers, + − * / ^ and brackets.</span>}
    </div>
  );
}

function ProblemCard({ p, n }: { p: Problem; n: number }) {
  const status = useStore(progress, (s) => s.problems[p.id]);
  const [vals, setValsRaw] = useState<string[]>(() => answers[p.id] ?? (p.fields ?? []).map(() => ''));
  const setVals = (v: string[]) => { answers[p.id] = v; setValsRaw(v); };
  const [res, setRes] = useState<(boolean | null)[] | null>(null);
  const [pick, setPick] = useState<number | null>(null);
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
  const choose = (i: number) => { setPick(i); markProblem(p.id, i === p.correct ? 'correct' : 'tried'); };
  const correct = status === 'correct';
  const wide = (f: Field) => isExprField(f) || (isTextField(f) && f.mode !== 'word');
  const kindLabel = p.kind === 'mcq' ? 'concept' : fields.some((f) => isTextField(f) && f.mode === 'radix') ? 'conversion' : fields.some(isTextField) ? (fields.every(isTextField) ? 'trace' : 'trace + numbers') : fields.some(isExprField) ? 'expression' : 'calculation';
  const input = (f: Field, i: number) => {
    const w = wide(f);
    return (
      <label key={i} className={w ? 'block w-full' : 'block'}>
        <span className="mb-1 block text-[12.5px] text-ink-dim"><Inline text={f.label} big /></span>
        <span className="flex items-center gap-1.5">
          <input
            value={vals[i] ?? ''}
            onChange={(e) => { const v = vals.slice(); v[i] = e.target.value; setVals(v); setRes(null); }}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            inputMode={isTextField(f) || isExprField(f) ? 'text' : 'decimal'}
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
            placeholder={isTextField(f) ? (f.placeholder ?? (f.mode === 'word' ? 'a word' : 'e.g. 5, 9, 11')) : isExprField(f) ? (f.placeholder ?? 'an expression') : 'e.g. 0.5 or 5/21'}
            className={`${w ? 'w-full max-w-[34rem]' : 'w-40'} rounded-lg border bg-bg px-2.5 py-1.5 font-mono text-[13.5px] outline-none ${res?.[i] === true ? 'border-mi/70' : res?.[i] === false ? 'border-co/70' : res && res[i] === null ? 'border-au/60' : 'border-white/[0.12] focus:border-accent/60'}`}
          />
          {res?.[i] === true && <span className="text-mi">{Icon.check}</span>}
          {res?.[i] === false && <span className="text-co">{Icon.cross}</span>}
        </span>
        {isExprField(f) && <ExprPreview typed={vals[i] ?? ''} vars={f.vars} />}
      </label>
    );
  };
  const lessonLink = p.lesson ? lessonById(p.lesson) : undefined;
  return (
    <div className={`rounded-2xl border bg-bg-panel p-5 ${correct ? 'border-mi/30' : 'border-white/[0.08]'}`}>
      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
        <span className="font-mono text-ink-mute">#{n}</span>
        <span className="font-semibold text-ink"><Inline text={p.title} /></span>
        <span className={`rounded px-1.5 py-0.5 font-semibold uppercase tracking-wider ${p.level === 'core' ? 'bg-accent/[0.12] text-accent' : p.level === 'exam' ? 'bg-au/[0.12] text-au' : 'bg-pu/15 text-[#C9A6DA]'}`}>{p.level === 'exam' ? 'exam style' : p.level}</span>
        <span className="rounded bg-white/5 px-1.5 py-0.5 uppercase tracking-wider text-ink-mute">{kindLabel}</span>
        {steps.length > 0 && <span className="rounded bg-white/5 px-1.5 py-0.5 uppercase tracking-wider text-ink-mute">step by step</span>}
        {correct && <span className="ml-auto flex items-center gap-1 font-semibold text-mi">{Icon.check}Solved</span>}
      </div>
      <div className="mt-3 text-[15px]"><Rich src={p.prompt} big /></div>
      {p.kind === 'num' && (
        <div className="mt-2 space-y-3">
          {fields.filter(wide).length > 0 && <div className="space-y-3">{fields.map((f, i) => (wide(f) ? input(f, i) : null))}</div>}
          <div className="flex flex-wrap items-end gap-3">
            {fields.map((f, i) => (wide(f) ? null : input(f, i)))}
            <Btn tone="primary" onClick={check}>Check</Btn>
          </div>
        </div>
      )}
      {p.kind === 'num' && res && (
        <p className={`mt-2 text-[12.5px] ${res.every((x) => x === true) ? 'text-mi' : 'text-ink-dim'}`}>
          {res.every((x) => x === true) ? 'Correct.'
            : res.some((x) => x === null) ? (fields.some((f) => isTextField(f) && f.mode === 'radix') ? 'One answer is empty or could not be read. Type the digits of the number in the base asked for, such as 12AE.2 or 1011.01 — a 0x prefix or a trailing h is fine.' : 'One answer is empty or could not be read. Numbers can be fractions or expressions such as 5/21 or sqrt(10); lists are items separated by commas or spaces.')
            : 'Not quite. Numbers are accepted within about 2 %; lists must be in the right order. Try the hint, or open the first step.'}
        </p>
      )}
      {p.kind === 'mcq' && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {p.options!.map((o, i) => {
            const chosen = pick === i;
            const isRight = i === p.correct;
            return (
              <button key={i} onClick={() => choose(i)} className={`rounded-lg border px-3 py-2 text-left text-[14px] transition-colors ${chosen ? (isRight ? 'border-mi/70 bg-mi/10' : 'border-co/70 bg-co/10') : pick !== null && isRight ? 'border-mi/40' : 'border-white/10 hover:border-accent/40 hover:bg-accent/[0.04]'}`}>
                <Inline text={o} big />
              </button>
            );
          })}
        </div>
      )}
      {p.kind === 'mcq' && pick !== null && <p className={`mt-2 text-[12.5px] ${pick === p.correct ? 'text-mi' : 'text-co'}`}>{pick === p.correct ? 'Correct.' : 'Not that one — the correct option is outlined in green.'}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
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
        <span className="ml-auto text-[11.5px] text-ink-mute">{p.source}{lessonLink && <> · <a href={`#l-${lessonLink.id}`} className="text-accent hover:underline">{lessonLink.nav}</a></>}</span>
      </div>
      {hint && <div className="reveal mt-2 rounded-lg border border-au/25 bg-au/[0.05] px-3 py-2 text-[13.5px]"><Rich src={p.hint} big /></div>}
      {shown > 0 && (
        <ol className="mt-2 space-y-2">
          {steps.slice(0, shown).map((st, i) => (
            <li key={i} className="reveal flex gap-3 rounded-lg border border-pu/30 bg-pu/[0.06] px-3 py-2 text-[13.5px]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-pu/50 font-mono text-[10px] text-[#C9A6DA]">{i + 1}</span>
              <div className="min-w-0 flex-1"><Rich src={st} big /></div>
            </li>
          ))}
          {shown === steps.length && (
            <li className="reveal rounded-lg border border-mi/30 bg-mi/[0.06] px-3 py-2 text-[13.5px]">
              <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mi">Answer</div>
              <Rich src={p.solution} big />
            </li>
          )}
        </ol>
      )}
      {sol && <div className="reveal mt-2 rounded-lg border border-pu/30 bg-pu/[0.06] px-3 py-2 text-[13.5px]"><Rich src={p.solution} big /></div>}
      {vis && p.visual && <div className="reveal mt-3">{renderWidget(p.visual[0], p.visual[1], `pv-${p.id}`)}</div>}
    </div>
  );
}
