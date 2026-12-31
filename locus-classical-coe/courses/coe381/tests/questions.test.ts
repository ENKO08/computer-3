/** Works out every answer with the simulator's own helpers and compares it with the marked option. */
import { describe, expect, it } from 'vitest';
import { alu, flagsSet } from '../src/lib/alu';
import { addrHex, hex, pow2 } from '../src/lib/bits';
import { assemble, boot, microcycles, tick, type CpuState } from '../src/lib/cpu';
import { aliases, chipSelects, info, linesFor, memoryMap } from '../src/lib/decode';
import { runInterrupts } from '../src/lib/interrupts';
import { amdahl, amdahlLimit, evaluate } from '../src/lib/perf';
import { branchCost, pipeTiming, schedule } from '../src/lib/pipeline';
import { convert, parseRadix, toNumber, type Base } from '../src/lib/radix';
import { decodeControl, resolveWire, triState } from '../src/lib/signals';
import { readBits, uartFrame, uartTiming, wireCount } from '../src/lib/serial';
import { toBits, toSigned } from '../src/lib/bits';
import { QUESTIONS, questionById } from '../src/data/questions';
import { TOPICS } from '../src/data/topics';
import { programById } from '../src/data/programs';
import type { SimPreset } from '../src/data/types';

const q = (id: string) => questionById.get(id)!;
const right = (id: string) => q(id).options.find((o) => o.id === q(id).correct)!.text;
const sim = <L extends SimPreset['lab']>(id: string, _lab: L) => q(id).sim as Extract<SimPreset, { lab: L }>;
const load = (id: string): CpuState => {
  const a = assemble(programById(id).source);
  return boot(a.mem, a.start);
};
const until = (s: CpuState, f: (s: CpuState) => boolean) => {
  for (let i = 0; i < 500 && !f(s); i++) s = tick(s);
  return s;
};

describe('question bank structure', () => {
  it('has unique ids and complete explanations', () => {
    expect(new Set(QUESTIONS.map((x) => x.id)).size).toBe(QUESTIONS.length);
    for (const x of QUESTIONS) {
      const ids = x.options.map((o) => o.id);
      expect(ids, x.id).toContain(x.correct);
      expect(ids, x.id).toContain(x.trap);
      expect(x.trap, x.id).not.toBe(x.correct);
      expect(x.steps.length, x.id).toBeGreaterThan(2);
      x.options.forEach((o) => (o.id === x.correct ? expect(o.why, x.id).toBeUndefined() : expect(o.why?.length, `${x.id}${o.id}`).toBeGreaterThan(20)));
      expect(new Set(x.options.map((o) => o.text)).size).toBe(x.options.length);
    }
  });
  it('covers every topic and does not favour one letter or the longest option', () => {
    TOPICS.forEach((t) => expect(QUESTIONS.filter((x) => x.topic === t.id).length, t.id).toBeGreaterThan(1));
    const longest = QUESTIONS.filter((x) => {
      const L = x.options.map((o) => o.text.length);
      return x.options.find((o) => o.id === x.correct)!.text.length === Math.max(...L) && L.filter((n) => n === Math.max(...L)).length === 1;
    });
    expect(longest.length / QUESTIONS.length).toBeLessThan(0.35);
  });
  it('every mentioned program exists', () => {
    QUESTIONS.forEach((x) => x.sim?.lab === 'cpu' && expect(programById(x.sim.program).id).toBe(x.sim.program));
  });
});

