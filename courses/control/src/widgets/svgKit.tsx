// Small SVG kit for block diagrams and signal-flow graphs, with KaTeX labels.
import { ReactNode } from 'react';
import { texToHtml } from '../components/Tex';

export const INK = 'rgb(var(--t-ink) / 0.78)';
export const DIM = 'rgb(var(--t-ink) / 0.35)';

export function Defs() {
  return (
    <defs>
      <marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill={INK} />
      </marker>
      <marker id="arw-au" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="rgb(var(--t-au))" />
      </marker>
      <marker id="arw-pu" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="rgb(var(--t-pu))" />
      </marker>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="2.4" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  );
}

export function TexLabel({ x, y, tex, w = 90, h = 30, color = 'rgb(var(--t-ink))', size = 13 }: { x: number; y: number; tex: string; w?: number; h?: number; color?: string; size?: number }) {
  return (
    <foreignObject x={x - w / 2} y={y - h / 2} width={w} height={h} style={{ overflow: 'visible' }}>
      <div
        style={{ width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', color, fontSize: size, lineHeight: 1, whiteSpace: 'nowrap' }}
        dangerouslySetInnerHTML={{ __html: texToHtml(tex) }}
      />
    </foreignObject>
  );
}

export function Wire({ pts, arrow = true, color = INK, hl = false }: { pts: [number, number][]; arrow?: boolean; color?: string; hl?: boolean }) {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return <path d={d} fill="none" stroke={hl ? 'rgb(var(--t-au))' : color} strokeWidth={hl ? 1.8 : 1.4} markerEnd={arrow ? `url(#${hl ? 'arw-au' : 'arw'})` : undefined} filter={hl ? 'url(#glow)' : undefined} />;
}

export function Block({ x, y, tex, w = 44, h = 28, hl = false }: { x: number; y: number; tex: string; w?: number; h?: number; hl?: boolean }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={5} fill={hl ? 'rgb(var(--t-au) / 0.10)' : 'rgb(var(--t-deep) / 0.06)'} stroke={hl ? 'rgb(var(--t-au))' : 'rgb(var(--t-deep) / 0.7)'} strokeWidth={1.4} filter={hl ? 'url(#glow)' : undefined} />
      <TexLabel x={x} y={y} tex={tex} w={w + 40} h={h} size={12.5} />
    </g>
  );
}

export function Sum({ x, y, signs = [], r = 8, hl = false }: { x: number; y: number; signs?: { at: 'l' | 'b' | 't' | 'r'; s: string }[]; r?: number; hl?: boolean }) {
  const pos = { l: [-r - 6, -5], b: [-8, r + 9], t: [-8, -r - 3], r: [r + 3, -5] } as const;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="rgb(var(--t-bg) / 1)" stroke={hl ? 'rgb(var(--t-au))' : INK} strokeWidth={1.4} />
      <path d={`M${x - r * 0.7} ${y - r * 0.7}L${x + r * 0.7} ${y + r * 0.7}M${x + r * 0.7} ${y - r * 0.7}L${x - r * 0.7} ${y + r * 0.7}`} stroke={DIM} strokeWidth={1} />
      {signs.map((sg, i) => (
        <text key={i} x={x + pos[sg.at][0]} y={y + pos[sg.at][1]} fill={sg.s === '−' || sg.s === '-' ? 'rgb(var(--t-co))' : 'rgb(var(--t-mi))'} fontSize={10} fontWeight={700}>{sg.s === '-' ? '−' : sg.s}</text>
      ))}
    </g>
  );
}

export const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={2.6} fill={INK} />;

export function Sig({ x, y, tex, color = 'rgb(var(--t-ink))' }: { x: number; y: number; tex: string; color?: string }) {
  return <TexLabel x={x} y={y} tex={tex} w={40} h={18} color={color} size={12} />;
}

export function Diagram({ w, h, children, className = '' }: { w: number; h: number; children: ReactNode; className?: string }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`h-auto w-full ${className}`} role="img">
      <Defs />
      {children}
    </svg>
  );
}
