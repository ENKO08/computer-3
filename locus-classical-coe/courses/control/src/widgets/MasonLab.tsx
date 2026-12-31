import { useMemo, useState } from 'react';
import { Defs, TexLabel } from './svgKit';
import { Tex } from '../components/Tex';
import { Seg } from '../components/ui';
import { mason, symTeX, monoToTeX, SFG, PathInfo } from '../math/mason';

interface GraphDef {
  label: string;
  note: string;
  sfg: SFG;
  src: string;
  sink: string;
  pos: Record<string, [number, number]>;
  bend: Record<number, number>; // branch index → control-point offset (px, negative = up)
  nodeTex: Record<string, string>;
  outTex: string;
  w: number;
  h: number;
}

const GRAPHS: Record<string, GraphDef> = {
  fig333: {
    label: 'Example 3-2-4',
    note: 'The graph from the notes (Figure 3-33): two forward paths, four loops, four non-touching pairs and one non-touching triple.',
    sfg: {
      nodes: ['y1', 'y2', 'y3', 'y4', 'y5', 'y6', 'y7'],
      branches: [
        { from: 'y1', to: 'y2', gain: '1' }, { from: 'y2', to: 'y3', gain: 'G_1' }, { from: 'y3', to: 'y2', gain: '-H_1' },
        { from: 'y3', to: 'y4', gain: 'G_2' }, { from: 'y4', to: 'y5', gain: 'G_3' }, { from: 'y5', to: 'y4', gain: '-H_2' },
        { from: 'y5', to: 'y6', gain: 'G_4' }, { from: 'y6', to: 'y6', gain: '-H_4' }, { from: 'y6', to: 'y7', gain: '1' },
        { from: 'y3', to: 'y6', gain: 'G_5' }, { from: 'y5', to: 'y2', gain: '-H_3' },
      ],
    },
    src: 'y1', sink: 'y7',
    pos: { y1: [30, 110], y2: [110, 110], y3: [190, 110], y4: [270, 110], y5: [350, 110], y6: [430, 110], y7: [510, 110] },
    bend: { 2: 40, 5: 40, 9: -84, 10: 92 },
    nodeTex: { y1: 'y_1', y2: 'y_2', y3: 'y_3', y4: 'y_4', y5: 'y_5', y6: 'y_6', y7: 'y_7' },
    outTex: '\\frac{y_7}{y_1}',
    w: 540, h: 240,
  },
  fig334: {
    label: 'From a block diagram',
    note: 'Figure 3-34: the signal-flow graph of a block diagram. Every loop touches every other loop, so Δ is just 1 minus the sum of the loop gains.',
    sfg: {
      nodes: ['R', 'E', 'y3', 'y2', 'y1', 'Y', 'Yo'],
      branches: [
        { from: 'R', to: 'E', gain: '1' }, { from: 'E', to: 'y3', gain: '1' }, { from: 'y3', to: 'y2', gain: 'G_1' },
        { from: 'y2', to: 'y1', gain: 'G_2' }, { from: 'y1', to: 'Y', gain: 'G_3' }, { from: 'Y', to: 'Yo', gain: '1' },
        { from: 'y2', to: 'Y', gain: 'G_4' }, { from: 'y1', to: 'y3', gain: '-H_1' }, { from: 'Y', to: 'y2', gain: '-H_2' },
        { from: 'Y', to: 'E', gain: '-1' },
      ],
    },
    src: 'R', sink: 'Yo',
    pos: { R: [30, 95], E: [110, 95], y3: [190, 95], y2: [270, 95], y1: [350, 95], Y: [430, 95], Yo: [510, 95] },
    bend: { 6: -62, 7: 40, 8: 64, 9: 98 },
    nodeTex: { R: 'R', E: 'E', y3: 'y_3', y2: 'y_2', y1: 'y_1', Y: 'Y', Yo: 'Y' },
    outTex: '\\frac{Y}{R}',
    w: 540, h: 240,
  },
  fig325: {
    label: 'Figure 3-25(d)',
    note: 'Coefficient graph: three forward paths and four loops; the loops a₂₃a₃₂ and a₄₄ do not touch.',
    sfg: {
      nodes: ['y1', 'y2', 'y3', 'y4', 'y5'],
      branches: [
        { from: 'y1', to: 'y2', gain: 'a_{12}' }, { from: 'y2', to: 'y3', gain: 'a_{23}' }, { from: 'y3', to: 'y2', gain: 'a_{32}' },
        { from: 'y3', to: 'y4', gain: 'a_{34}' }, { from: 'y4', to: 'y3', gain: 'a_{43}' }, { from: 'y4', to: 'y4', gain: 'a_{44}' },
        { from: 'y4', to: 'y5', gain: 'a_{45}' }, { from: 'y2', to: 'y4', gain: 'a_{24}' }, { from: 'y2', to: 'y5', gain: 'a_{25}' },
      ],
    },
    src: 'y1', sink: 'y5',
    pos: { y1: [30, 85], y2: [140, 85], y3: [250, 85], y4: [360, 85], y5: [470, 85] },
    bend: { 2: -40, 4: -40, 7: 50, 8: 88 },
    nodeTex: { y1: 'y_1', y2: 'y_2', y3: 'y_3', y4: 'y_4', y5: 'y_5' },
    outTex: '\\frac{y_5}{y_1}',
    w: 500, h: 215,
  },
};

