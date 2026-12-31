// Drawing pieces shared by the DSA visuals: a tree (nodes slide smoothly between states) and an array strip.
import { ReactNode, useEffect, useRef, useState } from 'react';

export type NodeTone = 'plain' | 'path' | 'at' | 'found' | 'new' | 'del' | 'succ' | 'copy' | 'ok' | 'dim' | 'swap' | 'cmp';

const TONE: Record<NodeTone, { fill: string; stroke: string; text: string; w: number }> = {
  plain: { fill: 'rgb(var(--t-raise))', stroke: 'rgb(var(--t-ink) / 0.28)', text: 'rgb(var(--t-ink))', w: 1.6 },
  dim: { fill: 'rgb(var(--t-well))', stroke: 'rgb(var(--t-ink) / 0.12)', text: 'rgb(var(--t-mute))', w: 1.2 },
  path: { fill: 'rgb(var(--accent) / 0.10)', stroke: 'rgb(var(--accent) / 0.65)', text: 'rgb(var(--t-ink))', w: 1.8 },
  at: { fill: 'rgb(var(--accent) / 0.28)', stroke: 'rgb(var(--accent))', text: 'rgb(var(--t-ink))', w: 2.6 },
  cmp: { fill: 'rgb(var(--accent) / 0.22)', stroke: 'rgb(var(--accent))', text: 'rgb(var(--t-ink))', w: 2.4 },
  found: { fill: 'rgb(var(--t-mi) / 0.25)', stroke: 'rgb(var(--t-mi))', text: 'rgb(var(--t-ink))', w: 2.6 },
  ok: { fill: 'rgb(var(--t-mi) / 0.16)', stroke: 'rgb(var(--t-mi) / 0.8)', text: 'rgb(var(--t-ink))', w: 1.8 },
  new: { fill: 'rgb(var(--t-mi) / 0.25)', stroke: 'rgb(var(--t-mi))', text: 'rgb(var(--t-ink))', w: 2.6 },
  del: { fill: 'rgb(var(--t-co) / 0.22)', stroke: 'rgb(var(--t-co))', text: 'rgb(var(--t-ink))', w: 2.6 },
  succ: { fill: 'rgb(var(--t-au) / 0.22)', stroke: 'rgb(var(--t-au))', text: 'rgb(var(--t-ink))', w: 2.4 },
  copy: { fill: 'rgb(var(--t-au) / 0.3)', stroke: 'rgb(var(--t-au))', text: 'rgb(var(--t-ink))', w: 2.6 },
  swap: { fill: 'rgb(var(--t-au) / 0.28)', stroke: 'rgb(var(--t-au))', text: 'rgb(var(--t-ink))', w: 2.6 },
};

