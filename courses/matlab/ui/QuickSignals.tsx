// "Type a function, see the waveform": up to three signals x(t) or x[n], drawn by the MATLAB engine
// exactly as MATLAB would draw them, with the MATLAB code that makes the figure.
import { useEffect, useMemo, useState } from 'react';
import { FigureView } from './FigureView';
import { CodeBlock } from './Editor';
import { runScript, type Ran } from './session';
import { buildSignalCode, NAMES } from './build';
import { useWidth, CopyButton, OutputText } from './bits';

interface Preset { label: string; mode: 'ct' | 'dt'; fns: string[]; lo: number; hi: number }
const PRESETS: Preset[] = [
  { label: 'Damped cosine', mode: 'ct', fns: ['exp(-2*t).*cos(2*pi*t).*u(t)'], lo: -1, hi: 3 },
  { label: 'Step and ramp', mode: 'ct', fns: ['u(t - 1)', 'r(t)'], lo: -1, hi: 3 },
  { label: 'Pulse, shifted and stretched', mode: 'ct', fns: ['rect(t)', 'rect((t - 1)/2)'], lo: -2, hi: 3 },
  { label: 'Triangle', mode: 'ct', fns: ['tri(t)'], lo: -2, hi: 2 },
  { label: 'sinc', mode: 'ct', fns: ['sinc(t)'], lo: -5, hi: 5 },
  { label: 'Square wave', mode: 'ct', fns: ['square(2*pi*t)'], lo: 0, hi: 3 },
  { label: 'Fourier series, 3 terms', mode: 'ct', fns: ['square(2*pi*t)', '(4/pi)*(sin(2*pi*t) + sin(6*pi*t)/3 + sin(10*pi*t)/5)'], lo: 0, hi: 2 },
  { label: 'AM signal', mode: 'ct', fns: ['(1 + 0.5*cos(2*pi*t)).*cos(20*pi*t)'], lo: 0, hi: 2 },
  { label: '(0.8)^n u[n]', mode: 'dt', fns: ['0.8.^n.*u(n)'], lo: -5, hi: 20 },
  { label: 'cos(πn/4)', mode: 'dt', fns: ['cos(pi*n/4)'], lo: -8, hi: 16 },
  { label: 'Impulses', mode: 'dt', fns: ['delta(n - 2) + 0.5*delta(n + 1)'], lo: -5, hi: 5 },
  { label: 'Pulse u[n] − u[n−5]', mode: 'dt', fns: ['u(n) - u(n - 5)'], lo: -3, hi: 10 },
];

