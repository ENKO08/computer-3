// The MATLAB Lab page: a quick "type a function, see the figure" box, then a MATLAB desktop with an
// editor, figure windows, the Command Window and the Workspace, and examples tied to the lessons.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Figure, Interp } from '../engine/index';
import { FigureView, savePng, type Marks } from './FigureView';
import { Editor } from './Editor';
import { runScript, workspace, type VarRow } from './session';
import { QuickSignals } from './QuickSignals';
import { QuickControl } from './QuickControl';
import { CopyButton, OutputText, useWidth, type LogLine } from './bits';
import { REFERENCE } from './reference';

export interface LabExample { id: string; title: string; lesson: string; blurb: string; code: string }
export interface LabProps {
  kind: 'signals' | 'control';
  courseName: string;
  examples: LabExample[];
  lessons: { id: string; title: string }[];
  initial?: string | null;
}

export function MatlabLab({ kind, courseName, examples, lessons, initial }: LabProps) {
  const first = examples.find((e) => e.id === initial) ?? examples[0];
  const [exId, setExId] = useState(first.id);
  const [code, setCode] = useState(first.code);
  const [log, setLog] = useState<LogLine[]>([]);
  const [figs, setFigs] = useState<Figure[]>([]);
  const [tab, setTab] = useState(0);
  const [errLine, setErrLine] = useState<number | null>(null);
  const [vars, setVars] = useState<VarRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [marks, setMarks] = useState<Marks>({ peak: false, settle: false, rise: false, final: false });
  const ip = useRef<Interp | null>(null);
  const desk = useRef<HTMLDivElement>(null);
  const [figBox, figW] = useWidth();
  const figHolder = useRef<HTMLDivElement>(null);
  const ex = examples.find((e) => e.id === exId);
  const lessonTitle = (id: string) => lessons.find((l) => l.id === id)?.title;

  const run = (src = code, scroll = false) => {
    setBusy(true);
    // let the button show its state before the work starts
    setTimeout(() => {
      const { ip: s, ran } = runScript(src);
      ip.current = s;
      setLog([{ kind: 'cmd', text: 'untitled' }, ...ran.out]);
      setFigs(ran.figs);
      setTab(Math.max(0, ran.figs.length - 1));
      setErrLine(ran.errorLine);
      setVars(workspace(s));
      setBusy(false);
      if (scroll) desk.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 10);
  };
  const command = (cmd: string) => {
    const s = ip.current ?? (ip.current = runScript('').ip);
    const { ran } = runScript(cmd, s, true);
    setLog((l) => (ran.cleared ? ran.out : [...l, { kind: 'cmd', text: cmd }, ...ran.out]));
    setFigs(ran.figs);
    if (ran.figs.length) setTab(Math.max(0, Math.min(ran.figs.length - 1, s.plot.current)));
    setVars(workspace(s));
  };
  const choose = (id: string) => {
    const e = examples.find((x) => x.id === id);
    if (!e) return;
    setExId(id);
    setCode(e.code);
    run(e.code);
  };
  const openCode = (c: string) => {
    setExId('');
    setCode(c);
    run(c, true);
  };
  useEffect(() => {
    run(first.code, !!initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (initial && initial !== exId && examples.some((e) => e.id === initial)) choose(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const fig = figs[Math.min(tab, figs.length - 1)];
  const hasMarks = !!fig?.axes.some((a) => a.stepMarks?.length);
  const grouped = useMemo(() => {
    const out: { lesson: string; items: LabExample[] }[] = [];
    for (const e of examples) {
      const g = out.find((x) => x.lesson === e.lesson);
      if (g) g.items.push(e); else out.push({ lesson: e.lesson, items: [e] });
    }
    return out;
  }, [examples]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-8 lg:px-6">
      <header className="mb-8 max-w-3xl">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">MATLAB Lab · {courseName}</div>
        <h1 className="text-[1.9rem] font-semibold leading-tight text-ink sm:text-[2.2rem]">Type a function. See it the way MATLAB draws it.</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-dim">
          This lab runs MATLAB code in your browser, with no installation or licence. It knows the commands this course uses: {kind === 'signals' ? 'plot, stem, fplot, conv, filter, fft, residue, laplace, ztrans' : 'tf, feedback, step, stepinfo, bode, margin, rlocus, nyquist, pzmap'} and the rest of everyday MATLAB. The code is real MATLAB, so you can copy it into MATLAB itself.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[12.5px]">
          <a href="https://matlab.mathworks.com/" target="_blank" rel="noreferrer" className="rounded-md border border-white/12 px-3 py-1.5 font-medium text-ink-dim hover:border-white/25 hover:text-ink">Open MATLAB Online ↗</a>
          <a href="#matlab-ref" onClick={(e) => { e.preventDefault(); document.getElementById('matlab-ref')?.scrollIntoView({ behavior: 'smooth' }); }} className="rounded-md border border-white/12 px-3 py-1.5 font-medium text-ink-dim hover:border-white/25 hover:text-ink">What the lab understands</a>
        </div>
      </header>

      <section className="mb-10 rounded-2xl border border-white/[0.08] bg-bg-panel p-4 sm:p-6" aria-labelledby="quick-h">
        <h2 id="quick-h" className="mb-1 text-[1.15rem] font-semibold text-ink">{kind === 'signals' ? 'Plot a signal' : 'Plot a transfer function'}</h2>
        <p className="mb-5 text-[13.5px] text-ink-dim">{kind === 'signals' ? 'Type x(t) or x[n]. The figure redraws as you type; the code below it is what MATLAB runs.' : 'Type G(s) and pick a plot. The figure and the Command Window update as you type.'}</p>
        {kind === 'signals' ? <QuickSignals onOpen={openCode} /> : <QuickControl onOpen={openCode} />}
      </section>

      <section ref={desk} className="scroll-mt-20" aria-labelledby="desk-h">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="desk-h" className="text-[1.15rem] font-semibold text-ink">MATLAB editor</h2>
            <p className="text-[13.5px] text-ink-dim">Write a script, or start from an example for each lesson. Run starts fresh, like <span className="font-mono text-ink">clc; clear; close all</span>.</p>
          </div>
          <label className="flex min-w-0 items-center gap-2 text-[12.5px] text-ink-dim">
            <span className="shrink-0">Example</span>
            <select value={exId} onChange={(e) => choose(e.target.value)} className="min-w-0 max-w-[320px] rounded-md border border-white/12 bg-bg px-2 py-1.5 text-[13px] text-ink outline-none focus:border-accent/60">
              {!exId && <option value="">Your code</option>}
              {grouped.map((g) => (
                <optgroup key={g.lesson} label={lessonTitle(g.lesson) ?? g.lesson}>
                  {g.items.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
        {ex && (
          <div className="mb-3 flex flex-col gap-1 rounded-lg border border-accent/20 bg-accent/[0.05] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-dim sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3">
            <span className="font-semibold text-ink">{ex.title}</span>
            <span className="min-w-0 sm:flex-1">{ex.blurb}</span>
            {lessonTitle(ex.lesson) && <a href={`#l-${ex.lesson}`} className="shrink-0 text-accent hover:underline">Lesson: {lessonTitle(ex.lesson)} →</a>}
          </div>
        )}
        <div className="grid gap-4 rounded-2xl border border-[#BDBDBD] bg-[#EDEDED] p-2.5 shadow-glow sm:p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => run(code)} disabled={busy} className="inline-flex items-center gap-1.5 rounded-md border border-[#2A7A2A] bg-[#3B9B3B] px-3 py-1.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[#348A34] disabled:opacity-70">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2 1 L11 6 L2 11 Z" fill="currentColor" /></svg>
                {busy ? 'Running…' : 'Run'}
              </button>
              <span className="hidden text-[11.5px] text-[#555] sm:inline">Ctrl+Enter</span>
              <span className="ml-auto flex items-center gap-2">
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[11.5px] text-[#333] ring-1 ring-[#CFCFCF]">untitled.m</span>
                <button onClick={() => { const e = examples.find((x) => x.id === exId); if (e) setCode(e.code); }} disabled={!ex || code === ex.code} className="rounded-md border border-[#B5B5B5] bg-white px-2.5 py-1 text-[12px] text-[#333] hover:bg-[#F6F6F6] disabled:opacity-40">Reset</button>
                <LightCopy text={code} />
              </span>
            </div>
            <Editor value={code} onChange={(v) => { setCode(v); if (errLine) setErrLine(null); }} onRun={() => run()} errorLine={errLine} minRows={16} />
            <div className="overflow-hidden rounded-md border border-[#C8C8C8] bg-white">
              <div className="flex items-center justify-between border-b border-[#E2E2E2] bg-[#F5F5F5] px-3 py-1.5 text-[12px] font-semibold text-[#333]">
                <span>Command Window</span>
                <button onClick={() => setLog([])} className="font-normal text-[#666] hover:text-black">Clear</button>
              </div>
              <CommandWindow log={log} onCommand={command} />
            </div>
          </div>
          <div className="min-w-0 space-y-2.5">
            {figs.length > 1 && (
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Figures">
                {figs.map((f, i) => (
                  <button key={f.id} role="tab" aria-selected={i === tab} onClick={() => setTab(i)} className={`rounded-t-md border border-b-0 px-3 py-1 text-[12px] ${i === tab ? 'border-[#C8C8C8] bg-[#E6E6E6] font-semibold text-black' : 'border-transparent text-[#555] hover:text-black'}`}>Figure {f.id}</button>
                ))}
              </div>
            )}
            <div ref={figBox} className="min-w-0">
              <div ref={figHolder}>
                {fig ? <FigureView fig={fig} width={Math.min(figW, 720)} marks={marks} /> : (
                  <div className="flex aspect-[4/3] max-w-[720px] flex-col items-center justify-center gap-1 rounded-md border border-dashed border-[#BBB] bg-[#F0F0F0] text-center text-[13px] text-[#666]">
                    <span>No figure yet</span>
                    <span className="text-[12px]">Plot commands such as plot, stem, step or bode open one here.</span>
                  </div>
                )}
              </div>
            </div>
            {fig && (
              <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#333]">
                {hasMarks && <>
                  <span className="mr-0.5 text-[#555]">Characteristics:</span>
                  {(['peak', 'settle', 'rise', 'final'] as const).map((k) => (
                    <button key={k} onClick={() => setMarks({ ...marks, [k]: !marks[k] })} aria-pressed={marks[k]} className={`rounded-full border px-2.5 py-0.5 ${marks[k] ? 'border-[#0072BD] bg-[#0072BD] text-white' : 'border-[#B5B5B5] bg-white hover:bg-[#F6F6F6]'}`}>
                      {k === 'peak' ? 'Peak response' : k === 'settle' ? 'Settling time' : k === 'rise' ? 'Rise time' : 'Steady state'}
                    </button>
                  ))}
                </>}
                <span className="text-[11.5px] text-[#666]">Point at a line to read its values.</span>
                <button onClick={() => { const all = figHolder.current?.querySelectorAll('svg'); const s = all?.[all.length - 1] as SVGSVGElement | undefined; if (s) savePng(s, `figure${fig.id}.png`).catch(() => {}); }} className="ml-auto rounded-md border border-[#B5B5B5] bg-white px-2.5 py-1 hover:bg-[#F6F6F6]">Save PNG</button>
              </div>
            )}
            <div className="overflow-hidden rounded-md border border-[#C8C8C8] bg-white">
              <div className="border-b border-[#E2E2E2] bg-[#F5F5F5] px-3 py-1.5 text-[12px] font-semibold text-[#333]">Workspace</div>
              {vars.length ? (
                <table className="w-full text-left font-mono text-[12px] text-black">
                  <thead><tr className="text-[11px] text-[#666]"><th className="px-3 py-1 font-normal">Name</th><th className="px-3 py-1 font-normal">Value</th></tr></thead>
                  <tbody>
                    {vars.map((v) => (
                      <tr key={v.name} className="border-t border-[#F0F0F0]"><td className="px-3 py-1 align-top">{v.name}</td><td className="max-w-0 truncate px-3 py-1" title={v.value}>{v.value}</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="px-3 py-2 text-[12px] text-[#777]">Variables appear here after a run.</p>}
            </div>
          </div>
        </div>
      </section>

      <section id="matlab-ref" className="mt-12 scroll-mt-20" aria-labelledby="ref-h">
        <h2 id="ref-h" className="mb-1 text-[1.15rem] font-semibold text-ink">What the lab understands</h2>
        <p className="mb-5 max-w-3xl text-[13.5px] leading-relaxed text-ink-dim">A teaching subset of MATLAB, chosen for {courseName}. If a name is missing the Command Window says so and suggests a near match; the code still runs in MATLAB itself.</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {REFERENCE.map((g) => (
            <div key={g.title} className="rounded-xl border border-white/[0.08] bg-bg-panel p-4">
              <h3 className="mb-2 text-[13px] font-semibold text-ink">{g.title}</h3>
              <p className="font-mono text-[12px] leading-[1.75] text-ink-dim">{g.names.join('  ')}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 max-w-3xl rounded-xl border border-white/[0.08] bg-bg-panel p-4 text-[13px] leading-relaxed text-ink-dim">
          <h3 className="mb-1.5 font-semibold text-ink">Where it differs from MATLAB</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>No 3-D plots, Simulink, apps or file input; scripts cannot pause for <span className="font-mono">input</span>.</li>
            <li>One model, or one symbolic expression, per variable: arrays of models (<span className="font-mono">[G1 G2]</span>) and symbolic arrays are not supported. Substituting a vector with <span className="font-mono">subs</span> gives numbers directly.</li>
            <li><span className="font-mono">stepinfo</span> measures the exact response, so it can differ from MATLAB in the fourth significant figure (MATLAB measures on samples). <span className="font-mono">rand</span> follows MATLAB's default generator; <span className="font-mono">randn</span> gives different numbers.</li>
            <li>Symbolic results print in MATLAB's style; for unusual expressions the form can differ while the value is the same.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function LightCopy({ text }: { text: string }) {
  return <span className="[&>button]:border-[#B5B5B5] [&>button]:bg-white [&>button]:text-[#333] [&>button:hover]:bg-[#F6F6F6]"><CopyButton text={text} /></span>;
}

function CommandWindow({ log, onCommand }: { log: LogLine[]; onCommand: (c: string) => void }) {
  const [cmd, setCmd] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight; }, [log]);
  return (
    <div>
      <div ref={box} className="max-h-[260px] min-h-[110px] overflow-auto px-3 py-2">
        <OutputText chunks={log} />
      </div>
      <div className="flex items-center gap-1.5 border-t border-[#EDEDED] px-3 py-1.5 font-mono text-[12.5px]">
        <span className="select-none text-[#6E6E6E]">&gt;&gt;</span>
        <input
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && cmd.trim()) { onCommand(cmd); setHist([cmd, ...hist].slice(0, 50)); setHi(-1); setCmd(''); }
            else if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); const k = Math.min(hist.length - 1, hi + 1); setHi(k); setCmd(hist[k]); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); const k = hi - 1; setHi(k); setCmd(k >= 0 ? hist[k] : ''); }
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Command Window input"
          placeholder="type a command, e.g. x = 2*pi"
          className="min-w-0 flex-1 bg-transparent text-black outline-none placeholder:text-[#AAA]"
        />
      </div>
    </div>
  );
}
