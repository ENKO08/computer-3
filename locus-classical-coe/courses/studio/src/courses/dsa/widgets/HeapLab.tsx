// The heap lab: min- or max-heap, drawn as a tree and as the array that stores it, kept in step.
// Build it two ways, insert, delete the root or any element, or run heap sort, one swap at a time.
import { useMemo, useState } from 'react';
import { Panel, Btn, Seg, Field, Readout } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { TreeView, TNodeView, ArrayView, CellTone, NodeTone, parseNums } from './draw';
import * as H from '../engine/heap';

export const HEAP_PRESETS: Record<string, { label: string; keys: number[] }> = {
  er: { label: 'ER triage scores', keys: [35, 33, 42, 10, 14, 19, 27, 44, 26, 31] },
  notes: { label: 'Notes: 1 2 3 4 5', keys: [1, 2, 3, 4, 5] },
  jobs: { label: 'Print-job sizes', keys: [12, 3, 17, 8, 34, 25, 1, 9] },
};

type Op = 'insert-build' | 'heapify' | 'insert' | 'delete' | 'delete-at' | 'sort' | 'view';

/** Give every value an identity that travels with it, so swaps animate as moves. */
function trackIds(steps: H.HStep[], start: number[]): number[][] {
  let ids = start.map((_, i) => i);
  let next = start.length;
  let prev = start;
  return steps.map((s) => {
    const a = s.a;
    if (s.sw) { ids = [...ids]; const [i, j] = s.sw; [ids[i], ids[j]] = [ids[j], ids[i]]; }
    else if (a.length === prev.length + 1) ids = [...ids, next++];
    else if (a.length === prev.length - 1) {
      const moved = ids[prev.length - 1];
      ids = ids.slice(0, a.length);
      const k = a.findIndex((v, i) => v !== prev[i]);
      if (k >= 0) ids[k] = moved;
    } else if (a.length < prev.length) ids = ids.slice(0, a.length);
    prev = a;
    return ids;
  });
}

