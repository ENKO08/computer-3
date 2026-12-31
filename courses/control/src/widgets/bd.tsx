// A general block-diagram renderer (forward chain, feedback and feedforward paths, side inputs)
// plus the walk-through widget used in lessons. Diagram data lives in src/lab/bdData.ts.
import { useState } from 'react';
import { Diagram, Wire, Block, Sum, Dot, Sig, TexLabel } from './svgKit';
import { BD, WALKS, BDSpec, BDLink } from '../lab/bdData';
import { Tex } from '../components/Tex';
import { Inline } from '../components/Rich';
import { Btn, Icon } from '../components/ui';

const isFrac = (tex: string) => /\\[dt]?frac/.test(tex);

/** Approximate rendered width (px) of a TeX string at the diagram's label size (KaTeX ≈ 15 px). */
function runWidth(t: string): number {
  let total = 0;
  let s = t.replace(/\\(left|right|,|;|quad|qquad|displaystyle)/g, '');
  s = s.replace(/\\text\{([^}]*)\}/g, (_, x: string) => { total += x.length * 8.2; return ''; });
  s = s.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}\s]/g, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '_' || c === '^') { i++; total += 5.5; continue; }
    total += /[A-Za-z]/.test(c) ? 11.5 : /[0-9.]/.test(c) ? 8 : /[+\-=]/.test(c) ? 18 : /[()]/.test(c) ? 6 : 9;
  }
  return total;
}

function texWidth(tex: string): number {
  const m = /\\[dt]?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/.exec(tex);
  if (m) {
    const rest = tex.slice(0, m.index) + tex.slice(m.index + m[0].length);
    return Math.max(runWidth(m[1]), runWidth(m[2])) + runWidth(rest) + 24;
  }
  return runWidth(tex) + 20;
}

