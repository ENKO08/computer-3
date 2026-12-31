// Small pieces shared by the STAT 392 widgets: colours, a preset picker, formula lines and
// tidy number formatting.
import { ReactNode } from 'react';
import { Tex } from '../../../kit/components/Tex';
import { fmtP, frac } from '../engine/prob';

export const ACC = 'rgb(var(--accent))';
export const CY = 'rgb(var(--t-blue))';
export const CO = 'rgb(var(--t-co))';
export const MI = 'rgb(var(--t-mi))';
export const PU = 'rgb(var(--t-violet))';
export const DIM = 'rgb(var(--t-ink) / 0.32)';

/** A compact drop-down for choosing which distribution from the notes to show. */
export function Picker<T extends string>({ value, options, onChange, label = 'From the notes' }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-[12px] text-ink-mute">
      <span className="hidden sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="max-w-[15rem] rounded-lg border border-ink/[0.12] bg-bg px-2 py-1 text-[12.5px] text-ink outline-none focus:border-accent/60"
      >
        {options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** A formula, centred, scrollable on a phone. */
export const Formula = ({ tex, className = '' }: { tex: string; className?: string }) => (
  <div className={`overflow-x-auto overflow-y-hidden py-1 text-center text-[15px] text-ink ${className}`}><Tex>{tex}</Tex></div>
);

/** A probability as a fraction when it is a tidy one, otherwise a decimal. */
export function pf(x: number): string {
  const f = frac(x, 1000);
  return f.includes('/') && f.length <= 9 ? f : fmtP(x);
}
/** both forms, e.g. "5/21 ≈ 0.2381" */
export function both(x: number, sig = 4): string {
  const f = frac(x, 1000);
  return f.includes('/') && f.length <= 11 ? `${f} ≈ ${fmtP(x, sig)}` : fmtP(x, sig);
}
export const n4 = (x: number) => fmtP(x, 4);

/** A row of small legend keys. */
export function Legend({ items }: { items: { c: string; label: ReactNode; dash?: boolean; box?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-mute">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {it.box ? <span className="inline-block h-2.5 w-3.5 rounded-sm" style={{ background: it.c, opacity: 0.8 }} />
            : <span className="inline-block h-[2px] w-4" style={{ background: it.dash ? `repeating-linear-gradient(90deg, ${it.c} 0 4px, transparent 4px 7px)` : it.c }} />}
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** "≤", "<", "=", "≥", ">" for interval questions */
export type Rel = 'eq' | 'le' | 'lt' | 'ge' | 'gt';
export const REL: Record<Rel, { s: string; tex: string; f: (x: number, k: number) => boolean }> = {
  eq: { s: '=', tex: '=', f: (x, k) => Math.abs(x - k) < 1e-9 },
  le: { s: '≤', tex: '\\le', f: (x, k) => x <= k + 1e-9 },
  lt: { s: '<', tex: '<', f: (x, k) => x < k - 1e-9 },
  ge: { s: '≥', tex: '\\ge', f: (x, k) => x >= k - 1e-9 },
  gt: { s: '>', tex: '>', f: (x, k) => x > k + 1e-9 },
};
