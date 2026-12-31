import { ReactNode, ButtonHTMLAttributes } from 'react';

export function Btn({ children, tone = 'ghost', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'ghost' | 'primary' | 'quiet' | 'danger' }) {
  const tones = {
    ghost: 'border border-ink/10 bg-ink/[0.03] text-ink hover:bg-ink/[0.07] hover:border-ink/20',
    primary: 'border border-brand bg-brand text-ink hover:bg-brand-hover hover:border-brand-hover',
    quiet: 'text-ink-dim hover:text-ink hover:bg-ink/5',
    danger: 'border border-co/40 bg-co/10 text-co hover:bg-co/20',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cy/60 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Seg<T extends string>({ value, options, onChange, size = 'md' }: { value: T; options: { v: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex rounded-lg border border-ink/10 bg-ink/[0.02] p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          title={o.title}
          onClick={() => onChange(o.v)}
          className={`rounded-md ${size === 'sm' ? 'px-2 py-0.5 text-[12px]' : 'px-2.5 py-1 text-[13px]'} font-medium transition-colors ${value === o.v ? 'bg-ink/10 text-ink shadow-[inset_0_0_0_1px_rgb(var(--t-shade)/0.08)]' : 'text-ink-mute hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, onClick, children, color = 'cy', title }: { on: boolean; onClick: () => void; children: ReactNode; color?: 'cy' | 'au' | 'co' | 'mi' | 'pu' | 'ink'; title?: string }) {
  const c: Record<string, string> = {
    cy: 'border-cy/50 text-cy bg-cy/10', au: 'border-au/50 text-au bg-au/10', co: 'border-co/50 text-co bg-co/10',
    mi: 'border-mi/50 text-mi bg-mi/10', pu: 'border-pu/60 text-pu bg-pu/15', ink: 'border-ink/30 text-ink bg-ink/10',
  };
  return (
    <button title={title} onClick={onClick} className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors ${on ? c[color] : 'border-ink/10 text-ink-mute hover:text-ink hover:border-ink/20'}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = '', title, right }: { children: ReactNode; className?: string; title?: ReactNode; right?: ReactNode }) {
  return (
    <div className={`rounded-xl border border-ink/[0.08] bg-bg-panel ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-ink/[0.06] px-3.5 py-2">
          <div className="text-[12.5px] font-semibold text-ink-mute">{title}</div>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function Slider({ value, min, max, step, onChange, log = false, label, display, accent = 'cy' }: {
  value: number; min: number; max: number; step?: number; onChange: (v: number) => void; log?: boolean; label?: ReactNode; display?: ReactNode; accent?: 'cy' | 'au' | 'co' | 'mi' | 'pu';
}) {
  // log sliders map position 0..1000 → value; position 0 is exactly min (often 0)
  const lo = log ? Math.max(max * 1e-5, min || max * 1e-5) : min;
  const toPos = (v: number) => (log ? (v <= lo ? 0 : (1000 * Math.log(v / lo)) / Math.log(max / lo)) : v);
  const fromPos = (p: number) => (log ? (p <= 0 ? min : lo * Math.pow(max / lo, p / 1000)) : p);
  return (
    <label className="flex items-center gap-2.5 text-[12.5px]">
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
      {display !== undefined && <span className="w-[4.6rem] shrink-0 text-right font-mono text-[12px] text-ink">{display}</span>}
    </label>
  );
}

export function Badge({ kind, children }: { kind: 'stable' | 'marginal' | 'unstable' | 'info'; children: ReactNode }) {
  const k = {
    stable: 'bg-mi/15 text-mi border-mi/40',
    marginal: 'bg-au/15 text-au border-au/40',
    unstable: 'bg-co/20 text-co border-co/50 animate-flash',
    info: 'bg-ink/5 text-ink-dim border-ink/10',
  }[kind];
  return <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[12.5px] font-bold ${k}`}>{children}</span>;
}

export const Icon = {
  play: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 2.8v10.4L13 8z" /></svg>,
  pause: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 3h3v10H4zM9 3h3v10H9z" /></svg>,
  plus: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 3v10M3 8h10" /></svg>,
  minus: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 8h10" /></svg>,
  fit: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" /></svg>,
  trash: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M5 4.5l.6 8.5h4.8l.6-8.5" /></svg>,
  back: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 3L5 8l5 5" /></svg>,
  next: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 3l5 5-5 5" /></svg>,
  sim: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1.5 8h13M8 1.5v13" opacity=".5" /><path d="M4 4l3 3M7 4L4 7" /><circle cx="11" cy="11" r="2" /></svg>,
  target: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6.5" /><circle cx="8" cy="8" r="3.5" /><circle cx="8" cy="8" r=".8" fill="currentColor" /></svg>,
  flag: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3.5 14V2.5M3.5 3h8l-1.8 2.8L11.5 8.5h-8" /></svg>,
  check: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8.5l3 3 7-7" /></svg>,
  cross: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4l8 8M12 4l-8 8" /></svg>,
  sweep: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 12c3 0 4-8 7-8s3 4 5 4" /></svg>,
};
