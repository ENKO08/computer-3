/**
 * Simulator state. One store drives an s-plane, a response plot, the mass–spring–damper and the readouts.
 * The global simulator uses `simStore`; lesson widgets create their own instances.
 */
import { C, cx, abs, sub } from '../math/complex';
import { fromRoots, roots, pevalReal } from '../math/poly';
import {
  TF, InputKind, makeTF, closedLoopK, classify, Stability, autoHorizon, simulate, stepInfo, StepInfo,
  dcGain, Response, secondOrderSpecs, SecondOrderSpecs, dominant, poleZetaWn,
} from '../math/controlMath';
import { computeLocus, Locus } from '../math/rootLocus';
import { createStore, Store } from './createStore';

export type ItemKind = 'real' | 'pair';
export interface PZItem {
  id: string;
  locked?: boolean;
  type: 'pole' | 'zero';
  kind: ItemKind;
  re: number;
  /** pair only: q > 0 → re ± j√q ; q < 0 → re ± √(−q) on the real axis ; q = 0 → double root */
  q: number;
}

export interface View {
  cx: number;
  cy: number;
  span: number;   // minimum visible width in s-units
  spanY: number;  // minimum visible height in s-units
}

export interface Region {
  zetaMin?: number;      // inside the wedge |θ| ≤ cos⁻¹ζ
  sigmaMax?: number;     // Re(s) ≤ sigmaMax (negative number)
  wdMax?: number;        // |Im(s)| ≤ wdMax
  wdMin?: number;        // |Im(s)| ≥ wdMin (peak-time spec: ωd ≥ π/tp)
  label?: string;
}

export interface Banner {
  title: string;
  text: string;
  back?: string;  // hash to return to
  backLabel?: string;
}

export interface SimState {
  mode: 'pz' | 'locus';
  items: PZItem[];
  normalize: boolean;
  gain: number;
  K: number;
  kMax: number;
  input: InputKind;
  view: View;
  showZeta: boolean;
  showWn: boolean;
  showSigma: boolean;
  showGeometry: boolean;
  showLocusRules: boolean;
  band: 0.02 | 0.05;
  showError: boolean;
  region: Region | null;
  banner: Banner | null;
  selected: string | null;
  dragging: boolean;
  tween: { poles: C[]; zeros: C[] } | null;
  version: number;
  drawOn: number;
  presetId: string | null;
  locked: boolean;
}

let uid = 0;
export const newId = () => `i${++uid}`;

export const defaultState = (): SimState => ({
  mode: 'pz',
  items: [{ id: newId(), type: 'pole', kind: 'pair', re: -1.5, q: 2.598 ** 2 }],
  normalize: true,
  gain: 1,
  K: 1,
  kMax: 100,
  input: 'step',
  view: { cx: -2.5, cy: 0, span: 10, spanY: 8 },
  showZeta: true,
  showWn: true,
  showSigma: true,
  showGeometry: true,
  showLocusRules: true,
  band: 0.02,
  showError: false,
  region: null,
  banner: null,
  selected: null,
  dragging: false,
  tween: null,
  version: 0,
  drawOn: 0,
  presetId: null,
  locked: false,
});

/** Roots represented by the items of one type. */
export function itemRoots(items: PZItem[], type: 'pole' | 'zero'): C[] {
  const out: C[] = [];
  for (const it of items) {
    if (it.type !== type) continue;
    if (it.kind === 'real') out.push(cx(it.re));
    else if (it.q > 0) {
      const w = Math.sqrt(it.q);
      out.push(cx(it.re, w), cx(it.re, -w));
    } else {
      const d = Math.sqrt(-it.q);
      out.push(cx(it.re + d), cx(it.re - d));
    }
  }
  return out;
}

// ----------------------------------------------------------------------------------------------
// Derived system
// ----------------------------------------------------------------------------------------------
export interface SystemView {
  poles: C[];        // drawn as × (closed-loop poles in pole–zero mode, open-loop in locus mode)
  zeros: C[];
  clPoles: C[];      // closed-loop poles whose response is shown
  T: TF;
  L: TF | null;
  gainUsed: number;
  stability: Stability;
  horizon: number;
  final: number;
  step: Response;
  shown: Response;   // response to the selected input (same as step for step input)
  info: StepInfo;
  dom: { pole: C; pair: boolean } | null;
  specs: SecondOrderSpecs | null;
  firstOrderTau: number | null;
  note: string | null;
  error: string | null;
}

function buildTF(s: SimState, poles: C[], zeros: C[]): { T: TF; L: TF | null; gainUsed: number; clPoles: C[]; note: string | null } {
  let note: string | null = null;
  if (s.mode === 'locus') {
    const N = fromRoots(zeros), D = fromRoots(poles);
    const L = makeTF(N, D);
    const T = closedLoopK(L, s.K);
    return { T, L, gainUsed: s.K, clPoles: roots(T.den), note };
  }
  const N = fromRoots(zeros), D = fromRoots(poles);
  let k = s.gain;
  if (s.normalize) {
    const d0 = pevalReal(D, 0), n0 = pevalReal(N, 0);
    if (Math.abs(d0) < 1e-12) { k = 1; note = 'Pole at the origin: the DC gain is infinite, so the gain is left at 1.'; }
    else if (Math.abs(n0) < 1e-12) { k = 1; note = 'Zero at the origin: the DC gain is 0, so the gain is left at 1.'; }
    else k = d0 / n0;
  }
  if (zeros.length > poles.length) note = 'More zeros than poles: T(s) is improper and has no physical step response.';
  return { T: makeTF(N.map((c) => c * k), D), L: null, gainUsed: k, clPoles: poles, note };
}