export function BDDiagram({ spec, maxScale = 1.25 }: { spec: BDSpec; maxScale?: number }) {
  const links = spec.links ?? [];
  const ext = spec.ext ?? [];
  // ---- horizontal layout of the forward chain
  const xs: Record<string, number> = {};
  const items: { el: BDSpec['fwd'][number]; x: number; w: number }[] = [];
  let x = 52;
  for (const el of spec.fwd) {
    const w = el.k === 'sum' ? 16 : el.k === 'block' ? (el.w ?? Math.max(38, texWidth(el.tex))) : 0;
    x += el.k === 'pick' ? 26 : 30;
    items.push({ el, x: x + w / 2, w });
    if (el.k !== 'block') xs[el.id] = x + w / 2;
    x += w;
  }
  const end = x + 52;
  const side = (l: BDLink) => l.side ?? (xs[l.from] > xs[l.to] ? 'below' : 'above');
  const anyFrac = spec.fwd.some((e) => e.k === 'block' && isFrac(e.tex));
  const gap = anyFrac ? 46 : 38;
  const lev = (l: BDLink) => l.level ?? 1;
  const maxAbove = Math.max(0, ...links.filter((l) => side(l) === 'above').map(lev));
  const maxBelow = Math.max(0, ...links.filter((l) => side(l) === 'below').map(lev));
  const fracLinkBelow = links.some((l) => side(l) === 'below' && l.tex && isFrac(l.tex));
  const fracLinkAbove = links.some((l) => side(l) === 'above' && l.tex && isFrac(l.tex));
  const y = 24 + (anyFrac ? 20 : 14) + maxAbove * gap + (fracLinkAbove ? 10 : 0) + (ext.length ? 40 : 0);
  const height = y + maxBelow * gap + (fracLinkBelow ? 30 : 22) + (anyFrac ? 8 : 0);
  const width = end + 18;

  // ---- entry points on each summing junction (spread when several arrive from one side)
  const entries: Record<string, { side: 'above' | 'below'; key: string }[]> = {};
  links.forEach((l, i) => { (entries[l.to] ??= []).push({ side: side(l), key: `l${i}` }); });
  ext.forEach((e, i) => { (entries[e.to] ??= []).push({ side: 'above', key: `e${i}` }); });
  const off: Record<string, number> = {};
  for (const [, list] of Object.entries(entries)) {
    for (const sd of ['above', 'below'] as const) {
      const here = list.filter((e) => e.side === sd);
      here.forEach((e, i) => { off[e.key] = (i - (here.length - 1) / 2) * 8; });
    }
  }
  const rim = (o: number) => Math.sqrt(Math.max(0, 64 - o * o));

  const parts: JSX.Element[] = [];
  const signs: JSX.Element[] = [];
  const sign = (key: string, sx: number, sy: number, s: string) => {
    const neg = s === '-' || s === '−';
    signs.push(<text key={key} x={sx} y={sy} fill={neg ? 'rgb(var(--t-co))' : 'rgb(var(--t-mi))'} fontSize={10.5} fontWeight={700}>{neg ? '−' : '+'}</text>);
  };
  parts.push(<Sig key="in" x={24} y={y - 15} tex={spec.inTex ?? 'R(s)'} color="rgb(var(--t-deep))" />);
  let cx = 6;
  items.forEach(({ el, x: ex, w }, i) => {
    if (el.k === 'pick') {
      parts.push(<Wire key={`w${i}`} pts={[[cx, y], [ex, y]]} arrow={false} />);
      if (el.label) parts.push(<text key={`t${i}`} x={ex + 4} y={y - 7} fill="rgb(var(--t-ink) / 0.55)" fontSize={10}>{el.label}</text>);
      cx = ex;
    } else if (el.k === 'sum') {
      parts.push(<Wire key={`w${i}`} pts={[[cx, y], [ex - 8, y]]} />);
      parts.push(<Sum key={`s${i}`} x={ex} y={y} />);
      sign(`sl${i}`, ex - 19, y - 5, el.left ?? '+');
      cx = ex + 8;
    } else {
      parts.push(<Wire key={`w${i}`} pts={[[cx, y], [ex - w / 2 - 1, y]]} />);
      parts.push(<Block key={`b${i}`} x={ex} y={y} w={w} h={isFrac(el.tex) ? 40 : 28} tex={el.tex} hl={el.hl} />);
      cx = ex + w / 2;
    }
  });
  parts.push(<Wire key="out" pts={[[cx, y], [end, y]]} />);
  parts.push(<Sig key="outl" x={end - 14} y={y - 15} tex={spec.outTex ?? 'C(s)'} color="rgb(var(--t-au))" />);

  links.forEach((l, i) => {
    const below = side(l) === 'below';
    const dir = below ? 1 : -1;
    const x1 = xs[l.from], xt = xs[l.to];
    if (x1 === undefined || xt === undefined) return;
    const o = off[`l${i}`] ?? 0;
    const x2 = xt + o;
    const yy = y + dir * gap * lev(l);
    const tip = y + dir * rim(o);
    const s = l.sign ?? (below ? '-' : '+');
    if (l.tex) {
      const bw = l.w ?? Math.max(32, texWidth(l.tex));
      const mid = (x1 + xt) / 2;
      const towards = x1 > xt ? 1 : -1; // the block's near edge, seen from the pickoff
      parts.push(<Wire key={`f${i}a`} pts={[[x1, y], [x1, yy], [mid + (towards * bw) / 2, yy]]} hl={l.hl} />);
      parts.push(<Block key={`f${i}b`} x={mid} y={yy} w={bw} h={isFrac(l.tex) ? 36 : 24} tex={l.tex} hl={l.hl} />);
      parts.push(<Wire key={`f${i}c`} pts={[[mid - (towards * bw) / 2, yy], [x2, yy], [x2, tip]]} hl={l.hl} />);
    } else {
      const mid = (x1 + x2) / 2;
      parts.push(<Wire key={`f${i}a`} pts={[[x1, y], [x1, yy], [mid, yy]]} hl={l.hl} />);
      parts.push(<Wire key={`f${i}c`} pts={[[mid, yy], [x2, yy], [x2, tip]]} hl={l.hl} />);
    }
    sign(`ls${i}`, x2 + 4, below ? y + 19 : y - 11, s);
  });
  ext.forEach((e, i) => {
    const xt = xs[e.to];
    if (xt === undefined) return;
    const o = off[`e${i}`] ?? 0;
    parts.push(<Wire key={`e${i}`} pts={[[xt + o, y - 38], [xt + o, y - rim(o)]]} />);
    parts.push(<TexLabel key={`et${i}`} x={xt + o} y={y - 48} tex={e.tex} w={60} h={16} size={12} color="rgb(var(--t-pu))" />);
    sign(`es${i}`, xt + o + 4, y - 11, e.sign ?? '+');
  });
  // pickoff dots last, on top of the wires
  items.forEach(({ el, x: ex }, i) => { if (el.k === 'pick' && links.some((l) => l.from === el.id)) parts.push(<Dot key={`d${i}`} x={ex} y={y} />); });

  return (
    <div className="mx-auto" style={{ maxWidth: width * maxScale }}>
      <Diagram w={width} h={height}>{parts}{signs}</Diagram>
    </div>
  );
}

/** A diagram from the registry, by key (e.g. "bd6-0"). */
export function BDFigure({ id }: { id: string }) {
  const spec = BD[id];
  if (!spec) return <div className="text-co">Unknown diagram: {id}</div>;
  return (
    <figure className="my-4 overflow-x-auto rounded-xl border border-ink/[0.08] bg-bg px-2 py-2">
      <BDDiagram spec={spec} />
    </figure>
  );
}

/** Step through a reduction, stage by stage (used in lessons). */
export function BDWalk({ id }: { id: string }) {
  const walk = WALKS[id];
  const [i, setI] = useState(0);
  if (!walk) return <div className="text-co">Unknown walk: {id}</div>;
  const st = walk[i];
  return (
    <div className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] font-semibold text-ink"><Inline text={st.title} /></div>
        <div className="flex items-center gap-1.5">
          {walk.map((_, k) => <button key={k} onClick={() => setI(k)} className={`h-1.5 w-6 rounded-full transition-colors ${k <= i ? 'bg-au' : 'bg-ink/10'}`} aria-label={`Stage ${k + 1}`} />)}
        </div>
      </div>
      <div key={i} className="reveal mt-2 overflow-x-auto"><BDDiagram spec={BD[st.bd]} /></div>
      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-dim"><Inline text={st.text} /></p>
      <div className="mt-1 overflow-x-auto text-[14px]"><Tex display>{st.tex}</Tex></div>
      <div className="mt-1 flex justify-between">
        <Btn tone="quiet" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>{Icon.back}Back</Btn>
        <Btn tone="primary" onClick={() => setI(Math.min(walk.length - 1, i + 1))} disabled={i === walk.length - 1}>Next step{Icon.next}</Btn>
      </div>
    </div>
  );
}
