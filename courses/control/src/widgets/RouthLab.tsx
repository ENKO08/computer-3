import { useMemo, useRef, useState } from 'react';
import { routh, stableKIntervals, addK, reversed, RouthResult } from '../math/routh';
import { parseCoefficients } from '../math/expr';
import { roots } from '../math/poly';
import { polyTeX, fmt } from '../math/format';
import { Tex } from '../components/Tex';
import { Slider, Badge, Chip } from '../components/ui';
import { Canvas } from '../components/canvas/Canvas';
import { COLORS, FONT, niceStep } from '../components/canvas/theme';
import { Redraw } from './Basic';

export const ROUTH_EXAMPLES: { id: string; label: string; src: string; k?: [number, number, number] }[] = [
  { id: 'ex1', label: 'Ex.1  s³+6s²+12s+8', src: '1, 6, 12, 8' },
  { id: 'ex2', label: 'Ex.2  s³+s²+2s+24', src: '1, 1, 2, 24' },
  { id: 'ex3', label: 'Ex.3  s³+3s²+3s+1+K', src: '1, 3, 3, 1+K', k: [-3, 12, 2] },
  { id: 'ex4', label: 'Ex.4  s³+10s²+31s+1030', src: '1, 10, 31, 1030' },
  { id: 'ex5', label: 'Ex.5  2s⁴+s³+3s²+5s+10', src: '2, 1, 3, 5, 10' },
  { id: 'ex6', label: 'Ex.6  ε: s⁵+2s⁴+2s³+4s²+11s+10', src: '1, 2, 2, 4, 11, 10' },
  { id: 'ex7', label: 'Ex.7  ε: s⁴+s³+s²+s+K', src: '1, 1, 1, 1, K', k: [-2, 5, 1] },
  { id: 'ex8', label: 'Ex.8  ε: s⁵+2s⁴+3s³+6s²+5s+3', src: '1, 2, 3, 6, 5, 3' },
  { id: 'ex10', label: 'Ex.10 zero row: s³+2s²+4s+K', src: '1, 2, 4, K', k: [-2, 14, 8] },
  { id: 'ex11', label: 'Ex.11 s⁵+s⁴+4s³+24s²+3s+63', src: '1, 1, 4, 24, 3, 63' },
  { id: 'sa3', label: 'Skill check: 3s⁷+9s⁶+6s⁵+4s⁴+7s³+8s²+2s+6', src: '3, 9, 6, 4, 7, 8, 2, 6' },
  { id: 'l4e2', label: 'Lect.4 Ex.2  s⁴+3s³+3s²+2s+K', src: '1, 3, 3, 2, K', k: [-0.5, 3, 1] },
  { id: 'l4e3', label: 'Lect.4 Ex.3  ε: s⁴+s³+2s²+2s+5', src: '1, 1, 2, 2, 5' },
  { id: 'l4e4', label: 'Lect.4 Ex.4  zero row: s⁴+2s³+11s²+18s+18', src: '1, 2, 11, 18, 18' },
];

