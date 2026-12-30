import { pow2 } from './bits';

export type Strategy = 'full' | 'partial';

export interface DecodeConfig {
  /** Address lines on the processor. */
  lines: number;
  /** Address lines inside each chip: a 512 x 8 chip has 9. */
  chipLines: number;
  /** Chips fitted. */
  chips: number;
  strategy: Strategy;
}

export interface DecodeInfo {
  chipSize: number;
  selectLines: number;
  unusedLines: number;
  addressable: number;
  implemented: number;
  /** How many addresses reach each physical cell. */
  copies: number;
  error: string | null;
}

export const linesFor = (count: number): number => Math.ceil(Math.log2(count));

export function info(c: DecodeConfig): DecodeInfo {
  const selectLines = c.chips > 1 ? linesFor(c.chips) : 0;
  const unusedLines = c.lines - c.chipLines - selectLines;
  const chipSize = pow2(c.chipLines);
  return {
    chipSize,
    selectLines,
    unusedLines,
    addressable: pow2(c.lines),
    implemented: chipSize * c.chips,
    copies: c.strategy === 'partial' ? pow2(Math.max(0, unusedLines)) : 1,
    error: unusedLines < 0 ? `Needs ${c.chipLines + selectLines} address lines but the processor has ${c.lines}.` : null,
  };
}

export interface Decoded {
  offset: number;
  select: number;
  upper: number;
  /** null means no chip answers and the data bus floats. */
  chip: number | null;
}

export function decodeAddress(c: DecodeConfig, address: number): Decoded {
  const { selectLines } = info(c);
  const offset = address % pow2(c.chipLines);
  const select = Math.floor(address / pow2(c.chipLines)) % pow2(selectLines);
  const upper = Math.floor(address / pow2(c.chipLines + selectLines));
  const hit = select < c.chips && (c.strategy === 'partial' || upper === 0);
  return { offset, select, upper, chip: hit ? select : null };
}

/** Every address that reaches the same cell. */
export function aliases(c: DecodeConfig, address: number): number[] {
  const d = decodeAddress(c, address);
  if (d.chip === null) return [];
  const { selectLines, copies } = info(c);
  const base = d.select * pow2(c.chipLines) + d.offset;
  return Array.from({ length: copies }, (_, i) => base + i * pow2(c.chipLines + selectLines));
}

export interface Range {
  start: number;
  end: number;
}

/** First range is the intended one; the rest are partial-decoding images. */
export function chipRanges(c: DecodeConfig, chip: number): Range[] {
  const { chipSize, selectLines, copies } = info(c);
  return Array.from({ length: copies }, (_, i) => {
    const start = chip * chipSize + i * pow2(c.chipLines + selectLines);
    return { start, end: start + chipSize - 1 };
  });
}

export type LineRole = 'unused' | 'select' | 'internal';

/** One row of the slide's table, most significant line first. */
export function decodeTable(c: DecodeConfig) {
  const { selectLines } = info(c);
  const head = Array.from({ length: c.lines }, (_, i) => {
    const line = c.lines - 1 - i;
    const role: LineRole = line < c.chipLines ? 'internal' : line < c.chipLines + selectLines ? 'select' : 'unused';
    return { line, role };
  });
  const rows = Array.from({ length: c.chips }, (_, chip) =>
    head.map(({ line, role }) =>
      role === 'internal' ? 'X' : role === 'unused' ? (c.strategy === 'full' ? '0' : 'X') : String(Math.floor(chip / pow2(line - c.chipLines)) % 2),
    ),
  );
  return { head, rows };
}

/** Active-low chip selects. Without the inverters every idle chip is switched on instead. */
export function chipSelects(c: DecodeConfig, address: number, invertersFitted: boolean) {
  const target = decodeAddress(c, address).chip;
  return Array.from({ length: c.chips }, (_, i) => {
    const decoderOut = i === target ? 1 : 0;
    const cs = invertersFitted ? 1 - decoderOut : decoderOut;
    return { chip: i, cs, enabled: cs === 0 };
  });
}

/** Lay devices end to end, as in the memory address map slides. */
export function memoryMap(devices: { name: string; bytes: number }[], start = 0) {
  let at = start;
  return devices.map((d) => {
    const range = { name: d.name, bytes: d.bytes, start: at, end: at + d.bytes - 1 };
    at += d.bytes;
    return range;
  });
}