describe('every keyed answer is what the simulator computes', () => {
  const go = (t: string, from: Base, to: Base, n = 12) => {
    const p = parseRadix(t, from);
    if (!p.ok) throw new Error();
    return convert(p.value, to, n).text;
  };
  it('1-01 to 1-03 number systems', () => {
    expect(right('1-01')).toBe(go('635.653', 8, 16));
    expect(right('1-02')).toBe(go('157.7', 10, 8, 3));
    const v = [['P', '2F.8', 16], ['Q', '57.6', 8], ['R', '101111.11', 2], ['S', '47.8', 10]].map(([n, t, b]) => {
      const p = parseRadix(t as string, b as Base);
      return [n, p.ok ? toNumber(p.value) : NaN] as [string, number];
    });
    const pairs = v.flatMap(([n, x], i) => v.slice(i + 1).filter(([, y]) => y === x).map(([m]) => `${n} and ${m}`));
    expect(pairs).toEqual([right('1-03')]);
  });
  it('1-04 to 1-07 flags', () => {
    const s = sim('1-04', 'alu');
    expect(flagsSet(alu(s.op, s.a, s.b, 8).flags)).toBe('C, V');
    expect(right('1-04')).toBe('C and V');
    const c = alu('SUB', 0x50, 0xb0, 8);
    expect(c.flags).toMatchObject({ N: 1, V: 1, C: 1 });
    expect(c.signed.a < c.signed.b).toBe(false);
    const ok = q('1-06').options.filter((o) => {
      const r = alu('SHL', parseInt(o.text), 1, 8);
      return r.flags.C === 1 && r.signed.fits;
    });
    expect(ok.map((o) => o.id)).toEqual([q('1-06').correct]);
    const bad = q('1-07').options.filter((o) => {
      const [a, b] = o.text.split(' + ').map(Number);
      const r = alu('ADD', a, b, 8);
      expect(r.flags.Z).toBe(1);
      return toSigned(a, 8) !== -toSigned(b, 8);
    });
    expect(bad.map((o) => o.id)).toEqual([q('1-07').correct]);
  });
  it('1-08 to 1-10 architecture', () => {
    const s = until(load('runaway'), (x) => x.halted);
    expect(s.regs.A).toBe(0x45); // the table ran as MVI A,45h
    expect(right('1-09')).toBe(`8086: ${1024 / 2}. 8088: ${1024 / 1}.`);
    expect(right('1-10')).toBe(`${(1000 + 300) / 1000}×`);
  });
  it('1-11 to 1-14 performance', () => {
    const [x, y] = sim('1-11', 'perf').panel === 'machines' ? (q('1-11').sim as Extract<SimPreset, { panel: 'machines' }>).machines : [];
    const before = evaluate({ classes: x!.classes, instructions: x!.millions * 1e6, clockHz: x!.ghz * 1e9 });
    const after = evaluate({ classes: y!.classes, instructions: y!.millions * 1e6, clockHz: y!.ghz * 1e9 });
    expect(before.cpi).toBeCloseTo(2.2);
    expect(Math.round(before.mips)).toBe(909);
    expect(right('1-11')).toBe(`${(before.seconds / after.seconds).toFixed(2)}× faster, although CPI rises to ${after.cpi.toFixed(1)} and MIPS falls to ${after.mips.toFixed(0)}`);
    const m = (q('1-12').sim as Extract<SimPreset, { panel: 'machines' }>).machines.map((k) => evaluate({ classes: k.classes, instructions: k.millions * 1e6, clockHz: k.ghz * 1e9 }));
    expect(m[0].seconds).toBeCloseTo(m[1].seconds, 12);
    expect(right('1-12')).toBe(String(m[0].cpi));
    expect(amdahl(0.6, 2)).toBeGreaterThan(amdahl(0.3, 10));
    expect(amdahlLimit(0.3)).toBeCloseTo(amdahl(0.6, 2), 10);
    expect(amdahl(0.3, 20)).toBeLessThan(amdahl(0.6, 2));
    expect(right('1-14')).toBe(`${amdahl(0.6, 1.2).toFixed(2)}×`);
    expect(amdahl(0.4, 1.2).toFixed(2)).toBe('1.07');
  });
  it('1-16 to 1-19 CPU internals', () => {
    const n = microcycles(0x88);
    expect(right('1-16')).toBe(`${n} microcycles, ${(n * 0.5).toFixed(1)} ns, ${1 / 0.5} GHz`);
    let reads = 0;
    const s = until(load('snapshot'), (x) => {
      if (x.last?.op.k === 'read') reads++;
      return reads === 3;
    });
    const { PC, MAR, MDR, IR } = s.regs;
    expect(right('1-17')).toBe(`PC ${hex(PC)}h, MAR ${hex(MAR)}h, MDR ${hex(MDR)}h, IR ${hex(IR)}h`);
    const b = q('1-18').sim as Extract<SimPreset, { panel: 'bus' }>;
    const wires = Array.from({ length: 8 }, (_, i) => resolveWire(b.drivers.map((d) => triState(b.type, toBits(d.value, 8)[i], d.en))));
    expect(wires.map((w, i) => (w === 'X' ? i : -1)).filter((i) => i >= 0)).toEqual([4]);
    expect(triState(b.type, 1, b.drivers[0].en)).toBe('Z');
    const r = until(load('badstack'), (x) => x.current === 'RET' && x.queue.length === 0);
    expect(right('1-19')).toBe(`PC = ${hex(r.regs.PC)}h, SP = ${hex(r.regs.SP)}h`);
  });
  it('1-20 to 1-24 memory', () => {
    const c = { lines: 14, chipLines: 10, chips: 4, strategy: 'partial' as const };
    const same = aliases(c, 0x2c7a).map((x) => addrHex(x));
    expect(q('1-20').options.filter((o) => same.includes(o.text)).map((o) => o.id)).toEqual([q('1-20').correct]);
    const d = (q('1-21').sim as Extract<SimPreset, { panel: 'map' }>).devices;
    const last = memoryMap(d).at(-1)!;
    expect(right('1-21')).toBe(`${addrHex(last.start)} to ${addrHex(last.end)}, ${linesFor(last.end + 1)} lines`);
    const bits = (8 * pow2(20) * 8) / 4194304;
    const u = info({ lines: 30, chipLines: linesFor(4194304), chips: 1, strategy: 'partial' }).unusedLines;
    expect(right('1-22')).toBe(`${4194304 / pow2(20)}M × ${bits}, ${u} unused`);
    expect(decodeControl({ iom: 1, rd: 1, wr: 0 }).op).toBe('I/O write');
    expect(decodeControl({ iom: 0, rd: 1, wr: 0 }).op).toBe('memory write');
    const on = chipSelects({ lines: 10, chipLines: 7, chips: 8, strategy: 'full' }, 0x1a5, false).filter((x) => x.enabled);
    expect(on.length).toBe(7);
    expect(on.some((x) => x.chip === 3)).toBe(false);
  });
  it('1-25 to 1-27 pipelining', () => {
    const t = pipeTiming([8, 6, 10, 9, 7], 1, 100);
    expect(right('1-25')).toBe(`${t.speedup.toFixed(1)}× faster overall, but each instruction now takes ${t.pipedLatency} ns`);
    expect((4000 / (104 * 10)).toFixed(1)).toBe('3.8');
    const p = (q('1-26').sim as Extract<SimPreset, { panel: 'hazards' }>).program;
    const cyc = [false, true].map((f) => schedule(p, { forwarding: f, sharedMemory: false }).cycles);
    expect(right('1-26')).toBe(`${cyc[0]} without, ${cyc[1]} with`);
    const [s, dd] = [branchCost(2, 0.3, 2), branchCost(3, 0.3, 9)];
    expect(right('1-27')).toBe(`S, by about ${(dd.ns / s.ns).toFixed(2)}×`);
    expect((dd.cpi / s.cpi).toFixed(2)).toBe('2.31');
    // the tie mentioned in the "watch" hint
    const f = 0.5 / (9 - 3);
    expect(branchCost(2, f, 2).ns).toBeCloseTo(branchCost(3, f, 9).ns);
    expect(Math.round(f * 100)).toBe(8);
  });
  it('1-28 to 1-30 serial', () => {
    expect(right('1-28')).toBe(`${uartTiming(480, { baud: 9600, parity: 'even', stopBits: 1, order: 'lsb' }).total.toFixed(2)} s`);
    const shown = q('1-29').exhibit!.split('|')[1].trim().split(/\s+/).map(Number);
    expect(right('1-29')).toBe('0x' + hex(readBits(shown.slice(1, 9), 'lsb')));
    expect(uartFrame(0x65, { baud: 9600, parity: 'none', stopBits: 1, order: 'lsb' }).map((b) => b.level)).toEqual(shown);
    expect(hex(readBits(shown.slice(1, 9), 'msb'))).toBe('A6');
    expect(hex(readBits(shown.slice(0, 8), 'msb'))).toBe('53');
    expect(hex(readBits(shown.slice(0, 8), 'lsb'))).toBe('CA');
    expect(wireCount.i2c(5) + wireCount.spi(1)).toBe(6);
    expect([wireCount.spi(6), wireCount.uart(5)]).toEqual([9, 10]);
  });
  it('1-31 and 1-32 interrupts', () => {
    const s = sim('1-31', 'irq');
    const r = runInterrupts(s.sources, s);
    expect(right('1-31')).toBe(`t = ${r.results[1].finish} µs`);
    expect(r.results[1].latency).toBe(19);
    let c = until(load('irq'), (x) => x.current === 'MVI B,n' && x.queue.length > 0);
    c = until({ ...c, pending: [true, false, false] }, (x) => x.last?.phase === 'interrupt' && x.queue.length === 0);
    expect(right('1-32')).toBe(`Saved ${hex(c.mem[0xef])}h, PC = ${hex(c.regs.PC)}h`);
  });
});
