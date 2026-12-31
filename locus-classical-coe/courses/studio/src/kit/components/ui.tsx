import { ReactNode, ButtonHTMLAttributes } from 'react';

type Tone = 'ghost' | 'primary' | 'quiet' | 'danger';
export function Btn({ children, tone = 'ghost', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  const tones: Record<Tone, string> = {
    ghost: 'border border-white/10 bg-white/[0.03] text-ink hover:bg-white/[0.07] hover:border-white/20',
    primary: 'border border-accent/55 bg-accent/15 text-accent hover:bg-accent/25 hover:border-accent/75 shadow-[0_0_18px_-6px_rgb(var(--accent)/0.65)]',
    quiet: 'text-ink-dim hover:text-ink hover:bg-white/5',
    danger: 'border border-co/40 bg-co/10 text-co hover:bg-co/20',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Seg<T extends string>({ value, options, onChange, size = 'md' }: { value: T; options: { v: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex flex-wrap rounded-lg border border-white/10 bg-white/[0.02] p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          title={o.title}
          onClick={() => onChange(o.v)}
          className={`rounded-md ${size === 'sm' ? 'px-2 py-0.5 text-[12px]' : 'px-2.5 py-1 text-[13px]'} font-medium transition-colors ${value === o.v ? 'bg-accent/[0.16] text-accent shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.35)]' : 'text-ink-mute hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const CHIP: Record<string, string> = {
  ac: 'border-accent/55 text-accent bg-accent/10', cy: 'border-cy/50 text-cy bg-cy/10', au: 'border-au/50 text-au bg-au/10', co: 'border-co/50 text-co bg-co/10',
  mi: 'border-mi/50 text-mi bg-mi/10', pu: 'border-pu/60 text-[#C9A6DA] bg-pu/15', ink: 'border-white/30 text-ink bg-white/10',
};
export function Chip({ on, onClick, children, color = 'ac', title }: { on: boolean; onClick: () => void; children: ReactNode; color?: keyof typeof CHIP; title?: string }) {
  return (
    <button title={title} onClick={onClick} className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors ${on ? CHIP[color] : 'border-white/10 text-ink-mute hover:border-white/20 hover:text-ink'}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = '', title, right }: { children: ReactNode; className?: string; title?: ReactNode; right?: ReactNode }) {
  return (
    <div className={`rounded-xl border border-white/[0.08] bg-bg-panel ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-mute">{title}</div>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

/** The frame every widget sits in: a title bar, optional controls on the right, the body, an optional caption. */
export function Panel({ title, sub, right, children, foot, className = '' }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; foot?: ReactNode; className?: string }) {
  return (
    <div className={`widget overflow-hidden rounded-2xl border border-white/[0.09] bg-bg-panel shadow-glow ${className}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/[0.06] px-4 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-accent"><span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_rgb(var(--accent))]" />Interactive</div>
          <div className="text-[14.5px] font-semibold leading-snug text-ink">{title}</div>
          {sub && <div className="text-[12px] leading-snug text-ink-mute">{sub}</div>}
        </div>
        {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
      </div>
      <div className="p-3 sm:p-4">{children}</div>
      {foot && <div className="border-t border-white/[0.06] px-4 py-2.5 text-[12.5px] leading-relaxed text-ink-dim">{foot}</div>}
    </div>
  );
}

export function Slider({ value, min, max, step, onChange, log = false, label, display, accent = 'ac' }: {
  value: number; min: number; max: number; step?: number; onChange: (v: number) => void; log?: boolean; label?: ReactNode; display?: ReactNode; accent?: 'ac' | 'cy' | 'au' | 'co' | 'mi' | 'pu';
}) {
  const lo = log ? Math.max(max * 1e-5, min || max * 1e-5) : min;
  const toPos = (v: number) => (log ? (v <= lo ? 0 : (1000 * Math.log(v / lo)) / Math.log(max / lo)) : v);
  const fromPos = (p: number) => (log ? (p <= 0 ? min : lo * Math.pow(max / lo, p / 1000)) : p);
  return (
    <label className="flex min-w-0 items-center gap-2.5 text-[12.5px]">
      {label && <span className="shrink-0 text-ink-dim">{label}</span>}
      <input
        type="range"
        className={`range range-${accent} min-w-0 flex-1`}
        min={log ? 0 : min}
        max={log ? 1000 : max}
        step={log ? 1 : step ?? (max - min) / 200}
        value={toPos(value)}
        onChange={(e) => onChange(fromPos(Number(e.target.value)))}
      />
      {display !== undefined && <span className="w-[4.8rem] shrink-0 text-right font-mono text-[12px] text-ink">{display}</span>}
    </label>
  );
}

/** A small text box for typing values into widgets (keys, words, numbers). */
export function Field({ value, onChange, onEnter, placeholder, width = 'w-28', mono = true, label }: { value: string; onChange: (v: string) => void; onEnter?: () => void; placeholder?: string; width?: string; mono?: boolean; label?: ReactNode }) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-dim">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') onEnter?.(); }}
        placeholder={placeholder}
        autoCapitalize="off" autoCorrect="off" spellCheck={false}
        className={`${width} rounded-lg border border-white/[0.12] bg-bg px-2.5 py-1 text-[13px] text-ink outline-none focus:border-accent/60 ${mono ? 'font-mono' : ''}`}
      />
    </label>
  );
}

export function Readout({ label, value, tone = 'ink' }: { label: ReactNode; value: ReactNode; tone?: 'ink' | 'ac' | 'mi' | 'co' | 'au' | 'cy' }) {
  const c = { ink: 'text-ink', ac: 'text-accent', mi: 'text-mi', co: 'text-co', au: 'text-au', cy: 'text-cy' }[tone];
  return (
    <div className="rounded-lg border border-white/[0.07] bg-bg/60 px-2.5 py-1.5">
      <div className="text-[11px] tracking-[0.02em] text-ink-mute">{label}</div>
      <div className={`font-mono text-[13.5px] ${c}`}>{value}</div>
    </div>
  );
}

export const Icon = {
  play: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 2.8v10.4L13 8z" /></svg>,
  pause: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 3h3v10H4zM9 3h3v10H9z" /></svg>,
  back: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 3L5 8l5 5" /></svg>,
  next: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 3l5 5-5 5" /></svg>,
  first: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 3v10M12 3L7 8l5 5" /></svg>,
  last: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3v10M4 3l5 5-5 5" /></svg>,
  reset: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 8a5 5 0 1 0 1.5-3.5M3 3v2.5h2.5" /></svg>,
  check: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8.5l3 3 7-7" /></svg>,
  cross: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4l8 8M12 4l-8 8" /></svg>,
  visual: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1.5" y="2.5" width="13" height="11" rx="2" /><path d="M4 10l2.5-3 2 2 3.5-4.5" /></svg>,
  video: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1.5" y="3" width="13" height="10" rx="2" /><path d="M6.5 6v4l3.5-2z" fill="currentColor" /></svg>,
  read: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 3.5h4.5A1.5 1.5 0 0 1 8 5v8a1.5 1.5 0 0 0-1.5-1.5H2zM14 3.5H9.5A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5H14z" /></svg>,
  pen: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>,
  quiz: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6.5" /><path d="M6.2 6.2a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.4M8 11.6v.1" /></svg>,
  target: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6.5" /><circle cx="8" cy="8" r="3.5" /><circle cx="8" cy="8" r=".8" fill="currentColor" /></svg>,
  flag: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3.5 14V2.5M3.5 3h8l-1.8 2.8L11.5 8.5h-8" /></svg>,
  out: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5" /></svg>,
};
