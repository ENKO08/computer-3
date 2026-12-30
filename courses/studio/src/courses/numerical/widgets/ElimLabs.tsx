// Lectures 1.1–1.2: naive Gaussian elimination step by step, round-off with chopping, and partial
// pivoting with the determinant read off the pivots.
import { useMemo, useState } from 'react';
import { Panel, Seg } from '../../../kit/components/ui';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Inline } from '../../../kit/components/Rich';
import { gauss, type ElimStep, type Mat, type Vec } from '../engine/linalg';
import { SYS, pick } from '../engine/examples';
import { MatrixView, Picker, Row, Sub, Note, fmt, SystemEditor, parseMat, parseVec, toStr, MiniBtn, type Tone } from './common';

const NAMES = ['x₁', 'x₂', 'x₃', 'x₄'];

/** Highlights for one elimination step: pivot row cyan, changed row pink, pivot cell gold. */
function tones(st: ElimStep): { row: (i: number) => Tone; cell: (i: number, j: number) => Tone } {
  return {
    row: (i) => (st.kind === 'row' && i === st.i ? 'ac' : (st.kind === 'swap' && (i === st.k || i === st.p)) ? 'au' : st.kind === 'scan' && i === st.p ? 'au' : st.kind === 'back' && i === st.i ? 'mi' : st.kind === 'zero' && i === st.k ? 'co' : undefined),
    cell: (i, j) => ((st.kind === 'row' || st.kind === 'scan') && i === st.k && j === st.k ? 'cy' : st.kind === 'zero' && i === st.k && j === st.k ? 'co' : undefined),
  };
}

function useSystem(initial: string, allowed: string[]) {
  const [id, setId] = useState(allowed.includes(initial) ? initial : allowed[0]);
  const [edit, setEdit] = useState<{ A: string[][]; b: string[] } | null>(null);
  const base = SYS[id];
  const A: Mat | null = edit ? parseMat(edit.A) : base.A;
  const b: Vec | null = edit ? parseVec(edit.b) : base.b;
  return { id, setId: (v: string) => { setId(v); setEdit(null); }, edit, setEdit, A, b, base };
}

// ================================================================================================ naive elimination