export function QuickSignals({ onOpen }: { onOpen: (code: string) => void }) {
  const [mode, setMode] = useState<'ct' | 'dt'>('ct');
  const [fns, setFns] = useState<string[]>([PRESETS[0].fns[0]]);
  const [lo, setLo] = useState('-1');
  const [hi, setHi] = useState('3');
  const [ran, setRan] = useState<Ran | null>(null);
  const [box, width] = useWidth();
  const built = useMemo(() => buildSignalCode(mode, fns, Number(lo), Number(hi)), [mode, fns, lo, hi]);
  useEffect(() => {
    if (built.error || !built.code) { setRan(null); return; }
    const t = setTimeout(() => setRan(runScript(built.code).ran), 250);
    return () => clearTimeout(t);
  }, [built]);
  const errText = built.error ?? (ran && !ran.ok ? ran.out.filter((c) => c.kind === 'err').map((c) => c.text).join('').replace(/\n\nError in untitled \(line \d+\)\n?/, '').trim() : null);
  const hint = ran && !ran.ok ? ran.out.filter((c) => c.kind === 'hint').map((c) => c.text).join(' ').trim() : '';
  const fig = ran?.figs[0];
  const v = mode === 'ct' ? 't' : 'n';
  const load = (p: Preset) => { setMode(p.mode); setFns(p.fns); setLo(String(p.lo)); setHi(String(p.hi)); };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <div className="min-w-0 space-y-4">
        <div className="inline-flex rounded-lg border border-white/10 bg-bg p-0.5 text-[13px]" role="tablist" aria-label="Kind of signal">
          {(['ct', 'dt'] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); if (m !== mode) { const p = PRESETS.find((x) => x.mode === m)!; load(p); } }} className={`rounded-md px-3 py-1.5 font-medium transition-colors ${mode === m ? 'bg-accent/[0.16] text-accent' : 'text-ink-dim hover:text-ink'}`}>
              {m === 'ct' ? 'Continuous x(t)' : 'Discrete x[n]'}
            </button>
          ))}
        </div>
        <div className="space-y-2.5">
          {fns.map((f, k) => (
            <label key={k} className="block">
              <span className="mb-1 flex items-center justify-between text-[12px] font-medium text-ink-dim">
                <span><span className="font-mono text-ink">{NAMES[k]}{mode === 'ct' ? '(t)' : '[n]'}</span> =</span>
                {k > 0 && <button onClick={() => setFns(fns.filter((_, i) => i !== k))} className="text-[11.5px] text-ink-mute hover:text-co">remove</button>}
              </span>
              <input
                value={f}
                onChange={(e) => setFns(fns.map((x, i) => (i === k ? e.target.value : x)))}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                className={`w-full rounded-lg border bg-bg px-3 py-2.5 font-mono text-[14px] text-ink outline-none transition-colors focus:border-accent/60 ${built.errorAt === k || (errText && k === 0 && built.errorAt < 0 && fns.length === 1) ? 'border-co/60' : 'border-white/10'}`}
                placeholder={mode === 'ct' ? 'exp(-2*t).*u(t)' : '0.8.^n.*u(n)'}
                aria-label={`${NAMES[k]}(${v})`}
              />
            </label>
          ))}
          {fns.length < 3 && (
            <button onClick={() => setFns([...fns, mode === 'ct' ? 'cos(2*pi*t)' : 'u(n - 3)'])} className="text-[12.5px] font-medium text-accent hover:underline">+ Add a signal to compare</button>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-3 text-[12.5px] text-ink-dim">
          <label>from {v} =<input value={lo} onChange={(e) => setLo(e.target.value)} inputMode="decimal" className="ml-1.5 w-20 rounded-md border border-white/10 bg-bg px-2 py-1.5 font-mono text-[13px] text-ink outline-none focus:border-accent/60" /></label>
          <label>to {v} =<input value={hi} onChange={(e) => setHi(e.target.value)} inputMode="decimal" className="ml-1.5 w-20 rounded-md border border-white/10 bg-bg px-2 py-1.5 font-mono text-[13px] text-ink outline-none focus:border-accent/60" /></label>
        </div>
        {errText && (
          <div className="rounded-lg border border-co/30 bg-co/[0.07] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#FFB4AE]" role="alert">
            <span className="font-semibold">MATLAB would stop here: </span>{errText}
            {hint && <div className="mt-1 text-ink-dim">{hint}</div>}
          </div>
        )}
        {!!built.notes.length && (
          <ul className="space-y-1 text-[12.5px] leading-relaxed text-ink-dim">
            {built.notes.map((n) => <li key={n} className="flex gap-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-accent" />{n}</li>)}
          </ul>
        )}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Try one</div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => load(p)} className="rounded-full border border-white/10 px-2.5 py-1 text-[12px] text-ink-dim transition-colors hover:border-accent/50 hover:text-ink">{p.label}</button>
            ))}
          </div>
        </div>
        <details className="text-[12.5px] leading-relaxed text-ink-dim">
          <summary className="cursor-pointer select-none font-medium text-ink">What you can type</summary>
          <div className="mt-2 space-y-1.5">
            <p>Any MATLAB expression in <span className="font-mono text-ink">{v}</span>: <span className="font-mono">exp</span>, <span className="font-mono">sin</span>, <span className="font-mono">cos</span>, <span className="font-mono">abs</span>, <span className="font-mono">sinc</span>, <span className="font-mono">square</span>, <span className="font-mono">sawtooth</span>, <span className="font-mono">heaviside</span>, <span className="font-mono">rectpuls</span>, <span className="font-mono">tripuls</span>, <span className="font-mono">pi</span>.</p>
            <p>Shortcuts the code defines for you: <span className="font-mono text-ink">u({v})</span> step, <span className="font-mono text-ink">r(t)</span> ramp, <span className="font-mono text-ink">rect(t)</span>, <span className="font-mono text-ink">tri(t)</span>{mode === 'dt' && <>, <span className="font-mono text-ink">delta(n)</span></>}.</p>
            <p>Textbook habits are fine here (2t, e^(-t), x[n−1]); the notes say what MATLAB needs instead.</p>
          </div>
        </details>
      </div>
      <div className="min-w-0 space-y-3">
        <div ref={box} className="min-w-0">
          {fig ? <FigureView fig={fig} width={Math.min(width, 640)} /> : <div className="flex aspect-[4/3] max-w-[640px] items-center justify-center rounded-md border border-dashed border-white/10 text-[13px] text-ink-mute">{errText ? 'Fix the expression to see the figure' : 'Drawing…'}</div>}
        </div>
        {built.code && (
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">The MATLAB code for this figure</span>
              <span className="flex gap-2">
                <CopyButton text={built.code} />
                <button onClick={() => onOpen(built.code)} className="rounded-md border border-accent/40 px-2.5 py-1 text-[12px] font-medium text-accent hover:bg-accent/10">Open in the editor</button>
              </span>
            </div>
            <CodeBlock code={built.code} />
          </div>
        )}
        {ran && ran.ok && ran.out.some((c) => c.kind === 'warn') && <OutputText chunks={ran.out.filter((c) => c.kind === 'warn')} />}
      </div>
    </div>
  );
}
