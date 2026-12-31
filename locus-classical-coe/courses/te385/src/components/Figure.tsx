import type { Figure as Fig } from '../data/types';
import { num } from '../lib/frac';
import { stepRamp } from '../lib/pw';
import { FilterDiagram } from './FilterDiagram';
import { Curve, curve, intTicks, Plot, room, Stems } from './Plot';

/** The drawing that belongs to an exam question. */
export function Figure({ fig }: { fig: Fig }) {
  if (fig.kind === 'filter') return <FilterDiagram filter={fig.filter} />;
  if (fig.kind === 'stem') {
    const pts = fig.seq.values.map((v, i) => ({ n: fig.seq.start + i, v }));
    const a = fig.seq.start - 1;
    const b = fig.seq.start + pts.length;
    return (
      <Plot x={[a, b]} y={room(fig.seq.values, 0.25)} height={200} xName="n" ticksX={intTicks(a, b)} label={`${fig.label}: ${pts.map((p) => `${num(p.v)} at n = ${p.n}`).join(', ')}`} legend={[{ name: fig.label, tone: 'data' }]}>
        {(f) => <Stems f={f} points={pts} tone="data" labels />}
      </Plot>
    );
  }
  const g = (t: number) => stepRamp(fig.terms, t);
  const samples = Array.from({ length: 200 }, (_, i) => g(fig.from + ((fig.to - fig.from) * i) / 199));
  const marks = [...new Set([fig.from, ...fig.terms.map((t) => t.d), fig.to])].map((t) => `${num(g(t + 1e-6))} at t = ${t}`);
  return (
    <Plot x={[fig.from, fig.to]} y={room(samples)} height={200} xName="t (s)" label={`${fig.label}, straight lines between: ${marks.join(', ')}`} legend={[{ name: fig.label, tone: 'data' }]}>
      {(f) => <Curve d={curve(f, g)} tone="data" width={2.75} />}
    </Plot>
  );
}
