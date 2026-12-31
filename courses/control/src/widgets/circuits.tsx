// Circuit drawings (time domain or s-domain labels) and the impedance workbench for the RLC lesson.
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { TexLabel } from './svgKit';
import { Tex } from '../components/Tex';
import { Slider, Seg } from '../components/ui';
import { createSimStore, PZItem } from '../store/sim';
import { SPlane } from '../components/SPlane';
import { ResponsePlot } from '../components/ResponsePlot';
import { fmt, fmtTeX } from '../math/format';

const INK = 'rgb(var(--t-ink) / 0.82)';
const GOLD = 'rgb(var(--t-au))';
type Pt = [number, number];

const line = (pts: Pt[], color = INK, w = 1.5, key?: string) => (
  <path key={key} d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')} fill="none" stroke={color} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
);

function ResH({ x1, x2, y, hl }: { x1: number; x2: number; y: number; hl?: boolean }) {
  const n = 6, seg = (x2 - x1 - 12) / n;
  const pts: Pt[] = [[x1, y], [x1 + 6, y]];
  for (let i = 0; i < n; i++) pts.push([x1 + 6 + seg * (i + 0.5), y + (i % 2 ? 6 : -6)]);
  pts.push([x2 - 6, y], [x2, y]);
  return line(pts, hl ? GOLD : INK, hl ? 2 : 1.5);
}
function ResV({ x, y1, y2, hl }: { x: number; y1: number; y2: number; hl?: boolean }) {
  const n = 6, seg = (y2 - y1 - 12) / n;
  const pts: Pt[] = [[x, y1], [x, y1 + 6]];
  for (let i = 0; i < n; i++) pts.push([x + (i % 2 ? 6 : -6), y1 + 6 + seg * (i + 0.5)]);
  pts.push([x, y2 - 6], [x, y2]);
  return line(pts, hl ? GOLD : INK, hl ? 2 : 1.5);
}
function IndH({ x1, x2, y, hl }: { x1: number; x2: number; y: number; hl?: boolean }) {
  const n = 4, r = (x2 - x1 - 8) / (2 * n);
  let d = `M${x1} ${y} L${x1 + 4} ${y}`;
  for (let i = 0; i < n; i++) d += ` a${r} ${r} 0 0 1 ${2 * r} 0`;
  d += ` L${x2} ${y}`;
  return <path d={d} fill="none" stroke={hl ? GOLD : INK} strokeWidth={hl ? 2 : 1.5} />;
}
function IndV({ x, y1, y2, hl }: { x: number; y1: number; y2: number; hl?: boolean }) {
  const n = 4, r = (y2 - y1 - 8) / (2 * n);
  let d = `M${x} ${y1} L${x} ${y1 + 4}`;
  for (let i = 0; i < n; i++) d += ` a${r} ${r} 0 0 1 0 ${2 * r}`;
  d += ` L${x} ${y2}`;
  return <path d={d} fill="none" stroke={hl ? GOLD : INK} strokeWidth={hl ? 2 : 1.5} />;
}
function CapV({ x, y1, y2, hl }: { x: number; y1: number; y2: number; hl?: boolean }) {
  const m = (y1 + y2) / 2, c = hl ? GOLD : INK, w = hl ? 2 : 1.5;
  return (
    <g>
      {line([[x, y1], [x, m - 5]], c, w)}
      {line([[x - 12, m - 5], [x + 12, m - 5]], c, 2.2)}
      {line([[x - 12, m + 5], [x + 12, m + 5]], c, 2.2)}
      {line([[x, m + 5], [x, y2]], c, w)}
    </g>
  );
}
function VSrc({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  const m = (y1 + y2) / 2;
  return (
    <g>
      {line([[x, y1], [x, m - 14]])}
      <circle cx={x} cy={m} r={14} fill="rgb(var(--t-bg))" stroke="rgb(var(--t-deep))" strokeWidth={1.6} />
      <text x={x - 3.5} y={m - 3} fill="rgb(var(--t-deep))" fontSize={11} fontWeight={700}>+</text>
      <text x={x - 3} y={m + 10} fill="rgb(var(--t-deep))" fontSize={12} fontWeight={700}>−</text>
      {line([[x, m + 14], [x, y2]])}
    </g>
  );
}
function ISrc({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  const m = (y1 + y2) / 2;
  return (
    <g>
      {line([[x, y1], [x, m - 14]])}
      <circle cx={x} cy={m} r={14} fill="rgb(var(--t-bg))" stroke="rgb(var(--t-deep))" strokeWidth={1.6} />
      {line([[x, m + 8], [x, m - 7]], 'rgb(var(--t-deep))', 1.6)}
      <path d={`M${x - 4} ${m - 3}L${x} ${m - 9}L${x + 4} ${m - 3}`} fill="none" stroke="rgb(var(--t-deep))" strokeWidth={1.6} />
      {line([[x, m + 14], [x, y2]])}
    </g>
  );
}
/** + and − marks with a label, showing where an output voltage is measured. */
function VMark({ x, yTop, yBot, tex, lx }: { x: number; yTop: number; yBot: number; tex: string; lx?: number }) {
  return (
    <g>
      <text x={x - 4} y={yTop} fill={GOLD} fontSize={13} fontWeight={700}>+</text>
      <text x={x - 3.5} y={yBot} fill={GOLD} fontSize={14} fontWeight={700}>−</text>
      <TexLabel x={lx ?? x + 24} y={(yTop + yBot) / 2} tex={tex} w={60} h={18} color={GOLD} size={13} />
    </g>
  );
}
function IArrow({ x1, x2, y, tex }: { x1: number; x2: number; y: number; tex: string }) {
  return (
    <g>
      {line([[x1, y - 9], [x2, y - 9]], GOLD, 1.6)}
      <path d={`M${x2 - 6} ${y - 13}L${x2} ${y - 9}L${x2 - 6} ${y - 5}`} fill="none" stroke={GOLD} strokeWidth={1.6} />
      <TexLabel x={(x1 + x2) / 2} y={y - 21} tex={tex} w={50} h={16} color={GOLD} size={12.5} />
    </g>
  );
}
const lab = (x: number, y: number, tex: string, key: string, color = 'rgb(var(--t-ink))') => <TexLabel key={key} x={x} y={y} tex={tex} w={70} h={22} size={12.5} color={color} />;

export type CircuitName = 'series' | 'rc' | 'rl' | 'parallel' | 'l-rc' | 'two-rc';
export type SeriesOut = 'vc' | 'vr' | 'vl' | 'i';

/** One of the lesson's circuits, with time-domain or s-domain labels and the output marked. */
export function Circuit({ name, out = 'vc', sdom = false }: { name: CircuitName; out?: string; sdom?: boolean }) {
  const T = 40, Bt = 140;
  const src = sdom ? 'V(s)' : 'v(t)';
  const Lt = sdom ? 'Ls' : 'L', Ct = sdom ? '\\tfrac{1}{Cs}' : 'C';
  let w = 380;
  const g: ReactNode[] = [];
  if (name === 'series') {
    g.push(<VSrc key="v" x={40} y1={T} y2={Bt} />);
    g.push(line([[40, T], [80, T]], INK, 1.5, 'w1'), <ResH key="r" x1={80} x2={140} y={T} hl={out === 'vr'} />, lab(110, T - 18, 'R', 'rl'));
    g.push(line([[140, T], [180, T]], INK, 1.5, 'w2'), <IndH key="l" x1={180} x2={240} y={T} hl={out === 'vl'} />, lab(210, T - 18, Lt, 'll'));
    g.push(line([[240, T], [320, T]], INK, 1.5, 'w3'), <CapV key="c" x={320} y1={T} y2={Bt} hl={out === 'vc'} />, lab(sdom ? 286 : 294, 90, Ct, 'cl'));
    g.push(line([[320, Bt], [40, Bt]], INK, 1.5, 'w4'));
    if (out === 'vc') g.push(<VMark key="o" x={340} yTop={T + 26} yBot={Bt - 14} tex={sdom ? 'V_C(s)' : 'v_C'} lx={360} />);
    if (out === 'vr') g.push(<g key="o"><text x={74} y={T + 22} fill={GOLD} fontSize={13} fontWeight={700}>+</text><text x={138} y={T + 22} fill={GOLD} fontSize={14} fontWeight={700}>−</text><TexLabel x={110} y={T + 22} tex={sdom ? 'V_R(s)' : 'v_R'} w={60} h={18} color={GOLD} size={13} /></g>);
    if (out === 'vl') g.push(<g key="o"><text x={174} y={T + 24} fill={GOLD} fontSize={13} fontWeight={700}>+</text><text x={238} y={T + 24} fill={GOLD} fontSize={14} fontWeight={700}>−</text><TexLabel x={210} y={T + 24} tex={sdom ? 'V_L(s)' : 'v_L'} w={60} h={18} color={GOLD} size={13} /></g>);
    if (out === 'i') g.push(<IArrow key="o" x1={256} x2={300} y={T} tex={sdom ? 'I(s)' : 'i(t)'} />);
  } else if (name === 'rc') {
    w = 340;
    g.push(<VSrc key="v" x={40} y1={T} y2={Bt} />);
    g.push(line([[40, T], [100, T]], INK, 1.5, 'w1'), <ResH key="r" x1={100} x2={170} y={T} />, lab(135, T - 18, 'R', 'rl'));
    g.push(line([[170, T], [280, T]], INK, 1.5, 'w2'), <CapV key="c" x={280} y1={T} y2={Bt} hl />, lab(sdom ? 246 : 254, 90, Ct, 'cl'));
    g.push(line([[280, Bt], [40, Bt]], INK, 1.5, 'w3'), <VMark key="o" x={300} yTop={T + 26} yBot={Bt - 14} tex={sdom ? 'V_C(s)' : 'v_C'} lx={320} />);
  } else if (name === 'rl') {
    w = 340;
    g.push(<VSrc key="v" x={40} y1={T} y2={Bt} />);
    g.push(line([[40, T], [100, T]], INK, 1.5, 'w1'), <ResH key="r" x1={100} x2={170} y={T} />, lab(135, T - 18, 'R', 'rl'));
    g.push(line([[170, T], [280, T]], INK, 1.5, 'w2'), <IndV key="l" x={280} y1={T + 14} y2={Bt - 14} />, line([[280, T], [280, T + 14]], INK, 1.5, 'w2b'), line([[280, Bt - 14], [280, Bt]], INK, 1.5, 'w2c'), lab(308, 90, Lt, 'll'));
    g.push(line([[280, Bt], [40, Bt]], INK, 1.5, 'w3'), <IArrow key="o" x1={196} x2={240} y={T} tex={sdom ? 'I(s)' : 'i(t)'} />);
  } else if (name === 'parallel') {
    w = 392;
    g.push(<ISrc key="i" x={40} y1={T} y2={Bt} />);
    g.push(line([[40, T], [320, T]], INK, 1.5, 'w1'), line([[40, Bt], [320, Bt]], INK, 1.5, 'w2'));
    g.push(<ResV key="r" x={110} y1={T} y2={Bt} />, lab(134, 90, 'R', 'rl'));
    g.push(line([[190, T], [190, T + 14]], INK, 1.5, 'w3'), <IndV key="l" x={190} y1={T + 14} y2={Bt - 14} />, line([[190, Bt - 14], [190, Bt]], INK, 1.5, 'w4'), lab(216, 90, Lt, 'll'));
    g.push(<CapV key="c" x={270} y1={T} y2={Bt} />, lab(sdom ? 298 : 292, 90, Ct, 'cl'));
    g.push(<circle key="t1" cx={322} cy={T} r={2.6} fill={INK} />, <circle key="t2" cx={322} cy={Bt} r={2.6} fill={INK} />);
    g.push(<VMark key="o" x={338} yTop={T + 26} yBot={Bt - 14} tex={sdom ? 'V(s)' : 'v(t)'} lx={362} />);
  } else if (name === 'l-rc') {
    g.push(<VSrc key="v" x={40} y1={T} y2={Bt} />);
    g.push(line([[40, T], [90, T]], INK, 1.5, 'w1'), <IndH key="l" x1={90} x2={160} y={T} />, lab(125, T - 18, Lt, 'll'));
    g.push(line([[160, T], [310, T]], INK, 1.5, 'w2'), <ResV key="r" x={220} y1={T} y2={Bt} />, lab(244, 90, 'R', 'rl'));
    g.push(<CapV key="c" x={310} y1={T} y2={Bt} hl />, lab(sdom ? 282 : 288, 90, Ct, 'cl'), line([[310, Bt], [40, Bt]], INK, 1.5, 'w3'));
    g.push(<VMark key="o" x={330} yTop={T + 26} yBot={Bt - 14} tex={sdom ? 'V_o(s)' : 'v_o'} lx={352} />);
  } else if (name === 'two-rc') {
    w = 400;
    g.push(<VSrc key="v" x={40} y1={T} y2={Bt} />);
    g.push(line([[40, T], [80, T]], INK, 1.5, 'w1'), <ResH key="r1" x1={80} x2={140} y={T} />, lab(110, T - 18, 'R_1', 'r1l'));
    g.push(line([[140, T], [210, T]], INK, 1.5, 'w2'), <CapV key="c1" x={180} y1={T} y2={Bt} />, lab(sdom ? 150 : 158, 90, sdom ? '\\tfrac{1}{C_1s}' : 'C_1', 'c1l'));
    g.push(<circle key="na" cx={180} cy={T} r={2.6} fill={INK} />, lab(180, T - 18, 'V_A', 'nal', 'rgb(var(--t-ink) / 0.6)'));
    g.push(<ResH key="r2" x1={210} x2={270} y={T} />, lab(240, T - 18, 'R_2', 'r2l'), line([[270, T], [330, T]], INK, 1.5, 'w3'));
    g.push(<CapV key="c2" x={330} y1={T} y2={Bt} hl />, lab(sdom ? 300 : 308, 90, sdom ? '\\tfrac{1}{C_2s}' : 'C_2', 'c2l'), line([[330, Bt], [40, Bt]], INK, 1.5, 'w4'));
    g.push(<VMark key="o" x={350} yTop={T + 26} yBot={Bt - 14} tex={sdom ? 'V_2(s)' : 'v_2'} lx={372} />);
  }
  return (
    <figure className="my-4 rounded-xl border border-ink/[0.08] bg-bg px-2 py-1">
      <div className="mx-auto" style={{ maxWidth: (w + 16) * 1.3 }}>
        <svg viewBox={`0 0 ${w + 16} 160`} className="h-auto w-full" role="img" aria-label={`${name} circuit`}>
          <g transform="translate(16,0)">{g}</g>
          {lab(18, 90, name === 'parallel' ? (sdom ? 'I(s)' : 'i(t)') : src, 'src', 'rgb(var(--t-deep))')}
        </svg>
      </div>
    </figure>
  );
}

// ------------------------------------------------------------------------------------------------
// Impedance workbench: a series RLC circuit, any output, live transfer function and step response
// ------------------------------------------------------------------------------------------------
const OUTS: { v: SeriesOut; label: string; z: string; zs: string }[] = [
  { v: 'vc', label: 'V_C', z: '\\frac{1}{Cs}', zs: 'capacitor' },
  { v: 'vr', label: 'V_R', z: 'R', zs: 'resistor' },
  { v: 'vl', label: 'V_L', z: 'Ls', zs: 'inductor' },
  { v: 'i', label: 'I', z: '', zs: 'current' },
];

export function RLCWorkbench() {
  const [out, setOut] = useState<SeriesOut>('vc');
  const [R, setR] = useState(2), [L, setL] = useState(1), [C, setC] = useState(0.2);
  const a1 = R / L, a0 = 1 / (L * C);
  const state = () => {
    // numerator: Vc → 1/LC;  VR → (R/L)s;  VL → s²;  I → (1/L)s
    const gain = out === 'vc' ? a0 : out === 'vr' ? a1 : out === 'vl' ? 1 : 1 / L;
    const items: PZItem[] = [{ id: 'p', type: 'pole', kind: 'pair', re: -a1 / 2, q: a0 - (a1 * a1) / 4 }];
    if (out === 'vr' || out === 'i') items.push({ id: 'z', type: 'zero', kind: 'real', re: 0, q: 0 });
    if (out === 'vl') items.push({ id: 'z', type: 'zero', kind: 'pair', re: 0, q: 0 });
    const span = Math.max(4, 2.6 * Math.max(Math.sqrt(Math.abs(a0)), a1));
    return { items, gain, normalize: false, view: { cx: -span * 0.32, cy: 0, span, spanY: span * 0.9 } };
  };
  const store = useMemo(() => createSimStore({ ...state(), showSigma: false, showZeta: false }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { store.update(state()); }, [out, R, L, C]); // eslint-disable-line react-hooks/exhaustive-deps
  const wn = Math.sqrt(a0), zeta = (R / 2) * Math.sqrt(C / L);
  const n = (x: number) => fmtTeX(x, 3);
  const den = `s^2+${n(a1)}s+${n(a0)}`;
  const steps: Record<SeriesOut, string[]> = {
    vc: ['\\frac{V_C}{V}=\\frac{\\frac{1}{Cs}}{R+Ls+\\frac{1}{Cs}}', '=\\frac{1}{LCs^2+RCs+1}', `=\\frac{1/LC}{s^2+\\frac{R}{L}s+\\frac{1}{LC}}=\\frac{${n(a0)}}{${den}}`],
    vr: ['\\frac{V_R}{V}=\\frac{R}{R+Ls+\\frac{1}{Cs}}', '=\\frac{RCs}{LCs^2+RCs+1}', `=\\frac{\\frac{R}{L}s}{s^2+\\frac{R}{L}s+\\frac{1}{LC}}=\\frac{${n(a1)}s}{${den}}`],
    vl: ['\\frac{V_L}{V}=\\frac{Ls}{R+Ls+\\frac{1}{Cs}}', '=\\frac{LCs^2}{LCs^2+RCs+1}', `=\\frac{s^2}{s^2+\\frac{R}{L}s+\\frac{1}{LC}}=\\frac{s^2}{${den}}`],
    i: ['\\frac{I}{V}=\\frac{1}{Z(s)}=\\frac{1}{R+Ls+\\frac{1}{Cs}}', '=\\frac{Cs}{LCs^2+RCs+1}', `=\\frac{\\frac{1}{L}s}{s^2+\\frac{R}{L}s+\\frac{1}{LC}}=\\frac{${n(1 / L)}s}{${den}}`],
  };
  const kind = zeta < 1e-6 ? 'undamped (it oscillates for ever)' : zeta < 1 ? 'underdamped (overshoot and ringing)' : Math.abs(zeta - 1) < 1e-3 ? 'critically damped' : 'overdamped (slow, no overshoot)';
  const finals: Record<SeriesOut, string> = {
    vc: 'Its final value is 1: in steady state no current flows, so the whole source voltage sits across the capacitor.',
    vr: 'It ends at 0: once the capacitor has charged, no current flows, so there is no voltage across R.',
    vl: 'It jumps to 1 at once (the inductor resists the sudden change) and decays to 0.',
    i: 'The current rises and dies away to 0 — the capacitor blocks steady (DC) current.',
  };
  return (
    <figure className="not-prose my-6 rounded-xl border border-ink/[0.08] bg-bg-panel p-3">
      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-dim">
        <span>Output:</span>
        <Seg value={out} onChange={setOut} options={OUTS.map((o) => ({ v: o.v, label: <Tex>{o.label}</Tex> }))} size="sm" />
      </div>
      <Circuit name="series" out={out} sdom />
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
        <Slider value={R} min={0} max={10} step={0.01} onChange={setR} label={<span className="font-serif italic text-[14px]">R</span>} display={`${fmt(R, 3)} Ω`} accent="au" />
        <Slider value={L} min={0.1} max={4} step={0.01} onChange={setL} label={<span className="font-serif italic text-[14px]">L</span>} display={`${fmt(L, 3)} H`} accent="cy" />
        <Slider value={C} min={0.02} max={1} step={0.005} onChange={setC} label={<span className="font-serif italic text-[14px]">C</span>} display={`${fmt(C, 3)} F`} accent="mi" />
      </div>
      <div className="mt-2 space-y-0.5 overflow-x-auto rounded-lg border border-ink/[0.06] bg-bg px-3 py-2 text-[14px]">
        <div className="text-[12px] text-ink-mute">Total impedance <Tex>{'Z(s)=R+Ls+\\tfrac{1}{Cs}'}</Tex>. Voltage divider: output impedance over total.</div>
        {steps[out].map((x, i) => <div key={i} className="py-0.5"><Tex>{`\\displaystyle ${x}`}</Tex></div>)}
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <SPlane store={store} height={210} interactive={false} compact />
        <ResponsePlot store={store} height={210} compact />
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-ink-mute">
        <span className="font-mono text-ink-dim">ωn = 1/√(LC) = {fmt(wn, 3)} rad/s · ζ = (R/2)√(C/L) = {fmt(zeta, 3)}</span> — {kind}. The step response is for a 1 V step. {finals[out]} The poles are the same for every output; only the zeros (and so the numerator) change.
      </figcaption>
    </figure>
  );
}
