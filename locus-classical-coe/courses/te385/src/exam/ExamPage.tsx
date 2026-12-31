import { useEffect, useMemo, useRef, useState } from 'react';
import { Rich } from '../components/Tex';
import { Button, Check, cx, Panel, Seg, Slider, Stat } from '../components/ui';
import { questionById, QUESTIONS, TARGET } from '../data/questions';
import { topicById, TOPICS } from '../data/topics';
import type { Question } from '../data/types';
import { type Attempt, clock, type Config, isRight, pool, type Record_, score, type Session, start, usable } from './engine';
import { Feedback } from './Feedback';
import { QuestionView } from './QuestionView';
import { useSaved } from '../lib/storage';

export function useExam() {
  const [raw, setSession] = useSaved<Session | null>('session', null);
  const [record, setRecord] = useSaved<Record_>('record', {});
  const [history, setHistory] = useSaved<Attempt[]>('history', []);
  const session = usable(raw) ? raw : null;

  const finish = (s: Session) => {
    if (s.submittedAt) return;
    const at = Math.min(Date.now(), s.endsAt ?? Infinity);
    const r = score(s);
    setSession({ ...s, submittedAt: at, current: 0 });
    setRecord((old) => ({ ...old, ...Object.fromEntries(s.order.filter((id) => s.answers[id]).map((id) => [id, isRight(s, id) ? 'right' : 'wrong'])) }) as Record_);
    setHistory((h) => [{ at, mode: s.mode, score: r.right, total: r.total, seconds: (at - s.startedAt) / 1000 }, ...h].slice(0, 20));
  };
  return { session, setSession, record, history, finish };
}
export type Exam = ReturnType<typeof useExam>;

/** Re-render once a second while a timer is on screen. */
export function useNow(on: boolean): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [on]);
  return now;
}

export function ExamPage({ exam, onSimulate }: { exam: Exam; onSimulate: (q: Question) => void }) {
  const { session } = exam;
  // A new paper and a new result both start at the top.
  const stage = `${session?.startedAt}${session?.submittedAt}`;
  const seen = useRef(stage);
  useEffect(() => {
    if (seen.current !== stage) scrollTo(0, 0);
    seen.current = stage;
  }, [stage]);
  if (!session) return <Setup exam={exam} />;
  return session.submittedAt ? <Results exam={exam} s={session} onSimulate={onSimulate} /> : <Runner exam={exam} s={session} onSimulate={onSimulate} />;
}

// ------------------------------------------------------------------ setup

