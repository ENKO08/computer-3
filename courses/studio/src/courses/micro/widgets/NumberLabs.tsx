// Lecture 1 number-system widgets: Axiom 1 (place values, any base to decimal), Axiom 2 (repeated
// division and multiplication, decimal to any base) and Axioms 3 and 4 (grouping bits through binary).
import { useMemo, useState, type ReactNode } from 'react';
import { Panel, Seg, Field } from '../../../kit/components/ui';
import { Tex } from '../../../kit/components/Tex';
import { useSteps, StepBar, Narration } from '../../../kit/components/Stepper';
import { parseRadix, convert, placeTerms, groupBits, type Base, type Rational } from '../engine/radix';
import { decimalOf, fractionPart, digitGroups, BASE_NAME } from '../engine/mpu';
import { Picker, Cell, Note, Row, Sub } from './common';

const SUBSCRIPT: Record<number, string> = { 2: '₂', 8: '₈', 10: '₁₀', 16: '₁₆' };
const sub = (b: number) => SUBSCRIPT[b] ?? `(${b})`;
const VAL = '0123456789ABCDEF';

const mul = (a: Rational, b: Rational): Rational => ({ num: a.num * b.num, den: a.den * b.den });
const add = (a: Rational, b: Rational): Rational => ({ num: a.num * b.den + b.num * a.den, den: a.den * b.den });
const ratTex = (r: Rational) => (r.den === 1n ? String(r.num) : `\\tfrac{${r.num}}{${r.den}}`);

// ================================================================================================ Axiom 1
const RADIX_PRE: Record<string, { label: string; text: string; base: Base }> = {
  e31: { label: 'Example 3-1 · 10110₂', text: '10110', base: 2 },
  e32: { label: 'Example 3-2 · 10110.101₂', text: '10110.101', base: 2 },
  e33: { label: 'Example 3-3 · 1111.001₂', text: '1111.001', base: 2 },
  e34: { label: 'Example 3-4 · 1001.111₂', text: '1001.111', base: 2 },
  e35: { label: 'Example 3-5 · 7653₈', text: '7653', base: 8 },
  e36: { label: 'Example 3-6 · 7653.32₈', text: '7653.32', base: 8 },
  e310: { label: 'Example 3-10 · AEF.1B₁₆', text: 'AEF.1B', base: 16 },
  addr: { label: 'An address · 1A3F₁₆', text: '1A3F', base: 16 },
};

