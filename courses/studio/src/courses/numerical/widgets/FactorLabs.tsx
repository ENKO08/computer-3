// Lectures 1.3–1.4: LU decomposition and its two triangular solves, inverses column by column,
// elimination as matrices (P, M, Q), Cholesky row by row, and tridiagonal LU.
import { ReactNode, useMemo, useState } from 'react';
import { Panel, Seg, Slider } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Inline } from '../../../kit/components/Rich';
import { luDoolittle, inverseLU, matrixForm, cholesky, tridiagSolve, tridiagToMat, matMul, transpose, forwardSub, backSub, cost, eye, type Mat } from '../engine/linalg';
import { SYS, pick } from '../engine/examples';
import { MatrixView, VecView, Picker, Row, Sub, Note, fmt, type Tone } from './common';

const Bar = ({ label, v, max, tone }: { label: ReactNode; v: number; max: number; tone: string }) => (
  <div className="grid grid-cols-[8.5rem_minmax(0,1fr)_5.5rem] items-center gap-2 text-[12px]">
    <span className="text-ink-dim">{label}</span>
    <div className="h-3 rounded bg-ink/[0.05]"><div className="h-3 rounded" style={{ width: `${Math.max(0.6, (100 * v) / max)}%`, background: tone }} /></div>
    <span className="text-right font-mono text-ink">{fmt(v, 3)}</span>
  </div>
);

// ================================================================================================ LU

interface LUStep { phase: 'decomp' | 'z' | 'x'; L: Mat; U: Mat; z: (number | null)[]; x: (number | null)[]; note: string; row?: number; k?: number }