export function computeSystem(s: SimState): SystemView {
  const poles = s.tween ? s.tween.poles : itemRoots(s.items, 'pole');
  const zeros = s.tween ? s.tween.zeros : itemRoots(s.items, 'zero');
  let error: string | null = null;
  const { T, L, gainUsed, clPoles, note } = buildTF(s, poles, zeros);
  const stability = classify(clPoles);
  const horizon = autoHorizon(clPoles);
  const final = stability.kind === 'stable' ? dcGain(T) : NaN;
  let step: Response;
  try {
    step = simulate(T, 'step', horizon * 1.6, 1201);
  } catch (e) {
    error = String(e);
    step = { t: new Float64Array([0, 1]), y: new Float64Array([0, 0]), method: 'error', diverged: false, impulseAtZero: 0 };
  }
  const shown = s.input === 'step' ? step : simulate(T, s.input, horizon * 1.6, 1201);
  const info = stepInfo(step.t, step.y, final);
  const dom = dominant(clPoles);
  let specs: SecondOrderSpecs | null = null;
  let firstOrderTau: number | null = null;
  if (dom) {
    if (dom.pair) {
      const { zeta, wn } = poleZetaWn(dom.pole);
      specs = secondOrderSpecs(zeta, wn);
    } else if (dom.pole.re < 0) firstOrderTau = -1 / dom.pole.re;
  }
  return {
    poles, zeros, clPoles, T, L, gainUsed, stability, horizon, final, step, shown, info, dom, specs,
    firstOrderTau, note, error,
  };
}

// ----------------------------------------------------------------------------------------------
// Store with cached derived values and animation
// ----------------------------------------------------------------------------------------------
export interface SimStore extends Store<SimState> {
  system: () => SystemView;
  locus: () => Locus | null;
  update: (patch: Partial<SimState> | ((s: SimState) => Partial<SimState>)) => void;
  animateTo: (next: Partial<SimState>, dur?: number) => void;
}

const rootsKey = (r: C[]) => r.map((c) => `${c.re.toFixed(6)},${c.im.toFixed(6)}`).join(';');

export function createSimStore(init?: Partial<SimState>): SimStore {
  const base = createStore<SimState>({ ...defaultState(), ...init });
  let sysCache: { v: number; sys: SystemView } | null = null;
  let locCache: { key: string; loc: Locus; fast: boolean } | null = null;
  let raf = 0;

  const update: SimStore['update'] = (patch) => {
    base.set((s) => {
      const p = typeof patch === 'function' ? patch(s) : patch;
      return { ...p, version: s.version + 1 };
    });
  };

  const system = () => {
    const s = base.get();
    if (!sysCache || sysCache.v !== s.version) sysCache = { v: s.version, sys: computeSystem(s) };
    return sysCache.sys;
  };

  const locus = () => {
    const s = base.get();
    if (s.mode !== 'locus') return null;
    const poles = s.tween ? s.tween.poles : itemRoots(s.items, 'pole');
    const zeros = s.tween ? s.tween.zeros : itemRoots(s.items, 'zero');
    if (!poles.length) return null;
    const R = Math.max(s.view.span * 0.6, ...poles.map(abs), ...zeros.map(abs));
    const key = `${rootsKey(poles)}|${rootsKey(zeros)}|${Math.round(R * 100)}`;
    const fast = s.dragging || !!s.tween;
    if (locCache && locCache.key === key && (!locCache.fast || fast)) return locCache.loc;
    const loc = computeLocus(fromRoots(zeros), fromRoots(poles), R, fast ? 0.035 : 0.012);
    locCache = { key, loc, fast };
    return loc;
  };

  const animateTo: SimStore['animateTo'] = (next, dur = 750) => {
    cancelAnimationFrame(raf);
    const cur = base.get();
    const fromP = cur.tween ? cur.tween.poles : itemRoots(cur.items, 'pole');
    const fromZ = cur.tween ? cur.tween.zeros : itemRoots(cur.items, 'zero');
    const target = { ...cur, ...next };
    const toP = itemRoots(target.items, 'pole');
    const toZ = itemRoots(target.items, 'zero');
    const view = target.view;
    const offLeft = view.cx - view.span * 0.9;
    const pairsP = pairUp(fromP, toP, offLeft);
    const pairsZ = pairUp(fromZ, toZ, offLeft);
    const v0 = cur.view, v1 = view;
    const modeChange = cur.mode !== target.mode;
    const t0 = performance.now();
    update({ ...next, view: v0, tween: modeChange ? null : { poles: fromP, zeros: fromZ }, drawOn: t0 });
    if (modeChange) {
      update({ view: v1 });
      return;
    }
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // easeInOutCubic
      const lerp = (a: C, b: C): C => cx(a.re + (b.re - a.re) * e, a.im + (b.im - a.im) * e);
      const poles = pairsP.map(([a, b]) => lerp(a, b)).filter((_, i) => k < 1 || !pairsP[i][2]);
      const zeros = pairsZ.map(([a, b]) => lerp(a, b)).filter((_, i) => k < 1 || !pairsZ[i][2]);
      const view = {
        cx: v0.cx + (v1.cx - v0.cx) * e,
        cy: v0.cy + (v1.cy - v0.cy) * e,
        span: v0.span * Math.pow(v1.span / v0.span, e),
        spanY: v0.spanY * Math.pow(v1.spanY / v0.spanY, e),
      };
      if (k < 1) {
        update({ tween: { poles, zeros }, view });
        raf = requestAnimationFrame(step);
      } else update({ tween: null, view: v1 });
    };
    raf = requestAnimationFrame(step);
  };

  return { ...base, set: update, update, system, locus, animateTo };
}