type Sel = { kind: 'path' | 'loop'; i: number } | { kind: 'pair'; set: number[] } | null;

export function MasonLab({ initial = 'fig333' }: { initial?: string }) {
  const [gid, setGid] = useState(initial in GRAPHS ? initial : 'fig333');
  const G = GRAPHS[gid];
  const m = useMemo(() => mason(G.sfg, G.src, G.sink), [gid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState<Sel>({ kind: 'path', i: 0 });
  const hl = new Set<number>();
  const hlNodes = new Set<string>();
  const add = (p: PathInfo) => { p.branches.forEach((b) => hl.add(b)); p.nodes.forEach((n) => hlNodes.add(n)); };
  let hlColor = '#F0C674';
  if (sel?.kind === 'path' && m.paths[sel.i]) add(m.paths[sel.i]);
  if (sel?.kind === 'loop' && m.loops[sel.i]) { add(m.loops[sel.i]); hlColor = '#C9A6DA'; }
  if (sel?.kind === 'pair') { sel.set.forEach((i) => add(m.loops[i])); hlColor = '#83C167'; }
  const pairs = m.combos.slice(2).flat();

  return (
    <div className="my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Seg value={gid} onChange={(v) => { setGid(v); setSel({ kind: 'path', i: 0 }); }} options={Object.entries(GRAPHS).map(([k, g]) => ({ v: k, label: g.label }))} />
      </div>
      <svg viewBox={`0 0 ${G.w} ${G.h}`} className="h-auto w-full">
        <Defs />
        <style>{`@keyframes flow { to { stroke-dashoffset: -24; } } .flow { stroke-dasharray: 7 5; animation: flow 0.7s linear infinite; }`}</style>
        {G.sfg.branches.map((b, i) => <BranchPath key={i} g={G} i={i} on={hl.has(i)} color={hlColor} />)}
        {G.sfg.nodes.map((n) => {
          const [x, y] = G.pos[n];
          const on = hlNodes.has(n);
          return (
            <g key={n}>
              <circle cx={x} cy={y} r={5} fill={on ? hlColor : '#0E1117'} stroke={on ? hlColor : 'rgba(230,237,243,0.8)'} strokeWidth={1.5} />
              <TexLabel x={x} y={y + 18} tex={G.nodeTex[n]} w={30} h={16} size={12} color={on ? hlColor : 'rgba(230,237,243,0.75)'} />
            </g>
          );
        })}
      </svg>
      <div className="mt-2 grid gap-3 md:grid-cols-3">
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Forward paths</div>
          {m.paths.map((p, i) => (
            <button key={i} onClick={() => setSel({ kind: 'path', i })} className={`mb-1 flex w-full items-center justify-between rounded-md border px-2 py-1 text-left text-[13px] ${sel?.kind === 'path' && sel.i === i ? 'border-au/50 bg-au/10' : 'border-white/[0.06] hover:bg-white/5'}`}>
              <span><Tex>{`P_${i + 1}=${monoToTeX(p.gain)}`}</Tex></span>
              <span className="text-ink-mute"><Tex>{`\\Delta_${i + 1}=${symTeX(m.pathDeltas[i])}`}</Tex></span>
            </button>
          ))}
        </div>
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Loops</div>
          {m.loops.map((l, i) => (
            <button key={i} onClick={() => setSel({ kind: 'loop', i })} className={`mb-1 flex w-full items-center rounded-md border px-2 py-1 text-left text-[13px] ${sel?.kind === 'loop' && sel.i === i ? 'border-pu/60 bg-pu/15' : 'border-white/[0.06] hover:bg-white/5'}`}>
              <Tex>{`L_${i + 1}=${monoToTeX(l.gain)}`}</Tex>
            </button>
          ))}
        </div>
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Non-touching groups</div>
          {pairs.length === 0 && <p className="text-[12.5px] text-ink-mute">None — every loop shares a node with every other loop.</p>}
          {pairs.map((set, k) => (
            <button key={k} onClick={() => setSel({ kind: 'pair', set })} className={`mb-1 flex w-full items-center rounded-md border px-2 py-1 text-left text-[13px] ${sel?.kind === 'pair' && sel.set.join() === set.join() ? 'border-mi/50 bg-mi/10' : 'border-white/[0.06] hover:bg-white/5'}`}>
              <Tex>{set.map((i) => `L_${i + 1}`).join('')}</Tex>
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 overflow-x-auto rounded-lg border border-white/[0.06] bg-bg px-3 py-1 text-[14px]">
        <Tex display>{`\\Delta=1-\\sum L_i+\\sum L_iL_j-\\cdots=${symTeX(m.Delta)}`}</Tex>
        <Tex display>{`${G.outTex}=\\frac{\\sum_k P_k\\Delta_k}{\\Delta}=\\frac{${symTeX(m.numerator)}}{\\Delta}`}</Tex>
      </div>
      <p className="mt-2 text-[12.5px] text-ink-mute">{G.note} Click a path, loop or group to trace it on the graph.</p>
    </div>
  );
}

function BranchPath({ g, i, on, color }: { g: GraphDef; i: number; on: boolean; color: string }) {
  const b = g.sfg.branches[i];
  const [x1, y1] = g.pos[b.from];
  const [x2, y2] = g.pos[b.to];
  const stroke = on ? color : 'rgba(230,237,243,0.55)';
  const width = on ? 2.2 : 1.3;
  if (b.from === b.to) {
    const d = `M${x1 - 4} ${y1 - 5} C ${x1 - 26} ${y1 - 52}, ${x1 + 26} ${y1 - 52}, ${x1 + 4} ${y1 - 5}`;
    return (
      <g>
        <path d={d} fill="none" stroke={stroke} strokeWidth={width} className={on ? 'flow' : ''} filter={on ? 'url(#glow)' : undefined} />
        <polygon points={`${x1 - 4},${y1 - 41} ${x1 + 4},${y1 - 37} ${x1 - 4},${y1 - 33}`} fill={stroke} transform={`translate(0 0)`} />
        <TexLabel x={x1} y={y1 - 54} tex={b.gain} w={44} h={16} size={11.5} color={on ? color : 'rgba(230,237,243,0.85)'} />
      </g>
    );
  }
  const bend = g.bend[i] ?? 0;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const cxp = mx, cyp = my + bend * 2; // quadratic control point (curve apex ≈ bend)
  const d = `M${x1} ${y1} Q ${cxp} ${cyp} ${x2} ${y2}`;
  // midpoint and tangent at t = 0.5
  const px = 0.25 * x1 + 0.5 * cxp + 0.25 * x2, py = 0.25 * y1 + 0.5 * cyp + 0.25 * y2;
  const ang = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
  const ly = py + (bend === 0 ? -12 : bend < 0 ? -12 : 13);
  return (
    <g>
      <path d={d} fill="none" stroke={stroke} strokeWidth={width} className={on ? 'flow' : ''} filter={on ? 'url(#glow)' : undefined} />
      <polygon points="-5,-4 5,0 -5,4" fill={stroke} transform={`translate(${px} ${py}) rotate(${ang})`} />
      <TexLabel x={px} y={ly} tex={b.gain} w={50} h={16} size={11.5} color={on ? color : 'rgba(230,237,243,0.85)'} />
    </g>
  );
}