export function RadixLab({ arg }: { arg: string }) {
  const start = RADIX_PRE[arg] ? arg : 'e32';
  const [key, setKey] = useState(start);
  const [text, setText] = useState(RADIX_PRE[start].text);
  const [base, setBase] = useState<Base>(RADIX_PRE[start].base);
  const load = (k: string) => { const p = RADIX_PRE[k]; if (!p) return; setKey(k); setText(p.text); setBase(p.base); };
  const parsed = useMemo(() => parseRadix(text, base), [text, base]);
  const work = useMemo(() => {
    if (!parsed.ok) return null;
    const B = BigInt(base);
    const terms = placeTerms(parsed.int, parsed.frac, base).map((t) => {
      const d = BigInt(VAL.indexOf(t.digit));
      const w: Rational = t.power >= 0 ? { num: B ** BigInt(t.power), den: 1n } : { num: 1n, den: B ** BigInt(-t.power) };
      return { ...t, d, w, product: mul({ num: d, den: 1n }, w) };
    });
    const running: Rational[] = [];
    terms.reduce<Rational>((acc, t) => { const s = add(acc, t.product); running.push(s); return s; }, { num: 0n, den: 1n });
    return { terms, running, total: parsed.value };
  }, [parsed, base]);
  const n = work ? work.terms.length : 0;
  const s = useSteps(n + 1, { resetKey: `${text}|${base}`, at: 'end', interval: 900 });
  const shown = s.i; // how many terms are added so far
  const cur = work && shown > 0 ? work.terms[shown - 1] : null;
  const intCount = parsed.ok ? parsed.int.length : 0;

  return (
    <Panel
      title="Axiom 1: every digit is worth digit × baseⁿ"
      sub="Multiply each digit by its place value and add. Places left of the point are r⁰, r¹, r² …; places right of it are r⁻¹, r⁻² …"
      right={<Picker value={key as string} onChange={load} options={[...Object.entries(RADIX_PRE).map(([v, p]) => ({ v, label: p.label })), ...(key === 'custom' ? [{ v: 'custom', label: 'Your own number' }] : [])]} />}
      foot="Hexadecimal digits A–F are worth 10–15. A digit that is 0 contributes nothing, so in binary you only add the place values under the 1s."
    >
      <Row className="mb-3">
        <Field value={text} onChange={(v) => { setText(v); setKey('custom'); }} width="w-44" label="Number" placeholder="e.g. 7653.32" />
        <Seg value={String(base) as '2' | '8' | '16'} onChange={(v) => { setBase(Number(v) as Base); setKey('custom'); }} options={[{ v: '2', label: 'binary' }, { v: '8', label: 'octal' }, { v: '16', label: 'hex' }]} size="sm" />
      </Row>
      {!parsed.ok || !work ? <Note tone="co">{parsed.ok ? 'Type a number.' : parsed.error}</Note> : (
        <>
          <div className="overflow-x-auto pb-1">
            <table className="mx-auto border-separate border-spacing-x-1.5 border-spacing-y-1 text-center">
              <tbody>
                <tr className="text-[12px] text-ink-mute">
                  <td className="pr-2 text-right text-[11px]">place</td>
                  {work.terms.map((t, i) => (
                    <td key={i} className={i === intCount ? 'pl-3' : ''}><Tex>{`${base}^{${t.power}}`}</Tex></td>
                  ))}
                </tr>
                <tr>
                  <td className="pr-2 text-right text-[11px] text-ink-mute">digit</td>
                  {work.terms.map((t, i) => (
                    <td key={i} className={`relative ${i === intCount ? 'pl-3' : ''}`}>
                      {i === intCount && <span className="absolute -left-0.5 bottom-1 font-mono text-[20px] text-ink">.</span>}
                      <Cell size="lg" tone={i === shown - 1 ? 'au' : i < shown ? 'ac' : 'ink'} dim={i >= shown}>{t.digit}</Cell>
                    </td>
                  ))}
                </tr>
                <tr className="text-[12px]">
                  <td className="pr-2 text-right text-[11px] text-ink-mute">worth</td>
                  {work.terms.map((t, i) => (
                    <td key={i} className={`${i === intCount ? 'pl-3' : ''} ${i < shown ? 'text-ink' : 'text-ink-mute opacity-50'}`}>
                      <Tex>{t.d === 0n ? '0' : ratTex(t.product)}</Tex>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 space-y-2">
            <StepBar s={s} compact />
            <Narration tone={shown === n ? 'mi' : 'ac'}>
              {shown === 0 ? `Start with a total of 0. Each step adds one digit's worth.`
                : shown < n || !cur ? `The ${cur!.digit}${cur!.digit >= 'A' ? ` (= ${cur!.d})` : ''} sits in the $${base}^{${cur!.power}}$ place, so it is worth $${cur!.d} \\times ${ratTex(cur!.w)} = ${ratTex(cur!.product)}$. Running total: $${decimalOf(work.running[shown - 1])}$.`
                : `All ${n} digits added: $${text.toUpperCase()}_{${base}} = ${decimalOf(work.total, 14)}_{10}$.`}
            </Narration>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <Result label="Integer part" value={String(work.total.num / work.total.den)} />
            <Result label="Fraction part" value={fractionPart(work.total).num === 0n ? 'none' : <Tex>{`${ratTex(fractionPart(work.total))} = ${decimalOf(fractionPart(work.total), 14)}`}</Tex>} />
            <Result label={`${BASE_NAME[base]} → decimal`} tone value={<span>{decimalOf(work.total, 14)}<sub className="text-[10px]">10</sub></span>} />
          </div>
        </>
      )}
    </Panel>
  );
}

function Result({ label, value, tone = false }: { label: string; value: ReactNode; tone?: boolean }) {
  return (
    <div className={`rounded-lg border px-3 py-2 ${tone ? 'border-accent/40 bg-accent/[0.07]' : 'border-white/[0.08] bg-bg/60'}`}>
      <div className="text-[11px] text-ink-mute">{label}</div>
      <div className={`font-mono text-[15px] ${tone ? 'text-accent' : 'text-ink'}`}>{value}</div>
    </div>
  );
}

// ================================================================================================ Axiom 2
const DIV_PRE: Record<string, { label: string; text: string; base: Base; digits: number }> = {
  e314: { label: 'Example 3-14 · 57.625 → binary', text: '57.625', base: 2, digits: 8 },
  e318: { label: 'Example 3-18 · 157.625 → octal', text: '157.625', base: 8, digits: 8 },
  e322: { label: 'Example 3-22 · 4782.125 → hex', text: '4782.125', base: 16, digits: 8 },
  oct7: { label: '157.7 → octal (never ends)', text: '157.7', base: 8, digits: 3 },
  tenth: { label: '0.1 → binary (never ends)', text: '0.1', base: 2, digits: 8 },
  byte: { label: '255 → hex', text: '255', base: 16, digits: 8 },
};

export function DivideLab({ arg }: { arg: string }) {
  const start = DIV_PRE[arg] ? arg : 'e314';
  const [key, setKey] = useState(start);
  const [text, setText] = useState(DIV_PRE[start].text);
  const [base, setBase] = useState<Base>(DIV_PRE[start].base);
  const [digits, setDigits] = useState(DIV_PRE[start].digits);
  const load = (k: string) => { const p = DIV_PRE[k]; if (!p) return; setKey(k); setText(p.text); setBase(p.base); setDigits(p.digits); };
  const parsed = useMemo(() => parseRadix(text, 10), [text]);
  const c = useMemo(() => (parsed.ok ? convert(parsed.value, base, digits) : null), [parsed, base, digits]);
  const nInt = c ? c.intSteps.length : 0;
  const nFrac = c ? c.fracSteps.length : 0;
  const s = useSteps(nInt + nFrac + 1, { resetKey: `${text}|${base}|${digits}`, at: 'end', interval: 800 });
  const intShown = Math.min(nInt, s.i);
  const fracShown = Math.max(0, s.i - nInt);
  const hasFrac = !!parsed.ok && parsed.value.num % parsed.value.den !== 0n;
  const B = BigInt(base);
  const dig = (d: string) => (base === 16 && VAL.indexOf(d) >= 10 ? `${d} (${VAL.indexOf(d)})` : d);
  const intDone = intShown === nInt;
  const fracDone = fracShown === nFrac;

  let say = '';
  if (c) {
    if (s.i === 0) say = `Split the number: integer part ${String(parsed.ok ? parsed.value.num / parsed.value.den : '')}${hasFrac ? ` and fraction part 0.${text.split('.')[1] ?? ''}` : ''}. The integer is divided by ${base} again and again; the fraction is multiplied by ${base} again and again.`;
    else if (s.i <= nInt) { const st = c.intSteps[s.i - 1]; say = `${st.dividend} ÷ ${base} = ${st.quotient} remainder ${dig(st.remainder)}.${st.quotient === 0n ? ' The quotient is 0, so the division stops. Read the remainders from the bottom up.' : ''}`; }
    else { const st = c.fracSteps[s.i - nInt - 1]; const prod = mul(st.fraction, { num: B, den: 1n }); say = `${decimalOf(st.fraction)} × ${base} = ${decimalOf(prod)}: the carry (whole-number part) is ${dig(st.digit)}; carry the fraction ${decimalOf(fractionPart(prod))} to the next line.${s.i === nInt + nFrac ? (c.exact ? ' The fraction is now 0, so stop. Read the carries from the top down.' : ` Stop here: ${digits} digits were asked for, and the fraction is not 0 yet.`) : ''}`; }
  }

  return (
    <Panel
      title="Axiom 2: divide the integer, multiply the fraction"
      sub="Integer part: divide by the new base until the quotient is 0 and read the remainders upwards. Fraction part: multiply by the new base and read the carries downwards."
      right={<Picker value={key} onChange={load} options={[...Object.entries(DIV_PRE).map(([v, p]) => ({ v, label: p.label })), ...(key === 'custom' ? [{ v: 'custom', label: 'Your own number' }] : [])]} />}
      foot="Why upwards? The first remainder is the units digit (r⁰): it belongs at the right-hand end. Why downwards? The first carry is the r⁻¹ digit: it belongs just after the point."
    >
      <Row className="mb-3">
        <Field value={text} onChange={(v) => { setText(v); setKey('custom'); }} width="w-36" label="Decimal" placeholder="e.g. 157.625" />
        <span className="text-[12.5px] text-ink-dim">to</span>
        <Seg value={String(base) as '2' | '8' | '16'} onChange={(v) => { setBase(Number(v) as Base); setKey('custom'); }} options={[{ v: '2', label: 'binary' }, { v: '8', label: 'octal' }, { v: '16', label: 'hex' }]} size="sm" />
        {hasFrac && (
          <label className="flex items-center gap-2 text-[12.5px] text-ink-dim">fraction digits
            <input type="range" className="range range-ac w-24" min={1} max={16} step={1} value={digits} onChange={(e) => { setDigits(Number(e.target.value)); setKey('custom'); }} />
            <span className="w-5 font-mono text-ink">{digits}</span>
          </label>
        )}
      </Row>
      {!c ? <Note tone="co">{parsed.ok ? 'Type a number.' : parsed.error}</Note> : (
        <>
          <div className={`grid gap-4 ${hasFrac ? 'md:grid-cols-2' : ''}`}>
            <div>
              <Sub>Integer part: ÷ {base}, read remainders ↑</Sub>
              <table className="w-full text-[13px]">
                <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 text-left font-medium">divide</th><th className="text-right font-medium">quotient</th><th className="text-right font-medium">remainder</th></tr></thead>
                <tbody className="font-mono">
                  {c.intSteps.map((st, i) => (
                    <tr key={i} className={`border-t border-white/[0.06] ${i < intShown ? '' : 'opacity-0'}`}>
                      <td className="py-1 text-ink-dim">{String(st.dividend)} ÷ {base}</td>
                      <td className="text-right text-ink">{String(st.quotient)}</td>
                      <td className="text-right"><span className={i === intShown - 1 && s.i <= nInt ? 'text-au' : 'text-accent'}>{dig(st.remainder)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {intDone && <div className="mt-2 text-[12.5px] text-ink-dim">Read upwards: <span className="font-mono text-[15px] text-accent">{c.int}</span><sub>{base}</sub></div>}
            </div>
            {hasFrac && (
              <div>
                <Sub>Fraction part: × {base}, read carries ↓</Sub>
                <table className="w-full text-[13px]">
                  <thead><tr className="text-[11px] text-ink-mute"><th className="py-1 text-left font-medium">multiply</th><th className="text-right font-medium">product</th><th className="text-right font-medium">carry</th></tr></thead>
                  <tbody className="font-mono">
                    {c.fracSteps.map((st, i) => {
                      const prod = mul(st.fraction, { num: B, den: 1n });
                      return (
                        <tr key={i} className={`border-t border-white/[0.06] ${i < fracShown ? '' : 'opacity-0'}`}>
                          <td className="py-1 text-ink-dim">{decimalOf(st.fraction)} × {base}</td>
                          <td className="text-right text-ink">{decimalOf(prod)}</td>
                          <td className="text-right"><span className={i === fracShown - 1 ? 'text-au' : 'text-cy'}>{dig(st.digit)}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {fracDone && s.i > nInt && <div className="mt-2 text-[12.5px] text-ink-dim">Read downwards: <span className="font-mono text-[15px] text-cy">.{c.frac}</span><sub>{base}</sub>{!c.exact && <span className="text-au"> … (stopped)</span>}</div>}
              </div>
            )}
          </div>
          <div className="mt-3 space-y-2">
            <StepBar s={s} compact />
            <Narration tone={s.i === nInt + nFrac ? 'mi' : 'ac'}>{s.i === nInt + nFrac ? `${text} in base 10 = **${c.text}${sub(base)}**${c.exact ? '' : ` to ${digits} fraction digits (truncated — the digits go on for ever)`}.` : say}</Narration>
          </div>
          {!c.exact && <div className="mt-2"><Note tone="au">{`This fraction never becomes 0 in base ${base}: the same fractions come round again, so the digits repeat. An exam question will say how many digits to give — stop there and say that you truncated.`}</Note></div>}
        </>
      )}
    </Panel>
  );
}

// ================================================================================================ Axioms 3 and 4
const GROUP_PRE: Record<string, { label: string; text: string; from: Base; to: Base }> = {
  e325: { label: 'Example 3-25 · 1001110111.01011₂ → octal', text: '1001110111.01011', from: 2, to: 8 },
  e328: { label: 'Example 3-28 · same number → hex', text: '1001110111.01011', from: 2, to: 16 },
  e330: { label: 'Example 3-30 · 7671.13₈ → binary', text: '7671.13', from: 8, to: 2 },
  e334: { label: 'Example 3-34 · ABCD.EF₁₆ → binary', text: 'ABCD.EF', from: 16, to: 2 },
  e336: { label: 'Example 3-36 · 7234.12₈ → hex', text: '7234.12', from: 8, to: 16 },
  e338: { label: 'Example 3-38 · AF1B.13₁₆ → octal', text: 'AF1B.13', from: 16, to: 8 },
  tr: { label: '635.653₈ → hex (padding trap)', text: '635.653', from: 8, to: 16 },
};

export function GroupLab({ arg }: { arg: string }) {
  const start = GROUP_PRE[arg] ? arg : 'e336';
  const [key, setKey] = useState(start);
  const [text, setText] = useState(GROUP_PRE[start].text);
  const [from, setFrom] = useState<Base>(GROUP_PRE[start].from);
  const [to, setTo] = useState<Base>(GROUP_PRE[start].to);
  const load = (k: string) => { const p = GROUP_PRE[k]; if (!p) return; setKey(k); setText(p.text); setFrom(p.from); setTo(p.to); };
  const parsed = useMemo(() => parseRadix(text, from), [text, from]);
  const work = useMemo(() => {
    if (!parsed.ok) return null;
    const { int, frac } = parsed;
    const srcInt = from === 2 ? [...int].map((b) => ({ digit: b, bits: b })) : digitGroups(int, from as 8 | 16);
    const srcFrac = from === 2 ? [...frac].map((b) => ({ digit: b, bits: b })) : digitGroups(frac, from as 8 | 16);
    const intBits = srcInt.map((g) => g.bits).join('');
    const fracBits = srcFrac.map((g) => g.bits).join('');
    const target = to === 2 ? null : groupBits(intBits, fracBits, to === 8 ? 3 : 4);
    const result = to === 2
      ? `${intBits.replace(/^0+(?=.)/, '')}${fracBits ? '.' + fracBits : ''}`
      : `${target!.int.map((g) => g.digit).join('')}${target!.frac.length ? '.' + target!.frac.map((g) => g.digit).join('') : ''}`;
    return { srcInt, srcFrac, intBits, fracBits, target, result };
  }, [parsed, from, to]);
  const same = from === to;
  const s = useSteps(4, { resetKey: `${text}|${from}|${to}`, at: 'end', interval: 1200 });
  const stage = s.i; // 0 source, 1 bits, 2 regrouped, 3 result

  const say = !work ? '' : [
    `Start with ${text.toUpperCase()}${sub(from)}. ${from === 2 ? 'It is already in binary, so go straight to regrouping.' : `Every ${BASE_NAME[from]} digit stands for exactly ${from === 8 ? 3 : 4} bits.`}`,
    from === 2 ? 'Binary needs no expansion.' : `Replace each digit by its ${from === 8 ? 'three' : 'four'}-bit pattern (keep the leading zeros inside each group).`,
    to === 2 ? 'The bits are the answer. Zeros at the far left of the integer, and at the far right of the fraction, can be dropped.' : `Now group the bits in ${to === 8 ? 'threes' : 'fours'}, starting AT THE POINT and moving outwards. ${work.target!.paddedInt || work.target!.paddedFrac ? `Pad the outside ends with zeros (shown in gold): ${work.target!.paddedInt} on the left${work.target!.paddedFrac ? ` and ${work.target!.paddedFrac} on the right` : ''}.` : 'Every group is already full.'}`,
    `Read each group as one ${BASE_NAME[to]} digit: ${text.toUpperCase()}${sub(from)} = ${work.result}${sub(to)}.`,
  ][stage];

  return (
    <Panel
      title="Axioms 3 and 4: go through binary"
      sub="Octal digit = 3 bits, hex digit = 4 bits. To change between octal and hex, expand to bits, then regroup from the point."
      right={<Picker value={key} onChange={load} options={[...Object.entries(GROUP_PRE).map(([v, p]) => ({ v, label: p.label })), ...(key === 'custom' ? [{ v: 'custom', label: 'Your own number' }] : [])]} />}
      foot="The classic mistake: grouping a fraction from its right-hand end, or padding a fraction on the left. Fractions are grouped from the point to the right and padded on the right."
    >
      <Row className="mb-3">
        <Field value={text} onChange={(v) => { setText(v); setKey('custom'); }} width="w-48" label="Number" />
        <Seg value={String(from) as '2' | '8' | '16'} onChange={(v) => { setFrom(Number(v) as Base); setKey('custom'); }} options={[{ v: '2', label: 'bin' }, { v: '8', label: 'oct' }, { v: '16', label: 'hex' }]} size="sm" />
        <span className="text-[12.5px] text-ink-dim">→</span>
        <Seg value={String(to) as '2' | '8' | '16'} onChange={(v) => { setTo(Number(v) as Base); setKey('custom'); }} options={[{ v: '2', label: 'bin' }, { v: '8', label: 'oct' }, { v: '16', label: 'hex' }]} size="sm" />
      </Row>
      {!work ? <Note tone="co">{parsed.ok ? 'Type a number.' : parsed.error}</Note> : same ? <Note tone="au">Pick two different bases.</Note> : (
        <>
          <div className="space-y-3 overflow-x-auto pb-1">
            <Stage label={`${BASE_NAME[from]}`} show>
              <Digits groups={work.srcInt} fracGroups={work.srcFrac} pick={(g) => g.digit} tone="pu" />
            </Stage>
            {from !== 2 && (
              <Stage label="each digit → bits" show={stage >= 1}>
                <Digits groups={work.srcInt} fracGroups={work.srcFrac} pick={(g) => g.bits} tone="cy" small />
              </Stage>
            )}
            {to !== 2 && work.target && (
              <>
                <Stage label={`regroup in ${to === 8 ? '3s' : '4s'} from the point`} show={stage >= 2}>
                  <span className="inline-flex items-end gap-1.5">
                    {work.target.int.map((g, i) => <Bits key={`i${i}`} bits={g.bits} pad={i === 0 ? work.target!.paddedInt : 0} side="left" />)}
                    {work.target.frac.length > 0 && <span className="pb-1 font-mono text-[18px] text-ink">.</span>}
                    {work.target.frac.map((g, i) => <Bits key={`f${i}`} bits={g.bits} pad={i === work.target!.frac.length - 1 ? work.target!.paddedFrac : 0} side="right" />)}
                  </span>
                </Stage>
                <Stage label={`each group → ${BASE_NAME[to]} digit`} show={stage >= 3}>
                  <span className="inline-flex items-end gap-1.5">
                    {work.target.int.map((g, i) => <span key={`i${i}`} className="inline-flex justify-center" style={{ minWidth: `${(to === 8 ? 3 : 4) * 0.62 + 0.6}rem` }}><Cell size="lg" tone="ac">{g.digit}</Cell></span>)}
                    {work.target.frac.length > 0 && <span className="pb-1 font-mono text-[18px] text-ink">.</span>}
                    {work.target.frac.map((g, i) => <span key={`f${i}`} className="inline-flex justify-center" style={{ minWidth: `${(to === 8 ? 3 : 4) * 0.62 + 0.6}rem` }}><Cell size="lg" tone="ac">{g.digit}</Cell></span>)}
                  </span>
                </Stage>
              </>
            )}
            {to === 2 && (
              <Stage label="binary result" show={stage >= 2}>
                <span className="font-mono text-[17px] tracking-wide text-accent">{work.result}</span>
              </Stage>
            )}
          </div>
          <div className="mt-3 space-y-2">
            <StepBar s={s} compact />
            <Narration tone={stage === 3 ? 'mi' : 'ac'}>{say}</Narration>
          </div>
        </>
      )}
    </Panel>
  );
}

function Stage({ label, show, children }: { label: string; show: boolean; children: ReactNode }) {
  return (
    <div className={`flex items-end gap-3 transition-opacity ${show ? 'opacity-100' : 'opacity-0'}`}>
      <div className="w-32 shrink-0 pb-1.5 text-right text-[11px] leading-tight text-ink-mute">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Digits({ groups, fracGroups, pick, tone, small = false }: { groups: { digit: string; bits: string }[]; fracGroups: { digit: string; bits: string }[]; pick: (g: { digit: string; bits: string }) => string; tone: 'pu' | 'cy'; small?: boolean }) {
  return (
    <span className="inline-flex items-end gap-1.5">
      {groups.map((g, i) => <Cell key={`i${i}`} size={small ? 'md' : 'lg'} tone={tone}>{pick(g)}</Cell>)}
      {fracGroups.length > 0 && <span className="pb-1 font-mono text-[18px] text-ink">.</span>}
      {fracGroups.map((g, i) => <Cell key={`f${i}`} size={small ? 'md' : 'lg'} tone={tone}>{pick(g)}</Cell>)}
    </span>
  );
}

/** One regrouped bit group; padding zeros on its outside end are shown in gold. */
function Bits({ bits, pad, side }: { bits: string; pad: number; side: 'left' | 'right' }) {
  const chars = [...bits];
  return (
    <span className="inline-flex rounded-md border border-white/15 bg-white/[0.03] px-1 py-0.5 font-mono text-[14px]">
      {chars.map((b, i) => {
        const isPad = side === 'left' ? i < pad : i >= chars.length - pad;
        return <span key={i} className={`w-[0.62rem] text-center ${isPad ? 'text-au' : 'text-ink'}`} title={isPad ? 'padding zero' : undefined}>{b}</span>;
      })}
    </span>
  );
}
