// The BST playground: build from a dataset, then search, insert and delete one step at a time,
// with the matching line of code lit up beside the tree.
import { useMemo, useState } from 'react';
import { Panel, Btn, Seg, Field, Readout } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Code } from '../../../kit/components/Code';
import { TreeView, TNodeView, NodeTone, parseNums } from './draw';
import * as B from '../engine/bst';

export const BST_PRESETS: Record<string, { label: string; keys: number[] }> = {
  hospital: { label: 'Hospital patient IDs', keys: [5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702] },
  notes: { label: 'Notes: 11 9 17 5 10 13 19 12', keys: [11, 9, 17, 5, 10, 13, 19, 12] },
  notes2: { label: 'Notes + 18, 7, 15', keys: [11, 9, 17, 5, 10, 13, 19, 12, 18, 7, 15] },
  skew: { label: 'Sorted arrivals (skew)', keys: [10, 20, 30, 40, 50, 60, 70] },
};

type Op = 'build' | 'search' | 'insert' | 'delete';
type Lang = 'python' | 'pseudo';

const LISTING: Record<'search' | 'insert' | 'delete', Record<Lang, { code: string; map: Record<string, number[]> }>> = {
  search: {
    python: {
      code: `def search(root, key):
    node = root
    while node is not None:
        if key == node.key:
            return node            # found it
        elif key < node.key:
            node = node.left       # smaller: go left
        else:
            node = node.right      # larger: go right
    return None                    # fell off the tree: not there`,
      map: { start: [2, 3], eq: [4, 5], left: [6, 7], right: [8, 9], null: [3, 10] },
    },
    pseudo: {
      code: `FUNCTION Search(root, key)
    SET node ← root
    WHILE node ≠ NULL DO
        IF key = node.key THEN
            RETURN node            // found it
        ELSE IF key < node.key THEN
            SET node ← node.left   // smaller: go left
        ELSE
            SET node ← node.right  // larger: go right
        END IF
    END WHILE
    RETURN NULL                    // fell off the tree: not there
END FUNCTION`,
      map: { start: [2, 3], eq: [4, 5], left: [6, 7], right: [8, 9], null: [3, 12] },
    },
  },
  insert: {
    python: {
      code: `def insert(node, key):
    if node is None:
        return Node(key)           # empty link: the new leaf goes here
    if key == node.key:
        return node                # already in the tree
    if key < node.key:
        node.left = insert(node.left, key)
    else:
        node.right = insert(node.right, key)
    return node`,
      map: { new: [2, 3], eq: [4, 5], left: [6, 7], right: [8, 9] },
    },
    pseudo: {
      code: `FUNCTION Insert(node, key)
    IF node = NULL THEN
        RETURN new Node(key)       // empty link: the new leaf goes here
    END IF
    IF key = node.key THEN
        RETURN node                // already in the tree
    ELSE IF key < node.key THEN
        SET node.left ← Insert(node.left, key)
    ELSE
        SET node.right ← Insert(node.right, key)
    END IF
    RETURN node
END FUNCTION`,
      map: { new: [2, 3], eq: [5, 6], left: [7, 8], right: [9, 10] },
    },
  },
  delete: {
    python: {
      code: `def delete(node, key):
    if node is None: return None              # key not found
    if key < node.key:
        node.left = delete(node.left, key)
    elif key > node.key:
        node.right = delete(node.right, key)
    else:                                     # found the node
        if node.left is None: return node.right   # case 1 or 2
        if node.right is None: return node.left   # case 2
        s = node.right                        # case 3: two children
        while s.left: s = s.left              # in-order successor
        node.key = s.key                      # copy it up
        node.right = delete(node.right, s.key)    # remove the old copy
    return node`,
      map: { null: [2], left: [3, 4], right: [5, 6], case12: [7, 8, 9], case3: [7, 10], succ: [10, 11], copy: [12], cut: [13] },
    },
    pseudo: {
      code: `FUNCTION Delete(node, key)
    IF node = NULL THEN RETURN NULL           // key not found
    IF key < node.key THEN
        SET node.left ← Delete(node.left, key)
    ELSE IF key > node.key THEN
        SET node.right ← Delete(node.right, key)
    ELSE                                      // found the node
        IF node.left = NULL THEN RETURN node.right   // case 1 or 2
        IF node.right = NULL THEN RETURN node.left   // case 2
        SET s ← node.right                    // case 3: two children
        WHILE s.left ≠ NULL DO SET s ← s.left // in-order successor
        SET node.key ← s.key                  // copy it up
        SET node.right ← Delete(node.right, s.key)  // remove the old copy
    END IF
    RETURN node
END FUNCTION`,
      map: { null: [2], left: [3, 4], right: [5, 6], case12: [7, 8, 9], case3: [7, 10], succ: [10, 11], copy: [12], cut: [13] },
    },
  },
};

