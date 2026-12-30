// Sorting traces. Each step is a whole array state plus what to highlight, so the bars can animate.
export interface SStep {
  a: number[];
  /** being compared */
  hl?: number[];
  /** just swapped or moved */
  sw?: number[];
  /** in final position */
  done?: number[];
  /** the active sub-array [lo, hi] */
  range?: [number, number];
  pivot?: number;
  /** named pointers: { left: 2, right: 5 } */
  ptr?: Record<string, number>;
  /** merge sort: the halves being merged */
  halves?: [[number, number], [number, number]];
  msg: string;
  comps: number;
  moves: number;
}
export type SortName = 'bubble' | 'insertion' | 'selection' | 'merge' | 'quick' | 'quick-code';

class Rec {
  steps: SStep[] = [];
  comps = 0;
  moves = 0;
  constructor(public a: number[]) {}
  push(s: Omit<SStep, 'a' | 'comps' | 'moves'>) { this.steps.push({ ...s, a: [...this.a], comps: this.comps, moves: this.moves }); }
}
const range = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);

/** Bubble sort as in the notes (pass from n−1 down), stopping early when a pass makes no swap. */
export function bubble(a0: number[]): SStep[] {
  const R = new Rec([...a0]);
  const a = R.a, n = a.length;
  const done: number[] = [];
  R.push({ msg: `Bubble sort: compare neighbours left to right and swap any pair in the wrong order. Each pass carries the largest remaining value to the end.` });
  for (let pass = n - 1; pass >= 1; pass--) {
    let swapped = false;
    for (let i = 0; i <= pass - 1; i++) {
      R.comps++;
      if (a[i] > a[i + 1]) {
        R.push({ hl: [i, i + 1], done: [...done], msg: `Pass ${n - pass}: ${a[i]} > ${a[i + 1]}, wrong order — swap.` });
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
        R.moves++;
        swapped = true;
        R.push({ sw: [i, i + 1], done: [...done], msg: `Swapped.` });
      } else {
        R.push({ hl: [i, i + 1], done: [...done], msg: `Pass ${n - pass}: ${a[i]} ≤ ${a[i + 1]}, already in order.` });
      }
    }
    done.unshift(pass);
    if (!swapped) {
      R.push({ done: range(0, n - 1), msg: `No swaps in this whole pass, so the array is sorted — bubble sort can stop early. ${R.comps} comparisons.` });
      return R.steps;
    }
    R.push({ done: [...done], msg: `End of pass ${n - pass}: ${a[pass]} is in its final place.` });
  }
  R.push({ done: range(0, n - 1), msg: `Sorted: ${a.join(', ')}. ${R.comps} comparisons, ${R.moves} swaps.` });
  return R.steps;
}

/** Insertion sort as in the notes: take A[i], shift bigger keys right, drop it into the gap. */
export function insertion(a0: number[]): SStep[] {
  const R = new Rec([...a0]);
  const a = R.a, n = a.length;
  R.push({ done: [0], msg: `Insertion sort: index 0 on its own is a sorted list. Take each next key and insert it into the sorted part on its left.` });
  for (let i = 1; i < n; i++) {
    const v = a[i];
    let j = i;
    R.push({ hl: [i], range: [0, i], done: range(0, i - 1), msg: `Take v = ${v} (index ${i}). The sorted part is index 0 to ${i - 1}.` });
    while (j >= 1) {
      R.comps++;
      if (a[j - 1] > v) {
        a[j] = a[j - 1];
        R.moves++;
        R.push({ sw: [j], hl: [j - 1], range: [0, i], msg: `${a[j - 1]} > ${v}: shift ${a[j - 1]} one place right.` });
        j--;
      } else {
        R.push({ hl: [j - 1], range: [0, i], msg: `${a[j - 1]} ≤ ${v}: stop here.` });
        break;
      }
    }
    a[j] = v;
    R.moves++;
    R.push({ sw: [j], done: range(0, i), msg: `Drop ${v} into index ${j}. Now indices 0 to ${i} are sorted: ${a.slice(0, i + 1).join(' ')}.` });
  }
  R.push({ done: range(0, n - 1), msg: `Sorted: ${a.join(', ')}. ${R.comps} comparisons, ${R.moves} moves.` });
  return R.steps;
}

