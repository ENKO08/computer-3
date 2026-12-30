/**
 * Mason's gain formula on a signal-flow graph with symbolic branch gains.
 * Gains are monomials such as "G1", "-H2" or "1"; results are polynomials in those symbols.
 */

export interface Branch {
  from: string;
  to: string;
  gain: string; // e.g. "G_1", "-H_1", "1", "a_{23}"
}

export interface SFG {
  nodes: string[];
  branches: Branch[];
}

/** A monomial: coefficient times a product of symbols (with exponents). */
export interface Mono {
  c: number;
  f: Record<string, number>;
}
export type SymPoly = Mono[];

export function parseGain(g: string): Mono {
  let s = g.trim();
  let c = 1;
  if (s.startsWith('-')) { c = -1; s = s.slice(1).trim(); }
  if (s === '' || s === '1') return { c, f: {} };
  const num = Number(s);
  if (!Number.isNaN(num)) return { c: c * num, f: {} };
  return { c, f: { [s]: 1 } };
}

const key = (m: Mono) => Object.keys(m.f).sort().map((k) => `${k}^${m.f[k]}`).join('*');

export function monoMul(a: Mono, b: Mono): Mono {
  const f: Record<string, number> = { ...a.f };
  for (const k of Object.keys(b.f)) f[k] = (f[k] || 0) + b.f[k];
  return { c: a.c * b.c, f };
}

export function polyNorm(p: SymPoly): SymPoly {
  const m = new Map<string, Mono>();
  for (const t of p) {
    const k = key(t);
    const e = m.get(k);
    if (e) e.c += t.c;
    else m.set(k, { c: t.c, f: { ...t.f } });
  }
  return [...m.values()].filter((t) => Math.abs(t.c) > 1e-12);
}

export const polyAdd = (a: SymPoly, b: SymPoly) => polyNorm([...a, ...b]);
export const polyMul = (a: SymPoly, b: SymPoly) => polyNorm(a.flatMap((x) => b.map((y) => monoMul(x, y))));
export const polyScale = (a: SymPoly, k: number) => a.map((t) => ({ c: t.c * k, f: { ...t.f } }));

export interface PathInfo {
  nodes: string[];
  branches: number[]; // indices into sfg.branches
  gain: Mono;
}

function out(sfg: SFG) {
  const m = new Map<string, number[]>();
  sfg.nodes.forEach((n) => m.set(n, []));
  sfg.branches.forEach((b, i) => m.get(b.from)!.push(i));
  return m;
}

export function forwardPaths(sfg: SFG, src: string, sink: string): PathInfo[] {
  const adj = out(sfg);
  const res: PathInfo[] = [];
  const walk = (node: string, visited: string[], bs: number[]) => {
    if (node === sink) {
      res.push({ nodes: visited.slice(), branches: bs.slice(), gain: bs.map((i) => parseGain(sfg.branches[i].gain)).reduce(monoMul, { c: 1, f: {} }) });
      return;
    }
    for (const bi of adj.get(node) || []) {
      const nx = sfg.branches[bi].to;
      if (visited.includes(nx)) continue;
      visited.push(nx); bs.push(bi);
      walk(nx, visited, bs);
      visited.pop(); bs.pop();
    }
  };
  walk(src, [src], []);
  return res;
}

/** All simple loops (including self-loops), each found once. */
export function loops(sfg: SFG): PathInfo[] {
  const adj = out(sfg);
  const idx = new Map(sfg.nodes.map((n, i) => [n, i]));
  const res: PathInfo[] = [];
  for (const start of sfg.nodes) {
    const si = idx.get(start)!;
    const walk = (node: string, visited: string[], bs: number[]) => {
      for (const bi of adj.get(node) || []) {
        const nx = sfg.branches[bi].to;
        if (nx === start) {
          const all = [...bs, bi];
          res.push({ nodes: visited.slice(), branches: all, gain: all.map((i) => parseGain(sfg.branches[i].gain)).reduce(monoMul, { c: 1, f: {} }) });
          continue;
        }
        if (visited.includes(nx) || idx.get(nx)! < si) continue;
        visited.push(nx); bs.push(bi);
        walk(nx, visited, bs);
        visited.pop(); bs.pop();
      }
    };
    walk(start, [start], []);
  }
  return res;
}