const sup = (n: number) => String(n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');

export function RouthLab({ initial = 'ex2' }: { initial?: string }) {
  const ex0 = ROUTH_EXAMPLES.find((e) => e.id === initial) ?? ROUTH_EXAMPLES[1];
  const [src, setSrc] = useState(ex0.src);
  const [draft, setDraft] = useState(ex0.src);
  const [kr, setKr] = useState<[number, number]>(ex0.k ? [ex0.k[0], ex0.k[1]] : [-5, 20]);
  const [K, setK] = useState(ex0.k ? ex0.k[2] : 1);
  const [rev, setRev] = useState(false);
  const [err, setErr] = useState('');
  const parsed = useMemo(() => parseCoefficients(src), [src]);
  const coeffs = parsed ? addK(parsed.A, parsed.B, K) : [1];
  const poly = rev ? reversed(coeffs) : coeffs;
  const R = useMemo(() => routh(poly), [poly.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const rts = useMemo(() => roots(coeffs), [coeffs.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const intervals = useMemo(() => (parsed?.hasK ? stableKIntervals(parsed.A, parsed.B, kr[0], kr[1], 500) : []), [parsed, kr]);

  const pick = (id: string) => {
    const e = ROUTH_EXAMPLES.find((x) => x.id === id);
    if (!e) return;
    setSrc(e.src); setDraft(e.src); setRev(false); setErr('');
    if (e.k) { setKr([e.k[0], e.k[1]]); setK(e.k[2]); }
  };
  const apply = () => {
    const p = parseCoefficients(draft);
    if (!p || p.A.length < 2) { setErr('Use comma-separated coefficients, highest power first. K may appear linearly, e.g. 1, 3, 3, 1+K'); return; }
    setErr(''); setSrc(draft); setRev(false);
  };

  return (
    <div className="my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-3">
      <div className="flex flex-wrap items-center gap-2">
        <select className="max-w-full rounded-lg border border-white/10 bg-bg px-2 py-1.5 font-mono text-[12.5px] text-ink outline-none" value={ROUTH_EXAMPLES.find((e) => e.src === src)?.id ?? ''} onChange={(e) => pick(e.target.value)}>
          <option value="">Your polynomial</option>
          {ROUTH_EXAMPLES.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
        </select>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && apply()} className="min-w-[12rem] flex-1 rounded-lg border border-white/10 bg-bg px-2 py-1.5 font-mono text-[13px] outline-none focus:border-cy/50" aria-label="Coefficients" />
        <button onClick={apply} className="rounded-lg border border-cy/50 bg-cy/15 px-3 py-1.5 text-[13px] text-cy hover:bg-cy/25">Build table</button>
      </div>
      {err && <p className="mt-1 text-[12px] text-co">{err}</p>}
      {parsed?.hasK && (
        <div className="mt-3">
          <Slider value={K} min={kr[0]} max={kr[1]} step={(kr[1] - kr[0]) / 1000} onChange={setK} label={<span className="font-serif italic text-[15px]">K</span>} display={fmt(K, 4)} accent="co" />
          <KBar intervals={intervals} range={kr} K={K} />
        </div>
      )}
      <div className="mt-3 overflow-x-auto text-[15px]"><Tex>{`q(s)=${polyTeX(coeffs)}`}</Tex>{rev && <span className="ml-3 text-[13px] text-cy"><Tex>{`\\text{reversed: }${polyTeX(poly)}`}</Tex></span>}</div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <RouthTable key={poly.join(',')} R={R} />
        <div className="space-y-2">
          <Verdict R={R} />
          <RootsPlane roots={rts} />
          <p className="text-[12px] text-ink-mute">Roots found numerically, as a check on the table: {rts.filter((r) => r.re > 1e-7 * Math.max(1, Math.hypot(r.re, r.im))).length} in the right half-plane.</p>
          {R.epsilonRows.length > 0 && <Chip on={rev} onClick={() => setRev(!rev)} color="cy">Try reversed coefficients (Phillips)</Chip>}
        </div>
      </div>
    </div>
  );
}

function RouthTable({ R }: { R: RouthResult }) {
  const cols = R.rows[0].cells.length;
  const big = 1e4 * Math.max(1, ...R.coeffs.map((c) => Math.abs(c)));
  const cell = (v: number, kind: string, j: number) => {
    if (kind === 'epsilon' && j === 0 && v === R.epsilon) return 'ε';
    if (Math.abs(v) > big && R.epsilonRows.length) return `${fmt(v * R.epsilon, 3)}/ε`;
    return fmt(v, 4);
  };
  return (
    <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
      <table className="w-full font-mono text-[13px]">
        <tbody>
          {R.rows.map((r, i) => {
            const prev = i > 0 ? R.firstColumn[i - 1] : r.cells[0];
            const change = i > 0 && Math.sign(prev) !== Math.sign(r.cells[0]);
            return (
              <tr key={i} className="reveal border-t border-white/[0.05] first:border-0" style={{ animationDelay: `${i * 110}ms` }}>
                <td className="w-12 px-2 py-1.5 text-right font-serif italic text-ink-dim">s{sup(r.power)}</td>
                {Array.from({ length: cols }, (_, j) => (
                  <td key={j} className={`px-2 py-1.5 text-right ${j === 0 ? (r.cells[0] < 0 ? 'bg-co/10 text-co' : 'bg-white/[0.035] text-ink') : 'text-ink-dim'}`}>{cell(r.cells[j] ?? 0, r.kind, j)}</td>
                ))}
                <td className="whitespace-nowrap px-2 py-1.5 text-[11px] text-ink-mute">
                  {change && <span className="mr-2 text-co">↕ sign change</span>}
                  {r.kind === 'epsilon' && <span className="text-cy">0 → ε (Case II)</span>}
                  {r.kind === 'aux-derivative' && <span className="text-au">row of zeros → dU/ds (Case III)</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Verdict({ R }: { R: RouthResult }) {
  return (
    <div className="space-y-2 rounded-lg border border-white/[0.08] bg-bg p-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        <Badge kind={R.verdict}>{R.verdict === 'stable' ? 'Stable' : R.verdict === 'marginal' ? 'Marginally stable' : 'Unstable'}</Badge>
        <span className="text-ink-dim">{R.signChanges} sign change{R.signChanges === 1 ? '' : 's'} in the first column</span>
      </div>
      <div className="font-mono text-[12.5px] text-ink">
        <span className="text-co">{R.rhp} RHP</span> · <span className="text-au">{R.jw} on jω</span> · <span className="text-mi">{R.lhp} LHP</span>
      </div>
      {R.aux.map((a, i) => (
        <div key={i} className="text-ink-dim">
          Auxiliary polynomial from the s{sup(a.power)} row: <Tex>{`U(s)=${polyTeX(a.poly)}`}</Tex>, roots {a.roots.map((r) => (Math.abs(r.re) < 1e-6 ? `±j${fmt(Math.abs(r.im), 3)}` : `${fmt(r.re, 3)}${r.im ? `±j${fmt(Math.abs(r.im), 3)}` : ''}`)).filter((v, k, arr) => arr.indexOf(v) === k).join(', ')}{a.repeated ? ' — repeated on the jω-axis (Case IV): unstable' : ''}.
        </div>
      ))}
      {R.missingCoefficient && R.verdict !== 'stable' && <p className="text-[12px] text-ink-mute">A missing or negative coefficient already rules out stability (necessary condition).</p>}
      {R.verdict === 'marginal' && <p className="text-[12px] text-ink-mute">Simple jω roots give a sustained oscillation. Some texts call this unstable in the BIBO sense, because a bounded input at that frequency gives an unbounded output.</p>}
    </div>
  );
}

function KBar({ intervals, range, K }: { intervals: [number, number][]; range: [number, number]; K: number }) {
  const x = (v: number) => `${((v - range[0]) / (range[1] - range[0])) * 100}%`;
  return (
    <div className="mt-1">
      <div className="relative h-3 rounded-full bg-co/20">
        {intervals.map(([a, b], i) => <div key={i} className="absolute top-0 h-3 rounded-full bg-mi/60" style={{ left: x(a), width: `calc(${x(b)} - ${x(a)})` }} />)}
        <div className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: x(K) }} />
      </div>
      <p className="mt-1 text-[12px] text-ink-mute">
        Stable for {intervals.length ? intervals.map(([a, b]) => `${snap(a, range)} < K < ${b >= range[1] - 1e-9 ? `${fmt(range[1], 3)}+ (the slider's end)` : snap(b, range)}`).join(' or ') : 'no K in this range'} (green).
      </p>
    </div>
  );
}

function snap(v: number, range: [number, number]) {
  const span = range[1] - range[0];
  if (Math.abs(v) < 1e-5 * span) return '0';
  const r = Math.round(v * 1000) / 1000;
  return Math.abs(r - Math.round(r)) < 2e-3 ? String(Math.round(r)) : fmt(v, 4);
}

function RootsPlane({ roots: rs }: { roots: { re: number; im: number }[] }) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);
    const m = Math.max(1, ...rs.map((r) => Math.max(Math.abs(r.re), Math.abs(r.im)))) * 1.3;
    const sc = Math.min(w, h) / (2 * m);
    const X = (v: number) => w / 2 + v * sc, Y = (v: number) => h / 2 - v * sc;
    ctx.fillStyle = 'rgba(252,98,85,0.05)';
    ctx.fillRect(w / 2, 0, w / 2, h);
    const st = niceStep(m, 3);
    ctx.font = FONT.mono;
    ctx.fillStyle = COLORS.mute;
    ctx.strokeStyle = COLORS.grid;
    for (let v = -Math.floor(m / st) * st; v <= m; v += st) {
      ctx.beginPath(); ctx.moveTo(X(v), 0); ctx.lineTo(X(v), h); ctx.moveTo(0, Y(v)); ctx.lineTo(w, Y(v)); ctx.stroke();
    }
    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
    ctx.fillText(`±${fmt(st, 2)}`, 6, 12);
    for (const r of rs) {
      const px = X(r.re), py = Y(r.im), s = 5;
      ctx.save();
      ctx.shadowColor = COLORS.pole; ctx.shadowBlur = 8;
      ctx.strokeStyle = COLORS.pole; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(px - s, py - s); ctx.lineTo(px + s, py + s); ctx.moveTo(px + s, py - s); ctx.lineTo(px - s, py + s); ctx.stroke();
      ctx.restore();
    }
  };
  return (
    <>
      <Canvas canvasRef={cv} draw={draw} className="rounded-lg border border-white/[0.06]" style={{ height: 170 }} />
      <Redraw cv={cv} deps={[rs.map((r) => `${r.re},${r.im}`).join(';')]} />
    </>
  );
}