export function selection(a0: number[]): SStep[] {
  const R = new Rec([...a0]);
  const a = R.a, n = a.length;
  R.push({ msg: `Selection sort: find the smallest key in the unsorted part and swap it to the front of that part.` });
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    R.push({ hl: [i], ptr: { min: m }, done: range(0, i - 1), msg: `Round ${i + 1}: assume ${a[i]} (index ${i}) is the smallest so far.` });
    for (let j = i + 1; j < n; j++) {
      R.comps++;
      if (a[j] < a[m]) { m = j; R.push({ hl: [j], ptr: { min: m }, done: range(0, i - 1), msg: `${a[j]} is smaller: new minimum at index ${j}.` }); }
      else R.push({ hl: [j], ptr: { min: m }, done: range(0, i - 1), msg: `${a[j]} is not smaller than ${a[m]}.` });
    }
    if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; R.moves++; }
    R.push({ sw: m !== i ? [i, m] : [i], done: range(0, i), msg: m !== i ? `Swap the minimum ${a[i]} into index ${i}.` : `${a[i]} is already in place.` });
  }
  R.push({ done: range(0, n - 1), msg: `Sorted: ${a.join(', ')}. ${R.comps} comparisons, ${R.moves} swaps.` });
  return R.steps;
}

export function merge(a0: number[]): SStep[] {
  const R = new Rec([...a0]);
  const a = R.a;
  R.push({ range: [0, a.length - 1], msg: `Merge sort: split the list in half, sort each half the same way, then merge the two sorted halves.` });
  const sort = (lo: number, hi: number) => {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    R.push({ range: [lo, hi], halves: [[lo, mid], [mid + 1, hi]], msg: `Split [${a.slice(lo, hi + 1).join(' ')}] into [${a.slice(lo, mid + 1).join(' ')}] and [${a.slice(mid + 1, hi + 1).join(' ')}].` });
    sort(lo, mid);
    sort(mid + 1, hi);
    const L = a.slice(lo, mid + 1), Rr = a.slice(mid + 1, hi + 1);
    let i = 0, j = 0, k = lo;
    R.push({ range: [lo, hi], halves: [[lo, mid], [mid + 1, hi]], msg: `Merge [${L.join(' ')}] and [${Rr.join(' ')}]: repeatedly take the smaller front item.` });
    const out: number[] = [];
    while (i < L.length && j < Rr.length) { R.comps++; out.push(L[i] <= Rr[j] ? L[i++] : Rr[j++]); }
    while (i < L.length) out.push(L[i++]);
    while (j < Rr.length) out.push(Rr[j++]);
    for (const v of out) { a[k++] = v; R.moves++; }
    R.push({ range: [lo, hi], sw: range(lo, hi), msg: `Merged: [${a.slice(lo, hi + 1).join(' ')}].` });
  };
  sort(0, a.length - 1);
  R.push({ done: range(0, a.length - 1), msg: `Sorted: ${a.join(', ')}. ${R.comps} comparisons.` });
  return R.steps;
}

/**
 * Quick sort the way the slides animate it: the pivot starts at the left end; a pointer moves in from
 * the far side until it finds a key on the wrong side of the pivot, swaps with the pivot, then the
 * other pointer takes over. When the pointers meet, the pivot is in its final place.
 */
export function quick(a0: number[]): SStep[] {
  const R = new Rec([...a0]);
  const a = R.a;
  const fixed: number[] = [];
  R.push({ range: [0, a.length - 1], msg: `Quick sort: pick a pivot (the leftmost key), move it to its final place with smaller keys on its left and larger on its right, then sort the two sides.` });
  const sort = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) { fixed.push(lo); R.push({ range: [lo, hi], done: [...fixed], msg: `[${a[lo]}] has one key: already sorted.` }); return; }
    let p = lo, l = lo, r = hi;
    R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, done: [...fixed], msg: `Sort [${a.slice(lo, hi + 1).join(' ')}]: pivot ${a[p]}. Start at the right end.` });
    let fromRight = true;
    while (l < r) {
      if (fromRight) {
        R.comps++;
        if (a[r] >= a[p]) {
          R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, hl: [r, p], done: [...fixed], msg: `${a[r]} ≥ pivot ${a[p]}: it belongs on the right. Move right one place left.` });
          r--;
        } else {
          R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, hl: [r, p], done: [...fixed], msg: `${a[r]} < pivot ${a[p]}: it belongs on the left — swap it with the pivot.` });
          [a[r], a[p]] = [a[p], a[r]]; R.moves++;
          const was = p;
          p = r;
          R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, sw: [was, p], done: [...fixed], msg: `The pivot is now at index ${p}. Switch to the left pointer.` });
          fromRight = false;
        }
      } else {
        R.comps++;
        if (a[l] <= a[p]) {
          R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, hl: [l, p], done: [...fixed], msg: `${a[l]} ≤ pivot ${a[p]}: it belongs on the left. Move left one place right.` });
          l++;
        } else {
          R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, hl: [l, p], done: [...fixed], msg: `${a[l]} > pivot ${a[p]}: it belongs on the right — swap it with the pivot.` });
          [a[l], a[p]] = [a[p], a[l]]; R.moves++;
          const was = p;
          p = l;
          R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, sw: [was, p], done: [...fixed], msg: `The pivot is now at index ${p}. Switch back to the right pointer.` });
          fromRight = true;
        }
      }
    }
    fixed.push(p);
    R.push({ range: [lo, hi], pivot: p, ptr: { left: l, right: r }, done: [...fixed], msg: `The pointers meet at the pivot: ${a[p]} is in its final place. Left part [${a.slice(lo, p).join(' ') || 'empty'}], right part [${a.slice(p + 1, hi + 1).join(' ') || 'empty'}].` });
    sort(lo, p - 1);
    sort(p + 1, hi);
  };
  sort(0, a.length - 1);
  R.push({ done: range(0, a.length - 1), msg: `Sorted: ${a.join(', ')}. ${R.comps} comparisons, ${R.moves} swaps.` });
  return R.steps;
}

