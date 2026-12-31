// Shared pieces for the MATH 351 widgets: colours, a preset picker, number formatting, a matrix view
// with highlighted rows and cells, small editable number boxes and an iteration table.
import { ReactNode } from 'react';
import { Inline } from '../../../kit/components/Rich';

/** The course accent, set for the page as --accent. */
export const ACC = 'rgb(var(--accent))';
export const CY = 'rgb(var(--t-blue))';
export const AU = 'rgb(var(--t-au))';
export const CO = 'rgb(var(--t-co))';
export const PU = 'rgb(var(--t-violet))';
export const GR = 'rgb(var(--t-mi))';
export const INK = 'rgb(var(--t-ink))';
export const MUTE = 'rgb(var(--t-mute))';
export const DIM = 'rgb(var(--t-ink) / 0.32)';
export const FAINT = 'rgb(var(--t-ink) / 0.12)';
export const MONO = 'JetBrains Mono, ui-monospace, monospace';

/** A compact drop-down for choosing an example from the notes. */
export function Picker<T extends string>({ value, options, onChange, label = 'Example' }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-[12px] text-ink-mute">
      <span className="hidden sm:inline">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="max-w-[18rem] rounded-lg border border-ink/[0.12] bg-bg px-2 py-1 text-[12.5px] text-ink outline-none focus:border-accent/60">
        {options.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** A short coloured note under a widget. */
export function Note({ children, tone = 'ac' }: { children: ReactNode; tone?: 'ac' | 'au' | 'co' | 'cy' | 'mi' }) {
  const c = { ac: 'border-accent/30 bg-accent/[0.06]', au: 'border-au/35 bg-au/[0.06]', co: 'border-co/35 bg-co/[0.06]', cy: 'border-cy/35 bg-cy/[0.06]', mi: 'border-mi/35 bg-mi/[0.06]' }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-[13px] leading-relaxed text-ink ${c}`}>{typeof children === 'string' ? <Inline text={children} /> : children}</div>;
}

export const Row = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}>{children}</div>
);

export const Sub = ({ children }: { children: ReactNode }) => (
  <div className="mb-1.5 text-[11.5px] font-semibold tracking-[0.04em] text-ink-mute">{children}</div>
);

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** A number with up to `sig` significant figures; very large or small values as a × 10ⁿ. */
export function fmt(v: number, sig = 6): string {
  if (Number.isNaN(v)) return '—';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (Math.abs(v) < 1e-12) return '0';
  const a = Math.abs(v);
  if (a >= 1e7 || a < 1e-4) {
    const [m, e] = v.toExponential(Math.min(sig, 4) - 1).split('e');
    return `${Number(m)}×10${String(Number(e)).split('').map((c) => SUP[c] ?? c).join('')}`;
  }
  return String(Number(v.toPrecision(sig))).replace('-', '−');
}

/** A percentage error. */
export const pct = (v: number, sig = 4) => (Number.isFinite(v) ? `${fmt(v, sig)} %` : v > 0 ? '∞' : '—');

export type Tone = 'ac' | 'cy' | 'au' | 'co' | 'pu' | 'mi' | 'mute' | undefined;
const TONE_TEXT: Record<string, string> = { ac: 'text-accent', cy: 'text-cy', au: 'text-au', co: 'text-co', pu: 'text-pu', mi: 'text-mi', mute: 'text-ink-mute' };
const TONE_BG: Record<string, string> = { ac: 'bg-accent/[0.14]', cy: 'bg-cy/[0.12]', au: 'bg-au/[0.12]', co: 'bg-co/[0.14]', pu: 'bg-pu/[0.16]', mi: 'bg-mi/[0.12]', mute: '' };

/** A matrix in square brackets, optionally augmented with a right-hand side, with highlighted rows and cells. */
export function MatrixView({ A, b, sig = 5, rowTone, cellTone, label, bLabel, x, size = 'md', dimZero = true }: {
  A: number[][]; b?: (number | null)[]; sig?: number;
  rowTone?: (i: number) => Tone; cellTone?: (i: number, j: number) => Tone;
  label?: ReactNode; bLabel?: ReactNode; x?: string[]; size?: 'sm' | 'md'; dimZero?: boolean;
}) {
  const m = A[0]?.length ?? 0;
  const cell = size === 'sm' ? 'px-1.5 py-[3px] text-[11.5px]' : 'px-2 py-1 text-[12.5px]';
  return (
    <div className="inline-flex items-center gap-2">
      {label && <div className="shrink-0 font-mono text-[13px] text-ink-dim">{label}</div>}
      <div className="relative inline-grid rounded-[3px] border-x-2 border-ink/40 px-0.5" style={{ gridTemplateColumns: `repeat(${m + (b ? 1 : 0)}, auto)` }}>
        {A.map((row, i) => [
          ...row.map((v, j) => {
            const t = cellTone?.(i, j) ?? rowTone?.(i);
            const zero = dimZero && Math.abs(v) < 1e-12 && j < i;
            return (
              <div key={`${i}-${j}`} className={`${cell} text-right font-mono tabular-nums ${t ? TONE_TEXT[t] + ' ' + TONE_BG[t] : zero ? 'text-ink-mute' : 'text-ink'}`}>
                {fmt(v, sig)}
              </div>
            );
          }),
          ...(b ? [
            <div key={`${i}-b`} className={`${cell} border-l border-ink/25 text-right font-mono tabular-nums ${rowTone?.(i) ? TONE_TEXT[rowTone(i)!] + ' ' + TONE_BG[rowTone(i)!] : 'text-au'}`}>
              {b[i] === null || b[i] === undefined ? '·' : fmt(b[i] as number, sig)}
            </div>,
          ] : []),
        ])}
      </div>
      {x && <div className="flex flex-col font-mono text-[11px] text-ink-mute">{x.map((s) => <span key={s}>{s}</span>)}</div>}
      {bLabel}
    </div>
  );
}

/** A column vector. */
export function VecView({ v, sig = 5, label, tone }: { v: (number | null)[]; sig?: number; label?: ReactNode; tone?: Tone }) {
  return (
    <div className="inline-flex items-center gap-2">
      {label && <div className="shrink-0 font-mono text-[13px] text-ink-dim">{label}</div>}
      <div className="inline-grid rounded-[3px] border-x-2 border-ink/40 px-0.5">
        {v.map((x, i) => (
          <div key={i} className={`px-2 py-1 text-right font-mono text-[12.5px] tabular-nums ${tone ? TONE_TEXT[tone] : 'text-ink'}`}>{x === null ? '·' : fmt(x, sig)}</div>
        ))}
      </div>
    </div>
  );
}

/** A small number box that keeps what you type until it parses. */
export function NumBox({ value, onChange, width = 'w-16' }: { value: string; onChange: (v: string) => void; width?: string }) {
  const bad = value.trim() !== '' && !Number.isFinite(Number(value));
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode="decimal"
      className={`${width} rounded-md border bg-bg px-1.5 py-1 text-right font-mono text-[12.5px] text-ink outline-none focus:border-accent/60 ${bad ? 'border-co/60' : 'border-ink/[0.12]'}`}
    />
  );
}

/** An n × n system editor: coefficient boxes, a bar, and the right-hand side. */
export function SystemEditor({ A, b, onChange }: { A: string[][]; b: string[]; onChange: (A: string[][], b: string[]) => void }) {
  return (
    <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${A.length}, auto) 0.6rem auto` }}>
      {A.map((row, i) => [
        ...row.map((v, j) => <NumBox key={`${i}-${j}`} value={v} onChange={(s) => onChange(A.map((r, ii) => r.map((c, jj) => (ii === i && jj === j ? s : c))), b)} />),
        <div key={`${i}-bar`} className="mx-auto w-px self-stretch bg-ink/25" />,
        <NumBox key={`${i}-b`} value={b[i]} onChange={(s) => onChange(A, b.map((c, ii) => (ii === i ? s : c)))} />,
      ])}
    </div>
  );
}

