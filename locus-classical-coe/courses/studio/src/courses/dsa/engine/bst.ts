// Binary search trees as immutable values, so every step of an animation can keep its own tree.
// Node ids stay with a node for its whole life, so the drawing can slide nodes instead of redrawing.
export interface BNode { id: number; key: number; left: BNode | null; right: BNode | null }
export type Mark = 'path' | 'cmp' | 'found' | 'new' | 'del' | 'succ' | 'miss' | 'copy';
export interface BStep {
  root: BNode | null;
  /** node the step is looking at */
  at?: number;
  /** node ids visited so far */
  path: number[];
  marks?: Record<number, Mark>;
  /** where a missing key would hang: [parent id, side] */
  ghost?: [number, 'L' | 'R'];
  msg: string;
  /** which part of the code listing is running (the widget maps it to line numbers) */
  tag?: 'start' | 'eq' | 'left' | 'right' | 'null' | 'new' | 'case12' | 'case3' | 'succ' | 'copy' | 'cut';
  kind: 'start' | 'cmp' | 'insert' | 'found' | 'missing' | 'case' | 'succ' | 'copy' | 'remove' | 'done';
  comparisons?: number;
}

let nextId = 1;
export const mk = (key: number, left: BNode | null = null, right: BNode | null = null): BNode => ({ id: nextId++, key, left, right });

export function fromKeys(keys: number[]): BNode | null {
  let r: BNode | null = null;
  for (const k of keys) r = insert(r, k);
  return r;
}

export function insert(root: BNode | null, key: number): BNode | null {
  if (!root) return mk(key);
  if (key === root.key) return root;
  return key < root.key ? { ...root, left: insert(root.left, key) } : { ...root, right: insert(root.right, key) };
}

export function find(root: BNode | null, key: number): BNode | null {
  let c = root;
  while (c && c.key !== key) c = key < c.key ? c.left : c.right;
  return c;
}

export const inorder = (r: BNode | null): number[] => (r ? [...inorder(r.left), r.key, ...inorder(r.right)] : []);
export const preorder = (r: BNode | null): number[] => (r ? [r.key, ...preorder(r.left), ...preorder(r.right)] : []);
export const postorder = (r: BNode | null): number[] => (r ? [...postorder(r.left), ...postorder(r.right), r.key] : []);
export function levelorder(r: BNode | null): number[] {
  const out: number[] = [], q: BNode[] = r ? [r] : [];
  while (q.length) { const n = q.shift()!; out.push(n.key); if (n.left) q.push(n.left); if (n.right) q.push(n.right); }
  return out;
}
/** height in edges: a single node has height 0, the empty tree −1 */
export const height = (r: BNode | null): number => (r ? 1 + Math.max(height(r.left), height(r.right)) : -1);
export const size = (r: BNode | null): number => (r ? 1 + size(r.left) + size(r.right) : 0);
export const leaves = (r: BNode | null): number[] => (!r ? [] : !r.left && !r.right ? [r.key] : [...leaves(r.left), ...leaves(r.right)]);
export function depthOf(r: BNode | null, key: number): number {
  let d = 0, c = r;
  while (c && c.key !== key) { c = key < c.key ? c.left : c.right; d++; }
  return c ? d : -1;
}
export function nodes(r: BNode | null): BNode[] { return r ? [r, ...nodes(r.left), ...nodes(r.right)] : []; }

// ------------------------------------------------------------------------------------------------
// Traces. Each step carries a tag naming the branch of the code it is in; widgets/BSTLab.tsx maps tags to lines.

export function traceSearch(root: BNode | null, key: number): BStep[] {
  const steps: BStep[] = [{ root, path: [], msg: `Search for ${key}: start at the root.`, kind: 'start', tag: 'start' }];
  let c = root;
  const path: number[] = [];
  let n = 0;
  while (c) {
    path.push(c.id);
    n++;
    if (key === c.key) {
      steps.push({ root, at: c.id, path: [...path], marks: { [c.id]: 'found' }, msg: `${key} = ${c.key}: found after ${n} comparison${n > 1 ? 's' : ''}, ${n - 1} level${n === 2 ? '' : 's'} down.`, kind: 'found', tag: 'eq', comparisons: n });
      return steps;
    }
    const L = key < c.key;
    steps.push({ root, at: c.id, path: [...path], msg: `${key} ${L ? '<' : '>'} ${c.key}, so everything we want is in the ${L ? 'left' : 'right'} subtree: go ${L ? 'left' : 'right'}.`, kind: 'cmp', tag: L ? 'left' : 'right', comparisons: n });
    const nx = L ? c.left : c.right;
    if (!nx) {
      steps.push({ root, at: c.id, path: [...path], ghost: [c.id, L ? 'L' : 'R'], msg: `The ${L ? 'left' : 'right'} link of ${c.key} is empty: ${key} is not in the tree (${n} comparisons). If we inserted it, it would go exactly here.`, kind: 'missing', tag: 'null', comparisons: n });
      return steps;
    }
    c = nx;
  }
  steps.push({ root, path: [], msg: `The tree is empty, so ${key} is not in it.`, kind: 'missing', tag: 'null', comparisons: 0 });
  return steps;
}

