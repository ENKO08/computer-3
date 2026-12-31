// The density lab: probability is area under the curve. Shade P(a < X < b), shrink an interval to a
// point to see why P(X = a) = 0, condition on part of the line, or find the constant that makes the
// total area 1.
import { useState } from 'react';
import { Panel, Seg, Slider, Readout, Btn, Icon } from '../../../kit/components/ui';
import { Plot, sample } from '../../../kit/components/Plot';
import { Tex } from '../../../kit/components/Tex';
import { Inline } from '../../../kit/components/Rich';
import { PDFS, CONSTANTS, PdfPreset } from '../engine/data';
import { area, simpson, fmtP } from '../engine/prob';
import { ACC, CY, CO, Picker, Formula, REL, Rel, both, n4 } from './common';

type Mode = 'area' | 'cond' | 'point' | 'const';
const AREA_KEYS = ['ex3', 'ex4', 'call', 'rain', 'vee', 'valve', 't2d6', 'mail', 'u13', 'hinge', 'rod', 'assembly', 'u030', 'twoblock', 'ex7', 'tri', 'try4', 'sq', 'motor', 'profit', 'kx', 'inv9', 'react', 'u22', 'exp1', 'shelf', 'half', 'cube', 'dome', 'gaps', 'pepsi', 'clear', 'exp3', 'gam'];
const COND_KEYS = ['u030', 'exp1', 'sq', 'kx', 'u22', 'try4', 'half', 'call'];

const prob = (d: PdfPreset, a: number, b: number) => (d.F ? Math.max(0, d.F(b) - d.F(a)) : area(d, a, b));
const step = (d: PdfPreset) => (d.xr[1] - d.xr[0]) / 400;
const r = (x: number, d: PdfPreset) => { const s = step(d) * 4; return Math.round(x / s) * s; };
const fx = (x: number) => String(+x.toPrecision(4));

export function PdfLab({ arg = '' }: { arg?: string }) {
  const parts = arg.split(':');
  const isConst = parts[0] === 'const';
  const k0 = isConst ? 'ex3' : PDFS[parts[0]] ? parts[0] : 'ex3';
  const m0: Mode = isConst ? 'const' : (['area', 'cond', 'point'] as Mode[]).includes(parts[1] as Mode) ? (parts[1] as Mode) : 'area';
  const [mode, setMode] = useState<Mode>(m0);
  const [key, setKey] = useState(k0);
  const [ckey, setCkey] = useState(isConst && CONSTANTS[parts[1]] ? parts[1] : 'ce4x');
  const nums = parts.slice(2).map(Number);
  const d = PDFS[key];
  return (
    <Panel
      title={{ area: 'Probability is area under the density', cond: 'Conditional probability as a ratio of areas', point: 'Why P(X = a) = 0 for a continuous variable', const: 'Find the constant: make the total area 1' }[mode]}
      sub={mode === 'const' ? CONSTANTS[ckey].from : d.from}
      right={<Seg size="sm" value={mode} onChange={setMode} options={[{ v: 'area', label: 'Area' }, { v: 'cond', label: 'Given…' }, { v: 'point', label: 'A point' }, { v: 'const', label: 'Constant' }]} />}
      foot={{
        area: <Inline text="Drag on the chart or use the sliders. For a continuous variable it makes no difference whether the ends are included: $P(a<X<b)=P(a\le X\le b)$." />,
        cond: <Inline text="Knowing the condition throws away the rest of the line: the light region becomes the whole world, and the answer is the share of it that is dark — $P(A\mid B)=P(A\cap B)/P(B)$." />,
        point: <Inline text="A single point has width 0, so the area above it is 0 — even though the density there is not 0. Only intervals carry probability." />,
        const: <Inline text="The constant stretches the whole curve up or down, so the area scales with it. Exactly one value makes the area 1." />,
      }[mode]}
    >
      {mode === 'const' ? <ConstView k={ckey} setK={setCkey} />
        : mode === 'cond' ? <CondView k={COND_KEYS.includes(key) ? key : 'u030'} setK={setKey} init={parts[1] === 'cond' ? parts.slice(2) : []} />
        : mode === 'point' ? <PointView k={key} setK={setKey} at={parts[1] === 'point' && Number.isFinite(nums[0]) ? nums[0] : undefined} />
        : <AreaView k={key} setK={setKey} a0={parts[1] === 'area' && Number.isFinite(nums[0]) ? nums[0] : d.a} b0={parts[1] === 'area' && Number.isFinite(nums[1]) ? nums[1] : d.b} />}
    </Panel>
  );
}

