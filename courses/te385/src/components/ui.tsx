import { type ReactNode, useEffect, useId, useState } from 'react';
import { parseNum, toText } from '../lib/num';
import { parseSeq, type Seq } from '../lib/seq';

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
  label: ReactNode;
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

export function Select<T extends string | number>({ label, value, options, onChange, hideLabel }: { label: ReactNode; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; hideLabel?: boolean }) {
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

export function Stat({ label, value, tone = 'ink', note }: { label: ReactNode; value: ReactNode; tone?: Tone; note?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-sm text-mute">{label}</div>
      <div className={cx('font-mono text-[22px] leading-tight font-bold break-words', TONE[tone])}>{value}</div>
      {note && <div className="mt-0.5 text-sm text-mute">{note}</div>}
    </div>
  );
}

export const Note = ({ children }: { children: ReactNode }) => <p className="max-w-[70ch] text-[15px] text-mute">{children}</p>;

/** A number box that also takes 1/3 and 2π. Out-of-range or unreadable text is kept, marked and ignored. */
export function Num({ label, value, onChange, min = -100, max = 100, step = 1, className }: { label: ReactNode; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; className?: string }) {
  const id = useId();
  const [text, setText] = useState(() => toText(value));
  const parsed = parseNum(text);
  const ok = parsed !== null && parsed >= min && parsed <= max;
  useEffect(() => {
    if (parsed === null || Math.abs(parsed - value) > 1e-9) setText(toText(value));
  }, [value]);
  const nudge = (d: number) => {
    const v = Math.min(max, Math.max(min, Number(((ok ? parsed! : value) + d * step).toFixed(9))));
    setText(toText(v));
    onChange(v);
  };
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="mb-1 block text-sm text-mute">
        {label}
      </label>
      <div className={cx('grid grid-cols-[36px_minmax(0,1fr)_36px] overflow-hidden rounded-md border bg-well', ok ? 'border-line' : 'border-alert')}>
        <button type="button" tabIndex={-1} aria-label="Lower" className="min-h-11 text-lg text-mute hover:bg-raise hover:text-ink" onClick={() => nudge(-1)}>
          −
        </button>
        <input
          id={id}
          className="w-full min-w-0 bg-transparent text-center font-mono text-base outline-offset-[-2px]"
          value={text}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={!ok}
          onChange={(e) => {
            setText(e.target.value);
            const v = parseNum(e.target.value);
            if (v !== null && v >= min && v <= max) onChange(v);
          }}
          onBlur={() => setText(toText(value))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              nudge(e.key === 'ArrowUp' ? 1 : -1);
            }
          }}
        />
        <button type="button" tabIndex={-1} aria-label="Raise" className="min-h-11 text-lg text-mute hover:bg-raise hover:text-ink" onClick={() => nudge(1)}>
          +
        </button>
      </div>
    </div>
  );
}

/** A sequence typed as 1, 2, -1 with the index of its first value. */
export function SeqInput({ label, seq, onChange, max = 8 }: { label: ReactNode; seq: Seq; onChange: (s: Seq) => void; max?: number }) {
  const [text, setText] = useState(() => seq.values.map(toText).join(', '));
  const read = parseSeq(text, max);
  useEffect(() => {
    if (!read.ok || read.values.join() !== seq.values.join()) setText(seq.values.map(toText).join(', '));
  }, [seq.values]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_9rem] gap-3">
      <TextInput
        label={label}
        value={text}
        error={read.ok ? null : read.error}
        onChange={(t) => {
          setText(t);
          const r = parseSeq(t, max);
          if (r.ok) onChange({ ...seq, values: r.values });
        }}
      />
      <Num label="First index" value={seq.start} min={-9} max={9} onChange={(v) => onChange({ ...seq, start: Math.round(v) })} />
    </div>
  );
}

export function Transport({ playing, onRun, onStep, onBack, onReset, onEnd, atStart, atEnd, speed, onSpeed, stepLabel = 'Step' }: { playing: boolean; onRun: () => void; onStep: () => void; onBack: () => void; onReset: () => void; onEnd: () => void; atStart: boolean; atEnd: boolean; speed: number; onSpeed: (v: number) => void; stepLabel?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button kind="main" className="min-w-24" onClick={onStep} disabled={atEnd || playing}>
        {stepLabel}
      </Button>
      <Button className="min-w-24" onClick={onRun} disabled={atEnd && !playing}>
        {playing ? 'Pause' : 'Run'}
      </Button>
      <Button onClick={onBack} disabled={atStart || playing}>
        Back
      </Button>
      <Button onClick={onEnd} disabled={atEnd}>
        To the end
      </Button>
      <Button onClick={onReset} disabled={atStart && !playing}>
        Reset
      </Button>
      <div className="w-full min-w-36 sm:ml-auto sm:w-44">
        <Slider label="Speed" min={1} max={6} value={speed} show={`${speed}×`} onChange={onSpeed} />
      </div>
    </div>
  );
}
