import { ReactNode, useEffect, useRef, useState } from 'react';
import { useStore } from '../store/createStore';
import { SimStore, PZItem, newId, presetState, fitView, itemRoots, Banner } from '../store/sim';
import { getPlay, setPlay } from '../store/playback';
import { presetById, PRESETS, PRESET_GROUPS } from '../presets';
import { SPlane } from './SPlane';
import { ResponsePlot } from './ResponsePlot';
import { MassSpring } from './MassSpring';
import { Readouts } from './Readouts';
import { Btn, Seg, Chip, Card, Slider, Icon } from './ui';
import { fmt } from '../math/format';
import { InputKind } from '../math/controlMath';

export function loadPreset(store: SimStore, id: string, banner?: Banner | null, animate = true) {
  const p = presetById(id);
  if (!p) return;
  const next = { ...presetState(p), banner: banner ?? null };
  if (animate) store.animateTo(next);
  else store.update({ ...next, tween: null });
  setPlay(store, { t: 0, playing: true });
}

interface Props {
  store: SimStore;
  allowEdit?: boolean;
  allowMode?: boolean;
  allowPresets?: boolean;
  side?: ReactNode;
  readouts?: boolean;
  splaneHeight?: number;
}

export function Simulator({ store, allowEdit = true, allowMode = true, allowPresets = true, side, readouts = true, splaneHeight = 470 }: Props) {
  const mode = useStore(store, (s) => s.mode);
  const banner = useStore(store, (s) => s.banner);
  return (
    <div className="space-y-3">
      {banner && <LessonBanner store={store} banner={banner} />}
      <Toolbar store={store} allowEdit={allowEdit} allowMode={allowMode} allowPresets={allowPresets} />
      <div className={`grid gap-3 ${side ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_300px] lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)]'}`}>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">{mode === 'locus' ? 'Root locus · s-plane' : 'Pole–zero map · s-plane'}</div>
            <ViewButtons store={store} />
          </div>
          <div className="px-2 pb-2"><SPlane store={store} height={splaneHeight} /></div>
          <SPlaneHint store={store} />
        </Card>
        <div className="flex min-w-0 flex-col gap-3">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-2.5 pb-1">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Time response</div>
              <ResponseControls store={store} />
            </div>
            <div className="px-2 pb-2"><ResponsePlot store={store} height={300} /></div>
          </Card>
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Mass–spring–damper, in sync with y(t)</div>
              <PlayControls store={store} />
            </div>
            <div className="px-2 pb-2"><MassSpring store={store} height={146} /></div>
          </Card>
        </div>
        {side}
      </div>
      {readouts && <Readouts store={store} />}
    </div>
  );
}

