// Algorithm analysis: growth rates, the Big-O / Omega / Theta definitions, loop counting, and a
// pseudocode trace table for the first lesson.
import { useMemo, useState } from 'react';
import { Panel, Seg, Slider, Readout, Chip } from '../../../kit/components/ui';
import { Plot, Pt } from '../../../kit/components/Plot';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { Code } from '../../../kit/components/Code';
import { Inline } from '../../../kit/components/Rich';

const lg = (n: number) => Math.log2(Math.max(n, 1));
const fact = (n: number) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
export const GROWTH: { id: string; tex: string; name: string; f: (n: number) => number; color: string }[] = [
  { id: '1', tex: '1', name: 'constant', f: () => 1, color: 'rgb(var(--t-mute))' },
  { id: 'log', tex: 'log₂n', name: 'logarithmic', f: lg, color: 'rgb(var(--t-mi))' },
  { id: 'n', tex: 'n', name: 'linear', f: (n) => n, color: 'rgb(var(--t-blue))' },
  { id: 'nlog', tex: 'n log₂n', name: 'linearithmic', f: (n) => n * lg(n), color: 'rgb(var(--accent))' },
  { id: 'n2', tex: 'n²', name: 'quadratic', f: (n) => n * n, color: 'rgb(var(--t-au))' },
  { id: 'n3', tex: 'n³', name: 'cubic', f: (n) => n ** 3, color: 'rgb(var(--t-pu))' },
  { id: '2n', tex: '2ⁿ', name: 'exponential', f: (n) => 2 ** n, color: 'rgb(var(--t-co))' },
  { id: 'fact', tex: 'n!', name: 'factorial', f: fact, color: 'rgb(var(--t-deep))' },
];

const human = (sec: number) => {
  if (!Number.isFinite(sec) || sec > 3.15e17) return 'longer than the age of the universe';
  if (sec < 1e-3) return `${(sec * 1e6).toPrecision(3)} µs`;
  if (sec < 1) return `${(sec * 1e3).toPrecision(3)} ms`;
  if (sec < 120) return `${sec.toPrecision(3)} s`;
  if (sec < 7200) return `${(sec / 60).toPrecision(3)} min`;
  if (sec < 172800) return `${(sec / 3600).toPrecision(3)} h`;
  if (sec < 3.15e7 * 2) return `${(sec / 86400).toPrecision(3)} days`;
  return `${(sec / 3.15e7).toExponential(2)} years`;
};

