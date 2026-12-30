// Tree basics: the vocabulary explorer, the binary-tree shape classifier and the traversal animator.
import { useMemo, useState } from 'react';
import { Panel, Seg, Readout, Btn } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Code } from '../../../kit/components/Code';
import { TreeView, TNodeView, NodeTone } from './draw';

// A binary tree written as slots of a perfect tree: slot 1 is the root, slot k has children 2k and 2k+1.
type Slots = Record<number, string>;
const depthOf = (k: number) => Math.floor(Math.log2(k));
const kidsOf = (t: Slots, k: number) => [2 * k, 2 * k + 1].filter((c) => t[c] !== undefined);
function slotNodes(t: Slots, levels: number, tone: (k: number) => NodeTone, sub?: (k: number) => string | undefined): TNodeView[] {
  return Object.keys(t).map(Number).map((k) => {
    const d = depthOf(k), pos = k - 2 ** d, span = 2 ** (levels - 1 - d);
    return { id: k, label: t[k], x: pos * span + (span - 1) / 2, y: d, parent: k > 1 ? Math.floor(k / 2) : null, tone: tone(k), sub: sub?.(k) };
  });
}
const heightAt = (t: Slots, k: number): number => (t[k] === undefined ? -1 : 1 + Math.max(heightAt(t, 2 * k), heightAt(t, 2 * k + 1)));
const sizeAt = (t: Slots, k: number): number => (t[k] === undefined ? 0 : 1 + sizeAt(t, 2 * k) + sizeAt(t, 2 * k + 1));

