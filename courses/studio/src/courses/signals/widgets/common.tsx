// Small pieces shared by the TE 385 widgets: colours, a preset picker, formula lines, legends,
// stem plots for sequences and tidy numbers.
import { ReactNode } from 'react';
import { Tex } from '../../../kit/components/Tex';
import type { Scales } from '../../../kit/components/Plot';
import { approx } from '../engine/frac';

export const ACC = 'rgb(var(--accent))';
export const CY = 'rgb(var(--t-blue))';
export const CO = 'rgb(var(--t-co))';
export const MI = 'rgb(var(--t-mi))';
export const PU = 'rgb(var(--t-violet))';
export const AU = 'rgb(var(--t-au))';
export const DIM = 'rgb(var(--t-ink) / 0.32)';
export const INK = 'rgb(var(--t-ink))';

/** A compact drop-down for choosing an example from the notes. */
export function Picker<T extends string>({ value, options, onChange, label = 'Example' }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-[12px] text-ink-mute">
      <span className="hidden sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="max-w-[16rem] rounded-lg border border-ink/[0.12] bg-bg px-2 py-1 text-[12.5px] text-ink outline-none focus:border-accent/60"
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

/** A row of small legend keys. */
export function Legend({ items }: { items: { c: string; label: ReactNode; dash?: boolean; box?: boolean; dot?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-mute">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {it.box ? <span className="inline-block h-2.5 w-3.5 rounded-sm" style={{ background: it.c, opacity: 0.8 }} />
            : it.dot ? <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: it.c }} />
            : <span className="inline-block h-[2px] w-4" style={{ background: it.dash ? `repeating-linear-gradient(90deg, ${it.c} 0 4px, transparent 4px 7px)` : it.c }} />}
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** Stems with dots for a sequence, drawn through Plot's `extra`. */
export const stems = (pts: { n: number; v: number }[], color: string, opts: { r?: number; hollow?: boolean; width?: number; labels?: boolean } = {}) => (S: Scales) => (
  <g>
    {pts.map(({ n, v }) => (
      <g key={`${n}`}>
        <line x1={S.x(n)} x2={S.x(n)} y1={S.y(0)} y2={S.y(v)} stroke={color} strokeWidth={opts.width ?? 1.8} />
        <circle cx={S.x(n)} cy={S.y(v)} r={opts.r ?? 3.6} fill={opts.hollow ? 'rgb(var(--t-panel))' : color} stroke={color} strokeWidth={1.6} />
        {opts.labels && Math.abs(v) > 1e-9 && <text x={S.x(n)} y={S.y(v) + (v >= 0 ? -8 : 15)} textAnchor="middle" fontSize="10.5" fill={INK} fontFamily="JetBrains Mono, monospace">{fmt(v, 3)}</text>}
      </g>
    ))}
  </g>
);

/** 4 significant figures, a real minus sign, no trailing zeros. */
export function fmt(v: number, sig = 4): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
  const r = Math.abs(v) < 1e-10 ? 0 : v;
  return String(Number(r.toPrecision(sig))).replace('-', '−');
}

/** A fraction when the number is a simple one ("7/2"), otherwise 4 figures. */
export function ratio(v: number, maxD = 24): string {
  const f = approx(v, maxD);
  if (!f) return fmt(v);
  return f.d === 1 ? String(f.n).replace('-', '−') : `${f.n}/${f.d}`.replace('-', '−');
}

/** A multiple of pi as text, e.g. "2π/3", when it is one. */
export function piText(v: number): string {
  if (Math.abs(v) < 1e-12) return '0';
  const f = approx(v / Math.PI, 24);
  if (!f) return fmt(v);
  const top = f.n === 1 ? 'π' : f.n === -1 ? '−π' : `${String(f.n).replace('-', '−')}π`;
  return f.d === 1 ? top : `${top}/${f.d}`;
}

/** A number as LaTeX: a fraction or a multiple of pi when it is a simple one. */
export function texNum(v: number): string {
  if (!Number.isFinite(v)) return v > 0 ? '\\infty' : '-\\infty';
  const f = approx(v, 48);
  if (f) return f.d === 1 ? String(f.n) : `${f.n < 0 ? '-' : ''}\\tfrac{${Math.abs(f.n)}}{${f.d}}`;
  const p = approx(v / Math.PI, 24);
  if (p) {
    const top = Math.abs(p.n) === 1 ? '\\pi' : `${Math.abs(p.n)}\\pi`;
    return `${p.n < 0 ? '-' : ''}${p.d === 1 ? top : `\\tfrac{${top}}{${p.d}}`}`;
  }
  return String(Number(v.toPrecision(4)));
}

/** A row of yes/no verdict chips. */
export function Verdicts({ items }: { items: { label: string; yes: boolean; note?: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <span key={it.label} title={it.note} className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${it.yes ? 'border-mi/50 bg-mi/10 text-mi' : 'border-co/45 bg-co/10 text-co'}`}>
          {it.yes ? '✓' : '✗'} {it.label}
        </span>
      ))}
    </div>
  );
}
