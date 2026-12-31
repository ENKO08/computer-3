import { cx, Panel, Seg, Slider, TextInput } from '../components/ui';
import { type Base, convert, groupBits, parseRadix, placeTerms, toNumber } from '../lib/radix';
import { trim } from '../lib/perf';
import { useSaved } from '../lib/storage';

const BASES: { value: Base; label: string }[] = [
  { value: 2, label: 'Binary' },
  { value: 8, label: 'Octal' },
  { value: 10, label: 'Decimal' },
  { value: 16, label: 'Hex' },
];

export function RadixLab() {
  const [s, set] = useSaved<{ text: string; base: Base; digits: number; target: Base }>('radix', { text: '4782.125', base: 10, digits: 12, target: 16 });
  const p = parseRadix(s.text, s.base);
  const upd = (x: Partial<typeof s>) => set((o) => ({ ...o, ...x }));
  const steps = p.ok ? convert(p.value, s.target, s.digits) : null;
  const binary = p.ok ? convert(p.value, 2, 36) : null;

  return (
    <div className="grid gap-4">
      <Panel>
        <div className="grid items-start gap-4 md:grid-cols-[1fr_auto_1fr]">
          <TextInput label="Number" value={s.text} onChange={(text) => upd({ text })} error={p.ok ? null : p.error} hint="Fractions are allowed, such as AEF.1B" />
          <Seg label="Written in" value={s.base} options={BASES} onChange={(base) => upd({ base })} />
          <Slider label="Stop after" min={1} max={20} value={s.digits} onChange={(digits) => upd({ digits })} show={`${s.digits} fractional digits`} />
        </div>
      </Panel>
      {p.ok && steps && binary && (
        <>
          <Panel title="The same value in four bases">
            <dl className="grid gap-2">
              {BASES.map((b) => {
                const c = convert(p.value, b.value, s.digits);
                return (
                  <div key={b.value} className={cx('grid gap-x-4 rounded-md border bg-well px-3 py-2 sm:grid-cols-[6rem_1fr_auto] sm:items-baseline', b.value === s.base ? 'border-data' : 'border-line')}>
                    <dt className="text-mute">{b.label}</dt>
                    <dd className="font-mono text-xl font-bold break-all text-data">{c.text}</dd>
                    <dd className={cx('text-sm', c.exact ? 'text-mute' : 'text-addr')}>{c.exact ? 'exact' : 'cut off, never ends or needs more digits'}</dd>
                  </div>
                );
              })}
            </dl>
          </Panel>

          <Panel title="To decimal: add up place values">
            <div className="scroll-x">
              <div className="flex w-max items-end gap-3 pb-2">
                {placeTerms(p.int, p.frac, s.base).map((t, i) => (
                  <div key={i} className={cx('rounded-md px-3 py-2 text-center', t.power < 0 ? 'bg-raise' : 'bg-well')}>
                    <div className="font-mono text-2xl font-bold text-data">{t.digit}</div>
                    <div className="font-mono text-sm text-mute">× {s.base}<sup>{String(t.power).replace('-', '−')}</sup></div>
                    <div className="font-mono text-sm">{trim(t.value, 7)}</div>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-1 font-mono text-lg">= {trim(toNumber(p.value), 14)}</p>
          </Panel>

          <Panel title="From decimal: divide, then multiply" aside={<Seg hideLabel label="Target base" value={s.target} options={BASES.filter((b) => b.value !== 10)} onChange={(target) => upd({ target })} />}>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="mb-2 text-[15px]">Integer part: divide by {s.target}. Read the remainders <strong className="text-addr">upwards</strong>.</p>
                <ol className="font-mono text-[15px]">
                  {steps.intSteps.slice(0, 40).map((x, i) => (
                    <li key={i} className="flex justify-between gap-3 border-b border-line py-1">
                      <span>{`${x.dividend} ÷ ${s.target} = ${x.quotient}`}</span>
                      <span className="font-bold text-addr">r {x.remainder}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-2 font-mono text-lg font-bold break-all text-data">{steps.int}</p>
              </div>
              <div>
                <p className="mb-2 text-[15px]">Fraction: multiply by {s.target}. Read the carries <strong className="text-ctrl">downwards</strong>.</p>
                {steps.fracSteps.length ? (
                  <ol className="font-mono text-[15px]">
                    {steps.fracSteps.map((x, i) => {
                      const f = toNumber(x.fraction);
                      return (
                        <li key={i} className="flex justify-between gap-3 border-b border-line py-1">
                          <span>{`${trim(f, 7)} × ${s.target} = ${trim(f * s.target, 7)}`}</span>
                          <span className="font-bold text-ctrl">{x.digit}</span>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="text-mute">No fractional part.</p>
                )}
                {steps.frac && <p className="mt-2 font-mono text-lg font-bold break-all text-data">.{steps.frac}</p>}
              </div>
            </div>
          </Panel>

          <Panel title="Binary, octal and hex: group the bits">
            {([3, 4] as const).map((size) => {
              const g = groupBits(binary.int, binary.frac, size);
              return (
                <div key={size} className="mb-4 last:mb-0">
                  <p className="mb-1 text-[15px] text-mute">{size === 3 ? 'Groups of three give octal' : 'Groups of four give hexadecimal'}</p>
                  <div className="scroll-x">
                    <div className="flex w-max items-start gap-2 pb-1">
                      {g.int.map((x, i) => (
                        <Group key={i} bits={x.bits} digit={x.digit} padLeft={i === 0 ? g.paddedInt : 0} />
                      ))}
                      {g.frac.length > 0 && <span className="px-1 font-mono text-2xl font-bold">.</span>}
                      {g.frac.map((x, i) => (
                        <Group key={'f' + i} bits={x.bits} digit={x.digit} padRight={i === g.frac.length - 1 ? g.paddedFrac : 0} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
            <p className="mt-2 max-w-[70ch] text-[15px] text-mute">
              Start at the point and work outward. Grey zeros are padding, and they go only on the outer ends.
              {!binary.exact && ' This value has no finite binary form, so the last group here comes from a cut-off fraction.'}
            </p>
          </Panel>
        </>
      )}
    </div>
  );
}

function Group({ bits, digit, padLeft = 0, padRight = 0 }: { bits: string; digit: string; padLeft?: number; padRight?: number }) {
  return (
    <div className="rounded-md bg-well px-2 py-1 text-center font-mono">
      <div className="text-lg">
        {[...bits].map((b, i) => (
          <span key={i} className={i < padLeft || i >= bits.length - padRight ? 'text-mute opacity-60' : 'text-ink'}>
            {b}
          </span>
        ))}
      </div>
      <div className="text-xl font-bold text-data">{digit}</div>
    </div>
  );
}
