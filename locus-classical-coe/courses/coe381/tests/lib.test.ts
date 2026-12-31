import { describe, expect, it } from 'vitest';
import { alu } from '../src/lib/alu';
import { parseOperand } from '../src/lib/bits';
import { assemble, boot, microcycles, opcodes, runToEnd, tick, packPsw, unpackPsw } from '../src/lib/cpu';
import { aliases, chipRanges, chipSelects, decodeAddress, decodeTable, info, memoryMap } from '../src/lib/decode';
import { runInterrupts } from '../src/lib/interrupts';
import { amdahl, amdahlLimit, evaluate, localNeeded } from '../src/lib/perf';
import { branchCost, pipeTiming, schedule } from '../src/lib/pipeline';
import { convert, groupBits, parseRadix, toNumber, type Base } from '../src/lib/radix';
import { decodeControl, resolveWire, triState } from '../src/lib/signals';
import { i2cAddressByte, spiExchange, uartFrame, uartReceive, uartTiming } from '../src/lib/serial';
import { PROGRAMS, programById } from '../src/data/programs';

describe('ALU, every 8-bit pair against an independent reference', () => {
  it('ADD and SUB', () => {
    const s = (x: number) => (x << 24) >> 24;
    let bad = 0;
    for (let a = 0; a < 256; a++)
      for (let b = 0; b < 256; b++) {
        const add = alu('ADD', a, b, 8);
        const sum = s(a) + s(b);
        if (add.result !== ((a + b) & 255) || add.flags.C !== +(a + b > 255) || add.flags.V !== +(sum > 127 || sum < -128)) bad++;
        if (add.flags.Z !== +(((a + b) & 255) === 0) || add.flags.N !== (((a + b) & 128) >> 7)) bad++;
        const sub = alu('SUB', a, b, 8);
        const dif = s(a) - s(b);
        if (sub.result !== ((a - b) & 255) || sub.flags.C !== +(a < b) || sub.flags.V !== +(dif > 127 || dif < -128)) bad++;
        if (alu('SUB', a, b, 8, 'carry').flags.C !== +(a >= b)) bad++;
        // signed less-than is N xor V, unsigned less-than is borrow
        if ((sub.flags.N ^ sub.flags.V) !== +(s(a) < s(b))) bad++;
      }
    expect(bad).toBe(0);
  });
  it('logic, shifts and parity', () => {
    let bad = 0;
    for (let a = 0; a < 256; a++) {
      for (let b = 0; b < 256; b++) {
        if (alu('AND', a, b, 8).result !== (a & b) || alu('OR', a, b, 8).result !== (a | b) || alu('XOR', a, b, 8).result !== (a ^ b)) bad++;
      }
      const l = alu('SHL', a, 1, 8);
      if (l.result !== ((a << 1) & 255) || l.flags.C !== a >> 7 || l.flags.V !== ((a >> 7) ^ ((a >> 6) & 1))) bad++;
      if (alu('SHR', a, 1, 8).result !== a >> 1 || alu('SAR', a, 1, 8).result !== ((((a << 24) >> 24) >> 1) & 255)) bad++;
      let p = 0;
      for (let i = 0; i < 8; i++) p ^= (a >> i) & 1;
      if (alu('OR', a, 0, 8).flags.P !== 1 - p) bad++;
    }
    expect(bad).toBe(0);
  });
  it('matches worked answers in the 100-question paper', () => {
    expect(alu('ADD', 0b01101010, 0b01010011, 8)).toMatchObject({ result: 0b10111101, flags: { C: 0, V: 1 } });
    expect(alu('ADD', 255, 1, 8)).toMatchObject({ result: 0, flags: { Z: 1, N: 0, C: 1, V: 0 } });
    expect(alu('SUB', 5, 8, 16)).toMatchObject({ result: 0xfffd, flags: { N: 1, Z: 0, V: 0 } });
    expect(alu('ADD', 5, 3, 4)).toMatchObject({ result: 8, flags: { C: 0, V: 1 } });
  });
  it('parses operands', () => {
    expect(parseOperand('0x6A', 8)).toEqual({ ok: true, value: 0x6a });
    expect(parseOperand('-20', 8)).toEqual({ ok: true, value: 0xec });
    expect(parseOperand('01101010', 8)).toEqual({ ok: true, value: 0x6a });
    expect(parseOperand('9Eh', 8)).toEqual({ ok: true, value: 0x9e });
    expect(parseOperand('300', 8).ok).toBe(false);
    expect(parseOperand('-129', 8).ok).toBe(false);
  });
});

