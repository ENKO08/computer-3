import { useWidth } from '../components/Plot';
import { Curve, curve, intTicks, Plot, room, Stems } from '../components/Plot';
import { Line, M } from '../components/Tex';
import { Button, cx, Num, Panel, Seg, Select, SeqInput, TextInput } from '../components/ui';
import { joinTerms, num, tex, texCoef } from '../lib/frac';
import type { C } from '../lib/fourier';
import { parseNum, toText } from '../lib/num';
import { expand, finiteZ, forward, invert, merge, mulPoly, type Plane, possibleRocs, reach, type Roc, roots, signalAt, type Term, texRational, texRoc, texSignal, texTerm, trimPoly } from '../lib/pz';
import type { Seq } from '../lib/seq';
import { useSaved } from '../lib/storage';
import { useEffect, useState } from 'react';

interface State {
  panel: 'build' | 'invert' | 'finite';
  terms: Term[];
  num: number[];
  poles: number[];
  roc: number;
  seq: Seq;
}
const E = (c: number, p: number, side: 'R' | 'L' = 'R'): Term => ({ kind: 'exp', c, p, w: 0, side });

const PlaneLab = ({ plane }: { plane: Plane }) => {
  const [s, set] = useSaved<State>(plane === 's' ? 'laplace' : 'ztrans', {
    panel: 'build',
    terms: plane === 's' ? [E(3, -2), E(-2, -1)] : [E(7, 1 / 3), E(-6, 1 / 2)],
    num: plane === 's' ? [1, 5] : [3, -5 / 6, 0],
    poles: plane === 's' ? [-1, -4] : [1 / 4, 1 / 3],
    roc: 2,
    seq: { start: -2, values: [5, 3, -2, 0, 4, -3] },
  });
  const upd = (p: Partial<State>) => set((o) => ({ ...o, ...p }));
  const X = plane === 's' ? 'X(s)' : 'X(z)';
  const x = plane === 's' ? 'x(t)' : 'x[n]';
  return (
    <div className="grid gap-4">
      <Seg
        hideLabel
        label="Direction"
        value={s.panel}
        options={[
          { value: 'build' as const, label: <>From <M>{x}</M> to <M>{X}</M></> },
          { value: 'invert' as const, label: <>From <M>{X}</M> back to <M>{x}</M></> },
          ...(plane === 'z' ? [{ value: 'finite' as const, label: 'Finite sequence' }] : []),
        ]}
        onChange={(panel) => upd({ panel })}
      />
      {s.panel === 'build' && <Build plane={plane} terms={s.terms} onChange={(terms) => upd({ terms })} />}
      {s.panel === 'invert' && <Invert plane={plane} s={s} upd={upd} />}
      {s.panel === 'finite' && <Finite seq={s.seq} onChange={(seq) => upd({ seq })} />}
    </div>
  );
};
export const LaplaceLab = () => <PlaneLab plane="s" />;
export const ZLab = () => <PlaneLab plane="z" />;

// ------------------------------------------------------------------ pole-zero plot

