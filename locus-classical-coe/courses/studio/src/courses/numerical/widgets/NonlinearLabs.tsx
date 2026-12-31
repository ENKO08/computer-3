// Lecture 2.2: systems of non-linear equations — fixed-point iteration (and its Gauss–Seidel variant)
// and Newton's method, drawn on the curves f₁ = 0 and f₂ = 0.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider } from '../../../kit/components/ui';
import { Plot, type Scales } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { SYSTEMS, fixedPoint, newtonSystem, type NLSystem } from '../engine/nonlinear';
import { MatrixView, VecView, Picker, Row, Sub, Note, fmt, MiniBtn, ACC, CY, AU, GR } from './common';

type Seg2 = [number, number, number, number];

/** Zero contour of f on a grid, by marching squares (segments in data coordinates). */
function contour(f: (x: number, y: number) => number, [x0, x1, y0, y1]: [number, number, number, number], nx = 90, ny = 70): Seg2[] {
  const out: Seg2[] = [];
  const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
  const v: number[][] = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => f(x0 + i * dx, y0 + j * dy)));
  const lerp = (a: number, b: number) => (a / (a - b));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], d = v[j + 1][i];
    const X = x0 + i * dx, Y = y0 + j * dy;
    const pts: [number, number][] = [];
    if ((a > 0) !== (b > 0)) pts.push([X + lerp(a, b) * dx, Y]);
    if ((b > 0) !== (c > 0)) pts.push([X + dx, Y + lerp(b, c) * dy]);
    if ((d > 0) !== (c > 0)) pts.push([X + lerp(d, c) * dx, Y + dy]);
    if ((a > 0) !== (d > 0)) pts.push([X, Y + lerp(a, d) * dy]);
    if (pts.length === 2) out.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
    if (pts.length === 4) { out.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]); out.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]); }
  }
  return out;
}

function CurvePlot({ sys, path, current }: { sys: NLSystem; path: number[][]; current?: number }) {
  const win = sys.win!;
  const c1 = useMemo(() => contour((x, y) => sys.F([x, y])[0], win), [sys, win]);
  const c2 = useMemo(() => contour((x, y) => sys.F([x, y])[1], win), [sys, win]);
  const inWin = (p: number[]) => p[0] >= win[0] && p[0] <= win[1] && p[1] >= win[2] && p[1] <= win[3];
  const shown = path.filter(inWin);
  const extra = (s: Scales) => (
    <g>
      {c1.map((g, i) => <line key={`a${i}`} x1={s.x(g[0])} y1={s.y(g[1])} x2={s.x(g[2])} y2={s.y(g[3])} stroke={CY} strokeWidth={1.8} />)}
      {c2.map((g, i) => <line key={`b${i}`} x1={s.x(g[0])} y1={s.y(g[1])} x2={s.x(g[2])} y2={s.y(g[3])} stroke={AU} strokeWidth={1.8} />)}
      {shown.length > 1 && <polyline points={shown.map((p) => `${s.x(p[0])},${s.y(p[1])}`).join(' ')} fill="none" stroke={ACC} strokeWidth={1.6} strokeDasharray="4 3" />}
      {shown.map((p, i) => <circle key={i} cx={s.x(p[0])} cy={s.y(p[1])} r={i === current ? 6 : 3.6} fill={i === 0 ? GR : ACC} stroke="#0E1117" strokeWidth={1.2} />)}
    </g>
  );
  return (
    <div>
      <Plot xr={[win[0], win[1]]} yr={[win[2], win[3]]} h={270} xl={sys.vars[0].replace('_', '')} yl={sys.vars[1].replace('_', '')} extra={extra} />
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-dim">
        <span><span style={{ color: CY }}>━</span> <Inline text={`$${sys.tex[0]} = 0$`} /></span>
        <span><span style={{ color: AU }}>━</span> <Inline text={`$${sys.tex[1]} = 0$`} /></span>
        <span><span style={{ color: GR }}>●</span> start · <span style={{ color: ACC }}>●</span> iterates</span>
      </div>
    </div>
  );
}

// ================================================================================================ fixed point