describe('radix, against every worked example on the Lecture 1 slides', () => {
  const go = (t: string, from: Base, to: Base, n = 12) => {
    const p = parseRadix(t, from);
    if (!p.ok) throw new Error(p.error);
    return convert(p.value, to, n).text;
  };
  it('slides', () => {
    expect(go('10110', 2, 10)).toBe('22');
    expect(go('10110.101', 2, 10)).toBe('22.625');
    expect(go('1111.001', 2, 10)).toBe('15.125');
    expect(go('1001.111', 2, 10)).toBe('9.875');
    expect(go('7653', 8, 10)).toBe('4011');
    expect(go('7653.32', 8, 10)).toBe('4011.40625');
    expect(go('AEF.1B', 16, 10)).toBe('2799.10546875');
    expect(go('57.625', 10, 2)).toBe('111001.101');
    expect(go('157.625', 10, 8)).toBe('235.5');
    expect(go('4782.125', 10, 16)).toBe('12AE.2');
    expect(go('1001110111.01011', 2, 8)).toBe('1167.26');
    expect(go('1001110111.01011', 2, 16)).toBe('277.58');
    expect(go('7671.13', 8, 2)).toBe('111110111001.001011');
    expect(go('ABCD.EF', 16, 2)).toBe('1010101111001101.11101111');
    expect(go('7234.12', 8, 16)).toBe('E9C.28');
    expect(go('AF1B.13', 16, 8)).toBe('127433.046');
  });
  it('mid-sem conversions', () => {
    expect(go('AEF.AB', 16, 8)).toBe('5357.526');
    expect(go('1274.725', 8, 16)).toBe('2BC.EA8');
  });
  it('groups outward from the point', () => {
    const g = groupBits('110011101', '110101011', 4);
    expect(g.int.map((x) => x.digit).join('')).toBe('19D');
    expect(g.frac.map((x) => x.digit).join('')).toBe('D58');
  });
  it('flags non-terminating fractions', () => {
    const p = parseRadix('0.1', 10);
    expect(p.ok && convert(p.value, 2).exact).toBe(false);
    expect(p.ok && toNumber(p.value)).toBe(0.1);
  });
});

describe('performance', () => {
  it('weighted CPI and time', () => {
    const r = evaluate({
      classes: [
        { name: 'ALU', weight: 60, cpi: 1 },
        { name: 'Load', weight: 20, cpi: 2 },
        { name: 'Store', weight: 10, cpi: 2 },
        { name: 'Branch', weight: 10, cpi: 3 },
      ],
      instructions: 3e9,
      clockHz: 2.5e9,
    });
    expect(r.cpi).toBeCloseTo(1.5);
    expect(r.seconds).toBeCloseTo(1.8);
  });
  it('Amdahl', () => {
    expect(amdahl(0.6, 3)).toBeCloseTo(5 / 3);
    expect(amdahlLimit(0.8)).toBeCloseTo(5);
    expect(localNeeded(0.8, 4)).toBeCloseTo(16);
    expect(localNeeded(0.8, 5)).toBeNull();
  });
});

