// COE 381: recompute every numeric Mastery Lab answer with the engine (exact base conversions, bus
// slots, ISA cycle counts, CPU time and Amdahl's law, the teaching CPU's microcycles, tri-state levels,
// address decoding and memory maps, pipeline schedules, interrupt timelines and serial frames) instead
// of trusting the typed numbers, and check that every field accepts its own answer.
import { MPU } from '../src/courses/micro';
import { convertText, BUS_PROGRAMS, busSchedule, ISA_TASKS, isaTotals, CHIPS, GENERATIONS, type BusInstr } from '../src/courses/micro/engine/mpu';
import { parseRadix, toNumber, type Base } from '../src/courses/micro/engine/radix';
import { alu } from '../src/courses/micro/engine/alu';
import { triState, type BufferType } from '../src/courses/micro/engine/signals';
import { assemble, boot, tick, microcycles, type CpuState } from '../src/courses/micro/engine/cpu';
import { info, chipRanges, decodeAddress, memoryMap, linesFor, type DecodeConfig } from '../src/courses/micro/engine/decode';
import { schedule, type PipeInstr } from '../src/courses/micro/engine/pipeline';
import { runInterrupts, type IrqSource } from '../src/courses/micro/engine/interrupts';
import { uartFrame, uartTiming, i2cAddressByte, spiExchange, wireCount, type UartConfig } from '../src/courses/micro/engine/serial';
import { cpuTime, amdahl, amdahlLimit } from '../src/courses/micro/engine/perf';
import { radixValue, sameValue, type Radix } from '../src/kit/math/radix';
import { checkField } from '../src/kit/answers';
import { isExprField, isTextField } from '../src/kit/types';
import type { Field, NumField, TextField } from '../src/kit/types';
import { structure, ok, eq } from './check';
import { ACC } from '../src/courses/micro/widgets/common';

const close = (a: number, b: number, rel = 1e-9, abs = 1e-9) => Math.abs(a - b) <= Math.max(abs, rel * Math.abs(b));

