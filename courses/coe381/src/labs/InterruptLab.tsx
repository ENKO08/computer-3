import { Button, Check, cx, Panel, Slider, Stat } from '../components/ui';
import { type IrqSource, runInterrupts } from '../lib/interrupts';
import { useSaved } from '../lib/storage';

interface Saved {
  sources: IrqSource[];
  nesting: boolean;
  criticalStart: number;
  criticalEnd: number;
}

const S = (name: string, priority: number, arrival: number, duration: number, masked = false): IrqSource => ({ name, priority, arrival, duration, masked });
const PRESETS: { label: string; v: Saved }[] = [
  { label: 'Nested', v: { sources: [S('Timer', 1, 9, 4), S('Keyboard', 2, 6, 6), S('UART', 3, 3, 8)], nesting: true, criticalStart: 0, criticalEnd: 0 } },
  { label: 'Same requests, no nesting', v: { sources: [S('Timer', 1, 9, 4), S('Keyboard', 2, 6, 6), S('UART', 3, 3, 8)], nesting: false, criticalStart: 0, criticalEnd: 0 } },
  { label: 'Kernel masks everything', v: { sources: [S('Timer', 1, 12, 5), S('Keyboard', 2, 11, 5), S('UART', 3, 24, 5)], nesting: false, criticalStart: 10, criticalEnd: 25 } },
];
const FILL = ['var(--color-c1)', 'var(--color-c2)', 'var(--color-c3)'];

export function InterruptLab() {
  const [s, set] = useSaved<Saved>('irq', PRESETS[0].v);
  const upd = (p: Partial<Saved>) => set((x) => ({ ...x, ...p }));
  const edit = (i: number, p: Partial<IrqSource>) => upd({ sources: s.sources.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  // Two sources never share a priority: taking one swaps it with its owner.
  const setPriority = (i: number, priority: number) =>
    upd({ sources: s.sources.map((x, j) => (j === i ? { ...x, priority } : x.priority === priority ? { ...x, priority: s.sources[i].priority } : x)) });
  const r = runInterrupts(s.sources, s);
  const end = Math.max(...r.results.map((x) => x.finish ?? 0), s.criticalEnd, ...s.sources.map((x) => x.arrival)) + 3;
  const L = 92;
  const W = 860;
  const X = (t: number) => L + (t / end) * (W - L - 12);
  const lanes = ['Main', ...s.sources.map((x) => x.name)];
  const row = 46;
  const H = 34 + lanes.length * row + 26;
  const tick = end > 60 ? 10 : 5;
  return (
    <div className="grid gap-4">
      <Panel>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-mute">Examples</span>
          {PRESETS.map((p) => (
            <Button key={p.label} onClick={() => set(p.v)}>{p.label}</Button>
          ))}
        </div>
        <div className="mt-2 grid items-center gap-x-8 gap-y-1 md:grid-cols-3">
          <Check label="A higher priority may interrupt an ISR" checked={s.nesting} onChange={(nesting) => upd({ nesting })} />
          <Slider label="Mask all from" min={0} max={40} value={s.criticalStart} show={`${s.criticalStart} µs`} tone="alert" onChange={(v) => upd({ criticalStart: v, criticalEnd: Math.max(v, s.criticalEnd) })} />
          <Slider label="until" min={0} max={40} value={s.criticalEnd} show={s.criticalEnd > s.criticalStart ? `${s.criticalEnd} µs` : 'off'} tone="alert" onChange={(v) => upd({ criticalEnd: v, criticalStart: Math.min(v, s.criticalStart) })} />
        </div>
      </Panel>

      <Panel title="Who has the CPU?">
        <div className="scroll-x">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[640px]" role="img" aria-label={r.results.map((x, i) => `${s.sources[i].name} ${x.start === null ? 'never runs' : `runs from ${x.start} and finishes at ${x.finish}`}`).join('. ')}>
            {s.criticalEnd > s.criticalStart && (
              <g>
                <rect x={X(s.criticalStart)} y={20} width={X(s.criticalEnd) - X(s.criticalStart)} height={H - 44} fill="var(--color-alert)" opacity={0.14} />
                <text x={X(s.criticalStart) + 5} y={14} fontSize={13} fill="var(--color-alert)">masked</text>
              </g>
            )}
            {Array.from({ length: Math.floor(end / tick) + 1 }, (_, i) => i * tick).map((t) => (
              <g key={t}>
                <line x1={X(t)} x2={X(t)} y1={24} y2={H - 24} stroke="var(--color-line)" />
                <text x={X(t)} y={H - 6} fontSize={13} textAnchor="middle" fill="var(--color-mute)">{t}</text>
              </g>
            ))}
            {lanes.map((n, i) => (
              <text key={i} x={4} y={34 + i * row + 24} fontSize={15} fill="var(--color-ink)">{n}</text>
            ))}
            {r.segments.map((g, i) =>
              g.from < end ? (
                <g key={i}>
                  <rect x={X(g.from)} y={34 + (g.lane + 1) * row + 4} width={Math.max(1, X(Math.min(end, g.to)) - X(g.from) - 2)} height={30} rx={3} fill={g.lane < 0 ? 'var(--color-c5)' : FILL[g.lane % 3]} />
                </g>
              ) : null,
            )}
            {s.sources.map((x, i) => (
              <g key={i} transform={`translate(${X(x.arrival)} ${34 + (i + 1) * row})`}>
                <path d="M0 3L-6 -8H6Z" fill="var(--color-alert)" />
                <title>{`${x.name} requests at ${x.arrival} µs`}</title>
              </g>
            ))}
          </svg>
        </div>
        <p className="mt-1 text-sm text-mute">Time in µs. Red triangles mark the moment each request arrives.</p>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        {s.sources.map((x, i) => {
          const o = r.results[i];
          return (
            <Panel key={i} title={x.name}>
              <div className="mb-2 grid grid-cols-3 gap-2">
                <Stat label="Starts" value={o.start ?? 'never'} tone="data" />
                <Stat label="Finishes" value={o.finish ?? 'never'} tone="data" />
                <Stat label="Waited" value={o.latency ?? '–'} tone={o.latency ? 'alert' : 'ink'} />
              </div>
              <Slider label="Priority, 1 is highest" min={1} max={3} value={x.priority} onChange={(v) => setPriority(i, v)} />
              <Slider label="Request arrives" min={0} max={40} value={x.arrival} show={`${x.arrival} µs`} onChange={(arrival) => edit(i, { arrival })} />
              <Slider label="ISR takes" min={1} max={15} value={x.duration} show={`${x.duration} µs`} onChange={(duration) => edit(i, { duration })} />
              <Check label="Masked in the mask register" checked={x.masked} onChange={(masked) => edit(i, { masked })} />
            </Panel>
          );
        })}
      </div>

      <Panel title="What is on the stack" aside={<span className="text-[15px] text-mute">Deepest: {r.maxDepth} saved state{r.maxDepth === 1 ? '' : 's'}</span>}>
        <ol className="grid gap-1 font-mono text-[15px]">
          {r.stackLog.map((x, i) => (
            <li key={i} className="grid gap-x-4 border-b border-line py-1 sm:grid-cols-[4rem_1fr_auto]">
              <span className="text-addr">{x.time} µs</span>
              <span className={cx('font-sans', x.action.includes('returns') ? 'text-mute' : '')}>{x.action}</span>
              <span className="text-data">{x.stack.length ? x.stack.join(' | ') : 'empty'}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 max-w-[70ch] text-[15px] text-mute">The newest saved state is on the right. It is always the first to be restored, which is why a stack suits nested interrupts.</p>
      </Panel>
    </div>
  );
}