describe('address decoding', () => {
  it('Lecture 5 example: 10 lines, four 128-byte chips', () => {
    const c = { lines: 10, chipLines: 7, chips: 4, strategy: 'full' as const };
    expect(info(c)).toMatchObject({ selectLines: 2, unusedLines: 1, addressable: 1024, implemented: 512 });
    expect(decodeTable(c).rows[2].join('')).toBe('010XXXXXXX');
    expect(decodeTable({ ...c, strategy: 'partial' }).rows[2].join('')).toBe('X10XXXXXXX');
  });
  it('Feb 2024 mid-sem Q25 to Q31 (13 lines, 4 KB, 512 x 8)', () => {
    const c = { lines: 13, chipLines: 9, chips: 8, strategy: 'partial' as const };
    expect(info(c)).toMatchObject({ selectLines: 3, unusedLines: 1, addressable: 8192 });
    expect(chipRanges(c, 0)).toEqual([{ start: 0, end: 0x1ff }, { start: 0x1000, end: 0x11ff }]);
    expect(chipRanges(c, 1)).toEqual([{ start: 0x200, end: 0x3ff }, { start: 0x1200, end: 0x13ff }]);
  });
  it('Feb 2024 mid-sem Q33 to Q40 (34 lines, a quarter, 1 GB chips)', () => {
    const GB = 2 ** 30;
    const c = { lines: 34, chipLines: 30, chips: (2 ** 34 / 4) / GB, strategy: 'partial' as const };
    expect(c.chips).toBe(4);
    expect(info(c)).toMatchObject({ selectLines: 2, unusedLines: 2, addressable: 16 * GB, implemented: 4 * GB });
    expect(chipRanges(c, 0)[0]).toEqual({ start: 0, end: 0x3fffffff });
    expect(chipRanges(c, 0)[1]).toEqual({ start: 0x100000000, end: 0x13fffffff });
  });
  it('aliases agree with brute force', () => {
    const c = { lines: 14, chipLines: 10, chips: 4, strategy: 'partial' as const };
    const want = decodeAddress(c, 0x2c7a);
    const brute = [];
    for (let a = 0; a < 2 ** 14; a++) {
      const d = decodeAddress(c, a);
      if (d.chip === want.chip && d.offset === want.offset) brute.push(a);
    }
    expect(aliases(c, 0x2c7a)).toEqual(brute);
  });
  it('memory map slide', () => {
    const m = memoryMap([
      { name: 'ROM 1', bytes: 4096 },
      { name: 'RAM 1', bytes: 8192 },
      { name: 'ROM 2', bytes: 4096 },
      { name: 'PER 1', bytes: 4 },
      { name: 'PER 2', bytes: 2 },
    ]);
    expect(m.map((x) => [x.start, x.end])).toEqual([[0, 0xfff], [0x1000, 0x2fff], [0x3000, 0x3fff], [0x4000, 0x4003], [0x4004, 0x4005]]);
  });
  it('missing inverters enable every idle chip', () => {
    const c = { lines: 10, chipLines: 7, chips: 8, strategy: 'full' as const };
    expect(chipSelects(c, 0x1a5, true).filter((x) => x.enabled).map((x) => x.chip)).toEqual([3]);
    expect(chipSelects(c, 0x1a5, false).filter((x) => x.enabled).map((x) => x.chip)).toEqual([0, 1, 2, 4, 5, 6, 7]);
  });
});

describe('signals', () => {
  it('truth tables from Lecture 4', () => {
    expect(triState('high', 1, 0)).toBe('Z');
    expect(triState('high', 1, 1)).toBe(1);
    expect(triState('low', 1, 0)).toBe(1);
    expect(triState('low', 0, 1)).toBe('Z');
    expect(triState('low-inv', 0, 0)).toBe(1);
    expect(resolveWire(['Z', 1, 0])).toBe('X');
    expect(resolveWire(['Z', 'Z'])).toBe('Z');
    expect(resolveWire([1, 1, 'Z'])).toBe(1);
  });
  it('control bus', () => {
    expect(decodeControl({ iom: 0, rd: 1, wr: 0 }).op).toBe('memory write');
    expect(decodeControl({ iom: 1, rd: 1, wr: 0 }).op).toBe('I/O write');
  });
});