export function EliminationLab({ arg }: { arg: string }) {
  const ids = ['rocket', 'ex2', 'div0', 'div0b', 'lu4'];
  const S = useSystem(arg || 'rocket', ids);
  const res = useMemo(() => (S.A && S.b ? gauss(S.A, S.b) : null), [S.A, S.b]);
  const steps = res?.steps ?? [];
  const s = useSteps(steps.length, { resetKey: JSON.stringify([S.A, S.b]), interval: 1300 });
  const st = steps[s.i];
  const t = st ? tones(st) : null;
  const n = S.A?.length ?? 3;
  const mults = res ? res.steps.filter((x, k) => x.kind === 'row' && k <= s.i) : [];

  return (
    <Panel
      title="Naive Gaussian elimination, one row operation at a time"
      sub="Forward elimination makes zeros below each pivot; back substitution then solves from the last equation up."
      right={<>
        <Picker value={S.id} onChange={S.setId} options={pick(ids)} />
        <MiniBtn on={!!S.edit} onClick={() => S.setEdit(S.edit ? null : { A: toStr(S.base.A), b: S.base.b.map(String) })}>{S.edit ? 'Use the example' : 'Edit numbers'}</MiniBtn>
      </>}
      foot="The multiplier for row i at step k is mᵢₖ = aᵢₖ/aₖₖ, the entry to be removed divided by the pivot. Naive elimination never switches rows, so a zero pivot stops it dead, even when the system has a perfectly good solution."
    >
      {S.edit && (
        <div className="mb-3 rounded-lg border border-white/[0.07] bg-bg/50 p-3">
          <Sub>Type your own coefficients and right-hand side</Sub>
          <SystemEditor A={S.edit.A} b={S.edit.b} onChange={(A, b) => S.setEdit({ A, b })} />
          {(!S.A || !S.b) && <div className="mt-2 text-[12px] text-co">Every box needs a number.</div>}
        </div>
      )}
      {res && st && t && (
        <>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_14rem]">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="overflow-x-auto py-1">
                <MatrixView A={st.A} b={st.b} rowTone={t.row} cellTone={t.cell} sig={6} x={NAMES.slice(0, n)} />
              </div>
              <StepBar s={s} />
              <Narration tone={st.kind === 'zero' ? 'co' : st.kind === 'done' ? 'mi' : 'ac'}>
                <Inline text={st.note} />
              </Narration>
            </div>
            <div className="flex flex-col gap-2">
              <Sub>Multipliers used so far</Sub>
              <div className="flex flex-wrap gap-1.5">
                {mults.length ? mults.map((m, k) => (
                  <span key={k} className="rounded-md border border-white/[0.08] bg-bg/60 px-2 py-1 font-mono text-[12px] text-ink">m<sub>{(m.i ?? 0) + 1}{m.k + 1}</sub> = {fmt(m.m ?? 0, 6)}</span>
                )) : <span className="text-[12px] text-ink-mute">none yet</span>}
              </div>
              <Sub>Unknowns</Sub>
              <div className="flex flex-col gap-1 font-mono text-[12.5px]">
                {Array.from({ length: n }, (_, i) => (
                  <span key={i} className={st.x && st.x[i] !== null && st.x[i] !== undefined ? 'text-mi' : 'text-ink-mute'}>
                    x{i + 1} = {st.x && st.x[i] !== null && st.x[i] !== undefined ? fmt(st.x[i] as number, 6) : '?'}
                  </span>
                ))}
              </div>
              {res.failed && <Note tone="co">{`Naive elimination fails here. Switching rows (partial pivoting, Lecture 1.2) avoids the zero pivot.`}</Note>}
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}

// ================================================================================================ round-off

export function ChopLab({ arg }: { arg: string }) {
  const ids = ['ex2', 'mid3', 'det6'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'ex2');
  const [digits, setDigits] = useState(arg === 'mid3' ? '3' : '5');
  const [mode, setMode] = useState<'chop' | 'round'>('chop');
  const [pivot, setPivot] = useState<'none' | 'partial'>('none');
  const sys = SYS[id];
  const exact = useMemo(() => gauss(sys.A, sys.b, { pivot: 'partial' }).x!, [sys]);
  const k = digits === 'exact' ? undefined : Number(digits);
  const res = useMemo(() => gauss(sys.A, sys.b, { pivot, digits: k, mode }), [sys, pivot, k, mode]);
  const forward = res.steps.filter((x) => x.kind === 'forward-done' || x.kind === 'swap' || (x.kind === 'row'));
  const lastU = forward.length ? forward[forward.length - 1] : res.steps[0];
  const table = [3, 4, 5, 6, 7, 8].map((d) => ({
    d,
    naive: gauss(sys.A, sys.b, { digits: d, mode }).x,
    piv: gauss(sys.A, sys.b, { digits: d, mode, pivot: 'partial' }).x,
  }));
  const err = (x: Vec | null) => (x ? Math.max(...x.map((v, i) => Math.abs(v - exact[i]))) : NaN);

  return (
    <Panel
      title="Round-off: keep only k significant digits"
      sub="Every multiplication, division and subtraction is cut back to k digits, exactly as in Examples 2–4."
      right={<Picker value={id} onChange={setId} options={pick(ids)} />}
      foot="The damage is done by the tiny pivot 0.001: its multiplier is huge (−2750), so row 3 becomes the difference of two numbers near 23375, and the digits that mattered are chopped away. Partial pivoting keeps every multiplier at most 1 in size."
    >
      <Row className="mb-3">
        <span className="text-[12.5px] text-ink-dim">Digits</span>
        <Seg size="sm" value={digits} onChange={setDigits} options={['3', '4', '5', '6', '7', '8', 'exact'].map((v) => ({ v, label: v }))} />
        <Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'chop', label: 'chop' }, { v: 'round', label: 'round' }]} />
        <Seg size="sm" value={pivot} onChange={setPivot} options={[{ v: 'none', label: 'naive' }, { v: 'partial', label: 'partial pivoting' }]} />
      </Row>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Sub>After forward elimination{k ? ` (${k} digits, ${mode === 'chop' ? 'chopped' : 'rounded'})` : ' (exact)'}</Sub>
          <div className="overflow-x-auto py-1"><MatrixView A={lastU.A} b={lastU.b} sig={k ? k + 1 : 7} /></div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(res.x ?? [NaN, NaN, NaN]).map((v, i) => {
              const off = Math.abs(v - exact[i]);
              return (
                <div key={i} className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5">
                  <div className="text-[11px] text-ink-mute">x{i + 1} (true {fmt(exact[i], 6)})</div>
                  <div className={`font-mono text-[14px] ${off < 1e-6 ? 'text-mi' : off > 0.05 ? 'text-co' : 'text-au'}`}>{fmt(v, k ? k + 1 : 7)}</div>
                </div>
              );
            })}
          </div>
          {res.failed && <div className="mt-2 text-[12px] text-co">{res.failed.reason}</div>}
        </div>
        <div className="min-w-0">
          <Sub>Largest error |x − x_exact| for each number of digits</Sub>
          <div className="overflow-x-auto rounded-lg border border-white/[0.07]">
            <table className="w-full text-right font-mono text-[12px]">
              <thead><tr className="border-b border-white/[0.07] text-ink-mute"><th className="px-2 py-1.5 text-left font-normal">digits</th><th className="px-2 py-1.5 font-normal">naive</th><th className="px-2 py-1.5 font-normal">partial pivoting</th></tr></thead>
              <tbody>
                {table.map((r) => (
                  <tr key={r.d} className={`border-b border-white/[0.04] ${String(r.d) === digits ? 'bg-accent/[0.08]' : ''}`}>
                    <td className="px-2 py-1 text-left text-ink-mute">{r.d}</td>
                    <td className={`px-2 py-1 ${err(r.naive) > 0.01 ? 'text-co' : 'text-ink'}`}>{fmt(err(r.naive), 3)}</td>
                    <td className={`px-2 py-1 ${err(r.piv) > 0.01 ? 'text-co' : 'text-mi'}`}>{fmt(err(r.piv), 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-[12px] leading-relaxed text-ink-dim">
            <Inline text={id === 'ex2' ? 'With 6 digits naive elimination gives $x_1 = 0.9625$; with 5 digits it gives $0.625$ — an error of 37.5 % from one digit less. With pivoting, 5 digits already give $1, 1, 1$.' : 'Compare the two columns: pivoting keeps the error near the size of the last digit kept.'} />
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ================================================================================================ partial pivoting

export function PivotLab({ arg }: { arg: string }) {
  const ids = ['ex2', 'det6', 'div0', 'mid3', 'lu3'];
  const [id, setId] = useState(ids.includes(arg) ? arg : 'ex2');
  const sys = SYS[id];
  const [digits, setDigits] = useState(sys.digits ? String(sys.digits) : id === 'ex2' ? '5' : 'exact');
  const k = digits === 'exact' ? undefined : Number(digits);
  const res = useMemo(() => gauss(sys.A, sys.b, { pivot: 'partial', digits: k }), [sys, k]);
  const steps = res.steps;
  const s = useSteps(steps.length, { resetKey: `${id}|${digits}`, interval: 1300 });
  const st = steps[s.i];
  const t = tones(st);
  const swapsSoFar = steps.slice(0, s.i + 1).filter((x) => x.kind === 'swap').length;
  const diag = st.A.reduce((p, row, i) => p * row[i], 1);
  const done = ['forward-done', 'back', 'done'].includes(st.kind);
  const n = sys.A.length;

  return (
    <Panel
      title="Partial pivoting: the biggest pivot in the column goes on top"
      sub="Before each step, look down the pivot column (from the diagonal down), find the largest |entry| and switch that row up."
      right={<>
        <Picker value={id} onChange={(v) => { setId(v); setDigits(SYS[v].digits ? String(SYS[v].digits) : v === 'ex2' ? '5' : 'exact'); }} options={pick(ids)} />
        <Seg size="sm" value={digits} onChange={setDigits} options={['3', '5', 'exact'].map((v) => ({ v, label: v === 'exact' ? 'exact' : `${v} digits` }))} />
      </>}
      foot="Row switches do not change the solution; they only change the order of the equations. They do flip the sign of the determinant, once per switch (Theorem 3)."
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-4 overflow-x-auto py-1">
            <MatrixView A={st.A} b={st.b} rowTone={t.row} cellTone={t.cell} sig={k ? k + 1 : 6} x={NAMES.slice(0, n)} />
            {st.kind === 'scan' && st.cand && (
              <div className="flex flex-col gap-1">
                <Sub>|candidates| in column {st.k + 1}</Sub>
                {st.cand.map((c, j) => (
                  <span key={j} className={`rounded-md px-2 py-0.5 font-mono text-[12.5px] ${st.k + j === st.p ? 'bg-au/[0.15] text-au' : 'text-ink-dim'}`}>row {st.k + j + 1}: {fmt(c, 6)}</span>
                ))}
              </div>
            )}
          </div>
          <StepBar s={s} />
          <Narration tone={st.kind === 'zero' ? 'co' : st.kind === 'done' ? 'mi' : st.kind === 'swap' || st.kind === 'scan' ? 'au' : 'ac'}>
            <Inline text={st.note} />
          </Narration>
        </div>
        <div className="flex flex-col gap-2">
          <Sub>Determinant from the pivots</Sub>
          <div className="rounded-lg border border-white/[0.07] bg-bg/60 p-2.5 font-mono text-[12.5px] leading-relaxed">
            <div className="text-ink-dim">row switches so far: <span className="text-au">{swapsSoFar}</span></div>
            {done ? (
              <div className="text-ink">det A = (−1)<sup>{res.swaps}</sup> × {st.A.map((r, i) => fmt(r[i], 6)).join(' × ')} = <span className="text-accent">{fmt((res.swaps % 2 ? -1 : 1) * diag, 6)}</span></div>
            ) : (
              <div className="text-ink-mute">finish forward elimination to read it off the diagonal</div>
            )}
          </div>
          <Sub>Unknowns</Sub>
          <div className="flex flex-col gap-1 font-mono text-[12.5px]">
            {Array.from({ length: n }, (_, i) => (
              <span key={i} className={st.x && st.x[i] != null ? 'text-mi' : 'text-ink-mute'}>x{i + 1} = {st.x && st.x[i] != null ? fmt(st.x[i] as number, k ? k + 1 : 6) : '?'}</span>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}