function Setup({ exam }: { exam: Exam }) {
  const [c, setC] = useSaved<Config>('config', {
    mode: 'exam',
    topics: TOPICS.map((t) => t.id),
    count: QUESTIONS.length,
    minutes: Math.round(QUESTIONS.length * 2),
    shuffleQuestions: true,
    shuffleOptions: true,
    onlyWrong: false,
  });
  const upd = (p: Partial<Config>) => setC((x) => ({ ...x, ...p }));
  const available = pool(c, exam.record).length;
  const count = Math.min(c.count, available);
  const wrong = QUESTIONS.filter((q) => exam.record[q.id] === 'wrong').length;
  const setCount = (n: number) => upd({ count: n, minutes: Math.max(1, Math.round(n * 2)) });
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-[32px] sm:text-[38px]">Practice exam</h1>
        <p className="mt-1 max-w-[70ch] text-mute">
          {`${QUESTIONS.length} questions so far, on the way to ${TARGET}. Each one needs a calculation, an edge case or a check of someone’s working, and each comes with the full solution.`}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title="Set up your paper">
          <div className="grid gap-5">
            <Seg label="When do you want the answers?" value={c.mode} options={[{ value: 'exam', label: 'At the end, timed' }, { value: 'practice', label: 'After each question' }]} onChange={(mode) => upd({ mode })} />
            <fieldset>
              <legend className="mb-2 flex w-full items-baseline justify-between gap-4 text-sm text-mute">
                Topics
                <button type="button" className="min-h-8 text-data" onClick={() => upd({ topics: c.topics.length === TOPICS.length ? [] : TOPICS.map((t) => t.id) })}>
                  {c.topics.length === TOPICS.length ? 'Clear all' : 'Select all'}
                </button>
              </legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => {
                  const on = c.topics.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => upd({ topics: on ? c.topics.filter((x) => x !== t.id) : [...c.topics, t.id] })}
                      className={cx('min-h-11 rounded-md border px-3 text-left text-[15px]', on ? 'border-data bg-raise text-ink' : 'border-line text-mute')}
                    >
                      {t.name} <span className="font-mono text-sm text-mute">{QUESTIONS.filter((q) => q.topic === t.id).length}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
              <Slider label="Questions" min={1} max={Math.max(1, available)} value={Math.max(1, count)} show={`${count} of ${available}`} onChange={setCount} />
              {c.mode === 'exam' && <Slider label="Time" min={1} max={180} value={c.minutes} show={`${c.minutes} min`} onChange={(minutes) => upd({ minutes })} />}
            </div>
            <div className="flex flex-wrap gap-x-8">
              <Check label="Mix the question order" checked={c.shuffleQuestions} onChange={(shuffleQuestions) => upd({ shuffleQuestions })} />
              <Check label="Mix the option order" checked={c.shuffleOptions} onChange={(shuffleOptions) => upd({ shuffleOptions })} />
              {(wrong > 0 || c.onlyWrong) && <Check label={`Only questions I last got wrong (${wrong})`} checked={c.onlyWrong} onChange={(onlyWrong) => upd({ onlyWrong })} />}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button kind="main" className="px-8 text-lg" disabled={!count} onClick={() => exam.setSession(start({ ...c, count }, exam.record))}>
                {c.mode === 'exam' ? 'Start exam' : 'Start practice'}
              </Button>
              {!count && <span className="text-addr">{c.topics.length ? 'No questions match. Turn off the last filter.' : 'Pick at least one topic.'}</span>}
            </div>
          </div>
        </Panel>
        <Panel title="Your last papers">
          {exam.history.length ? (
            <ul className="text-[15px]">
              {exam.history.slice(0, 8).map((h, i) => (
                <li key={i} className="flex justify-between gap-3 border-b border-line py-2">
                  <span className="text-mute">{new Date(h.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, {h.mode === 'exam' ? 'exam' : 'practice'}</span>
                  <span className="font-mono">
                    <strong className="text-data">{Math.round((h.score / h.total) * 100)}%</strong> {`${h.score}/${h.total} in ${clock(h.seconds)}`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-mute">Your scores will be listed here. They are kept in this browser only.</p>
          )}
          <h4 className="mt-5 mb-1 font-semibold">Keys during a paper</h4>
          <dl className="grid grid-cols-[6rem_1fr] gap-y-1 text-[15px]">
            {[['A to E', 'choose an option'], ['← →', 'previous, next'], ['F', 'flag for review'], ['Enter', 'check the answer (practice)']].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-mono text-data">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ taking the paper

function Runner({ exam, s, onSimulate }: { exam: Exam; s: Session; onSimulate: (q: Question) => void }) {
  const now = useNow(true);
  const [confirm, setConfirm] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const id = s.order[s.current];
  const q = questionById.get(id)!;
  const practice = s.mode === 'practice';
  const revealed = practice && !!s.checked[id];
  const left = s.endsAt ? (s.endsAt - now) / 1000 : null;
  const answered = s.order.filter((x) => s.answers[x]).length;
  const flagged = s.flags.includes(id);

  const upd = (p: Partial<Session>) => exam.setSession({ ...s, ...p });
  const go = (i: number) => {
    setConfirm(false);
    upd({ current: Math.min(s.order.length - 1, Math.max(0, i)) });
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };
  const answer = (o: string) => !revealed && upd({ answers: { ...s.answers, [id]: o } });
  const flag = () => upd({ flags: flagged ? s.flags.filter((x) => x !== id) : [...s.flags, id] });
  const check = () => s.answers[id] && upd({ checked: { ...s.checked, [id]: true } });

  // App.tsx also submits when time runs out, in case the exam tab is not open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const k = e.key.toLowerCase();
      const i = 'abcdefgh'.indexOf(k);
      if (k.length === 1 && i >= 0 && i < s.options[id].length) answer(s.options[id][i]);
      else if (e.key === 'ArrowRight') go(s.current + 1);
      else if (e.key === 'ArrowLeft') go(s.current - 1);
      else if (k === 'f') flag();
      else if (e.key === 'Enter' && practice && !revealed && el.tagName !== 'BUTTON') check();
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const last = s.current === s.order.length - 1;
  return (
    <div ref={top} className="grid scroll-mt-20 gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl">{`Question ${s.current + 1} of ${s.order.length}`}</h1>
              <p className="text-[15px] text-mute">{topicById[q.topic].name}</p>
            </div>
            <Button onClick={flag} aria-pressed={flagged} className={flagged ? 'border-addr text-addr' : ''}>
              {flagged ? 'Flagged' : 'Flag for review'}
            </Button>
          </div>
          <QuestionView q={q} order={s.options[id]} answer={s.answers[id]} onAnswer={answer} reveal={revealed} />
          {revealed && <Feedback q={q} order={s.options[id]} answer={s.answers[id]} onSimulate={onSimulate} />}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <Button onClick={() => go(s.current - 1)} disabled={s.current === 0}>Previous</Button>
            <div className="flex flex-wrap gap-2">
              {!practice && s.answers[id] && <Button kind="quiet" onClick={() => upd({ answers: Object.fromEntries(Object.entries(s.answers).filter(([k]) => k !== id)) })}>Clear answer</Button>}
              {practice && !revealed && <Button kind="main" onClick={check} disabled={!s.answers[id]}>Check answer</Button>}
              {!last && <Button kind={practice && !revealed ? 'plain' : 'main'} onClick={() => go(s.current + 1)}>Next</Button>}
              {last && (!practice || revealed) && <Button kind="main" onClick={() => setConfirm(true)}>Finish</Button>}
            </div>
          </div>
        </Panel>
      </div>

      <aside className="grid content-start gap-4">
        <Panel>
          <div className="mb-3 flex items-end justify-between gap-3">
            <Stat label={left === null ? 'Time spent' : 'Time left'} value={<span role="timer">{clock(left ?? (now - s.startedAt) / 1000)}</span>} tone={left !== null && left < 300 ? 'alert' : 'data'} />
            <Stat label="Answered" value={`${answered}/${s.order.length}`} />
          </div>
          <Palette s={s} onGo={go} reveal={practice ? (x) => !!s.checked[x] : () => false} />
          <div className="mt-4">
            {confirm ? (
              <div className="rounded-md border border-addr p-3">
                <p className="mb-3">{answered < s.order.length ? `${s.order.length - answered} not answered yet.` : 'Everything is answered.'}{s.flags.length ? ` ${s.flags.length} still flagged.` : ''} Submit now?</p>
                <div className="flex flex-wrap gap-2">
                  <Button kind="main" onClick={() => exam.finish(s)}>Submit</Button>
                  <Button onClick={() => setConfirm(false)}>Keep going</Button>
                </div>
              </div>
            ) : (
              <Button className="w-full" onClick={() => setConfirm(true)}>{practice ? 'Finish and see results' : 'Submit exam'}</Button>
            )}
          </div>
        </Panel>
      </aside>
    </div>
  );
}

function Palette({ s, onGo, reveal }: { s: Session; onGo: (i: number) => void; reveal: (id: string) => boolean }) {
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5" role="group" aria-label="Question list">
        {s.order.map((id, i) => {
          const done = !!s.answers[id];
          const shown = reveal(id);
          const ok = shown && isRight(s, id);
          const flagged = s.flags.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-current={i === s.current ? 'true' : undefined}
              aria-label={`Question ${i + 1}, ${shown ? (ok ? 'right' : done ? 'wrong' : 'not answered') : done ? 'answered' : 'not answered'}${flagged ? ', flagged' : ''}`}
              onClick={() => onGo(i)}
              className={cx(
                'relative h-11 rounded border font-mono text-[15px] font-bold',
                shown ? (ok ? 'border-ctrl text-ctrl' : 'border-alert text-alert') : done ? 'border-data bg-data text-bg' : 'border-line text-mute',
                i === s.current && 'outline-2 outline-offset-2 outline-ink',
              )}
            >
              {i + 1}
              {shown && <span className="absolute right-1 bottom-0 text-xs">{ok ? '✓' : '✕'}</span>}
              {flagged && <span className="absolute -top-1 -right-1 size-3.5 rounded-full border-2 border-card bg-addr" />}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-mute">Blue is answered. A gold dot is flagged.</p>
    </>
  );
}

// ------------------------------------------------------------------ results

type Filter = 'all' | 'wrong' | 'flagged' | 'blank';

function Results({ exam, s, onSimulate }: { exam: Exam; s: Session; onSimulate: (q: Question) => void }) {
  const r = useMemo(() => score(s), [s]);
  const pct = Math.round((r.right / r.total) * 100);
  const [filter, setFilter] = useState<Filter>(r.right < r.total ? 'wrong' : 'all');
  const missed = s.order.filter((id) => !isRight(s, id));
  const list = s.order
    .map((id, i) => ({ id, i }))
    .filter(({ id }) => (filter === 'wrong' ? !!s.answers[id] && !isRight(s, id) : filter === 'flagged' ? s.flags.includes(id) : filter === 'blank' ? !s.answers[id] : true));
  const wrongCount = s.order.filter((id) => s.answers[id] && !isRight(s, id)).length;
  const topics = TOPICS.filter((t) => r.byTopic.has(t.id)).map((t) => ({ ...t, ...r.byTopic.get(t.id)! }));
  const weakest = [...topics].sort((a, b) => a.right / a.total - b.right / b.total)[0];

  const retry = () => {
    const now = Date.now();
    exam.setSession({ ...s, mode: 'practice', order: missed, answers: {}, checked: {}, flags: [], current: 0, startedAt: now, endsAt: null, submittedAt: null });
  };
  // The open question is kept in the session, so coming back from a lab lands on the same one.
  const open = s.current - 1;
  const opened = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // Back from a lab: return to the question that was open. Braces matter, because newer browsers
    // return a promise from scrollIntoView and React would take it for a cleanup function.
    opened.current?.scrollIntoView({ block: 'start' });
  }, []);
  const setOpen = (i: number) => exam.setSession({ ...s, current: open === i ? 0 : i + 1 });

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Panel>
          <h1 className="text-lg text-mute">Your result</h1>
          <p className="font-head text-7xl leading-none font-semibold text-data">{pct}%</p>
          <p className="mt-2 text-lg">{`${r.right} of ${r.total} right in ${clock((s.submittedAt! - s.startedAt) / 1000)}.`}</p>
          <p className="mt-1 text-mute">
            {missed.length === 0 ? 'Nothing to review.' : `Weakest topic: ${weakest.name}, ${weakest.right} of ${weakest.total} right. Revise ${weakest.lecture}.`}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {missed.length > 0 && <Button kind="main" onClick={retry}>{`Practise the ${missed.length} you missed`}</Button>}
            <Button onClick={() => exam.setSession(null)}>New paper</Button>
          </div>
        </Panel>
        <Panel title="By topic">
          <ul className="grid gap-2">
            {topics.map((t) => {
              const p = t.right / t.total;
              return (
                <li key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 sm:grid-cols-[15rem_1fr_3rem]">
                  <span className="text-[15px]">{t.name}</span>
                  <div className="order-3 col-span-2 h-3 overflow-hidden rounded-sm bg-well sm:order-none sm:col-span-1">
                    <div className="h-full rounded-r-sm bg-c1" style={{ width: `${p * 100}%` }} />
                  </div>
                  <span className="text-right font-mono font-bold">{`${t.right}/${t.total}`}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel
        title="Review"
        aside={
          <Seg
            hideLabel
            label="Show"
            value={filter}
            options={[
              { value: 'all', label: `All ${s.order.length}` },
              { value: 'wrong', label: `Wrong ${wrongCount}` },
              { value: 'blank', label: `Blank ${s.order.length - r.answered}` },
              { value: 'flagged', label: `Flagged ${s.flags.length}` },
            ]}
            onChange={setFilter}
          />
        }
      >
        {!list.length && <p className="text-mute">No questions in this group.</p>}
        <ol className="grid gap-2">
          {list.map(({ id, i }) => {
            const q = questionById.get(id)!;
            const ok = isRight(s, id);
            const isOpen = open === i;
            return (
              <li key={id} ref={isOpen ? opened : undefined} className="scroll-mt-20 rounded-md border border-line bg-well">
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(i)} className="grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-3 py-3 text-left">
                  <span className={cx('font-mono text-lg font-bold', ok ? 'text-ctrl' : s.answers[id] ? 'text-alert' : 'text-mute')}>{`${i + 1}${ok ? '✓' : s.answers[id] ? '✕' : '–'}`}</span>
                  <span className={cx('min-w-0', !isOpen && 'line-clamp-2')}>{isOpen ? topicById[q.topic].name : <Rich>{q.stem.split('\n')[0]}</Rich>}</span>
                  <span className="text-[15px] text-data">{isOpen ? 'Close' : 'Open'}</span>
                </button>
                {isOpen && (
                  <div className="border-t border-line bg-card p-4">
                    <QuestionView q={q} order={s.options[id]} answer={s.answers[id]} reveal />
                    <Feedback q={q} order={s.options[id]} answer={s.answers[id]} onSimulate={onSimulate} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </Panel>
    </div>
  );
}
