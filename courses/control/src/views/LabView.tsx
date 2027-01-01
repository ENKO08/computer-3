import { useEffect, useMemo, useRef, useState } from 'react';
import { PROBLEMS, TOPICS, Problem, isExprField, Field } from '../lab/problems';
import { CHALLENGES, challengeById, Challenge } from '../lab/challenges';
import { Rich, Inline, RichContext } from '../components/Rich';
import { renderWidget } from '../widgets/registry';
import { Tex } from '../components/Tex';
import { Btn, Icon, Card } from '../components/ui';
import { LabPath, type StepKind } from '../components/LabPath';
import { PlayFrame, type Outcome, type Place } from '../components/PlayFrame';
import { tryEvaluate, exprEquivalent, exprToTeX } from '../math/expr';
import { useStore } from '../store/createStore';
import { progress, markProblem, markChallenge } from '../store/progress';
import { createSimStore, simStore, SimStore, CLEAR_VIEW } from '../store/sim';
import { Simulator, loadPreset } from '../components/Simulator';
import { go } from '../hooks';
import { setPlay } from '../store/playback';
import { answers } from '../hot';
import { lessonById } from '../lessons';

const kindOf = (p: Problem): StepKind => (p.kind === 'mcq' ? 'concept' : p.fields?.some(isExprField) ? 'expression' : 'number');
const place = (list: Problem[], p: Problem, status: Record<string, string>): Place => {
  const unit = list.filter((x) => x.topic === p.topic), next = list[list.indexOf(p) + 1];
  return { id: p.id, unitId: p.topic, at: unit.indexOf(p) + 1, of: unit.length, done: unit.filter((x) => status[x.id] === 'correct').length, nextId: next?.topic === p.topic ? next.id : undefined };
};
const ORDERED = TOPICS.flatMap((t) => PROBLEMS.filter((p) => p.topic === t.id));

function Heading({ tab }: { tab: 'practice' | 'challenges' }) {
  const cls = (on: boolean) => `flex-1 whitespace-nowrap rounded-[10px] px-3 py-2 text-center text-[14px] font-semibold ${on ? 'bg-brand text-ink' : 'text-ink-dim hover:text-ink'}`;
  return (
    <>
      <h1 className="font-serif text-[2.2rem] leading-tight text-ink">Mastery Lab</h1>
      <div className="chunky mt-4 flex max-w-[280px] p-1">
        <a href="#lab" aria-current={tab === 'practice' ? 'page' : undefined} className={cls(tab === 'practice')}>Problems</a>
        <a href="#challenges" aria-current={tab === 'challenges' ? 'page' : undefined} className={cls(tab === 'challenges')}>Challenges</a>
      </div>
    </>
  );
}