export function LULab({ arg }: { arg: string }) {
  const ids = ['rocket', 'mrhs', 'lu4', 'five'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'rocket');
  const [n, setN] = useState(20);
  const sys = SYS[id];
  const steps = useMemo<LUStep[]>(() => {
    const lu = luDoolittle(sys.A);
    const N = sys.A.length;
    const out: LUStep[] = [];
    const blank = new Array<number | null>(N).fill(null);
    lu.history.forEach((h, idx) => out.push({
      phase: 'decomp', L: h.L, U: h.A, z: blank, x: blank, k: h.k,
      note: idx === 0 ? 'Start with L = I and U = A. Forward elimination will fill both.' : `Step ${h.k + 1} of forward elimination: the multipliers ${h.L.slice(h.k + 1).map((r, i) => `$\\ell_{${h.k + i + 2}${h.k + 1}} = ${fmt(r[h.k], 5)}$`).join(', ')} go into L, below the diagonal.`,
    }));
    if (!lu.ok) return out;
    const z = forwardSub(lu.L, sys.b);
    const x = backSub(lu.U, z);
    for (let i = 0; i < N; i++) out.push({ phase: 'z', L: lu.L, U: lu.U, z: z.map((v, j) => (j <= i ? v : null)), x: blank, row: i, note: `Forward substitution: $z_{${i + 1}} = b_{${i + 1}}${i ? ' - \\sum_{j<' + (i + 1) + '}\\ell_{' + (i + 1) + 'j}z_j' : ''} = ${fmt(z[i], 6)}$.` });
    for (let i = N - 1; i >= 0; i--) out.push({ phase: 'x', L: lu.L, U: lu.U, z, x: x.map((v, j) => (j >= i ? v : null)), row: i, note: `Back substitution with U: $x_{${i + 1}} = ${fmt(x[i], 6)}$.` });
    return out;
  }, [sys]);
  const s = useSteps(steps.length, { resetKey: id, interval: 1300 });
  const st = steps[s.i];
  const rowT = (i: number): Tone => (st.phase !== 'decomp' && st.row === i ? (st.phase === 'z' ? 'au' : 'mi') : undefined);
  const lTone = (i: number, j: number): Tone => (st.phase === 'decomp' && st.k !== undefined && st.k >= 0 && j === st.k && i > j ? 'ac' : st.phase === 'z' && st.row === i ? 'au' : undefined);
  const uTone = (i: number, j: number): Tone => (st.phase === 'decomp' && st.k !== undefined && i > (st.k ?? -1) && j >= (st.k ?? 0) ? 'cy' : st.phase === 'x' && st.row === i ? 'mi' : undefined);

  return (
    <Panel
      title="LU decomposition: eliminate once, solve as often as you like"
      sub="U is what forward elimination leaves; L keeps the multipliers. Then Lz = b (forward) and Ux = z (back)."
      right={<Picker value={id} onChange={setId} options={pick(ids)} />}
      foot="Decomposing costs about n³/3 operations, but it is done once. Each new right-hand side then costs only two triangular solves, about n² operations — that is why LU wins when the same A meets many b's, as in finding an inverse."
    >
      <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
        <MatrixView label="L =" A={st.L} cellTone={lTone} sig={5} dimZero={false} />
        <MatrixView label="U =" A={st.U} cellTone={uTone} rowTone={rowT} sig={5} />
        {st.phase !== 'decomp' && <VecView label="z =" v={st.z} tone="au" />}
        {st.phase === 'x' && <VecView label="x =" v={st.x} tone="mi" />}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <StepBar s={s} />
        <Narration tone={st.phase === 'x' ? 'mi' : st.phase === 'z' ? 'au' : 'ac'}><Inline text={st.note} /></Narration>
      </div>
      <div className="mt-4 rounded-lg border border-ink/[0.07] bg-bg/50 p-3">
        <Row className="mb-2"><Sub>Operation counts (leading terms, Lecture 1.3)</Sub><div className="w-64"><Slider value={n} min={2} max={200} step={1} onChange={(v) => setN(Math.round(v))} label="n" display={`n = ${n}`} /></div></Row>
        <div className="flex flex-col gap-1.5">
          <Bar label="Gauss, one system" v={cost.gaussSolve(n)} max={cost.gaussInverse(n)} tone="rgb(var(--t-blue))" />
          <Bar label="LU, one system" v={cost.luSolve(n)} max={cost.gaussInverse(n)} tone="rgb(var(--t-deep))" />
          <Bar label="Gauss, inverse" v={cost.gaussInverse(n)} max={cost.gaussInverse(n)} tone="rgb(var(--t-blue))" />
          <Bar label="LU, inverse" v={cost.luInverse(n)} max={cost.gaussInverse(n)} tone="rgb(var(--t-deep))" />
        </div>
        <div className="mt-2 text-[12px] text-ink-dim"><Inline text={`For the inverse, Gauss needs $n^4/3 + n^3/2$ and LU needs $4n^3/3$: at $n = ${n}$ LU is about ${fmt(cost.gaussInverse(n) / cost.luInverse(n), 3)} times faster.`} /></div>
      </div>
    </Panel>
  );
}

// ================================================================================================ inverse and matrix form

export function InverseLab({ arg }: { arg: string }) {
  return arg === 'matrices' ? <MatrixFormLab /> : <InverseColumns />;
}

