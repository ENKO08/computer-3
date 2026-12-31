// The DSA home-page animation: patient IDs arrive and drop into a binary search tree.
import { useEffect, useState } from 'react';
import * as B from '../engine/bst';
import { TreeView, TNodeView } from './draw';

const KEYS = [5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702, 1508, 7805];

export function DsaHero() {
  const [k, setK] = useState(4);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setK(KEYS.length); return; }
    const t = setInterval(() => setK((x) => (x >= KEYS.length + 2 ? 1 : x + 1)), 1300);
    return () => clearInterval(t);
  }, []);
  const n = Math.min(k, KEYS.length);
  const root = B.fromKeys(KEYS.slice(0, n));
  const newest = KEYS[n - 1];
  const path = new Set<number>();
  let c = root;
  while (c) { path.add(c.id); if (c.key === newest) break; c = newest < c.key ? c.left : c.right; }
  const nodes: TNodeView[] = B.layout(root).map((x) => ({ id: x.key, label: String(x.key), x: x.x, y: x.y, parent: x.parent === null ? null : B.nodes(root).find((q) => q.id === x.parent)!.key, tone: x.key === newest && k <= KEYS.length ? 'new' : path.has(x.id) && k <= KEYS.length ? 'path' : 'plain' }));
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-bg-panel/80 p-3 shadow-glow backdrop-blur">
      <div className="mb-1 flex items-center justify-between px-1 text-[11px] uppercase tracking-[0.14em] text-ink-mute">
        <span>Patient IDs → BST</span>
        <span className="font-mono normal-case tracking-normal text-accent">{k <= KEYS.length ? `insert ${newest}` : `in-order: sorted`}</span>
      </div>
      <TreeView nodes={nodes} colW={50} rowH={58} r={19} minW={420} label="binary search tree being built" edgeTone={(a, b) => (path.has(B.find(root, a as number)?.id ?? -1) && path.has(B.find(root, b as number)?.id ?? -1) && k <= KEYS.length ? 'hot' : undefined)} />
      <div className="mt-1 flex flex-wrap justify-center gap-1 px-2 pb-1 font-mono text-[11px] text-ink-dim">
        {B.inorder(root).map((x) => <span key={x} className={`rounded px-1.5 py-0.5 ${x === newest && k <= KEYS.length ? 'bg-mi/20 text-mi' : 'bg-white/[0.04]'}`}>{x}</span>)}
      </div>
    </div>
  );
}
