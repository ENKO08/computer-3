import { Button, Check, cx, Panel, Seg, Select, Slider, Stat } from '../components/ui';
import { trim } from '../lib/perf';
import { branchCost, type InstrKind, type PipeInstr, pipeTiming, schedule, stageAt } from '../lib/pipeline';
import { useSaved } from '../lib/storage';

interface Design {
  ghz: number;
  penalty: number;
}
interface Saved {
  panel: 'hazards' | 'timing' | 'depth';
  program: PipeInstr[];
  forwarding: boolean;
  sharedMemory: boolean;
  stages: number[];
  latch: number;
  count: number;
  flushPct: number;
  a: Design;
  b: Design;
}

const I = (kind: InstrKind, dst: string | null, src: string[], taken = false): PipeInstr => ({ kind, dst, src, taken });
const PRESETS: { label: string; program: PipeInstr[]; sharedMemory?: boolean }[] = [
  { label: 'Load then use', program: [I('load', 'R1', ['R3']), I('alu', 'R2', ['R1', 'R4']), I('alu', 'R5', ['R2', 'R6'])] },
  { label: 'Dependent chain', program: [I('alu', 'R1', ['R2', 'R3']), I('alu', 'R4', ['R1', 'R5']), I('alu', 'R6', ['R4', 'R1']), I('store', null, ['R6'])] },
  { label: 'Taken branch', program: [I('alu', 'R1', ['R2']), I('branch', null, ['R1'], true), I('alu', 'R3', ['R4']), I('alu', 'R5', ['R3'])] },
  { label: 'One memory port', program: [I('load', 'R1', []), I('load', 'R2', []), I('alu', 'R3', []), I('alu', 'R4', []), I('alu', 'R5', [])], sharedMemory: true },
];

export function PipelineLab() {
  const [s, set] = useSaved<Saved>('pipeline', {
    panel: 'hazards',
    program: PRESETS[0].program,
    forwarding: true,
    sharedMemory: false,
    stages: [8, 6, 10, 9, 7],
    latch: 1,
    count: 100,
    flushPct: 30,
    a: { ghz: 2, penalty: 2 },
    b: { ghz: 3, penalty: 9 },
  });
  const upd = (p: Partial<Saved>) => set((x) => ({ ...x, ...p }));
  return (
    <div className="grid gap-4">
      <Seg
        hideLabel
        label="Lab"
        value={s.panel}
        options={[
          { value: 'hazards', label: 'Hazards and stalls' },
          { value: 'timing', label: 'Clock and speedup' },
          { value: 'depth', label: 'Short or deep pipeline' },
        ]}
        onChange={(panel) => upd({ panel })}
      />
      {s.panel === 'hazards' && <Hazards s={s} upd={upd} />}
      {s.panel === 'timing' && <Timing s={s} upd={upd} />}
      {s.panel === 'depth' && <Depth s={s} upd={upd} />}
    </div>
  );
}

type P = { s: Saved; upd: (p: Partial<Saved>) => void };
const NAMES: Record<InstrKind, string> = { alu: 'ALU', load: 'LOAD', store: 'STORE', branch: 'BRANCH' };
const STAGE: Record<string, string> = {
  IF: 'bg-addr text-bg',
  ID: 'bg-ctrl text-bg',
  EX: 'bg-data text-bg',
  MEM: 'border-2 border-addr text-addr',
  WB: 'border-2 border-data text-data',
  stall: 'bg-alert text-bg',
  hold: 'border border-dashed border-alert text-alert',
};
const REGS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'];

const asText = (i: PipeInstr) =>
  i.kind === 'branch' ? `${i.taken ? 'JUMP' : 'BRANCH'} ${i.src.join(', ')}`.trim() : i.kind === 'store' ? `STORE ${i.src.join(', ')}` : `${NAMES[i.kind]} ${[i.dst, ...i.src].filter(Boolean).join(', ')}`;