export function LabView({ topic, tab }: { topic?: string; tab: 'practice' | 'challenges' }) {
  const status = useStore(progress, (p) => p.problems);
  const wins = useStore(progress, (p) => p.challenges);
  useEffect(() => { document.title = 'Mastery Lab | Classical Control | CALMA'; }, []);
  const list = ORDERED;
  const units = TOPICS.map((t) => ({
    id: t.id, label: t.label, gold: t.midsem, lessons: t.lessons.flatMap((id) => { const l = lessonById(id); return l ? [{ href: `#l-${id}`, label: l.title }] : []; }),
    steps: list.filter((p) => p.topic === t.id).map((p) => ({ id: p.id, title: p.title, kind: kindOf(p), hard: p.level !== 'core', status: status[p.id] })),
  })).filter((u) => u.steps.length > 0);
  if (tab === 'practice') return <LabPath units={units} topic={TOPICS.find((t) => t.id === topic)?.id} title={<Heading tab="practice" />} />;
  return (
    <div className="mx-auto max-w-[1000px] px-4 pb-24 pt-8 lg:px-8">
      <Heading tab="challenges" />
      <p className="mt-5 max-w-[60ch] text-ink-dim">Drag poles and zeros until the response meets every target. The simulator checks you live.</p>
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        {CHALLENGES.map((c, i) => (
          <a key={c.id} href={`#ch-${c.id}`} className="option flex gap-4">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[17px] font-bold ${wins[c.id] ? 'bg-brand text-ink' : 'bg-[rgb(var(--t-line))] text-ink-dim'}`}>{wins[c.id] ? Icon.check : i + 1}</span>
            <span className="min-w-0"><b className="font-semibold text-ink">{c.title}</b><span className="mt-1 block text-[14px] leading-relaxed text-ink-dim"><Inline text={c.brief} /></span></span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function ProblemPage({ id }: { id: string }) {
  const status = useStore(progress, (s) => s.problems);
  const p = PROBLEMS.find((x) => x.id === id);
  useEffect(() => { document.title = 'Mastery Lab | Classical Control | CALMA'; }, []);
  if (!p) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Problem not found. <a className="text-cy" href="#lab">Back to the Mastery Lab</a></div>;
  return <RichContext.Provider value={{ widget: renderWidget }}><ProblemCard p={p} place={place(ORDERED, p, status)} /></RichContext.Provider>;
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
  const visualise = () => {
    if (!p.sim) return;
    loadPreset(simStore, p.sim, { title: p.title, text: `From the Mastery Lab: ${p.source}.`, back: `#p-${p.id}`, backLabel: 'Back to the problem' });
    go('sim');
  };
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
            placeholder={expr ? (f.placeholder ?? 'an expression') : 'e.g. 0.5 or 5/21'}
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
      : res.some((x) => x === null) ? (hasExpr ? 'Could not read one of the answers. For expressions use the symbols shown, * or nothing for multiplication, / for fractions, ^ for powers and brackets, for example G1G2/(1+G1G2H).' : 'Could not read one of the answers. Use numbers, fractions or expressions such as 5/21, sqrt(10) or pi/4.')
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
        {p.sim && <Btn tone="quiet" onClick={visualise}>{Icon.sim}See it in the Simulator</Btn>}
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

// ------------------------------------------------------------------------------------------------
export function ChallengeView({ id }: { id: string }) {
  const ch = challengeById(id);
  const store = useMemo(() => (ch ? createSimStore({ ...CLEAR_VIEW, ...ch.setup(), showGeometry: true }) : null), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = ch ? `${ch.title} | Mastery Lab` : 'Mastery Lab'; }, [ch]);
  if (!ch || !store) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Challenge not found. <a className="text-cy" href="#challenges">All challenges</a></div>;
  const idx = CHALLENGES.findIndex((c) => c.id === id);
  const next = CHALLENGES[idx + 1];
  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <a href="#challenges" className="inline-flex items-center gap-1 text-[13px] text-ink-dim hover:text-ink">{Icon.back}All challenges</a>
        <span className="text-[13px] text-ink-mute">Challenge {idx + 1} of {CHALLENGES.length}</span>
      </div>
      <Simulator store={store} allowEdit={ch.allowEdit} allowMode={false} allowPresets={false} readouts={false} side={<SpecPanel ch={ch} store={store} next={next} />} splaneHeight={440} />
    </div>
  );
}

function SpecPanel({ ch, store, next }: { ch: Challenge; store: SimStore; next?: Challenge }) {
  useStore(store, (s) => s.version);
  const done = useStore(progress, (p) => !!p.challenges[ch.id]);
  const sys = store.system();
  const s = store.get();
  const results = ch.specs.map((sp) => ({ sp, r: sp.check(sys, s) }));
  const all = results.every((x) => x.r.ok);
  const since = useRef<number | null>(null);
  const [won, setWon] = useState(false);
  useEffect(() => {
    if (all && !s.dragging) {
      if (since.current === null) since.current = performance.now();
      const t = setTimeout(() => {
        if (since.current !== null && performance.now() - since.current >= 550) { setWon(true); markChallenge(ch.id); }
      }, 600);
      return () => clearTimeout(t);
    }
    since.current = null;
  }, [all, s.dragging, s.version, ch.id]);
  const reset = () => { store.animateTo({ ...ch.setup() }); setWon(false); setPlay(store, { t: 0 }); };
  return (
    <Card className="h-fit xl:sticky xl:top-20" title="Target specs">
      <div className="space-y-3 p-4">
        <div className="text-[17px] font-semibold text-ink">{ch.title}</div>
        <div className="text-[13.5px] leading-relaxed text-ink-dim"><Inline text={ch.brief} /></div>
        <ul className="space-y-1.5">
          {results.map(({ sp, r }, i) => (
            <li key={i} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] transition-colors ${r.ok ? 'border-mi/40 bg-mi/[0.07]' : 'border-ink/[0.08]'}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${r.ok ? 'bg-mi/25 text-mi' : 'bg-ink/5 text-ink-mute'}`}>{r.ok ? Icon.check : Icon.cross}</span>
              <span className="flex-1 text-ink">{sp.label}</span>
              <span className={`font-mono text-[12px] ${r.ok ? 'text-mi' : 'text-au'}`}>{r.value}</span>
            </li>
          ))}
        </ul>
        {(won || done) && all ? (
          <div className="reveal rounded-xl border border-mi/50 bg-mi/10 p-3 text-center">
            <svg viewBox="0 0 40 40" className="mx-auto h-10 w-10"><circle cx="20" cy="20" r="17" fill="none" stroke="rgb(var(--t-mi))" strokeWidth="2" opacity=".4" /><path d="M12 21l6 6 11-13" fill="none" stroke="rgb(var(--t-mi))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 40, animation: 'drawcheck .6s ease-out both' }} /></svg>
            <div className="mt-1 text-[14px] font-semibold text-mi">All specs met</div>
            {next ? <a href={`#ch-${next.id}`} className="mt-2 inline-flex items-center gap-1 text-[13px] text-cy hover:underline">Next: {next.title}{Icon.next}</a> : <a href="#challenges" className="mt-2 inline-block text-[13px] text-cy hover:underline">Back to all challenges</a>}
          </div>
        ) : (
          <p className="text-[12px] text-ink-mute">Checked live against the simulated response, not just the formulas. {all ? 'Hold it there…' : ''}</p>
        )}
        <details className="rounded-lg border border-ink/[0.06] px-3 py-2 text-[12.5px] text-ink-dim">
          <summary className="cursor-pointer text-ink">Tip</summary>
          <p className="mt-1.5 leading-relaxed">{ch.tip}</p>
        </details>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={reset}>Reset</Btn>
        </div>
        <p className="text-[11.5px] text-ink-mute">{ch.source}</p>
      </div>
    </Card>
  );
}