const MARK: Record<B.Mark, NodeTone> = { path: 'path', cmp: 'cmp', found: 'found', new: 'new', del: 'del', succ: 'succ', miss: 'del', copy: 'copy' };

function buildSteps(keys: number[]): { steps: B.BStep[]; root: B.BNode | null } {
  let root: B.BNode | null = null;
  const steps: B.BStep[] = [{ root: null, path: [], kind: 'start', msg: `Start with an empty tree and insert ${keys.join(', ')} in that order.` }];
  for (const k of keys) {
    const r = B.traceInsert(root, k);
    steps.push(...r.steps);
    root = r.root;
  }
  steps.push({ root, path: [], kind: 'done', msg: `Built: ${keys.length} keys, height ${B.height(root)}. Reading it in-order gives the keys sorted.` });
  return { steps, root };
}

export function BSTLab({ arg = '' }: { arg?: string }) {
  const [presetKey, op0, k0] = arg.split(':');
  const preset = BST_PRESETS[presetKey] ?? BST_PRESETS.hospital;
  const init = useMemo(() => {
    const b = buildSteps(preset.keys);
    if (op0 && k0) {
      const key = Number(k0);
      const t = op0 === 'search' ? { steps: B.traceSearch(b.root, key), root: b.root } : op0 === 'delete' ? B.traceDelete(b.root, key) : B.traceInsert(b.root, key);
      return { op: op0 as Op, steps: t.steps, tree: t.root, key: k0 };
    }
    return { op: 'build' as Op, steps: b.steps, tree: b.root, key: '' };
  }, [preset, op0, k0]);
  const [op, setOp] = useState<Op>(init.op);
  const [steps, setSteps] = useState<B.BStep[]>(init.steps);
  const [tree, setTree] = useState<B.BNode | null>(init.tree);
  const [val, setVal] = useState(init.key || String(preset.keys[Math.floor(preset.keys.length / 2)]));
  const [seq, setSeq] = useState(preset.keys.join(', '));
  const [lang, setLang] = useState<Lang>('python');
  const [use, setUse] = useState<'succ' | 'pred'>('succ');
  const [run, setRun] = useState(0);
  const s = useSteps(steps.length, { interval: 1150, resetKey: run, at: init.op === 'build' && run === 0 ? 'end' : 'start', autoplay: run > 0 });
  const st = steps[s.i] ?? steps[0];

  const go = (o: Op, key?: number, keys?: number[]) => {
    let r: { steps: B.BStep[]; root: B.BNode | null };
    if (o === 'build') r = buildSteps(keys ?? []);
    else if (o === 'search') r = { steps: B.traceSearch(tree, key!), root: tree };
    else if (o === 'insert') r = B.traceInsert(tree, key!);
    else r = B.traceDelete(tree, key!, use);
    setOp(o); setSteps(r.steps); setTree(r.root); setRun((x) => x + 1);
  };
  const num = Number(val);
  const okNum = val.trim() !== '' && Number.isFinite(num) && Number.isInteger(num);

  const lay = B.layout(st.root);
  const pathSet = new Set(st.path);
  const nodes: TNodeView[] = lay.map((n) => {
    const m = st.marks?.[n.id];
    const tone: NodeTone = m ? MARK[m] : n.id === st.at ? 'at' : pathSet.has(n.id) ? 'path' : 'plain';
    return { id: n.id, label: String(n.key), x: n.x, y: n.y, parent: n.parent, tone };
  });
  const big = lay.some((n) => Math.abs(n.key) > 999);
  const listing = op === 'build' ? LISTING.insert[lang] : LISTING[op][lang];
  const active = st.tag ? listing.map[st.tag] ?? [] : [];
  const pathKeys = st.path.map((id) => lay.find((n) => n.id === id)?.key).filter((k) => k !== undefined);
  const ino = B.inorder(st.root);
  const tone = st.kind === 'found' || st.kind === 'insert' ? 'mi' : st.kind === 'missing' ? 'co' : st.kind === 'case' || st.kind === 'copy' || st.kind === 'succ' ? 'au' : 'ac';

  return (
    <Panel
      title="Binary search tree lab"
      sub={`${preset.label} · every key in a left subtree is smaller, every key in a right subtree larger`}
      right={<Seg size="sm" value={lang} onChange={setLang} options={[{ v: 'python', label: 'Python' }, { v: 'pseudo', label: 'Pseudocode' }]} />}
      foot={<>Colours: <span className="text-accent">current node / path</span>, <span className="text-mi">found or new</span>, <span className="text-co">being deleted</span>, <span className="text-au">successor</span>. A dashed red circle is the empty link where a missing key would go.</>}
    >
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Key" value={val} onChange={setVal} onEnter={() => okNum && go('search', num)} width="w-24" />
        <Btn tone="primary" disabled={!okNum} onClick={() => go('search', num)}>Search</Btn>
        <Btn disabled={!okNum} onClick={() => go('insert', num)}>Insert</Btn>
        <Btn disabled={!okNum} onClick={() => go('delete', num)}>Delete</Btn>
        <Seg size="sm" value={use} onChange={setUse} options={[{ v: 'succ', label: 'successor', title: 'Two-child delete uses the in-order successor (as in the notes)' }, { v: 'pred', label: 'predecessor', title: 'Two-child delete uses the in-order predecessor' }]} />
      </div>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <Field label="Dataset" value={seq} onChange={setSeq} onEnter={() => go('build', undefined, parseNums(seq))} width="w-[19rem] max-w-full" />
        <Btn onClick={() => go('build', undefined, parseNums(seq))}>Build step by step</Btn>
        {Object.entries(BST_PRESETS).map(([k, p]) => (
          <button key={k} onClick={() => { setSeq(p.keys.join(', ')); go('build', undefined, p.keys); }} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-ink-dim hover:border-accent/50 hover:text-accent">{p.label}</button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
            {st.root ? (
              <TreeView nodes={nodes} ghost={st.ghost ? { parent: st.ghost[0], side: st.ghost[1] } : undefined} colW={big ? 56 : 46} r={big ? 19 : 17}
                edgeTone={(a, b) => (pathSet.has(a as number) && pathSet.has(b as number) ? 'hot' : undefined)} label="binary search tree" />
            ) : <div className="py-14 text-center text-[13px] text-ink-mute">Empty tree</div>}
          </div>
          <div className="mt-3"><StepBar s={s} /></div>
          <div className="mt-2"><Narration tone={tone as 'ac' | 'mi' | 'co' | 'au'}>{st.msg}</Narration></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Code code={listing.code} lang={lang} title={op === 'delete' ? 'delete (successor version)' : op === 'search' ? 'search' : 'insert'} active={active} className="!my-0" />
          <div className="grid grid-cols-3 gap-2">
            <Readout label="nodes" value={B.size(st.root)} />
            <Readout label="height" value={B.height(st.root)} />
            <Readout label="leaves" value={B.leaves(st.root).length} />
            <Readout label="min" value={ino.length ? ino[0] : '–'} />
            <Readout label="max" value={ino.length ? ino[ino.length - 1] : '–'} />
            <Readout label="comparisons" value={st.comparisons ?? (op === 'search' ? 0 : '–')} tone="ac" />
          </div>
          {pathKeys.length > 0 && <div className="text-[12.5px] text-ink-dim">Path: <span className="font-mono text-accent">{pathKeys.join(' → ')}</span></div>}
          <div className="text-[12.5px] text-ink-dim">In-order: <span className="font-mono text-ink">{ino.join(' ') || '—'}</span></div>
        </div>
      </div>
    </Panel>
  );
}
