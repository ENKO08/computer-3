// Linear structures: an array with shifting, a linked list with pointers, a stack and a circular queue.
import { useMemo, useState } from 'react';
import { Panel, Btn, Seg, Field, Readout } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { ArrayView, CellTone, useTween } from './draw';
import * as S from '../engine/lists';

// ------------------------------------------------------------------------------------------------
// Arrays: insertion and deletion shift elements; access by index is one multiply and one add.
interface AStep { a: (number | null)[]; tones: Record<number, CellTone>; msg: string; moves: number }
const CAP = 10;

function arrInsert(a0: (number | null)[], n: number, k: number, x: number): AStep[] {
  const a = [...a0];
  const st: AStep[] = [];
  let moves = 0;
  if (n >= CAP) return [{ a, tones: {}, msg: `The array is full (${CAP} of ${CAP}). A static array cannot grow: you would need a new, bigger array and copy everything — O(n).`, moves }];
  if (k < 0 || k > n) return [{ a, tones: {}, msg: `Position ${k} is outside 0…${n}: insert positions must keep the elements contiguous.`, moves }];
  st.push({ a: [...a], tones: { [k]: 'hl' }, msg: `Insert ${x} at index ${k}. Everything from index ${k} to ${n - 1} must move one place right first — start from the end so nothing is overwritten.`, moves });
  for (let i = n; i > k; i--) {
    a[i] = a[i - 1];
    moves++;
    st.push({ a: [...a], tones: { [i]: 'swap', [i - 1]: 'hl' }, msg: `Shift A[${i - 1}] = ${a[i]} into A[${i}].`, moves });
  }
  a[k] = x;
  moves++;
  st.push({ a: [...a], tones: { [k]: 'new' }, msg: `Write ${x} into A[${k}]. ${moves - 1} shift${moves === 2 ? '' : 's'} + 1 write: inserting near the front costs O(n).`, moves });
  return st;
}

function arrDelete(a0: (number | null)[], n: number, k: number): AStep[] {
  const a = [...a0];
  const st: AStep[] = [];
  let moves = 0;
  if (k < 0 || k >= n) return [{ a, tones: {}, msg: `There is no element at index ${k}.`, moves }];
  st.push({ a: [...a], tones: { [k]: 'bad' }, msg: `Delete A[${k}] = ${a[k]}. To keep the elements contiguous, shift everything after it one place left.`, moves });
  for (let i = k; i < n - 1; i++) {
    a[i] = a[i + 1];
    moves++;
    st.push({ a: [...a], tones: { [i]: 'swap', [i + 1]: 'hl' }, msg: `Move A[${i + 1}] = ${a[i]} into A[${i}].`, moves });
  }
  a[n - 1] = null;
  st.push({ a: [...a], tones: {}, msg: `Clear the old last slot. ${moves} shift${moves === 1 ? '' : 's'}: deleting near the front costs O(n); deleting the last element costs O(1).`, moves });
  return st;
}

