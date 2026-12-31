import { ReactNode, useEffect, useRef, useState } from 'react';
import { useStore } from '../store/createStore';
import { SimStore, PZItem, newId, presetState, fitView, itemRoots, Banner } from '../store/sim';
import { getPlay, setPlay } from '../store/playback';
import { presetById, PRESETS, PRESET_GROUPS } from '../presets';
import { SPlane, activePole } from './SPlane';
import { ResponsePlot, Spec } from './ResponsePlot';
import { MassSpring } from './MassSpring';
import { Readouts } from './Readouts';
import { Btn, Seg, Slider, Icon, Menu, SwitchRow } from './ui';
import { fmt } from '../math/format';
import { InputKind, poleZetaWn } from '../math/controlMath';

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

export function Simulator({ store, allowEdit = true, allowMode = true, allowPresets = true, side, readouts = true, splaneHeight = 400 }: Props) {
  const mode = useStore(store, (s) => s.mode);
  const banner = useStore(store, (s) => s.banner);
  const [pinned, setPinned] = useState<Spec>('os');
  const [hover, setHover] = useState<Spec | null>(null);
  return (
    <div className="space-y-5">
      {banner && <LessonBanner store={store} banner={banner} />}
      <Toolbar store={store} allowEdit={allowEdit} allowMode={allowMode} allowPresets={allowPresets} />
      <div className={`grid gap-5 lg:grid-cols-2 ${side ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_300px]' : ''}`}>
        <Panel title={mode === 'locus' ? 'Root locus' : 'Poles and zeros'} tools={<><GuidesMenu store={store} /><ViewButtons store={store} /></>}
          note={mode === 'locus' ? <><Key kind="dot" color="rgb(var(--t-co))" />closed-loop poles<Key kind="line" color="rgb(var(--t-co))" />paths as K grows</> : <><Key kind="pole" color="rgb(var(--t-co))" />pole<Key kind="zero" color="rgb(var(--t-mi))" />zero</>}>
          <div className="px-3"><SPlane store={store} height={splaneHeight} /></div>
          <PoleStrip store={store} narrow={!!side} />
        </Panel>
        <Panel title="Time response" tools={<ResponseControls store={store} narrow={!!side} />} note={<ResponseKey store={store} />}>
          <div className="px-3"><ResponsePlot store={store} height={splaneHeight} focus={hover ?? pinned} /></div>
          <SpecStrip store={store} narrow={!!side} shown={hover ?? pinned} pin={setPinned} hover={setHover} />
        </Panel>
        {side && <div className="lg:col-span-2 xl:col-span-1 xl:row-span-2">{side}</div>}
        <div className="min-w-0 lg:col-span-2">
          <Panel title="The same motion on a spring" tools={<PlayControls store={store} />}>
            <div className="px-4 pb-4"><MassSpring store={store} height={164} /></div>
          </Panel>
        </div>
      </div>
      {readouts && <Readouts store={store} />}
    </div>
  );
}

function Panel({ title, tools, note, children }: { title: string; tools?: ReactNode; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-ink/[0.08] bg-bg-panel">
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 pt-3">
        <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
        {tools && <div className="flex flex-wrap items-center gap-1.5">{tools}</div>}
      </div>
      {note && <div className="flex min-h-[32px] flex-wrap items-center gap-x-1.5 px-4 pb-2 text-[13px] text-ink-dim">{note}</div>}
      {children}
    </section>
  );
}

/** A small sample of a mark, for the line under a graph title. */
function Key({ kind, color }: { kind: 'line' | 'dash' | 'area' | 'dot' | 'pole' | 'zero'; color: string }) {
  return (
    <svg viewBox="0 0 22 12" className="ml-3 h-3 w-[22px] first:ml-0" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" aria-hidden>
      {kind === 'line' && <path d="M2 6h18" />}
      {kind === 'dash' && <path d="M2 6h5M12 6h5" />}
      {kind === 'area' && <rect x="2" y="1" width="18" height="10" rx="2" fill={color} fillOpacity=".3" stroke="none" />}
      {kind === 'dot' && <circle cx="14" cy="6" r="4.5" fill={color} stroke="none" />}
      {kind === 'pole' && <path d="M9.5 1.5l9 9M18.5 1.5l-9 9" />}
      {kind === 'zero' && <circle cx="14" cy="6" r="4" />}
    </svg>
  );
}