/** Match old roots to new roots for a smooth morph; extras fly in from / out to the far left. */
function pairUp(from: C[], to: C[], offLeft: number): [C, C, boolean][] {
  const res: [C, C, boolean][] = [];
  const usedF = new Set<number>();
  const cand: [number, number, number][] = [];
  to.forEach((t, j) => from.forEach((f, i) => {
    if (Math.sign(t.im) !== Math.sign(f.im) && Math.abs(t.im) > 1e-9 && Math.abs(f.im) > 1e-9) return;
    cand.push([abs(sub(t, f)), i, j]);
  }));
  cand.sort((a, b) => a[0] - b[0]);
  const usedT = new Set<number>();
  const match = new Map<number, number>();
  for (const [, i, j] of cand) {
    if (usedF.has(i) || usedT.has(j)) continue;
    usedF.add(i); usedT.add(j); match.set(j, i);
  }
  to.forEach((t, j) => {
    const i = match.get(j);
    res.push([i !== undefined ? from[i] : cx(offLeft, t.im), t, false]);
  });
  from.forEach((f, i) => {
    if (!usedF.has(i)) res.push([f, cx(offLeft, f.im), true]);
  });
  return res;
}

// ----------------------------------------------------------------------------------------------
// Presets
// ----------------------------------------------------------------------------------------------
export type ItemSpec = { r: number } | { p: [number, number] } | { s: [number, number] };

export interface Preset {
  id: string;
  label: string;
  group: string;
  mode?: 'pz' | 'locus';
  poles: ItemSpec[];
  zeros?: ItemSpec[];
  K?: number;
  kMax?: number;
  normalize?: boolean;
  gain?: number;
  input?: InputKind;
  view?: View;
  region?: Region | null;
  hint?: string;
}

export function specToItem(spec: ItemSpec, type: 'pole' | 'zero'): PZItem {
  if ('r' in spec) return { id: newId(), type, kind: 'real', re: spec.r, q: 0 };
  if ('p' in spec) return { id: newId(), type, kind: 'pair', re: spec.p[0], q: spec.p[1] * spec.p[1] };
  const [a, b] = spec.s;
  const re = (a + b) / 2, d = Math.abs(a - b) / 2;
  return { id: newId(), type, kind: 'pair', re, q: -(d * d) };
}

/** Fit a view around the given roots. */
export function fitView(poles: C[], zeros: C[], minSpan = 4): View {
  const pts = [...poles, ...zeros, cx(0)];
  const minRe = Math.min(...pts.map((p) => p.re));
  const maxRe = Math.max(0, ...pts.map((p) => p.re));
  const maxIm = Math.max(...pts.map((p) => Math.abs(p.im)));
  const w = Math.max(minSpan, (maxRe - minRe) * 1.45 + 1);
  const h = Math.max(minSpan * 0.7, maxIm * 2.5 + 0.5);
  const centre = (minRe + maxRe) / 2 + (maxRe - minRe) * 0.05 + 0.25;
  return { cx: centre, cy: 0, span: w, spanY: h };
}

export function presetState(p: Preset): Partial<SimState> {
  const items = [...p.poles.map((s) => specToItem(s, 'pole')), ...(p.zeros || []).map((s) => specToItem(s, 'zero'))];
  const view = p.view ?? fitView(itemRoots(items, 'pole'), itemRoots(items, 'zero'));
  return {
    mode: p.mode ?? 'pz',
    items,
    K: p.K ?? 1,
    kMax: p.kMax ?? 100,
    normalize: p.normalize ?? true,
    gain: p.gain ?? 1,
    input: p.input ?? 'step',
    view,
    region: p.region ?? null,
    presetId: p.id,
    selected: null,
  };
}

/** The full-size simulator starts without guide lines; the Guides menu brings them back. */
export const CLEAR_VIEW: Partial<SimState> = { showZeta: false, showWn: false, showSigma: false };

export const simStore = createSimStore(CLEAR_VIEW);