function InverseColumns() {
  const ids = ['rocket', 'inv3', 'mrhs'];
  const [id, setId] = useState('rocket');
  const A = SYS[id].A;
  const inv = useMemo(() => inverseLU(A), [A]);
  const N = A.length;
  const s = useSteps(N * 2 + 1, { resetKey: id, interval: 1500 });
  if (!inv) return <Panel title="Inverse by LU" sub="This matrix cannot be decomposed without row switches."><Note tone="co">A zero pivot appears: switch rows first.</Note></Panel>;
  const col = Math.min(N - 1, Math.floor(s.i / 2));
  const half = s.i % 2; // 0: z found, 1: x found
  const finished = s.i === N * 2;
  const filled = inv.inv.map((row) => row.map((v, j) => (finished || j < col || (j === col && half === 1) ? v : NaN)));
  const check = matMul(A, inv.inv);

  return (
    <Panel
      title="The inverse, one column at a time"
      sub="Column j of A⁻¹ solves A x = e_j. Decompose A = LU once, then do Lz = e_j and Ux = z for each column."
      right={<Picker value={id} onChange={setId} options={pick(ids)} />}
      foot="All n columns reuse the same L and U, so the expensive decomposition is paid once: about 4n³/3 operations in total."
    >
      <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
        <MatrixView label="L =" A={inv.L} sig={4} dimZero={false} />
        <MatrixView label="U =" A={inv.U} sig={4} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 overflow-x-auto py-1">
        {!finished && <VecView label={<Inline text={`$e_{${col + 1}}$ =`} />} v={inv.cols[col].e} />}
        {!finished && <VecView label="z =" v={inv.cols[col].z} tone="au" />}
        {!finished && half === 1 && <VecView label={<Inline text={`column ${col + 1} =`} />} v={inv.cols[col].x} tone="mi" />}
        <MatrixView label={<Inline text="$A^{-1}$ =" />} A={filled.map((r) => r.map((v) => (Number.isNaN(v) ? 0 : v)))} cellTone={(i, j) => (Number.isNaN(filled[i][j]) ? 'mute' : j === col && !finished ? 'mi' : undefined)} sig={4} dimZero={false} />
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <StepBar s={s} />
        <Narration tone={finished ? 'mi' : 'ac'}>
          <Inline text={finished ? `All ${N} columns found. Check: $AA^{-1}$ has diagonal ${check.map((r, i) => fmt(r[i], 4)).join(', ')} and largest off-diagonal entry ${fmt(Math.max(...check.flatMap((r, i) => r.filter((_, j) => j !== i).map(Math.abs))), 2)} — the identity, up to round-off.` : half === 0 ? `Column ${col + 1}: forward substitution on $Lz = e_{${col + 1}}$ gives z = (${inv.cols[col].z.map((v) => fmt(v, 4)).join(', ')}).` : `Back substitution on $Ux = z$ gives column ${col + 1} of the inverse: (${inv.cols[col].x.map((v) => fmt(v, 4)).join(', ')}).`} />
        </Narration>
      </div>
    </Panel>
  );
}

