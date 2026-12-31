import { useState } from 'react';
import { Button, cx, Panel, Seg, Slider, Stat } from '../components/ui';
import type { MachineSetup } from '../data/types';
import { amdahl, amdahlLimit, evaluate, formatTime, localNeeded, trim } from '../lib/perf';
import { useSaved } from '../lib/storage';

const mix = (w: number[], c: number[]) => ['ALU', 'Load', 'Store', 'Branch'].map((name, i) => ({ name, weight: w[i], cpi: c[i] }));

const PRESETS: { label: string; machines: [MachineSetup, MachineSetup] }[] = [
  {
    label: 'Compiler trap',
    machines: [
      { name: 'Before', millions: 1000, ghz: 2, classes: mix([50, 20, 10, 20], [1, 5, 3, 2]) },
      { name: 'After', millions: 800, ghz: 2, classes: mix([30, 20, 10, 20], [1, 5, 3, 2]) },
    ],
  },
  {
    label: '100-question paper, Q61',
    machines: [
      { name: 'A', millions: 3000, ghz: 2.5, classes: mix([60, 20, 10, 10], [1, 2, 2, 3]) },
      { name: 'B', millions: 3000, ghz: 3, classes: mix([60, 20, 10, 10], [1, 4, 3, 3]) },
    ],
  },
  {
    label: 'RISC against CISC',
    machines: [
      { name: 'CISC', millions: 1000, ghz: 3, classes: mix([35, 30, 15, 20], [2, 6, 5, 4]) },
      { name: 'RISC', millions: 1600, ghz: 2.4, classes: mix([55, 20, 10, 15], [1, 2, 1, 2]) },
    ],
  },
];

const FILL = ['var(--color-c1)', 'var(--color-c2)', 'var(--color-c3)', 'var(--color-c4)', 'var(--color-c5)'];

interface Saved {
  panel: 'machines' | 'amdahl';
  machines: [MachineSetup, MachineSetup];
  fraction: number;
  local: number;
}

export function PerfLab() {
  const [s, set] = useSaved<Saved>('perf', { panel: 'machines', machines: PRESETS[0].machines, fraction: 0.8, local: 16 });
  return (
    <div className="grid gap-4">
      <Seg
        hideLabel
        label="Lab"
        value={s.panel}
        options={[
          { value: 'machines', label: 'CPI, time and MIPS' },
          { value: 'amdahl', label: 'Amdahl’s Law' },
        ]}
        onChange={(panel) => set((x) => ({ ...x, panel }))}
      />
      {s.panel === 'machines' ? (
        <Machines m={s.machines} onChange={(machines) => set((x) => ({ ...x, machines }))} />
      ) : (
        <Amdahl fraction={s.fraction} local={s.local} onChange={(p) => set((x) => ({ ...x, ...p }))} />
      )}
    </div>
  );
}

const run = (m: MachineSetup) => evaluate({ classes: m.classes, instructions: m.millions * 1e6, clockHz: m.ghz * 1e9 });