export function ArrayOps() {
  const [a, setA] = useState<(number | null)[]>([20, 13, 54, 2, 67, 2, 4, null, null, null]);
  const [steps, setSteps] = useState<AStep[]>([{ a: [20, 13, 54, 2, 67, 2, 4, null, null, null], tones: {}, msg: 'An array of capacity 10 holding 7 integers (the example from the notes). Try an operation.', moves: 0 }]);
  const [k, setK] = useState('2');
  const [x, setX] = useState('99');
  const [run, setRun] = useState(0);
  const s = useSteps(steps.length, { interval: 700, resetKey: run, autoplay: run > 0 });
  const st = steps[s.i];
  const n = a.filter((v) => v !== null).length;
  const K = Number(k), X = Number(x);
  const play = (ss: AStep[]) => { setSteps(ss); setA(ss[ss.length - 1].a); setRun((r) => r + 1); };
  const base = 1000, size = 4;
  const access = () => {
    if (!(K >= 0 && K < n)) return play([{ a, tones: {}, msg: `Index ${K} is not in use.`, moves: 0 }]);
    play([{ a, tones: { [K]: 'found' }, msg: `A[${K}] lives at base + ${K} × size = ${base} + ${K} × ${size} = ${base + K * size}. One multiply and one add, whatever the index: access is O(1). Its value is ${a[K]}.`, moves: 0 }]);
  };
  const search = () => {
    const ss: AStep[] = [];
    for (let i = 0; i < n; i++) {
      if (a[i] === X) { ss.push({ a, tones: { [i]: 'found' }, msg: `A[${i}] = ${X}: found after ${i + 1} comparison${i ? 's' : ''}.`, moves: 0 }); return play(ss); }
      ss.push({ a, tones: { [i]: 'hl' }, msg: `A[${i}] = ${a[i]} ≠ ${X}.`, moves: 0 });
    }
    ss.push({ a, tones: {}, msg: `${X} is not in the array: all ${n} elements were checked. Unsorted search is O(n).`, moves: 0 });
    play(ss);
  };
  return (
    <Panel title="Array operations" sub="Fixed capacity, contiguous elements, constant-time access by index" foot={<>Address of A[i] = base + i × (size of one element). Here base = {base} and each integer takes {size} bytes.</>}>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="index k" value={k} onChange={setK} width="w-14" />
        <Field label="value x" value={x} onChange={setX} width="w-16" />
        <Btn tone="primary" onClick={() => play(arrInsert(a, n, K, X))}>Insert x at k</Btn>
        <Btn onClick={() => play(arrDelete(a, n, K))}>Delete at k</Btn>
        <Btn onClick={() => play(K >= 0 && K < n ? [{ a: a.map((v, i) => (i === K ? X : v)), tones: { [K]: 'new' }, msg: `Overwrite A[${K}] with ${X}: no shifting, O(1). (The old value is lost.)`, moves: 1 }] : [{ a, tones: {}, msg: `Index ${K} is not in use.`, moves: 0 }])}>Replace at k</Btn>
        <Btn onClick={access}>Access A[k]</Btn>
        <Btn onClick={search}>Search for x</Btn>
        <Btn tone="quiet" onClick={() => play([{ a: [20, 13, 54, 2, 67, 2, 4, null, null, null], tones: {}, msg: 'Reset to the notes’ example.', moves: 0 }])}>Reset</Btn>
      </div>
      <div className="mt-4 rounded-xl border border-ink/[0.06] bg-bg/50 px-2 pt-4">
        <ArrayView values={st.a} tones={st.tones} cell={46} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div><StepBar s={s} /></div>
        <div className="flex gap-2"><Readout label="used / capacity" value={`${st.a.filter((v) => v !== null).length} / ${CAP}`} /><Readout label="moves" value={st.moves} tone="au" /></div>
      </div>
      <div className="mt-2"><Narration>{st.msg}</Narration></div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
// Linked lists: nodes joined by pointers; we only ever change a pointer or two.
interface LNode { id: number; v: number }
interface LStep { list: LNode[]; extra?: { node: LNode; at: number }; cur?: number; prev?: number; hot?: number[]; gone?: number; msg: string; visits: number }
type LMode = 'singly' | 'doubly' | 'circular';
let lid = 100;

function llOps(list: LNode[], op: string, x: number, p: number): { steps: LStep[]; list: LNode[] } {
  const L = list;
  const n = L.length;
  const st: LStep[] = [];
  const nn = { id: lid++, v: x };
  if (op === 'ins-head') {
    st.push({ list: L, extra: { node: nn, at: 0 }, msg: `Make a new node holding ${x}.`, visits: 0 });
    st.push({ list: L, extra: { node: nn, at: 0 }, hot: [nn.id], msg: `Point its next at the current head${n ? ` (${L[0].v})` : ' (null)'}.`, visits: 0 });
    const next = [nn, ...L];
    st.push({ list: next, hot: [nn.id], cur: 0, msg: `Move head to the new node. Two pointer changes, no matter how long the list is: O(1).`, visits: 0 });
    return { steps: st, list: next };
  }
  if (op === 'ins-tail' || op === 'ins-pos') {
    const pos = op === 'ins-tail' ? n : Math.max(0, Math.min(n, p));
    if (pos === 0) return llOps(L, 'ins-head', x, 0);
    for (let i = 0; i < pos; i++) st.push({ list: L, cur: i, msg: i < pos - 1 ? `Walk: cur is at node ${i} (${L[i].v}).` : `cur is at node ${pos - 1} (${L[pos - 1].v}), the node before position ${pos}.`, visits: i + 1 });
    st.push({ list: L, cur: pos - 1, extra: { node: nn, at: pos }, msg: `Make a new node holding ${x}.`, visits: pos });
    st.push({ list: L, cur: pos - 1, extra: { node: nn, at: pos }, hot: [nn.id], msg: `Point the new node's next at ${pos < n ? `the node now at position ${pos} (${L[pos].v})` : 'null — it will be the last node'}.`, visits: pos });
    const next = [...L.slice(0, pos), nn, ...L.slice(pos)];
    st.push({ list: next, cur: pos - 1, hot: [L[pos - 1].id], msg: `Point ${L[pos - 1].v}'s next at the new node. The walk cost ${pos} step${pos > 1 ? 's' : ''}: O(n) in the worst case${op === 'ins-tail' ? ' (keeping a tail pointer makes inserting at the end O(1))' : ''}.`, visits: pos });
    return { steps: st, list: next };
  }
  if (!n) return { steps: [{ list: L, msg: 'The list is empty: nothing to delete.', visits: 0 }], list: L };
  if (op === 'del-head') {
    st.push({ list: L, cur: 0, gone: L[0].id, msg: `Remember the head node (${L[0].v}) in a temporary pointer.`, visits: 0 });
    const next = L.slice(1);
    st.push({ list: next, hot: next.length ? [next[0].id] : [], msg: `Move head to the next node${next.length ? ` (${next[0].v})` : ' (null)'} and dispose of the old one. O(1).`, visits: 0 });
    return { steps: st, list: next };
  }
  if (op === 'del-tail' || op === 'del-pos') {
    const pos = op === 'del-tail' ? n - 1 : Math.max(0, Math.min(n - 1, p));
    if (pos === 0) return llOps(L, 'del-head', x, 0);
    for (let i = 1; i <= pos; i++) st.push({ list: L, cur: i, prev: i - 1, msg: `Walk with two pointers: prev at ${L[i - 1].v}, cur at ${L[i].v}.`, visits: i + 1 });
    st.push({ list: L, cur: pos, prev: pos - 1, gone: L[pos].id, hot: [L[pos - 1].id], msg: `cur is the node to delete (${L[pos].v}). Point prev's next at ${pos + 1 < n ? `cur's next (${L[pos + 1].v})` : 'null'}.`, visits: pos + 1 });
    const next = L.filter((_, i) => i !== pos);
    st.push({ list: next, hot: [L[pos - 1].id], msg: `Dispose of ${L[pos].v}. We needed the node *before* it, which is why deleting the tail of a singly linked list is O(n).`, visits: pos + 1 });
    return { steps: st, list: next };
  }
  if (op === 'search') {
    for (let i = 0; i < n; i++) {
      if (L[i].v === x) { st.push({ list: L, cur: i, msg: `${L[i].v} = ${x}: found at position ${i} after visiting ${i + 1} node${i ? 's' : ''}.`, visits: i + 1 }); return { steps: st, list: L }; }
      st.push({ list: L, cur: i, msg: `${L[i].v} ≠ ${x}: follow next.`, visits: i + 1 });
    }
    st.push({ list: L, msg: `Reached null: ${x} is not in the list. No index jumping here — always O(n).`, visits: n });
    return { steps: st, list: L };
  }
  // traverse
  for (let i = 0; i < n; i++) st.push({ list: L, cur: i, msg: `Visit ${L[i].v}${i + 1 < n ? ', then follow next' : ''}.`, visits: i + 1 });
  st.push({ list: L, msg: `next is null: stop. Traversing n nodes is O(n).`, visits: n });
  return { steps: st, list: L };
}

export function LinkedList() {
  const init = useMemo(() => [4, 7, 2, 9].map((v) => ({ id: lid++, v })), []);
  const [list, setList] = useState<LNode[]>(init);
  const [steps, setSteps] = useState<LStep[]>([{ list: init, msg: 'A singly linked list holding 4, 7, 2, 9 — each node points to the next; the last points to null.', visits: 0 }]);
  const [mode, setMode] = useState<LMode>('singly');
  const [x, setX] = useState('5');
  const [p, setP] = useState('2');
  const [run, setRun] = useState(0);
  const s = useSteps(steps.length, { interval: 900, resetKey: run, autoplay: run > 0 });
  const st = steps[s.i];
  const go = (op: string) => { const r = llOps(list, op, Number(x), Number(p)); setSteps(r.steps); setList(r.list); setRun((v) => v + 1); };
  const NW = 74, GAP = 38, Y = 70, X0 = 58;
  const pos = new Map<number, [number, number]>();
  st.list.forEach((nd, i) => pos.set(nd.id, [X0 + i * (NW + GAP), Y]));
  // a new node waits above the gap where it will go
  if (st.extra) pos.set(st.extra.node.id, [X0 + st.extra.at * (NW + GAP) - (NW + GAP) / 2 + 4, 6]);
  const items = st.extra ? [...st.list, st.extra.node] : st.list;
  const tw = useTween(pos, 380);
  const P = (id: number) => tw.get(id) ?? pos.get(id) ?? [0, 0];
  const W = Math.max(520, X0 + (st.list.length + 1) * (NW + GAP) + 30);
  const H = 150;
  const arrow = (from: LNode, to: LNode | null, hot: boolean, key: string, back = false) => {
    const [x1, y1] = P(from.id);
    if (!to) {
      return (
        <g key={key}>
          <line x1={x1 + NW - 14} y1={y1 + 17} x2={x1 + NW + GAP - 8} y2={y1 + 17} stroke={hot ? 'rgb(var(--accent))' : 'rgb(var(--t-ink) / 0.4)'} strokeWidth={hot ? 2.4 : 1.6} markerEnd="url(#llarrow)" />
          <text x={x1 + NW + GAP - 4} y={y1 + 21} fontSize="11.5" fill="rgb(var(--t-mute))" fontFamily="JetBrains Mono, monospace">null</text>
        </g>
      );
    }
    const [x2, y2] = P(to.id);
    if (back) return <path key={key} d={`M${x2 + 8},${y2 + 30} C${x2 - 10},${y2 + 60} ${x1 + NW + 10},${y1 + 60} ${x1 + NW - 8},${y1 + 30}`} fill="none" stroke="rgb(var(--t-ink) / 0.3)" strokeWidth={1.4} markerEnd="url(#llarrow)" />;
    const sx = x1 + NW - 14, sy = y1 + 17, ex = x2 - 2, ey = y2 + 17;
    return <path key={key} d={`M${sx},${sy} C${(sx + ex) / 2},${sy} ${(sx + ex) / 2},${ey} ${ex},${ey}`} fill="none" stroke={hot ? 'rgb(var(--accent))' : 'rgb(var(--t-ink) / 0.4)'} strokeWidth={hot ? 2.4 : 1.6} markerEnd="url(#llarrow)" />;
  };
  const Lst = st.list;
  const extraNext = st.extra ? (st.extra.at < Lst.length ? Lst[st.extra.at] : null) : undefined;
  return (
    <Panel title="Linked list" sub="Each node holds data and a pointer to the next node" right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'singly', label: 'Singly' }, { v: 'doubly', label: 'Doubly' }, { v: 'circular', label: 'Circular' }]} />}
      foot={mode === 'doubly' ? 'Doubly linked: each node also points back to its predecessor (faint arrows), so you can walk both ways and delete a node without hunting for the one before it — at the cost of an extra pointer per node.' : mode === 'circular' ? 'Circular: the last node points back to the head instead of null, so there is no end. When traversing, stop when you get back to where you started.' : 'The operations below follow the notes: insert at the beginning, end or position p; delete the first, last or a middle node; traverse; search.'}>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="value" value={x} onChange={setX} width="w-14" />
        <Field label="position p" value={p} onChange={setP} width="w-12" />
        <Btn tone="primary" onClick={() => go('ins-head')}>Insert at head</Btn>
        <Btn onClick={() => go('ins-tail')}>Insert at end</Btn>
        <Btn onClick={() => go('ins-pos')}>Insert at p</Btn>
        <Btn onClick={() => go('del-head')}>Delete head</Btn>
        <Btn onClick={() => go('del-tail')}>Delete last</Btn>
        <Btn onClick={() => go('del-pos')}>Delete at p</Btn>
        <Btn onClick={() => go('search')}>Search value</Btn>
        <Btn tone="quiet" onClick={() => go('traverse')}>Traverse</Btn>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-ink/[0.06] bg-bg/50 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="block" style={{ width: W, maxWidth: '100%' }} role="img" aria-label="linked list diagram">
          <defs><marker id="llarrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="rgb(var(--t-ink) / 0.7)" /></marker></defs>
          {Lst.length > 0 && (() => { const [hx, hy] = P(Lst[0].id); return <g><text x={hx + 6} y={hy + 54} fontSize="11" fill="rgb(var(--accent))" fontWeight={700}>head</text><line x1={hx + 18} y1={hy + 44} x2={hx + 18} y2={hy + 37} stroke="rgb(var(--accent))" strokeWidth={1.6} markerEnd="url(#llarrow)" /></g>; })()}
          {Lst.map((nd, i) => {
            const next = i + 1 < Lst.length ? Lst[i + 1] : null;
            if (mode === 'circular' && i === Lst.length - 1 && Lst.length > 1) {
              const [x1, y1] = P(nd.id), [x2, y2] = P(Lst[0].id);
              return <path key={`a${nd.id}`} d={`M${x1 + NW - 14},${y1 + 17} C${x1 + NW + 30},${y1 + 17} ${x1 + NW + 30},${y1 - 30} ${(x1 + x2) / 2},${y1 - 30} S${x2 - 30},${y2 + 17} ${x2 - 2},${y2 + 17}`} fill="none" stroke="rgb(var(--t-ink) / 0.4)" strokeWidth={1.6} markerEnd="url(#llarrow)" />;
            }
            return arrow(nd, next, !!st.hot?.includes(nd.id), `a${nd.id}`);
          })}
          {mode === 'doubly' && Lst.slice(1).map((nd, i) => arrow(nd, Lst[i], false, `b${nd.id}`, true))}
          {st.extra && arrow(st.extra.node, extraNext ?? null, !!st.hot?.includes(st.extra.node.id), 'ax')}
          {items.map((nd) => {
            const [x0, y0] = P(nd.id);
            const i = Lst.findIndex((q) => q.id === nd.id);
            const isCur = st.cur !== undefined && i === st.cur, isPrev = st.prev !== undefined && i === st.prev;
            const gone = st.gone === nd.id;
            const isNew = st.extra?.node.id === nd.id;
            const stroke = gone ? 'rgb(var(--t-co))' : isCur ? 'rgb(var(--accent))' : isPrev ? 'rgb(var(--t-au))' : isNew ? 'rgb(var(--t-mi))' : 'rgb(var(--t-ink) / 0.3)';
            return (
              <g key={`n${nd.id}`} transform={`translate(${x0} ${y0})`}>
                <rect width={NW} height={34} rx={7} fill={gone ? 'rgb(var(--t-co) / 0.15)' : isCur ? 'rgb(var(--accent) / 0.18)' : 'rgb(var(--t-raise))'} stroke={stroke} strokeWidth={isCur || gone || isNew ? 2.2 : 1.4} />
                <line x1={NW - 24} y1={0} x2={NW - 24} y2={34} stroke="rgb(var(--t-ink) / 0.18)" />
                <text x={(NW - 24) / 2} y={22} textAnchor="middle" fontSize="14" fontWeight={600} fill="rgb(var(--t-ink))" fontFamily="JetBrains Mono, monospace">{nd.v}</text>
                <circle cx={NW - 12} cy={17} r={3} fill="rgb(var(--t-ink) / 0.7)" />
                {isCur && <text x={NW / 2} y={-8} textAnchor="middle" fontSize="11" fontWeight={700} fill="rgb(var(--accent))">cur</text>}
                {isPrev && <text x={NW / 2} y={-8} textAnchor="middle" fontSize="11" fontWeight={700} fill="rgb(var(--t-au))">prev</text>}
              </g>
            );
          })}
          {Lst.length === 0 && !st.extra && <text x={X0} y={Y + 22} fontSize="13" fill="rgb(var(--t-mute))">head → null (empty list)</text>}
        </svg>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div><StepBar s={s} /></div>
        <div className="flex gap-2"><Readout label="length" value={st.list.length} /><Readout label="nodes visited" value={st.visits} tone="au" /></div>
      </div>
      <div className="mt-2"><Narration>{st.msg}</Narration></div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
// Stack: push / pop with overflow and underflow, plus the two classic applications.
type StMode = 'basic' | 'brackets' | 'postfix';
export function StackLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<StMode>((['basic', 'brackets', 'postfix'].includes(arg) ? arg : 'basic') as StMode);
  const CAPS = 6;
  const [stack, setStack] = useState<string[]>(['12', '7', '30']);
  const [log, setLog] = useState<{ msg: string; bad?: boolean }>({ msg: 'A stack of capacity 6 with 12, 7, 30 pushed in that order — 30 is on top.' });
  const [x, setX] = useState('5');
  const [expr, setExpr] = useState(mode === 'postfix' ? '5 3 + 8 2 - *' : '{ ( a + b ) * [ c - d ] }');
  const trace = useMemo(() => (mode === 'brackets' ? S.balanced(expr.replace(/\s+/g, '')) : mode === 'postfix' ? S.postfix(expr) : []), [mode, expr]);
  const s = useSteps(Math.max(1, trace.length), { interval: 900, resetKey: `${mode}${expr}` });
  const t = trace[s.i];
  const shown = mode === 'basic' ? stack : t?.stack ?? [];
  const toks = mode === 'brackets' ? expr.replace(/\s+/g, '').split('') : expr.trim().split(/\s+/);
  const push = () => { if (stack.length >= CAPS) setLog({ msg: `Push ${x}: the stack is full — **overflow**. Nothing is added.`, bad: true }); else { setStack([...stack, x]); setLog({ msg: `Push ${x}: it goes on top. O(1).` }); } };
  const pop = () => { if (!stack.length) setLog({ msg: 'Pop: the stack is empty — **underflow**. There is nothing to return.', bad: true }); else { setLog({ msg: `Pop returns ${stack[stack.length - 1]}, the last item pushed (LIFO). O(1).` }); setStack(stack.slice(0, -1)); } };
  const top = () => setLog(stack.length ? { msg: `Top() returns ${stack[stack.length - 1]} without removing it.` } : { msg: 'Top() on an empty stack is an underflow error.', bad: true });
  return (
    <Panel title="Stack" sub="Last in, first out: push and pop at the top only" right={<Seg size="sm" value={mode} onChange={(m) => { setMode(m); setExpr(m === 'postfix' ? '5 3 + 8 2 - *' : '{ ( a + b ) * [ c - d ] }'); }} options={[{ v: 'basic', label: 'Push & pop' }, { v: 'brackets', label: 'Balanced brackets' }, { v: 'postfix', label: 'Postfix' }]} />}>
      {mode === 'basic' ? (
        <div className="flex flex-wrap items-end gap-2">
          <Field label="value" value={x} onChange={setX} onEnter={push} width="w-16" />
          <Btn tone="primary" onClick={push}>Push</Btn>
          <Btn onClick={pop}>Pop</Btn>
          <Btn onClick={top}>Top</Btn>
          <Btn tone="quiet" onClick={() => { setStack([]); setLog({ msg: 'Emptied. IsEmptyStack() is now true.' }); }}>Clear</Btn>
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <Field label={mode === 'brackets' ? 'expression' : 'postfix (space-separated)'} value={expr} onChange={setExpr} width="w-[18rem] max-w-full" />
          {(mode === 'brackets' ? ['{ ( a + b ) * [ c - d ] }', '( [ ) ]', '( ( a + b )'] : ['5 3 + 8 2 - *', '2 3 4 * +', '6 2 / 3 -']).map((e) => <button key={e} onClick={() => setExpr(e)} className="rounded-full border border-ink/10 px-2.5 py-0.5 font-mono text-[11.5px] text-ink-dim hover:border-accent/50 hover:text-accent">{e}</button>)}
        </div>
      )}
      <div className="mt-4 grid items-end gap-5 sm:grid-cols-[150px_minmax(0,1fr)]">
        <div className="mx-auto flex w-[130px] flex-col-reverse items-stretch rounded-b-xl border-x-2 border-b-2 border-ink/25 px-2 pb-2 pt-6" style={{ minHeight: CAPS * 38 + 30 }}>
          {shown.map((v, i) => (
            <div key={`${i}-${v}`} className={`pop mt-1.5 flex h-8 items-center justify-center rounded-md border font-mono text-[14px] ${i === shown.length - 1 ? 'border-accent bg-accent/20 text-ink' : 'border-ink/15 bg-bg-raise text-ink-dim'}`}>{v}</div>
          ))}
        </div>
        <div className="space-y-3">
          {mode !== 'basic' && (
            <div className="flex flex-wrap gap-1">
              {toks.map((c, i) => <span key={i} className={`rounded px-1.5 py-0.5 font-mono text-[14px] ${t && i === t.i ? 'bg-accent/25 text-ink ring-1 ring-accent' : t && i < t.i ? 'text-ink-dim' : 'text-ink-mute'}`}>{c}</span>)}
            </div>
          )}
          {mode !== 'basic' && <StepBar s={s} compact />}
          <Narration tone={mode === 'basic' ? (log.bad ? 'co' : 'ac') : t?.bad ? 'co' : t?.ok ? 'mi' : 'ac'}>{mode === 'basic' ? log.msg : t?.msg ?? ''}</Narration>
          <div className="flex gap-2"><Readout label="size" value={shown.length} /><Readout label="top" value={shown.length ? shown[shown.length - 1] : '–'} tone="ac" />{mode === 'basic' && <Readout label="capacity" value={CAPS} />}</div>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
// Queues: a circular array (front and rear chase each other round), a deque, and a priority queue.
type QMode = 'circular' | 'deque' | 'priority';
export function QueueLab() {
  const N = 8;
  const [mode, setMode] = useState<QMode>('circular');
  const [buf, setBuf] = useState<(string | null)[]>(['A', 'B', 'C', null, null, null, null, null]);
  const [front, setFront] = useState(0);
  const [count, setCount] = useState(3);
  const [dq, setDq] = useState<string[]>(['26', '50', '13', '5']);
  const [pq, setPq] = useState<{ v: string; p: number }[]>([{ v: 'print report', p: 2 }, { v: 'fire alarm', p: 9 }, { v: 'email', p: 4 }]);
  const [x, setX] = useState('D');
  const [pr, setPr] = useState('5');
  const [log, setLog] = useState<{ msg: string; bad?: boolean }>({ msg: 'A circular array of 8 slots holding A, B, C. front = 0, rear = (front + count − 1) mod 8 = 2.' });
  const rear = (front + count - 1 + N) % N;
  const enq = () => {
    if (count === N) return setLog({ msg: `EnQueue(${x}): the queue is full — **overflow**.`, bad: true });
    const r = (front + count) % N;
    const b = [...buf]; b[r] = x; setBuf(b); setCount(count + 1);
    setLog({ msg: `EnQueue(${x}) at the rear: rear = (${front} + ${count}) mod ${N} = ${r}.${r < rear ? ' It wrapped round to the start — that is the point of a circular array.' : ''} O(1).` });
  };
  const deq = () => {
    if (!count) return setLog({ msg: 'DeQueue: the queue is empty — **underflow**.', bad: true });
    const v = buf[front]; const b = [...buf]; b[front] = null; setBuf(b);
    const f = (front + 1) % N; setFront(f); setCount(count - 1);
    setLog({ msg: `DeQueue returns ${v}, the oldest item (FIFO). front moves to (${front} + 1) mod ${N} = ${f}. Nothing shifts: O(1).` });
  };
  const R = 92, cx = 130, cy = 118;
  return (
    <Panel title="Queues" sub="First in, first out — and two useful variations" right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'circular', label: 'Circular array' }, { v: 'deque', label: 'Deque' }, { v: 'priority', label: 'Priority queue' }]} />}>
      {mode === 'circular' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="value" value={x} onChange={setX} onEnter={enq} width="w-16" />
            <Btn tone="primary" onClick={enq}>EnQueue (rear)</Btn>
            <Btn onClick={deq}>DeQueue (front)</Btn>
            <Btn tone="quiet" onClick={() => setLog({ msg: count ? `Front() = ${buf[front]}.` : 'Front() on an empty queue is an error.', bad: !count })}>Front</Btn>
          </div>
          <div className="mt-3 grid items-center gap-4 sm:grid-cols-[260px_minmax(0,1fr)]">
            <svg viewBox="0 0 260 236" className="mx-auto block w-full max-w-[260px]" role="img" aria-label="circular queue">
              {buf.map((v, i) => {
                const a0 = (i / N) * 2 * Math.PI - Math.PI / 2 - Math.PI / N, a1 = a0 + (2 * Math.PI) / N;
                const r0 = R - 26, r1 = R + 14;
                const pt = (r: number, a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
                const am = (a0 + a1) / 2;
                const used = v !== null;
                const isF = count > 0 && i === front, isR = count > 0 && i === rear;
                return (
                  <g key={i}>
                    <path d={`M${pt(r0, a0)} L${pt(r1, a0)} A${r1},${r1} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0},${r0} 0 0 0 ${pt(r0, a0)}Z`} fill={used ? 'rgb(var(--accent) / 0.18)' : 'rgb(var(--t-panel))'} stroke={isF || isR ? 'rgb(var(--accent))' : 'rgb(var(--t-ink) / 0.2)'} strokeWidth={isF || isR ? 2 : 1} />
                    <text x={cx + (R - 6) * Math.cos(am)} y={cy + (R - 6) * Math.sin(am) + 5} textAnchor="middle" fontSize="14" fontWeight={600} fill="rgb(var(--t-ink))" fontFamily="JetBrains Mono, monospace">{v ?? ''}</text>
                    <text x={cx + (R - 38) * Math.cos(am)} y={cy + (R - 38) * Math.sin(am) + 4} textAnchor="middle" fontSize="9.5" fill="rgb(var(--t-mute))" fontFamily="JetBrains Mono, monospace">{i}</text>
                    {isF && <text x={cx + (R + 28) * Math.cos(am)} y={cy + (R + 28) * Math.sin(am) + 4} textAnchor="middle" fontSize="10.5" fontWeight={700} fill="rgb(var(--t-mi))">front</text>}
                    {isR && <text x={cx + (R + 28) * Math.cos(am)} y={cy + (R + 28) * Math.sin(am) + (isF ? 16 : 4)} textAnchor="middle" fontSize="10.5" fontWeight={700} fill="rgb(var(--accent))">rear</text>}
                  </g>
                );
              })}
            </svg>
            <div className="space-y-3">
              <ArrayView values={buf} tones={Object.fromEntries(buf.map((v, i) => [i, v === null ? 'dim' : 'range'])) as Record<number, CellTone>} ptrs={count ? { front, rear } : {}} cell={38} />
              <Narration tone={log.bad ? 'co' : 'ac'}>{log.msg}</Narration>
              <div className="flex flex-wrap gap-2"><Readout label="count" value={count} /><Readout label="front" value={count ? front : '–'} tone="mi" /><Readout label="rear" value={count ? rear : '–'} tone="ac" /><Readout label="full?" value={count === N ? 'yes' : 'no'} /></div>
            </div>
          </div>
        </>
      )}
      {mode === 'deque' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="value" value={x} onChange={setX} width="w-16" />
            <Btn tone="primary" onClick={() => { setDq([x, ...dq]); setLog({ msg: `EnqueueFront(${x}).` }); }}>EnqueueFront</Btn>
            <Btn tone="primary" onClick={() => { setDq([...dq, x]); setLog({ msg: `EnqueueBack(${x}).` }); }}>EnqueueBack</Btn>
            <Btn onClick={() => { if (!dq.length) return setLog({ msg: 'Empty deque.', bad: true }); setLog({ msg: `DequeueFront() returns ${dq[0]}.` }); setDq(dq.slice(1)); }}>DequeueFront</Btn>
            <Btn onClick={() => { if (!dq.length) return setLog({ msg: 'Empty deque.', bad: true }); setLog({ msg: `DequeueBack() returns ${dq[dq.length - 1]}.` }); setDq(dq.slice(0, -1)); }}>DequeueBack</Btn>
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 overflow-x-auto py-2">
            <span className="text-[12px] font-semibold text-mi">front ⇄</span>
            {dq.map((v, i) => <span key={`${i}${v}`} className="pop rounded-md border border-accent/45 bg-accent/10 px-3 py-2 font-mono text-[14px] text-ink">{v}</span>)}
            <span className="text-[12px] font-semibold text-accent">⇄ back</span>
          </div>
          <Narration>{log.msg}</Narration>
          <p className="mt-2 text-[12.5px] text-ink-dim">A deque allows insertion and removal at both ends. Use only the back for inserting and the front for removing and it is a queue; use only one end and it is a stack.</p>
        </>
      )}
      {mode === 'priority' && (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="item" value={x} onChange={setX} width="w-28" mono={false} />
            <Field label="priority" value={pr} onChange={setPr} width="w-14" />
            <Btn tone="primary" onClick={() => { const p = Number(pr); if (!Number.isFinite(p)) return; setPq([...pq, { v: x, p }]); setLog({ msg: `Insert “${x}” with priority ${p}. It is filed by priority, not by arrival.` }); }}>Insert</Btn>
            <Btn onClick={() => { if (!pq.length) return setLog({ msg: 'Empty priority queue.', bad: true }); const top = [...pq].sort((a, b) => b.p - a.p)[0]; setPq(pq.filter((q) => q !== top)); setLog({ msg: `DeleteMax() removes “${top.v}” (priority ${top.p}) — the highest priority leaves first, whenever it arrived.` }); }}>DeleteMax</Btn>
          </div>
          <div className="mt-4 space-y-1.5">
            {[...pq].sort((a, b) => b.p - a.p).map((q, i) => (
              <div key={`${q.v}${i}`} className={`flex items-center gap-3 rounded-lg border px-3 py-1.5 text-[13.5px] ${i === 0 ? 'border-accent/60 bg-accent/10' : 'border-ink/10'}`}>
                <span className="w-8 text-right font-mono text-accent">{q.p}</span><span className="text-ink">{q.v}</span>{i === 0 && <span className="ml-auto text-[12.5px] font-semibold text-accent">next out</span>}
              </div>
            ))}
          </div>
          <div className="mt-2"><Narration>{log.msg}</Narration></div>
          <p className="mt-2 text-[12.5px] text-ink-dim">This is a descending-priority queue (largest key first). Real implementations keep the items in a <a className="text-accent underline" href="#l-heaps-1">binary heap</a>, so insert and delete both cost O(log n).</p>
        </>
      )}
    </Panel>
  );
}