function MatrixFormLab() {
  const ids = ['lu3', 'mrhs'];
  const [id, setId] = useState('lu3');
  const [mode, setMode] = useState<'partial' | 'complete'>('partial');
  const sys = SYS[id];
  const mf = useMemo(() => matrixForm(sys.A, sys.b, mode), [sys, mode]);
  const s = useSteps(mf.steps.length * 2 + 1, { resetKey: `${id}|${mode}`, interval: 1600 });
  const k = Math.min(mf.steps.length - 1, Math.floor(s.i / 2));
  const st = mf.steps[k];
  const end = s.i === mf.steps.length * 2;
  const phase = s.i % 2; // 0: pivot (P, Q), 1: eliminate (M)

  return (
    <Panel
      title="Elimination as matrices: A⁽ᵏ⁾ = M_k P_k A⁽ᵏ⁻¹⁾ Q_k"
      sub="P_k switches rows, Q_k switches columns (complete pivoting only), and M_k holds minus the multipliers."
      right={<><Picker value={id} onChange={setId} options={pick(ids)} /><Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'partial', label: 'partial' }, { v: 'complete', label: 'complete' }]} /></>}
      foot="Complete pivoting also swaps columns, which reorders the unknowns: solve Uy = b̄, then put y back in the original order. The determinant picks up a factor −1 for every row switch r and every column switch s."
    >
      {!end ? (
        <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
          <MatrixView label={<Inline text={`$P_{${k + 1}}$ =`} />} A={st.P} sig={2} dimZero={false} cellTone={(i, j) => (st.P[i][j] === 1 && i !== j ? 'au' : undefined)} />
          {st.Q && <MatrixView label={<Inline text={`$Q_{${k + 1}}$ =`} />} A={st.Q} sig={2} dimZero={false} cellTone={(i, j) => (st.Q![i][j] === 1 && i !== j ? 'au' : undefined)} />}
          {phase === 1 && <MatrixView label={<Inline text={`$M_{${k + 1}}$ =`} />} A={st.M} sig={4} dimZero={false} cellTone={(i, j) => (j === k && i > k ? 'ac' : undefined)} />}
          <MatrixView label={phase === 0 ? 'after the switch:' : <Inline text={`$A^{(${k + 1})}$ =`} />} A={phase === 0 ? st.pivoted : st.after} b={phase === 0 ? undefined : st.bAfter} sig={4} cellTone={(i, j) => (phase === 0 && i === k && j === k ? 'cy' : undefined)} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
          <MatrixView label="U =" A={mf.U} b={mf.bBar} sig={4} />
          <VecView label={mode === 'complete' ? 'y =' : 'x ='} v={mf.y} tone="mi" />
          {mode === 'complete' && <VecView label="x =" v={mf.x} tone="mi" />}
        </div>
      )}
      <div className="mt-3 flex flex-col gap-3">
        <StepBar s={s} />
        <Narration tone={end ? 'mi' : phase === 0 ? 'au' : 'ac'}>
          <Inline text={end
            ? `Back substitution gives ${mode === 'complete' ? `y = (${mf.y.map((v) => fmt(v, 4)).join(', ')}) and, reordering the columns, ` : ''}x = (${mf.x.map((v) => fmt(v, 4)).join(', ')}). Row switches r = ${mf.r}${mode === 'complete' ? `, column switches s = ${mf.s}` : ''}: $\\det A = (-1)^{${mode === 'complete' ? 'r+s' : 'r'}}\\det U = ${fmt(mf.det, 6)}$.`
            : phase === 0
              ? `Step ${k + 1}: the largest ${mode === 'complete' ? 'entry left in the lower-right block' : `|entry| in column ${k + 1}`} is ${fmt(st.pivoted[k][k], 4)}, at row ${st.pivotAt[0] + 1}${mode === 'complete' ? `, column ${st.pivotAt[1] + 1}` : ''}. ${st.pivotAt[0] !== k || (mode === 'complete' && st.pivotAt[1] !== k) ? 'Switch it into the pivot position.' : 'It is already in place, so P is the identity.'}`
              : `$M_{${k + 1}}$ has $-m_{i${k + 1}}$ below the diagonal in column ${k + 1}; multiplying clears that column under the pivot, and the same $M$ acts on b.`} />
        </Narration>
      </div>
    </Panel>
  );
}

// ================================================================================================ Cholesky