/** Quick sort with the Partition function from the code slide (pivot = A[low], two scans, final swap). */
export function quickCode(a0: number[]): SStep[] {
  const R = new Rec([...a0]);
  const a = R.a;
  const fixed: number[] = [];
  R.push({ range: [0, a.length - 1], msg: `Quick sort with the code slide's Partition: pivot = A[low]; left scans right past keys ≤ pivot, right scans left past keys > pivot; swap; repeat; finally put the pivot at A[right].` });
  const sort = (lo: number, hi: number) => {
    if (hi <= lo) { if (hi === lo) { fixed.push(lo); R.push({ range: [lo, hi], done: [...fixed], msg: `[${a[lo]}]: one key, sorted.` }); } return; }
    const piv = a[lo];
    let l = lo, r = hi;
    R.push({ range: [lo, hi], pivot: lo, ptr: { left: l, right: r }, done: [...fixed], msg: `Partition [${a.slice(lo, hi + 1).join(' ')}], pivot_item = ${piv}.` });
    while (l < r) {
      while (l <= hi && a[l] <= piv) { R.comps++; R.push({ range: [lo, hi], pivot: lo, ptr: { left: l, right: r }, hl: [l], done: [...fixed], msg: `A[left] = ${a[l]} ≤ ${piv}: left++.` }); l++; }
      if (l <= hi) { R.comps++; R.push({ range: [lo, hi], pivot: lo, ptr: { left: l, right: r }, hl: [l], done: [...fixed], msg: `A[left] = ${a[l]} > ${piv}: left stops at index ${l}.` }); }
      while (a[r] > piv) { R.comps++; R.push({ range: [lo, hi], pivot: lo, ptr: { left: l, right: r }, hl: [r], done: [...fixed], msg: `A[right] = ${a[r]} > ${piv}: right−−.` }); r--; }
      R.comps++;
      R.push({ range: [lo, hi], pivot: lo, ptr: { left: l, right: r }, hl: [r], done: [...fixed], msg: `A[right] = ${a[r]} ≤ ${piv}: right stops at index ${r}.` });
      if (l < r) {
        [a[l], a[r]] = [a[r], a[l]]; R.moves++;
        R.push({ range: [lo, hi], pivot: lo, ptr: { left: l, right: r }, sw: [l, r], done: [...fixed], msg: `left < right, so swap A[${l}] and A[${r}].` });
      }
    }
    a[lo] = a[r]; a[r] = piv; R.moves++;
    fixed.push(r);
    R.push({ range: [lo, hi], pivot: r, sw: [lo, r], done: [...fixed], msg: `left ≥ right: put A[right] = ${a[lo]} at A[low] and the pivot ${piv} at index ${r}, its final place.` });
    sort(lo, r - 1);
    sort(r + 1, hi);
  };
  sort(0, a.length - 1);
  R.push({ done: range(0, a.length - 1), msg: `Sorted: ${a.join(', ')}. ${R.comps} comparisons, ${R.moves} moves.` });
  return R.steps;
}

export const SORTS: Record<SortName, (a: number[]) => SStep[]> = { bubble, insertion, selection, merge, quick, 'quick-code': quickCode };