function PoleZero({ plane, poles, zeros, roc }: { plane: Plane; poles: C[]; zeros: C[]; roc: Roc }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const size = Math.min(w, 380);
  const far = Math.max(plane === 's' ? 2 : 1.15, ...[...poles, ...zeros].flatMap((p) => [Math.abs(p.re), Math.abs(p.im)]));
  const R = far * 1.3;
  const X = (v: number) => size / 2 + (v / R) * (size / 2 - 8);
  const Y = (v: number) => size / 2 - (v / R) * (size / 2 - 8);
  const k = (size / 2 - 8) / R;
  const clampS = (v: number) => Math.max(0, Math.min(size, X(v)));
  const ring = (r: number) => `M${X(0) + r * k} ${Y(0)}a${r * k} ${r * k} 0 1 0 ${-2 * r * k} 0a${r * k} ${r * k} 0 1 0 ${2 * r * k} 0Z`;
  const frame = `M0 0H${size}V${size}H0Z`;
  const count = (list: C[], p: C) => list.filter((q) => Math.abs(q.re - p.re) < 1e-6 && Math.abs(q.im - p.im) < 1e-6).length;
  const uniq = (list: C[]) => list.filter((p, i) => list.findIndex((q) => Math.abs(q.re - p.re) < 1e-6 && Math.abs(q.im - p.im) < 1e-6) === i);
  const c = (p: C) => `${num(p.re, 3)}${p.im ? ` ${p.im > 0 ? '+' : '−'} j${num(Math.abs(p.im), 3)}` : ''}`;
  const step = [0.5, 1, 2, 5, 10, 20].find((q) => R / q <= 4) ?? Math.ceil(R / 4);
  const ticks = Array.from({ length: 9 }, (_, i) => (i - 4) * step).filter((t) => t && Math.abs(t) < R * 0.93);
  return (
    <div ref={ref}>
      <svg width={size} height={size} role="img" className="mx-auto block rounded-md bg-well" aria-label={`Poles at ${uniq(poles).map(c).join(', ') || 'none'}. Zeros at ${uniq(zeros).map(c).join(', ') || 'none'}. ${roc.exists ? 'The region of convergence is shaded.' : 'There is no region of convergence.'}`}>
        {roc.exists && plane === 's' && <rect x={clampS(roc.lo === -Infinity ? -R * 2 : roc.lo)} width={Math.max(0, clampS(roc.hi === Infinity ? R * 2 : roc.hi) - clampS(roc.lo === -Infinity ? -R * 2 : roc.lo))} y={0} height={size} className="fill-ctrl opacity-25" />}
        {roc.exists && plane === 'z' && <path fillRule="evenodd" d={`${roc.hi === Infinity ? frame : ring(roc.hi)}${roc.lo > 0 ? ring(roc.lo) : ''}`} className="fill-ctrl opacity-25" />}
        <path d={`M0 ${Y(0)}H${size}M${X(0)} 0V${size}`} className="stroke-mute" strokeWidth={1} />
        {plane === 's' ? <path d={`M${X(0)} 0V${size}`} className="stroke-ink" strokeWidth={2} strokeDasharray="6 5" /> : <circle cx={X(0)} cy={Y(0)} r={k} fill="none" className="stroke-ink" strokeWidth={2} strokeDasharray="6 5" />}
        {ticks.map((t) => (
          <g key={t}>
            <path d={`M${X(t)} ${Y(0) - 3}v6`} className="stroke-mute" />
            <text x={X(t)} y={Y(0) + 18} textAnchor="middle" className="fill-mute text-[13px]">{num(t)}</text>
          </g>
        ))}
        <text x={size - 8} y={Y(0) - 8} textAnchor="end" className="fill-mute text-[13px]">{plane === 's' ? 'Re{s}' : 'Re{z}'}</text>
        <text x={X(0) + 8} y={16} className="fill-mute text-[13px]">{plane === 's' ? 'jω' : 'Im{z}'}</text>
        {[roc.lo, roc.hi].filter((v) => Number.isFinite(v) && (plane === 's' || v > 0)).map((v, i) => (plane === 's' ? <path key={i} d={`M${X(v)} 0V${size}`} className={roc.exists ? 'stroke-ctrl' : 'stroke-alert'} strokeWidth={1.5} /> : <circle key={i} cx={X(0)} cy={Y(0)} r={v * k} fill="none" className={roc.exists ? 'stroke-ctrl' : 'stroke-alert'} strokeWidth={1.5} />))}
        {uniq(zeros).map((p, i) => (
          <g key={i}>
            <circle cx={X(p.re)} cy={Y(p.im)} r={7} fill="none" className="stroke-data" strokeWidth={2.5} />
            {count(zeros, p) > 1 && <text x={X(p.re) + 11} y={Y(p.im) - 8} className="fill-data text-[13px] font-bold">{count(zeros, p)}</text>}
          </g>
        ))}
        {uniq(poles).map((p, i) => (
          <g key={i}>
            <path d={`M${X(p.re) - 7} ${Y(p.im) - 7}l14 14M${X(p.re) + 7} ${Y(p.im) - 7}l-14 14`} className="stroke-alert" strokeWidth={3} />
            {count(poles, p) > 1 && <text x={X(p.re) + 11} y={Y(p.im) - 8} className="fill-alert text-[13px] font-bold">{count(poles, p)}</text>}
          </g>
        ))}
      </svg>
      <p className="mt-2 flex flex-wrap justify-center gap-x-4 text-sm text-mute">
        <span><strong className="text-alert">cross</strong> pole</span>
        <span><strong className="text-data">circle</strong> zero</span>
        <span><strong className="text-ctrl">green</strong> ROC</span>
        <span>dashed: {plane === 's' ? 'jω-axis' : 'unit circle'}</span>
      </p>
    </div>
  );
}