export function traceInsert(root: BNode | null, key: number): { steps: BStep[]; root: BNode | null } {
  if (!root) {
    const n = mk(key);
    return { root: n, steps: [{ root: n, at: n.id, path: [n.id], marks: { [n.id]: 'new' }, msg: `The tree is empty, so ${key} becomes the root.`, kind: 'insert', tag: 'new' }] };
  }
  const steps: BStep[] = [];
  let c: BNode = root;
  const path: number[] = [];
  for (;;) {
    path.push(c.id);
    if (key === c.key) {
      steps.push({ root, at: c.id, path: [...path], marks: { [c.id]: 'found' }, msg: `${key} is already in the tree. A BST keeps each key once, so nothing changes.`, kind: 'found', tag: 'eq' });
      return { steps, root };
    }
    const L = key < c.key;
    const nx = L ? c.left : c.right;
    steps.push({ root, at: c.id, path: [...path], msg: `${key} ${L ? '<' : '>'} ${c.key}: go ${L ? 'left' : 'right'}${nx ? '' : ` — and the ${L ? 'left' : 'right'} link is empty`}.`, kind: 'cmp', tag: L ? 'left' : 'right' });
    if (!nx) break;
    c = nx;
  }
  const next = insert(root, key)!;
  const added = find(next, key)!;
  steps.push({ root: next, at: added.id, path: [...path, added.id], marks: { [added.id]: 'new' }, msg: `Attach ${key} as the ${key < c.key ? 'left' : 'right'} child of ${c.key}. New keys always arrive as leaves.`, kind: 'insert', tag: 'new' });
  return { steps, root: next };
}

/** Delete with the in-order successor (as in the notes) or the in-order predecessor. */
export function traceDelete(root: BNode | null, key: number, use: 'succ' | 'pred' = 'succ'): { steps: BStep[]; root: BNode | null } {
  const steps: BStep[] = [];
  let c = root;
  const path: number[] = [];
  while (c && c.key !== key) {
    path.push(c.id);
    const L = key < c.key;
    steps.push({ root, at: c.id, path: [...path], msg: `Find ${key} first: ${key} ${L ? '<' : '>'} ${c.key}, go ${L ? 'left' : 'right'}.`, kind: 'cmp', tag: L ? 'left' : 'right' });
    c = L ? c.left : c.right;
  }
  if (!c) {
    steps.push({ root, path: [...path], msg: `${key} is not in the tree, so there is nothing to delete.`, kind: 'missing', tag: 'null' });
    return { steps, root };
  }
  path.push(c.id);
  const x = c;
  if (!x.left && !x.right) {
    steps.push({ root, at: x.id, path: [...path], marks: { [x.id]: 'del' }, msg: `Found ${key}. **Case 1 — a leaf.** Remove it by cutting the link from its parent.`, kind: 'case', tag: 'case12' });
    const next = removeNode(root, key);
    steps.push({ root: next, path: [], msg: `${key} is gone. Nothing else moves.`, kind: 'done', tag: 'case12' });
    return { steps, root: next };
  }
  if (!x.left || !x.right) {
    const ch = (x.left ?? x.right)!;
    steps.push({ root, at: x.id, path: [...path], marks: { [x.id]: 'del', [ch.id]: 'succ' }, msg: `Found ${key}. **Case 2 — one child** (${ch.key}). Link ${key}'s parent straight to ${ch.key}; the whole subtree under ${ch.key} moves up one level.`, kind: 'case', tag: 'case12' });
    const next = removeNode(root, key);
    steps.push({ root: next, path: [], marks: { [ch.id]: 'succ' }, msg: `${key} is gone and ${ch.key} has taken its place. Every key is still on the correct side of its ancestors.`, kind: 'done', tag: 'case12' });
    return { steps, root: next };
  }
  const succ = use === 'succ';
  steps.push({ root, at: x.id, path: [...path], marks: { [x.id]: 'del' }, msg: `Found ${key}. **Case 3 — two children.** Replace it with its in-order ${succ ? 'successor (the smallest key in its right subtree)' : 'predecessor (the largest key in its left subtree)'}, which keeps the BST order.`, kind: 'case', tag: 'case3' });
  let s = succ ? x.right! : x.left!;
  const sp = [s.id];
  steps.push({ root, at: s.id, path: [...path], marks: { [x.id]: 'del', [s.id]: 'succ' }, msg: `Go ${succ ? 'right' : 'left'} once, to ${s.key}…`, kind: 'succ', tag: 'succ' });
  while (succ ? s.left : s.right) {
    s = (succ ? s.left : s.right)!;
    sp.push(s.id);
    steps.push({ root, at: s.id, path: [...path], marks: { [x.id]: 'del', ...Object.fromEntries(sp.map((id) => [id, 'path' as Mark])), [s.id]: 'succ' }, msg: `…then ${succ ? 'left' : 'right'} as far as possible: ${s.key}.`, kind: 'succ', tag: 'succ' });
  }
  steps.push({ root, at: s.id, path: [...path], marks: { [x.id]: 'del', [s.id]: 'succ' }, msg: `${s.key} has no ${succ ? 'left' : 'right'} child, so it is the ${succ ? 'successor' : 'predecessor'}: the next key ${succ ? 'after' : 'before'} ${key} in sorted order.`, kind: 'succ', tag: 'succ' });
  // copy s.key into x (x keeps its id and place), then delete the old s from that subtree
  const sKey = s.key;
  const replaced = replaceKey(root, x.id, sKey, s.id);
  steps.push({ root: replaced.withBoth, at: x.id, path: [...path], marks: { [x.id]: 'copy', [s.id]: 'del' }, msg: `Copy ${sKey} into ${key}'s node. Now ${sKey} appears twice…`, kind: 'copy', tag: 'copy' });
  const next = replaced.done;
  steps.push({ root: next, at: x.id, path: [], marks: { [x.id]: 'copy' }, msg: `…so delete the old ${sKey} from the ${succ ? 'right' : 'left'} subtree. It had at most one child, so that is case 1 or 2. Done: ${key} is gone.`, kind: 'done', tag: 'cut' });
  return { steps, root: next };
}

