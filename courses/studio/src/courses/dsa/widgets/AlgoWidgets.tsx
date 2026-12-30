// Searching, string matching, tries and sorting.
import { useMemo, useState } from 'react';
import { Panel, Seg, Field, Readout } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Code } from '../../../kit/components/Code';
import { Plot } from '../../../kit/components/Plot';
import { ArrayView, CellTone, TreeView, TNodeView, parseNums } from './draw';
import * as Q from '../engine/search';
import * as STR from '../engine/strings';
import * as SO from '../engine/sort';

type SMode = 'linear' | 'ordered' | 'binary';
const S_CODE: Record<SMode, { code: string; map: Record<string, number[]> }> = {
  linear: {
    code: `def unordered_linear_search(A, n, data):
    for i in range(n):
        if A[i] == data:
            return i
    return -1`,
    map: { start: [1], loop: [2, 3], found: [3, 4], end: [5] },
  },
  ordered: {
    code: `def ordered_linear_search(A, n, data):
    for i in range(n):
        if A[i] == data:
            return i
        elif A[i] > data:
            return -1
    return -1`,
    map: { start: [1], loop: [2, 3, 5], found: [3, 4], passed: [5, 6], end: [7] },
  },
  binary: {
    code: `def binary_search_iterative(A, n, data):
    low = 0
    high = n - 1
    while low <= high:
        mid = low + (high - low) // 2
        if A[mid] == data:
            return mid
        elif A[mid] < data:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
    map: { start: [2, 3], mid: [4, 5], found: [6, 7], right: [8, 9], left: [10, 11], end: [4, 12] },
  },
};

export function SearchLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<SMode>(arg === 'linear' ? 'linear' : 'binary');
  const [arr, setArr] = useState(mode === 'linear' ? '7, 22, 2, 19, 0, 1' : '2, 5, 8, 12, 16, 23, 38, 56, 72, 91');
  const [x, setX] = useState(mode === 'linear' ? '19' : '23');
  const A0 = parseNums(arr, 24);
  const A = mode === 'linear' ? A0 : [...A0].sort((a, b) => a - b);
  const X = Number(x);
  const steps = useMemo(() => (mode === 'linear' ? Q.linear(A, X) : mode === 'ordered' ? Q.ordered(A, X) : Q.binary(A, X)), [mode, A.join(','), X]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = useSteps(steps.length, { interval: 1000, resetKey: `${mode}${A.join(',')}${X}` });
  const st = steps[s.i];
  const tones: Record<number, CellTone> = {};
  A.forEach((_, i) => {
    if (st.found === i) tones[i] = 'found';
    else if (mode === 'binary') {
      if (st.mid === i) tones[i] = 'hl';
      else if (st.lo !== undefined && st.hi !== undefined && (i < st.lo || i > st.hi)) tones[i] = 'dim';
      else tones[i] = 'range';
    } else if (st.i === i) tones[i] = st.gone ? 'bad' : 'hl';
    else if (st.i !== undefined && i < st.i) tones[i] = 'dim';
  });
  const ptrs: Record<string, number> = mode === 'binary' ? Object.fromEntries(Object.entries({ low: st.lo, mid: st.mid, high: st.hi }).filter(([, v]) => v !== undefined && v >= 0 && v < A.length)) as Record<string, number> : st.i !== undefined ? { i: st.i } : {};
  const n = A.length;
  const ns = Array.from({ length: 64 }, (_, i) => i + 1);
  return (
    <Panel title="Searching" sub="Linear search checks one by one; binary search halves a sorted array each step"
      right={<Seg size="sm" value={mode} onChange={(m) => { setMode(m); if (m === 'linear') { setArr('7, 22, 2, 19, 0, 1'); setX('19'); } else { setArr('2, 5, 8, 12, 16, 23, 38, 56, 72, 91'); setX('23'); } }} options={[{ v: 'linear', label: 'Unordered linear' }, { v: 'ordered', label: 'Ordered linear' }, { v: 'binary', label: 'Binary' }]} />}>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="array" value={arr} onChange={setArr} width="w-[20rem] max-w-full" />
        <Field label="search for" value={x} onChange={setX} width="w-16" />
        {mode !== 'linear' && <span className="text-[11.5px] text-ink-mute">(sorted automatically — both of these need sorted input)</span>}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="rounded-xl border border-white/[0.06] bg-bg/50 px-2 pt-4"><ArrayView values={A} tones={tones} ptrs={ptrs} cell={42} /></div>
          <div className="mt-3"><StepBar s={s} /></div>
          <div className="mt-2"><Narration tone={st.found !== undefined ? 'mi' : st.gone ? 'co' : 'ac'}>{st.msg}</Narration></div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Readout label="comparisons" value={st.comps} tone="ac" />
            <Readout label={`worst, linear (n=${n})`} value={n} />
            <Readout label="worst, binary" value={Q.binaryWorst(n)} tone="mi" />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Code code={S_CODE[mode].code} lang="python" active={S_CODE[mode].map[st.tag] ?? []} className="!my-0" />
          <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-1">
            <Plot xr={[0, 64]} yr={[0, 64]} h={190} xl="n (items)" yl="worst-case comparisons" ystep={16} xstep={16}
              series={[{ pts: ns.map((k) => [k, k]), color: '#FC6255', label: 'linear: n', labelAt: 0.55 }, { pts: ns.map((k) => [k, Q.binaryWorst(k)]), label: 'binary: ⌊log₂n⌋+1', labelAt: 0.7 }]}
              dots={[{ x: Math.min(n, 64), y: Math.min(n, 64), color: '#FC6255' }, { x: Math.min(n, 64), y: Q.binaryWorst(n) }]} />
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
type StrMode = 'brute' | 'rk' | 'trie';
export function StringLab({ arg = '' }: { arg?: string }) {
  const [mode, setMode] = useState<StrMode>(arg === 'trie' ? 'trie' : 'brute');
  const [T, setT] = useState('AABAACAADAABAABA');
  const [P, setP] = useState('AABA');
  const [words, setWords] = useState('boats boat bat bats');
  const steps = useMemo(() => (mode === 'brute' ? STR.bruteForce(T, P) : mode === 'rk' ? STR.rabinKarp(T, P) : []), [mode, T, P]);
  const s = useSteps(Math.max(1, steps.length), { interval: 650, resetKey: `${mode}${T}${P}` });
  const st = steps[s.i];
  const setMode2 = (m: StrMode) => { setMode(m); if (m === 'rk') { setT('2359023141526739921'); setP('31415'); } else if (m === 'brute') { setT('AABAACAADAABAABA'); setP('AABA'); } };
  const wl = words.split(/[\s,]+/).filter(Boolean).slice(0, 10);
  return (
    <Panel title="String algorithms" sub="Find a pattern in a text, and store many strings for fast lookup"
      right={<Seg size="sm" value={mode} onChange={setMode2} options={[{ v: 'brute', label: 'Brute force' }, { v: 'rk', label: 'Rabin–Karp' }, { v: 'trie', label: 'Trie & TST' }]} />}>
      {mode !== 'trie' ? (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="text T" value={T} onChange={(v) => setT(v.slice(0, 28))} width="w-[17rem] max-w-full" />
            <Field label="pattern P" value={P} onChange={(v) => setP(v.slice(0, 10))} width="w-28" />
          </div>
          {st && P.length > 0 && P.length <= T.length ? (
            <>
              <div className="mt-4 overflow-x-auto rounded-xl border border-white/[0.06] bg-bg/50 p-3">
                <div className="mx-auto w-max font-mono text-[15px]">
                  <div className="flex">{T.split('').map((c, i) => {
                    const inWin = i >= st.i && i < st.i + P.length;
                    const cmp = st.j !== undefined && i === st.i + st.j;
                    const hit = st.found?.some((f) => i >= f && i < f + P.length);
                    return <span key={i} className={`flex h-8 w-7 items-center justify-center rounded ${cmp ? (st.match ? 'bg-mi/30 text-white' : 'bg-co/30 text-white') : hit ? 'bg-mi/15 text-ink' : inWin ? 'bg-accent/[0.12] text-ink' : 'text-ink-dim'}`}>{c}</span>;
                  })}</div>
                  <div className="flex">{T.split('').map((_, i) => <span key={i} className="w-7 text-center text-[9.5px] text-ink-mute">{i}</span>)}</div>
                  <div className="mt-1 flex" style={{ paddingLeft: st.i * 28, transition: 'padding-left .35s' }}>{P.split('').map((c, j) => <span key={j} className={`flex h-8 w-7 items-center justify-center rounded border ${st.j === j ? (st.match ? 'border-mi bg-mi/20' : 'border-co bg-co/20') : st.j !== undefined && j < st.j ? 'border-mi/40' : 'border-accent/40'} text-ink`}>{c}</span>)}</div>
                </div>
              </div>
              <div className="mt-3"><StepBar s={s} /></div>
              <div className="mt-2"><Narration tone={st.found?.length ? 'mi' : st.match === false ? 'co' : 'ac'}>{st.msg}</Narration></div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Readout label="shift i" value={st.i} />
                <Readout label="character comparisons" value={st.comps} tone="ac" />
                {mode === 'rk' && <Readout label="window hash / pattern hash" value={`${st.hashT ?? '–'} / ${st.hashP ?? '–'}`} tone="au" />}
                <Readout label="n, m" value={`${T.length}, ${P.length}`} />
              </div>
              {mode === 'rk' && <p className="mt-2 text-[12px] leading-relaxed text-ink-mute">Hash = the window's digits read as a number, mod 13. Moving one place right drops the leading digit and adds a new last one in O(1) — the “rolling hash”. Equal hashes still need a character check (spurious hits).</p>}
            </>
          ) : <p className="mt-3 text-[13px] text-ink-mute">Type a pattern no longer than the text.</p>}
        </>
      ) : (
        <TrieView words={wl} setWords={setWords} raw={words} />
      )}
    </Panel>
  );
}

function TrieView({ words, raw, setWords }: { words: string[]; raw: string; setWords: (s: string) => void }) {
  const [q, setQ] = useState('bat');
  const tr = STR.trie(words);
  const ts = STR.tst(words);
  // trie layout: leaves get consecutive columns, parents centre over their children
  const tn: TNodeView[] = [];
  let col = 0, idc = 0;
  const lay = (n: STR.TrieNode, d: number, parent: number | null): number => {
    const id = idc++;
    const kids = [...n.kids.values()];
    const xs = kids.map((k) => lay(k, d + 1, id));
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : col++;
    tn.push({ id, label: n.ch || '•', x, y: d, parent, tone: n.end ? 'found' : d === 0 ? 'dim' : 'plain' });
    return x;
  };
  lay(tr, 0, null);
  const sn: TNodeView[] = [];
  let c2 = 0;
  const lay2 = (n: STR.TSTNode | null, d: number, parent: number | null): number | null => {
    if (!n) return null;
    const xl = lay2(n.lo, d + 1, n.id);
    const xm = lay2(n.eq, d + 1, n.id);
    const xh = lay2(n.hi, d + 1, n.id);
    const xs = [xl, xm, xh].filter((v): v is number => v !== null);
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : c2++;
    sn.push({ id: n.id, label: n.ch, x, y: d, parent, tone: n.end ? 'found' : 'plain' });
    return x;
  };
  lay2(ts, 0, null);
  const inT = STR.trieHas(tr, q), inS = STR.tstHas(ts, q);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="words" value={raw} onChange={setWords} width="w-[18rem] max-w-full" mono={false} />
        {['boats boat bat bats', 'a all als as', 'car cart care cat dog'].map((w) => <button key={w} onClick={() => setWords(w)} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-ink-dim hover:border-accent/50 hover:text-accent">{w}</button>)}
        <Field label="look up" value={q} onChange={setQ} width="w-24" />
        <span className={`text-[12.5px] ${inT ? 'text-mi' : 'text-co'}`}>{q ? (inT ? `“${q}” is stored` : `“${q}” is not stored`) : ''}{inT !== inS ? ' (mismatch!)' : ''}</span>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-dim">Trie · {STR.trieCount(tr)} nodes</div>
          <TreeView nodes={tn} colW={34} rowH={50} r={13} minW={260} label="trie" />
          <p className="px-1 text-[11.5px] text-ink-mute">One child per next letter; green nodes end a word. Search costs O(L) for a word of length L, but each node reserves a pointer per letter of the alphabet.</p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-dim">Ternary search tree · {STR.tstCount(ts)} nodes</div>
          <TreeView nodes={sn} colW={34} rowH={50} r={13} minW={260} label="ternary search tree" />
          <p className="px-1 text-[11.5px] text-ink-mute">Three links per node: left (smaller letter), middle (same letter, next position), right (larger letter). As fast as a trie in practice, with BST-like memory use.</p>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
const SORT_PRESETS: Record<SO.SortName, number[]> = {
  bubble: [6, 3, 0, 5, 1],
  insertion: [6, 8, 1, 4, 5, 3, 7, 2],
  selection: [29, 10, 14, 37, 13],
  merge: [85, 24, 63, 45, 17, 31, 96, 50],
  quick: [25, 7, 27, 15, 18, 30],
  'quick-code': [25, 7, 27, 15, 18, 30],
};
const SORT_LABEL: Record<SO.SortName, string> = { bubble: 'Bubble', insertion: 'Insertion', selection: 'Selection', merge: 'Merge', quick: 'Quick (slides)', 'quick-code': 'Quick (code)' };
const BIG_O: Record<SO.SortName, string> = { bubble: 'O(n²) worst and average; O(n) on sorted input with the early stop', insertion: 'O(n²) worst; O(n) when nearly sorted; in place', selection: 'O(n²) always; at most n − 1 swaps', merge: 'O(n log n) always; needs O(n) extra space', quick: 'O(n log n) on average; O(n²) worst (already sorted input with this pivot)', 'quick-code': 'O(n log n) on average; O(n²) worst; in place' };

export function SortLab({ arg = '' }: { arg?: string }) {
  const names: SO.SortName[] = arg === 'simple' ? ['bubble', 'insertion', 'selection'] : arg === 'divide' ? ['merge', 'quick', 'quick-code'] : ['bubble', 'insertion', 'selection', 'merge', 'quick', 'quick-code'];
  const [alg, setAlg] = useState<SO.SortName>(names[0]);
  const [arr, setArr] = useState(SORT_PRESETS[names[0]].join(', '));
  const A = parseNums(arr, 16);
  const steps = useMemo(() => SO.SORTS[alg](A), [alg, A.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = useSteps(steps.length, { interval: 750, resetKey: `${alg}${A.join(',')}` });
  const st = steps[s.i];
  const max = Math.max(1, ...A.map(Math.abs));
  const pick = (a: SO.SortName) => { setAlg(a); setArr(SORT_PRESETS[a].join(', ')); };
  return (
    <Panel title="Sorting, step by step" sub="Pick an algorithm; the array is the example from the notes" right={<Seg size="sm" value={alg} onChange={pick} options={names.map((n) => ({ v: n, label: SORT_LABEL[n] }))} />}
      foot={<><b className="text-ink">{SORT_LABEL[alg]} sort:</b> {BIG_O[alg]}.{alg === 'quick' ? ' This follows the slides’ animation: the pivot itself is swapped back and forth until the pointers meet.' : alg === 'quick-code' ? ' This follows the Partition function on the implementation slide: both pointers stop, swap, and the pivot is placed at the end — the intermediate arrays differ from the slides’ animation, the result is the same.' : ''}</>}>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="array" value={arr} onChange={setArr} width="w-[18rem] max-w-full" />
        <button onClick={() => setArr(SORT_PRESETS[alg].join(', '))} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-ink-dim hover:text-ink">notes example</button>
        <button onClick={() => setArr(Array.from({ length: 10 }, () => 1 + Math.floor(Math.random() * 60)).join(', '))} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-ink-dim hover:text-ink">random 10</button>
        <button onClick={() => setArr([...A].sort((a, b) => a - b).join(', '))} className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11.5px] text-ink-dim hover:text-ink">already sorted</button>
      </div>
      <div className="mt-4 rounded-xl border border-white/[0.06] bg-bg/50 px-3 pb-2 pt-4">
        <div className="mx-auto flex h-44 max-w-[640px] items-end justify-center gap-1.5">
          {st.a.map((v, i) => {
            const inRange = !st.range || (i >= st.range[0] && i <= st.range[1]);
            const left = st.halves && i >= st.halves[0][0] && i <= st.halves[0][1];
            const right = st.halves && i >= st.halves[1][0] && i <= st.halves[1][1];
            const c = st.pivot === i ? 'bg-pu/70 border-[#C9A6DA]' : st.sw?.includes(i) ? 'bg-au/60 border-au' : st.hl?.includes(i) ? 'bg-accent/70 border-accent' : st.done?.includes(i) ? 'bg-mi/45 border-mi/70' : left ? 'bg-cy/35 border-cy/60' : right ? 'bg-accent/30 border-accent/50' : 'bg-white/15 border-white/20';
            const ptr = Object.entries(st.ptr ?? {}).filter(([, v2]) => v2 === i).map(([k]) => k);
            return (
              <div key={i} className={`flex flex-1 flex-col items-center ${inRange ? '' : 'opacity-35'}`} style={{ maxWidth: 52 }}>
                <span className="mb-1 font-mono text-[11.5px] text-ink">{v}</span>
                <div className={`w-full rounded-t-md border transition-all duration-300 ${c}`} style={{ height: `${Math.max(6, (Math.abs(v) / max) * 120)}px` }} />
                <span className="mt-0.5 font-mono text-[9.5px] text-ink-mute">{i}</span>
                <span className="h-3 font-mono text-[9.5px] font-semibold text-accent">{ptr.join(',')}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div><StepBar s={s} /></div>
        <div className="flex gap-2"><Readout label="comparisons" value={st.comps} tone="ac" /><Readout label={alg === 'insertion' || alg === 'merge' ? 'moves' : 'swaps'} value={st.moves} tone="au" /></div>
      </div>
      <div className="mt-2"><Narration tone={st.done && st.done.length === st.a.length ? 'mi' : 'ac'}>{st.msg}</Narration></div>
      <div className="mt-2 font-mono text-[12.5px] text-ink-dim">[{st.a.join(', ')}]</div>
    </Panel>
  );
}
