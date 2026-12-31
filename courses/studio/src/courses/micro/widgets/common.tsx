// Small pieces shared by the COE 381 widgets: colours, a preset picker, bit and hex cells, notes.
import { ReactNode } from 'react';
import { Inline } from '../../../kit/components/Rich';

/** The course accent, set for the page as --accent. */
export const ACC = 'rgb(var(--accent))';
/** One of these colours at a given opacity. */
export const fade = (color: string, a: number) => color.replace(/\)$/, ` / ${a})`);
export const CY = 'rgb(var(--t-blue))';
export const CO = 'rgb(var(--t-co))';
export const AU = 'rgb(var(--t-au))';
export const PU = 'rgb(var(--t-violet))';
export const PK = 'rgb(var(--t-pink))';
export const DIM = 'rgb(var(--t-ink) / 0.32)';
export const FAINT = 'rgb(var(--t-ink) / 0.12)';
export const INK = 'rgb(var(--t-ink))';
export const MUTE = 'rgb(var(--t-mute))';
export const MONO = 'JetBrains Mono, ui-monospace, monospace';

/** A compact drop-down for choosing an example from the notes. */
export function Picker<T extends string>({ value, options, onChange, label = 'Example' }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-[12px] text-ink-mute">
      <span className="hidden sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="max-w-[17rem] rounded-lg border border-ink/[0.12] bg-bg px-2 py-1 text-[12.5px] text-ink outline-none focus:border-accent/60"
      >
        {options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** One digit or bit in a box; tone picks the colour. */
export function Cell({ children, tone = 'ink', size = 'md', title, dim = false, onClick }: { children: ReactNode; tone?: 'ink' | 'ac' | 'cy' | 'au' | 'co' | 'pu' | 'mute'; size?: 'sm' | 'md' | 'lg'; title?: string; dim?: boolean; onClick?: () => void }) {
  const tones = {
    ink: 'border-ink/15 text-ink bg-ink/[0.03]',
    ac: 'border-accent/60 text-accent bg-accent/10',
    cy: 'border-cy/55 text-cy bg-cy/10',
    au: 'border-au/55 text-au bg-au/10',
    co: 'border-co/55 text-co bg-co/10',
    pu: 'border-pu/60 text-pu bg-pu/[0.12]',
    mute: 'border-ink/10 text-ink-mute bg-transparent',
  }[tone];
  const sz = { sm: 'min-w-[1.35rem] h-6 text-[12px] px-1', md: 'min-w-[1.7rem] h-8 text-[14px] px-1.5', lg: 'min-w-[2.2rem] h-10 text-[18px] px-2' }[size];
  return (
    <span title={title} onClick={onClick} className={`inline-flex items-center justify-center rounded-md border font-mono ${sz} ${tones} ${dim ? 'opacity-45' : ''} ${onClick ? 'cursor-pointer select-none' : ''}`}>
      {children}
    </span>
  );
}

/** A short coloured note under a widget. */
export function Note({ children, tone = 'ac' }: { children: ReactNode; tone?: 'ac' | 'au' | 'co' | 'cy' }) {
  const c = { ac: 'border-accent/30 bg-accent/[0.06]', au: 'border-au/35 bg-au/[0.06]', co: 'border-co/35 bg-co/[0.06]', cy: 'border-cy/35 bg-cy/[0.06]' }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-[13px] leading-relaxed text-ink ${c}`}>{typeof children === 'string' ? <Inline text={children} /> : children}</div>;
}

/** A labelled group of controls. */
export const Row = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}>{children}</div>
);

/** A small heading inside a widget. */
export const Sub = ({ children }: { children: ReactNode }) => (
  <div className="mb-1.5 text-[11.5px] font-semibold tracking-[0.04em] text-ink-mute">{children}</div>
);

export const hex = (v: number, digits = 2) => v.toString(16).toUpperCase().padStart(digits, '0');
export const bin = (v: number, width: number) => v.toString(2).padStart(width, '0');

/** 4 significant figures, no trailing zeros. */
export function fmt(v: number, sig = 4): string {
  if (!Number.isFinite(v)) return '—';
  return String(Number(v.toPrecision(sig)));
}

/** 1 234 567 with thin spaces. */
export const group3 = (v: number | bigint) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Seconds in the nearest sensible unit. */
export function timeText(s: number): string {
  const a = Math.abs(s);
  if (a >= 1) return `${fmt(s)} s`;
  if (a >= 1e-3) return `${fmt(s * 1e3)} ms`;
  if (a >= 1e-6) return `${fmt(s * 1e6)} µs`;
  return `${fmt(s * 1e9)} ns`;
}
