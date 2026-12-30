// Binary heaps stored in an array: children of i at 2i+1 and 2i+2, parent at ⌊(i−1)/2⌋.
// Every operation returns the list of states an animation steps through.
export type HeapKind = 'min' | 'max';
export interface HStep {
  a: number[];
  /** indices being compared */
  hl?: number[];
  /** a swap that just happened */
  sw?: [number, number];
  /** indices confirmed in place */
  ok?: number[];
  /** heap size (heap sort: everything from size on is sorted output) */
  size?: number;
  /** the value just taken out */
  out?: number;
  msg: string;
}

export const parent = (i: number) => Math.floor((i - 1) / 2);
export const kids = (i: number) => [2 * i + 1, 2 * i + 2];
/** should x sit above y? */
export const above = (kind: HeapKind, x: number, y: number) => (kind === 'max' ? x > y : x < y);
const word = (kind: HeapKind) => (kind === 'max' ? 'larger' : 'smaller');
const sym = (kind: HeapKind) => (kind === 'max' ? '>' : '<');

export function isHeap(a: number[], kind: HeapKind, n = a.length) {
  for (let i = 1; i < n; i++) if (above(kind, a[i], a[parent(i)])) return false;
  return true;
}

function siftUp(a: number[], i: number, kind: HeapKind, steps: HStep[]) {
  while (i > 0) {
    const p = parent(i);
    if (above(kind, a[i], a[p])) {
      steps.push({ a: [...a], hl: [i, p], msg: `Compare ${a[i]} with its parent ${a[p]} (index ${p}): ${a[i]} ${sym(kind)} ${a[p]}, so the heap property is broken here.` });
      [a[i], a[p]] = [a[p], a[i]];
      steps.push({ a: [...a], sw: [p, i], hl: [p], msg: `Swap them: ${a[p]} moves up to index ${p}.` });
      i = p;
    } else {
      steps.push({ a: [...a], hl: [i, p], ok: [i], msg: `Compare ${a[i]} with its parent ${a[p]}: the order is right, so stop. Heapify-up is finished.` });
      return;
    }
  }
  steps.push({ a: [...a], ok: [0], msg: `${a[0]} reached the root, so heapify-up is finished.` });
}

function siftDown(a: number[], i: number, n: number, kind: HeapKind, steps: HStep[]) {
  for (;;) {
    const [l, r] = kids(i);
    if (l >= n) {
      steps.push({ a: [...a], hl: [i], ok: [i], size: n, msg: `${a[i]} at index ${i} has no children, so it can go no lower. Done.` });
      return;
    }
    let best = l;
    if (r < n && above(kind, a[r], a[l])) best = r;
    const pair = r < n ? `${a[l]} and ${a[r]}` : `only ${a[l]}`;
    if (above(kind, a[best], a[i])) {
      steps.push({ a: [...a], hl: r < n ? [i, l, r] : [i, l], size: n, msg: `${a[i]}'s children are ${pair}. The ${r < n ? word(kind) : ''} child ${a[best]} ${sym(kind)} ${a[i]}, so they swap${r < n ? ` (always with the ${word(kind)} child, or the order breaks again)` : ''}.` });
      [a[i], a[best]] = [a[best], a[i]];
      steps.push({ a: [...a], sw: [i, best], hl: [best], size: n, msg: `Swapped: ${a[best]} moves down to index ${best}.` });
      i = best;
    } else {
      steps.push({ a: [...a], hl: r < n ? [i, l, r] : [i, l], ok: [i], size: n, msg: `${a[i]}'s children are ${pair}; neither is ${word(kind)}, so ${a[i]} stays. Done.` });
      return;
    }
  }
}

export function traceInsert(a0: number[], key: number, kind: HeapKind): { steps: HStep[]; a: number[] } {
  const a = [...a0, key];
  const i = a.length - 1;
  const steps: HStep[] = [{ a: [...a], hl: [i], msg: `Insert ${key}: put it in the next free spot, index ${i}${i ? ` (child of ${a[parent(i)]})` : ' (the root)'}. The tree stays complete.` }];
  if (i > 0) siftUp(a, i, kind, steps);
  return { steps, a };
}

export function traceDeleteRoot(a0: number[], kind: HeapKind): { steps: HStep[]; a: number[] } {
  const a = [...a0];
  if (!a.length) return { steps: [{ a: [], msg: 'The heap is empty: nothing to delete.' }], a };
  const top = a[0];
  const steps: HStep[] = [{ a: [...a], hl: [0], msg: `Delete the root, ${top} — the ${kind === 'max' ? 'largest' : 'smallest'} key.` }];
  const last = a.pop()!;
  if (!a.length) { steps.push({ a: [], out: top, msg: `${top} was the only key; the heap is now empty.` }); return { steps, a }; }
  a[0] = last;
  steps.push({ a: [...a], hl: [0], out: top, msg: `Move the last element, ${last}, into the root. The tree is complete again, but ${last} is probably in the wrong place.` });
  siftDown(a, 0, a.length, kind, steps);
  return { steps, a };
}

