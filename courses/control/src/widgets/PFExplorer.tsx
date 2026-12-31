import { useMemo, useRef, useState } from 'react';
import { Canvas } from '../components/canvas/Canvas';
import { COLORS, labelBox } from '../components/canvas/theme';
import { frame, drawAxes, drawSeries } from '../components/plotCore';
import { Tex } from '../components/Tex';
import { Seg, Btn } from '../components/ui';
import { partialFractions, displayTerms, termTime, pfTime } from '../math/partialFractions';
import { pfTeX, timeTeX, polyTeX, factoredTeX } from '../math/format';
import { parseCoefficients } from '../math/expr';
import { roots, trim, degree } from '../math/poly';
import { Redraw } from './Basic';

const EXAMPLES: Record<string, { label: string; num: number[]; den: number[]; note: string }> = {
  c1: { label: 'Case 1', num: [2], den: [1, 3, 2], note: 'Real, distinct roots: 2/((s+1)(s+2))' },
  c2: { label: 'Case 2', num: [2], den: [1, 5, 8, 4], note: 'Real, repeated roots: 2/((s+1)(s+2)²)' },
  c3: { label: 'Case 3', num: [3], den: [1, 2, 5, 0], note: 'Complex roots: 3/(s(s²+2s+5))' },
  ex1: { label: 'Example #1', num: [9, 10], den: [1, 2, 0], note: 'Undo Example #1: (9s+10)/(s(s+2)) = 5/s + 4/(s+2)' },
  imp: { label: 'Improper', num: [1, 2, 6, 7], den: [1, 1, 5], note: 'Divide first: (s³+2s²+6s+7)/(s²+s+5)' },
};

const TERM_COLORS = ['rgb(var(--t-deep))', 'rgb(var(--t-mi))', 'rgb(var(--t-pu))', 'rgb(var(--t-co))', 'rgb(var(--t-ink))', 'rgb(var(--t-deep))'];

export function PFExplorer({ initial = 'c3' }: { initial?: string }) {
  const [ex, setEx] = useState(initial in EXAMPLES ? initial : 'c3');
  const [numS, setNumS] = useState('');
  const [denS, setDenS] = useState('');
  const [custom, setCustom] = useState<{ num: number[]; den: number[] } | null>(null);
  const [err, setErr] = useState('');
  const cv = useRef<HTMLCanvasElement | null>(null);
  const sys = custom ?? EXAMPLES[ex];
  const pf = useMemo(() => partialFractions(sys.num, sys.den), [sys]);
  const terms = displayTerms(pf);
  const [shown, setShown] = useState(99);

  const apply = () => {
    const n = parseCoefficients(numS), d = parseCoefficients(denS);
    if (!n || !d || n.hasK || d.hasK) { setErr('Enter coefficients as numbers, highest power first, e.g. 1, 3, 2'); return; }
    if (trim(d.A).every((c) => c === 0) || degree(d.A) < 1) { setErr('The denominator needs at least degree 1.'); return; }
    setErr('');
    setCustom({ num: n.A, den: d.A });
  };

  const draw = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const rs = roots(sys.den);
    const slow = Math.max(0.15, Math.min(...rs.map((r) => Math.abs(r.re)).filter((x) => x > 1e-9), 5));
    const T = Math.min(20, Math.max(3, 6 / slow));
    const n = 500;
    const t = Array.from({ length: n }, (_, i) => (T * i) / (n - 1));
    const total = t.map((x) => pfTime(pf, x));
    const parts = terms.map(({ term, pair }) => t.map((x) => termTime(term, x, pair)));
    let lo = Math.min(0, ...total), hi = Math.max(0, ...total);
    parts.forEach((p) => { lo = Math.min(lo, ...p); hi = Math.max(hi, ...p); });
    const span = Math.max(1e-6, hi - lo);
    const f = frame(W, H, { x0: 0, x1: T, y0: lo - span * 0.08, y1: hi + span * 0.12 }, { l: 44, r: 12, t: 14, b: 26 });
    drawAxes(ctx, f, { xLabel: 't (s)' });
    parts.forEach((p, i) => { if (i < shown) drawSeries(ctx, f, { t, y: p, color: TERM_COLORS[i % TERM_COLORS.length], width: 1.3, dash: [5, 4], alpha: 0.85 }); });
    drawSeries(ctx, f, { t, y: total, color: COLORS.line, width: 2.6, glow: 12 });
    if (trim(pf.direct).some((c) => c !== 0)) labelBox(ctx, 'plus impulse terms at t = 0 (not drawn)', f.L + 8, f.T + 10, { align: 'left', color: COLORS.dim, w: W, h: H });
  };

  return (
    <figure className="my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Seg value={custom ? 'custom' : ex} onChange={(v) => { if (v !== 'custom') { setCustom(null); setEx(v); setShown(99); } }} options={[...Object.entries(EXAMPLES).map(([k, v]) => ({ v: k, label: v.label })), ...(custom ? [{ v: 'custom', label: 'Yours' }] : [])]} />
      </div>
      <div className="space-y-1 text-[14.5px]">
        <Tex display>{`F(s)=\\frac{${polyTeX(sys.num)}}{${Math.abs(trim(sys.den)[0] - 1) > 1e-12 ? trim(sys.den)[0] : ''}${factoredTeX(roots(sys.den))}}`}</Tex>
        <Tex display>{`=\\;${pfTeX(pf)}`}</Tex>
        <Tex display>{`f(t)=${timeTeX(pf)}${trim(pf.direct).some((c) => c !== 0) ? '' : ',\\quad t\\ge 0'}`}</Tex>
      </div>
      <Canvas draw={draw} canvasRef={cv} className="mt-2 rounded-lg" style={{ height: 230 }} />
      <Redraw cv={cv} deps={[pf, shown]} />
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-mute">
        <span>Dashed: each term of the expansion. Gold: their sum, f(t).</span>
        <Btn tone="quiet" onClick={() => setShown((x) => (x >= terms.length ? 0 : x + 1))}>{shown >= terms.length ? 'Hide terms' : `Show term ${shown + 1}`}</Btn>
      </div>
      <details className="mt-3 rounded-lg border border-ink/[0.06] px-3 py-2">
        <summary className="cursor-pointer text-[13px] text-ink-dim">Try your own F(s)</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input value={numS} onChange={(e) => setNumS(e.target.value)} placeholder="numerator, e.g. 2" className="rounded-md border border-ink/10 bg-bg px-2 py-1.5 font-mono text-[13px] outline-none focus:border-cy/50" />
          <input value={denS} onChange={(e) => setDenS(e.target.value)} placeholder="denominator, e.g. 1, 3, 2" className="rounded-md border border-ink/10 bg-bg px-2 py-1.5 font-mono text-[13px] outline-none focus:border-cy/50" />
          <Btn tone="primary" onClick={apply}>Expand</Btn>
        </div>
        <p className="mt-1.5 text-[12px] text-ink-mute">{err || 'Coefficients, highest power first. 1, 3, 2 means s² + 3s + 2.'}</p>
      </details>
      <figcaption className="mt-2 text-[12.5px] text-ink-mute">{custom ? 'Your function.' : EXAMPLES[ex].note}</figcaption>
    </figure>
  );
}