export function Growth() {
  const [N, setN] = useState(24);
  const [log, setLog] = useState(false);
  const [on, setOn] = useState<Record<string, boolean>>({ '1': true, log: true, n: true, nlog: true, n2: true, '2n': true });
  const [n, setNn] = useState(1000);
  const ns = Array.from({ length: 121 }, (_, i) => 1 + ((N - 1) * i) / 120);
  const ymax = log ? Math.log10(Math.max(...GROWTH.filter((g) => on[g.id]).map((g) => g.f(N)))) + 0.3 : Math.max(10, ...GROWTH.filter((g) => on[g.id] && g.id !== '2n' && g.id !== 'fact').map((g) => g.f(N))) * 1.15;
  const series = GROWTH.filter((g) => on[g.id]).map((g) => ({ pts: ns.map((x) => [x, log ? Math.log10(Math.max(1e-9, g.f(x))) : g.f(x)] as Pt), color: g.color, label: g.tex, labelAt: 0.97 }));
  return (
    <Panel title="Growth rates" sub="How the number of steps grows with the input size n" right={<Seg size="sm" value={log ? 'log' : 'lin'} onChange={(v) => setLog(v === 'log')} options={[{ v: 'lin', label: 'Linear axis' }, { v: 'log', label: 'Log axis' }]} />}
      foot="The higher the growth rate, the slower the algorithm on big inputs. For small n the curves cross and constants matter; as n grows, the fastest-growing term always wins — which is why we drop the rest.">
      <div className="mb-2 flex flex-wrap gap-1.5">
        {GROWTH.map((g) => <Chip key={g.id} on={!!on[g.id]} onClick={() => setOn({ ...on, [g.id]: !on[g.id] })}><span style={{ color: on[g.id] ? g.color : undefined }}>{g.tex}</span></Chip>)}
      </div>
      <div className="rounded-xl border border-ink/[0.06] bg-bg/50 p-1">
        <Plot xr={[1, N]} yr={[log ? 0 : 0, ymax]} h={300} xl="n" yl={log ? 'log₁₀(steps)' : 'steps'} series={series} />
      </div>
      <div className="mt-2"><Slider label="n up to" value={N} min={4} max={64} step={1} onChange={(v) => setN(Math.round(v))} display={N} /></div>
      <div className="mt-4">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-dim">If one step takes 1 µs, how long for n =
          {[10, 100, 1000, 1e6].map((v) => <Chip key={v} on={n === v} onClick={() => setNn(v)}>{v.toLocaleString()}</Chip>)}?</div>
        <div className="overflow-x-auto rounded-lg border border-ink/10">
          <table className="w-full text-[13px]">
            <tbody>
              {GROWTH.map((g) => {
                const steps = g.f(n);
                return (
                  <tr key={g.id} className="border-t border-ink/5 first:border-0">
                    <td className="px-3 py-1.5 font-mono" style={{ color: g.color }}>{g.tex}</td>
                    <td className="px-3 py-1.5 text-ink-dim">{g.name}</td>
                    <td className="px-3 py-1.5 text-right font-mono text-ink">{Number.isFinite(steps) && steps < 1e15 ? Math.round(steps).toLocaleString() : steps.toExponential ? (Number.isFinite(steps) ? steps.toExponential(2) : '∞') : ''}</td>
                    <td className="px-3 py-1.5 text-right text-ink">{human(steps * 1e-6)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
const BOUNDS = [
  { id: 'O', label: 'Big-O: 3n + 8 is O(n)', f: (n: number) => 3 * n + 8, ftex: '3n+8', g: (n: number) => n, gtex: 'n', kind: 'O', c: 4, c2: 0, n0: 8, nmax: 24 },
  { id: 'O2', label: 'Big-O: n² + 100n + 500 is O(n²)', f: (n: number) => n * n + 100 * n + 500, ftex: 'n²+100n+500', g: (n: number) => n * n, gtex: 'n²', kind: 'O', c: 2, c2: 0, n0: 105, nmax: 200 },
  { id: 'W', label: 'Omega: 5n² is Ω(n²)', f: (n: number) => 5 * n * n, ftex: '5n²', g: (n: number) => n * n, gtex: 'n²', kind: 'W', c: 5, c2: 0, n0: 1, nmax: 12 },
  { id: 'T', label: 'Theta: 10·log₂n + 4 is Θ(log₂n)', f: (n: number) => 10 * lg(n) + 4, ftex: '10 log₂n + 4', g: lg, gtex: 'log₂n', kind: 'T', c: 10, c2: 14, n0: 2, nmax: 64 },
] as const;

export function Bound() {
  const [bi, setBi] = useState(0);
  const B = BOUNDS[bi];
  const [c, setC] = useState<number>(B.c);
  const [c2, setC2] = useState<number>(B.c2);
  const [n0, setN0] = useState<number>(B.n0);
  const pick = (i: number) => { setBi(i); setC(BOUNDS[i].c); setC2(BOUNDS[i].c2); setN0(BOUNDS[i].n0); };
  const ns = Array.from({ length: 241 }, (_, i) => 1 + ((B.nmax - 1) * i) / 240);
  // check the inequality at integer n from n0 to nmax
  const ints = Array.from({ length: B.nmax }, (_, i) => i + 1).filter((n) => n >= n0);
  const fails = ints.filter((n) => (B.kind === 'O' ? B.f(n) > c * B.g(n) + 1e-9 : B.kind === 'W' ? c * B.g(n) > B.f(n) + 1e-9 : !(c * B.g(n) <= B.f(n) + 1e-9 && B.f(n) <= c2 * B.g(n) + 1e-9)));
  const ok = fails.length === 0;
  const ymax = Math.max(...ns.map((n) => Math.max(B.f(n), (B.kind === 'T' ? c2 : c) * B.g(n)))) * 1.08;
  const rel = B.kind === 'O' ? `${B.ftex} ≤ c·${B.gtex}` : B.kind === 'W' ? `c·${B.gtex} ≤ ${B.ftex}` : `c₁·${B.gtex} ≤ ${B.ftex} ≤ c₂·${B.gtex}`;
  return (
    <Panel title="Proving a bound" sub="Find constants that make the inequality true for every n from n₀ on" foot={<>The definitions only need <i>some</i> constants that work — many choices do. Drag c{B.kind === 'T' ? '₁, c₂' : ''} and n₀ until every point to the right of the dashed line passes. Shaded red = where the inequality fails.</>}>
      <div className="mb-3 flex flex-wrap gap-1.5">{BOUNDS.map((b, i) => <Chip key={b.id} on={i === bi} onClick={() => pick(i)}>{b.label}</Chip>)}</div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-ink/[0.06] bg-bg/50 p-1">
          <Plot xr={[1, B.nmax]} yr={[0, ymax]} h={290} xl="n" yl="steps"
            under={(S) => fails.map((n) => <rect key={n} x={S.x(n - 0.5)} y={S.box.t} width={Math.max(1, S.x(n + 0.5) - S.x(n - 0.5))} height={S.H - S.box.t - S.box.b} fill="rgb(var(--t-co) / 0.12)" />)}
            series={[
              { pts: ns.map((n) => [n, B.f(n)]), color: 'rgb(var(--t-ink))', label: `f(n) = ${B.ftex}`, labelAt: 0.25 },
              { pts: ns.map((n) => [n, c * B.g(n)]), label: B.kind === 'T' ? 'c₁·g(n)' : 'c·g(n)', labelAt: 0.9 },
              ...(B.kind === 'T' ? [{ pts: ns.map((n) => [n, c2 * B.g(n)] as Pt), color: 'rgb(var(--t-au))', label: 'c₂·g(n)', labelAt: 0.9 }] : []),
            ]}
            vlines={[{ v: n0, color: 'rgb(var(--t-ink) / 0.5)', label: 'n₀' }]} />
        </div>
        <div className="space-y-3">
          <div className="rounded-lg border border-ink/[0.08] bg-bg/60 px-3 py-2 font-mono text-[13px] text-ink">{rel} &nbsp;for all n ≥ n₀</div>
          <Slider label={B.kind === 'T' ? 'c₁' : 'c'} value={c} min={1} max={B.kind === 'W' ? 8 : 15} step={0.5} onChange={setC} display={c} />
          {B.kind === 'T' && <Slider label="c₂" value={c2} min={1} max={20} step={0.5} onChange={setC2} display={c2} accent="au" />}
          <Slider label="n₀" value={n0} min={1} max={B.nmax - 1} step={1} onChange={(v) => setN0(Math.round(v))} display={n0} />
          <div className={`rounded-lg border px-3 py-2 text-[13.5px] ${ok ? 'border-mi/45 bg-mi/[0.07] text-mi' : 'border-co/40 bg-co/[0.06] text-co'}`}>
            {ok ? `✓ Holds for every n from ${n0} to ${B.nmax} (and beyond: the dominant terms agree).` : `✗ Fails at n = ${fails.slice(0, 5).join(', ')}${fails.length > 5 ? '…' : ''}`}
          </div>
          <Readout label={`at n = ${B.nmax}`} value={`f = ${+B.f(B.nmax).toFixed(2)}, c·g = ${+(c * B.g(B.nmax)).toFixed(2)}`} />
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
const LOOPS = [
  { id: 'single', label: 'Single loop', code: 'for i in range(0, n):\n    a = a + i          # constant time c', count: (n: number) => n, big: 'O(n)', why: 'The body runs n times: c·n.' },
  { id: 'nested', label: 'Nested loops', code: 'for i in range(0, n):\n    for j in range(0, n):\n        a = j + i      # constant time c', count: (n: number) => n * n, big: 'O(n²)', why: 'n iterations of an inner loop that runs n times: c·n·n.' },
  { id: 'tri', label: 'Triangular', code: 'for i in range(0, n):\n    for j in range(0, i):\n        a = j + i', count: (n: number) => (n * (n - 1)) / 2, big: 'O(n²)', why: '0 + 1 + … + (n−1) = n(n−1)/2 — still quadratic; the ½ is a constant.' },
  { id: 'consec', label: 'Consecutive', code: 'x = x + y              # c0\nfor j in range(0, n):  # c1·n\n    k = k + 3\nfor i in range(0, n):  # c2·n²\n    for j in range(0, n):\n        y = j + i', count: (n: number) => 1 + n + n * n, big: 'O(n²)', why: 'Add the parts: c₀ + c₁n + c₂n². The biggest term wins.' },
  { id: 'sqrt', label: 'while i*i < n', code: 'i = 1\nwhile i * i < n:\n    print("find complexity")\n    i = i + 1', count: (n: number) => { let i = 1, k = 0; while (i * i < n) { k++; i++; } return k; }, big: 'O(√n)', why: 'The loop stops when i² ≥ n, i.e. after about √n rounds (the class activity).' },
  { id: 'log', label: 'i doubles', code: 'i = 1\nwhile i < n:\n    i = i * 2          # constant time c', count: (n: number) => { let i = 1, k = 0; while (i < n) { k++; i *= 2; } return k; }, big: 'O(log n)', why: 'i is 1, 2, 4, 8, …: it reaches n after about log₂n rounds.' },
];

export function Loops() {
  const [li, setLi] = useState(4);
  const [n, setN] = useState(100);
  const L = LOOPS[li];
  const pts: Pt[] = Array.from({ length: 60 }, (_, i) => { const x = 2 + i * 3; return [x, L.count(x)]; });
  return (
    <Panel title="Counting loop steps" sub="Run the code for real and count how often the body executes" foot={<Inline text={`**${L.label}:** ${L.why}`} />}>
      <div className="mb-3 flex flex-wrap gap-1.5">{LOOPS.map((l, i) => <Chip key={l.id} on={i === li} onClick={() => setLi(i)}>{l.label}</Chip>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <Code code={L.code} lang="python" className="!my-0" />
          <div className="mt-3"><Slider label="n" value={n} min={1} max={400} step={1} onChange={(v) => setN(Math.round(v))} display={n} /></div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Readout label="body runs" value={Math.round(L.count(n)).toLocaleString()} tone="ac" />
            <Readout label="growth" value={L.big} tone="mi" />
          </div>
        </div>
        <div className="rounded-xl border border-ink/[0.06] bg-bg/50 p-1">
          <Plot xr={[0, 180]} yr={[0, Math.max(4, ...pts.map((p) => p[1])) * 1.1]} h={240} xl="n" yl="body runs" series={[{ pts }]} dots={n <= 180 ? [{ x: n, y: L.count(n) }] : []} />
        </div>
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------------------------------------
// Trace tables: run small pseudocode programs line by line with their variables.
interface TRow { line: number; vars: Record<string, string | number>; out?: string; msg: string }
interface Prog { id: string; label: string; code: string; run: () => TRow[] }

function evens(): TRow[] {
  const r: TRow[] = [{ line: 1, vars: {}, msg: 'BEGIN.' }, { line: 2, vars: { i: 0 }, msg: 'SET i to 0.' }];
  const out: string[] = [];
  for (let i = 0; i < 10; i++) {
    r.push({ line: 3, vars: { i }, msg: `FOR: is i < 10? ${i} < 10, yes.` });
    if (i % 2 === 0) { out.push(`${i} is even`); r.push({ line: 5, vars: { i }, out: out.join('\n'), msg: `${i} is even: PRINT.` }); }
    else r.push({ line: 4, vars: { i }, out: out.join('\n'), msg: `${i} is odd: skip the PRINT.` });
    r.push({ line: 7, vars: { i: i + 1 }, out: out.join('\n'), msg: `INCREMENT i to ${i + 1}.` });
  }
  r.push({ line: 8, vars: { i: 10 }, out: out.join('\n'), msg: 'i < 10 is false: END FOR.' });
  r.push({ line: 9, vars: { i: 10 }, out: out.join('\n'), msg: 'END.' });
  return r;
}
function maxOf(): TRow[] {
  const A = [12, 45, 7, 23, 56, 9];
  const r: TRow[] = [{ line: 2, vars: { max: A[0] }, msg: `SET max ← A[0] = ${A[0]}.` }];
  let m = A[0];
  for (let i = 1; i < A.length; i++) {
    r.push({ line: 3, vars: { i, max: m, 'A[i]': A[i] }, msg: `FOR i = ${i}: look at A[${i}] = ${A[i]}.` });
    if (A[i] > m) { m = A[i]; r.push({ line: 5, vars: { i, max: m, 'A[i]': A[i] }, msg: `${A[i]} > old max: SET max ← ${m}.` }); }
    else r.push({ line: 4, vars: { i, max: m, 'A[i]': A[i] }, msg: `${A[i]} is not bigger than ${m}.` });
  }
  r.push({ line: 8, vars: { max: m }, out: String(m), msg: `RETURN ${m}. One pass over n elements: O(n).` });
  return r;
}
function longDiv(): TRow[] {
  const N = '1543', d = 7;
  const r: TRow[] = [{ line: 2, vars: { rem: 0, quotient: '' }, msg: `Divide ${N} by ${d}, one digit at a time. SET rem ← 0.` }];
  let rem = 0, q = '';
  for (let k = 0; k < N.length; k++) {
    const cur = rem * 10 + Number(N[k]);
    r.push({ line: 4, vars: { digit: N[k], cur, rem, quotient: q || '—' }, msg: `Bring down ${N[k]}: cur = ${rem}×10 + ${N[k]} = ${cur}.` });
    const qd = Math.floor(cur / d);
    q += String(qd);
    rem = cur - qd * d;
    r.push({ line: 5, vars: { digit: N[k], cur, qdigit: qd, rem, quotient: q }, msg: `${d} goes into ${cur} ${qd} time${qd === 1 ? '' : 's'}: append ${qd}; rem = ${cur} − ${qd}×${d} = ${rem}.` });
  }
  r.push({ line: 8, vars: { quotient: String(Number(q)), rem }, out: `${N} ÷ ${d} = ${Number(q)} remainder ${rem}`, msg: `Done: ${Number(q)} remainder ${rem}. Check: ${Number(q)}×${d} + ${rem} = ${Number(q) * d + rem}.` });
  return r;
}

const PROGS: Prog[] = [
  { id: 'even', label: 'Even numbers (notes)', code: 'BEGIN\n    SET i to 0\n    FOR i < 10\n        IF i is even\n            PRINT i is even\n        END IF\n        INCREMENT i\n    END FOR\nEND', run: evens },
  { id: 'max', label: 'Maximum of an array', code: 'FUNCTION FindMax(A, n)\n    SET max ← A[0]\n    FOR i ← 1 TO n − 1\n        IF A[i] > max THEN\n            SET max ← A[i]\n        END IF\n    END FOR\n    RETURN max\nEND FUNCTION', run: maxOf },
  { id: 'div', label: 'Long division (class activity)', code: 'FUNCTION LongDivide(N, d)\n    SET rem ← 0, quotient ← ""\n    FOR EACH digit of N, left to right\n        SET cur ← rem × 10 + digit\n        APPEND ⌊cur / d⌋ TO quotient; SET rem ← cur mod d\n    END FOR\n    // leading zeros of quotient are dropped\n    RETURN quotient, rem\nEND FUNCTION', run: longDiv },
];

export function TraceTable() {
  const [pi, setPi] = useState(0);
  const P = PROGS[pi];
  const rows = useMemo(() => P.run(), [P]);
  const s = useSteps(rows.length, { interval: 700, resetKey: pi });
  const r = rows[s.i];
  return (
    <Panel title="Pseudocode, run by hand" sub="Step through a small algorithm and watch the variables — exactly what a trace table on paper does">
      <div className="mb-3 flex flex-wrap gap-1.5">{PROGS.map((p, i) => <Chip key={p.id} on={i === pi} onClick={() => setPi(i)}>{p.label}</Chip>)}</div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Code code={P.code} lang="pseudo" active={[r.line]} className="!my-0" />
          <div className="mt-3"><StepBar s={s} /></div>
          <div className="mt-2"><Narration>{r.msg}</Narration></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-lg border border-ink/[0.08] bg-bg/60 p-3">
            <div className="mb-1.5 text-[12.5px] text-ink-mute">Variables</div>
            <div className="flex flex-wrap gap-2">{Object.entries(r.vars).map(([k, v]) => <div key={k} className="rounded-md border border-accent/35 bg-accent/[0.07] px-2.5 py-1 font-mono text-[13px]"><span className="text-ink-dim">{k} = </span><span className="text-ink">{v}</span></div>)}{!Object.keys(r.vars).length && <span className="text-[12.5px] text-ink-mute">none yet</span>}</div>
          </div>
          <div className="rounded-lg border border-ink/[0.08] bg-bg-well p-3">
            <div className="mb-1 text-[12.5px] text-ink-mute">Output</div>
            <pre className="min-h-[3rem] whitespace-pre-wrap font-mono text-[12.5px] text-mi">{r.out ?? ''}</pre>
          </div>
        </div>
      </div>
    </Panel>
  );
}
