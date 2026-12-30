import { useEffect, useState } from 'react';
import { Button, cx, Panel, Seg, Stat, TextInput } from '../components/ui';
import { alu, type AluOp, type AluResult, type AluWidth, type Flags, type SubCarry } from '../lib/alu';
import { bin, binGroups, hex, parseOperand, pow2, toBits } from '../lib/bits';
import { useSaved } from '../lib/storage';

interface Saved {
  op: AluOp;
  width: AluWidth;
  a: string;
  b: string;
  subCarry: SubCarry;
}

const OPS: { value: AluOp; label: string }[] = [
  { value: 'ADD', label: 'ADD' },
  { value: 'SUB', label: 'SUB' },
  { value: 'AND', label: 'AND' },
  { value: 'OR', label: 'OR' },
  { value: 'XOR', label: 'XOR' },
  { value: 'SHL', label: 'Shift left' },
  { value: 'SHR', label: 'Shift right' },
  { value: 'SAR', label: 'Shift right, keep sign' },
];

const EXAMPLES: { label: string; op: AluOp; a: string; b: string }[] = [
  { label: '+127 + 1', op: 'ADD', a: '0x7F', b: '1' },
  { label: '−1 + 1', op: 'ADD', a: '-1', b: '1' },
  { label: '−128 + −128', op: 'ADD', a: '-128', b: '-128' },
  { label: '12 − 20', op: 'SUB', a: '12', b: '20' },
  { label: '80 − (−80)', op: 'SUB', a: '80', b: '-80' },
];