function Machines({ m, onChange }: { m: [MachineSetup, MachineSetup]; onChange: (m: [MachineSetup, MachineSetup]) => void }) {
  const [a, b] = m.map(run);
  const edit = (i: number, f: (x: MachineSetup) => MachineSetup) => onChange(m.map((x, j) => (j === i ? f(x) : x)) as [MachineSetup, MachineSetup]);
  const tie = Math.abs(a.seconds - b.seconds) / Math.max(a.seconds, b.seconds) < 1e-9;
  const faster = a.seconds < b.seconds ? 0 : 1;
  const ratio = Math.max(a.seconds, b.seconds) / Math.min(a.seconds, b.seconds);
  const mipsWinner = a.mips > b.mips ? 0 : 1;
  const mipsTie = Math.abs(a.mips - b.mips) / a.mips < 1e-9;
  const slowest = Math.max(a.seconds, b.seconds);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-mute">Examples</span>
        {PRESETS.map((p) => (
          <Button key={p.label} onClick={() => onChange(p.machines)}>{p.label}</Button>
        ))}
      </div>

      <Panel>
        <p className="font-head text-2xl leading-snug font-semibold" aria-live="polite">
          {tie ? `${m[0].name} and ${m[1].name} tie at ${formatTime(a.seconds)}.` : `${m[faster].name} is ${trim(ratio, 4)}× faster than ${m[1 - faster].name}.`}
        </p>
        {!tie && !mipsTie && mipsWinner !== faster && <p className="mt-1 text-addr">{`Yet ${m[mipsWinner].name} has the higher MIPS rating. MIPS counts instructions per second, not finished programs.`}</p>}
        <div className="mt-4 grid gap-3">
          {[a, b].map((r, i) => (
            <div key={i} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
              <span className="truncate font-semibold">{m[i].name}</span>
              <div className="flex items-center gap-3">
                <div className="h-6 rounded-r bg-data" style={{ width: `${(r.seconds / slowest) * 72}%` }} />
                <span className="font-mono font-bold whitespace-nowrap">{formatTime(r.seconds)}</span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        {m.map((x, i) => {
          const r = [a, b][i];
          return (
            <Panel key={i} title={x.name}>
              <div className="mb-4 grid grid-cols-3 gap-3">
                <Stat label="Average CPI" value={trim(r.cpi, 4)} tone="data" />
                <Stat label="CPU time" value={formatTime(r.seconds)} tone="data" />
                <Stat label="MIPS" value={trim(r.mips, 4)} />
              </div>
              <div className="grid gap-x-6 sm:grid-cols-2">
                <Slider label="Clock rate" min={0.5} max={5} step={0.1} value={x.ghz} show={`${x.ghz} GHz`} tone="ctrl" onChange={(ghz) => edit(i, (o) => ({ ...o, ghz }))} />
                <Slider label="Instructions" min={100} max={5000} step={50} value={x.millions} show={`${x.millions} million`} tone="ctrl" onChange={(millions) => edit(i, (o) => ({ ...o, millions }))} />
              </div>
              <div className="mt-2 grid gap-1 border-t border-line pt-3">
                {x.classes.map((c, k) => {
                  const setC = (p: Partial<typeof c>) => edit(i, (o) => ({ ...o, classes: o.classes.map((y, q) => (q === k ? { ...y, ...p } : y)) }));
                  return (
                    <div key={k} className="grid grid-cols-[4.5rem_1fr_1fr] items-end gap-x-4">
                      <span className="flex items-center gap-2 pb-2 text-[15px] font-semibold">
                        <i className="size-3 shrink-0 rounded-sm" style={{ background: FILL[k] }} />
                        {c.name}
                      </span>
                      <Slider label="Share" min={0} max={100} value={c.weight} show={`${trim(r.rows[k].fraction * 100, 3)}%`} onChange={(weight) => (weight > 0 || x.classes.some((y, q) => q !== k && y.weight > 0)) && setC({ weight })} />
                      <Slider label="CPI" min={0.25} max={12} step={0.25} value={c.cpi} onChange={(cpi) => setC({ cpi })} />
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 grid gap-2">
                <Share label="Share of instructions" parts={r.rows.map((y) => [y.name, y.fraction])} />
                <Share label="Share of cycles" parts={r.rows.map((y) => [y.name, y.cycleShare])} />
              </div>
              <p className="mt-3 font-mono text-sm break-words text-mute">{`CPI = ${r.rows.map((y) => `${trim(y.fraction, 3)}×${y.cpi}`).join(' + ')} = ${trim(r.cpi, 4)}`}</p>
            </Panel>
          );
        })}
      </div>
      <p className="text-[15px] text-mute">Shares always add up to 100%: raising one class shrinks the others in proportion.</p>
    </>
  );
}

function Share({ label, parts }: { label: string; parts: [string, number][] }) {
  return (
    <div>
      <div className="mb-1 text-sm text-mute">{label}</div>
      <div className="flex h-7 gap-0.5">
        {parts.map(([name, v], i) =>
          v > 0 ? (
            <div key={name} title={`${name}: ${trim(v * 100, 3)}%`} className="grid min-w-0 place-items-center overflow-hidden rounded-sm font-mono text-sm font-bold text-white" style={{ flexGrow: v, flexBasis: 0, background: FILL[i] }}>
              {v >= 0.08 ? `${Math.round(v * 100)}%` : ''}
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}

function Amdahl({ fraction, local, onChange }: { fraction: number; local: number; onChange: (p: { fraction?: number; local?: number }) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = amdahl(fraction, local);
  const limit = amdahlLimit(fraction);
  const W = 640;
  const H = 300;
  const pad = { l: 44, r: 16, t: 18, b: 40 };
  const max = Math.min(limit, 50) * 1.12;
  const X = (v: number) => pad.l + (Math.log10(v) / 3) * (W - pad.l - pad.r);
  const Y = (v: number) => H - pad.b - ((v - 1) / (max - 1 || 1)) * (H - pad.t - pad.b);
  const curve = Array.from({ length: 121 }, (_, i) => 10 ** ((i / 120) * 3));
  const probe = hover ?? local;
  const ticks = [1, 2, 5, 10, 100, 1000];
  // slider runs on a log scale so that both 1.2x and 1000x are reachable
  const toSlider = (v: number) => Math.round(Math.log10(v) * 100);
  const nice = (v: number) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
      <Panel>
        <Slider label="Share of run time improved" min={5} max={95} value={Math.round(fraction * 100)} show={`${Math.round(fraction * 100)}%`} onChange={(v) => onChange({ fraction: v / 100 })} />
        <Slider label="Speedup of that part" min={0} max={300} value={toSlider(local)} show={`${local}×`} onChange={(v) => onChange({ local: nice(10 ** (v / 100)) })} />
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Stat label="Overall speedup" value={`${trim(total, 4)}×`} tone="data" />
          <Stat label="Ceiling" value={`${trim(limit, 4)}×`} tone="alert" note="if that part took no time" />
        </div>
        <p className="mt-4 font-mono text-sm text-mute">{`1 ÷ (${trim(1 - fraction, 3)} + ${trim(fraction, 3)} ÷ ${local}) = ${trim(total, 4)}`}</p>
        <div className="mt-4 border-t border-line pt-3">
          <h4 className="mb-1 font-semibold">Local speedup needed for</h4>
          <ul className="font-mono text-[15px]">
            {[1.5, 2, 3, 4, 5].map((g) => {
              const need = localNeeded(fraction, g);
              return (
                <li key={g} className="flex justify-between border-b border-line py-1">
                  <span>{g}× overall</span>
                  <span className={need === null ? 'text-alert' : 'text-data'}>{need === null ? 'impossible' : `${trim(need, 4)}×`}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </Panel>
      <Panel title="Overall speedup flattens out">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full"
          role="img"
          aria-label={`Overall speedup against local speedup for ${Math.round(fraction * 100)} percent. It approaches ${trim(limit, 4)}.`}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - box.left) / box.width) * W;
            setHover(10 ** (Math.min(1, Math.max(0, (x - pad.l) / (W - pad.l - pad.r))) * 3));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={X(v)} x2={X(v)} y1={pad.t} y2={H - pad.b} stroke="var(--color-line)" />
              <text x={X(v)} y={H - pad.b + 18} fontSize={13} textAnchor="middle" fill="var(--color-mute)">{v}×</text>
            </g>
          ))}
          <text x={(W + pad.l) / 2} y={H - 4} fontSize={13} textAnchor="middle" fill="var(--color-mute)">Speedup of the improved part (log scale)</text>
          <text x={pad.l - 8} y={Y(1) + 4} fontSize={13} textAnchor="end" fill="var(--color-mute)">1×</text>
          <line x1={pad.l} x2={W - pad.r} y1={Y(limit)} y2={Y(limit)} stroke="var(--color-alert)" strokeWidth={2} strokeDasharray="6 5" />
          <text x={pad.l + 6} y={Y(limit) - 6} fontSize={13} fill="var(--color-ink)">{`Ceiling ${trim(limit, 4)}×`}</text>
          <path d={'M' + curve.map((v) => `${X(v).toFixed(1)} ${Y(amdahl(fraction, v)).toFixed(1)}`).join('L')} fill="none" stroke="var(--color-c1)" strokeWidth={2.5} />
          <line x1={X(probe)} x2={X(probe)} y1={Y(amdahl(fraction, probe))} y2={H - pad.b} stroke="var(--color-mute)" strokeDasharray="3 3" />
          <circle cx={X(probe)} cy={Y(amdahl(fraction, probe))} r={6} fill="var(--color-data)" stroke="var(--color-card)" strokeWidth={2} />
          <text x={X(probe) + (probe > 60 ? -12 : 12)} y={Y(amdahl(fraction, probe)) + 22} fontSize={14} fontWeight={700} textAnchor={probe > 60 ? 'end' : 'start'} fill="var(--color-ink)">
            {`${trim(amdahl(fraction, probe), 3)}× at ${trim(probe, 3)}×`}
          </text>
        </svg>
        <div className={cx('mt-2 grid gap-1')}>
          <TimeBar label="Before" keep={1 - fraction} part={fraction} />
          <TimeBar label="After" keep={1 - fraction} part={fraction / local} />
        </div>
        <p className="mt-2 text-sm text-mute">Grey is the time that was not touched. It is the same length in both bars.</p>
      </Panel>
    </div>
  );
}

const TimeBar = ({ label, keep, part }: { label: string; keep: number; part: number }) => (
  <div className="grid grid-cols-[3.5rem_1fr] items-center gap-2 text-sm">
    <span>{label}</span>
    <div className="flex h-5 gap-0.5">
      <div className="rounded-l-sm bg-c5" style={{ width: `${keep * 100}%` }} />
      <div className="rounded-r-sm bg-c1" style={{ width: `${part * 100}%` }} />
    </div>
  </div>
);