function Hazards({ s, upd }: P) {
  const r = schedule(s.program, s);
  const cycles = Array.from({ length: r.cycles }, (_, i) => i + 1);
  const edit = (i: number, p: Partial<PipeInstr>) => upd({ program: s.program.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const setSrc = (i: number, k: number, v: string) => {
    const src = [s.program[i].src[0] ?? '', s.program[i].src[1] ?? ''];
    src[k] = v;
    edit(i, { src: src.filter(Boolean) });
  };
  const opts = [{ value: '', label: 'none' }, ...REGS.map((x) => ({ value: x, label: x }))];
  const kinds = [
    { value: 'alu', label: 'ALU' },
    { value: 'load', label: 'LOAD' },
    { value: 'store', label: 'STORE' },
    { value: 'jump', label: 'Taken jump' },
    { value: 'branch', label: 'Branch, not taken' },
  ];
  return (
    <>
      <Panel>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-mute">Examples</span>
          {PRESETS.map((p) => (
            <Button key={p.label} onClick={() => upd({ program: p.program, sharedMemory: !!p.sharedMemory })}>{p.label}</Button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-8">
          <Check label="Forwarding" checked={s.forwarding} onChange={(forwarding) => upd({ forwarding })} />
          <Check label="Fetch and data share one memory port" checked={s.sharedMemory} onChange={(sharedMemory) => upd({ sharedMemory })} />
        </div>
      </Panel>
      <Panel>
        <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Clock cycles" value={r.cycles} tone="data" />
          <Stat label="Without stalls" value={r.ideal} note={`5 + ${s.program.length} − 1`} />
          <Stat label="Lost cycles" value={r.stalls} tone={r.stalls ? 'alert' : 'ctrl'} />
          <Stat label="CPI" value={trim(r.cpi, 3)} />
        </div>
        <div className="scroll-x">
          <table className="border-separate border-spacing-1 text-center font-mono">
            <thead>
              <tr className="text-sm text-mute">
                <th className="sticky left-0 bg-card pr-3 text-left font-sans font-normal">Instruction</th>
                {cycles.map((c) => (
                  <th key={c} className="font-normal">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.rows.map((row, i) => (
                <tr key={i}>
                  <th className="sticky left-0 bg-card pr-3 text-left text-[15px] font-normal whitespace-nowrap">{asText(row.instr)}</th>
                  {cycles.map((c) => {
                    const st = stageAt(row, c);
                    return (
                      <td key={c} className="p-0">
                        <div className={cx('grid h-10 w-12 place-items-center rounded text-sm font-bold', st ? STAGE[st] : 'bg-well')}>{st === 'hold' ? 'wait' : (st ?? '')}</div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-3 text-[15px]">
          {r.rows.map((row, i) => {
            const why = [
              row.dataStall ? `waits ${row.dataStall} cycle${row.dataStall > 1 ? 's' : ''} in ID for a register (data hazard)` : '',
              row.structuralStall ? `starts ${row.structuralStall} cycle${row.structuralStall > 1 ? 's' : ''} late because a LOAD or STORE is using the memory port (structural hazard)` : '',
              row.controlStall ? `starts ${row.controlStall} cycles late because the jump target is known only after EX (control hazard)` : '',
            ].filter(Boolean);
            return why.length ? (
              <li key={i}>
                <span className="font-mono text-alert">{asText(row.instr)}</span> {why.join(', and ')}.
              </li>
            ) : null;
          })}
          {!r.stalls && <li className="text-ctrl">No hazards: one instruction finishes every cycle once the pipe is full.</li>}
        </ul>
      </Panel>
      <Panel title="Edit the program" aside={<Button onClick={() => upd({ program: [...s.program, I('alu', 'R7', ['R8'])] })} disabled={s.program.length >= 8}>Add instruction</Button>}>
        <div className="grid gap-2">
          {s.program.map((x, i) => (
            <div key={i} className="grid grid-cols-2 items-end gap-2 rounded-md border border-line bg-well p-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <Select
                label="Kind"
                value={x.kind === 'branch' && x.taken ? 'jump' : x.kind}
                options={kinds}
                onChange={(v) => {
                  const kind = (v === 'jump' ? 'branch' : v) as InstrKind;
                  edit(i, { kind, taken: v === 'jump', dst: kind === 'store' || kind === 'branch' ? null : (x.dst ?? 'R1') });
                }}
              />
              {x.kind === 'alu' || x.kind === 'load' ? <Select label="Writes" value={x.dst ?? 'R1'} options={opts.slice(1)} onChange={(dst) => edit(i, { dst })} /> : <span className="pb-3 text-sm text-mute">writes nothing</span>}
              <Select label="Reads" value={x.src[0] ?? ''} options={opts} onChange={(v) => setSrc(i, 0, v)} />
              <Select label="Reads" value={x.src[1] ?? ''} options={opts} onChange={(v) => setSrc(i, 1, v)} />
              <Button onClick={() => upd({ program: s.program.filter((_, j) => j !== i) })} disabled={s.program.length === 1}>Remove</Button>
            </div>
          ))}
        </div>
        <p className="mt-3 max-w-[70ch] text-[15px] text-mute">Rules used here: registers are written in the first half of WB and read in the second half of ID. Jumps are resolved in EX, and the fetch unit guesses “not taken”.</p>
      </Panel>
    </>
  );
}

const STAGE_NAMES = ['IF', 'ID', 'EX', 'MEM', 'WB'];

function Timing({ s, upd }: P) {
  const t = pipeTiming(s.stages, s.latch, s.count);
  const slow = Math.max(...s.stages);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Stage delays">
        {s.stages.map((v, i) => (
          <Slider key={i} label={STAGE_NAMES[i]} min={1} max={20} value={v} tone={v === slow ? 'alert' : 'data'} show={`${v} ns${v === slow ? ', slowest' : ''}`} onChange={(x) => upd({ stages: s.stages.map((y, j) => (j === i ? x : y)) })} />
        ))}
        <Slider label="Latch after each stage" min={0} max={5} step={0.5} value={s.latch} show={`${s.latch} ns`} onChange={(latch) => upd({ latch })} />
        <Slider label="Instructions" min={1} max={500} value={s.count} onChange={(count) => upd({ count })} />
      </Panel>
      <Panel title="What you gain and what you pay">
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Pipelined clock" value={`${trim(t.clock)} ns`} tone="ctrl" note={`${slow} + ${s.latch}`} />
          <Stat label="Speedup" value={`${trim(t.speedup, 3)}×`} tone="data" note={`at most ${trim(t.limit, 3)}× for a long program`} />
          <Stat label="Without a pipeline" value={`${trim(t.unpiped, 6)} ns`} note={`${s.count} × ${trim(t.unpipedLatency)}`} />
          <Stat label="With the pipeline" value={`${trim(t.piped, 6)} ns`} note={`(5 + ${s.count} − 1) × ${trim(t.clock)}`} />
        </div>
        <h4 className="mt-5 mb-2 font-semibold">Time for one instruction</h4>
        {[
          ['Before', t.unpipedLatency, 'bg-c5'],
          ['In the pipe', t.pipedLatency, t.pipedLatency > t.unpipedLatency ? 'bg-alert' : 'bg-c1'],
        ].map(([label, v, fill]) => (
          <div key={label as string} className="mb-2 grid grid-cols-[5.5rem_1fr] items-center gap-2 text-[15px]">
            <span>{label}</span>
            <div className="flex items-center gap-2">
              <div className={cx('h-5 rounded-r-sm', fill as string)} style={{ width: `${((v as number) / Math.max(t.unpipedLatency, t.pipedLatency)) * 70}%` }} />
              <span className="font-mono font-bold">{trim(v as number)} ns</span>
            </div>
          </div>
        ))}
        <p className="mt-2 max-w-[60ch] text-[15px] text-mute">Every stage is stretched to the slowest one plus a latch, so a single instruction usually takes longer. The gain comes from finishing one instruction per clock.</p>
      </Panel>
    </div>
  );
}

function Depth({ s, upd }: P) {
  const f = s.flushPct / 100;
  const r = [branchCost(s.a.ghz, f, s.a.penalty), branchCost(s.b.ghz, f, s.b.penalty)];
  const tie = Math.abs(r[0].ns - r[1].ns) < 1e-9;
  const win = r[0].ns < r[1].ns ? 0 : 1;
  const names = ['Short pipeline', 'Deep pipeline'];
  const slow = Math.max(r[0].ns, r[1].ns);
  return (
    <>
      <Panel>
        <p className="font-head text-2xl font-semibold" aria-live="polite">{tie ? 'The two designs tie.' : `The ${names[win].toLowerCase()} is ${trim(slow / r[win].ns, 3)}× faster.`}</p>
        <Slider label="Instructions that flush the pipeline" min={0} max={50} value={s.flushPct} show={`${s.flushPct}%`} tone="alert" onChange={(flushPct) => upd({ flushPct })} />
        {r.map((x, i) => (
          <div key={i} className="mt-2 grid grid-cols-[7.5rem_1fr] items-center gap-2 text-[15px]">
            <span>{names[i]}</span>
            <div className="flex items-center gap-2">
              <div className="h-5 rounded-r-sm bg-c1" style={{ width: `${(x.ns / slow) * 60}%` }} />
              <span className="font-mono font-bold whitespace-nowrap">{trim(x.ns, 4)} ns</span>
            </div>
          </div>
        ))}
        <p className="mt-2 text-sm text-mute">Average time per instruction.</p>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        {(['a', 'b'] as const).map((k, i) => (
          <Panel key={k} title={names[i]}>
            <Slider label="Clock" min={0.5} max={6} step={0.1} value={s[k].ghz} show={`${s[k].ghz} GHz`} onChange={(ghz) => upd({ [k]: { ...s[k], ghz } })} />
            <Slider label="Cycles lost per flush" min={0} max={20} value={s[k].penalty} onChange={(penalty) => upd({ [k]: { ...s[k], penalty } })} />
            <p className="mt-2 font-mono text-[15px]">{`CPI = 1 + ${trim(f, 3)} × ${s[k].penalty} = ${trim(r[i].cpi, 4)}`}</p>
          </Panel>
        ))}
      </div>
    </>
  );
}