export function AluLab() {
  const [s, set] = useSaved<Saved>('alu', { op: 'ADD', width: 8, a: '0x6A', b: '0x53', subCarry: 'borrow' });
  const isShift = s.op === 'SHL' || s.op === 'SHR' || s.op === 'SAR';
  const pa = parseOperand(s.a, s.width);
  const pbRaw = parseOperand(s.b, s.width);
  const pb = isShift && pbRaw.ok && pbRaw.value > s.width ? { ok: false as const, error: `Shift by 0 to ${s.width} places` } : pbRaw;
  const r = pa.ok && pb.ok ? alu(s.op, pa.value, pb.value, s.width, s.subCarry) : null;

  const [shown, setShown] = useState<number | null>(null); // columns revealed while the carry ripples
  const key = `${s.op}${s.width}${s.a}|${s.b}`;
  useEffect(() => setShown(null), [key]);
  useEffect(() => {
    if (shown === null) return;
    if (shown >= s.width) return setShown(null);
    const id = setTimeout(() => setShown((n) => (n === null ? null : n + 1)), 420);
    return () => clearTimeout(id);
  }, [shown, s.width]);

  const upd = (p: Partial<Saved>) => set((x) => ({ ...x, ...p }));
  const reading = (p: ReturnType<typeof parseOperand>) => (p.ok ? `${binGroups(p.value, s.width)} = 0x${hex(p.value, s.width / 4)}` : undefined);

  return (
    <div className="grid gap-4">
      <Panel>
        <div className="mb-4 flex flex-wrap gap-4">
          <Seg label="Operation" value={s.op} options={OPS} onChange={(op) => upd({ op })} />
          <Seg label="Width" value={s.width} options={[4, 8, 16].map((w) => ({ value: w as AluWidth, label: `${w}-bit` }))} onChange={(width) => upd({ width })} />
          {s.op === 'SUB' && (
            <Seg
              label="C after SUB means"
              value={s.subCarry}
              options={[
                { value: 'borrow', label: 'Borrow (8085, x86)' },
                { value: 'carry', label: 'Raw carry-out' },
              ]}
              onChange={(subCarry) => upd({ subCarry })}
            />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="A" value={s.a} onChange={(a) => upd({ a })} error={pa.ok ? null : pa.error} hint={reading(pa)} />
          <TextInput label={isShift ? 'Places to shift' : 'B'} value={s.b} onChange={(b) => upd({ b })} error={pb.ok ? null : pb.error} hint={isShift ? 'C catches the last bit pushed out' : reading(pb)} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-sm text-mute">Try</span>
          {EXAMPLES.map((e) => (
            <button key={e.label} type="button" className="min-h-9 rounded-md border border-line px-3 font-mono text-sm text-data hover:border-data" onClick={() => upd({ op: e.op, a: e.a, b: e.b, width: 8 })}>
              {e.label}
            </button>
          ))}
        </div>
      </Panel>

      {r && (
        <>
          <Panel
            title={r.adder ? (s.op === 'SUB' ? 'One adder: A + NOT B + 1' : 'Carry chain') : r.shift ? 'Bits moving' : 'Bit by bit'}
            aside={r.adder && <Button onClick={() => setShown(0)}>{shown === null ? 'Watch the carry ripple' : `Bit ${Math.min(shown, s.width - 1)}`}</Button>}
          >
            <BitGrid r={r} shown={shown ?? s.width} />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <Panel title="Flags in the PSW">
              <ul className="grid gap-2">
                {(['C', 'Z', 'N', 'V', 'P'] as const).map((f) => (
                  <li key={f} className={cx('grid grid-cols-[4.5rem_1fr] items-center gap-3 rounded-md border bg-well px-3 py-2', r.flags[f] ? (f === 'V' ? 'border-alert' : 'border-ctrl') : 'border-line')}>
                    <span className={cx('font-mono text-xl font-bold', r.flags[f] ? (f === 'V' ? 'text-alert' : 'text-ctrl') : 'text-mute')}>{`${f} = ${r.flags[f]}`}</span>
                    <span className="text-[15px]">{explain(f, r)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="What the result means">
              <div className="mb-4 grid grid-cols-2 gap-4">
                <Reading label="Unsigned" r={r.unsigned} op={s.op} />
                <Reading label="Signed" r={r.signed} op={s.op} />
              </div>
              <NumberWheel r={r} />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function explain(f: keyof Flags, r: AluResult): string {
  const w = r.width;
  const msb = w - 1;
  switch (f) {
    case 'Z':
      return r.flags.Z ? 'All stored bits are 0.' : 'At least one stored bit is 1.';
    case 'N':
      return `Copies bit ${msb} of the result.`;
    case 'P': {
      const ones = toBits(r.result, w).filter(Boolean).length;
      return `The result has ${ones} one${ones === 1 ? '' : 's'}, ${ones % 2 ? 'odd' : 'even'}. P = 1 means even.`;
    }
    case 'V':
      if (r.adder) return `Carry into bit ${msb} is ${r.adder.carryIntoMsb}, carry out is ${r.adder.carryOutMsb}. V is their XOR. ${r.flags.V ? 'The signed answer does not fit.' : 'The signed answer fits.'}`;
      if (r.op === 'SHL') return r.flags.V ? 'Doubling left the signed range.' : 'The signed value is still correct.';
      return 'Cleared. This operation cannot overflow.';
    case 'C':
      if (r.op === 'ADD') return r.flags.C ? `A carry left bit ${msb}: the unsigned sum needs ${w + 1} bits.` : 'No carry out: the unsigned sum fits.';
      if (r.op === 'SUB') {
        const borrow = r.adder!.borrow;
        return borrow === r.flags.C ? (borrow ? 'Borrow needed: A < B as unsigned numbers.' : 'No borrow: A ≥ B as unsigned numbers.') : r.flags.C ? 'The adder carried out, which means no borrow.' : 'The adder did not carry out, which means a borrow.';
      }
      if (r.shift) return r.shift.count ? `The last bit pushed out was ${r.shift.lastOut}.` : 'Nothing was shifted.';
      return 'Cleared by logic operations.';
  }
}

const SYMBOL: Record<AluOp, string> = { ADD: '+', SUB: '−', AND: 'AND', OR: 'OR', XOR: 'XOR', SHL: '<<', SHR: '>>', SAR: '>>' };

function Reading({ label, r, op }: { label: string; r: AluResult['signed']; op: AluOp }) {
  const arithmetic = op === 'ADD' || op === 'SUB' || op === 'SHL';
  return (
    <div>
      <Stat label={label} value={r.stored} tone={arithmetic && !r.fits ? 'alert' : 'data'} />
      {arithmetic && (
        <p className={cx('text-sm', r.fits ? 'text-mute' : 'text-alert')}>
          {op === 'SHL' ? `True value ${r.exact}` : `${r.a} ${SYMBOL[op]} ${r.b < 0 ? `(${r.b})` : r.b} = ${r.exact}`}
          {r.fits ? '. Correct.' : '. Does not fit.'}
        </p>
      )}
    </div>
  );
}

function BitGrid({ r, shown }: { r: AluResult; shown: number }) {
  const w = r.width;
  const order = Array.from({ length: w }, (_, i) => w - 1 - i);
  const A = toBits(r.a, w);
  const B = toBits(r.b, w);
  const R = toBits(r.result, w);
  const cell = 'grid h-10 w-7 place-items-center rounded font-mono text-lg font-bold sm:w-9';
  const Row = ({ name, get, tone, faded }: { name: string; get: (bit: number) => string; tone: (bit: number) => string; faded?: (bit: number) => boolean }) => (
    <tr>
      <th scope="row" className="sticky left-0 bg-card pr-2 text-left text-sm font-normal whitespace-nowrap text-mute">{name}</th>
      {order.map((b) => (
        <td key={b} className="p-px sm:p-0.5">
          <div className={cx(cell, tone(b), faded?.(b) && 'opacity-15')}>{get(b)}</div>
        </td>
      ))}
    </tr>
  );
  const hidden = (b: number) => b >= shown;
  const msb = w - 1;
  const seam = r.flags.V === 1;
  return (
    <div className="scroll-x">
      <table className="border-collapse">
        <thead>
          <tr>
            <th className="sticky left-0 bg-card pr-2 text-left text-sm font-normal text-mute">Bit</th>
            {order.map((b) => (
              <th key={b} className="text-sm font-normal text-mute">{b}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.adder && (
            <Row
              name="Carry in"
              get={(b) => String(r.adder!.columns[b].carryIn)}
              tone={(b) => (b === msb && seam ? 'bg-alert text-bg' : r.adder!.columns[b].carryIn ? 'bg-addr text-bg' : 'text-mute')}
              faded={(b) => b > shown}
            />
          )}
          <Row name="A" get={(b) => String(A[b])} tone={() => 'bg-well text-ink'} />
          {r.adder && <Row name={r.op === 'SUB' ? 'NOT B' : 'B'} get={(b) => String(r.adder!.columns[b].b)} tone={() => 'bg-well text-ink'} />}
          {!r.adder && !r.shift && <Row name="B" get={(b) => String(B[b])} tone={() => 'bg-well text-ink'} />}
          <Row name="Result" get={(b) => String(R[b])} tone={(b) => (b === msb && seam ? 'border-2 border-alert text-alert' : 'border-2 border-data text-data')} faded={hidden} />
          {r.adder && (
            <Row
              name="Carry out"
              get={(b) => String(r.adder!.columns[b].carryOut)}
              tone={(b) => (b === msb && seam ? 'bg-alert text-bg' : r.adder!.columns[b].carryOut ? 'bg-addr text-bg' : 'text-mute')}
              faded={hidden}
            />
          )}
        </tbody>
      </table>
      {r.adder && (
        <p className="mt-3 max-w-[70ch] text-[15px] text-mute">
          {r.op === 'SUB' && 'The 1 entering bit 0 completes the two’s complement of B. '}
          {`Each carry out feeds the carry in of the next bit to the left. V compares the two carries at bit ${msb}.`}
        </p>
      )}
      {r.shift && (
        <p className="mt-3 max-w-[70ch] text-[15px] text-mute">
          {`${r.shift.count} place${r.shift.count === 1 ? '' : 's'}. `}
          {r.op === 'SAR' ? 'The sign bit is copied into the empty places, so a negative number stays negative.' : 'Empty places are filled with 0.'}
        </p>
      )}
    </div>
  );
}

/** Two's complement as a circle. Crossing the seam at the bottom is signed overflow. */
function NumberWheel({ r }: { r: AluResult }) {
  const R = 92;
  const c = 130;
  const n = pow2(r.width);
  const at = (value: number, radius = R): [number, number] => {
    const th = (value / n) * 2 * Math.PI - Math.PI / 2;
    return [c + radius * Math.cos(th), c + radius * Math.sin(th)];
  };
  const half = n / 2;
  const move = r.op === 'ADD' ? r.signed.b : r.op === 'SUB' ? -r.signed.b : null;
  const bad = r.flags.V === 1;
  const start = r.signed.a;
  const [ax, ay] = at(start);
  const [rx, ry] = at(r.signed.stored);
  let arc = '';
  if (move) {
    const steps = 48;
    const pts = Array.from({ length: steps + 1 }, (_, i) => at(start + (move * i) / steps, 70));
    arc = 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L');
  }
  const [s0x, s0y] = at(half - 0.5, R - 14);
  const [s1x, s1y] = at(half - 0.5, R + 14);
  return (
    <figure className="m-0">
      <svg viewBox="0 0 260 278" className="mx-auto block w-full max-w-[290px]" role="img" aria-label={`Number wheel: from ${start} to ${r.signed.stored}${bad ? ', crossing the overflow seam' : ''}`}>
        <defs>
          <marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" fill={bad ? 'var(--color-alert)' : 'var(--color-ctrl)'} />
          </marker>
        </defs>
        <circle cx={c} cy={c} r={R} fill="none" stroke="var(--color-line)" strokeWidth={10} />
        <path d={`M${s0x} ${s0y}L${s1x} ${s1y}`} stroke="var(--color-alert)" strokeWidth={4} />
        <text x={c} y={18} fontSize={13} textAnchor="middle" fill="var(--color-mute)">0</text>
        <text x={c + 16} y={c + R + 32} fontSize={13} fill="var(--color-mute)">{`+${half - 1}`}</text>
        <text x={c - 16} y={c + R + 32} fontSize={13} textAnchor="end" fill="var(--color-mute)">{`−${half}`}</text>
        {arc && <path d={arc} fill="none" stroke={bad ? 'var(--color-alert)' : 'var(--color-ctrl)'} strokeWidth={4} markerEnd="url(#tip)" />}
        <circle cx={ax} cy={ay} r={8} fill="var(--color-ink)" stroke="var(--color-card)" strokeWidth={2} />
        <circle cx={rx} cy={ry} r={9} fill="var(--color-data)" stroke="var(--color-card)" strokeWidth={2} />
        <text x={c} y={c - 8} fontSize={13} textAnchor="middle" fill="var(--color-ink)">{`A ${start}`}</text>
        <text x={c} y={c + 16} fontSize={17} fontWeight={700} textAnchor="middle" fill="var(--color-data)">{r.signed.stored}</text>
      </svg>
      <figcaption className="mt-1 text-center text-sm text-mute">
        {move === null ? `Result ${bin(r.result, r.width)} on the signed wheel.` : bad ? 'The move crosses the red seam, so V = 1.' : 'The move stays clear of the red seam, so V = 0.'}
      </figcaption>
    </figure>
  );
}
