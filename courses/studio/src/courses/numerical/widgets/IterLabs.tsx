// Lecture 2.1: Jacobi, Gauss–Seidel and SOR — iterates, errors, diagonal dominance, iteration
// matrices and the spectral radius.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider } from '../../../kit/components/ui';
import { Plot, type Pt } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { iterate, iterationMatrix, spectralRadius, diagDominance, sweepsToConverge, type Method } from '../engine/iterate';
import { SYS, pick } from '../engine/examples';
import { MatrixView, VecView, Picker, Row, Sub, Note, fmt, IterTable, ACC, CY, AU } from './common';

const START: Record<string, number[]> = { rocket: [1, 2, 5], dd: [1, 0, 1], ddswap: [1, 0, 1], five: [0, 0, 0], two: [1, 1], lu4: [0, 0, 0, 0] };
const NAMES = ['x_1', 'x_2', 'x_3', 'x_4'];

/** TeX for x_i = (b_i − Σ a_ij x_j)/a_ii with the iteration superscripts the method uses. */
function updateTex(A: number[][], b: number[], i: number, method: Method): string {
  const terms = A[i].map((a, j) => {
    if (j === i || a === 0) return '';
    const sup = method === 'jacobi' || j > i ? '(k-1)' : '(k)';
    const sign = a > 0 ? '-' : '+';
    const mag = Math.abs(a) === 1 ? '' : fmt(Math.abs(a), 5);
    return `${sign}${mag}x_{${j + 1}}^{${sup}}`;
  }).join('');
  const core = `\\dfrac{${fmt(b[i], 6)}${terms}}{${fmt(A[i][i], 5)}}`;
  return method === 'sor' ? `x_{${i + 1}}^{(k)}=\\omega\\,${core}+(1-\\omega)\\,x_{${i + 1}}^{(k-1)}` : `x_{${i + 1}}^{(k)}=${core}`;
}

/** The largest error per sweep on a log scale. */
function ErrPlot({ series }: { series: { rows: { k: number; maxErr: number }[]; color: string; label: string }[] }) {
  const pts = (rows: { k: number; maxErr: number }[]): Pt[] => rows.filter((r) => r.k > 0 && Number.isFinite(r.maxErr) && r.maxErr > 0).map((r) => [r.k, Math.log10(r.maxErr)]);
  const all = series.flatMap((s) => pts(s.rows));
  const kmax = Math.max(4, ...series.map((s) => s.rows.length - 1));
  const lo = Math.min(-3, Math.floor(Math.min(...all.map((p) => p[1]), 0)));
  const hi = Math.max(3, Math.ceil(Math.max(...all.map((p) => p[1]), 2)));
  const yt = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => (hi - lo > 8 ? v % 2 === 0 : true)).map((v) => ({ v, label: v >= 0 ? `${10 ** v} %` : `${(10 ** v).toFixed(-v)} %` }));
  return (
    <Plot xr={[0, kmax]} yr={[lo, hi]} h={210} xl="iteration k" yl="largest error" yticks={yt} xstep={kmax > 12 ? 5 : 1}
      series={series.map((s) => ({ pts: pts(s.rows), color: s.color, width: 2.2, label: s.label }))}
      dots={series.flatMap((s) => pts(s.rows).map(([x, y]) => ({ x, y, color: s.color, r: 2.6 })))}
      hlines={[{ v: 2, color: 'rgba(255,255,255,0.25)', dash: '4 4', label: '100 %' }]}
    />
  );
}

// ================================================================================================ Jacobi

