// Linear and binary search traces.
/** tag: which branch of the listing runs (widgets/SearchLab.tsx maps tags to line numbers) */
export interface QStep { i?: number; lo?: number; hi?: number; mid?: number; found?: number; gone?: boolean; msg: string; tag: string; comps: number }

export function linear(A: number[], x: number): QStep[] {
  const s: QStep[] = [{ msg: `Unordered linear search for ${x}: look at every element from the left.`, tag: 'start', comps: 0 }];
  for (let i = 0; i < A.length; i++) {
    if (A[i] === x) { s.push({ i, found: i, msg: `A[${i}] = ${A[i]}: found at index ${i} after ${i + 1} comparison${i ? 's' : ''}.`, tag: 'found', comps: i + 1 }); return s; }
    s.push({ i, msg: `A[${i}] = ${A[i]} ≠ ${x}: keep going.`, tag: 'loop', comps: i + 1 });
  }
  s.push({ gone: true, msg: `Reached the end: ${x} is not in the array. All ${A.length} elements were checked — the worst case, O(n).`, tag: 'end', comps: A.length });
  return s;
}

export function ordered(A: number[], x: number): QStep[] {
  const s: QStep[] = [{ msg: `Ordered linear search for ${x}: the array is sorted, so we can stop as soon as we pass where ${x} would be.`, tag: 'start', comps: 0 }];
  for (let i = 0; i < A.length; i++) {
    if (A[i] === x) { s.push({ i, found: i, msg: `A[${i}] = ${x}: found at index ${i}.`, tag: 'found', comps: i + 1 }); return s; }
    if (A[i] > x) { s.push({ i, gone: true, msg: `A[${i}] = ${A[i]} > ${x}: everything after is bigger too, so ${x} is not here. Stop after ${i + 1} comparisons.`, tag: 'passed', comps: i + 1 }); return s; }
    s.push({ i, msg: `A[${i}] = ${A[i]} < ${x}: keep going.`, tag: 'loop', comps: i + 1 });
  }
  s.push({ gone: true, msg: `Reached the end: ${x} is larger than every element.`, tag: 'end', comps: A.length });
  return s;
}

export function binary(A: number[], x: number): QStep[] {
  let lo = 0, hi = A.length - 1, c = 0;
  const s: QStep[] = [{ lo, hi, msg: `Binary search for ${x} in a sorted array: low = 0, high = ${hi}.`, tag: 'start', comps: 0 }];
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    c++;
    s.push({ lo, hi, mid, msg: `mid = ${lo} + (${hi} − ${lo}) // 2 = ${mid}. Compare A[${mid}] = ${A[mid]} with ${x}.`, tag: 'mid', comps: c });
    if (A[mid] === x) { s.push({ lo, hi, mid, found: mid, msg: `A[${mid}] = ${x}: found at index ${mid} after ${c} comparison${c > 1 ? 's' : ''}.`, tag: 'found', comps: c }); return s; }
    if (A[mid] < x) { lo = mid + 1; s.push({ lo, hi, mid, msg: `${A[mid]} < ${x}: ${x} can only be to the right. low = mid + 1 = ${lo}. Half the array is gone.`, tag: 'right', comps: c }); }
    else { hi = mid - 1; s.push({ lo, hi, mid, msg: `${A[mid]} > ${x}: ${x} can only be to the left. high = mid − 1 = ${hi}.`, tag: 'left', comps: c }); }
  }
  s.push({ lo, hi, gone: true, msg: `low (${lo}) > high (${hi}): the search space is empty, so ${x} is not in the array. ${c} comparisons.`, tag: 'end', comps: c });
  return s;
}

/** worst-case comparisons of binary search on n items: ⌊log2 n⌋ + 1 */
export const binaryWorst = (n: number) => (n < 1 ? 0 : Math.floor(Math.log2(n)) + 1);