export function HeapLab({ arg = '' }: { arg?: string }) {
  const [p0, k0, op0] = arg.split(':');
  const preset = HEAP_PRESETS[p0] ?? HEAP_PRESETS.er;
  const [kind, setKind] = useState<H.HeapKind>((k0 as H.HeapKind) === 'min' ? 'min' : 'max');
  const first = useMemo(() => (op0 === 'heapify' ? H.traceBuild(preset.keys, kind) : H.traceBuildByInsert(preset.keys, kind)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [steps, setSteps] = useState<H.HStep[]>(first.steps);
  const [start, setStart] = useState<number[]>(op0 === 'heapify' ? preset.keys : []);
  const [heap, setHeap] = useState<number[]>(first.a);
  const [op, setOp] = useState<Op>(op0 === 'heapify' ? 'heapify' : 'insert-build');
  const [seq, setSeq] = useState(preset.keys.join(', '));
  const [val, setVal] = useState('50');
  const [idx, setIdx] = useState('1');
  const [run, setRun] = useState(0);
  const s = useSteps(steps.length, { interval: 1000, resetKey: run, at: run === 0 ? 'end' : 'start', autoplay: run > 0 });
  const ids = useMemo(() => trackIds(steps, start), [steps, start]);
  const st = steps[s.i] ?? steps[0];
  const id = ids[s.i] ?? [];

  const apply = (o: Op, r: { steps: H.HStep[]; a: number[] }, from: number[]) => { setOp(o); setSteps(r.steps); setStart(from); setHeap(r.a); setRun((x) => x + 1); };
  const keys = parseNums(seq, 15);
  const doBuild = (o: 'insert-build' | 'heapify', k = kind) => apply(o, o === 'heapify' ? H.traceBuild(keys, k) : H.traceBuildByInsert(keys, k), o === 'heapify' ? keys : []);
  const setK = (k: H.HeapKind) => { setKind(k); if (op === 'heapify' || op === 'insert-build') doBuild(op, k); else apply('heapify', H.traceBuild(heap, k), heap); };
  const v = Number(val), okV = val.trim() !== '' && Number.isInteger(v);
  const ix = Number(idx), okIx = Number.isInteger(ix) && ix >= 0 && ix < heap.length;

  const size = st.size ?? st.a.length;
  const n = st.a.length;
  const levels = Math.max(1, Math.floor(Math.log2(Math.max(1, size))) + 1);
  const nodes: TNodeView[] = [];
  for (let i = 0; i < Math.min(size, n); i++) {
    const d = Math.floor(Math.log2(i + 1));
    const pos = i - (2 ** d - 1);
    const span = 2 ** (levels - 1 - d);
    const tone: NodeTone = st.sw?.includes(i) ? 'swap' : st.hl?.includes(i) ? (st.hl[0] === i ? 'at' : 'cmp') : st.ok?.includes(i) ? 'ok' : 'plain';
    nodes.push({ id: id[i] ?? `x${i}`, label: String(st.a[i]), x: pos * span + (span - 1) / 2, y: d, parent: i ? id[H.parent(i)] ?? null : null, tone, sub: `[${i}]` });
  }
  const tones: Record<number, CellTone> = {};
  st.a.forEach((_, i) => {
    if (i >= size) tones[i] = 'ok';
    else if (st.sw?.includes(i)) tones[i] = 'swap';
    else if (st.hl?.includes(i)) tones[i] = 'hl';
    else if (st.ok?.includes(i)) tones[i] = 'ok';
  });
  const focus = st.hl?.[0] ?? st.sw?.[1];
  const before = start;
  const after = steps[steps.length - 1].a;
  const swapsSoFar = steps.slice(0, s.i + 1).filter((x) => x.sw).length;
  const tone = st.ok?.length ? 'mi' : st.sw ? 'au' : 'ac';
  const word = kind === 'max' ? 'largest' : 'smallest';

  return (
    <Panel
      title={`${kind === 'max' ? 'Max' : 'Min'}-heap lab`}
      sub={`${kind === 'max' ? 'Every parent ≥ its children' : 'Every parent ≤ its children'}, and the tree is complete — so it fits in an array with no gaps`}
      right={<Seg value={kind} onChange={setK} options={[{ v: 'min', label: 'Min-heap' }, { v: 'max', label: 'Max-heap' }]} />}
      foot={<>The array <b>is</b> the heap: node <span className="font-mono">i</span> has children at <span className="font-mono">2i+1</span> and <span className="font-mono">2i+2</span> and its parent at <span className="font-mono">⌊(i−1)/2⌋</span>. <span className="text-accent">Accent</span> = compared, <span className="text-au">gold</span> = just swapped, <span className="text-mi">green</span> = settled{op === 'sort' ? ' (in heap sort, green cells are the sorted output)' : ''}.</>}
    >
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Dataset" value={seq} onChange={setSeq} width="w-[17rem] max-w-full" />
        <Btn tone={op === 'insert-build' ? 'primary' : 'ghost'} onClick={() => doBuild('insert-build')}>Build by inserting</Btn>
        <Btn tone={op === 'heapify' ? 'primary' : 'ghost'} onClick={() => doBuild('heapify')}>Build bottom-up</Btn>
        {Object.entries(HEAP_PRESETS).map(([k, p]) => (
          <button key={k} onClick={() => { setSeq(p.keys.join(', ')); apply('insert-build', H.traceBuildByInsert(p.keys, kind), []); }} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-ink-dim hover:border-accent/50 hover:text-accent">{p.label}</button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <Field label="Key" value={val} onChange={setVal} onEnter={() => okV && apply('insert', H.traceInsert(heap, v, kind), heap)} width="w-20" />
        <Btn disabled={!okV} onClick={() => apply('insert', H.traceInsert(heap, v, kind), heap)}>Insert</Btn>
        <Btn disabled={!heap.length} onClick={() => apply('delete', H.traceDeleteRoot(heap, kind), heap)}>Delete root ({word})</Btn>
        <Field label="index" value={idx} onChange={setIdx} width="w-14" />
        <Btn disabled={!okIx} onClick={() => apply('delete-at', H.traceDeleteAt(heap, ix, kind), heap)}>Delete at index</Btn>
        <Btn disabled={heap.length < 2} onClick={() => apply('sort', H.traceHeapSort(keys), keys)} title="Heap sort the dataset (uses a max-heap, sorts ascending)">Heap sort the dataset</Btn>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
            {nodes.length ? <TreeView nodes={nodes} colW={44} rowH={64} label={`${kind}-heap as a tree`} /> : <div className="py-14 text-center text-[13px] text-ink-mute">Empty heap</div>}
          </div>
          <div className="mt-3 rounded-xl border border-white/[0.06] bg-bg/50 px-2 pt-3">
            <ArrayView values={st.a} tones={tones} cell={40} />
          </div>
          <div className="mt-3"><StepBar s={s} /></div>
          <div className="mt-2"><Narration tone={tone as 'ac' | 'mi' | 'au'}>{st.msg}</Narration></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Readout label="size" value={size} />
            <Readout label={`root (${word})`} value={st.a.length ? st.a[0] : '–'} tone="ac" />
            <Readout label="height" value={size ? Math.floor(Math.log2(size)) : '–'} />
            <Readout label="swaps so far" value={swapsSoFar} tone="au" />
            <Readout label="heap property" value={H.isHeap(st.a, op === 'sort' ? 'max' : kind, size) ? 'holds' : 'broken'} tone={H.isHeap(st.a, op === 'sort' ? 'max' : kind, size) ? 'mi' : 'co'} />
            <Readout label="taken out" value={st.out ?? '–'} />
          </div>
          {focus !== undefined && focus < n && (
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 p-3 font-mono text-[12.5px] leading-relaxed text-ink-dim">
              <div className="mb-1 font-sans text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Index arithmetic for i = {focus}</div>
              <div>parent = ⌊({focus}−1)/2⌋ = <span className="text-ink">{focus ? H.parent(focus) : '— (root)'}</span></div>
              <div>left = 2·{focus}+1 = <span className="text-ink">{2 * focus + 1}</span>{2 * focus + 1 >= size && ' (none)'}</div>
              <div>right = 2·{focus}+2 = <span className="text-ink">{2 * focus + 2}</span>{2 * focus + 2 >= size && ' (none)'}</div>
            </div>
          )}
          <div className="rounded-lg border border-white/[0.07] bg-bg/60 p-3 text-[12.5px]">
            <div className="mb-1.5 text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Before → after this operation</div>
            <div className="font-mono text-ink-dim">before: <span className="text-ink">[{before.join(', ')}]</span></div>
            <div className="mt-1 font-mono text-ink-dim">after: <span className="text-mi">[{after.join(', ')}]</span></div>
          </div>
        </div>
      </div>
    </Panel>
  );
}