/** Delete the element at index k (the notes' "delete data"): replace it with the last, then fix up or down. */
export function traceDeleteAt(a0: number[], k: number, kind: HeapKind): { steps: HStep[]; a: number[] } {
  if (k === 0) return traceDeleteRoot(a0, kind);
  const a = [...a0];
  const gone = a[k];
  const steps: HStep[] = [{ a: [...a], hl: [k], msg: `Delete ${gone} at index ${k}.` }];
  const last = a.pop()!;
  if (k === a.length) { steps.push({ a: [...a], out: gone, msg: `${gone} was the last element, so just remove it. Done.` }); return { steps, a }; }
  a[k] = last;
  steps.push({ a: [...a], hl: [k], out: gone, msg: `Move the last element, ${last}, into index ${k}.` });
  if (above(kind, a[k], a[parent(k)])) siftUp(a, k, kind, steps);
  else siftDown(a, k, a.length, kind, steps);
  return { steps, a };
}

/** Bottom-up build (heapify): sift down every internal node from the last one to the root. O(n). */
export function traceBuild(a0: number[], kind: HeapKind): { steps: HStep[]; a: number[]; swaps: number } {
  const a = [...a0];
  const n = a.length;
  const steps: HStep[] = [{ a: [...a], msg: `Start from the array as it is, read as a complete tree. Leaves (indices ${Math.floor(n / 2)} to ${n - 1}) are already heaps of size 1, so begin at the last internal node, index ${Math.floor(n / 2) - 1}.` }];
  let swaps = 0;
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    steps.push({ a: [...a], hl: [i], msg: `Heapify the subtree rooted at index ${i} (${a[i]}).` });
    const before = steps.length;
    siftDown(a, i, n, kind, steps);
    swaps += steps.slice(before).filter((s) => s.sw).length;
  }
  steps.push({ a: [...a], ok: a.map((_, i) => i), msg: `Every subtree is now a ${kind}-heap, so the whole array is a ${kind}-heap. ${swaps} swap${swaps === 1 ? '' : 's'} in all.` });
  return { steps, a, swaps };
}

/** Build by inserting the keys one at a time (the way the notes insert). O(n log n). */
export function traceBuildByInsert(keys: number[], kind: HeapKind): { steps: HStep[]; a: number[]; swaps: number } {
  let a: number[] = [];
  const steps: HStep[] = [{ a: [], msg: `Start with an empty ${kind}-heap and insert ${keys.join(', ')} in that order.` }];
  for (const k of keys) {
    const r = traceInsert(a, k, kind);
    steps.push(...r.steps);
    a = r.a;
  }
  const swaps = steps.filter((s) => s.sw).length;
  steps.push({ a: [...a], ok: a.map((_, i) => i), msg: `All ${keys.length} keys inserted: this is a ${kind}-heap. ${swaps} swap${swaps === 1 ? '' : 's'} in all.` });
  return { steps, a, swaps };
}

/** Heap sort: build a max-heap, then repeatedly swap the root to the end and sift down. */
export function traceHeapSort(a0: number[]): { steps: HStep[]; a: number[] } {
  const b = traceBuild(a0, 'max');
  const a = b.a;
  const steps: HStep[] = [...b.steps];
  for (let end = a.length - 1; end > 0; end--) {
    steps.push({ a: [...a], hl: [0, end], size: end + 1, msg: `The root ${a[0]} is the largest of the ${end + 1} unsorted keys: swap it with the last one, index ${end}.` });
    [a[0], a[end]] = [a[end], a[0]];
    steps.push({ a: [...a], sw: [0, end], size: end, msg: `${a[end]} is now in its final place. Sift ${a[0]} down within the first ${end} element${end > 1 ? 's' : ''}.` });
    siftDown(a, 0, end, 'max', steps);
  }
  steps.push({ a: [...a], size: 0, ok: a.map((_, i) => i), msg: `Sorted in ascending order: ${a.join(', ')}.` });
  return { steps, a };
}

export function buildHeap(keys: number[], kind: HeapKind) { return traceBuild(keys, kind).a; }
export function buildByInsert(keys: number[], kind: HeapKind) { return traceBuildByInsert(keys, kind).a; }
export function deleteRoot(a: number[], kind: HeapKind) { return traceDeleteRoot(a, kind).a; }
export function insertKey(a: number[], k: number, kind: HeapKind) { return traceInsert(a, k, kind).a; }
