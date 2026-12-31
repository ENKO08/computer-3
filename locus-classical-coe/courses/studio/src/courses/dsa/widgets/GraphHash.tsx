// Graphs (representations, BFS, DFS) and hash tables (hash functions and collision handling).
import { useMemo, useState } from 'react';
import { Panel, Seg, Field, Readout } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import * as G from '../engine/graph';
import * as HT from '../engine/hash';

export function GraphLab({ arg = '' }: { arg?: string }) {
  const [gi, setGi] = useState(arg === 'notes' ? 0 : 2);
  const [edges, setEdges] = useState(G.GRAPHS[gi].edges);
  const g: G.Graph = { ...G.GRAPHS[gi], edges };
  const [mode, setMode] = useState<'rep' | 'bfs' | 'dfs'>(arg === 'notes' ? 'rep' : 'bfs');
  const [start, setStart] = useState(g.nodes[0]);
  const steps = useMemo(() => (mode === 'bfs' ? G.bfs(g, start) : mode === 'dfs' ? G.dfs(g, start) : []), [mode, start, gi, edges]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = useSteps(Math.max(1, steps.length), { interval: 950, resetKey: `${mode}${start}${gi}${edges.length}` });
  const st = steps[s.i];
  const pick = (i: number) => { setGi(i); setEdges(G.GRAPHS[i].edges); setStart(G.GRAPHS[i].nodes[0]); };
  const M = G.adjMatrix(g), adj = G.adjList(g);
  const xs = g.nodes.map((n) => g.pos[n][0]), ys = g.nodes.map((n) => g.pos[n][1]);
  const sx = 110, sy = 80, ox = 50, oy = 40;
  const W = ox * 2 + (Math.max(...xs) - Math.min(...xs)) * sx, H = oy * 2 + (Math.max(...ys) - Math.min(...ys)) * sy;
  const P = (n: string): [number, number] => [ox + (g.pos[n][0] - Math.min(...xs)) * sx, oy + (g.pos[n][1] - Math.min(...ys)) * sy];
  const isTree = (u: string, v: string) => !!st?.tree.some(([a, b]) => (a === u && b === v) || (!g.directed && a === v && b === u));
  const toggle = (i: number, j: number) => {
    const u = g.nodes[i], v = g.nodes[j];
    const has = edges.some(([a, b]) => (a === u && b === v) || (!g.directed && a === v && b === u));
    setEdges(has ? edges.filter(([a, b]) => !((a === u && b === v) || (!g.directed && a === v && b === u))) : [...edges, [u, v]]);
  };
  return (
    <Panel title="Graph explorer" sub={`${g.name} · ${g.directed ? 'directed' : 'undirected'}, ${g.nodes.length} vertices, ${edges.length} edges`}
      right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'rep', label: 'Representations' }, { v: 'bfs', label: 'BFS' }, { v: 'dfs', label: 'DFS' }]} />}
      foot={mode === 'rep' ? 'Click a cell of the matrix to add or remove that edge; the drawing and the list update with it. An undirected graph has a symmetric matrix.' : mode === 'bfs' ? 'Breadth-first: a queue, so the nearest vertices are visited first. Highlighted edges form the BFS tree (shortest paths in edges).' : 'Depth-first: go as deep as possible, back up when stuck — the recursion keeps a stack of the path.'}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {G.GRAPHS.map((gr, i) => <button key={gr.name} onClick={() => pick(i)} className={`rounded-full border px-2.5 py-0.5 text-[11.5px] ${i === gi ? 'border-accent/60 text-accent' : 'border-white/10 text-ink-dim hover:text-ink'}`}>{gr.name}</button>)}
        {mode !== 'rep' && <span className="ml-2 flex items-center gap-1 text-[12px] text-ink-dim">start: {g.nodes.map((n) => <button key={n} onClick={() => setStart(n)} className={`h-6 w-6 rounded-full border font-mono text-[12px] ${n === start ? 'border-accent bg-accent/20 text-accent' : 'border-white/15'}`}>{n}</button>)}</span>}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="rounded-xl border border-white/[0.06] bg-bg/50 p-2">
            <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full" style={{ maxWidth: W * 1.3 }} role="img" aria-label="graph drawing">
              <defs><marker id="garrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="rgba(230,237,243,0.75)" /></marker></defs>
              {edges.map(([u, v], i) => {
                const [x1, y1] = P(u), [x2, y2] = P(v);
                const hot = mode !== 'rep' && isTree(u, v);
                const now = st?.edge && ((st.edge[0] === u && st.edge[1] === v) || (!g.directed && st.edge[0] === v && st.edge[1] === u));
                if (u === v) return <circle key={i} cx={x1 + 16} cy={y1 - 16} r={11} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={1.5} />;
                const d = Math.hypot(x2 - x1, y2 - y1), r = 19;
                const bend = g.directed && edges.some(([a, b]) => a === v && b === u) ? 14 : 0;
                const mx = (x1 + x2) / 2 - ((y2 - y1) / d) * bend, my = (y1 + y2) / 2 + ((x2 - x1) / d) * bend;
                const ex = x2 - ((x2 - mx) / Math.hypot(x2 - mx, y2 - my)) * r, ey = y2 - ((y2 - my) / Math.hypot(x2 - mx, y2 - my)) * r;
                return <path key={i} d={`M${x1},${y1} Q${mx},${my} ${ex},${ey}`} fill="none" stroke={now ? '#F0C674' : hot ? 'rgb(var(--accent))' : 'rgba(255,255,255,0.32)'} strokeWidth={now || hot ? 2.8 : 1.6} markerEnd={g.directed ? 'url(#garrow)' : undefined} />;
              })}
              {g.nodes.map((n) => {
                const [x, y] = P(n);
                const cur = st?.cur === n, vis = st?.visited.includes(n), fr = st?.frontier.includes(n);
                return (
                  <g key={n} transform={`translate(${x} ${y})`}>
                    {cur && <circle r={24} fill="none" stroke="rgb(var(--accent))" className="pulse-ring" />}
                    <circle r={18} fill={cur ? 'rgb(var(--accent) / 0.3)' : vis ? 'rgba(131,193,103,0.22)' : fr ? 'rgba(240,198,116,0.18)' : '#1A1F29'} stroke={cur ? 'rgb(var(--accent))' : vis ? '#83C167' : fr ? '#F0C674' : 'rgba(255,255,255,0.35)'} strokeWidth={2} />
                    <text y={5} textAnchor="middle" fontSize="14" fontWeight={700} fill="#E6EDF3" fontFamily="JetBrains Mono, monospace">{n}</text>
                    {vis && st && <text y={-24} textAnchor="middle" fontSize="10" fill="#83C167" fontFamily="JetBrains Mono, monospace">#{st.visited.indexOf(n) + 1}</text>}
                  </g>
                );
              })}
            </svg>
          </div>
          {mode !== 'rep' && st && (
            <>
              <div className="mt-3"><StepBar s={s} /></div>
              <div className="mt-2"><Narration>{st.msg}</Narration></div>
            </>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'rep' ? (
            <>
              <div>
                <div className="mb-1 text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Adjacency matrix (row → column)</div>
                <table className="font-mono text-[13px]">
                  <thead><tr><th className="w-8" />{g.nodes.map((n) => <th key={n} className="w-9 pb-1 text-ink-dim">{n}</th>)}</tr></thead>
                  <tbody>{g.nodes.map((u, i) => <tr key={u}><th className="pr-2 text-right text-ink-dim">{u}</th>{g.nodes.map((v, j) => <td key={v} className="p-0.5"><button onClick={() => toggle(i, j)} className={`h-8 w-8 rounded-md border ${M[i][j] ? 'border-accent/60 bg-accent/20 text-ink' : 'border-white/10 text-ink-mute hover:border-white/30'}`}>{M[i][j]}</button></td>)}</tr>)}</tbody>
                </table>
                <div className="mt-1 text-[11.5px] text-ink-mute">{g.nodes.length}×{g.nodes.length} = {g.nodes.length ** 2} cells whatever the number of edges: O(V²) space, O(1) to test one edge.</div>
              </div>
              <div>
                <div className="mb-1 text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">Adjacency list</div>
                <div className="space-y-1 font-mono text-[13px]">
                  {g.nodes.map((u) => <div key={u} className="flex items-center gap-1.5"><span className="flex h-7 w-7 items-center justify-center rounded-md border border-accent/50 text-accent">{u}</span><span className="text-ink-mute">→</span>{adj[u].map((v, k) => <span key={k} className="rounded-md border border-white/15 bg-[#1A1F29] px-2 py-0.5">{v}</span>)}{!adj[u].length && <span className="text-ink-mute">null</span>}</div>)}
                </div>
                <div className="mt-1 text-[11.5px] text-ink-mute">One list per vertex: O(V + E) space — better for sparse graphs.</div>
              </div>
            </>
          ) : st && (
            <>
              <Readout label={mode === 'bfs' ? 'queue (front first)' : 'stack (path from the start)'} value={st.frontier.join(mode === 'bfs' ? ', ' : ' → ') || 'empty'} tone="au" />
              <Readout label="visited, in order" value={st.visited.join(', ') || '—'} tone="mi" />
              <div className="text-[12.5px] leading-relaxed text-ink-dim">Neighbours are taken in alphabetical order, which is how exam traces usually expect it. Both traversals visit every vertex reachable from the start in O(V + E) time.</div>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
const NUMS: HT.HEntry[] = [54, 26, 93, 17, 77, 31, 44, 55, 20].map((k) => ({ key: String(k) }));

export function HashLab({ arg = '' }: { arg?: string }) {
  const phone = arg !== 'numbers';
  const [data, setData] = useState<'phone' | 'numbers'>(phone ? 'phone' : 'numbers');
  const [m, setM] = useState(phone ? 7 : 11);
  const [fn, setFn] = useState<HT.HashFn>(phone ? 'fold' : 'mod');
  const [how, setHow] = useState<HT.Resolve>('chain');
  const [custom, setCustom] = useState('');
  const entries = custom.trim() ? custom.split(/[\s,;]+/).filter(Boolean).slice(0, 14).map((k) => ({ key: k })) : data === 'phone' ? HT.PHONEBOOK : NUMS;
  const r = useMemo(() => HT.traceInserts(entries, m, fn, how), [entries.map((e) => e.key).join(','), m, fn, how]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = useSteps(r.steps.length, { interval: 1000, resetKey: `${data}${m}${fn}${how}${custom}`, at: 'end' });
  const st = r.steps[s.i];
  const n = how === 'chain' ? st.chains.reduce((a, c) => a + c.length, 0) : st.table.filter(Boolean).length;
  const name = (e: HT.HEntry) => e.label ?? e.key;
  return (
    <Panel title="Hash table" sub="A hash function turns a key into a slot number; collisions are handled by chaining or by probing"
      foot={<>Load factor λ = n / m. Chaining copes with λ above 1; open addressing needs λ below 1 and slows down sharply as the table fills.</>}>
      <div className="flex flex-wrap items-center gap-2">
        <Seg size="sm" value={data} onChange={(d) => { setData(d); setCustom(''); if (d === 'phone') { setM(7); setFn('fold'); } else { setM(11); setFn('mod'); } }} options={[{ v: 'phone', label: 'Phone book (notes)' }, { v: 'numbers', label: 'Integer keys' }]} />
        <Seg size="sm" value={fn} onChange={setFn} options={[{ v: 'mod', label: 'k mod m' }, { v: 'fold', label: 'Folding' }, { v: 'fold-rev', label: 'Folding, reversed' }]} />
        <label className="flex items-center gap-1.5 text-[12.5px] text-ink-dim">m = <select value={m} onChange={(e) => setM(Number(e.target.value))} className="rounded-md border border-white/[0.12] bg-bg px-1.5 py-0.5 font-mono text-ink">{[5, 7, 10, 11, 13, 17].map((v) => <option key={v}>{v}</option>)}</select></label>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Seg size="sm" value={how} onChange={setHow} options={[{ v: 'chain', label: 'Separate chaining' }, { v: 'linear', label: 'Linear probing' }, { v: 'quadratic', label: 'Quadratic probing' }, { v: 'double', label: 'Double hashing' }]} />
        <Field label="your keys" value={custom} onChange={setCustom} placeholder="e.g. 12 44 13 88 23" width="w-52" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-1">
          {Array.from({ length: m }, (_, i) => {
            const hot = st.at === i, inProbe = st.probe?.includes(i);
            const bad = hot && st.collided && st.placed === undefined;
            return (
              <div key={i} className="flex items-center gap-2">
                <span className={`w-7 text-right font-mono text-[12px] ${hot ? 'text-accent' : 'text-ink-mute'}`}>{i}</span>
                <div className={`flex min-h-[34px] flex-1 flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1 transition-colors ${bad ? 'border-co/70 bg-co/10' : hot ? 'border-accent bg-accent/[0.12]' : inProbe ? 'border-au/50 bg-au/[0.06]' : 'border-white/10 bg-[#141820]'}`}>
                  {how === 'chain'
                    ? st.chains[i].map((e, k) => <span key={k} className="flex items-center gap-1.5">{k > 0 && <span className="text-ink-mute">→</span>}<span className={`rounded-md border px-2 py-0.5 text-[12.5px] ${hot && k === st.chains[i].length - 1 ? 'pop border-mi/70 bg-mi/15 text-ink' : 'border-white/15 text-ink'}`}>{name(e)}</span></span>)
                    : st.table[i] && <span className={`rounded-md border px-2 py-0.5 text-[12.5px] ${hot && st.placed === i ? 'pop border-mi/70 bg-mi/15' : 'border-white/15'} text-ink`}>{name(st.table[i]!)}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="min-w-0 space-y-3">
          <StepBar s={s} compact />
          <Narration tone={st.collided && st.placed === undefined ? 'co' : st.placed !== undefined ? 'mi' : 'ac'}>{st.msg}</Narration>
          <div className="grid grid-cols-3 gap-2">
            <Readout label="keys n" value={n} />
            <Readout label="load factor" value={(n / m).toFixed(2)} tone="ac" />
            <Readout label="collisions" value={r.steps.slice(0, s.i + 1).filter((x) => x.collided).length} tone="co" />
          </div>
          {how === 'double' && <div className="text-[12px] text-ink-mute">Double hashing uses h₂(k) = 7 − (k mod 7) as the step size, so different keys that collide take different paths.</div>}
          {fn !== 'mod' && <div className="text-[12px] leading-relaxed text-ink-mute">Folding: split the digits into 2-digit pieces, add them, then take the remainder mod m.{fn === 'fold-rev' ? ' This version reverses every other piece first.' : ''} The notes' phone numbers all land where the slide shows them.</div>}
        </div>
      </div>
    </Panel>
  );
}