function Curve({ d, shade, light, extra, onPointer, h = 250, marks }: { d: PdfPreset; shade: [number, number][]; light?: [number, number][]; extra?: { v: number; label?: string; color?: string }[]; onPointer?: (x: number, kind: string) => void; h?: number; marks?: { x: number; y: number }[] }) {
  const lo = Math.max(d.xr[0], d.lo), hi = Math.min(d.xr[1], Number.isFinite(d.hi) ? d.hi : d.xr[1]);
  const pts = sample(d.f, d.xr[0], d.xr[1], 600);
  const piece = (a: number, b: number) => { const A = Math.max(a, lo), B = Math.min(b, hi); return A < B ? sample(d.f, A, B, 240) : []; };
  return (
    <Plot
      xr={d.xr} yr={d.yr} h={h} xl="x" yl="f(x)"
      areas={[...(light ?? []).map(([a, b]) => ({ pts: piece(a, b), color: CY, opacity: 0.16 })), ...shade.map(([a, b]) => ({ pts: piece(a, b), color: ACC, opacity: 0.42 }))]}
      series={[{ pts, color: '#E6EDF3', width: 2.2 }]}
      vlines={[...(extra ?? []).map((e) => ({ v: e.v, label: e.label, color: e.color ?? 'rgba(255,255,255,0.5)' })), ...(d.kinks ?? []).map((v) => ({ v, color: 'rgba(255,255,255,0.12)' }))]}
      dots={marks?.map((m) => ({ x: m.x, y: m.y, r: 4, color: ACC }))}
      onPointer={onPointer ? (x, _y, kind) => onPointer(x, kind) : undefined}
    />
  );
}

