// "Type G(s), see the response": a transfer function drawn as a step, impulse, Bode, root locus,
// Nyquist or pole-zero plot by the MATLAB engine, with the code and the Command Window output.
import { useEffect, useMemo, useState } from 'react';
import { FigureView, type Marks } from './FigureView';
import { CodeBlock } from './Editor';
import { runScript, type Ran } from './session';
import { buildControlCode, type Plot } from './build';
import { useWidth, CopyButton, OutputText } from './bits';

const PLOTS: { id: Plot; label: string }[] = [
  { id: 'step', label: 'Step' },
  { id: 'cl', label: 'Closed-loop step' },
  { id: 'impulse', label: 'Impulse' },
  { id: 'bode', label: 'Bode' },
  { id: 'margin', label: 'Margins' },
  { id: 'rlocus', label: 'Root locus' },
  { id: 'nyquist', label: 'Nyquist' },
  { id: 'pzmap', label: 'Pole-zero map' },
];
interface Preset { label: string; g: string; plot: Plot }
const PRESETS: Preset[] = [
  { label: 'First order', g: '1/(2*s + 1)', plot: 'step' },
  { label: 'Second order, ζ = 0.3', g: '4/(s^2 + 1.2*s + 4)', plot: 'step' },
  { label: 'With a zero', g: '(s + 3)/(s^2 + 3*s + 2)', plot: 'step' },
  { label: 'Unity feedback, type 1', g: '10/(s*(s + 2))', plot: 'cl' },
  { label: 'Third order loop', g: '1/(s*(s + 1)*(s + 2))', plot: 'margin' },
  { label: 'Root locus with a zero', g: '(s + 2)/(s*(s + 1)*(s + 3))', plot: 'rlocus' },
  { label: 'Lightly damped', g: '100/(s^2 + 2*s + 100)', plot: 'bode' },
  { label: 'Unstable pole', g: '1/((s - 1)*(s + 2))', plot: 'pzmap' },
  { label: 'Nyquist of a lag', g: '2/((s + 1)^3)', plot: 'nyquist' },
];