export function FixedPointLab({ arg }: { arg: string }) {
  const ids = ['ex1', 'ex3', 'ex4', 'bf3'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'ex1');
  const [gs, setGs] = useState<'j' | 'gs'>('j');
  const [iters, setIters] = useState(6);
  const sys = SYSTEMS[id];
  const rows = useMemo(() => fixedPoint(sys, sys.start, 30, gs === 'gs'), [sys, gs]);
  const other = useMemo(() => fixedPoint(sys, sys.start, 60, gs !== 'gs'), [sys, gs]);
  const reach = (r: { diff: number }[]) => { const k = r.findIndex((x) => x.diff < 1e-5); return k < 0 ? null : k + 1; };
  const shown = rows.slice(0, iters);
  const path = [sys.start, ...shown.map((r) => r.g)];

  return (
    <Panel
      title="Fixed-point iteration for a system: x = G(x)"
      sub="Solve each equation for one unknown, then substitute the latest values again and again."
      right={<><Picker value={id} onChange={(v) => { setId(v); setIters(6); }} options={ids.map((v) => ({ v, label: SYSTEMS[v].label }))} />
        <Seg size="sm" value={gs} onChange={setGs} options={[{ v: 'j', label: 'functional' }, { v: 'gs', label: 'Gauss–Seidel' }]} /></>}
      foot="It converges when G maps a box into itself and every partial derivative ∂gᵢ/∂xⱼ stays below K/n with K < 1. The Gauss–Seidel variant, which uses each new component at once, usually gets there in fewer iterations."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0">
          <Sub>The fixed-point form</Sub>
          <div className="flex flex-col gap-1.5 overflow-x-auto py-1 text-[13px]">{sys.Gtex!.map((t, i) => <Tex key={i}>{t}</Tex>)}</div>
          <Row className="mt-2"><div className="w-72"><Slider value={iters} min={1} max={20} step={1} onChange={(v) => setIters(Math.round(v))} label="iterations" display={String(iters)} /></div></Row>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5">{gs === 'gs' ? 'Gauss–Seidel' : 'Functional'}: {reach(rows) ? `${reach(rows)} iterations to 10⁻⁵` : 'not within 30'}</div>
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5 text-ink-dim">{gs === 'gs' ? 'Functional' : 'Gauss–Seidel'}: {reach(other) ? `${reach(other)} iterations` : 'not within 60'}</div>
          </div>
        </div>
        <div className="min-w-0">
          {sys.win ? <CurvePlot sys={sys} path={path} current={path.length - 1} /> : <Note tone="cy">{`Three unknowns, so there is no picture; the table shows the iterates closing in on the exact root $(0.5, 0, -\\pi/6) \\approx (0.5, 0, -0.5235988)$.`}</Note>}
        </div>
      </div>
      <div className="mt-3 overflow-x-auto rounded-lg border border-white/[0.07]">
        <table className="w-full min-w-[26rem] text-right font-mono text-[12px]">
          <thead><tr className="border-b border-white/[0.07] text-ink-mute"><th className="px-2 py-1.5 text-left font-normal">k</th>{sys.vars.map((v) => <th key={v} className="px-2 py-1.5 font-normal"><Inline text={`$${v}^{(k)}$`} /></th>)}<th className="px-2 py-1.5 font-normal"><Inline text="$\|x^{(k)}-x^{(k-1)}\|_\infty$" /></th></tr></thead>
          <tbody>
            <tr className="border-b border-white/[0.04]"><td className="px-2 py-1 text-left text-ink-mute">0</td>{sys.start.map((v, i) => <td key={i} className="px-2 py-1 text-ink">{fmt(v, 8)}</td>)}<td className="px-2 py-1 text-ink-mute">—</td></tr>
            {shown.map((r, k) => (
              <tr key={k} className="border-b border-white/[0.04]">
                <td className="px-2 py-1 text-left text-ink-mute">{k + 1}</td>
                {r.g.map((v, i) => <td key={i} className="px-2 py-1 text-ink">{fmt(v, 8)}</td>)}
                <td className={`px-2 py-1 ${r.diff < 1e-5 ? 'text-mi' : 'text-ink-dim'}`}>{fmt(r.diff, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {id === 'ex4' && <div className="mt-3"><Note tone="au">{`Functional iteration crawls here: at the root (1, −1) the Jacobian of G has an eigenvalue 1, so the error barely shrinks. The root is a double root (add the equations: y = −x, then (x − 1)² = 0), so even Newton's method only halves the error each step.`}</Note></div>}
    </Panel>
  );
}

// ================================================================================================ Newton

const NEWTON_CASES: Record<string, { sys: string; start: number[]; label: string }> = {
  ex5: { sys: 'ex5', start: [2, 0.25], label: 'Exercise 5 · start (2, 1/4)' },
  ex6a: { sys: 'ex6', start: [-0.6, 3.7], label: 'Exercise 6(a) · start (−0.6, 3.7)' },
  ex6b: { sys: 'ex6', start: [1.9, 0.4], label: 'Exercise 6(b) · start (1.9, 0.4)' },
  ex7: { sys: 'ex7', start: [0.6, 0.25], label: 'Exercise 7 · start (0.6, 0.25)' },
  ex7m: { sys: 'ex7', start: [0.3, 0.1], label: 'Exercise 7 · start (0.3, 0.1)' },
  ex4: { sys: 'ex4', start: [0, 0], label: 'Exercise 4 · start (0, 0)' },
  ex1: { sys: 'ex1', start: [0, 0], label: 'Exercise 1 · start (0, 0)' },
  bf3: { sys: 'bf3', start: [0.1, 0.1, -0.1], label: 'Example 1 · three unknowns' },
};

export function NewtonLab({ arg }: { arg: string }) {
  const [id, setId] = useState(NEWTON_CASES[arg] ? arg : 'ex5');
  const [frozen, setFrozen] = useState(false);
  const C = NEWTON_CASES[id];
  const sys = SYSTEMS[C.sys];
  const rows = useMemo(() => newtonSystem(sys, C.start, 8, frozen), [sys, C, frozen]);
  const s = useSteps(rows.length, { resetKey: `${id}|${frozen}`, interval: 1500 });
  const r = rows[s.i];
  const path = [C.start, ...rows.slice(0, s.i + 1).map((x) => x.next ?? x.x)];
  const n = sys.vars.length;
  const xs = sys.vars;

  return (
    <Panel
      title="Newton's method for a system: linearise, solve, repeat"
      sub="At each step solve J(x) h = −F(x) for the correction h, then x ← x + h. Near a root the number of correct digits roughly doubles each step."
      right={<><Picker value={id} onChange={setId} options={Object.entries(NEWTON_CASES).map(([v, c]) => ({ v, label: c.label }))} /><MiniBtn on={frozen} onClick={() => setFrozen(!frozen)} title="Keep the first Jacobian for every step">{frozen ? 'Modified (J frozen)' : 'Full Newton'}</MiniBtn></>}
      foot="The Jacobian J holds every partial derivative ∂fᵢ/∂xⱼ. Freezing it (the modified Newton method of Exercise 7) saves work per step but loses the fast, quadratic convergence."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-1 overflow-x-auto text-[13px]">{sys.tex.map((t, i) => <Tex key={i}>{`f_${i + 1} = ${t} = 0`}</Tex>)}</div>
          <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
            <VecView label={<Inline text={`$x^{(${r.k})}$ =`} />} v={r.x} sig={7} />
            <MatrixView label="J =" A={r.J} sig={5} dimZero={false} size={n > 2 ? 'sm' : 'md'} />
            <VecView label="F =" v={r.F} sig={5} tone="au" />
          </div>
          <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
            {r.h && <VecView label="h =" v={r.h} sig={5} tone="ac" />}
            {r.next && <VecView label={<Inline text={`$x^{(${r.k + 1})}$ =`} />} v={r.next} sig={8} tone="mi" />}
          </div>
          <StepBar s={s} />
          <Narration tone={r.h ? 'ac' : 'co'}>
            <Inline text={r.h ? `Step ${r.k + 1}: solve $J h = -F$ at $x^{(${r.k})}$, giving $h = (${r.h.map((v) => fmt(v, 5)).join(', ')})$ and $x^{(${r.k + 1})} = (${r.next!.map((v) => fmt(v, 7)).join(', ')})$, a change of $\\|h\\|_\\infty = ${fmt(r.diff!, 3)}$.` : 'The Jacobian is singular here: Newton cannot take a step.'} />
          </Narration>
        </div>
        <div className="min-w-0">
          {sys.win ? <CurvePlot sys={sys} path={path} current={path.length - 1} /> : (
            <div className="overflow-x-auto rounded-lg border border-white/[0.07]">
              <table className="w-full text-right font-mono text-[12px]">
                <thead><tr className="border-b border-white/[0.07] text-ink-mute"><th className="px-2 py-1.5 text-left font-normal">k</th>{xs.map((v) => <th key={v} className="px-2 py-1.5 font-normal"><Inline text={`$${v}$`} /></th>)}<th className="px-2 py-1.5 font-normal">‖h‖∞</th></tr></thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.k} className={`border-b border-white/[0.04] ${x.k === s.i ? 'bg-accent/[0.08]' : ''}`}>
                      <td className="px-2 py-1 text-left text-ink-mute">{x.k + 1}</td>
                      {(x.next ?? x.x).map((v, i) => <td key={i} className="px-2 py-1 text-ink">{fmt(v, 8)}</td>)}
                      <td className="px-2 py-1 text-ink-dim">{x.diff === null ? '—' : fmt(x.diff, 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {id === 'ex5' && <div className="mt-3"><Note tone="au">{`The notes' second step uses $f_2 = -1.70312$ at (1.90625, 0.3125); the correct value is $1.90625^2 + 4(0.3125)^2 - 4 = 0.02441$. With it, $x^{(2)} = (1.90069, 0.31121)$, already within $10^{-4}$ of the root.`}</Note></div>}
      {id === 'ex4' && <div className="mt-3"><Note tone="au">{`Here Newton only halves the error each step: (0.5, −0.5), (0.75, −0.75), (0.875, −0.875), … The root (1, −1) is a double root and $\\det J(1,-1) = 0$, so the quadratic convergence is lost.`}</Note></div>}
      {id === 'ex7' && frozen && <div className="mt-3"><Note tone="cy">{`Frozen at (0.6, 0.25), the Jacobian is a poor match near the root, so the error only halves each step. Exercise 7 freezes it at the closer start (0.3, 0.1): choose that case to compare.`}</Note></div>}
      {id === 'ex7m' && <div className="mt-3"><Note tone="cy">{frozen ? `Modified Newton, as in Exercise 7: the Jacobian is evaluated once at (0.3, 0.1) and kept. The error falls by a factor of about 0.17 per step: linear convergence.` : `Full Newton from (0.3, 0.1). Switch on the frozen Jacobian to run the modified method that Exercise 7 asks for.`}</Note></div>}
    </Panel>
  );
}