function LessonBanner({ store, banner }: { store: SimStore; banner: Banner }) {
  return (
    <div className="reveal flex flex-wrap items-start gap-3 rounded-xl border border-cy/25 bg-gradient-to-r from-cy/[0.08] to-transparent px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cy">From the lesson · {banner.title}</div>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink/90">{banner.text}</p>
      </div>
      <div className="flex gap-2">
        {banner.back && <a href={banner.back} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-[13px] text-ink hover:bg-white/5">{Icon.back}{banner.backLabel ?? 'Back to lesson'}</a>}
        <Btn tone="quiet" onClick={() => store.update({ banner: null })} aria-label="Dismiss">{Icon.cross}</Btn>
      </div>
    </div>
  );
}

function Toolbar({ store, allowEdit, allowMode, allowPresets }: { store: SimStore; allowEdit: boolean; allowMode: boolean; allowPresets: boolean }) {
  const s = useStore(store, (x) => x);
  const sel = s.items.find((i) => i.id === s.selected);
  const nPoles = itemRoots(s.items, 'pole').length;
  const nZeros = itemRoots(s.items, 'zero').length;
  const add = (type: 'pole' | 'zero', kind: 'real' | 'pair') => {
    const v = s.view;
    const re = Math.min(-0.2, v.cx - v.span * (0.08 + Math.random() * 0.18));
    const im = v.spanY * (0.14 + Math.random() * 0.14);
    const it: PZItem = { id: newId(), type, kind, re: +re.toFixed(2), q: kind === 'pair' ? +(im * im).toFixed(3) : 0 };
    store.update({ items: [...s.items, it], selected: it.id });
  };
  const canPole = (k: number) => nPoles + k <= 8;
  const canZero = (k: number) => nZeros + k <= nPoles;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.08] bg-bg-panel px-3 py-2">
      {allowMode && (
        <Seg value={s.mode} onChange={(m) => store.update({ mode: m, view: s.view, selected: null })} options={[{ v: 'pz', label: 'Pole–zero', title: 'Place the closed-loop poles and zeros of T(s)' }, { v: 'locus', label: 'Root locus', title: 'Place open-loop poles and zeros; vary K' }]} />
      )}
      {allowPresets && (
        <select
          className="max-w-[15rem] rounded-lg border border-white/10 bg-bg px-2 py-1.5 text-[13px] text-ink outline-none focus:border-cy/50"
          value={s.presetId ?? ''}
          onChange={(e) => e.target.value && loadPreset(store, e.target.value, s.banner)}
          aria-label="Load an example from the notes"
        >
          <option value="">Examples from the notes…</option>
          {PRESET_GROUPS.map((g) => (
            <optgroup key={g} label={g}>
              {PRESETS.filter((p) => p.group === g).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </optgroup>
          ))}
        </select>
      )}
      {allowEdit && (
        <div className="flex flex-wrap items-center gap-1">
          <Btn onClick={() => add('pole', 'real')} disabled={!canPole(1)} title="Add a real pole"><span className="text-co">×</span> pole</Btn>
          <Btn onClick={() => add('pole', 'pair')} disabled={!canPole(2)} title="Add a complex-conjugate pole pair"><span className="text-co">××</span> pair</Btn>
          <Btn onClick={() => add('zero', 'real')} disabled={!canZero(1)} title="Add a real zero"><span className="text-mi">○</span> zero</Btn>
          <Btn onClick={() => add('zero', 'pair')} disabled={!canZero(2)} title="Add a complex zero pair"><span className="text-mi">○○</span> pair</Btn>
          <Btn tone="danger" onClick={() => store.update({ items: s.items.filter((i) => i.id !== s.selected), selected: null })} disabled={!sel || sel.locked} title="Delete the selected pole or zero">{Icon.trash}</Btn>
        </div>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        <Chip on={s.showZeta} onClick={() => store.update({ showZeta: !s.showZeta })} color="ink" title="Constant damping-ratio rays">ζ rays</Chip>
        <Chip on={s.showWn} onClick={() => store.update({ showWn: !s.showWn })} color="ink" title="Constant natural-frequency circles">ωn circles</Chip>
        <Chip on={s.showSigma} onClick={() => store.update({ showSigma: !s.showSigma })} color="cy" title="Settling-time lines σ = −4/ts">ts lines</Chip>
        <Chip on={s.showGeometry} onClick={() => store.update({ showGeometry: !s.showGeometry })} color="au" title="Show σ, ωd, ωn and θ for the dominant pole">geometry</Chip>
        {s.mode === 'locus' && <Chip on={s.showLocusRules} onClick={() => store.update({ showLocusRules: !s.showLocusRules })} color="co" title="Asymptotes, break points, jω crossings, departure angles">rules</Chip>}
        {s.mode === 'pz' && <Chip on={s.normalize} onClick={() => store.update({ normalize: !s.normalize })} color="mi" title="Scale T(s) so that T(0) = 1">DC gain = 1</Chip>}
      </div>
      {s.mode === 'locus' && <KControl store={store} />}
    </div>
  );
}

function KControl({ store }: { store: SimStore }) {
  const K = useStore(store, (s) => s.K);
  const kMax = useStore(store, (s) => s.kMax);
  const [sweeping, setSweeping] = useState(false);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const sweep = () => {
    if (sweeping) { cancelAnimationFrame(raf.current); setSweeping(false); return; }
    setSweeping(true);
    const t0 = performance.now();
    const lo = kMax * 1e-4;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 7000);
      store.update({ K: k === 0 ? 0 : lo * Math.pow(kMax / lo, k) });
      if (k < 1) raf.current = requestAnimationFrame(tick); else setSweeping(false);
    };
    raf.current = requestAnimationFrame(tick);
  };
  return (
    <div className="flex w-full flex-wrap items-center gap-3 border-t border-white/[0.06] pt-2">
      <div className="min-w-[16rem] flex-1">
        <Slider value={K} min={0} max={kMax} log onChange={(v) => { cancelAnimationFrame(raf.current); setSweeping(false); store.update({ K: v }); }} label={<span className="font-serif italic text-[15px] text-ink">K</span>} display={fmt(K, 4)} accent="co" />
      </div>
      <Btn onClick={sweep} title="Sweep K from 0 to its maximum">{sweeping ? Icon.pause : Icon.sweep}{sweeping ? 'Stop' : 'Sweep K'}</Btn>
      <span className="text-[12px] text-ink-mute">Drag along the locus to set K directly.</span>
    </div>
  );
}