function AreaView({ k, setK, a0, b0 }: { k: string; setK: (k: string) => void; a0: number; b0: number }) {
  const d = PDFS[k];
  const [a, setA] = useState(a0);
  const [b, setB] = useState(b0);
  const [outside, setOutside] = useState(false);
  const [drag, setDrag] = useState<'a' | 'b' | null>(null);
  const pick = (v: string) => { setK(v); setA(PDFS[v].a); setB(PDFS[v].b); setOutside(false); };
  const A = Math.min(a, b), B = Math.max(a, b);
  const pin = prob(d, A, B);
  const p = outside ? 1 - pin : pin;
  const supHi = Number.isFinite(d.hi) ? d.hi : d.xr[1];
  const onPointer = (x: number, kind: string) => {
    const xx = Math.max(d.xr[0], Math.min(d.xr[1], r(x, d)));
    if (kind === 'down') { const w = Math.abs(xx - a) < Math.abs(xx - b) ? 'a' : 'b'; setDrag(w); (w === 'a' ? setA : setB)(xx); }
    else if (kind === 'move' && drag) (drag === 'a' ? setA : setB)(xx);
    else if (kind === 'up' || kind === 'leave') setDrag(null);
  };
  const lo = d.xr[0], hiX = d.xr[1];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Picker value={k} onChange={pick} options={AREA_KEYS.map((v) => ({ v, label: PDFS[v].label }))} />
        <Seg size="sm" value={outside ? 'out' : 'in'} onChange={(v) => setOutside(v === 'out')} options={[{ v: 'in', label: 'Inside a … b' }, { v: 'out', label: 'Outside' }]} />
      </div>
      <Formula tex={d.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <Curve d={d} shade={outside ? [[lo, A], [B, hiX]] : [[A, B]]} extra={[{ v: A, label: `a = ${fx(A)}`, color: ACC }, { v: B, label: `b = ${fx(B)}`, color: ACC }]} onPointer={onPointer} />
          <div className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <Slider label="a" value={a} min={lo} max={hiX} step={step(d)} onChange={(v) => setA(r(v, d))} display={fx(a)} />
            <Slider label="b" value={b} min={lo} max={hiX} step={step(d)} onChange={(v) => setB(r(v, d))} display={fx(b)} />
          </div>
        </div>
        <div className="space-y-2">
          <Readout label={outside ? `P(X < ${fx(A)} or X > ${fx(B)})` : `P(${fx(A)} < X < ${fx(B)})`} value={both(p)} tone="ac" />
          {d.F && (
            <div className="rounded-lg border border-white/[0.07] bg-bg/50 px-3 py-2 text-[12.5px] text-ink-dim">
              <div className="text-[10.5px] uppercase tracking-[0.1em] text-ink-mute">With the CDF</div>
              <div className="overflow-x-auto"><Tex>{d.Ftex ?? 'F(x)'}</Tex></div>
              <div className="mt-1 font-mono text-[12px] text-ink">F({fx(B)}) − F({fx(A)}) = {n4(d.F(B))} − {n4(d.F(A))}</div>
              {outside && <div className="font-mono text-[12px] text-ink">outside = 1 − {n4(pin)}</div>}
            </div>
          )}
          <div className="rounded-lg border border-white/[0.07] bg-bg/50 px-3 py-2 text-[12px] text-ink-mute">
            Support: {fx(d.lo)} to {Number.isFinite(d.hi) ? fx(d.hi) : '∞'}. Total area {fmtP(area(d, d.lo, supHi + (Number.isFinite(d.hi) ? 0 : (d.tail ?? 100))), 5)}.
          </div>
          <div className="flex flex-wrap gap-1">
            <Btn tone="quiet" onClick={() => { setA(d.lo); setB(Math.min(d.xr[1], supHi)); setOutside(false); }}>Whole support</Btn>
            <Btn tone="quiet" onClick={() => { setA(d.a); setB(d.b); setOutside(false); }}>{Icon.reset}The question's interval</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function CondView({ k, setK, init }: { k: string; setK: (k: string) => void; init: string[] }) {
  const d = PDFS[k];
  const defaults: Record<string, [Rel, number, Rel, number]> = {
    u030: ['gt', 25, 'gt', 15], exp1: ['gt', 8, 'gt', 3], sq: ['gt', 0.4, 'gt', 0.2], kx: ['gt', 4, 'gt', 2], u22: ['gt', 1, 'gt', 0.5], try4: ['gt', 1, 'gt', 2], half: ['le', 2, 'ge', 1], call: ['gt', 12, 'gt', 5],
  };
  const dd = defaults[k] ?? ['gt', d.b, 'gt', d.a];
  const [er, setEr] = useState<Rel>((init[0] as Rel) || dd[0]);
  const [ea, setEa] = useState(init[1] !== undefined ? Number(init[1]) : dd[1]);
  const [cr, setCr] = useState<Rel>((init[2] as Rel) || dd[2]);
  const [cb, setCb] = useState(init[3] !== undefined ? Number(init[3]) : dd[3]);
  const pick = (v: string) => { setK(v); const q = defaults[v]; setEr(q[0]); setEa(q[1]); setCr(q[2]); setCb(q[3]); };
  const L = d.xr[0], R = d.xr[1];
  const inter = (rel: Rel, t: number): [number, number] => (rel === 'gt' || rel === 'ge' ? [t, R] : [L, t]);
  const A = inter(er, ea), B = inter(cr, cb);
  const AB: [number, number] = [Math.max(A[0], B[0]), Math.min(A[1], B[1])];
  const far = Number.isFinite(d.hi) ? d.hi : d.lo + (d.tail ?? 200);
  const P = (iv: [number, number]) => (iv[1] <= iv[0] ? 0 : prob(d, iv[0], iv[1] >= R ? far : iv[1]));
  const pB = P(B), pAB = P(AB);
  const ans = pB > 0 ? pAB / pB : NaN;
  const rels = (['lt', 'le', 'gt', 'ge'] as Rel[]).map((v) => ({ v, label: REL[v].s }));
  const memo = k === 'exp1' || k === 'call';
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Picker value={k} onChange={pick} options={COND_KEYS.map((v) => ({ v, label: PDFS[v].label }))} />
      </div>
      <Formula tex={d.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <Curve d={d} light={[B]} shade={AB[1] > AB[0] ? [AB] : []} extra={[{ v: ea, label: `A: X ${REL[er].s} ${fx(ea)}`, color: ACC }, { v: cb, label: `B: X ${REL[cr].s} ${fx(cb)}`, color: CY }]} />
          <div className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <div className="flex items-center gap-2"><span className="text-[12px] text-accent">Event A: X</span><Seg size="sm" value={er} onChange={setEr} options={rels} /></div>
            <Slider value={ea} min={L} max={R} step={step(d)} onChange={(v) => setEa(r(v, d))} display={fx(ea)} />
            <div className="flex items-center gap-2"><span className="text-[12px] text-cy">Given B: X</span><Seg size="sm" value={cr} onChange={setCr} options={rels} /></div>
            <Slider value={cb} min={L} max={R} step={step(d)} onChange={(v) => setCb(r(v, d))} display={fx(cb)} accent="cy" />
          </div>
        </div>
        <div className="space-y-2">
          <Readout label="P(A ∩ B) — dark" value={both(pAB)} tone="ac" />
          <Readout label="P(B) — dark + light" value={both(pB)} tone="cy" />
          <Readout label={`P(A | B)`} value={Number.isFinite(ans) ? both(ans) : 'B is impossible'} tone="mi" />
          {memo && <p className="text-[12px] leading-relaxed text-ink-mute"><Inline text={`Exponential waiting times **forget the past**: $P(X>s+t\\mid X>s)=P(X>t)$. Here that is $P(X>${fx(ea - cb)})=${n4(prob(d, ea - cb, far))}$.`} /></p>}
        </div>
      </div>
    </div>
  );
}

function PointView({ k, setK, at }: { k: string; setK: (k: string) => void; at?: number }) {
  const d = PDFS[k];
  const [c, setC] = useState(at ?? (d.a + d.b) / 2);
  const span = (d.xr[1] - d.xr[0]) / 6;
  const [w, setW] = useState(span);
  const A = c - w / 2, B = c + w / 2;
  const p = prob(d, A, B);
  return (
    <div className="space-y-3">
      <Picker value={k} onChange={(v) => { setK(v); setC((PDFS[v].a + PDFS[v].b) / 2); setW((PDFS[v].xr[1] - PDFS[v].xr[0]) / 6); }} options={AREA_KEYS.map((v) => ({ v, label: PDFS[v].label }))} />
      <Formula tex={d.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <Curve d={d} shade={[[A, B]]} extra={[{ v: c, label: `x = ${fx(c)}`, color: ACC }]} marks={[{ x: c, y: d.f(c) }]} />
          <div className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            <Slider label="point" value={c} min={d.xr[0]} max={d.xr[1]} step={step(d)} onChange={(v) => setC(r(v, d))} display={fx(c)} />
            <Slider label="width" value={w} min={0} max={span} step={span / 300} onChange={setW} display={fmtP(w, 3)} accent="cy" />
          </div>
        </div>
        <div className="space-y-2">
          <Readout label={`density f(${fx(c)})`} value={fmtP(d.f(c), 4)} tone="cy" />
          <Readout label={`P(${fmtP(A, 4)} < X < ${fmtP(B, 4)})`} value={fmtP(p, 4)} tone="ac" />
          <Readout label="area ≈ density × width" value={`${fmtP(d.f(c), 3)} × ${fmtP(w, 3)} = ${fmtP(d.f(c) * w, 3)}`} />
          <Btn onClick={() => setW(0)}>Shrink to the point</Btn>
          {w === 0 && <div className="rounded-lg bg-mi/15 px-3 py-2 text-[13px] font-semibold text-mi">Width 0, area 0: P(X = {fx(c)}) = 0.</div>}
        </div>
      </div>
    </div>
  );
}

function ConstView({ k, setK }: { k: string; setK: (k: string) => void }) {
  const C = CONSTANTS[k];
  const [c, setC] = useState(C.c * 0.5);
  const far = Number.isFinite(C.hi) ? C.hi : C.lo + (C.tail ?? 100);
  const tot = simpson((x) => C.fc(c, x), C.lo, far, 6000);
  const near = Math.abs(tot - 1) < 0.004;
  const d: PdfPreset = { label: C.label, tex: C.tex, f: (x) => C.fc(c, x), lo: C.lo, hi: C.hi, tail: C.tail, xr: C.xr, yr: C.yr, a: C.lo, b: far };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Picker value={k} onChange={(v) => { setK(v); setC(CONSTANTS[v].c * 0.5); }} options={Object.entries(CONSTANTS).map(([v, o]) => ({ v, label: o.label }))} />
        <Btn tone="quiet" onClick={() => setC(C.c)}>{Icon.check}Solve it</Btn>
      </div>
      <Formula tex={C.tex} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <Curve d={d} shade={[[C.lo, Math.min(far, C.xr[1])]]} />
          <Slider label={<Tex>{C.ctex.split('=')[0]}</Tex>} value={c} min={C.cr[0]} max={C.cr[1]} step={(C.cr[1] - C.cr[0]) / 600} onChange={setC} display={fmtP(c, 4)} />
        </div>
        <div className="space-y-2">
          <Readout label="total area" value={`${fmtP(tot, 5)}${near ? '  ✓' : ''}`} tone={near ? 'mi' : 'co'} />
          {near ? <div className="rounded-lg bg-mi/15 px-3 py-2 text-[13px] font-semibold text-mi">Area 1: <Tex>{C.ctex}</Tex></div>
            : <div className="rounded-lg border border-white/[0.07] bg-bg/50 px-3 py-2 text-[12.5px] text-ink-dim">{tot > 1 ? 'Too much area: make the constant smaller.' : 'Not enough area: make the constant bigger.'}{k === 'ecx' || k === 'halfecx' ? ' (Here the constant sits in the exponent, so the curve gets steeper rather than taller.)' : ''}</div>}
          <div className="text-[11.5px] text-ink-mute" style={{ color: tot > 1.0001 ? CO : undefined }}>{C.from}</div>
        </div>
      </div>
    </div>
  );
}
