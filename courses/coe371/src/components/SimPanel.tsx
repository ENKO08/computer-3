// A lesson's simulator: React renders the controls; the ported engine draws its SVG plots into a box.
import { useLayoutEffect, useReducer, useRef } from 'react';
import { L, showVal, type Control, type Params } from '../legacy/engine';
import { simParams, resetParams } from '../simState';
import { textOf } from './Html';

const toPos = (d: Control, x: number) =>
  d.log ? Math.round((1000 * (Math.log10(x) - Math.log10(d.min!))) / (Math.log10(d.max!) - Math.log10(d.min!))) : x;
const fromPos = (d: Control, p: number) =>
  d.log ? 10 ** (Math.log10(d.min!) + (p / 1000) * (Math.log10(d.max!) - Math.log10(d.min!))) : p;

function Ctl({ d, v, set, uid }: { d: Control; v: Params[string]; set: (k: string, v: number | boolean | string) => void; uid: string }) {
  const id = `${uid}-${d.k}`;
  if (d.opt) {
    return (
      <label htmlFor={id} className="block">
        <span className="mb-1 block text-[12.5px] leading-snug text-ink-dim" dangerouslySetInnerHTML={{ __html: d.l }} />
        <select
          id={id}
          value={String(v)}
          onChange={(e) => { const x = e.target.value; set(d.k, Number.isNaN(+x) ? x : +x); }}
          className="w-full rounded-lg border border-white/10 bg-bg px-2.5 py-2 text-[13px] text-ink outline-none focus:border-ac/60"
        >
          {d.opt.map(([val, t]) => <option key={String(val)} value={String(val)}>{textOf(t)}</option>)}
        </select>
      </label>
    );
  }
  if (d.check) {
    return (
      <label htmlFor={id} className="flex min-h-[2.25rem] cursor-pointer items-center gap-2.5 text-[12.5px] leading-snug text-ink-dim">
        <input id={id} type="checkbox" checked={!!v} onChange={(e) => set(d.k, e.target.checked)} className="h-4 w-4 shrink-0 accent-[#C297FF]" />
        <span dangerouslySetInnerHTML={{ __html: d.l }} />
      </label>
    );
  }
  const x = Number(v);
  return (
    <label htmlFor={id} className="block">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[12.5px] leading-snug">
        <span className="text-ink-dim" dangerouslySetInnerHTML={{ __html: d.l }} />
        <output htmlFor={id} className="ml-auto text-right font-mono text-[12px] text-ink" dangerouslySetInnerHTML={{ __html: showVal(d, x) }} />
      </span>
      <input
        id={id}
        type="range"
        aria-label={textOf(d.l)}
        className="range range-ac mt-0.5 w-full"
        min={d.log ? 0 : d.min}
        max={d.log ? 1000 : d.max}
        step={d.log ? 1 : d.step ?? (d.max! - d.min!) / 200}
        value={toPos(d, x)}
        onChange={(e) => set(d.k, fromPos(d, Number(e.target.value)))}
      />
    </label>
  );
}

export function SimPanel({ id, wide = false }: { id: string; wide?: boolean }) {
  const sim = L[id].sim;
  const P = simParams(id);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const box = useRef<HTMLDivElement>(null);
  const draw = () => {
    const el = box.current;
    if (!el) return;
    try { sim.run(P, el); } catch (e) { console.error(e); }
  };
  const set = (k: string, v: number | boolean | string) => { P[k] = v; bump(); draw(); };
  useLayoutEffect(() => {
    const el = box.current!;
    el.innerHTML = `${sim.html}<dl class="ro" id="ro" aria-live="polite"></dl>`;
    try { sim.mount?.(P, el, set); } catch (e) { console.error(e); }
    draw();
    return () => {
      el.querySelectorAll('svg').forEach((s) => (s as any)._ro?.disconnect?.());
      el.innerHTML = '';
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = () => { resetParams(id); bump(); draw(); };
  return (
    <div className={`grid items-start gap-4 ${wide ? 'lg:grid-cols-[300px_minmax(0,1fr)]' : 'md:grid-cols-[250px_minmax(0,1fr)]'}`} data-sim={id}>
      <div className={`order-2 rounded-xl border border-white/[0.08] bg-bg-panel ${wide ? 'lg:order-1 lg:sticky lg:top-20' : 'md:order-1 md:sticky md:top-20'}`}>
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">Controls</div>
          <button onClick={reset} className="rounded-md px-2 py-0.5 text-[12px] text-ink-dim hover:bg-white/5 hover:text-ink">Reset</button>
        </div>
        <div className="space-y-3 p-3.5">
          {sim.ctl.map((d) => <Ctl key={d.k} d={d} v={P[d.k]} set={set} uid={id} />)}
        </div>
      </div>
      <div className={`order-1 min-w-0 rounded-xl border border-white/[0.08] bg-bg-panel p-3 ${wide ? 'lg:order-2' : 'md:order-2'}`}>
        <div ref={box} className="simbox" />
      </div>
    </div>
  );
}