export function JacobiLab({ arg }: { arg: string }) {
  const ids = ['dd', 'five', 'two', 'rocket'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'dd');
  const [iters, setIters] = useState(id === 'rocket' ? 2 : 8);
  const sys = SYS[id];
  const rows = useMemo(() => iterate(sys.A, sys.b, START[id], 'jacobi', { maxIter: 25 }), [sys, id]);
  const { T, c } = useMemo(() => iterationMatrix(sys.A, sys.b, 'jacobi'), [sys]);
  const rho = spectralRadius(T);
  const n = sys.A.length;

  return (
    <Panel
      title="Jacobi iteration: every unknown from the previous sweep"
      sub="Rewrite equation i for xᵢ, guess a starting vector, and keep substituting the last sweep's values."
      right={<Picker value={id} onChange={(v) => { setId(v); setIters(v === 'rocket' ? 2 : 8); }} options={pick(ids)} />}
      foot="Stop when every absolute relative approximate error |(new − old)/new| × 100 % is below your tolerance. The iterates converge for every starting guess exactly when the spectral radius of T_J is below 1."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Sub>The update rules</Sub>
          <div className="flex flex-col gap-1.5 overflow-x-auto py-1 text-[13px]">
            {sys.A.map((_, i) => <Tex key={i}>{updateTex(sys.A, sys.b, i, 'jacobi')}</Tex>)}
          </div>
          <Row className="mt-3"><div className="w-72"><Slider value={iters} min={1} max={Math.min(20, rows.length - 1)} step={1} onChange={(v) => setIters(Math.round(v))} label="sweeps shown" display={String(iters)} /></div></Row>
        </div>
        <div className="min-w-0"><ErrPlot series={[{ rows: rows.slice(0, iters + 1), color: ACC, label: 'Jacobi' }]} /></div>
      </div>
      <div className="mt-3"><IterTable rows={rows} names={NAMES.slice(0, n)} upto={iters} highlight={iters} /></div>
      <div className="mt-3 flex flex-wrap items-center gap-3 overflow-x-auto rounded-lg border border-white/[0.07] bg-bg/50 p-3">
        <MatrixView label={<Inline text="$T_J = -D^{-1}(L+U)$ =" />} A={T} sig={4} dimZero={false} size="sm" />
        <VecView label={<Inline text="$c_J = D^{-1}b$ =" />} v={c} />
        <div className={`font-mono text-[13px] ${rho < 1 ? 'text-mi' : 'text-co'}`}>ρ(T<sub>J</sub>) = {fmt(rho, 4)} {rho < 1 ? '< 1: converges' : '> 1: diverges'}</div>
      </div>
      {id === 'rocket' && <div className="mt-3"><Note tone="co">{`The rocket matrix is far from diagonally dominant (|8| is much less than |64| + |1|), and the iterates blow up. This is Example 1 of the notes, where the errors after two sweeps are 227 %, 164 % and 127 %.`}</Note></div>}
    </Panel>
  );
}

// ================================================================================================ Gauss–Seidel

export function SeidelLab({ arg }: { arg: string }) {
  const ids = ['dd', 'ddswap', 'five', 'two', 'rocket'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'dd');
  const [tol, setTol] = useState('0.05');
  const sys = SYS[id];
  const tolV = Number(tol);
  const J = useMemo(() => iterate(sys.A, sys.b, START[id], 'jacobi', { maxIter: 30 }), [sys, id]);
  const G = useMemo(() => iterate(sys.A, sys.b, START[id], 'gs', { maxIter: 30 }), [sys, id]);
  const kJ = sweepsToConverge(sys.A, sys.b, START[id], 'jacobi', tolV);
  const kG = sweepsToConverge(sys.A, sys.b, START[id], 'gs', tolV);
  const rJ = spectralRadius(iterationMatrix(sys.A, sys.b, 'jacobi').T);
  const rG = spectralRadius(iterationMatrix(sys.A, sys.b, 'gs').T);
  const dd = diagDominance(sys.A);
  const n = sys.A.length;
  const shown = Math.min(8, G.length - 1);

  return (
    <Panel
      title="Gauss–Seidel: use each new value at once"
      sub="Same rewriting as Jacobi, but xᵢ⁽ᵏ⁾ uses the x₁⁽ᵏ⁾ … xᵢ₋₁⁽ᵏ⁾ already found in this sweep."
      right={<><Picker value={id} onChange={setId} options={pick(ids)} /><Seg size="sm" value={tol} onChange={setTol} options={['5', '0.5', '0.05'].map((v) => ({ v, label: `${v} %` }))} /></>}
      foot="A diagonally dominant matrix guarantees convergence. Without it, the method may or may not converge — and reordering the equations can make the difference, as Examples 2 and 3 show with the same three equations."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Sub>The Gauss–Seidel update rules</Sub>
          <div className="flex flex-col gap-1.5 overflow-x-auto py-1 text-[13px]">
            {sys.A.map((_, i) => <Tex key={i}>{updateTex(sys.A, sys.b, i, 'gs')}</Tex>)}
          </div>
          <Sub>Diagonal dominance, row by row</Sub>
          <div className="flex flex-col gap-1 font-mono text-[12px]">
            {dd.rows.map((r) => (
              <span key={r.i} className={r.strict ? 'text-mi' : r.ok ? 'text-au' : 'text-co'}>
                row {r.i + 1}: |{fmt(sys.A[r.i][r.i], 5)}| = {fmt(r.diag, 5)} {r.strict ? '>' : r.ok ? '=' : '<'} {fmt(r.off, 5)} = sum of the others
              </span>
            ))}
            <span className={`mt-1 font-sans text-[12.5px] ${dd.dominant ? 'text-mi' : 'text-co'}`}>{dd.dominant ? 'Diagonally dominant: Gauss–Seidel is sure to converge.' : 'Not diagonally dominant: no guarantee either way.'}</span>
          </div>
        </div>
        <div className="min-w-0">
          <ErrPlot series={[{ rows: J, color: CY, label: 'Jacobi' }, { rows: G, color: ACC, label: 'Gauss–Seidel' }]} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5 text-[12px]"><span className="text-cy">Jacobi</span>: {kJ ? `${kJ} sweeps to ${tol} %` : 'does not converge'} · ρ = {fmt(rJ, 3)}</div>
            <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5 text-[12px]"><span className="text-accent">Gauss–Seidel</span>: {kG ? `${kG} sweeps to ${tol} %` : 'does not converge'} · ρ = {fmt(rG, 3)}</div>
          </div>
        </div>
      </div>
      <div className="mt-3"><IterTable rows={G} names={NAMES.slice(0, n)} upto={shown} /></div>
      {id === 'dd' && <div className="mt-3"><Note tone="au">{`Sweep 2 has a larger error (240.6 %) than sweep 1 (100 %) — yet the method converges. One bigger error is not divergence; watch the trend.`}</Note></div>}
      {id === 'ddswap' && <div className="mt-3"><Note tone="co">{`Same equations as Example 2, with rows 1 and 3 swapped: now |3| < |7| + |13| and the iterates explode. Swap them back and it converges.`}</Note></div>}
    </Panel>
  );
}

