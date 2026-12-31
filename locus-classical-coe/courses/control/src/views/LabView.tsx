import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { PROBLEMS, TOPICS, Problem, Topic, isExprField, Field } from '../lab/problems';
import { CHALLENGES, challengeById, Challenge } from '../lab/challenges';
import { Rich, Inline, RichContext } from '../components/Rich';
import { renderWidget } from '../widgets/registry';
import { Tex } from '../components/Tex';
import { Btn, Icon, Card } from '../components/ui';
import { tryEvaluate, exprEquivalent, exprToTeX } from '../math/expr';
import { useStore } from '../store/createStore';
import { progress, markProblem, markChallenge } from '../store/progress';
import { createSimStore, simStore, SimStore } from '../store/sim';
import { Simulator, loadPreset } from '../components/Simulator';
import { go } from '../hooks';
import { setPlay } from '../store/playback';
import { answers } from '../hot';
import { lessonById } from '../lessons';

export function LabView({ topic, tab }: { topic?: string; tab: 'practice' | 'challenges' }) {
  const prog = useStore(progress, (p) => p);
  const [t, setT] = useState<Topic | 'all'>((TOPICS.find((x) => x.id === topic)?.id as Topic) ?? 'all');
  useEffect(() => { setT((TOPICS.find((x) => x.id === topic)?.id as Topic) ?? 'all'); }, [topic]);
  useEffect(() => { document.title = 'Mastery Lab · Classical Control · CALMA'; }, []);
  const list = PROBLEMS.filter((p) => t === 'all' || p.topic === t);
  const solved = (ps: Problem[]) => ps.filter((p) => prog.problems[p.id] === 'correct').length;
  return (
    <RichContext.Provider value={{ widget: renderWidget }}>
    <div className="mx-auto max-w-[1240px] px-4 pb-24 pt-8 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[2.2rem] text-ink">Mastery Lab</h1>
          <p className="mt-1 max-w-2xl text-ink-dim">Problems from the worked examples in your notes, midsem-style practice and the foundations — numbers or whole expressions, checked instantly, with hints and step-by-step solutions — and sandbox challenges that check your pole placement live.</p>
        </div>
        <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.02] p-1">
          <a href="#lab" className={`rounded-lg px-4 py-1.5 text-[13.5px] font-medium ${tab === 'practice' ? 'bg-white/10 text-ink' : 'text-ink-mute hover:text-ink'}`}>Practice problems</a>
          <a href="#challenges" className={`rounded-lg px-4 py-1.5 text-[13.5px] font-medium ${tab === 'challenges' ? 'bg-white/10 text-ink' : 'text-ink-mute hover:text-ink'}`}>Sandbox challenges</a>
        </div>
      </div>

      {tab === 'practice' ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <div className="flex flex-wrap gap-1.5 lg:flex-col">
              {[{ id: 'all' as const, label: 'All topics', midsem: false }, ...TOPICS].map((x, i, arr) => {
                const ps = PROBLEMS.filter((p) => x.id === 'all' || p.topic === x.id);
                const head = x.midsem && !arr[i - 1]?.midsem;
                return (
                  <Fragment key={x.id}>
                  {head && <div className="mt-3 w-full px-3 pb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-au">Midsem practice</div>}
                  <a href={x.id === 'all' ? '#lab' : `#lab-${x.id}`} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-[13px] ${t === x.id ? 'bg-white/[0.07] text-ink' : 'text-ink-dim hover:bg-white/[0.03] hover:text-ink'}`}>
                    <span>{x.label}</span>
                    <span className="font-mono text-[11px] text-ink-mute">{solved(ps)}/{ps.length}</span>
                  </a>
                  </Fragment>
                );
              })}
            </div>
            {t !== 'all' && (
              <div className="mt-4 hidden text-[12px] text-ink-mute lg:block">
                Lessons: {TOPICS.find((x) => x.id === t)!.lessons.map((l, i) => <span key={l}>{i ? ', ' : ''}<a className="text-cy hover:underline" href={`#l-${l}`}>{lessonById(l)?.title ?? l}</a></span>)}
              </div>
            )}
          </aside>
          <div className="space-y-4">
            {list.map((p, i) => <ProblemCard key={p.id} p={p} n={i + 1} />)}
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {CHALLENGES.map((c, i) => (
            <a key={c.id} href={`#ch-${c.id}`} className="group rounded-2xl border border-white/[0.08] bg-bg-panel p-5 transition-colors hover:border-cy/40">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-ink-mute">CHALLENGE {i + 1}</span>
                {prog.challenges[c.id] ? <span className="flex items-center gap-1 text-[12px] font-semibold text-mi">{Icon.check}Done</span> : <span className="text-[12px] text-ink-mute">{c.specs.length} specs</span>}
              </div>
              <div className="mt-2 text-[16px] font-semibold text-ink group-hover:text-cy">{c.title}</div>
              <div className="mt-1.5 text-[13.5px] leading-relaxed text-ink-dim"><Inline text={c.brief} /></div>
              <div className="mt-3 text-[11.5px] text-ink-mute">{c.source}</div>
            </a>
          ))}
        </div>
      )}
    </div>
    </RichContext.Provider>
  );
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
      {tex ? <span className="flex items-center gap-2"><span className="text-[11px] uppercase tracking-[0.1em] text-ink-mute">reads as</span><Tex>{tex}</Tex></span>
        : <span className="text-[12px] text-au">Can’t read that yet — use {vars.filter((v) => v.length < 3).slice(0, 6).join(', ')}, numbers, + − * / ^ and brackets.</span>}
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
  const [shown, setShown] = useState(0); // steps revealed
  const steps = p.steps ?? [];
  const check = () => {
    const r = (p.fields ?? []).map((f, i) => checkField(f, vals[i]));
    setRes(r);
    const all = r.every((x) => x === true);
    markProblem(p.id, all ? 'correct' : 'tried');
  };
  const choose = (i: number) => {
    setPick(i);
    markProblem(p.id, i === p.correct ? 'correct' : 'tried');
  };
  const visualise = () => {
    if (!p.sim) return;
    loadPreset(simStore, p.sim, { title: p.title, text: `From the Mastery Lab: ${p.source}.`, back: `#lab-${p.topic}`, backLabel: 'Back to the problems' });
    go('sim');
  };
  const correct = status === 'correct';
  const fields = p.fields ?? [];
  const hasExpr = fields.some(isExprField);
  const onlyExpr = hasExpr && fields.every(isExprField);
  const lastExpr = fields.length - 1;
  const input = (f: Field, i: number, trailing?: JSX.Element) => {
    const expr = isExprField(f);
    return (
      <label key={i} className={expr ? 'block w-full' : 'block'}>
        <span className="mb-1 block text-[12.5px] text-ink-dim"><Inline text={f.label} big={expr} /></span>
        <span className="flex items-center gap-1.5">
          <input
            value={vals[i] ?? ''}
            onChange={(e) => { const v = vals.slice(); v[i] = e.target.value; setVals(v); setRes(null); }}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            inputMode={expr ? 'text' : 'decimal'}
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
            placeholder={expr ? (f.placeholder ?? 'an expression') : 'e.g. 0.5 or 5/21'}
            className={`${expr ? 'w-full max-w-[30rem]' : 'w-36'} rounded-lg border bg-bg px-2.5 py-1.5 font-mono text-[13.5px] outline-none ${res?.[i] === true ? 'border-mi/70' : res?.[i] === false ? 'border-co/70' : res && res[i] === null ? 'border-au/60' : 'border-white/12 focus:border-cy/60'}`}
          />
          {res?.[i] === true && <span className="text-mi">{Icon.check}</span>}
          {res?.[i] === false && <span className="text-co">{Icon.cross}</span>}
          {trailing}
        </span>
        {expr && <ExprPreview typed={vals[i] ?? ''} vars={f.vars} />}
      </label>
    );
  };
  return (
    <div className={`rounded-2xl border bg-bg-panel p-5 ${correct ? 'border-mi/30' : 'border-white/[0.08]'}`}>
      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
        <span className="font-mono text-ink-mute">#{n}</span>
        <span className="font-semibold text-ink"><Inline text={p.title} /></span>
        <span className={`rounded px-1.5 py-0.5 font-semibold uppercase tracking-wider ${p.level === 'core' ? 'bg-cy/10 text-cy' : 'bg-pu/15 text-[#C9A6DA]'}`}>{p.level}</span>
        <span className="rounded bg-white/5 px-1.5 py-0.5 uppercase tracking-wider text-ink-mute">{p.kind === 'mcq' ? 'concept' : hasExpr ? 'expression' : 'calculation'}</span>
        {steps.length > 0 && <span className="rounded bg-au/10 px-1.5 py-0.5 uppercase tracking-wider text-au">step by step</span>}
        {correct && <span className="ml-auto flex items-center gap-1 font-semibold text-mi">{Icon.check}Solved</span>}
      </div>
      <div className="mt-3 text-[15px]"><Rich src={p.prompt} big /></div>
      {p.kind === 'num' && (
        <div className="mt-2 space-y-3">
          {hasExpr && <div className="space-y-3">{fields.map((f, i) => (isExprField(f) ? input(f, i, onlyExpr && i === lastExpr ? <Btn tone="primary" onClick={check}>Check</Btn> : undefined) : null))}</div>}
          {!onlyExpr && (
            <div className="flex flex-wrap items-end gap-3">
              {fields.map((f, i) => (isExprField(f) ? null : input(f, i)))}
              <Btn tone="primary" onClick={check}>Check</Btn>
            </div>
          )}
        </div>
      )}
      {p.kind === 'num' && res && (
        <p className={`mt-2 text-[12.5px] ${res.every((x) => x === true) ? 'text-mi' : 'text-ink-dim'}`}>
          {res.every((x) => x === true) ? 'Correct.'
            : res.some((x) => x === null) ? (hasExpr ? 'Could not read one of the answers. For expressions use the symbols shown, * or nothing for multiplication, / for fractions, ^ for powers and brackets — e.g. G1G2/(1+G1G2H).' : 'Could not read one of the answers — use numbers, fractions or expressions such as 5/21, sqrt(10) or pi/4.')
            : hasExpr ? 'Not quite. Expressions are compared at random values, so any correct rearrangement is accepted; numbers within about 2 %. Try the next step of the solution.' : 'Not quite. Answers are accepted within about 2 %. Try the hint.'}
        </p>
      )}
      {p.kind === 'mcq' && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {p.options!.map((o, i) => {
            const chosen = pick === i;
            const isRight = i === p.correct;
            return (
              <button key={i} onClick={() => choose(i)} className={`rounded-lg border px-3 py-2 text-left text-[14px] transition-colors ${chosen ? (isRight ? 'border-mi/70 bg-mi/10' : 'border-co/70 bg-co/10') : pick !== null && isRight ? 'border-mi/40' : 'border-white/10 hover:border-white/25 hover:bg-white/[0.03]'}`}>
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
        {p.sim && <Btn tone="quiet" onClick={visualise}>{Icon.sim}See it in the Simulator</Btn>}
        <span className="ml-auto text-[11.5px] text-ink-mute">{p.source}</span>
      </div>
      {hint && <div className="reveal mt-2 rounded-lg border border-au/25 bg-au/[0.05] px-3 py-2 text-[13.5px]"><Rich src={p.hint} big /></div>}
      {shown > 0 && (
        <ol className="mt-2 space-y-2">
          {steps.slice(0, shown).map((st, i) => (
            <li key={i} className="reveal flex gap-3 rounded-lg border border-pu/30 bg-pu/[0.06] px-3 py-2 text-[13.5px]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-pu/50 font-mono text-[10px] text-pu">{i + 1}</span>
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
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
export function ChallengeView({ id }: { id: string }) {
  const ch = challengeById(id);
  const store = useMemo(() => (ch ? createSimStore({ ...ch.setup(), showGeometry: true }) : null), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = ch ? `${ch.title} · Mastery Lab` : 'Mastery Lab'; }, [ch]);
  if (!ch || !store) return <div className="mx-auto max-w-3xl px-5 py-20 text-ink-dim">Challenge not found. <a className="text-cy" href="#challenges">All challenges</a></div>;
  const idx = CHALLENGES.findIndex((c) => c.id === id);
  const next = CHALLENGES[idx + 1];
  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <a href="#challenges" className="inline-flex items-center gap-1 text-[13px] text-ink-dim hover:text-ink">{Icon.back}All challenges</a>
        <span className="font-mono text-[11px] text-ink-mute">CHALLENGE {idx + 1} OF {CHALLENGES.length}</span>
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
            <li key={i} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] transition-colors ${r.ok ? 'border-mi/40 bg-mi/[0.07]' : 'border-white/[0.08]'}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${r.ok ? 'bg-mi/25 text-mi' : 'bg-white/5 text-ink-mute'}`}>{r.ok ? Icon.check : Icon.cross}</span>
              <span className="flex-1 text-ink">{sp.label}</span>
              <span className={`font-mono text-[12px] ${r.ok ? 'text-mi' : 'text-au'}`}>{r.value}</span>
            </li>
          ))}
        </ul>
        {(won || done) && all ? (
          <div className="reveal rounded-xl border border-mi/50 bg-mi/10 p-3 text-center">
            <svg viewBox="0 0 40 40" className="mx-auto h-10 w-10"><circle cx="20" cy="20" r="17" fill="none" stroke="#83C167" strokeWidth="2" opacity=".4" /><path d="M12 21l6 6 11-13" fill="none" stroke="#83C167" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 40, animation: 'drawcheck .6s ease-out both' }} /></svg>
            <div className="mt-1 text-[14px] font-semibold text-mi">All specs met</div>
            {next ? <a href={`#ch-${next.id}`} className="mt-2 inline-flex items-center gap-1 text-[13px] text-cy hover:underline">Next: {next.title}{Icon.next}</a> : <a href="#challenges" className="mt-2 inline-block text-[13px] text-cy hover:underline">Back to all challenges</a>}
          </div>
        ) : (
          <p className="text-[12px] text-ink-mute">Checked live against the simulated response — not just the formulas. {all ? 'Hold it there…' : ''}</p>
        )}
        <details className="rounded-lg border border-white/[0.06] px-3 py-2 text-[12.5px] text-ink-dim">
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