// The tree from the notes: A; B C; D E F G; H I under D.
const NOTES_TREE: Slots = { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G', 8: 'H', 9: 'I' };

export function TreeTerms() {
  const [sel, setSel] = useState(4);
  const t = NOTES_TREE;
  const anc: number[] = [];
  for (let k = Math.floor(sel / 2); k >= 1; k = Math.floor(k / 2)) anc.unshift(k);
  const desc: number[] = [];
  const walk = (k: number) => { for (const c of kidsOf(t, k)) { desc.push(c); walk(c); } };
  walk(sel);
  const sib = sel > 1 ? [sel ^ 1].filter((x) => t[x] !== undefined) : [];
  const kids = kidsOf(t, sel);
  const L = (ks: number[]) => ks.map((k) => t[k]).join(', ') || 'none';
  const nodes = slotNodes(t, 4, (k) => (k === sel ? 'at' : anc.includes(k) ? 'succ' : desc.includes(k) ? 'ok' : sib.includes(k) ? 'path' : 'plain'));
  const leaves = Object.keys(t).map(Number).filter((k) => !kidsOf(t, k).length);
  return (
    <Panel title="Tree vocabulary explorer" sub="The tree from the notes. Tap a node to see its relatives and measurements." foot={<>Gold = ancestors, green = descendants, accent ring = siblings. Height counts edges down to the deepest leaf below; depth counts edges up to the root. Leaves: {L(leaves)}.</>}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
          <div className="relative">
            <TreeView nodes={nodes} colW={46} rowH={62} label="the notes' tree" />
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {Object.keys(t).map(Number).map((k) => (
              <button key={k} onClick={() => setSel(k)} className={`h-8 w-8 rounded-full border font-mono text-[13px] ${k === sel ? 'border-accent bg-accent/20 text-accent' : 'border-white/15 text-ink-dim hover:border-accent/50'}`}>{t[k]}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 content-start gap-2">
          <Readout label="node" value={t[sel]} tone="ac" />
          <Readout label="level / depth" value={depthOf(sel)} />
          <Readout label="height" value={heightAt(t, sel)} />
          <Readout label="size of its subtree" value={sizeAt(t, sel)} />
          <Readout label="parent" value={sel > 1 ? t[Math.floor(sel / 2)] : 'none (root)'} />
          <Readout label="children" value={L(kids)} />
          <Readout label="siblings" value={L(sib)} />
          <Readout label="leaf?" value={kids.length ? 'no' : 'yes'} tone={kids.length ? 'ink' : 'mi'} />
          <div className="col-span-2"><Readout label="ancestors (root first)" value={L(anc)} tone="au" /></div>
          <div className="col-span-2"><Readout label="descendants" value={L(desc)} tone="mi" /></div>
          <div className="col-span-2 text-[12px] text-ink-mute">Whole tree: height = depth = {heightAt(t, 1)} (path A–B–D–H), {Object.keys(t).length} nodes, {leaves.length} leaves.</div>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
const SHAPES: Record<string, { label: string; t: Slots }> = {
  perfect: { label: 'Perfect', t: { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G' } },
  complete: { label: 'Complete', t: { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E' } },
  full: { label: 'Full, not complete', t: { 1: 'A', 2: 'B', 3: 'C', 6: 'F', 7: 'G' } },
  balanced: { label: 'Balanced only', t: { 1: 'A', 2: 'B', 3: 'C', 5: 'E' } },
  skew: { label: 'Right skew', t: { 1: 'A', 3: 'C', 7: 'G', 15: 'O' } },
};

function classify(t: Slots) {
  const ks = Object.keys(t).map(Number);
  const n = ks.length;
  const h = heightAt(t, 1);
  const full = ks.every((k) => kidsOf(t, k).length !== 1);
  const leafDepths = ks.filter((k) => !kidsOf(t, k).length).map(depthOf);
  const perfect = full && leafDepths.every((d) => d === h);
  // complete: slots 1..n all present (level order with no gaps)
  const complete = ks.every((k) => k <= n);
  const bal = (k: number): boolean => t[k] === undefined || (Math.abs(heightAt(t, 2 * k) - heightAt(t, 2 * k + 1)) <= 1 && bal(2 * k) && bal(2 * k + 1));
  return { n, h, full, perfect, complete, balanced: bal(1), leaves: leafDepths.length, nulls: n + 1 };
}

export function TreeTypes() {
  const [t, setT] = useState<Slots>(SHAPES.complete.t);
  const c = classify(t);
  const toggle = (k: number) => {
    const next = { ...t };
    if (next[k] !== undefined) {
      if (k === 1) return;
      const rm = (x: number) => { if (next[x] === undefined) return; delete next[x]; rm(2 * x); rm(2 * x + 1); };
      rm(k);
    } else if (k === 1 || next[Math.floor(k / 2)] !== undefined) next[k] = String.fromCharCode(64 + k);
    setT(next);
  };
  // draw the present nodes plus faint "add here" spots under them
  const levels = 4;
  const nodes = slotNodes(t, levels, () => 'plain');
  const spots = [];
  for (let k = 2; k < 16; k++) if (t[k] === undefined && t[Math.floor(k / 2)] !== undefined) spots.push(k);
  const W = 8 * 46;
  const px = (k: number) => { const d = depthOf(k), pos = k - 2 ** d, span = 2 ** (levels - 1 - d); return 23 + (pos * span + (span - 1) / 2) * 46; };
  const py = (k: number) => 27 + depthOf(k) * 58;
  const Flag = ({ on, label, why }: { on: boolean; label: string; why: string }) => (
    <div className={`rounded-lg border px-3 py-2 ${on ? 'border-mi/45 bg-mi/[0.07]' : 'border-white/[0.08] bg-bg/50'}`}>
      <div className={`text-[13px] font-semibold ${on ? 'text-mi' : 'text-ink-mute'}`}>{on ? '✓' : '✗'} {label}</div>
      <div className="text-[11.5px] leading-snug text-ink-mute">{why}</div>
    </div>
  );
  return (
    <Panel title="Binary tree shapes" sub="Tap a node to remove it (and everything under it); tap a dashed spot to add a node there." right={<div className="flex flex-wrap gap-1">{Object.entries(SHAPES).map(([k, s]) => <Btn key={k} tone="quiet" onClick={() => setT(s.t)}>{s.label}</Btn>)}</div>}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
          <svg viewBox={`0 0 ${W} ${4 * 58 + 10}`} className="mx-auto block w-full max-w-[460px]" role="img" aria-label="editable binary tree">
            {nodes.map((nd) => nd.parent ? <line key={`e${nd.id}`} x1={px(nd.parent as number)} y1={py(nd.parent as number)} x2={px(nd.id as number)} y2={py(nd.id as number)} stroke="rgba(255,255,255,0.25)" strokeWidth={1.6} /> : null)}
            {spots.map((k) => (
              <g key={`s${k}`} onClick={() => toggle(k)} className="cursor-pointer">
                <line x1={px(Math.floor(k / 2))} y1={py(Math.floor(k / 2))} x2={px(k)} y2={py(k)} stroke="rgba(255,255,255,0.1)" strokeDasharray="3 4" />
                <circle cx={px(k)} cy={py(k)} r={14} fill="transparent" stroke="rgb(var(--accent) / 0.45)" strokeDasharray="3 3" />
                <text x={px(k)} y={py(k) + 4} textAnchor="middle" fontSize="13" fill="rgb(var(--accent) / 0.7)">+</text>
              </g>
            ))}
            {nodes.map((nd) => (
              <g key={`n${nd.id}`} onClick={() => toggle(nd.id as number)} className="cursor-pointer">
                <circle cx={px(nd.id as number)} cy={py(nd.id as number)} r={16} fill="#1A1F29" stroke="rgb(var(--accent))" strokeWidth={1.8} />
                <text x={px(nd.id as number)} y={py(nd.id as number) + 4.5} textAnchor="middle" fontSize="13" fontWeight={600} fill="#E6EDF3" fontFamily="JetBrains Mono, monospace">{nd.label}</text>
              </g>
            ))}
          </svg>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Flag on={c.full} label="Full" why="every node has 0 or 2 children" />
            <Flag on={c.complete} label="Complete" why="every level full except the last, which fills from the left" />
            <Flag on={c.perfect} label="Perfect" why="full, and all leaves on the same level" />
            <Flag on={c.balanced} label="Balanced" why="at every node, subtree heights differ by at most 1" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Readout label="nodes n" value={c.n} />
            <Readout label="height h" value={c.h} />
            <Readout label="leaves" value={c.leaves} />
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-3 py-2 text-[12.5px] leading-relaxed text-ink-dim">
            Height {c.h} allows between <span className="text-ink">{c.h + 1}</span> (a chain) and <span className="text-ink">2<sup>{c.h + 1}</sup> − 1 = {2 ** (c.h + 1) - 1}</span> nodes (perfect). A complete tree of height {c.h} has between <span className="text-ink">2<sup>{c.h}</sup> = {2 ** c.h}</span> and {2 ** (c.h + 1) - 1}. Empty (null) child links: <span className="text-ink">n + 1 = {c.nulls}</span>.
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
const TRAV_TREES: Record<string, { label: string; t: Slots }> = {
  notes: { label: 'Notes: R A B C D E F G', t: { 1: 'R', 2: 'A', 3: 'B', 4: 'C', 5: 'D', 6: 'E', 7: 'F', 14: 'G' } },
  expr: { label: 'Expression (3+4)×(5−2)', t: { 1: '×', 2: '+', 3: '−', 4: '3', 5: '4', 6: '5', 7: '2' } },
  bst: { label: 'BST 11 9 17 5 10 13 19', t: { 1: '11', 2: '9', 3: '17', 4: '5', 5: '10', 6: '13', 7: '19' } },
};
type Order = 'pre' | 'in' | 'post' | 'level';
interface TStep { at: number; out: number[]; stack: number[]; msg: string; visit?: boolean }

export function traverse(t: Slots, order: Order): TStep[] {
  const steps: TStep[] = [];
  const out: number[] = [];
  if (order === 'level') {
    const q = [1];
    steps.push({ at: 1, out: [], stack: [...q], msg: `Level order uses a queue: start with the root ${t[1]}.` });
    while (q.length) {
      const k = q.shift()!;
      out.push(k);
      const ks = kidsOf(t, k);
      q.push(...ks);
      steps.push({ at: k, out: [...out], stack: [...q], visit: true, msg: `Dequeue and visit ${t[k]}${ks.length ? `; enqueue its children ${ks.map((c) => t[c]).join(', ')}` : ''}.` });
    }
    steps.push({ at: 0, out: [...out], stack: [], msg: `Queue empty. Level order: ${out.map((k) => t[k]).join(', ')}.` });
    return steps;
  }
  const stack: number[] = [];
  const name = { pre: 'Pre-order (Root, Left, Right)', in: 'In-order (Left, Root, Right)', post: 'Post-order (Left, Right, Root)' }[order];
  const go = (k: number) => {
    if (t[k] === undefined) return;
    stack.push(k);
    const visit = () => { out.push(k); steps.push({ at: k, out: [...out], stack: [...stack], visit: true, msg: `Visit ${t[k]} → output it.` }); };
    steps.push({ at: k, out: [...out], stack: [...stack], msg: `Call on ${t[k]}.${order === 'pre' ? ' Pre-order visits it straight away.' : ' Its left subtree comes first.'}` });
    if (order === 'pre') visit();
    go(2 * k);
    if (order === 'in') visit();
    go(2 * k + 1);
    if (order === 'post') visit();
    stack.pop();
  };
  go(1);
  steps.push({ at: 0, out: [...out], stack: [], msg: `${name}: ${out.map((k) => t[k]).join(', ')}.` });
  return steps;
}

const TRAV_CODE: Record<Exclude<Order, 'level'>, string> = {
  pre: `def preOrderTraversal(node):
    if node is None:
        return
    print(node.data, end=", ")   # Root
    preOrderTraversal(node.left)  # Left
    preOrderTraversal(node.right) # Right`,
  in: `def inOrderTraversal(node):
    if node is None:
        return
    inOrderTraversal(node.left)   # Left
    print(node.data, end=", ")    # Root
    inOrderTraversal(node.right)  # Right`,
  post: `def postOrderTraversal(node):
    if node is None:
        return
    postOrderTraversal(node.left)  # Left
    postOrderTraversal(node.right) # Right
    print(node.data, end=", ")     # Root`,
};

export function Traversal({ arg = '' }: { arg?: string }) {
  const [tk, setTk] = useState(TRAV_TREES[arg] ? arg : 'notes');
  const [order, setOrder] = useState<Order>('in');
  const t = TRAV_TREES[tk].t;
  const steps = useMemo(() => traverse(t, order), [t, order]);
  const s = useSteps(steps.length, { interval: 850, resetKey: `${tk}${order}` });
  const st = steps[s.i];
  const levels = Math.max(...Object.keys(t).map((k) => depthOf(Number(k)))) + 1;
  const nodes = slotNodes(t, levels, (k) => (k === st.at ? (st.visit ? 'found' : 'at') : st.out.includes(k) ? 'ok' : st.stack.includes(k) ? 'path' : 'plain'),
    (k) => { const i = st.out.indexOf(k); return i >= 0 ? `#${i + 1}` : undefined; });
  const printLine = order === 'pre' ? 4 : order === 'in' ? 5 : 6;
  return (
    <Panel title="Traversal animator" sub="Watch the recursion visit every node, and the output build up."
      right={<Seg value={order} onChange={setOrder} options={[{ v: 'pre', label: 'Pre' }, { v: 'in', label: 'In' }, { v: 'post', label: 'Post' }, { v: 'level', label: 'Level' }]} />}
      foot={<>Accent = the call running now, faint accent = calls still waiting on the stack, green = already output (with its position). The visit is the only line that prints — its place in the function decides the order.</>}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {Object.entries(TRAV_TREES).map(([k, v]) => <button key={k} onClick={() => setTk(k)} className={`rounded-full border px-2.5 py-0.5 text-[11.5px] ${k === tk ? 'border-accent/60 text-accent' : 'border-white/10 text-ink-dim hover:text-ink'}`}>{v.label}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2"><TreeView nodes={nodes} colW={48} rowH={64} label="tree being traversed" /></div>
          <div className="mt-3"><StepBar s={s} /></div>
          <div className="mt-2"><Narration tone={st.visit ? 'mi' : 'ac'}>{st.msg}</Narration></div>
        </div>
        <div className="min-w-0 space-y-3">
          {order !== 'level' ? <Code code={TRAV_CODE[order]} lang="python" active={st.visit ? [printLine] : st.at ? [1] : []} className="!my-0" />
            : <div className="rounded-xl border border-white/[0.08] bg-[#0B0E13] p-3 text-[13px] text-ink-dim">Level order is not recursive: it uses a <b className="text-ink">queue</b>. Dequeue a node, visit it, enqueue its children left then right. Queue now: <span className="font-mono text-accent">[{st.stack.map((k) => t[k]).join(', ')}]</span></div>}
          <div className="rounded-lg border border-white/[0.07] bg-bg/60 p-3">
            <div className="text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Output</div>
            <div className="mt-1 flex min-h-[2rem] flex-wrap gap-1">
              {st.out.map((k, i) => <span key={i} className="pop rounded-md border border-mi/50 bg-mi/15 px-2 py-0.5 font-mono text-[13px] text-ink">{t[k]}</span>)}
            </div>
          </div>
          {order !== 'level' && <div className="text-[12.5px] text-ink-dim">Call stack: <span className="font-mono text-accent">{st.stack.map((k) => t[k]).join(' → ') || 'empty'}</span></div>}
        </div>
      </div>
    </Panel>
  );
}