describe('pipeline', () => {
  const lw = { kind: 'load' as const, dst: 'R1', src: ['R3'] };
  const add = { kind: 'alu' as const, dst: 'R2', src: ['R1', 'R4'] };
  const sub = { kind: 'alu' as const, dst: 'R5', src: ['R2', 'R6'] };
  it('load-use costs 1 with forwarding, 2 without', () => {
    expect(schedule([lw, add, sub], { forwarding: true, sharedMemory: false }).cycles).toBe(8);
    expect(schedule([lw, add, sub], { forwarding: false, sharedMemory: false }).cycles).toBe(11);
  });
  it('taken branch flushes two slots', () => {
    const br = { kind: 'branch' as const, dst: null, src: [], taken: true };
    expect(schedule([br, add], { forwarding: true, sharedMemory: false }).stalls).toBe(2);
  });
  it('a shared memory port delays the fetch that collides with a load', () => {
    const free = { kind: 'alu' as const, dst: null, src: [] };
    const ld = { kind: 'load' as const, dst: 'R1', src: [] };
    expect(schedule([ld, free, free, free], { forwarding: true, sharedMemory: true }).stalls).toBe(1);
    expect(schedule([ld, free, free, free], { forwarding: true, sharedMemory: false }).stalls).toBe(0);
  });
  it('timing', () => {
    const t = pipeTiming([8, 6, 10, 9, 7], 1, 100);
    expect(t).toMatchObject({ clock: 11, unpipedLatency: 40, pipedLatency: 55, piped: 1144, unpiped: 4000 });
    expect(branchCost(2, 0.3, 2).ns).toBeCloseTo(0.8);
  });
});

describe('serial', () => {
  it('frames 198 as the oscilloscope in the video shows it', () => {
    const f = uartFrame(198, { baud: 9600, parity: 'none', stopBits: 1, order: 'lsb' });
    expect(f.map((x) => x.level).join('')).toBe('0011000111');
    expect(uartReceive(f, 'lsb', 0).byte).toBe(198);
  });
  it('every byte survives a perfect clock, and drift breaks it', () => {
    for (let b = 0; b < 256; b++) {
      const f = uartFrame(b, { baud: 9600, parity: 'even', stopBits: 1, order: 'lsb' });
      expect(uartReceive(f, 'lsb', 0).byte).toBe(b);
      expect(f.slice(1, 10).filter((x) => x.level === 1).length % 2).toBe(0);
    }
    const f = uartFrame(0x55, { baud: 9600, parity: 'none', stopBits: 1, order: 'lsb' });
    expect(uartReceive(f, 'lsb', 3).samples.every((s) => s.correct)).toBe(true);
    expect(uartReceive(f, 'lsb', -8).samples.every((s) => s.correct)).toBe(false);
  });
  it('timing, I2C address byte, SPI swap', () => {
    expect(uartTiming(1, { baud: 9600, parity: 'none', stopBits: 1, order: 'lsb' }).bitTime * 1e6).toBeCloseTo(104.17, 1);
    expect(i2cAddressByte(0x68, true)).toBe(0xd1);
    const x = spiExchange(0xa5, 0x3c);
    expect([x[8].master, x[8].slave]).toEqual([0x3c, 0xa5]);
  });
});

describe('interrupts', () => {
  const src = [
    { name: 'Timer', priority: 1, arrival: 12, duration: 5, masked: false },
    { name: 'Keyboard', priority: 2, arrival: 11, duration: 5, masked: false },
    { name: 'UART', priority: 3, arrival: 24, duration: 5, masked: false },
  ];
  it('serves by priority after unmasking', () => {
    const r = runInterrupts(src, { nesting: false, criticalStart: 10, criticalEnd: 25 });
    expect(r.results.map((x) => x.finish)).toEqual([30, 35, 40]);
    expect(r.maxDepth).toBe(1);
  });
  it('nests and unwinds last in, first out', () => {
    const r = runInterrupts(
      [
        { name: 'Timer', priority: 1, arrival: 4, duration: 2, masked: false },
        { name: 'Keyboard', priority: 2, arrival: 2, duration: 4, masked: false },
        { name: 'UART', priority: 3, arrival: 0, duration: 5, masked: false },
      ],
      { nesting: true, criticalStart: 0, criticalEnd: 0 },
    );
    expect(r.results.map((x) => x.finish)).toEqual([6, 8, 11]);
    expect(r.maxDepth).toBe(3);
  });
});