export function QuickControl({ onOpen }: { onOpen: (code: string) => void }) {
  const [mode, setMode] = useState<'expr' | 'nd'>('expr');
  const [g, setG] = useState(PRESETS[1].g);
  const [num, setNum] = useState('[4]');
  const [den, setDen] = useState('[1 1.2 4]');
  const [plot, setPlot] = useState<Plot>('step');
  const [grid, setGrid] = useState(true);
  const [marks, setMarks] = useState<Marks>({ peak: true, settle: true, rise: false, final: true });
  const [ran, setRan] = useState<Ran | null>(null);
  const [box, width] = useWidth();
  const built = useMemo(() => buildControlCode(mode, g, num, den, plot, grid), [mode, g, num, den, plot, grid]);
  useEffect(() => {
    if (built.error || !built.code) { setRan(null); return; }
    const t = setTimeout(() => setRan(runScript(built.code).ran), 250);
    return () => clearTimeout(t);
  }, [built]);
  const errText = built.error ?? (ran && !ran.ok ? ran.out.filter((c) => c.kind === 'err').map((c) => c.text).join('').replace(/\n\nError in untitled \(line \d+\)\n?/, '').trim() : null);
  const hint = ran && !ran.ok ? ran.out.filter((c) => c.kind === 'hint').map((c) => c.text).join(' ') : '';
  const fig = ran?.figs[0];
  const hasMarks = !!fig?.axes.some((a) => a.stepMarks?.length);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <div className="min-w-0 space-y-4">
        <div className="inline-flex rounded-lg border border-white/10 bg-bg p-0.5 text-[13px]" role="tablist" aria-label="How to enter G(s)">
          {(['expr', 'nd'] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1.5 font-medium transition-colors ${mode === m ? 'bg-accent/[0.16] text-accent' : 'text-ink-dim hover:text-ink'}`}>
              {m === 'expr' ? 'G(s) in s' : 'Numerator / denominator'}
            </button>
          ))}
        </div>
        {mode === 'expr' ? (
          <label className="block">
            <span className="mb-1 block text-[12px] font-medium text-ink-dim"><span className="font-mono text-ink">G(s)</span> =</span>
            <input value={g} onChange={(e) => setG(e.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="G(s)"
              className={`w-full rounded-lg border bg-bg px-3 py-2.5 font-mono text-[14px] text-ink outline-none focus:border-accent/60 ${errText ? 'border-co/60' : 'border-white/10'}`} placeholder="10/(s^2 + 2*s + 10)" />
          </label>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block"><span className="mb-1 block text-[12px] font-medium text-ink-dim">num</span><input value={num} onChange={(e) => setNum(e.target.value)} spellCheck={false} className="w-full rounded-lg border border-white/10 bg-bg px-3 py-2.5 font-mono text-[14px] text-ink outline-none focus:border-accent/60" /></label>
            <label className="block"><span className="mb-1 block text-[12px] font-medium text-ink-dim">den</span><input value={den} onChange={(e) => setDen(e.target.value)} spellCheck={false} className="w-full rounded-lg border border-white/10 bg-bg px-3 py-2.5 font-mono text-[14px] text-ink outline-none focus:border-accent/60" /></label>
          </div>
        )}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Plot</div>
          <div className="flex flex-wrap gap-1.5">
            {PLOTS.map((p) => (
              <button key={p.id} onClick={() => setPlot(p.id)} aria-pressed={plot === p.id} className={`rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${plot === p.id ? 'border-accent/60 bg-accent/[0.14] text-accent' : 'border-white/10 text-ink-dim hover:text-ink'}`}>{p.label}</button>
            ))}
          </div>
          <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-ink-dim">
            <input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} className="accent-[rgb(var(--accent))]" />
            {plot === 'rlocus' || plot === 'pzmap' ? 'sgrid (damping lines and frequency circles)' : 'grid on'}
          </label>
        </div>
        {errText && (
          <div className="rounded-lg border border-co/30 bg-co/[0.07] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#FFB4AE]" role="alert">
            <span className="font-semibold">MATLAB would stop here: </span>{errText}
            {hint && <div className="mt-1 text-ink-dim">{hint}</div>}
          </div>
        )}
        {built.note && <p className="text-[12.5px] text-ink-dim">{built.note}</p>}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Try one</div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => { setMode('expr'); setG(p.g); setPlot(p.plot); }} className="rounded-full border border-white/10 px-2.5 py-1 text-[12px] text-ink-dim transition-colors hover:border-accent/50 hover:text-ink">{p.label}</button>
            ))}
          </div>
        </div>
        {ran && ran.ok && (
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Command Window</div>
            <div className="max-h-[300px] overflow-auto rounded-md border border-[#D6D6D6] bg-white px-3 py-2"><OutputText chunks={ran.out} /></div>
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-3">
        {hasMarks && (
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
            <span className="mr-1 text-ink-mute">Characteristics:</span>
            {(['peak', 'settle', 'rise', 'final'] as const).map((k) => (
              <button key={k} onClick={() => setMarks({ ...marks, [k]: !marks[k] })} aria-pressed={marks[k]} className={`rounded-full border px-2.5 py-0.5 transition-colors ${marks[k] ? 'border-accent/60 bg-accent/[0.14] text-accent' : 'border-white/10 text-ink-dim hover:text-ink'}`}>
                {k === 'peak' ? 'Peak response' : k === 'settle' ? 'Settling time' : k === 'rise' ? 'Rise time' : 'Steady state'}
              </button>
            ))}
          </div>
        )}
        <div ref={box} className="min-w-0">
          {fig ? <FigureView fig={fig} width={Math.min(width, 640)} marks={marks} /> : <div className="flex aspect-[4/3] max-w-[640px] items-center justify-center rounded-md border border-dashed border-white/10 text-[13px] text-ink-mute">{errText ? 'Fix G(s) to see the figure' : 'Drawing…'}</div>}
        </div>
        {built.code && (
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">The MATLAB code</span>
              <span className="flex gap-2">
                <CopyButton text={built.code} />
                <button onClick={() => onOpen(built.code)} className="rounded-md border border-accent/40 px-2.5 py-1 text-[12px] font-medium text-accent hover:bg-accent/10">Open in the editor</button>
              </span>
            </div>
            <CodeBlock code={built.code} />
          </div>
        )}
      </div>
    </div>
  );
}
