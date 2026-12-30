// String matching (brute force, Rabin–Karp) and string stores (trie, ternary search tree).
export interface MStep { i: number; j?: number; match?: boolean; hashT?: number; hashP?: number; found?: number[]; msg: string; comps: number }

export function bruteForce(T: string, P: string): MStep[] {
  const n = T.length, m = P.length;
  const s: MStep[] = [];
  let comps = 0;
  const found: number[] = [];
  for (let i = 0; i <= n - m; i++) {
    let j = 0;
    while (j < m) {
      comps++;
      const ok = P[j] === T[i + j];
      s.push({ i, j, match: ok, found: [...found], msg: `Shift ${i}: compare P[${j}] = '${P[j]}' with T[${i + j}] = '${T[i + j]}' — ${ok ? 'match' : 'mismatch, slide the pattern one place right'}.`, comps });
      if (!ok) break;
      j++;
    }
    if (j === m) { found.push(i); s.push({ i, found: [...found], msg: `All ${m} characters match: P occurs at index ${i}.`, comps }); return s; }
  }
  s.push({ i: Math.max(0, n - m), found, msg: `Tried all ${n - m + 1} shifts: no match. Worst case about (n − m + 1)·m comparisons.`, comps });
  return s;
}

/** Rabin–Karp with digits as values, base d and modulus q (the textbook setting). */
export function rabinKarp(T: string, P: string, d = 10, q = 13): MStep[] {
  const n = T.length, m = P.length;
  const val = (c: string) => (/\d/.test(c) ? Number(c) : c.charCodeAt(0));
  let h = 1;
  for (let i = 0; i < m - 1; i++) h = (h * d) % q;
  let p = 0, t = 0;
  for (let i = 0; i < m; i++) { p = (d * p + val(P[i])) % q; t = (d * t + val(T[i])) % q; }
  const s: MStep[] = [];
  let comps = 0;
  const found: number[] = [];
  for (let i = 0; i <= n - m; i++) {
    if (p === t) {
      let j = 0;
      while (j < m && P[j] === T[i + j]) { j++; comps++; }
      if (j < m) comps++;
      if (j === m) { found.push(i); s.push({ i, hashT: t, hashP: p, match: true, found: [...found], msg: `Shift ${i}: window hash ${t} = pattern hash ${p}, and the characters agree: a match at index ${i}.`, comps }); }
      else s.push({ i, hashT: t, hashP: p, match: false, found: [...found], msg: `Shift ${i}: hashes agree (${t}) but the characters differ — a spurious hit. That is why we still compare.`, comps });
    } else s.push({ i, hashT: t, hashP: p, found: [...found], msg: `Shift ${i}: window hash ${t} ≠ pattern hash ${p}, skip without comparing characters.`, comps });
    if (i < n - m) { t = (d * (t - val(T[i]) * h) + val(T[i + m])) % q; if (t < 0) t += q; }
  }
  s.push({ i: n - m, found, hashP: p, msg: `Done: ${found.length ? `matches at ${found.join(', ')}` : 'no match'}. Character comparisons only happened when the hashes agreed.`, comps });
  return s;
}

// Tries: one node per prefix.
export interface TrieNode { ch: string; end: boolean; kids: Map<string, TrieNode> }
export function trie(words: string[]): TrieNode {
  const root: TrieNode = { ch: '', end: false, kids: new Map() };
  for (const w of words) {
    let c = root;
    for (const ch of w) { if (!c.kids.has(ch)) c.kids.set(ch, { ch, end: false, kids: new Map() }); c = c.kids.get(ch)!; }
    c.end = true;
  }
  return root;
}
export const trieCount = (n: TrieNode): number => 1 + [...n.kids.values()].reduce((a, k) => a + trieCount(k), 0);
export function trieHas(root: TrieNode, w: string) { let c: TrieNode | undefined = root; for (const ch of w) { c = c.kids.get(ch); if (!c) return false; } return c.end; }

// Ternary search trees: left / equal / right, like a BST on one character at a time.
export interface TSTNode { id: number; ch: string; end: boolean; lo: TSTNode | null; eq: TSTNode | null; hi: TSTNode | null }
let tid = 1;
export function tstInsert(r: TSTNode | null, w: string): TSTNode {
  const c = w[0];
  if (!r) r = { id: tid++, ch: c, end: false, lo: null, eq: null, hi: null };
  if (c < r.ch) r.lo = tstInsert(r.lo, w);
  else if (c > r.ch) r.hi = tstInsert(r.hi, w);
  else if (w.length > 1) r.eq = tstInsert(r.eq, w.slice(1));
  else r.end = true;
  return r;
}
export function tst(words: string[]): TSTNode | null { let r: TSTNode | null = null; for (const w of words) r = tstInsert(r, w); return r; }
export const tstCount = (r: TSTNode | null): number => (r ? 1 + tstCount(r.lo) + tstCount(r.eq) + tstCount(r.hi) : 0);
export function tstHas(r: TSTNode | null, w: string): boolean {
  let i = 0;
  while (r) {
    if (w[i] < r.ch) r = r.lo;
    else if (w[i] > r.ch) r = r.hi;
    else { if (i === w.length - 1) return r.end; i++; r = r.eq; }
  }
  return false;
}
