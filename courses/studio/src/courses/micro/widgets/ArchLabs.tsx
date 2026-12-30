// Lectures 2 and 3: Von Neumann versus Harvard bus traffic, CISC versus RISC code for the same job,
// sorting instructions into their classes, and the three factors that set CPU performance.
import { useMemo, useState } from 'react';
import { Panel, Seg, Btn, Readout, Slider } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Tex } from '../../../kit/components/Tex';
import { busSchedule, BUS_PROGRAMS, type BusInstr, ISA_TASKS, isaTotals, INSTR_CLASSES, CLASS_LABEL, type InstrClass, perfModel, RATED_GHZ, PERF_JOB } from '../engine/mpu';
import { Picker, Note, Row, Sub, fmt, timeText, CY, AU, CO, PU } from './common';

// ================================================================================================ Von Neumann vs Harvard
export function BusLab({ arg }: { arg: string }) {
  const start = BUS_PROGRAMS[arg] ? arg : 'zxy';
  const [key, setKey] = useState(start);
  const [prog, setProg] = useState<BusInstr[]>(BUS_PROGRAMS[start].prog.map((p) => ({ ...p })));
  const load = (k: string) => { if (!BUS_PROGRAMS[k]) return; setKey(k); setProg(BUS_PROGRAMS[k].prog.map((p) => ({ ...p }))); };
  const toggle = (i: number) => { setProg(prog.map((p, j) => (j === i ? { ...p, data: !p.data, what: !p.data ? 'reads or writes a data word' : 'registers only' } : p))); setKey('custom'); };
  const sch = useMemo(() => busSchedule(prog), [prog]);
  const cols = Math.max(sch.vnTotal, sch.hvTotal);
  const s = useSteps(cols + 1, { resetKey: JSON.stringify(prog.map((p) => p.data)), interval: 650 });
  const t = s.i - 1; // the slot the cursor is on; −1 before the first
  const at = (lane: 'shared' | 'instr' | 'data', k: number) => (lane === 'shared' ? sch.vn : sch.hv).find((x) => x.lane === lane && x.t === k);
  const lanes: { lane: 'shared' | 'instr' | 'data'; label: string; sub: string }[] = [
    { lane: 'shared', label: 'Von Neumann', sub: 'one shared bus' },
    { lane: 'instr', label: 'Harvard', sub: 'instruction bus' },
    { lane: 'data', label: '', sub: 'data bus' },
  ];
  const vnAt = t >= 0 ? at('shared', t) : undefined;
  const hvI = t >= 0 ? at('instr', t) : undefined;
  const hvD = t >= 0 ? at('data', t) : undefined;
  const say = t < 0
    ? `Every instruction must be **fetched** (F). Ticked instructions also **read or write a data word** (D). One bus can carry one word per slot.`
    : t >= cols ? '' : `Slot ${t + 1}. Von Neumann: ${vnAt ? `${vnAt.kind === 'F' ? 'fetch' : 'data for'} instruction ${vnAt.i + 1}` : 'finished'}. Harvard: ${hvI ? `fetch ${hvI.i + 1}` : '—'}${hvD ? ` while the data bus serves instruction ${hvD.i + 1}` : ''}${!hvI && !hvD ? 'finished' : ''}.`;
  const done = s.i === cols;

  return (
    <Panel
      title="One bus or two? Von Neumann and Harvard"
      sub="Tick the instructions that need a data word from memory. Then play: count the bus slots each machine needs."
      right={<Picker value={key} onChange={load} label="Program" options={[...Object.entries(BUS_PROGRAMS).map(([v, p]) => ({ v, label: p.label })), ...(key === 'custom' ? [{ v: 'custom', label: 'Your own mix' }] : [])]} />}
      foot="In a Von Neumann machine instructions and data live in the same memory and share the same buses, so the CPU cannot fetch the next instruction while it reads or writes data. That queue is the Von Neumann bottleneck; Harvard's separate buses remove it."
    >
      <div className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div>
          <Sub>Program</Sub>
          <ol className="space-y-1">
            {prog.map((p, i) => (
              <li key={i}>
                <button onClick={() => toggle(i)} className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1 text-left transition-colors ${p.data ? 'border-au/40 bg-au/[0.07]' : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20'}`}>
                  <span className="w-4 font-mono text-[11px] text-ink-mute">{i + 1}</span>
                  <span className="flex-1 font-mono text-[12.5px] text-ink">{p.text}</span>
                  <span className={`rounded px-1 font-mono text-[10.5px] ${p.data ? 'text-au' : 'text-ink-mute'}`}>{p.data ? 'F + D' : 'F'}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0">
          <div className="overflow-x-auto pb-1">
            <table className="border-separate border-spacing-1 text-center">
              <thead>
                <tr><th />{Array.from({ length: cols }, (_, k) => <th key={k} className={`font-mono text-[10.5px] font-normal ${k === t ? 'text-ink' : 'text-ink-mute'}`}>{k + 1}</th>)}</tr>
              </thead>
              <tbody>
                {lanes.map((ln) => (
                  <tr key={ln.lane}>
                    <td className="pr-2 text-right leading-tight"><div className="text-[12px] font-semibold text-ink">{ln.label}</div><div className="text-[10.5px] text-ink-mute">{ln.sub}</div></td>
                    {Array.from({ length: cols }, (_, k) => {
                      const sl = at(ln.lane, k);
                      const lit = k <= t;
                      return (
                        <td key={k}>
                          <span className={`inline-flex h-8 w-9 items-center justify-center rounded-md border font-mono text-[12px] transition-all ${!sl ? 'border-white/[0.05] text-transparent' : lit ? (sl.kind === 'F' ? 'border-cy/60 bg-cy/15 text-cy' : 'border-au/60 bg-au/15 text-au') : 'border-white/10 text-ink-mute'} ${k === t && sl ? 'ring-1 ring-white/60' : ''}`}>
                            {sl ? `${sl.kind}${sl.i + 1}` : '·'}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Readout label="Von Neumann slots" value={`${sch.vnTotal}`} tone="au" />
            <Readout label="Harvard slots" value={`${sch.hvTotal}`} tone="cy" />
            <Readout label="Harvard is faster by" value={sch.hvTotal ? `${fmt(sch.vnTotal / sch.hvTotal, 3)}×` : '—'} tone="ac" />
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <StepBar s={s} compact />
        <Narration tone={done ? 'mi' : 'ac'}>{done ? `Von Neumann needs ${prog.length} fetches + ${sch.dataCount} data transfers = **${sch.vnTotal} slots** on its one bus. Harvard overlaps each data transfer with the next fetch and needs **${sch.hvTotal}**.${sch.dataCount === 0 ? ' With no data transfers the two are equal — the bottleneck only bites when data and instructions compete.' : ''}` : say}</Narration>
      </div>
    </Panel>
  );
}

// ================================================================================================ CISC vs RISC
export function CiscLab({ arg }: { arg: string }) {
  const [tab, setTab] = useState<'compare' | 'classify'>(arg === 'classify' ? 'classify' : 'compare');
  return tab === 'compare' ? <IsaCompare onTab={setTab} /> : <Classify onTab={setTab} />;
}

function TabSwitch({ tab, onTab }: { tab: 'compare' | 'classify'; onTab: (t: 'compare' | 'classify') => void }) {
  return <Seg value={tab} onChange={onTab} size="sm" options={[{ v: 'compare', label: 'CISC vs RISC' }, { v: 'classify', label: 'Sort instructions' }]} />;
}

function IsaCompare({ onTab }: { onTab: (t: 'compare' | 'classify') => void }) {
  const [id, setId] = useState(ISA_TASKS[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const task = ISA_TASKS.find((x) => x.id === id) ?? ISA_TASKS[0];
  const c = isaTotals(task.cisc), r = isaTotals(task.risc);
  const metrics: { k: 'instructions' | 'cycles' | 'bytes'; label: string; unit: string }[] = [
    { k: 'instructions', label: 'Instructions in the program', unit: '' },
    { k: 'cycles', label: 'Clock cycles to run it', unit: '' },
    { k: 'bytes', label: 'Program size', unit: ' bytes' },
  ];
  const col = (title: string, sub: string, lines: typeof task.cisc, tone: string, who: string) => (
    <div className="rounded-xl border border-white/[0.08] bg-bg/50 p-3">
      <div className="text-[13.5px] font-semibold" style={{ color: tone }}>{title}</div>
      <div className="mb-2 text-[11.5px] text-ink-mute">{sub}</div>
      <div className="space-y-1">
        {lines.map((l, i) => (
          <button key={i} onClick={() => setOpen(open === `${who}${i}` ? null : `${who}${i}`)} className="block w-full rounded-lg border border-white/[0.07] bg-white/[0.02] px-2 py-1.5 text-left hover:border-white/20">
            <div className="flex items-center gap-2">
              <span className="flex-1 font-mono text-[13px] text-ink">{l.text}</span>
              <span className="font-mono text-[11px] text-ink-mute">{l.cycles} cyc · {l.bytes} B</span>
            </div>
            {open === `${who}${i}` && <div className="mt-1 text-[12px] leading-snug text-ink-dim">{l.does}</div>}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <Panel
      title="The same job, two philosophies"
      sub="CISC packs the whole job into one complex instruction. RISC uses several simple ones, each finishing in one clock cycle. Click a line to see what it does."
      right={<><TabSwitch tab="compare" onTab={onTab} /><Picker value={id} onChange={setId} label="Job" options={ISA_TASKS.map((x) => ({ v: x.id, label: x.title }))} /></>}
      foot="Cycle counts here are illustrative (one memory access or one ALU step per cycle). Real chips blur the line: modern x86 processors split their complex instructions into RISC-like micro-operations inside the chip."
    >
      <div className="mb-3 text-center font-mono text-[14px] text-ink">{task.goal}</div>
      <div className="grid gap-3 md:grid-cols-2">
        {col('CISC', 'e.g. Intel x86, AMD x86-64', task.cisc, AU, 'c')}
        {col('RISC', 'e.g. ARM, Apple M1/M2, RISC-V', task.risc, CY, 'r')}
      </div>
      <div className="mt-4 space-y-2.5">
        {metrics.map((m) => {
          const max = Math.max(c[m.k], r[m.k]);
          return (
            <div key={m.k}>
              <div className="mb-1 text-[12px] text-ink-dim">{m.label}</div>
              {[{ v: c[m.k], col: AU, who: 'CISC' }, { v: r[m.k], col: CY, who: 'RISC' }].map((b) => (
                <div key={b.who} className="flex items-center gap-2">
                  <span className="w-10 text-[11px] text-ink-mute">{b.who}</span>
                  <div className="h-3 flex-1 rounded bg-white/[0.04]"><div className="h-3 rounded transition-all" style={{ width: `${(100 * b.v) / max}%`, background: b.col, opacity: 0.8 }} /></div>
                  <span className="w-20 text-right font-mono text-[12px] text-ink">{b.v}{m.unit}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div className="mt-3 rounded-lg border border-white/[0.08] bg-bg/60 px-3 py-2 text-[13px] text-ink-dim">
        <Tex>{`\\text{CPU time} = \\text{instructions} \\times \\text{cycles per instruction} \\times \\text{clock period}`}</Tex>
        <div className="mt-1">At 1 GHz (1 ns per cycle): CISC <span className="font-mono text-au">{c.cycles} ns</span>, RISC <span className="font-mono text-cy">{r.cycles} ns</span>. CISC wins on program size; RISC wins on cycles — and its uniform one-cycle instructions are easy to pipeline.</div>
      </div>
    </Panel>
  );
}

function Classify({ onTab }: { onTab: (t: 'compare' | 'classify') => void }) {
  const [ans, setAns] = useState<Record<number, InstrClass>>({});
  const [reveal, setReveal] = useState(false);
  const score = INSTR_CLASSES.filter((x, i) => ans[i] === x.cls).length;
  const answered = Object.keys(ans).length;
  const classes: InstrClass[] = ['transfer', 'arithmetic', 'logical', 'control'];
  return (
    <Panel
      title="Sort the instructions into their four classes"
      sub="Data transfer moves data; arithmetic calculates; logical works bit by bit; control flow changes which instruction runs next."
      right={<TabSwitch tab="classify" onTab={onTab} />}
      foot={`Score: ${score} / ${INSTR_CLASSES.length}${answered < INSTR_CLASSES.length ? ` (${INSTR_CLASSES.length - answered} still to sort)` : score === INSTR_CLASSES.length ? ' — all correct.' : ''}`}
    >
      <div className="space-y-1.5">
        {INSTR_CLASSES.map((x, i) => {
          const a = reveal ? x.cls : ans[i];
          const right = a !== undefined && a === x.cls;
          return (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-2 py-1.5">
              <span className="w-36 font-mono text-[13px] text-ink">{x.text}</span>
              <div className="flex flex-wrap gap-1">
                {classes.map((cl) => {
                  const chosen = a === cl;
                  return (
                    <button key={cl} onClick={() => { setReveal(false); setAns({ ...ans, [i]: cl }); }}
                      className={`rounded-md border px-2 py-0.5 text-[11.5px] transition-colors ${chosen ? (right ? 'border-accent/60 bg-accent/15 text-accent' : 'border-co/60 bg-co/10 text-co') : 'border-white/10 text-ink-mute hover:text-ink'}`}>
                      {CLASS_LABEL[cl]}
                    </button>
                  );
                })}
              </div>
              {a !== undefined && <span className={`ml-auto text-[12px] ${right ? 'text-accent' : 'text-co'}`}>{right ? `✓ ${x.does}` : '✗ try again'}</span>}
            </div>
          );
        })}
      </div>
      <Row className="mt-3">
        <Btn onClick={() => { setAns({}); setReveal(false); }}>Reset</Btn>
        <Btn tone="quiet" onClick={() => setReveal(true)}>Show answers</Btn>
      </Row>
    </Panel>
  );
}

// ================================================================================================ performance
const CACHES = [64, 256, 1024, 4096, 16384];
const cacheLabel = (kb: number) => (kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`);

export function PerfLab() {
  const [ghz, setGhz] = useState(3.0);
  const [cores, setCores] = useState(4);
  const [cache, setCache] = useState(1024);
  const [par, setPar] = useState(0.8);
  const me = perfModel({ ghz, cores, cacheKB: cache, parallel: par });
  const base = perfModel({ ghz: 3.0, cores: 1, cacheKB: 1024, parallel: par });
  const memPart = PERF_JOB.memShare * me.miss * PERF_JOB.missPenalty;
  const computeT = (PERF_JOB.instructions * PERF_JOB.baseCpi) / (ghz * 1e9);
  const waitT = (PERF_JOB.instructions * memPart) / (ghz * 1e9);
  const serialT = me.oneCore * (1 - par), parT = (me.oneCore * par) / cores;
  const scale = Math.max(base.oneCore, me.oneCore) * 1.02;
  const bar = (parts: { v: number; c: string; label: string }[]) => (
    <div className="flex h-5 w-full overflow-hidden rounded bg-white/[0.04]">
      {parts.map((p, i) => <div key={i} title={`${p.label}: ${timeText(p.v)}`} style={{ width: `${(100 * p.v) / scale}%`, background: p.c, opacity: 0.85 }} className="h-5 transition-all" />)}
    </div>
  );
  return (
    <Panel
      title="Clock speed, cache and cores"
      sub={`One job of ${PERF_JOB.instructions / 1e9} billion instructions. Change the three factors from Lecture 3 and watch the time.`}
      foot="A teaching model, not a real chip: CPU time = instructions × cycles per instruction ÷ clock rate; each cache miss stalls 100 cycles; extra cores speed up only the part of the job that can be split (Amdahl's law). Power is shown relative to the rated clock."
    >
      <div className="grid gap-x-6 gap-y-3 md:grid-cols-2">
        <Slider label={<span className="w-24 inline-block">Clock</span>} value={ghz} min={1} max={5} step={0.1} onChange={setGhz} display={`${ghz.toFixed(1)} GHz`} accent={me.overclocked ? 'co' : 'ac'} />
        <Slider label={<span className="w-24 inline-block">Parallel share</span>} value={par} min={0} max={1} step={0.05} onChange={setPar} display={`${Math.round(par * 100)} %`} />
        <div className="flex items-center gap-2.5 text-[12.5px]"><span className="w-24 text-ink-dim">Cores</span><Seg value={String(cores) as '1'} onChange={(v) => setCores(Number(v))} size="sm" options={[1, 2, 4, 8, 16].map((n) => ({ v: String(n) as '1', label: String(n) }))} /></div>
        <div className="flex items-center gap-2.5 text-[12.5px]"><span className="w-24 text-ink-dim">Cache</span><Seg value={String(cache) as '64'} onChange={(v) => setCache(Number(v))} size="sm" options={CACHES.map((k) => ({ v: String(k) as '64', label: cacheLabel(k) }))} /></div>
      </div>
      <div className="mt-4 space-y-3">
        <div>
          <div className="mb-1 flex justify-between text-[12px] text-ink-dim"><span>On one core: <span className="text-cy">doing work</span> + <span className="text-au">waiting for memory</span></span><span className="font-mono text-ink">{timeText(me.oneCore)}</span></div>
          {bar([{ v: computeT, c: CY, label: 'work' }, { v: waitT, c: AU, label: 'waiting for memory' }])}
        </div>
        <div>
          <div className="mb-1 flex justify-between text-[12px] text-ink-dim"><span>On {cores} core{cores > 1 ? 's' : ''}: <span style={{ color: CO }}>part that cannot be split</span> + <span style={{ color: PU }}>split part ÷ {cores}</span></span><span className="font-mono text-ink">{timeText(me.time)}</span></div>
          {bar([{ v: serialT, c: CO, label: 'serial part' }, { v: parT, c: PU, label: 'parallel part' }])}
        </div>
        <div>
          <div className="mb-1 flex justify-between text-[12px] text-ink-dim"><span>Baseline: 3.0 GHz, 1 core, 1 MB cache</span><span className="font-mono text-ink">{timeText(base.oneCore)}</span></div>
          {bar([{ v: base.oneCore, c: 'rgba(255,255,255,0.35)', label: 'baseline' }])}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Readout label="Clock period" value={`${fmt(1 / ghz, 3)} ns`} />
        <Readout label="Cache miss rate" value={`${fmt(me.miss * 100, 3)} %`} tone="au" />
        <Readout label="Cycles per instruction" value={fmt(me.cpi, 3)} />
        <Readout label="Faster than baseline" value={`${fmt(base.oneCore / me.time, 3)}×`} tone="ac" />
      </div>
      {me.overclocked && <div className="mt-2"><Note tone="co">{`Overclocked: ${ghz.toFixed(1)} GHz is above the rated ${RATED_GHZ} GHz. More fetch–decode–execute cycles per second — but power is about ${fmt(me.power, 2)}× normal, so the chip runs hot, drains a battery faster and can be damaged over time.`}</Note></div>}
      {!me.overclocked && cores > 1 && par < 0.5 && <div className="mt-2"><Note tone="au">Most of this job cannot be split, so extra cores sit waiting for the one doing the serial part — the delay Lecture 3 warns about.</Note></div>}
    </Panel>
  );
}