describe('CPU', () => {
  const run = (id: string) => {
    const a = assemble(programById(id).source);
    expect(a.errors).toEqual([]);
    return runToEnd(boot(a.mem, a.start));
  };
  it('has no duplicate mnemonics and assembles every preset', () => {
    const names = opcodes().map(([, d]) => d.mnemonic);
    expect(new Set(names).size).toBe(names.length);
    PROGRAMS.forEach((p) => expect(assemble(p.source).errors).toEqual([]));
  });
  it('runs the presets', () => {
    expect(run('zxy').mem[0x52]).toBe(0x45);
    expect(run('memadd').mem[0x51]).toBe(0x41);
    expect(run('loop').regs.D).toBe(15);
    expect(run('overflow')).toMatchObject({ regs: { C: 1 }, psw: { N: 1, V: 1 } });
    expect(run('badstack')).toMatchObject({ regs: { E: 0xff, SP: 0xef } });
    expect(run('runaway')).toMatchObject({ regs: { A: 0x45 }, halted: true });
    const io = run('io');
    expect([io.mem[0x40], io.io[0x40]]).toEqual([0xa5, 0xa5]);
  });
  it('counts 13 microcycles for the past-paper instruction', () => expect(microcycles(0x88)).toBe(13));
  it('takes an interrupt between instructions and resumes', () => {
    const a = assemble(programById('irq').source);
    let s = boot(a.mem, a.start);
    for (let i = 0; i < 200 && !(s.current === 'MVI B,n' && s.queue.length); i++) s = tick(s);
    s = { ...s, pending: [true, false, false] };
    for (let i = 0; i < 200 && s.regs.PC !== 0x80; i++) s = tick(s);
    expect(s.regs.B).toBe(5);
    expect(s.mem[0xef]).toBe(0x1a);
    const end = runToEnd(s);
    expect(end.regs).toMatchObject({ E: 0x99, A: 6, SP: 0xf0 });
  });
  it('PSW packs and unpacks', () => {
    for (let i = 0; i < 32; i++) {
      const f = { C: (i & 1) as 0 | 1, Z: ((i >> 1) & 1) as 0 | 1, N: ((i >> 2) & 1) as 0 | 1, V: ((i >> 3) & 1) as 0 | 1, P: ((i >> 4) & 1) as 0 | 1 };
      expect(unpackPsw(packPsw(f))).toEqual(f);
    }
  });
  it('reports bad source', () => {
    expect(assemble('FROB A').errors[0].line).toBe(0);
    expect(assemble('JMP NOWHERE').errors[0].message).toMatch(/NOWHERE/);
  });
});

describe('mid-sem answer sheet corrections', () => {
  it('match the calculations', async () => {
    const { SHEET_FIXES } = await import('../src/data/watchouts');
    const fix = (q: string) => SHEET_FIXES.find((f) => f.q === q)!.right;
    const conv = (t: string, a: Base, b: Base) => {
      const p = parseRadix(t, a);
      return p.ok ? convert(p.value, b).text : '';
    };
    expect(fix('46')).toContain(conv('AEF.AB', 16, 8));
    expect(fix('47')).toContain(conv('1274.725', 8, 16));
    const c = { lines: 34, chipLines: 30, chips: 4, strategy: 'partial' as const };
    const i = info(c);
    const GB = 2 ** 30;
    expect(fix('38')).toContain(`${i.addressable / GB} GB`);
    expect(fix('37')).toContain(`${(i.addressable - i.implemented) / GB} GB`);
    const h = (x: number, w: number) => x.toString(16).toUpperCase().padStart(w, '0');
    const [r0, r1] = chipRanges(c, 0);
    expect(fix('39').replace(/ /g, '')).toContain(`$${h(r0.start, 8)}to$${h(r0.end, 8)}`);
    expect(fix('40').replace(/ /g, '')).toContain(`$${h(r1.start, 9)}to$${h(r1.end, 9)}`);
    expect(triState('low', 0, 0)).toBe(0);
  });
});
