import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, cx, Note, Panel, Select, Slider } from '../components/ui';
import { PROGRAMS, programById } from '../data/programs';
import { hex } from '../lib/bits';
import { assemble, boot, type CpuState, IRQS, type Reg, tick } from '../lib/cpu';
import { useSaved } from '../lib/storage';
import { Datapath, focus } from './Datapath';

interface Saved {
  program: string;
  /** null while the program is the unedited preset. */
  source: string | null;
  speed: number;
  /** Steps already taken when the page opens. */
  autoSteps: number;
}

const LIMIT = 3000;

export function CpuSimulator() {
  const [cfg, setCfg] = useSaved<Saved>('cpu', { program: 'zxy', source: null, speed: 2, autoSteps: 9 });
  const program = programById(cfg.program);
  const source = cfg.source ?? program.source;
  const built = useMemo(() => assemble(source), [source]);
  const fresh = () => boot(built.mem, built.start);

  const [history, setHistory] = useState<CpuState[]>(() => {
    const h = [fresh()];
    for (let i = 0; i < cfg.autoSteps; i++) h.push(tick(h[h.length - 1]));
    return h;
  });
  const [running, setRunning] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(source);
  const state = history[history.length - 1];
  const prev = history.length > 1 ? history[history.length - 2] : null;
  const over = state.halted || !!state.fault || history.length > LIMIT;

  const reset = (next = built) => {
    setRunning(false);
    setHistory([boot(next.mem, next.start)]);
  };
  const step = () => setHistory((h) => (h[h.length - 1].halted || h[h.length - 1].fault || h.length > LIMIT ? h : [...h, tick(h[h.length - 1])]));
  const back = () => {
    setRunning(false);
    setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));
  };
  /** Finish the current instruction. */
  const stepInstruction = () =>
    setHistory((h) => {
      const out = [...h];
      do out.push(tick(out[out.length - 1]));
      while (out[out.length - 1].queue.length && !out[out.length - 1].fault && !out[out.length - 1].halted);
      return out;
    });

  const period = 1000 / cfg.speed;
  useEffect(() => {
    if (!running) return;
    if (over) return setRunning(false);
    const id = setTimeout(step, period);
    return () => clearTimeout(id);
  }, [running, history, period, over]);

  const raise = (irq: number) =>
    setHistory((h) => {
      const last = h[h.length - 1];
      return [...h.slice(0, -1), { ...last, pending: last.pending.map((p, i) => p || i === irq) }];
    });

  const choose = (id: string) => {
    const p = programById(id);
    setCfg((c) => ({ ...c, program: id, source: null, autoSteps: 0 }));
    setDraft(p.source);
    setEditing(false);
    reset(assemble(p.source));
  };
  const apply = () => {
    const next = assemble(draft);
    setCfg((c) => ({ ...c, source: draft === program.source ? null : draft, autoSteps: 0 }));
    reset(next);
    if (!next.errors.length) setEditing(false);
  };

  // Highlight the source line whose bytes hold the instruction now in progress.
  const active = useMemo(() => {
    for (let i = history.length - 1; i > 0; i--) {
      const l = history[i].last;
      if (l?.phase === 'interrupt') return -1;
      if (l?.stage === 'Stage 1') return built.lines.find((x) => x.address === l.value)?.line ?? -1;
    }
    return -1;
  }, [history, built]);

  const trace = history.slice(1).map((s) => ({ ...s.last!, clock: s.cycle, instr: s.current, n: s.instrCycles }));
  const log = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history.length]);

  const view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const v = view.current;
    if (v && v.scrollWidth > v.clientWidth) v.scrollTo({ left: focus(state) * v.scrollWidth - v.clientWidth / 2, behavior: 'smooth' });
  }, [state]);

  const last = state.last;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-[32px] sm:text-[38px]">CPU simulator</h1>
          <p className="mt-1 max-w-[70ch] text-mute">{program.about}</p>
        </div>
        <div className="w-full sm:w-80">
          <Select label="Program" value={cfg.program} options={PROGRAMS.map((p) => ({ value: p.id, label: p.title }))} onChange={choose} />
        </div>
      </div>

      <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:rounded-lg sm:border sm:border-line sm:bg-card sm:p-3">
        <div className="sticky top-[57px] max-[860px]:top-[45px] z-10 -mx-4 flex gap-2 max-[380px]:gap-1 border-y border-line bg-bg px-4 py-2 sm:contents">
        <Button kind="main" onClick={() => { setRunning(false); step(); }} disabled={over}>Step</Button>
        <Button onClick={() => setRunning((r) => !r)} disabled={over} className="min-w-20">{running ? 'Pause' : 'Run'}</Button>
          <Button onClick={back} disabled={history.length < 2}>Back</Button>
          <Button onClick={() => reset()} disabled={history.length < 2}>Reset</Button>
        </div>
        <Button onClick={stepInstruction} disabled={over || running}>Finish instruction</Button>
        <div className="w-full sm:ml-auto sm:w-56">
          <Slider label="Speed" min={0.5} max={10} step={0.5} value={cfg.speed} onChange={(speed) => setCfg((c) => ({ ...c, speed }))} show={`${cfg.speed} clocks/s`} />
        </div>
      </div>

      <div className="grid items-center gap-x-6 gap-y-1 rounded-lg border border-line bg-card px-4 py-3 md:min-h-24 md:grid-cols-[minmax(0,19rem)_1fr]" aria-live={running ? 'off' : 'polite'}>
        <div className="font-mono text-2xl font-bold break-words">
          {state.fault ? <span className="text-alert">Fault</span> : last ? last.rtl : 'Ready'}
        </div>
        <div>
          <p className={state.fault ? 'text-alert' : ''}>{state.fault ? `${state.fault}. ${last?.note ?? ''}` : (last?.note ?? 'Press Step to run the first microcycle.')}</p>
          <p className="text-sm text-mute">
            {last?.stage && `${last.stage} of the fetch-decode-execute slide. `}
            {last && (last.counted ? `Microcycle ${state.instrCycles} of ${last.phase === 'interrupt' ? 'the interrupt response' : 'this instruction'}. ` : 'Not a microcycle. ')}
            {`Clock ${state.cycle}.`}
            {state.halted && ' The program has halted.'}
          </p>
        </div>
      </div>

      <div ref={view} className="scroll-x rounded-lg border border-line bg-bg p-2">
        <Datapath state={state} prev={prev} stepId={history.length} ms={running ? Math.min(900, period * 0.85) : 900} />
      </div>
      <Registers s={state} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Program"
          aside={
            editing ? (
              <div className="flex gap-2">
                <Button kind="main" onClick={apply}>Assemble</Button>
                <Button onClick={() => { setDraft(source); setEditing(false); }}>Cancel</Button>
              </div>
            ) : (
              <Button onClick={() => { setDraft(source); setEditing(true); }}>Edit</Button>
            )
          }
        >
          {editing ? (
            <>
              <textarea
                aria-label="Assembly source"
                className="field h-72 py-3 font-mono text-[15px] leading-relaxed whitespace-pre"
                value={draft}
                spellCheck={false}
                onChange={(e) => setDraft(e.target.value)}
              />
              <Errors list={assemble(draft).errors} />
              <details className="mt-2 text-[15px]">
                <summary className="min-h-9 text-data">Instructions this CPU knows</summary>
                <p className="mt-1 font-mono text-sm leading-relaxed text-mute">
                  MVI r,n · MOV A,r · MOV r,A · LDA [n] · STA [n] · LDA [DP] · STA [DP] · ADD/SUB/AND/OR/XOR r, n or [n] · ADD [n],A · CMP r or n · JMP, JZ, JNZ, JC, JNC, JN, JP, JV n · CALL n · RET · PUSH/POP A, B, C · OUT n · EI · DI · RETI · NOP · HLT · ORG n · DB n,n
                </p>
              </details>
            </>
          ) : (
            <>
              <Errors list={built.errors} />
              <ol className="scroll-x max-h-80 overflow-y-auto rounded-md bg-well py-2 font-mono text-[15px] leading-relaxed">
                {source.split('\n').map((line, i) => {
                  const addr = built.lines.find((x) => x.line === i)?.address;
                  return (
                    <li key={i} className={cx('flex gap-4 px-3 whitespace-pre', i === active && 'bg-raise')}>
                      <span className="w-6 shrink-0 text-addr">{addr === undefined ? '' : hex(addr)}</span>
                      <span className={i === active ? 'text-ink' : 'text-mute'}>{line || ' '}</span>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </Panel>

        <Panel title="Microcycle trace">
          <ol ref={log} className="h-64 overflow-y-auto rounded-md bg-well py-2 font-mono text-[15px]">
            {!trace.length && <li className="px-3 text-mute">Each microcycle is listed here as it runs.</li>}
            {trace.slice(-300).map((x, i, all) => (
              <li key={i} className={cx('grid grid-cols-[2.5rem_1fr] gap-3 px-3 py-0.5', i === all.length - 1 && 'bg-raise', x.counted && x.n === 1 && i > 0 && 'border-t border-line')}>
                <span className="text-right text-mute">{x.counted ? x.n : ''}</span>
                <span className={x.phase === 'interrupt' ? 'text-alert' : x.counted ? '' : 'text-ctrl'}>{x.counted ? x.rtl : `decode: ${state.fault && i === all.length - 1 ? '?' : x.instr}`}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <h4 className="mb-2 font-semibold">Interrupt requests</h4>
            <div className="flex flex-wrap gap-2">
              {IRQS.map((q, i) => (
                <Button key={q.name} onClick={() => raise(i)} disabled={over || state.pending[i]}>
                  {q.name} <span className="font-mono text-sm text-addr">{hex(q.vector)}h</span>
                </Button>
              ))}
            </div>
            <p className="mt-2 text-sm text-mute">
              {state.iff ? 'Interrupts are on. A request is taken when the current instruction ends.' : 'Interrupts are off, so a request stays pending until the program runs EI.'}
            </p>
          </div>
        </Panel>
      </div>
      <Note>
        The layout follows the block diagram in Lecture 4. Opcodes are 8085-style, but addresses are 8 bits wide so that every value fits on screen. After SUB and CMP, C = 1 means a borrow.
      </Note>
    </div>
  );
}

const Errors = ({ list }: { list: { line: number; message: string }[] }) =>
  list.length ? (
    <ul className="my-2 text-[15px] text-alert" role="alert">
      {list.slice(0, 4).map((e, i) => (
        <li key={i}>{`Line ${e.line + 1}: ${e.message}`}</li>
      ))}
    </ul>
  ) : null;

/** Phones cannot read the whole diagram at once, so the registers are repeated as text. */
function Registers({ s }: { s: CpuState }) {
  const names: [string, Reg][] = [['PC', 'PC'], ['MAR', 'MAR'], ['MDR', 'MDR'], ['IR', 'IR'], ['A', 'A'], ['TmpR', 'TMP'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'E'], ['DP', 'DP'], ['SP', 'SP']];
  return (
    <dl className="grid grid-cols-4 gap-2 md:hidden">
      {names.map(([n, r]) => (
        <div key={n} className={cx('rounded-md border bg-card px-2 py-1', s.last?.changed.includes(r) ? 'border-alert' : 'border-line')}>
          <dt className="text-sm text-mute">{n}</dt>
          <dd className={cx('font-mono text-lg font-bold', ['PC', 'MAR', 'DP', 'SP'].includes(n) ? 'text-addr' : 'text-data')}>{hex(s.regs[r])}</dd>
        </div>
      ))}
      <div className="col-span-4 flex justify-between rounded-md border border-line bg-card px-3 py-2 font-mono">
        {(['C', 'Z', 'N', 'V', 'P'] as const).map((f) => (
          <span key={f} className={s.last?.changed.includes(f) ? 'text-alert' : s.psw[f] ? 'text-ctrl' : 'text-mute'}>{`${f}=${s.psw[f]}`}</span>
        ))}
      </div>
    </dl>
  );
}
