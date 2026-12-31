// Parts 4 and 5 explorers: poles, zeros and the region of convergence in the s-plane and the
// z-plane (flip any term between right- and left-sided and watch the ROC move), and inverse
// transforms by partial fractions, where the chosen ROC decides which signal you get.
import { useState } from 'react';
import { Panel, Readout, Chip } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Inline } from '../../../kit/components/Rich';
import { Narration } from '../../../kit/components/Stepper';
import { forward, expand, possibleRocs, invert, signalAt, texRational, texSignal, texRoc, type Term, type Plane, type Roc, type Poly } from '../engine/pz';
import type { C } from '../engine/fourier';
import { ACC, CY, CO, MI, Picker, Formula, Legend, stems, fmt, texNum, Verdicts } from './common';

const R = (c: number, p: number, side: 'R' | 'L' = 'R'): Term => ({ kind: 'exp', c, p, w: 0, side });

// ================================================================================================ the plane picture
export function PlaneSVG({ plane, poles, zeros, roc, size = 300 }: { plane: Plane; poles: C[]; zeros: C[]; roc: Roc; size?: number }) {
  const W = plane === 's' ? 380 : size, H = plane === 's' ? 260 : size;
  const pad = 26;
  let xr: [number, number], yr: [number, number];
  if (plane === 's') {
    const re = [...poles, ...zeros].map((p) => p.re), im = [...poles, ...zeros].map((p) => Math.abs(p.im));
    xr = [Math.min(-3.5, ...re.map((v) => v - 1)), Math.max(2.5, ...re.map((v) => v + 1))];
    const ym = Math.max(2.5, ...im.map((v) => v + 1));
    yr = [-ym, ym];
  } else {
    const r = Math.max(1.3, ...[...poles, ...zeros].map((p) => Math.hypot(p.re, p.im) * 1.2));
    xr = [-r, r]; yr = [-r, r];
  }
  const sx = (v: number) => pad + ((v - xr[0]) / (xr[1] - xr[0])) * (W - 2 * pad);
  const sy = (v: number) => H - pad - ((v - yr[0]) / (yr[1] - yr[0])) * (H - 2 * pad);
  const unit = (W - 2 * pad) / (xr[1] - xr[0]);
  const fill = 'rgb(var(--accent) / 0.16)';
  let rocShape = null;
  if (roc.exists) {
    if (plane === 's') {
      const a = Math.max(roc.lo, xr[0] - 1), b = Math.min(roc.hi, xr[1] + 1);
      rocShape = <rect x={sx(a)} y={pad - 6} width={Math.max(0, sx(b) - sx(a))} height={H - 2 * pad + 12} fill={fill} />;
    } else {
      const cx = sx(0), cy = sy(0);
      const outer = Math.min(roc.hi, 50) * unit, inner = roc.lo * unit;
      const circ = (r: number) => `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;
      rocShape = <path d={`${circ(outer)} ${inner > 0 ? circ(inner) : ''}`} fill={fill} fillRule="evenodd" />;
    }
  }
  const ticks = plane === 's' ? Array.from({ length: Math.floor(xr[1]) - Math.ceil(xr[0]) + 1 }, (_, i) => Math.ceil(xr[0]) + i) : [-2, -1, 1, 2].filter((v) => v > xr[0] && v < xr[1]);
  const count = (list: C[], p: C) => list.filter((q) => Math.abs(q.re - p.re) < 1e-6 && Math.abs(q.im - p.im) < 1e-6).length;
  const uniq = (list: C[]) => list.filter((p, i) => list.findIndex((q) => Math.abs(q.re - p.re) < 1e-6 && Math.abs(q.im - p.im) < 1e-6) === i);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full select-none" style={{ maxWidth: plane === 's' ? 520 : 360 }} role="img" aria-label={`${plane}-plane with poles, zeros and the region of convergence`}>
      <defs><clipPath id={`pc-${plane}`}><rect x={pad - 6} y={pad - 6} width={W - 2 * pad + 12} height={H - 2 * pad + 12} /></clipPath></defs>
      <g clipPath={`url(#pc-${plane})`}>
        {rocShape}
        {plane === 's' && roc.exists && Number.isFinite(roc.lo) && <line x1={sx(roc.lo)} x2={sx(roc.lo)} y1={pad - 6} y2={H - pad + 6} stroke={ACC} strokeDasharray="5 4" />}
        {plane === 's' && roc.exists && Number.isFinite(roc.hi) && <line x1={sx(roc.hi)} x2={sx(roc.hi)} y1={pad - 6} y2={H - pad + 6} stroke={ACC} strokeDasharray="5 4" />}
        {plane === 'z' && roc.exists && roc.lo > 0 && <circle cx={sx(0)} cy={sy(0)} r={roc.lo * unit} fill="none" stroke={ACC} strokeDasharray="5 4" />}
        {plane === 'z' && roc.exists && Number.isFinite(roc.hi) && <circle cx={sx(0)} cy={sy(0)} r={roc.hi * unit} fill="none" stroke={ACC} strokeDasharray="5 4" />}
      </g>
      <line x1={pad - 6} x2={W - pad + 6} y1={sy(0)} y2={sy(0)} stroke="rgb(var(--t-ink) / 0.35)" />
      <line x1={sx(0)} x2={sx(0)} y1={pad - 6} y2={H - pad + 6} stroke={plane === 's' ? MI : 'rgb(var(--t-ink) / 0.35)'} strokeWidth={plane === 's' ? 1.8 : 1} />
      {plane === 'z' && <circle cx={sx(0)} cy={sy(0)} r={unit} fill="none" stroke={MI} strokeWidth={1.6} />}
      {ticks.filter((v) => v !== 0).map((v) => <g key={v}><line x1={sx(v)} x2={sx(v)} y1={sy(0) - 3} y2={sy(0) + 3} stroke="rgb(var(--t-ink) / 0.4)" /><text x={sx(v)} y={sy(0) + 15} textAnchor="middle" fontSize="10.5" fill="rgb(var(--t-mute))" fontFamily="JetBrains Mono, monospace">{v}</text></g>)}
      <text x={W - pad + 2} y={sy(0) - 6} textAnchor="end" fontSize="11" fill="rgb(var(--t-dim))">{plane === 's' ? 'σ = Re s' : 'Re z'}</text>
      <text x={sx(0) + 6} y={pad - 10} fontSize="11" fill={plane === 's' ? MI : 'rgb(var(--t-dim))'}>{plane === 's' ? 'jω axis' : 'Im z'}</text>
      {plane === 'z' && <text x={sx(0) + unit * 0.72 + 4} y={sy(0) - unit * 0.72 - 4} fontSize="10.5" fill={MI}>|z| = 1</text>}
      {uniq(zeros).map((z, i) => <g key={`z${i}`}><circle cx={sx(z.re)} cy={sy(z.im)} r={6.5} fill="rgb(var(--t-panel))" stroke={CY} strokeWidth={2} />{count(zeros, z) > 1 && <text x={sx(z.re) + 9} y={sy(z.im) - 8} fontSize="11" fill={CY}>{count(zeros, z)}</text>}</g>)}
      {uniq(poles).map((p, i) => <g key={`p${i}`} stroke={CO} strokeWidth={2.4}><line x1={sx(p.re) - 6} x2={sx(p.re) + 6} y1={sy(p.im) - 6} y2={sy(p.im) + 6} /><line x1={sx(p.re) - 6} x2={sx(p.re) + 6} y1={sy(p.im) + 6} y2={sy(p.im) - 6} />{count(poles, p) > 1 && <text x={sx(p.re) + 9} y={sy(p.im) - 8} fontSize="11" fill={CO} stroke="none">{count(poles, p)}</text>}</g>)}
      {!roc.exists && <text x={W / 2} y={pad + 4} textAnchor="middle" fontSize="12.5" fill={CO}>no region of convergence</text>}
    </svg>
  );
}

const planeLegend = (plane: Plane) => <Legend items={[{ c: CO, label: '× poles' }, { c: CY, label: '○ zeros' }, { c: ACC, label: 'ROC', box: true }, { c: MI, label: plane === 's' ? 'jω axis (FT)' : 'unit circle (FT)' }]} />;

function TimePlot({ plane, terms }: { plane: Plane; terms: Term[] }) {
  if (plane === 's') {
    const pts = sample((t) => signalAt(terms, 's', t), -4, 4, 900);
    const vals = pts.map((p) => p[1]).filter((v) => Number.isFinite(v));
    const big = Math.min(Math.max(1, ...vals.map(Math.abs)) * 1.15, 12);
    return <Plot xr={[-4, 4]} yr={[-big, big]} h={230} w={420} xl="t" yl="x(t)" series={[{ pts, color: ACC, width: 2.2 }]} />;
  }
  const ns = Array.from({ length: 17 }, (_, i) => i - 8);
  const vs = ns.map((n) => signalAt(terms, 'z', n));
  const big = Math.min(Math.max(1, ...vs.map(Math.abs)) * 1.2, 300);
  return <Plot xr={[-8.5, 8.5]} yr={[-big, big]} h={230} w={420} xl="n" yl="x[n]" xticks={ns.filter((n) => n % 2 === 0)} extra={stems(ns.map((n, i) => ({ n, v: Math.max(-big, Math.min(big, vs[i])) })), ACC)} />;
}

// ================================================================================================ ROC explorer
interface RocPreset { label: string; from: string; terms: Term[] }
const S_PRE: Record<string, RocPreset> = {
  ex1: { label: 'e^{−2t}u(t)', from: 'Lecture 12 · Example 1 (a = 2)', terms: [R(1, -2)] },
  ex2: { label: '−e^{−2t}u(−t)', from: 'Lecture 12 · Example 2 (a = 2)', terms: [R(-1, -2, 'L')] },
  ex3: { label: '3e^{−2t}u(t) − 2e^{−t}u(t)', from: 'Lecture 12 · Example 3', terms: [R(3, -2), R(-2, -1)] },
  q3i: { label: 'e^{−2t}u(t) + e^{−3t}u(t)', from: 'Lecture 5 · Examples 1, Q3(i)', terms: [R(1, -2), R(1, -3)] },
  q3ii: { label: 'e^{−3t}u(t) + e^{2t}u(−t)', from: 'Lecture 5 · Examples 1, Q3(ii)', terms: [R(1, -3), R(1, 2, 'L')] },
  pb1: { label: '−e^{−t}u(−t)', from: 'Past paper B · Q3(a)(i), with a = 1', terms: [R(-1, -1, 'L')] },
  pb2: { label: 'e^{−t}u(−t)', from: 'Past paper B · Q3(a)(ii), with a = 1', terms: [R(1, -1, 'L')] },
  pb3: { label: '−e^{−t}u(t)', from: 'Past paper B · Q3(a)(iii), with a = 1', terms: [R(-1, -1)] },
  pb4: { label: 'e^{−2t}u(−t) + e^{−3t}u(t)', from: 'Past paper B · Q3(a)(iv)', terms: [R(1, -2, 'L'), R(1, -3)] },
  pb5: { label: 'e^{t}u(−t)', from: 'Past paper B · Q3(a)(v), with a = 1', terms: [R(1, 1, 'L')] },
  sin: { label: 'sin(2t)u(t)', from: 'Lecture 5 · Examples 1, Q2 (a = 2)', terms: [{ kind: 'sin', c: 1, p: 0, w: 2, side: 'R' }] },
  grow: { label: '5e^{−4t}u(t) − 2e^{t}u(t)', from: 'Extra practice', terms: [R(5, -4), R(-2, 1)] },
};
const Z_PRE: Record<string, RocPreset> = {
  ex1: { label: '(0.5)ⁿu[n]', from: 'Lecture 13 · Example 1 (a = 0.5)', terms: [R(1, 0.5)] },
  ex2: { label: '−(0.5)ⁿu[−n−1]', from: 'Lecture 13 · Example 2 (a = 0.5)', terms: [R(-1, 0.5, 'L')] },
  ex3: { label: '7(1/3)ⁿu[n] − 6(1/2)ⁿu[n]', from: 'Lecture 13 · Example 3', terms: [R(7, 1 / 3), R(-6, 1 / 2)] },
  e2i: { label: '(1/2)ⁿu[n] + (1/3)ⁿu[n]', from: 'Lecture 6 · Examples 2(i)', terms: [R(1, 1 / 2), R(1, 1 / 3)] },
  e2ii: { label: '(1/3)ⁿu[n] + (1/2)ⁿu[−n−1]', from: 'Lecture 6 · Examples 2(ii)', terms: [R(1, 1 / 3), R(1, 1 / 2, 'L')] },
  e2iii: { label: '(1/2)ⁿu[n] + (1/3)ⁿu[−n−1]', from: 'Lecture 6 · Examples 2(iii)', terms: [R(1, 1 / 2), R(1, 1 / 3, 'L')] },
  grow: { label: '2ⁿu[n]', from: 'Extra practice', terms: [R(1, 2)] },
  alt: { label: '(−0.8)ⁿu[n]', from: 'Extra practice', terms: [R(1, -0.8)] },
};

export function RocLab({ plane, arg = '' }: { plane: Plane; arg?: string }) {
  const PRE = plane === 's' ? S_PRE : Z_PRE;
  const [key, setKey] = useState(PRE[arg] ? arg : plane === 's' ? 'ex3' : 'ex3');
  const [terms, setTerms] = useState<Term[]>(PRE[PRE[arg] ? arg : 'ex3'].terms);
  const load = (k: string) => { if (!PRE[k]) return; setKey(k); setTerms(PRE[k].terms); };
  const flip = (i: number) => { setKey(''); setTerms(terms.map((t, j) => (j === i ? { ...t, side: t.side === 'R' ? 'L' : 'R' } : t))); };
  const tr = forward(terms, plane);
  const v = plane === 's' ? 's' : 'z';
  const right = plane === 's' ? 'u(t)' : 'u[n]', left = plane === 's' ? 'u(−t)' : 'u[−n−1]';
  const allR = terms.every((t) => t.side === 'R'), allL = terms.every((t) => t.side === 'L');
  return (
    <Panel
      title={plane === 's' ? 'Poles, zeros and the ROC in the s-plane' : 'Poles, zeros and the ROC in the z-plane'}
      sub={PRE[key]?.from ?? 'Your own combination'}
      right={<Picker value={key} onChange={load} options={[...(key === '' ? [{ v: '', label: 'Your own' }] : []), ...Object.entries(PRE).map(([k, p]) => ({ v: k, label: p.label }))]} />}
      foot={<Inline text={plane === 's'
        ? 'Each right-sided term $e^{pt}u(t)$ converges for $\\mathrm{Re}\\,s>p$ (right of its pole); each left-sided term $e^{pt}u(-t)$ for $\\mathrm{Re}\\,s<p$ (left of its pole). The ROC of the sum is the **overlap**: a half-plane or a vertical strip, never containing a pole. If it contains the $j\\omega$ axis, the Fourier transform exists.'
        : 'Each right-sided term $p^nu[n]$ converges for $|z|>|p|$ (outside its pole); each left-sided term $p^nu[-n-1]$ for $|z|<|p|$ (inside). The ROC of the sum is the **overlap**: the outside of a circle, the inside of one, or a ring — never containing a pole. If it contains the unit circle, the Fourier transform exists.'} />}
    >
      <div className="space-y-3">
        <Formula tex={`x${plane === 's' ? '(t)' : '[n]'}=${texSignal(terms, plane)}`} />
        <Formula tex={tr.roc.exists ? `X(${v})=${texRational(tr, v)},\\qquad ${texRoc(tr.roc, plane)}` : `\\text{the terms have no common ROC, so }X(${v})\\text{ does not exist}`} />
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-mute">
          <span>Each term is</span>
          {terms.map((t, i) => <Chip key={i} on={t.side === 'R'} color={t.side === 'R' ? 'ac' : 'pu'} onClick={() => flip(i)}>term {i + 1}: {t.side === 'R' ? right : left}</Chip>)}
          <span className="text-[11.5px]">(click to flip)</span>
        </div>
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <div><PlaneSVG plane={plane} poles={tr.poles} zeros={tr.zeros} roc={tr.roc} />{planeLegend(plane)}</div>
          <div><TimePlot plane={plane} terms={terms} /></div>
        </div>
        <Verdicts items={[
          { label: 'ROC exists', yes: tr.roc.exists },
          { label: plane === 's' ? 'contains the jω axis: FT exists' : 'contains |z| = 1: FT exists', yes: tr.roc.fourier },
          { label: allR ? 'right-sided (causal)' : allL ? 'left-sided' : 'two-sided', yes: allR },
        ]} />
      </div>
    </Panel>
  );
}

// ================================================================================================ inverse by partial fractions
interface PfePreset { label: string; from: string; plane: Plane; N: Poly; poles: number[]; tex: string; pick?: number }
const PFE: Record<string, PfePreset> = {
  l12: { label: '1/((s+1)(s+2))', from: 'Lecture 12 · three ROCs for one X(s)', plane: 's', N: [1], poles: [-1, -2], tex: 'X(s)=\\dfrac{1}{(s+1)(s+2)}' },
  l5: { label: '(s+5)/((s+1)(s+4))', from: 'Lecture 5 · partial-fraction example', plane: 's', N: [5, 1], poles: [-1, -4], tex: 'X(s)=\\dfrac{s+5}{(s+1)(s+4)}' },
  e2iv: { label: '(2s+4)/(s²+4s+3)', from: 'Lecture 5 · Examples 2(iv)', plane: 's', N: [4, 2], poles: [-1, -3], tex: 'X(s)=\\dfrac{2s+4}{s^2+4s+3}' },
  pasco: { label: '(s²+6s+7)/(s²+3s+2)', from: 'Past papers A and B · Q3(b)', plane: 's', N: [7, 6, 1], poles: [-1, -2], tex: 'X(s)=\\dfrac{s^2+6s+7}{s^2+3s+2}' },
  e2i: { label: '1/(s+1)', from: 'Lecture 5 · Examples 2(i) and (ii)', plane: 's', N: [1], poles: [-1], tex: 'X(s)=\\dfrac{1}{s+1}' },
  l13: { label: '(3 − ⅚z⁻¹)/((1 − ¼z⁻¹)(1 − ⅓z⁻¹))', from: 'Lecture 13 · inverse Examples 1 and 2', plane: 'z', N: [0, -5 / 6, 3], poles: [1 / 4, 1 / 3], tex: 'X(z)=\\dfrac{3-\\frac56z^{-1}}{\\left(1-\\frac14z^{-1}\\right)\\left(1-\\frac13z^{-1}\\right)}' },
  roc3: { label: '1/((1 − ⅓z⁻¹)(1 − 2z⁻¹))', from: 'Lecture 13 · three possible ROCs', plane: 'z', N: [0, 0, 1], poles: [1 / 3, 2], tex: 'X(z)=\\dfrac{1}{\\left(1-\\frac13z^{-1}\\right)\\left(1-2z^{-1}\\right)}' },
  l6: { label: 'z/(z² − 5z + 6)', from: 'Lecture 6 · inverse example', plane: 'z', N: [0, 1], poles: [2, 3], tex: 'X(z)=\\dfrac{z}{z^2-5z+6}' },
  l6b: { label: '(z + 5)/((z + 1)(z + 4))', from: 'Lecture 6 · partial-fraction example', plane: 'z', N: [5, 1], poles: [-1, -4], tex: 'X(z)=\\dfrac{z+5}{(z+1)(z+4)}' },
  lccde: { label: '(1 + ⅓z⁻¹)/(1 − ½z⁻¹)', from: 'Lecture 13 · system function of the LCCDE', plane: 'z', N: [1 / 3, 1], poles: [1 / 2], tex: 'H(z)=\\dfrac{1+\\frac13z^{-1}}{1-\\frac12z^{-1}}' },
};

export function PfeLab({ plane, arg = '' }: { plane: Plane; arg?: string }) {
  const keys = Object.keys(PFE).filter((k) => PFE[k].plane === plane);
  const [key, setKey] = useState(keys.includes(arg) ? arg : keys[0]);
  const p = PFE[key];
  const rocs = possibleRocs(p.poles, plane);
  const [pick, setPick] = useState(rocs.length - 1);
  const i = Math.min(pick, rocs.length - 1);
  const e = expand(p.N, p.poles, plane);
  const terms = invert(e, rocs[i], plane);
  const v = plane === 's' ? 's' : 'z';
  const D = p.poles.reduce<Poly>((d, q) => { const out = new Array(d.length + 1).fill(0); d.forEach((c, j) => { out[j] -= q * c; out[j + 1] += c; }); return out; }, [1]);
  const tr = { N: p.N, D, zeros: [], poles: p.poles.map((q) => ({ re: q, im: 0 })), roc: rocs[i] };
  const zeros = forward(terms.length ? terms : [R(0, 0)], plane).zeros;
  const fac = (q: number) => `(${v}${q < 0 ? '+' : '-'}${texNum(Math.abs(q))})`;
  const cz = (c: number) => (Math.abs(c - 1) < 1e-12 ? '' : Math.abs(c + 1) < 1e-12 ? '-' : `${texNum(c)}\\,`);
  const parts = e.parts.map((q) => (plane === 's' ? `\\dfrac{${texNum(q.residue)}}{${v}${q.pole < 0 ? '+' : '-'}${texNum(Math.abs(q.pole))}}` : `\\dfrac{${cz(q.residue)}z}{z${q.pole < 0 ? '+' : '-'}${texNum(Math.abs(q.pole))}}`));
  const pfeTex = `${p.tex.split('=')[0]}=${Math.abs(e.direct) > 1e-12 ? `${texNum(e.direct)}+` : ''}${parts.join('+').replace(/\+\\dfrac\{-/g, '-\\dfrac{')}`;
  const cover = e.parts.map((q) => plane === 's'
    ? `$A = \\big[${fac(q.pole)}X(s)\\big]_{s=${texNum(q.pole)}} = ${texNum(q.residue)}$`
    : `$A = \\big[${fac(q.pole)}\\tfrac{X(z)}{z}\\big]_{z=${texNum(q.pole)}} = ${texNum(q.residue)}$`).join(', ');
  const directLine = Math.abs(e.direct) > 1e-12 ? (plane === 's' ? `Long division leaves the constant $${texNum(e.direct)}$, which inverts to $${texNum(e.direct)}\\,\\delta(t)$. ` : `The pole of $X(z)/z$ at $z=0$ gives $${texNum(e.direct)}\\,\\delta[n]$. `) : '';
  const sided = e.parts.map((q) => {
    const inside = plane === 's' ? q.pole <= rocs[i].lo : Math.abs(q.pole) <= rocs[i].lo;
    return `pole ${fmt(q.pole)} is ${plane === 's' ? (inside ? 'left of' : 'right of') : inside ? 'inside' : 'outside'} the ROC → ${inside ? 'right-sided' : 'left-sided'}`;
  });
  const allR = terms.filter((t) => t.kind !== 'delta').every((t) => t.side === 'R');
  const allL = terms.filter((t) => t.kind !== 'delta').every((t) => t.side === 'L');
  return (
    <Panel
      title={plane === 's' ? 'Inverse Laplace transform: same X(s), different ROC, different signal' : 'Inverse z-transform: same X(z), different ROC, different sequence'}
      sub={p.from}
      right={<Picker value={key} onChange={(k) => { setKey(k); setPick(possibleRocs(PFE[k].poles, plane).length - 1); }} options={keys.map((k) => ({ v: k, label: PFE[k].label }))} />}
      foot={<Inline text={plane === 's'
        ? 'Split $X(s)$ into simple fractions $\\dfrac{A}{s-p}$ (long-divide first if the top has the same degree as the bottom). Then each fraction is $Ae^{pt}u(t)$ if the ROC lies to the **right** of $p$, or $-Ae^{pt}u(-t)$ if it lies to the **left**. The algebra is the same for every ROC; only the last step changes.'
        : 'Expand $X(z)/z$ (not $X(z)$) in partial fractions so each term becomes $\\dfrac{Az}{z-p}$. Then each term is $Ap^nu[n]$ if the ROC is **outside** $|z|=|p|$, or $-Ap^nu[-n-1]$ if it is **inside**. A pole at the origin of $X(z)/z$ gives an impulse $\\delta[n]$.'} />}
    >
      <div className="space-y-3">
        <Formula tex={p.tex} />
        <Formula tex={pfeTex} />
        <Narration>{`${directLine}Cover-up: ${cover}.`}</Narration>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-ink-mute">Choose the ROC</span>
          {rocs.map((r, j) => <Chip key={j} on={j === i} onClick={() => setPick(j)}><Inline text={`$${texRoc(r, plane)}$`} /></Chip>)}
        </div>
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <div><PlaneSVG plane={plane} poles={tr.poles} zeros={zeros.length && terms.length ? zeros : []} roc={rocs[i]} />{planeLegend(plane)}</div>
          <div className="space-y-2">
            <TimePlot plane={plane} terms={terms} />
            <div className="space-y-1 text-[12.5px] text-ink-dim">{sided.map((t, j) => <div key={j}>• {t}</div>)}</div>
          </div>
        </div>
        <Formula tex={`x${plane === 's' ? '(t)' : '[n]'}=${texSignal(terms, plane)}`} className="rounded-lg border border-accent/30 bg-accent/[0.05]" />
        {plane === 'z' && (
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 9 }, (_, j) => j - 3).map((n) => <Readout key={n} label={`x[${n}]`} value={fmt(signalAt(terms, 'z', n))} tone={n >= 0 ? 'ac' : 'ink'} />)}
          </div>
        )}
        <Verdicts items={[
          { label: allR ? 'right-sided (causal)' : allL ? 'left-sided (anti-causal)' : 'two-sided', yes: allR },
          { label: plane === 's' ? 'ROC contains jω axis: FT exists' : 'ROC contains |z| = 1: FT exists', yes: rocs[i].fourier },
        ]} />
      </div>
    </Panel>
  );
}
