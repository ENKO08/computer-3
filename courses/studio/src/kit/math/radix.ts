// The exact value of a number typed in base 2, 8, 10 or 16, for marking conversions by value rather
// than by spelling. Accepts 0x / $ / 0b / 0o prefixes, h / b / o suffixes, a base label such as ₁₆,
// _16 or (16), spaces and underscores between digit groups. Leading and trailing zeros do not matter,
// so 12AE.2, 12ae.20 and 0x12AE.2 are the same answer.
export type Radix = 2 | 8 | 10 | 16;

export interface Exact { num: bigint; den: bigint }

const DIGITS = '0123456789ABCDEF';
const SUB = /[₀₁₂₃₄₅₆₇₈₉]+$/u;

export function radixValue(text: string, base: Radix): Exact | null {
  let t = text.trim();
  t = t.replace(SUB, '').replace(/_(2|8|10|16)$/, '').replace(/\((2|8|10|16)\)$/, '').replace(/\s*base\s*(2|8|10|16)$/i, '');
  t = t.replace(/[\s_,]/g, '').toUpperCase();
  if (base === 16) t = t.replace(/^(0X|\$|#)/, '').replace(/H$/, '');
  if (base === 2) t = t.replace(/^0B/, '').replace(/B$/, '');
  if (base === 8) t = t.replace(/^0O/, '').replace(/[OQ]$/, '');
  if (base === 10) t = t.replace(/D$/, '');
  const m = t.match(/^([0-9A-F]*)(?:\.([0-9A-F]*))?$/);
  if (!m || (!m[1] && !m[2])) return null;
  const all = (m[1] ?? '') + (m[2] ?? '');
  if (all.length > 64) return null;
  if ([...all].some((c) => DIGITS.indexOf(c) >= base)) return null;
  const b = BigInt(base);
  let num = 0n;
  for (const c of all) num = num * b + BigInt(DIGITS.indexOf(c));
  return { num, den: b ** BigInt((m[2] ?? '').length) };
}

export const sameValue = (a: Exact, b: Exact): boolean => a.num * b.den === b.num * a.den;