/** Smoothly move ids from their old to their new positions. */
export function useTween<K extends string | number>(target: Map<K, [number, number]>, ms = 420): Map<K, [number, number]> {
  const [cur, setCur] = useState(target);
  const from = useRef(target);
  const live = useRef(target);
  const sig = [...target.entries()].map(([k, [x, y]]) => `${k}:${x.toFixed(1)},${y.toFixed(1)}`).join('|');
  useEffect(() => {
    const start = performance.now();
    from.current = live.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { live.current = target; setCur(target); return; }
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      const e = 1 - Math.pow(1 - t, 3);
      const m = new Map<K, [number, number]>();
      for (const [k, [x, y]] of target) {
        const f = from.current.get(k);
        m.set(k, f ? [f[0] + (x - f[0]) * e, f[1] + (y - f[1]) * e] : [x, y]);
      }
      live.current = m;
      setCur(m);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  // nodes that appear for the first time show at their target at once
  for (const [k, v] of target) if (!cur.has(k)) cur.set(k, v);
  return cur;
}

export interface TNodeView { id: number | string; label: string; x: number; y: number; parent?: number | string | null; tone?: NodeTone; sub?: string; side?: 'L' | 'R' }

/**
 * A tree. x and y are in "slots" (x = column, y = level); the picture scales to fit the width.
 * ghost: a dashed empty spot under a node (where a missing key would go).
 */
export function TreeView({ nodes, ghost, colW = 50, rowH = 62, r = 17, minW = 320, caption, edgeTone, label }: {
  nodes: TNodeView[]; ghost?: { parent: number | string; side: 'L' | 'R' }; colW?: number; rowH?: number; r?: number; minW?: number; caption?: ReactNode;
  edgeTone?: (from: number | string, to: number | string) => 'hot' | 'dim' | undefined; label?: string;
}) {
  const pos = new Map<number | string, [number, number]>(nodes.map((n) => [n.id, [n.x * colW, n.y * rowH]]));
  const tw = useTween(pos);
  const maxX = Math.max(0, ...nodes.map((n) => n.x)), maxY = Math.max(0, ...nodes.map((n) => n.y));
  const pad = r + 10;
  const W = Math.max(minW, maxX * colW + pad * 2), H = (maxY + (ghost ? 1 : 0)) * rowH + pad * 2 + 6;
  const off = (W - maxX * colW) / 2;
  const P = (id: number | string): [number, number] => { const p = tw.get(id) ?? pos.get(id) ?? [0, 0]; return [p[0] + off, p[1] + pad]; };
  const gp = ghost ? P(ghost.parent) : null;
  const gpos = gp ? [gp[0] + (ghost!.side === 'L' ? -colW * 0.7 : colW * 0.7), gp[1] + rowH] : null;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full" style={{ maxWidth: W * 1.15, minWidth: Math.min(W, 300) }} role="img" aria-label={label ?? 'tree diagram'}>
        {nodes.map((n) => {
          if (n.parent === undefined || n.parent === null || !pos.has(n.parent)) return null;
          const [x1, y1] = P(n.parent), [x2, y2] = P(n.id);
          const t = edgeTone?.(n.parent, n.id);
          return <line key={`e${n.id}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={t === 'hot' ? 'rgb(var(--accent))' : t === 'dim' ? 'rgb(var(--t-ink) / 0.08)' : 'rgb(var(--t-ink) / 0.22)'} strokeWidth={t === 'hot' ? 2.6 : 1.6} />;
        })}
        {gp && gpos && (
          <g>
            <line x1={gp[0]} y1={gp[1]} x2={gpos[0]} y2={gpos[1]} stroke="rgb(var(--t-ink) / 0.35)" strokeDasharray="4 4" />
            <circle cx={gpos[0]} cy={gpos[1]} r={r} fill="none" stroke="rgb(var(--t-co))" strokeDasharray="4 3" strokeWidth={1.6} />
            <text x={gpos[0]} y={gpos[1] + 4} textAnchor="middle" fontSize="11" fill="rgb(var(--t-co))">null</text>
          </g>
        )}
        {nodes.map((n) => {
          const [x, y] = P(n.id);
          const t = TONE[n.tone ?? 'plain'];
          const long = n.label.length > 3;
          return (
            <g key={`n${n.id}`} transform={`translate(${x} ${y})`}>
              {(n.tone === 'at' || n.tone === 'cmp') && <circle r={r + 5} fill="none" stroke="rgb(var(--accent))" strokeWidth={1.5} className="pulse-ring" />}
              <g className={n.tone === 'new' ? 'pop' : undefined}>
                <circle r={long ? r + 4 : r} fill="rgb(var(--t-panel))" />
                <circle r={long ? r + 4 : r} fill={t.fill} stroke={t.stroke} strokeWidth={t.w} />
                <text y={4.5} textAnchor="middle" fontSize={long ? 11 : 13} fontWeight={600} fill={t.text} fontFamily="JetBrains Mono, monospace">{n.label}</text>
              </g>
              {n.sub && <text y={r + (long ? 17 : 13)} textAnchor="middle" fontSize="9.5" fill="rgb(var(--t-mute))" fontFamily="JetBrains Mono, monospace">{n.sub}</text>}
            </g>
          );
        })}
      </svg>
      {caption && <div className="mt-1 text-center text-[12px] text-ink-mute">{caption}</div>}
    </div>
  );
}

export type CellTone = 'plain' | 'hl' | 'swap' | 'ok' | 'dim' | 'pivot' | 'found' | 'bad' | 'new' | 'range';
const CELL: Record<CellTone, string> = {
  plain: 'border-ink/15 bg-bg-raise text-ink',
  hl: 'border-accent bg-accent/25 text-ink',
  swap: 'border-au bg-au/25 text-ink',
  ok: 'border-mi/70 bg-mi/15 text-ink',
  dim: 'border-ink/[0.07] bg-transparent text-ink-mute',
  pivot: 'border-pu bg-pu/30 text-ink',
  found: 'border-mi bg-mi/30 text-ink',
  bad: 'border-co bg-co/20 text-ink',
  new: 'border-mi bg-mi/25 text-ink',
  range: 'border-accent/40 bg-accent/[0.07] text-ink',
};

/** A row of array cells with indices underneath and named pointers below that. */
export function ArrayView({ values, tones = {}, ptrs = {}, base = 0, cell = 44, caption, showIndex = true }: {
  values: (number | string | null)[]; tones?: Record<number, CellTone>; ptrs?: Record<string, number>; base?: number; cell?: number; caption?: ReactNode; showIndex?: boolean;
}) {
  const byIdx: Record<number, string[]> = {};
  for (const [k, i] of Object.entries(ptrs)) if (i >= 0 && i < values.length) (byIdx[i] ??= []).push(k);
  return (
    <div className="overflow-x-auto pb-1">
      <div className="mx-auto flex w-max gap-1">
        {values.map((v, i) => (
          <div key={i} className="flex flex-col items-center" style={{ width: cell }}>
            <div className={`tx flex h-10 w-full items-center justify-center rounded-md border font-mono text-[13.5px] font-semibold ${CELL[tones[i] ?? 'plain']}`}>{v === null ? '' : v}</div>
            {showIndex && <div className="mt-0.5 font-mono text-[10px] text-ink-mute">{i + base}</div>}
            <div className="flex min-h-[14px] flex-col items-center">
              {(byIdx[i] ?? []).map((p) => <span key={p} className="font-mono text-[10.5px] font-semibold leading-tight text-accent">↑{p}</span>)}
            </div>
          </div>
        ))}
      </div>
      {caption && <div className="mt-1 text-center text-[12px] text-ink-mute">{caption}</div>}
    </div>
  );
}

/** Parse "12, 7 30" into numbers (bad pieces ignored). */
export const parseNums = (s: string, max = 31) => s.split(/[\s,;]+/).map((x) => Number(x)).filter((x) => Number.isFinite(x) && x === Math.trunc(x)).slice(0, max);