function ViewButtons({ store }: { store: SimStore }) {
  const zoom = (k: number) => {
    const v = store.get().view;
    store.update({ view: { ...v, span: v.span * k, spanY: v.spanY * k } });
  };
  const fit = () => {
    const s = store.get();
    const sys = store.system();
    const pts = s.mode === 'locus' ? [...sys.poles, ...sys.clPoles] : sys.poles;
    store.animateTo({ view: fitView(pts, sys.zeros) }, 450);
  };
  return (
    <div className="flex items-center gap-1">
      <Btn tone="quiet" className="!px-1.5" onClick={() => zoom(1 / 1.35)} title="Zoom in (or Ctrl + scroll)">{Icon.plus}</Btn>
      <Btn tone="quiet" className="!px-1.5" onClick={() => zoom(1.35)} title="Zoom out">{Icon.minus}</Btn>
      <Btn tone="quiet" className="!px-1.5" onClick={fit} title="Fit poles and zeros">{Icon.fit}</Btn>
    </div>
  );
}

function SPlaneHint({ store }: { store: SimStore }) {
  const mode = useStore(store, (s) => s.mode);
  return (
    <p className="border-t border-white/[0.06] px-3.5 py-2 text-[11.5px] leading-relaxed text-ink-mute">
      {mode === 'pz'
        ? 'Drag a pole to move its conjugate with it. Drag a pair onto the real axis for critical damping, and past it to split into two real poles. Drag the background to pan.'
        : 'Drag open-loop poles (×) and zeros (○) to reshape the locus. Dots are the closed-loop poles at the current K. Asymptotes, break points and jω crossings are computed live.'}
    </p>
  );
}

function ResponseControls({ store }: { store: SimStore }) {
  const input = useStore(store, (s) => s.input);
  const band = useStore(store, (s) => s.band);
  const err = useStore(store, (s) => s.showError);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Seg size="sm" value={input} onChange={(v: InputKind) => store.update({ input: v })} options={[{ v: 'step', label: 'Step' }, { v: 'impulse', label: 'Impulse' }, { v: 'ramp', label: 'Ramp' }, { v: 'parabola', label: '½t²' }]} />
      <Seg size="sm" value={band === 0.02 ? '2' : '5'} onChange={(v) => store.update({ band: v === '2' ? 0.02 : 0.05 })} options={[{ v: '2', label: '±2 %' }, { v: '5', label: '±5 %' }]} />
      <Chip on={err} onClick={() => store.update({ showError: !err })} color="pu">e(t)</Chip>
    </div>
  );
}

function PlayControls({ store }: { store: SimStore }) {
  const [, force] = useState(0);
  useEffect(() => {
    const p = getPlay(store);
    const l = () => force((x) => x + 1);
    p.listeners.add(l);
    return () => { p.listeners.delete(l); };
  }, [store]);
  const p = getPlay(store);
  return (
    <div className="flex items-center gap-1.5">
      <Btn tone="quiet" className="!px-2" onClick={() => setPlay(store, { playing: !p.playing })} aria-label={p.playing ? 'Pause' : 'Play'}>{p.playing ? Icon.pause : Icon.play}</Btn>
      <Btn tone="quiet" className="!px-2 text-[12px]" onClick={() => setPlay(store, { t: 0, playing: true })}>Restart</Btn>
      <Seg size="sm" value={String(p.speed)} onChange={(v) => setPlay(store, { speed: Number(v) })} options={[{ v: '0.25', label: '¼×' }, { v: '0.5', label: '½×' }, { v: '1', label: '1×' }]} />
    </div>
  );
}
