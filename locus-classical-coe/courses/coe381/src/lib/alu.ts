import { type Bit, bin, fromBits, maskOf, popcount, pow2, toBits, toSigned } from './bits';

export type AluOp = 'ADD' | 'SUB' | 'AND' | 'OR' | 'XOR' | 'SHL' | 'SHR' | 'SAR';
export type AluWidth = 4 | 8 | 16;

/**
 * What the C flag means after SUB is a design choice, not arithmetic:
 *  - 'borrow': C = 1 when a borrow was needed (8085, x86)
 *  - 'carry' : C = raw carry-out of A + NOT B + 1 (ARM, a bare adder)
 */
export type SubCarry = 'borrow' | 'carry';

export interface Flags {
  C: Bit;
  Z: Bit;
  N: Bit;
  V: Bit;
  P: Bit;
}

export interface BitColumn {
  bit: number;
  a: Bit;
  /** B as the adder sees it: already inverted for SUB. */
  b: Bit;
  carryIn: Bit;
  sum: Bit;
  carryOut: Bit;
}

export interface AluResult {
  op: AluOp;
  width: number;
  a: number;
  b: number;
  result: number;
  flags: Flags;
  /** Present only for ADD and SUB. */
  adder: null | {
    bEffective: number;
    carryIn0: Bit;
    columns: BitColumn[];
    carryIntoMsb: Bit;
    carryOutMsb: Bit;
    borrow: Bit;
  };
  /** Present only for shifts. */
  shift: null | { count: number; lastOut: Bit };
  unsigned: { a: number; b: number; exact: number; stored: number; fits: boolean };
  signed: { a: number; b: number; exact: number; stored: number; fits: boolean };
}

const bit = (x: boolean): Bit => (x ? 1 : 0);

export function alu(op: AluOp, a: number, b: number, width: number, subCarry: SubCarry = 'borrow'): AluResult {
  const max = maskOf(width);
  const sa = toSigned(a, width);
  const sb = toSigned(b, width);
  const A = toBits(a, width);
  const B = toBits(b, width);
  const msb = width - 1;

  let result = 0;
  let C: Bit = 0;
  let V: Bit = 0;
  let adder: AluResult['adder'] = null;
  let shift: AluResult['shift'] = null;
  let exactU = 0;
  let exactS = 0;

  if (op === 'ADD' || op === 'SUB') {
    // One physical adder does both jobs: SUB is A + NOT B + 1.
    const sub = op === 'SUB';
    const Beff = B.map((x) => (sub ? ((1 - x) as Bit) : x));
    const carryIn0: Bit = sub ? 1 : 0;
    const columns: BitColumn[] = [];
    let c: Bit = carryIn0;
    for (let i = 0; i < width; i++) {
      const total: number = A[i] + Beff[i] + c;
      const sum = (total & 1) as Bit;
      const carryOut = (total >> 1) as Bit;
      columns.push({ bit: i, a: A[i], b: Beff[i], carryIn: c, sum, carryOut });
      c = carryOut;
    }
    result = fromBits(columns.map((x) => x.sum));
    const { carryIn, carryOut } = columns[msb];
    V = (carryIn ^ carryOut) as Bit;
    const borrow = bit(sub && carryOut === 0);
    C = sub && subCarry === 'borrow' ? borrow : carryOut;
    adder = {
      bEffective: fromBits(Beff),
      carryIn0,
      columns,
      carryIntoMsb: carryIn,
      carryOutMsb: carryOut,
      borrow,
    };
    exactU = sub ? a - b : a + b;
    exactS = sub ? sa - sb : sa + sb;
  } else if (op === 'AND' || op === 'OR' || op === 'XOR') {
    const f = { AND: (x: Bit, y: Bit) => x & y, OR: (x: Bit, y: Bit) => x | y, XOR: (x: Bit, y: Bit) => x ^ y }[op];
    result = fromBits(A.map((x, i) => f(x, B[i])));
    exactU = result;
    exactS = toSigned(result, width);
  } else {
    // Shift A by B places. C catches the last bit pushed out.
    const count = Math.min(b, width);
    let cur = A;
    let lastOut: Bit = 0;
    for (let i = 0; i < count; i++) {
      if (op === 'SHL') {
        lastOut = cur[msb];
        cur = [0, ...cur.slice(0, msb)];
      } else {
        lastOut = cur[0];
        cur = [...cur.slice(1), op === 'SAR' ? cur[msb] : 0];
      }
    }
    result = fromBits(cur);
    C = lastOut;
    shift = { count, lastOut };
    if (op === 'SHL') {
      exactU = a * pow2(count);
      exactS = sa * pow2(count);
      V = bit(exactS > pow2(msb) - 1 || exactS < -pow2(msb));
    } else {
      exactU = Math.floor(a / pow2(count));
      exactS = op === 'SAR' ? Math.floor(sa / pow2(count)) : toSigned(result, width);
    }
  }

  const stored = toSigned(result, width);
  return {
    op,
    width,
    a,
    b,
    result,
    flags: { C, Z: bit(result === 0), N: toBits(result, width)[msb], V, P: bit(popcount(result) % 2 === 0) },
    adder,
    shift,
    unsigned: { a, b, exact: exactU, stored: result, fits: exactU >= 0 && exactU <= max },
    signed: { a: sa, b: sb, exact: exactS, stored, fits: exactS === stored },
  };
}

/** "C and V set" style summary, in PSW order. */
export const flagsSet = (f: Flags): string => (['C', 'Z', 'N', 'V', 'P'] as const).filter((k) => f[k]).join(', ') || 'none';

export const negateSteps = (value: number, width: number) => {
  const inverted = maskOf(width) - value;
  return { pattern: bin(value, width), inverted: bin(inverted, width), negated: bin((inverted + 1) % pow2(width), width) };
};
