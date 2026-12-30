// Graphs as adjacency lists; BFS and DFS traces with the queue or stack shown at every step.
export interface Graph { name: string; directed: boolean; nodes: string[]; edges: [string, string, number?][]; pos: Record<string, [number, number]> }
export interface GStep { cur?: string; visited: string[]; frontier: string[]; edge?: [string, string]; tree: [string, string][]; msg: string }

export function adjList(g: Graph): Record<string, string[]> {
  const adj: Record<string, string[]> = Object.fromEntries(g.nodes.map((n) => [n, [] as string[]]));
  for (const [u, v] of g.edges) { adj[u].push(v); if (!g.directed && u !== v) adj[v].push(u); }
  for (const k in adj) adj[k].sort();
  return adj;
}

export function adjMatrix(g: Graph): number[][] {
  const ix = Object.fromEntries(g.nodes.map((n, i) => [n, i]));
  const M = g.nodes.map(() => g.nodes.map(() => 0));
  for (const [u, v] of g.edges) { M[ix[u]][ix[v]] = 1; if (!g.directed) M[ix[v]][ix[u]] = 1; }
  return M;
}

export function bfs(g: Graph, s: string): GStep[] {
  const adj = adjList(g);
  const seen = new Set([s]);
  const q = [s];
  const visited: string[] = [];
  const tree: [string, string][] = [];
  const steps: GStep[] = [{ visited: [], frontier: [...q], tree: [], msg: `BFS from ${s}: put ${s} in the queue and mark it seen.` }];
  while (q.length) {
    const u = q.shift()!;
    visited.push(u);
    steps.push({ cur: u, visited: [...visited], frontier: [...q], tree: [...tree], msg: `Dequeue ${u} and visit it. Its neighbours, in order: ${adj[u].join(', ') || 'none'}.` });
    for (const v of adj[u]) {
      if (seen.has(v)) { steps.push({ cur: u, edge: [u, v], visited: [...visited], frontier: [...q], tree: [...tree], msg: `${v} has been seen already — skip it.` }); continue; }
      seen.add(v); q.push(v); tree.push([u, v]);
      steps.push({ cur: u, edge: [u, v], visited: [...visited], frontier: [...q], tree: [...tree], msg: `${v} is new: mark it seen and enqueue it.` });
    }
  }
  steps.push({ visited: [...visited], frontier: [], tree, msg: `The queue is empty. BFS order: ${visited.join(', ')} — level by level outwards from ${s}.` });
  return steps;
}

export function dfs(g: Graph, s: string): GStep[] {
  const adj = adjList(g);
  const visited: string[] = [];
  const tree: [string, string][] = [];
  const stack: string[] = [];
  const steps: GStep[] = [];
  const go = (u: string, from?: string) => {
    visited.push(u);
    stack.push(u);
    if (from) tree.push([from, u]);
    steps.push({ cur: u, visited: [...visited], frontier: [...stack], tree: [...tree], msg: `Visit ${u}${from ? ` (reached from ${from})` : ''}. The call stack is ${stack.join(' → ')}.` });
    for (const v of adj[u]) {
      if (visited.includes(v)) { steps.push({ cur: u, edge: [u, v], visited: [...visited], frontier: [...stack], tree: [...tree], msg: `${u} → ${v}: already visited, skip.` }); continue; }
      steps.push({ cur: u, edge: [u, v], visited: [...visited], frontier: [...stack], tree: [...tree], msg: `${u} → ${v}: not visited yet, go deeper.` });
      go(v, u);
    }
    stack.pop();
    steps.push({ cur: stack[stack.length - 1], visited: [...visited], frontier: [...stack], tree: [...tree], msg: `${u} has no unvisited neighbours left: back up${stack.length ? ` to ${stack[stack.length - 1]}` : ''}.` });
  };
  go(s);
  steps.push({ visited: [...visited], frontier: [], tree, msg: `DFS order: ${visited.join(', ')} — down one path as far as possible before backing up.` });
  return steps;
}

export const GRAPHS: Graph[] = [
  { name: 'Notes: directed a–d', directed: true, nodes: ['a', 'b', 'c', 'd'], edges: [['a', 'b'], ['a', 'd'], ['b', 'c'], ['c', 'a'], ['c', 'd']], pos: { a: [0, 0], b: [1, 0], c: [1, 1], d: [0, 1] } },
  { name: 'Notes: directed m–p', directed: true, nodes: ['m', 'n', 'o', 'p'], edges: [['m', 'o'], ['m', 'p'], ['n', 'm'], ['n', 'n'], ['n', 'o'], ['o', 'p']], pos: { m: [0, 0], n: [1, 0], o: [1, 1], p: [0, 1] } },
  { name: 'Campus paths (undirected)', directed: false, nodes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F'], ['F', 'G']], pos: { A: [0, 1], B: [1, 0], C: [1, 2], D: [2, 1], E: [2, 3], F: [3, 2], G: [4, 2] } },
];
