import { Fragment, type ReactNode, useId } from 'react';
import { type Bit } from '../lib/bits';

export type Tone = 'data' | 'addr' | 'ctrl' | 'alert' | 'ink' | 'mute';
export const TONE: Record<Tone, string> = {
  data: 'text-data',
  addr: 'text-addr',
  ctrl: 'text-ctrl',
  alert: 'text-alert',
  ink: 'text-ink',
  mute: 'text-mute',
};

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Button({ kind = 'plain', className, ...p }: { kind?: 'plain' | 'main' | 'quiet' | 'danger' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold transition-colors disabled:opacity-45',
        kind === 'main' && 'bg-brand text-ink enabled:hover:bg-[rgb(var(--t-brandhover))]',
        kind === 'plain' && 'border border-line bg-raise text-ink enabled:hover:border-mute',
        kind === 'quiet' && 'text-data enabled:hover:bg-raise',
        kind === 'danger' && 'border border-alert text-alert enabled:hover:bg-alert enabled:hover:text-bg',
        className,
      )}
    />
  );
}

export function Panel({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('min-w-0 rounded-lg border border-line bg-card p-4 sm:p-5', className)}>
      {(title || aside) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {title && <h3 className="text-xl">{title}</h3>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

export function Seg<T extends string | number>({
  label,
  value,
  options,
  onChange,
  hideLabel,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <span id={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-sm text-mute'}>
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="inline-flex max-w-full flex-wrap gap-1 rounded-md border border-line bg-well p-1">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            title={o.title}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={cx('min-h-9 rounded px-3 text-[15px] font-semibold', o.value === value ? 'bg-data text-bg' : 'text-mute hover:text-ink')}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  show,
  tone = 'data',
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  show?: ReactNode;
  tone?: Tone;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] text-mute">
          {label}
        </label>
        <output htmlFor={id} className={cx('font-mono font-bold whitespace-nowrap', TONE[tone])}>
          {show ?? value}
        </output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  error,
  hint,
  mono = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  hint?: ReactNode;
  mono?: boolean;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm text-mute">
        {label}
      </label>
      <input
        id={id}
        className={cx('field', mono && 'font-mono')}
        value={value}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-invalid={!!error}
        aria-describedby={id + 'h'}
        onChange={(e) => onChange(e.target.value)}
      />
      <p id={id + 'h'} className={cx('mt-1 min-h-5 text-sm', error ? 'text-alert' : 'text-mute')}>
        {error || hint}
      </p>
    </div>
  );
}

export function Select<T extends string | number>({ label, value, options, onChange, hideLabel }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; hideLabel?: boolean }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-sm text-mute'}>
        {label}
      </label>
      <select
        id={id}
        className="field"
        value={String(value)}
        onChange={(e) => {
          const hit = options.find((o) => String(o.value) === e.target.value);
          if (hit) onChange(hit.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Check({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
      <input type="checkbox" className="size-5 shrink-0 accent-ctrl" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** A logic pin you can flip. */
export function Pin({ label, value, onChange, activeLow, active }: { label: ReactNode; value: Bit; onChange: (v: Bit) => void; activeLow?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={value === 1}
      onClick={() => onChange((1 - value) as Bit)}
      className={cx('flex min-h-14 min-w-24 items-center justify-between gap-3 rounded-md border bg-well px-3', active ? 'border-ctrl' : 'border-line hover:border-mute')}
    >
      <span className={cx('font-mono text-[15px]', activeLow && 'overline')}>{label}</span>
      <span className={cx('font-mono text-2xl font-bold', active ? 'text-ctrl' : 'text-ink')}>{value}</span>
    </button>
  );
}

export function Stat({ label, value, tone = 'ink', note }: { label: string; value: ReactNode; tone?: Tone; note?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-sm text-mute">{label}</div>
      <div className={cx('font-mono text-[22px] leading-tight font-bold break-words', TONE[tone])}>{value}</div>
      {note && <div className="mt-0.5 text-sm text-mute">{note}</div>}
    </div>
  );
}

/** Text with `backticks` for monospace. */
export function Rich({ children }: { children: string }) {
  return (
    <>
      {children.split('`').map((part, i) =>
        i % 2 ? (
          <code key={i} className={cx('rounded bg-raise px-1.5 py-0.5 font-mono text-[0.9em]', part.length < 24 ? 'whitespace-nowrap' : 'break-words')}>
            {part}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export const Note = ({ children }: { children: ReactNode }) => <p className="max-w-[70ch] text-[15px] text-mute">{children}</p>;