// ================================================================================================ SOR

export function SORLab({ arg }: { arg: string }) {
  const ids = ['two', 'five', 'dd'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'two');
  const [w, setW] = useState(1.2);
  const sys = SYS[id];
  const rows = useMemo(() => iterate(sys.A, sys.b, START[id], 'sor', { maxIter: 20, omega: w }), [sys, id, w]);
  const grid = useMemo(() => Array.from({ length: 38 }, (_, i) => 0.05 + i * 0.05), []);
  const sweeps = useMemo(() => grid.map((om) => [om, sweepsToConverge(sys.A, sys.b, START[id], 'sor', 0.001, om, 300)] as [number, number | null]), [sys, id, grid]);
  const rhos = useMemo(() => grid.map((om) => [om, spectralRadius(iterationMatrix(sys.A, sys.b, 'sor', om).T)] as Pt), [sys, grid]);
  const best = rhos.reduce((m, p) => (p[1] < m[1] ? p : m), rhos[0]);
  const rhoNow = spectralRadius(iterationMatrix(sys.A, sys.b, 'sor', w).T);
  const n = sys.A.length;
  const maxSweeps = Math.max(10, ...sweeps.map(([, k]) => k ?? 0));

  return (
    <Panel
      title="Successive over-relaxation: push each Gauss–Seidel step further"
      sub="xᵢ⁽ᵏ⁾ = ω·(Gauss–Seidel value) + (1 − ω)·xᵢ⁽ᵏ⁻¹⁾. ω = 1 is Gauss–Seidel; 0 < ω < 1 under-relaxes, 1 < ω < 2 over-relaxes."
      right={<Picker value={id} onChange={setId} options={pick(ids)} />}
      foot="The right ω can cut the number of sweeps a lot; the wrong one slows things down or diverges. Convergence needs 0 < ω < 2, and the speed is set by the spectral radius of T_SOR."
    >
      <Row className="mb-3"><div className="w-80"><Slider value={w} min={0.05} max={1.95} step={0.05} onChange={(v) => setW(Math.round(v * 20) / 20)} label="ω" display={fmt(w, 3)} /></div>
        <span className={`font-mono text-[12.5px] ${rhoNow < 1 ? 'text-mi' : 'text-co'}`}>ρ(T_SOR) = {fmt(rhoNow, 4)}</span>
        <span className="text-[12px] text-ink-mute">best ω ≈ {fmt(best[0], 3)} (ρ = {fmt(best[1], 3)})</span>
      </Row>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Sub>Spectral radius of the SOR matrix against ω</Sub>
          <Plot xr={[0, 2]} yr={[0, Math.max(1.2, Math.min(3, Math.max(...rhos.map((p) => p[1]))))]} h={200} xl="ω" xstep={0.25}
            series={[{ pts: rhos, color: ACC, width: 2.2 }]} hlines={[{ v: 1, color: 'rgba(252,98,85,0.6)', dash: '4 4', label: 'ρ = 1' }]}
            vlines={[{ v: w, color: AU, label: `ω = ${fmt(w, 3)}` }]} />
        </div>
        <div className="min-w-0">
          <Sub>Sweeps to reach a 0.001 % error</Sub>
          <Plot xr={[0, 2]} yr={[0, maxSweeps * 1.1]} h={200} xl="ω" xstep={0.25}
            bars={sweeps.filter(([, k]) => k !== null).map(([om, k]) => ({ x: om, y: k as number, w: 0.04, color: Math.abs(om - w) < 0.026 ? AU : CY, opacity: 0.85 }))} />
        </div>
      </div>
      <div className="mt-3"><IterTable rows={rows} names={NAMES.slice(0, n)} upto={Math.min(6, rows.length - 1)} /></div>
      {id === 'two' && <div className="mt-2 text-[12px] text-ink-dim"><Inline text="With $\omega = 1.2$ from $x^{(0)} = (1, 1)$: $x^{(1)} = (-0.5, 2.8)$ and $x^{(2)} = (-1.28, 3.376)$, as in the notes. The exact solution is $(-1.5, 3.5)$." /></div>}
    </Panel>
  );
}