export function CholeskyLab({ arg }: { arg: string }) {
  const ids = ['chol', 'spd', 'notspd'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'chol');
  const sys = SYS[id];
  const ch = useMemo(() => cholesky(sys.A), [sys]);
  const y = ch.ok ? forwardSub(ch.H, sys.b) : null;
  const x = ch.ok && y ? backSub(transpose(ch.H), y) : null;
  const total = ch.steps.length + (ch.ok ? 2 : 0);
  const s = useSteps(total, { resetKey: id, interval: 1200 });
  const cur = ch.steps[Math.min(s.i, ch.steps.length - 1)];
  const shownH = ch.H.map((row, i) => row.map((v, j) => {
    const idx = ch.steps.findIndex((t) => t.k === i && t.i === j);
    return idx >= 0 && idx <= s.i ? v : NaN;
  }));
  const inSolve = s.i >= ch.steps.length;

  return (
    <Panel
      title="Cholesky: A = H Hᵀ, built row by row"
      sub="For a symmetric positive definite A, each entry of H comes from one formula; the diagonal needs a square root."
      right={<Picker value={id} onChange={setId} options={pick(ids)} />}
      foot="Positive definiteness is exactly what keeps every number under the square root positive. If one is zero or negative, the matrix is not positive definite and Cholesky stops."
    >
      <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
        <MatrixView label="A =" A={sys.A} b={sys.b} sig={4} dimZero={false} cellTone={(i, j) => (!inSolve && cur && i === cur.k && j <= cur.i ? 'cy' : undefined)} />
        <MatrixView label="H =" A={shownH.map((r) => r.map((v) => (Number.isNaN(v) ? 0 : v)))} sig={5} dimZero={false} cellTone={(i, j) => (Number.isNaN(shownH[i][j]) ? (j <= i ? 'mute' : undefined) : !inSolve && cur && i === cur.k && j === cur.i ? (cur.ok ? 'ac' : 'co') : undefined)} />
        {inSolve && y && <VecView label="y =" v={y} tone="au" />}
        {inSolve && s.i === total - 1 && x && <VecView label="x =" v={x} tone="mi" />}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <StepBar s={s} />
        <Narration tone={!cur?.ok && !inSolve ? 'co' : inSolve ? 'mi' : 'ac'}>
          <Inline text={inSolve
            ? (s.i === total - 2 ? `Solve $Hy = b$ by forward substitution: y = (${y!.map((v) => fmt(v, 5)).join(', ')}).` : `Solve $H^Tx = y$ by back substitution: x = (${x!.map((v) => fmt(v, 5)).join(', ')}).`)
            : `${cur.formula.replace(/h(\d)(\d)/g, (_, a, b) => `h${a}${b}`)} = ${fmt(cur.value, 5)}.${cur.ok ? '' : ' Not positive: A is not positive definite, so it has no Cholesky factor.'}`} />
        </Narration>
        {!ch.symmetric && <Note tone="co">This matrix is not symmetric, so Cholesky does not apply.</Note>}
      </div>
    </Panel>
  );
}

// ================================================================================================ tridiagonal

const TRI: Record<string, { label: string; a: number[]; b: number[]; c: number[]; r: number[] }> = {
  notes: { label: 'The notes’ 3 × 3 example (1.4)', a: [0.9, 0.5, 0.5], b: [0.1, 0.1], c: [0, 0.8, 0.1], r: [1, 1, 1] },
  heat: { label: 'A 5 × 5 heat-equation matrix (−1, 2, −1)', a: [2, 2, 2, 2, 2], b: [-1, -1, -1, -1], c: [0, -1, -1, -1, -1], r: [1, 0, 0, 0, 1] },
  four: { label: 'A 4 × 4 with diagonal 4', a: [4, 4, 4, 4], b: [1, 1, 1], c: [0, 1, 1, 1], r: [5, 6, 6, 5] },
};

