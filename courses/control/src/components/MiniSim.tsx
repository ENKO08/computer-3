import { ReactNode, useMemo, useState } from 'react';
import { createSimStore, presetState, SimStore, SimState, Banner } from '../store/sim';
import { presetById } from '../presets';
import { useStore } from '../store/createStore';
import { SPlane } from './SPlane';
import { ResponsePlot } from './ResponsePlot';
import { MassSpring } from './MassSpring';
import { Btn, Icon, Slider, Seg } from './ui';
import { StabilityBadge } from './Readouts';
import { simStore } from '../store/sim';
import { setPlay } from '../store/playback';
import { go } from '../hooks';
import { fmt } from '../math/format';

export interface MiniControl {
  label: ReactNode;
  min: number;
  max: number;
  step?: number;
  log?: boolean;
  read: (s: SimState, store: SimStore) => number;
  write: (v: number, store: SimStore) => void;
  format?: (v: number) => string;
  accent?: 'cy' | 'au' | 'co' | 'mi' | 'pu';
}

interface Props {
  preset: string;
  init?: Partial<SimState>;
  controls?: MiniControl[];
  msd?: boolean;
  height?: number;
  caption?: ReactNode;
  footer?: (store: SimStore) => ReactNode;
  banner?: Banner;
  kSlider?: boolean;
  inputToggle?: boolean;
}

/** A compact s-plane + response pair with its own state, embedded in lessons. */
export function MiniSim({ preset, init, controls = [], msd = false, height = 260, caption, footer, banner, kSlider, inputToggle }: Props) {
  const store = useMemo(() => {
    const p = presetById(preset);
    return createSimStore({ ...(p ? presetState(p) : {}), showSigma: false, ...init });
  }, [preset]);
  const mode = useStore(store, (s) => s.mode);
  const showK = kSlider ?? mode === 'locus';
  const openFull = () => {
    const s = store.get();
    simStore.animateTo({
      mode: s.mode, items: s.items.map((i) => ({ ...i })), K: s.K, kMax: s.kMax, normalize: s.normalize, gain: s.gain,
      input: s.input, view: s.view, region: s.region, presetId: s.presetId,
      banner: banner ?? null,
    });
    setPlay(simStore, { t: 0, playing: true });
    go('sim');
  };
  return (
    <figure className="not-prose my-6 rounded-xl border border-white/[0.08] bg-bg-panel p-2.5 shadow-glow">
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <SPlane store={store} height={height} compact />
        <ResponsePlot store={store} height={height} compact />
      </div>
      {msd && <div className="mt-2"><MassSpring store={store} height={120} /></div>}
      {(controls.length > 0 || showK) && (
        <div className="mt-2.5 grid gap-x-6 gap-y-1 px-1.5 sm:grid-cols-2">
          {controls.map((c, i) => <ControlRow key={i} store={store} c={c} />)}
          {showK && <KRow store={store} />}
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2 px-1.5 pb-0.5">
        <StabilityBadge store={store} />
        {inputToggle && <InputToggle store={store} />}
        <MiniSpecs store={store} />
        <div className="ml-auto flex gap-1.5">
          <Btn tone="quiet" onClick={() => { const p = presetById(preset); if (p) store.animateTo({ ...presetState(p), ...init }); }}>Reset</Btn>
          <Btn tone="primary" onClick={openFull}>{Icon.sim}Open in Simulator</Btn>
        </div>
      </div>
      {footer && <div className="mt-2 px-1.5">{footer(store)}</div>}
      {caption && <figcaption className="mt-2 px-1.5 text-[12.5px] leading-relaxed text-ink-mute">{caption}</figcaption>}
    </figure>
  );
}

function ControlRow({ store, c }: { store: SimStore; c: MiniControl }) {
  useStore(store, (s) => s.version);
  const v = c.read(store.get(), store);
  return <Slider value={Number.isFinite(v) ? v : c.min} min={c.min} max={c.max} step={c.step} log={c.log} label={c.label} display={c.format ? c.format(v) : fmt(v, 3)} onChange={(x) => c.write(x, store)} accent={c.accent ?? 'cy'} />;
}

function KRow({ store }: { store: SimStore }) {
  const K = useStore(store, (s) => s.K);
  const kMax = useStore(store, (s) => s.kMax);
  return <Slider value={K} min={0} max={kMax} log label={<span className="font-serif italic text-[15px]">K</span>} display={fmt(K, 4)} onChange={(v) => store.update({ K: v })} accent="co" />;
}

function InputToggle({ store }: { store: SimStore }) {
  const input = useStore(store, (s) => s.input);
  return <Seg size="sm" value={input} onChange={(v) => store.update({ input: v })} options={[{ v: 'step', label: 'Step' }, { v: 'impulse', label: 'Impulse' }]} />;
}

function MiniSpecs({ store }: { store: SimStore }) {
  useStore(store, (s) => s.version);
  const sys = store.system();
  const i = sys.info;
  if (sys.stability.kind !== 'stable' || !Number.isFinite(sys.final)) return null;
  const sp = sys.specs;
  return (
    <span className="font-mono text-[11.5px] text-ink-dim">
      {sp && <><span className="text-ink-mute">ζ</span> {fmt(sp.zeta, 3)} <span className="text-ink-mute">ωn</span> {fmt(sp.wn, 3)} · </>}
      <span className="text-ink-mute">%OS</span> <span className="text-au">{fmt(i.os, 3)}</span> · <span className="text-ink-mute">ts</span> <span className="text-au">{Number.isFinite(i.ts2 ?? NaN) ? fmt(i.ts2!, 3) : '—'}</span>
      {i.tp !== undefined && <> · <span className="text-ink-mute">tp</span> <span className="text-au">{fmt(i.tp, 3)}</span></>}
    </span>
  );
}

/** Second-order controls: ζ and ωn of the first pole pair (q = ωn²(1−ζ²), re = −ζωn covers every damping case). */
export const zetaWnControls = (zMin = 0, zMax = 1.6, wMax = 8): MiniControl[] => {
  const pair = (s: SimState) => s.items.find((i) => i.type === 'pole' && i.kind === 'pair');
  const read = (s: SimState) => {
    const p = pair(s);
    if (!p) return { z: NaN, w: NaN };
    const w2 = p.re * p.re + p.q;
    const w = Math.sqrt(Math.max(0, w2));
    return { z: w > 0 ? -p.re / w : 1, w };
  };
  const write = (store: SimStore, z: number, w: number) => {
    const s = store.get();
    const p = pair(s);
    if (!p) return;
    store.update({ items: s.items.map((i) => (i.id === p.id ? { ...i, re: -z * w, q: w * w * (1 - z * z) } : i)) });
  };
  return [
    { label: <span className="font-serif italic text-[15px]">ζ</span>, min: zMin, max: zMax, step: 0.005, read: (s) => read(s).z, write: (v, st) => write(st, v, read(st.get()).w), accent: 'au' },
    { label: <span className="font-serif italic text-[15px]">ω<sub>n</sub></span>, min: 0.3, max: wMax, step: 0.01, read: (s) => read(s).w, write: (v, st) => write(st, read(st.get()).z, v), accent: 'cy' },
  ];
};

export function useLocalToggle(init = false) {
  return useState(init);
}