function ResponseKey({ store }: { store: SimStore }) {
  const input = useStore(store, (s) => s.input);
  const err = useStore(store, (s) => s.showError);
  return <><Key kind="dash" color="rgb(var(--t-deep))" />input<Key kind="line" color="rgb(var(--t-curve))" />output<Key kind="dot" color="rgb(var(--t-ink))" />now{err && input !== 'impulse' && <><Key kind="area" color="rgb(var(--t-pu))" />error</>}</>;
}

const STRIP = 'mt-3 grid gap-1 border-t border-ink/[0.08] p-2';
const Figure = ({ value, unit }: { value: string; unit?: string }) => <span className="block whitespace-nowrap text-[20px] font-semibold leading-tight text-ink">{value}{unit && value !== '–' && <span className="ml-1 text-[13px] font-medium text-ink-mute">{unit}</span>}</span>;
const Sym = ({ b, s }: { b: string; s?: string }) => <span className="mr-1 font-serif text-[15px] italic text-ink">{b}{s && <sub className="text-[10px]">{s}</sub>}</span>;

/** The numbers behind the triangle in the s-plane. */
function PoleStrip({ store, narrow }: { store: SimStore; narrow: boolean }) {
  useStore(store, (s) => s.version);
  const p = activePole(store.get(), store.system());
  const pair = !!p && Math.abs(p.im) > 1e-9;
  const g = p && pair ? poleZetaWn(p) : null;
  const cells: [ReactNode, string, string, string?][] = [
    [<Sym b="ζ" />, 'damping', g ? fmt(g.zeta, 3) : '–'],
    [<Sym b="ω" s="n" />, 'natural', g ? fmt(g.wn, 3) : '–', 'rad/s'],
    [<Sym b="ω" s="d" />, 'damped', g ? fmt(Math.abs(p!.im), 3) : '–', 'rad/s'],
    p && !pair && p.re < 0 ? [<Sym b="τ" />, 'time constant', fmt(-1 / p.re, 3), 's'] : [<Sym b="σ" />, 'decay', p ? fmt(-p.re, 3) : '–', 's⁻¹'],
  ];
  return (
    <dl className={`${STRIP} ${narrow ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
      {cells.map(([sym, name, v, unit], i) => (
        <div key={i} className="min-w-0 px-2.5 py-2">
          <dt className="mb-0.5 whitespace-nowrap text-[13px] text-ink-dim">{sym}{name}</dt>
          <dd><Figure value={v} unit={unit} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** Step-response numbers. Pointing at one marks it on the curve; pressing it keeps it there. */
function SpecStrip({ store, narrow, shown, pin, hover }: { store: SimStore; narrow: boolean; shown: Spec; pin: (s: Spec) => void; hover: (s: Spec | null) => void }) {
  useStore(store, (s) => s.version);
  const s = store.get();
  const sys = store.system();
  const ok = sys.stability.kind === 'stable' && Number.isFinite(sys.final) && Math.abs(sys.final) > 1e-9;
  if (!ok) {
    return (
      <p className={`${STRIP} min-h-[78px] content-center !px-4 text-[14px] leading-relaxed text-ink-dim`}>
        {sys.stability.kind === 'unstable' ? 'The output keeps growing, so there is no overshoot or settling time to measure.'
          : sys.stability.kind === 'marginal' ? 'The output never settles, so there is no overshoot or settling time to measure.'
            : 'The output returns to zero, so overshoot and settling time are not defined.'}
      </p>
    );
  }
  const i = sys.info;
  const ts = s.band === 0.02 ? i.ts2 : i.ts5;
  const num = (v?: number) => (v === undefined || !Number.isFinite(v) ? '–' : fmt(v, 3));
  const cells: [Spec, string, string, string][] = [
    ['os', 'Overshoot', num(i.os), '%'],
    ['tp', 'Peak time', num(i.tp), 's'],
    ['tr', 'Rise time', num(i.tr1090), 's'],
    ['ts', 'Settling', num(ts), 's'],
  ];
  const step = s.input === 'step';
  return (
    <div className={`${STRIP} ${narrow ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`} onPointerLeave={() => hover(null)}>
      {cells.map(([k, name, v, unit]) => (
        <button key={k} type="button" aria-pressed={step && shown === k} title={step ? `Show ${name.toLowerCase()} on the graph` : 'Switch to the step response and show it'}
          onPointerEnter={(e) => { if (step && e.pointerType === 'mouse') hover(k); }}
          onClick={() => { pin(k); if (!step) store.update({ input: 'step' }); }}
          className={`min-w-0 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-cy ${step && shown === k ? 'bg-gold-tint' : 'hover:bg-bg dark:hover:bg-bg-raise'}`}>
          <span className="mb-0.5 block whitespace-nowrap text-[13px] leading-[22px] text-ink-dim">{name}</span>
          <Figure value={v} unit={unit} />
        </button>
      ))}
    </div>
  );
}

function LessonBanner({ store, banner }: { store: SimStore; banner: Banner }) {
  return (
    <div className="reveal flex flex-wrap items-start gap-3 rounded-xl border border-cy/25 bg-brand-tint px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-[12.5px] font-semibold text-cy">From the lesson: {banner.title}</div>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink/90">{banner.text}</p>
      </div>
      <div className="flex gap-2">
        {banner.back && <a href={banner.back} className="inline-flex items-center gap-1 rounded-lg border border-ink/10 px-3 py-1.5 text-[13px] text-ink hover:bg-ink/5">{Icon.back}{banner.backLabel ?? 'Back to lesson'}</a>}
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
    <div className="flex flex-wrap items-center gap-2.5">
      {allowMode && (
        <Seg value={s.mode} onChange={(m) => store.update({ mode: m, view: s.view, selected: null })} options={[{ v: 'pz', label: 'Pole–zero', title: 'Place the closed-loop poles and zeros of T(s)' }, { v: 'locus', label: 'Root locus', title: 'Place open-loop poles and zeros; vary K' }]} />
      )}
      {allowPresets && (
        <select
          className="h-10 order-last w-full rounded-lg border border-ink/10 bg-bg-panel px-3 text-[14px] sm:order-none sm:w-[17rem] text-ink outline-none focus:border-cy/50"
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
        <div className="ml-auto flex items-center gap-2">
          {sel && !sel.locked && <Btn tone="danger" className="h-10" onClick={() => store.update({ items: s.items.filter((i) => i.id !== s.selected), selected: null })}>{Icon.trash}Delete {sel.type}</Btn>}
          <Menu main label={<>{Icon.plus}Add</>} closeOnPick width="w-56">
            <AddRow kind="pole" label="Pole" disabled={!canPole(1)} onClick={() => add('pole', 'real')} />
            <AddRow kind="pole" pair label="Pair of poles" disabled={!canPole(2)} onClick={() => add('pole', 'pair')} />
            <AddRow kind="zero" label="Zero" disabled={!canZero(1)} onClick={() => add('zero', 'real')} />
            <AddRow kind="zero" pair label="Pair of zeros" disabled={!canZero(2)} onClick={() => add('zero', 'pair')} />
            {!canZero(1) && <p className="px-2.5 pb-1.5 pt-1 text-[12.5px] leading-snug text-ink-mute">A system needs at least as many poles as zeros.</p>}
          </Menu>
        </div>
      )}
      {s.mode === 'locus' && <KControl store={store} />}
    </div>
  );
}

function AddRow({ kind, pair, label, disabled, onClick }: { kind: 'pole' | 'zero'; pair?: boolean; label: string; disabled: boolean; onClick: () => void }) {
  const color = kind === 'pole' ? 'rgb(var(--t-co))' : 'rgb(var(--t-mi))';
  const mark = (y: number) => (kind === 'pole' ? <path key={y} d={`M8 ${y - 3}l6 6M14 ${y - 3}l-6 6`} /> : <circle key={y} cx="11" cy={y} r="3.2" />);
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[14px] text-ink hover:bg-[rgb(var(--t-menuhover))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cy disabled:pointer-events-none disabled:opacity-40">
      <svg viewBox="0 0 22 22" className="h-[22px] w-[22px]" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden>{(pair ? [5.5, 16.5] : [11]).map(mark)}</svg>
      {label}
    </button>
  );
}

function GuidesMenu({ store }: { store: SimStore }) {
  const s = useStore(store, (x) => x);
  return (
    <Menu label="Guides" align="left" width="w-72">
      <SwitchRow on={s.showGeometry} onChange={(v) => store.update({ showGeometry: v })} label="Pole triangle" hint="σ, ωd, ωn and θ for one pole" />
      <SwitchRow on={s.showZeta} onChange={(v) => store.update({ showZeta: v })} label="Damping rays" hint="Same ζ all along a ray" />
      <SwitchRow on={s.showWn} onChange={(v) => store.update({ showWn: v })} label="Frequency circles" hint="Same ωn all round a circle" />
      <SwitchRow on={s.showSigma} onChange={(v) => store.update({ showSigma: v })} label="Settling-time lines" hint="Poles further left settle sooner" />
      {s.mode === 'locus'
        ? <SwitchRow on={s.showLocusRules} onChange={(v) => store.update({ showLocusRules: v })} label="Sketching rules" hint="Asymptotes, break points, crossings and angles" />
        : <SwitchRow on={s.normalize} onChange={(v) => store.update({ normalize: v })} label="Final value of 1" hint="Scales T(s) so that T(0) = 1" />}
    </Menu>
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
    <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-ink/[0.08] bg-bg-panel px-4 py-3">
      <div className="min-w-[16rem] flex-1">
        <Slider value={K} min={0} max={kMax} log onChange={(v) => { cancelAnimationFrame(raf.current); setSweeping(false); store.update({ K: v }); }} label={<span className="font-serif italic text-[15px] text-ink">K</span>} display={fmt(K, 4)} accent="co" />
      </div>
      <Btn onClick={sweep} title="Sweep K from 0 to its maximum">{sweeping ? Icon.pause : Icon.sweep}{sweeping ? 'Stop' : 'Sweep K'}</Btn>
      <span className="text-[13px] text-ink-mute">Or drag along a path in the graph.</span>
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
    <div className="flex items-center">
      <Btn tone="quiet" className="h-9 w-9 !px-0" onClick={() => zoom(1 / 1.35)} title="Zoom in (or Ctrl + scroll)" aria-label="Zoom in">{Icon.plus}</Btn>
      <Btn tone="quiet" className="h-9 w-9 !px-0" onClick={() => zoom(1.35)} title="Zoom out" aria-label="Zoom out">{Icon.minus}</Btn>
      <Btn tone="quiet" className="h-9 w-9 !px-0" onClick={fit} title="Fit poles and zeros" aria-label="Fit poles and zeros">{Icon.fit}</Btn>
    </div>
  );
}

function ResponseControls({ store, narrow }: { store: SimStore; narrow: boolean }) {
  const input = useStore(store, (s) => s.input);
  const band = useStore(store, (s) => s.band);
  const err = useStore(store, (s) => s.showError);
  return (
    <>
      <Seg size="sm" value={input} onChange={(v: InputKind) => store.update({ input: v })} options={[{ v: 'step', label: 'Step' }, { v: 'impulse', label: 'Impulse' }, { v: 'ramp', label: 'Ramp' }, { v: 'parabola', label: '½t²', title: 'Parabola' }]} />
      <Menu label={narrow ? Icon.tune : <><span className="sm:hidden">{Icon.tune}</span><span className="hidden sm:inline">Options</span></>} name="Options">
        <SwitchRow on={err} onChange={(v) => store.update({ showError: v })} label="Shade the error" hint="The gap between input and output" />
        <SwitchRow on={band === 0.05} onChange={(v) => store.update({ band: v ? 0.05 : 0.02 })} label="Settle within ±5%" hint="Off uses the usual ±2%" />
      </Menu>
    </>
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