export function TridiagLab({ arg }: { arg: string }) {
  const [id, setId] = useState(TRI[arg] ? arg : 'notes');
  const T = TRI[id];
  const N = T.a.length;
  const sol = useMemo(() => tridiagSolve(T.a, T.b, T.c, T.r), [T]);
  const total = (N - 1) + N + N + 1;
  const s = useSteps(total, { resetKey: id, interval: 1100 });
  const i = s.i;
  const phase = i < N - 1 ? 'lu' : i < 2 * N - 1 ? 'y' : i < 3 * N - 1 ? 'x' : 'done';
  const luUpTo = phase === 'lu' ? i + 1 : N - 1;
  const L = eye(N).map((row, r) => row.map((v, c) => (c === r - 1 && r <= luUpTo ? sol.l[r] : v)));
  const U = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => (c === r && r <= luUpTo ? sol.u[r] : c === r + 1 ? T.b[r] : 0)));
  const yUpTo = phase === 'y' ? i - (N - 1) : phase === 'lu' ? -1 : N - 1;
  const xFrom = phase === 'x' ? N - 1 - (i - (2 * N - 1)) : phase === 'done' ? 0 : N;
  const n = N;
  const note = phase === 'lu'
    ? `$\\ell_{${i + 2}} = c_{${i + 2}}/u_{${i + 1}} = ${fmt(T.c[i + 1], 4)}/${fmt(sol.u[i], 5)} = ${fmt(sol.l[i + 1], 5)}$, then $u_{${i + 2}} = a_{${i + 2}} - \\ell_{${i + 2}}b_{${i + 1}} = ${fmt(sol.u[i + 1], 5)}$.`
    : phase === 'y' ? `Forward: $y_{${yUpTo + 1}} = ${yUpTo === 0 ? 'r_1' : `r_{${yUpTo + 1}} - \\ell_{${yUpTo + 1}}y_{${yUpTo}}`} = ${fmt(sol.y[yUpTo], 5)}$.`
      : phase === 'x' ? `Back: $x_{${xFrom + 1}} = ${xFrom === N - 1 ? `y_{${N}}/u_{${N}}` : `(y_{${xFrom + 1}} - b_{${xFrom + 1}}x_{${xFrom + 2}})/u_{${xFrom + 1}}`} = ${fmt(sol.x[xFrom], 5)}$.`
        : `Done: x = (${sol.x.map((v) => fmt(v, 5)).join(', ')}). Every step touched only neighbours, so the work grows like n, not n³.`;

  return (
    <Panel
      title="Tridiagonal systems: LU with two short recurrences"
      sub="u₁ = a₁; then ℓᵢ = cᵢ / uᵢ₋₁ and uᵢ = aᵢ − ℓᵢ bᵢ₋₁. L and U are bidiagonal, and U keeps T's superdiagonal."
      right={<Picker value={id} onChange={setId} options={Object.entries(TRI).map(([v, t]) => ({ v, label: t.label }))} />}
      foot="The notes count about 4n − 4 operations for the whole solve, against about n³/3 for full Gaussian elimination: for n = 1000 that is under 4 000 instead of over 300 million."
    >
      <div className="flex flex-wrap items-center gap-3 overflow-x-auto py-1">
        <MatrixView label="T =" A={tridiagToMat(T.a, T.b, T.c)} b={T.r} sig={4} dimZero={false} size={n > 4 ? 'sm' : 'md'} />
        <MatrixView label="L =" A={L} sig={4} dimZero={false} size={n > 4 ? 'sm' : 'md'} cellTone={(r, c) => (c === r - 1 && r <= luUpTo ? (phase === 'lu' && r === luUpTo ? 'ac' : 'cy') : undefined)} />
        <MatrixView label="U =" A={U} sig={4} dimZero={false} size={n > 4 ? 'sm' : 'md'} cellTone={(r, c) => (c === r && r <= luUpTo ? (phase === 'lu' && r === luUpTo ? 'ac' : 'cy') : undefined)} />
        {yUpTo >= 0 && <VecView label="y =" v={sol.y.map((v, k) => (k <= yUpTo ? v : null))} tone="au" />}
        {xFrom < N && <VecView label="x =" v={sol.x.map((v, k) => (k >= xFrom ? v : null))} tone="mi" />}
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <StepBar s={s} />
        <Narration tone={phase === 'done' ? 'mi' : phase === 'lu' ? 'ac' : 'au'}><Inline text={note} /></Narration>
      </div>
      <div className="mt-3 grid gap-1.5 rounded-lg border border-ink/[0.07] bg-bg/50 p-3">
        <Sub>Operations for an n × n tridiagonal system</Sub>
        {[10, 100, 1000].map((m) => (
          <div key={m} className="grid grid-cols-[4rem_1fr_1fr] gap-2 font-mono text-[12px]">
            <span className="text-ink-mute">n = {m}</span>
            <span className="text-accent">tridiagonal: {fmt(cost.tridiag(m), 4)}</span>
            <span className="text-cy">Gauss: {fmt(cost.gaussSolve(m), 3)}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