export const parseMat = (A: string[][]): number[][] | null => {
  const M = A.map((r) => r.map((s) => Number(s)));
  return M.every((r) => r.every((v) => Number.isFinite(v) && String(v) !== '')) && A.every((r) => r.every((s) => s.trim() !== '')) ? M : null;
};
export const parseVec = (b: string[]): number[] | null => (b.every((s) => s.trim() !== '' && Number.isFinite(Number(s))) ? b.map(Number) : null);
export const toStr = (A: number[][]) => A.map((r) => r.map((v) => String(v)));

/** A table of iterates with each unknown's error. */
export function IterTable({ rows, names, sig = 6, upto = 12, highlight }: { rows: { k: number; x: number[]; err: number[]; maxErr: number }[]; names: string[]; sig?: number; upto?: number; highlight?: number }) {
  const shown = rows.slice(0, upto + 1);
  return (
    <div className="overflow-x-auto rounded-lg border border-ink/[0.07]">
      <table className="w-full min-w-[30rem] text-right font-mono text-[12px]">
        <thead>
          <tr className="border-b border-ink/[0.07] text-ink-mute">
            <th className="px-2 py-1.5 text-left font-normal">k</th>
            {names.map((n) => <th key={n} className="px-2 py-1.5 font-normal" colSpan={2}><Inline text={`$${n}$ · error`} /></th>)}
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.k} className={`border-b border-ink/[0.04] ${highlight === r.k ? 'bg-accent/[0.08]' : ''}`}>
              <td className="px-2 py-1 text-left text-ink-mute">{r.k}</td>
              {r.x.map((v, i) => [
                <td key={`x${i}`} className="px-2 py-1 text-ink">{fmt(v, sig)}</td>,
                <td key={`e${i}`} className={`px-2 py-1 ${Number.isNaN(r.err[i]) ? 'text-ink-mute' : r.err[i] < 1 ? 'text-mi' : r.err[i] > 100 ? 'text-co' : 'text-ink-dim'}`}>{Number.isNaN(r.err[i]) ? '—' : pct(r.err[i], 4)}</td>,
              ])}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > shown.length && <div className="px-2 py-1 text-[11px] text-ink-mute">… {rows.length - shown.length} more iterations not shown</div>}
    </div>
  );
}

/** A button that looks like the rest of the widgets' controls. */
export function MiniBtn({ children, onClick, on = false, title }: { children: ReactNode; onClick: () => void; on?: boolean; title?: string }) {
  return (
    <button type="button" title={title} onClick={onClick} className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium ${on ? 'border-accent/60 bg-accent/[0.14] text-accent' : 'border-ink/[0.12] text-ink-dim hover:border-ink/25 hover:text-ink'}`}>
      {children}
    </button>
  );
}