const touches = (a: string[], b: string[]) => a.some((n) => b.includes(n));

/** Groups of mutually non-touching loops, by size: combos[r] lists index sets of size r. */
export function nonTouching(ls: PathInfo[]): number[][][] {
  const combos: number[][][] = [[], ls.map((_, i) => [i])];
  let level = combos[1];
  for (let r = 2; r <= ls.length; r++) {
    const next: number[][] = [];
    for (const set of level) {
      const last = set[set.length - 1];
      for (let j = last + 1; j < ls.length; j++) {
        if (set.every((i) => !touches(ls[i].nodes, ls[j].nodes))) next.push([...set, j]);
      }
    }
    if (!next.length) break;
    combos.push(next);
    level = next;
  }
  return combos;
}

/** Δ for the loops that do not touch `exclude` (pass [] for the full graph determinant). */
export function delta(ls: PathInfo[], exclude: string[] = []): SymPoly {
  const keep = ls.map((l, i) => ({ l, i })).filter(({ l }) => !touches(l.nodes, exclude));
  const sub = keep.map(({ l }) => l);
  const combos = nonTouching(sub);
  let D: SymPoly = [{ c: 1, f: {} }];
  for (let r = 1; r < combos.length; r++) {
    const sign = r % 2 === 1 ? -1 : 1;
    for (const set of combos[r]) {
      const prod = set.map((i) => sub[i].gain).reduce(monoMul, { c: 1, f: {} });
      D = polyAdd(D, [{ c: sign * prod.c, f: prod.f }]);
    }
  }
  return D;
}

export interface MasonResult {
  paths: PathInfo[];
  loops: PathInfo[];
  combos: number[][][];
  Delta: SymPoly;
  pathDeltas: SymPoly[];
  numerator: SymPoly;
}

export function mason(sfg: SFG, src: string, sink: string): MasonResult {
  const ps = forwardPaths(sfg, src, sink);
  const ls = loops(sfg);
  const combos = nonTouching(ls);
  const Delta = delta(ls);
  const pathDeltas = ps.map((p) => delta(ls, p.nodes));
  let numerator: SymPoly = [];
  ps.forEach((p, k) => { numerator = polyAdd(numerator, polyMul([p.gain], pathDeltas[k])); });
  return { paths: ps, loops: ls, combos, Delta, pathDeltas, numerator };
}

/** Evaluate a symbolic polynomial with numeric values for the symbols. */
export function evalSym(p: SymPoly, vals: Record<string, number>): number {
  return p.reduce((s, t) => s + t.c * Object.keys(t.f).reduce((m, k) => m * Math.pow(vals[k] ?? NaN, t.f[k]), 1), 0);
}

// ---------- LaTeX ----------
function monoTeX(m: Mono, withSign: boolean): string {
  const syms = Object.keys(m.f).sort(symCompare);
  const body = syms.map((k) => (m.f[k] === 1 ? k : `${k}^{${m.f[k]}}`)).join('');
  const ac = Math.abs(m.c);
  const coef = ac === 1 && body ? '' : String(+ac.toFixed(6));
  const s = m.c < 0 ? '-' : withSign ? '+' : '';
  return `${s}${coef}${body}`;
}

function symCompare(a: string, b: string) {
  // G before H, then by index number
  const ra = /([A-Za-z]+)_?\{?(\d*)\}?/.exec(a), rb = /([A-Za-z]+)_?\{?(\d*)\}?/.exec(b);
  if (ra && rb && ra[1] !== rb[1]) return ra[1] < rb[1] ? -1 : 1;
  if (ra && rb) return Number(ra[2] || 0) - Number(rb[2] || 0);
  return a < b ? -1 : 1;
}

export function symTeX(p: SymPoly): string {
  if (!p.length) return '0';
  const sorted = p.slice().sort((a, b) => {
    const da = Object.values(a.f).reduce((s, x) => s + x, 0), db = Object.values(b.f).reduce((s, x) => s + x, 0);
    if (da !== db) return da - db;
    return key(a) < key(b) ? -1 : 1;
  });
  return sorted.map((m, i) => monoTeX(m, i > 0)).join(' ').replace(/\+-/g, '-');
}

export const monoToTeX = (m: Mono) => monoTeX(m, false) || '1';