/** Standard delete (successor version) used for the final tree. */
export function removeNode(r: BNode | null, key: number): BNode | null {
  if (!r) return null;
  if (key < r.key) return { ...r, left: removeNode(r.left, key) };
  if (key > r.key) return { ...r, right: removeNode(r.right, key) };
  if (!r.left) return r.right;
  if (!r.right) return r.left;
  let s = r.right;
  while (s.left) s = s.left;
  return { ...r, key: s.key, right: removeNode(r.right, s.key) };
}

function removePred(r: BNode | null, key: number): BNode | null {
  if (!r) return null;
  if (key < r.key) return { ...r, left: removePred(r.left, key) };
  if (key > r.key) return { ...r, right: removePred(r.right, key) };
  if (!r.left) return r.right;
  if (!r.right) return r.left;
  let s = r.left;
  while (s.right) s = s.right;
  return { ...r, key: s.key, left: removePred(r.left, s.key) };
}

/** Tree with x's key replaced by the successor/predecessor key (both still present), and the finished tree. */
function replaceKey(root: BNode | null, xid: number, k: number, sid: number): { withBoth: BNode | null; done: BNode | null } {
  const swapIn = (n: BNode | null): BNode | null => (!n ? null : n.id === xid ? { ...n, key: k } : { ...n, left: swapIn(n.left), right: swapIn(n.right) });
  const withBoth = swapIn(root);
  const cut = (n: BNode | null): BNode | null => {
    if (!n) return null;
    if (n.id === sid) return n.left ?? n.right;
    return { ...n, left: cut(n.left), right: cut(n.right) };
  };
  return { withBoth, done: cut(withBoth) };
}

export function deleteKey(r: BNode | null, key: number, use: 'succ' | 'pred' = 'succ'): BNode | null {
  return use === 'succ' ? removeNode(r, key) : removePred(r, key);
}

/** Positions for drawing: x = in-order rank, y = depth. */
export function layout(r: BNode | null): { id: number; key: number; x: number; y: number; parent: number | null }[] {
  const out: { id: number; key: number; x: number; y: number; parent: number | null }[] = [];
  let i = 0;
  const go = (n: BNode | null, d: number, p: number | null) => {
    if (!n) return;
    go(n.left, d + 1, n.id);
    out.push({ id: n.id, key: n.key, x: i++, y: d, parent: p });
    go(n.right, d + 1, n.id);
  };
  go(r, 0, null);
  return out;
}