export function mpuTests() {
  structure(MPU);
  ok(ACC.toUpperCase() === MPU.accent.toUpperCase(), `widget accent ${ACC} matches the course accent ${MPU.accent}`);
  const P = Object.fromEntries(MPU.problems.map((p) => [p.id, p]));
  const f = (id: string, k: number): Field => {
    const p = P[id];
    if (!p) throw new Error(`no problem ${id}`);
    const fl = p.fields?.[k];
    if (!fl) throw new Error(`${id} has no field ${k}`);
    return fl;
  };
  const n = (id: string, k = 0) => (f(id, k) as NumField).answer;
  const txt = (id: string, k = 0) => { const t = (f(id, k) as TextField).text; return Array.isArray(t) ? t[0] : t; };
  const want = (id: string, k: number, value: number, msg: string) => ok(close(n(id, k), value, 1e-9, 1e-9), `${id} field ${k} (${msg}): typed ${n(id, k)}, engine ${value}`);
  /** a radix field holds the same value as the engine's digits (or a number) */
  const wantRadix = (id: string, k: number, engine: string | number, msg: string) => {
    const fl = f(id, k) as TextField;
    ok(fl.mode === 'radix', `${id} field ${k}: is a radix field`);
    const base = (fl.base ?? 16) as Radix;
    const digits = typeof engine === 'number' ? engine.toString(base) : engine;
    const a = radixValue(txt(id, k), base), b = radixValue(digits, base);
    ok(!!a && !!b && sameValue(a, b), `${id} field ${k} (${msg}): typed ${txt(id, k)}, engine ${digits} (base ${base})`);
  };
  const wantSeq = (id: string, k: number, items: (string | number)[], msg: string) => {
    const typed = txt(id, k).split(/[\s,;|]+/).filter(Boolean).map((s) => s.toUpperCase());
    eq(typed, items.map((x) => String(x).toUpperCase()), `${id} field ${k} (${msg})`);
  };
  const value = (text: string, base: Base) => { const p = parseRadix(text, base); if (!p.ok) throw new Error(`cannot read ${text}`); return p.value; };
  const conv = (text: string, from: Base, to: Base, maxFrac = 16) => { const c = convertText(text, from, to, maxFrac); if (!c) throw new Error(`cannot convert ${text}`); return c; };

  // ------------------------------------------------------------------ every field accepts its own answer
  for (const p of MPU.problems) {
    for (const [k, fl] of (p.fields ?? []).entries()) {
      if (isExprField(fl)) { ok(false, `${p.id}: no expression fields expected`); continue; }
      if (isTextField(fl)) {
        const all = Array.isArray(fl.text) ? fl.text : [fl.text];
        for (const a of all) ok(checkField(fl, a) === true, `${p.id} field ${k}: accepts its own answer "${a}"`);
        if (fl.mode === 'radix') {
          ok(!!fl.base, `${p.id} field ${k}: radix field names its base`);
          for (const a of all) ok(radixValue(a, (fl.base ?? 16) as Radix) !== null, `${p.id} field ${k}: "${a}" reads in base ${fl.base}`);
          // the usual ways of writing a base are accepted too
          const a = all[0];
          if (fl.base === 16) for (const v of [`0x${a}`, `${a}h`, `${a.toLowerCase()}`, `${a}₁₆`]) ok(checkField(fl, v) === true, `${p.id} field ${k}: accepts ${v}`);
          if (fl.base === 2) for (const v of [`${a}₂`, `${a}_2`]) ok(checkField(fl, v) === true, `${p.id} field ${k}: accepts ${v}`);
          if (fl.base === 8) for (const v of [`${a}₈`, `${a}(8)`]) ok(checkField(fl, v) === true, `${p.id} field ${k}: accepts ${v}`);
          ok(checkField(fl, 'zz') === null, `${p.id} field ${k}: unreadable text is not marked wrong`);
        }
      } else {
        ok(checkField(fl, String(fl.answer)) === true, `${p.id} field ${k}: accepts its own answer ${fl.answer}`);
        ok(checkField(fl, String(fl.answer * 1.5 + 1)) === false, `${p.id} field ${k}: rejects a wrong answer`);
      }
    }
    ok((p.steps?.length ?? 0) >= 1 && p.solution.trim().length > 0, `${p.id}: has step-by-step working and a final answer`);
    ok(p.hint.length > 5, `${p.id}: has a hint`);
  }
  ok(MPU.problems.length >= 120, `at least 120 problems (${MPU.problems.length})`);
  for (const s of MPU.sources ?? []) ok(MPU.problems.some((p) => p.source.includes(s.match)), `source filter "${s.label}" matches some problem`);
  for (const l of MPU.lessons) ok((MPU.videos[l.id] ?? []).length >= 2, `${l.id}: has at least two videos`);
  for (const [id, vs] of Object.entries(MPU.videos)) {
    ok(MPU.lessons.some((l) => l.id === id), `videos for ${id}: lesson exists`);
    for (const v of vs) ok(/^[A-Za-z0-9_-]{11}$/.test(v.id), `video ${v.id}: looks like a YouTube id`);
  }
  const vids = Object.values(MPU.videos).flat().map((v) => v.id);
  ok(new Set(vids).size === vids.length, 'no video is listed twice');
  ok(Object.values(MPU.videos).filter((vs) => vs.some((v) => v.channel === 'Neso Academy')).length >= 14, 'Neso Academy covers at least 14 of the 17 lessons');

  // ------------------------------------------------------------------ Axiom 1: any base to decimal
  const toDec: [string, number, string, Base][] = [
    ['mp-a1-e31', 0, '10110', 2], ['mp-a1-e32', 0, '10110.101', 2], ['mp-a1-e33', 0, '1111.001', 2], ['mp-a1-e34', 0, '1001.111', 2],
    ['mp-a1-e35', 0, '7653', 8], ['mp-a1-e36', 0, '7653.32', 8], ['mp-a1-e310', 0, 'AEF.1B', 16], ['mp-a1-addr', 0, '1A3F', 16],
    ['mp-a1-x1', 0, '11011.11', 2], ['mp-a1-x2', 0, '377', 8], ['mp-a1-x2', 1, '777', 8], ['mp-a1-x3', 0, 'FF.8', 16], ['mp-a1-x4', 0, '0.0101', 2],
  ];
  for (const [id, k, text, base] of toDec) {
    const v = toNumber(value(text, base));
    ok(Math.abs(n(id, k) - v) <= ((f(id, k) as NumField).abs ?? 1e-9), `${id} field ${k}: ${text} (base ${base}) is ${v}, typed ${n(id, k)}`);
    eq(conv(text, base, 10).text, String(v), `${id}: exact decimal of ${text}`);
  }
  want('mp-a1-x4', 1, toNumber(value('0.0101', 2)) * 16, 'sixteenths');
  want('mp-a1-wt', 0, 2 * 8 ** -2, 'the final 2 of 7653.32₈');
  want('mp-a1-wt', 1, 7 * 8 ** 3, 'the 7 of 7653.32₈');
  want('mp-a1-max', 0, 2 ** 8 - 1, '8-bit'); want('mp-a1-max', 1, 2 ** 16 - 1, '16-bit');

  // ------------------------------------------------------------------ Axiom 2: decimal to any base
  const fromDec: [string, number, string, Base, number?][] = [
    ['mp-a2-e314', 0, '57.625', 2], ['mp-a2-e318', 0, '157.625', 8], ['mp-a2-e322', 0, '4782.125', 16],
    ['mp-a2-oct7', 0, '157.7', 8, 3], ['mp-a2-tenth', 0, '0.1', 2, 8], ['mp-a2-255', 0, '255', 16], ['mp-a2-255', 1, '255', 2],
    ['mp-a2-100', 0, '100.25', 2], ['mp-a2-1000', 0, '1000', 8], ['mp-a2-hex', 0, '59.6875', 16], ['mp-a2-digits', 1, '0.8125', 2],
  ];
  for (const [id, k, text, base, cut] of fromDec) {
    const c = conv(text, 10, base, cut ?? 16);
    ok(cut !== undefined ? !c.exact : c.exact, `${id}: ${text} ${cut !== undefined ? 'does not terminate (so the prompt says truncate)' : 'terminates'} in base ${base}`);
    wantRadix(id, k, c.text, `${text}₁₀ in base ${base}`);
  }
  want('mp-a2-digits', 0, conv('0.8125', 10, 2).text.split('.')[1].length, 'fraction digits of 0.8125 in binary');
  eq(P['mp-a2-order'].options?.[P['mp-a2-order'].correct ?? -1]?.startsWith('Remainders bottom to top'), true, 'mp-a2-order: remainders are read upwards');

  // ------------------------------------------------------------------ Axioms 3 and 4: grouping
  const groups: [string, number, string, Base, Base][] = [
    ['mp-a3-e325', 0, '1001110111.01011', 2, 8], ['mp-a3-e328', 0, '1001110111.01011', 2, 16], ['mp-a3-e330', 0, '7671.13', 8, 2],
    ['mp-a3-e334', 0, 'ABCD.EF', 16, 2], ['mp-a4-e336', 0, '7234.12', 8, 16], ['mp-a4-e338', 0, 'AF1B.13', 16, 8], ['mp-a4-trap', 0, '635.653', 8, 16],
    ['mp-a3-1a3f', 0, '1A3F', 16, 2], ['mp-a3-1a3f', 1, '1A3F', 16, 8], ['mp-a3-pad', 0, '10111.1', 2, 16], ['mp-a4-777', 0, '777', 8, 16],
  ];
  for (const [id, k, text, from, to] of groups) {
    const c = conv(text, from, to);
    ok(c.exact, `${id}: ${text} converts exactly (grouping never rounds)`);
    wantRadix(id, k, c.text, `${text} (base ${from}) in base ${to}`);
  }
  wantSeq('mp-a3-table', 0, ['1010', '1100', '1111', '0111', '1001'].map((b) => conv(b, 2, 16).text), 'hex digit of each nibble');
  ok(conv('0.10111', 2, 16).text === '0.B8', 'mp-a3-mcq: 0.10111₂ is 0.B8₁₆ (pad on the right)');
  ok(P['mp-a3-mcq'].options?.[P['mp-a3-mcq'].correct ?? -1]?.includes('0.B8'), 'mp-a3-mcq: the marked option is 0.B8');
  // the slide typo flagged in the lesson: 3-38's last group must be 111, not 11
  wantRadix('mp-a3-e330', 0, conv('7671.13', 8, 2).text, '3-30 again');

  // ------------------------------------------------------------------ history
  const i4004 = CHIPS.find((c) => c.name === 'Intel 4004')!;
  want('mp-hi-4004', 0, i4004.year, '4004 year'); want('mp-hi-4004', 1, i4004.bits, '4004 word length'); want('mp-hi-4004', 2, i4004.transistors, '4004 transistors');
  const last = GENERATIONS[GENERATIONS.length - 1];
  want('mp-hi-gen', 0, last.gen, 'current generation'); want('mp-hi-gen', 1, last.from, 'from year');
  ok(CHIPS.every((c, i) => i === 0 || CHIPS[i - 1].year <= c.year), 'CHIPS are in date order');

  // ------------------------------------------------------------------ Von Neumann and Harvard bus slots
  const zxy = busSchedule(BUS_PROGRAMS.zxy.prog);
  want('mp-ar-zxy', 0, zxy.vnTotal, 'Von Neumann'); want('mp-ar-zxy', 1, zxy.hvTotal, 'Harvard');
  const ten: BusInstr[] = Array.from({ length: 10 }, (_, i) => ({ text: `I${i}`, data: [0, 3, 5, 7].includes(i), what: '' }));
  const t10 = busSchedule(ten);
  want('mp-ar-ten', 0, t10.vnTotal, 'Von Neumann'); want('mp-ar-ten', 1, t10.hvTotal, 'Harvard'); want('mp-ar-ten', 2, t10.vnTotal / t10.hvTotal, 'speed-up');
  // any placement of the 4 transfers outside the last instruction gives the same counts
  for (const pick of [[0, 1, 2, 3], [5, 6, 7, 8], [1, 4, 6, 8]]) {
    const s = busSchedule(Array.from({ length: 10 }, (_, i) => ({ text: '', data: pick.includes(i), what: '' })));
    ok(s.vnTotal === 14 && s.hvTotal === 10, `mp-ar-ten: transfers at ${pick} give 14 and 10`);
  }
  const copy = busSchedule(BUS_PROGRAMS.copy.prog);
  want('mp-ar-copy', 0, copy.vnTotal, 'Von Neumann'); want('mp-ar-copy', 1, copy.hvTotal, 'Harvard');

  // ------------------------------------------------------------------ CISC and RISC
  const mult = ISA_TASKS.find((t) => t.id === 'mult')!;
  const ghz = 1; // 1 GHz: one cycle is 1 ns
  want('mp-is-mult', 0, isaTotals(mult.cisc).cycles / ghz, 'CISC ns'); want('mp-is-mult', 1, isaTotals(mult.risc).cycles / ghz, 'RISC ns');
  want('mp-is-mult', 2, isaTotals(mult.cisc).instructions, 'CISC instructions'); want('mp-is-mult', 3, isaTotals(mult.risc).instructions, 'RISC instructions');
  want('mp-is-clock', 0, 1e9 / 2.5e9, 'period ns'); want('mp-is-clock', 1, 2.5e9 * 1e-3, 'cycles in 1 ms');

  // ------------------------------------------------------------------ performance
  want('mp-pf-time', 0, cpuTime(2e9, 1.2, 2.5e9), 'at 2.5 GHz'); want('mp-pf-time', 1, cpuTime(2e9, 1.2, 3e9), 'at 3 GHz');
  [2, 4, 8].forEach((c, k) => want('mp-pf-amdahl', k, amdahl(0.8, c), `${c} cores`));
  want('mp-pf-limit', 0, amdahlLimit(0.9), 'limit');
  want('mp-pf-period', 0, 1 / 4.0, 'period'); want('mp-pf-period', 1, cpuTime(1, 1, 3.2e9) / cpuTime(1, 1, 4.0e9), 'speed-up');

  // ------------------------------------------------------------------ registers and the ALU
  const sum = alu('ADD', 0xff, 0x01, 8);
  wantRadix('mp-rg-flags', 0, sum.result, 'FFh + 01h'); want('mp-rg-flags', 1, sum.flags.Z, 'Z'); want('mp-rg-flags', 2, sum.flags.C, 'C');

  // ------------------------------------------------------------------ buses and tri-state buffers
  const ts: [BufferType, 0 | 1, 0 | 1][] = [['high', 0, 1], ['low', 1, 1], ['low-inv', 1, 0], ['high-inv', 1, 0]];
  wantSeq('mp-bu-ts', 0, ts.map(([type, input, en]) => triState(type, input, en)), 'buffer outputs');
  want('mp-bu-24', 0, 2 ** 24, 'locations'); want('mp-bu-24', 1, 2 ** 24 / 2 ** 20, 'MB');
  want('mp-bu-lines', 0, linesFor(2 ** 20), '1 MB'); want('mp-bu-lines', 1, linesFor(256 * 2 ** 10), '256 KB');

  // ------------------------------------------------------------------ the teaching CPU
  want('mp-cy-lda', 0, microcycles(0x3a), 'LDA [n]');
  want('mp-cy-add', 0, microcycles(0x86), 'ADD [n]');
  const asm = assemble('LDA [X]\nADD [Y]\nSTA [Z]\nHLT\nX: DB 20h\nY: DB 25h\nZ: DB 0');
  ok(asm.errors.length === 0, `Z = X + Y assembles (${asm.errors.map((e) => e.message)})`);
  let s: CpuState = boot(asm.mem, asm.start);
  let counted = 0, ticks = 0;
  while (!s.halted && ticks < 500) { s = tick(s); ticks++; if (s.last?.counted) counted++; }
  ok(s.halted, 'Z = X + Y halts');
  want('mp-cy-prog', 0, counted, 'microcycles of the program');
  want('mp-cy-prog', 0, microcycles(0x3a) + microcycles(0x86) + microcycles(0x32) + microcycles(0x76), 'sum of the four instructions');
  want('mp-cy-prog', 1, counted / 1, 'µs at 1 MHz');
  ok(s.mem[s.mem[5]] === 0x45, 'Z = X + Y leaves 20h + 25h = 45h at Z (the operand of STA)');
  const mem = new Array<number>(256).fill(0); mem[5] = 0x00;
  let f5 = boot(mem, 0x05);
  f5 = tick(f5); f5 = tick(f5);
  ok(f5.last?.stage === 'Stage 2', 'second fetch step is stage 2');
  wantRadix('mp-cy-pc', 0, f5.regs.PC, 'PC after stage 2');
  f5 = tick(f5); f5 = tick(f5);
  ok(f5.last?.stage === 'Stage 5', 'fourth fetch step is stage 5');
  wantSeq('mp-cy-stage5', 0, (f5.last?.rtl ?? '').split('←').map((x) => x.trim()), 'stage 5 transfer');

  // ------------------------------------------------------------------ memory sizes
  want('mp-me-64k', 0, 64 * 2 ** 10, '64 K'); want('mp-me-64k', 1, 64 * 2 ** 10 - 1, 'last'); wantRadix('mp-me-64k', 2, 64 * 2 ** 10 - 1, 'last in hex');
  wantRadix('mp-me-byte', 0, parseInt('01000101', 2), 'hex'); want('mp-me-byte', 1, parseInt('01000101', 2), 'decimal');
  ok(String.fromCharCode(parseInt('01000101', 2)) === txt('mp-me-byte', 2), 'mp-me-byte: ASCII letter');
  want('mp-me-units', 0, 2 ** 20, '1 MB'); want('mp-me-units', 1, 2 ** 30, '1 GB');
  want('mp-me-2mb', 0, linesFor(2 * 2 ** 20), 'lines for 2 MB'); wantRadix('mp-me-2mb', 1, 2 * 2 ** 20 - 1, 'last address');
  want('mp-me-4k', 0, 4 * 2 ** 10 - 1, 'decimal'); wantRadix('mp-me-4k', 1, 4 * 2 ** 10 - 1, 'hex');

  // ------------------------------------------------------------------ address decoding
  const c10: DecodeConfig = { lines: 10, chipLines: 7, chips: 8, strategy: 'full' };
  want('mp-dc-10', 0, 2 ** c10.lines / 2 ** c10.chipLines, 'chips'); want('mp-dc-10', 1, info(c10).selectLines, 'select lines'); want('mp-dc-10', 2, c10.chipLines, 'internal');
  const r5 = chipRanges(c10, 5)[0];
  wantRadix('mp-dc-10r', 0, r5.start, 'MEM5 first'); wantRadix('mp-dc-10r', 1, r5.end, 'MEM5 last');
  const full: DecodeConfig = { lines: 10, chipLines: 7, chips: 4, strategy: 'full' };
  want('mp-dc-full', 0, 512 / 128, 'chips'); want('mp-dc-full', 1, info(full).selectLines, 'select'); want('mp-dc-full', 2, full.chipLines, 'internal');
  ok(decodeAddress(full, 0x1ff).chip === 3 && decodeAddress(full, 0x200).chip === null, 'full decoding: A9 = 1 selects nothing');
  want('mp-dc-full', 3, 0, 'A9');
  const part: DecodeConfig = { ...full, strategy: 'partial' };
  want('mp-dc-part', 0, info(part).copies, 'addresses per cell'); wantRadix('mp-dc-part', 1, chipRanges(part, 0)[1].start, 'second image of MEM0');
  const t1: DecodeConfig = { lines: 12, chipLines: 9, chips: 8, strategy: 'full' };
  want('mp-dc-try1', 0, info(t1).addressable, '(a)'); want('mp-dc-try1', 1, info(t1).addressable / info(t1).chipSize, '(b)');
  want('mp-dc-try1', 2, t1.chipLines, '(c)'); want('mp-dc-try1', 3, info(t1).selectLines, '(d)');
  wantSeq('mp-dc-try1e', 0, [11, 10, 9].map((b) => (chipRanges(t1, 5)[0].start >> b) & 1), 'A11 A10 A9 for MEM5');
  wantRadix('mp-dc-try1e', 1, chipRanges(t1, 5)[0].start, 'MEM5 first'); wantRadix('mp-dc-try1e', 2, chipRanges(t1, 5)[0].end, 'MEM5 last');
  const t2: DecodeConfig = { lines: 12, chipLines: 9, chips: 2, strategy: 'partial' };
  want('mp-dc-try2', 0, 2 ** 12 / 4, '(a)'); want('mp-dc-try2', 1, (2 ** 12 / 4) / 2 ** 9, '(b)');
  want('mp-dc-try2', 2, t2.chipLines, '(c)'); want('mp-dc-try2', 3, info(t2).selectLines, '(d)');
  want('mp-dc-try2e', 0, info(t2).unusedLines, "don't-cares"); want('mp-dc-try2e', 1, info(t2).copies, 'images');
  const imgs = chipRanges(t2, 1).map((r) => r.start);
  const typedImgs = txt('mp-dc-try2e', 2).split(/[\s,;]+/).filter(Boolean).map((h) => parseInt(h, 16));
  eq(typedImgs, imgs, 'mp-dc-try2e: MEM1 start addresses');
  const c16: DecodeConfig = { lines: 16, chipLines: 13, chips: 8, strategy: 'full' };
  want('mp-dc-16', 0, 2 ** 16 / 2 ** 13, 'chips'); want('mp-dc-16', 1, info(c16).selectLines, 'select'); want('mp-dc-16', 2, c16.chipLines, 'internal');
  const probe = decodeAddress(full, 0x1a5);
  want('mp-dc-probe', 0, probe.chip ?? -1, 'chip'); want('mp-dc-probe', 1, probe.offset, 'offset');

  // ------------------------------------------------------------------ memory maps
  const K = 2 ** 10;
  const m1 = memoryMap([{ name: 'RAM 1', bytes: 128 }, { name: 'RAM 2', bytes: 128 }, { name: 'RAM 3', bytes: 128 }, { name: 'RAM 4', bytes: 128 }, { name: 'ROM', bytes: 512 }]);
  wantRadix('mp-mm-1k', 0, m1[2].start, 'RAM 3 start'); wantRadix('mp-mm-1k', 1, m1[2].end, 'RAM 3 end');
  wantRadix('mp-mm-1k', 2, m1[4].start, 'ROM start'); wantRadix('mp-mm-1k', 3, m1[4].end, 'ROM end');
  ok(m1[4].end === 2 ** 10 - 1, 'the 1 KB map ends at 3FFh');
  const m5 = memoryMap([{ name: 'ROM 1', bytes: 4 * K }, { name: 'RAM 1', bytes: 8 * K }, { name: 'ROM 2', bytes: 4 * K }, { name: 'PER 1', bytes: 4 }, { name: 'PER 2', bytes: 2 }]);
  wantRadix('mp-mm-ex5a', 0, m5[0].end, 'ROM 1 end'); wantRadix('mp-mm-ex5a', 1, m5[1].start, 'RAM 1 start'); wantRadix('mp-mm-ex5a', 2, m5[1].end, 'RAM 1 end');
  wantRadix('mp-mm-ex5b', 0, m5[2].start, 'ROM 2 start'); wantRadix('mp-mm-ex5b', 1, m5[2].end, 'ROM 2 end'); wantRadix('mp-mm-ex5b', 2, m5[3].end, 'PER 1 end');
  wantRadix('mp-mm-ex5b', 3, m5[4].start, 'PER 2 start'); wantRadix('mp-mm-ex5b', 4, m5[4].end, 'PER 2 end');
  want('mp-mm-size', 0, 0x5fff - 0x4000 + 1, 'bytes'); want('mp-mm-size', 1, (0x5fff - 0x4000 + 1) / K, 'KB');
  const m64 = memoryMap([{ name: 'ROM', bytes: 16 * K }, { name: 'RAM', bytes: 32 * K }, { name: 'I/O', bytes: 256 }]);
  wantRadix('mp-mm-64', 0, m64[0].end, 'ROM end'); wantRadix('mp-mm-64', 1, m64[1].end, 'RAM end'); wantRadix('mp-mm-64', 2, m64[2].end, 'I/O end');

  // ------------------------------------------------------------------ pipelining
  const alu5 = (dst: string, ...src: string[]): PipeInstr => ({ kind: 'alu', dst, src });
  const hundred = schedule(Array.from({ length: 100 }, (_, i) => alu5(`R${i % 8 + 1}`, 'R20', 'R21')), { forwarding: true, sharedMemory: false });
  want('mp-pp-100', 0, 100 * 5, 'without'); want('mp-pp-100', 1, hundred.cycles, 'with'); want('mp-pp-100', 2, 500 / hundred.cycles, 'speed-up');
  want('mp-pp-10', 0, 4 + 10 - 1, '4-stage, 10 instructions');
  want('mp-pp-limit', 0, 6, 'limit is the stage count');
  ok(close((6 * 1e6) / (6 + 1e6 - 1), 6, 1e-4), 'a 6-stage pipeline approaches 6 for long programs');
  const raw = [alu5('R1', 'R2', 'R3'), alu5('R4', 'R1', 'R5'), alu5('R6', 'R1', 'R7'), alu5('R8', 'R9', 'R10')];
  want('mp-pp-raw', 0, schedule(raw, { forwarding: false, sharedMemory: false }).cycles, 'no forwarding');
  want('mp-pp-raw', 1, schedule(raw, { forwarding: true, sharedMemory: false }).cycles, 'forwarding');
  const br = schedule([alu5('R1', 'R2', 'R3'), { kind: 'branch', dst: null, src: [], taken: true }, alu5('R4', 'R5', 'R6'), alu5('R7', 'R8', 'R9')], { forwarding: true, sharedMemory: false });
  want('mp-pp-branch', 0, br.stalls, 'cycles lost'); want('mp-pp-branch', 1, br.cycles, 'total');

  // ------------------------------------------------------------------ interrupts
  const irq = (name: string, priority: number, arrival: number, duration: number): IrqSource => ({ name, priority, arrival, duration, masked: false });
  const allAt3 = runInterrupts([irq('Timer', 1, 3, 2), irq('Keyboard', 2, 3, 3), irq('UART', 3, 3, 3)], { nesting: true, criticalStart: 0, criticalEnd: 0 });
  want('mp-ir-prio', 0, allAt3.results[1].start ?? -1, 'Keyboard start'); want('mp-ir-prio', 1, allAt3.results[2].start ?? -1, 'UART start');
  const nest = runInterrupts([irq('Timer', 1, 4, 2), irq('Keyboard', 2, 2, 3), irq('UART', 3, 1, 3)], { nesting: true, criticalStart: 0, criticalEnd: 0 });
  want('mp-ir-nest', 0, nest.results[0].finish ?? -1, 'Timer'); want('mp-ir-nest', 1, nest.results[1].finish ?? -1, 'Keyboard'); want('mp-ir-nest', 2, nest.results[2].finish ?? -1, 'UART');
  ok(nest.maxDepth === 3, 'mp-ir-nest: three ISRs are nested at the deepest point');

  // ------------------------------------------------------------------ serial communication
  wantRadix('mp-se-198', 0, conv('198', 10, 2).text, 'binary'); wantRadix('mp-se-198', 1, conv('198', 10, 16).text, 'hex');
  const u8n1: UartConfig = { baud: 9600, parity: 'none', stopBits: 1, order: 'lsb' };
  want('mp-se-bit', 0, uartTiming(1, u8n1).bitTime * 1e6, '9600 baud'); want('mp-se-bit', 1, uartTiming(1, { ...u8n1, baud: 115200 }).bitTime * 1e6, '115200 baud');
  const tm = uartTiming(1, u8n1);
  want('mp-se-frame', 0, tm.bitsPerFrame, 'bits per frame'); want('mp-se-frame', 1, tm.frameTime * 1e3, 'frame ms'); want('mp-se-frame', 2, tm.bytesPerSecond, 'bytes per second');
  wantSeq('mp-se-a', 0, uartFrame(0x41, u8n1).map((b) => b.level), 'frame for A');
  const even = uartFrame(0x41, { ...u8n1, parity: 'even' }), odd = uartFrame(0x41, { ...u8n1, parity: 'odd' });
  want('mp-se-par', 0, even.find((b) => b.role === 'parity')!.level, 'even parity'); want('mp-se-par', 1, odd.find((b) => b.role === 'parity')!.level, 'odd parity');
  want('mp-se-par', 2, uartTiming(1, { ...u8n1, parity: 'even' }).bitsPerFrame, 'bits with parity');
  wantRadix('mp-se-i2c', 0, i2cAddressByte(0x68, true), 'read'); wantRadix('mp-se-i2c', 1, i2cAddressByte(0x68, false), 'write');
  want('mp-se-wires', 0, wireCount.uart(4), 'UART'); want('mp-se-wires', 1, wireCount.i2c(4), 'I2C'); want('mp-se-wires', 2, wireCount.spi(4), 'SPI');
  const spi = spiExchange(0xa5, 0x3c);
  wantRadix('mp-se-spi', 0, spi[8].master, 'master after 8 clocks'); wantRadix('mp-se-spi', 1, spi[8].slave, 'slave after 8 clocks');
}