function TimePlot({ plane, terms, name }: { plane: Plane; terms: Term[]; name: string }) {
  const size = terms.reduce((a, t) => a + Math.abs(t.c), 0) || 1;
  const g = (v: number) => signalAt(terms, plane, v);
  if (plane === 'z') {
    const pts = Array.from({ length: 17 }, (_, i) => i - 7).map((n) => ({ n, v: g(n) }));
    const cap = size * 40;
    return (
      <>
      <Plot x={[-8, 10]} y={room(pts.map((p) => Math.max(-cap, Math.min(cap, p.v))))} height={230} xName="n" ticksX={intTicks(-8, 10, 2)} label={`The sequence. ${pts.filter((p) => p.n >= -2 && p.n <= 3).map((p) => `${num(p.v)} at ${p.n}`).join(', ')}`} legend={[{ name: <M>{name}</M>, tone: 'data' }]} hover={(v) => { const p = pts.find((q) => q.n === Math.round(v)); return p ? { x: p.n, head: `n = ${num(p.n)}`, rows: [{ name: 'x[n]', value: num(p.v), tone: 'data' }] } : null; }}>
        {(f) => <Stems f={f} points={pts} tone="data" />}
      </Plot>
      <div className="scroll-x mt-3">
        <table className="font-mono text-[15px]">
          <tbody>
            {(['n', 'x[n]'] as const).map((h) => (
              <tr key={h} className="border-t border-line">
                <th scope="row" className="py-1 pr-4 text-left font-normal text-mute">{h}</th>
                {pts.filter((p) => p.n >= -4 && p.n <= 5).map((p) => <td key={p.n} className={cx('px-3 py-1 text-right', h === 'n' ? 'text-mute' : 'font-bold text-data')}>{num(h === 'n' ? p.n : p.v)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>
    );
  }
  const rates = terms.filter((t) => t.kind !== 'delta' && t.p !== 0).map((t) => Math.abs(t.p));
  const span = Math.min(8, Math.max(1.5, 4 / Math.min(...rates, 2)));
  const cap = size * 3;
  const vals = Array.from({ length: 401 }, (_, i) => -span + (2 * span * i) / 400).map(g);
  const d = terms.filter((t) => t.kind === 'delta').reduce((a, t) => a + t.c, 0);
  return (
    <Plot x={[-span, span]} y={room([...vals.map((v) => Math.max(-cap, Math.min(cap, v))), d * 1.2])} height={230} xName="t (s)" label="The signal against time" legend={[{ name: <M>{name}</M>, tone: 'data' }]} hover={(t) => ({ x: t, head: `t = ${num(t, 3)}`, rows: [{ name: 'x(t)', value: num(g(t)), tone: 'data' }] })}>
      {(f) => (
        <>
          <Curve d={curve(f, g)} tone="data" width={2.5} />
          {d !== 0 && (
            <g>
              <path d={`M${f.X(0)} ${f.Y(0)}V${f.Y(d)}`} className="stroke-addr" strokeWidth={3} />
              <path d={`M${f.X(0) - 6} ${f.Y(d) + (d > 0 ? 9 : -9)}L${f.X(0)} ${f.Y(d)}l6 ${d > 0 ? 9 : -9}`} fill="none" className="stroke-addr" strokeWidth={3} />
              <text x={f.X(0) - 10} y={f.Y(d) + 14} textAnchor="end" className="fill-addr text-[14px]">{`area ${num(d)}`}</text>
            </g>
          )}
        </>
      )}
    </Plot>
  );
}

function Verdict({ plane, roc }: { plane: Plane; roc: Roc }) {
  const edge = plane === 's' ? <><M>{'j\\omega'}</M>-axis</> : 'unit circle';
  if (!roc.exists) return <p className="text-alert"><strong>No region of convergence.</strong> The two conditions never hold together, so the transform does not exist.</p>;
  return <p className={roc.fourier ? 'text-ctrl' : 'text-addr'}>{roc.fourier ? <>The {edge} is inside the ROC, so the Fourier transform exists.</> : <>The {edge} is outside the ROC, so there is no Fourier transform.</>}</p>;
}

// ------------------------------------------------------------------ x to X

function Build({ plane, terms, onChange }: { plane: Plane; terms: Term[]; onChange: (t: Term[]) => void }) {
  const v = plane;
  const name = plane === 's' ? 'x(t)' : 'x[n]';
  const T = forward(terms, plane);
  const change = (i: number, p: Partial<Term>) => onChange(terms.map((t, j) => (j === i ? { ...t, ...p } : t)));
  const kinds: { value: Term['kind']; label: string }[] = plane === 's' ? [{ value: 'exp', label: 'exponential' }, { value: 'cos', label: 'cosine' }, { value: 'sin', label: 'sine' }, { value: 'delta', label: 'impulse' }] : [{ value: 'exp', label: 'aⁿ' }, { value: 'cos', label: 'aⁿ cosine' }, { value: 'sin', label: 'aⁿ sine' }, { value: 'delta', label: 'impulse' }];
  const live = merge(terms);
  return (
    <>
      <Panel title="Terms" aside={terms.length < 4 && <Button kind="quiet" onClick={() => onChange([...terms, E(1, plane === 's' ? -3 : 0.8)])}>Add a term</Button>}>
        <Line className="mb-4 text-lg">{`${name}=${texSignal(terms.filter((t) => t.c !== 0), plane)}`}</Line>
        <div className="grid gap-4">
          {terms.map((t, i) => (
            <div key={i} className="grid grid-cols-2 items-end gap-3 border-b border-line pb-4 sm:flex sm:flex-wrap sm:*:w-36">
              <Num label="Coefficient" value={t.c} min={-50} max={50} onChange={(c) => change(i, { c })} />
              <Select label="Kind" value={t.kind} options={kinds} onChange={(kind) => change(i, { kind, w: kind === 'cos' || kind === 'sin' ? t.w || (plane === 's' ? 3 : Math.PI / 4) : t.w })} />
              {t.kind !== 'delta' && <Num label={plane === 's' ? <>Exponent, <M>{'e^{pt}'}</M></> : <>Base <M>a</M></>} value={t.p} min={plane === 's' ? -12 : -5} max={plane === 's' ? 12 : 5} step={plane === 's' ? 1 : 0.1} onChange={(p) => { if (plane === 's' || p !== 0) change(i, { p }); }} />}
              {(t.kind === 'cos' || t.kind === 'sin') && <Num label={plane === 's' ? <M>{'\\omega_0'}</M> : <M>{'\\Omega_0'}</M>} value={t.w} min={0.1} max={plane === 's' ? 20 : Math.PI} step={plane === 's' ? 1 : 0.1} onChange={(w) => change(i, { w })} />}
              {t.kind !== 'delta' && <div className="sm:w-auto!"><Seg label="Side" value={t.side} options={[{ value: 'R', label: <M>{plane === 's' ? 'u(t)' : 'u[n]'}</M> }, { value: 'L', label: <M>{plane === 's' ? 'u(-t)' : 'u[-n-1]'}</M> }]} onChange={(side) => change(i, { side })} /></div>}
              {terms.length > 1 && <Button kind="quiet" className="justify-self-start px-2 sm:w-auto!" onClick={() => onChange(terms.filter((_, j) => j !== i))}>Remove</Button>}
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Panel title={`${plane}-plane`}><PoleZero plane={plane} poles={T.poles} zeros={T.zeros} roc={T.roc} /></Panel>
        <Panel title="Working">
          <div className="grid gap-1">
            {live.map((t, i) => {
              const one = forward([t], plane);
              return <Line key={i}>{`${texTerm(t, plane)}\\;\\leftrightarrow\\;${texRational(one, v)},\\quad ${texRoc(one.roc, plane)}`}</Line>;
            })}
            {live.length === 0 && <p className="text-mute">Everything cancels, so the signal is 0.</p>}
          </div>
          <div className="mt-3 border-t border-line pt-3">
            {!T.roc.exists && <p className="text-mute">The algebra gives a fraction, but it is not a transform of this signal:</p>}
            <Line className={cx('text-lg', !T.roc.exists && 'text-mute')}>{`${T.roc.exists ? `X(${v})=` : ''}${texRational(T, v)}`}</Line>
            <Line className={cx('text-lg', T.roc.exists ? 'text-ctrl' : 'text-alert')}>{T.roc.exists ? `\\text{ROC: }${texRoc(T.roc, plane)}` : `\\text{needs }${plane === 's' ? '\\mathrm{Re}\\{s\\}' : '|z|'}>${tex(T.roc.lo)}\\text{ and }<${tex(T.roc.hi)}`}</Line>
          </div>
          <div className="mt-2"><Verdict plane={plane} roc={T.roc} /></div>
        </Panel>
      </div>
      <Panel><TimePlot plane={plane} terms={terms} name={name} /></Panel>
    </>
  );
}

// ------------------------------------------------------------------ X back to x

function ListInput({ label, value, onChange, max, hint }: { label: string; value: number[]; onChange: (v: number[]) => void; max: number; hint: string }) {
  const [text, setText] = useState(() => value.map(toText).join(', '));
  const read = (t: string) => {
    const v = t.split(/[,\s]+/).filter(Boolean).map(parseNum);
    return v.length && v.length <= max && v.every((n) => n !== null && Math.abs(n) <= 100) ? (v as number[]) : null;
  };
  const cur = read(text);
  useEffect(() => { if (!cur || cur.join() !== value.join()) setText(value.map(toText).join(', ')); }, [value]);
  return <TextInput label={label} value={text} error={cur ? null : `Type 1 to ${max} numbers, such as 1, 5 or 1/3, 2`} hint={hint} onChange={(t) => { setText(t); const v = read(t); if (v) onChange(v); }} />;
}

function Invert({ plane, s, upd }: { plane: Plane; s: State; upd: (p: Partial<State>) => void }) {
  const v = plane;
  const N = trimPoly([...s.num].reverse());
  const D = s.poles.reduce((d, p) => mulPoly(d, [-p, 1]), [1]);
  const e = expand(N, s.poles, plane);
  const live = e.parts.filter((p) => Math.abs(p.residue) > 1e-10);
  const rocs = possibleRocs(live.length ? live.map((p) => p.pole) : [0], plane);
  const at = Math.min(s.roc, rocs.length - 1);
  const roc = rocs[at];
  const terms = e.error ? [] : invert(e, roc, plane);
  const name = plane === 's' ? 'x(t)' : 'x[n]';
  const zeros = N.length > 1 ? roots(N) : [];
  const poles = s.poles.map((p) => ({ re: p, im: 0 }));
  const X = texRational({ N, D, zeros, poles, roc }, v);
  const f = (A: number, p: number) => {
    const den = p === 0 ? v : `${v}${p < 0 ? '+' : '-'}${tex(Math.abs(p))}`;
    const size = Math.abs(A);
    const whole = Number.isInteger(Number(size.toFixed(9)));
    const top = plane === 's' ? (whole ? tex(size) : '1') : `${whole ? texCoef(size) : ''}z`;
    return `${A < 0 ? '-' : ''}${whole ? '' : `${tex(size)}\\,`}\\dfrac{${top}}{${den}}`;
  };
  return (
    <>
      <Panel>
        <div className="grid gap-x-6 md:grid-cols-2">
          <ListInput label="Numerator, highest power first" value={s.num} max={5} hint={`1, 5 means ${v} + 5`} onChange={(n) => upd({ num: n })} />
          <ListInput label="Poles, all different" value={s.poles} max={4} hint="Fractions such as 1/3 are fine" onChange={(p) => upd({ poles: p, roc: Math.min(s.roc, p.length) })} />
        </div>
        <Line className="text-lg">{`X(${v})=${X}`}</Line>
        {e.error ? <p role="alert" className="mt-3 text-alert">{e.error}</p> : (
          <div className="mt-4">
            <Seg label="Choose the region of convergence" value={at} options={rocs.map((r, i) => ({ value: i, label: <M>{texRoc(r, plane)}</M> }))} onChange={(i) => upd({ roc: i })} />
          </div>
        )}
      </Panel>
      {!e.error && (
        <>
          <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
            <Panel title={`${plane}-plane`}><PoleZero plane={plane} poles={poles} zeros={zeros} roc={roc} /></Panel>
            <Panel title="Working">
              <ol className="grid gap-3">
                <li>
                  <p className="text-mute">{plane === 's' ? (e.direct ? 'The degrees are equal, so divide first. Then use partial fractions.' : 'Partial fractions, by the cover-up rule.') : <>Expand <M>X(z)/z</M>, then multiply by <M>z</M>.</>}</p>
                  <Line>{`X(${v})=${joinTerms([...(Math.abs(e.direct) > 1e-10 ? [tex(e.direct)] : []), ...live.map((p) => f(p.residue, p.pole))])}`}</Line>
                </li>
                {live.map((p) => {
                  const right = reach(p.pole, plane) <= roc.lo;
                  const A = right ? p.residue : -p.residue;
                  return (
                    <li key={p.pole}>
                      <p className="text-mute">Pole at <M>{tex(p.pole)}</M>: the ROC is {plane === 's' ? (right ? 'to its right' : 'to its left') : right ? 'outside it' : 'inside it'}, so this term is {right ? 'right-sided' : 'left-sided, with a minus sign'}.</p>
                      <Line>{`${f(p.residue, p.pole)}\\;\\leftrightarrow\\;${texTerm(E(A, p.pole, right ? 'R' : 'L'), plane)}`}</Line>
                    </li>
                  );
                })}
              </ol>
              <Line className="mt-3 border-t border-line pt-3 text-lg text-ctrl">{`${name}=${texSignal(terms, plane)}`}</Line>
              <div className="mt-2"><Verdict plane={plane} roc={roc} /></div>
            </Panel>
          </div>
          <Panel><TimePlot plane={plane} terms={terms} name={name} /></Panel>
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ finite sequences

function Finite({ seq, onChange }: { seq: Seq; onChange: (s: Seq) => void }) {
  const f = finiteZ(seq.start, seq.values);
  const pts = seq.values.map((v, i) => ({ n: seq.start + i, v }));
  const a = Math.min(0, seq.start) - 1;
  const b = Math.max(0, seq.start + pts.length - 1) + 1;
  return (
    <>
      <Panel>
        <SeqInput label={<M>x[n]</M>} seq={seq} onChange={onChange} />
        <Line className="mt-2 text-lg">{`X(z)=\\sum_n x[n]\\,z^{-n}=${f.text}`}</Line>
        <Line className="text-lg text-ctrl">{`\\text{ROC: }${f.roc}`}</Line>
        <ul className="mt-2 grid list-disc gap-1 pl-5">
          <li>{f.excludesZero ? <>There are samples after <M>n=0</M>, so <M>z=0</M> is excluded.</> : <>There are no samples after <M>n=0</M>, so <M>z=0</M> is allowed.</>}</li>
          <li>{f.excludesInfinity ? <>There are samples before <M>n=0</M>, so <M>{'z=\\infty'}</M> is excluded.</> : <>There are no samples before <M>n=0</M>, so <M>{'z=\\infty'}</M> is allowed.</>}</li>
        </ul>
      </Panel>
      <Panel>
        <Plot x={[a, b]} y={room(seq.values, 0.25)} height={220} xName="n" ticksX={intTicks(a, b)} label={pts.map((p) => `${num(p.v)} at ${p.n}`).join(', ')} legend={[{ name: <M>x[n]</M>, tone: 'data' }]}>
          {(g) => <Stems f={g} points={pts} tone="data" labels />}
        </Plot>
      </Panel>
    </>
  );
}
