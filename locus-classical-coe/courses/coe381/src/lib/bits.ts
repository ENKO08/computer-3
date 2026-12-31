/** Bit-level helpers shared by every simulator. No UI code in here. */

export type Bit = 0 | 1;

export const pow2 = (n: number): number => 2 ** n;
export const maskOf = (width: number): number => pow2(width) - 1;

/** Index 0 is the least significant bit. Uses division, so it is safe past 32 bits. */
export function toBits(value: number, width: number): Bit[] {
  const out: Bit[] = [];
  let v = value;
  for (let i = 0; i < width; i++) {
    out.push((v % 2) as Bit);
    v = Math.floor(v / 2);
  }
  return out;
}

export function fromBits(bits: readonly number[]): number {
  return bits.reduce<number>((sum, b, i) => sum + b * pow2(i), 0);
}

/** Read an unsigned pattern as two's complement. */
export function toSigned(value: number, width: number): number {
  return value >= pow2(width - 1) ? value - pow2(width) : value;
}

/** Wrap any integer into the unsigned pattern of the given width. */
export function wrap(value: number, width: number): number {
  const m = pow2(width);
  return ((value % m) + m) % m;
}

export const hex = (value: number, digits = 2): string =>
  value.toString(16).toUpperCase().padStart(digits, '0');

/** Notes-style address: $01FF */
export const addrHex = (value: number, digits = 4): string => '$' + hex(value, digits);

export const bin = (value: number, width: number): string =>
  value.toString(2).padStart(width, '0');

/** 1010 0110 */
export const binGroups = (value: number, width: number): string =>
  bin(value, width).replace(/(?=(?:[01]{4})+$)/g, ' ').trim();

export const popcount = (value: number): number =>
  value.toString(2).split('').filter((c) => c === '1').length;

export type ParseResult = { ok: true; value: number } | { ok: false; error: string };

/**
 * Accepts 0x6A, 6Ah, $6A, 0b0110, a full-width run of 0s and 1s, or a decimal from
 * the most negative signed value up to the largest unsigned value.
 */
export function parseOperand(text: string, width: number): ParseResult {
  const t = text.trim().replace(/[_\s]/g, '');
  if (!t) return { ok: false, error: 'Type a value' };
  const max = maskOf(width);
  const min = -pow2(width - 1);
  let value: number;
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(?:0x|\$)([0-9a-f]+)$/i)) || (m = t.match(/^([0-9a-f]+)h$/i))) {
    value = parseInt(m[1], 16);
  } else if ((m = t.match(/^0b([01]+)$/i))) {
    value = parseInt(m[1], 2);
  } else if (t.length === width && /^[01]+$/.test(t)) {
    value = parseInt(t, 2);
  } else if (/^[+-]?\d+$/.test(t)) {
    value = parseInt(t, 10);
  } else {
    return { ok: false, error: 'Use 0x6A, 0b0110 or a decimal such as -20' };
  }
  if (value > max || value < min) {
    return { ok: false, error: `Out of range for ${width} bits (${min} to ${max})` };
  }
  return { ok: true, value: wrap(value, width) };
}

/** 4096 -> 4 KB. Binary multiples, as in Lecture 5. */
export function formatBytes(bytes: number): string {
  const units = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  const n = Number.isInteger(v) ? String(v) : v.toFixed(2);
  return `${n} ${i === 0 && v === 1 ? 'byte' : units[i]}`;
}
