import type { AluOp, AluWidth, SubCarry } from '../lib/alu';
import type { BufferType, ControlPins } from '../lib/signals';
import type { Strategy } from '../lib/decode';
import type { InstrClass } from '../lib/perf';
import type { PipeInstr } from '../lib/pipeline';
import type { UartConfig } from '../lib/serial';
import type { IrqSource } from '../lib/interrupts';
import type { Base } from '../lib/radix';
import type { Bit } from '../lib/bits';

export type TopicId = 'numbers' | 'flags' | 'history' | 'perf' | 'cpu' | 'memory' | 'pipeline' | 'serial' | 'irq';

export interface MachineSetup {
  name: string;
  classes: InstrClass[];
  /** Millions of instructions. */
  millions: number;
  ghz: number;
}

/**
 * Values that "Simulate this" loads into a lab. Every lab reads its slice of this union,
 * so a question can only ask for something the simulator can really do.
 */
export type SimPreset =
  | { lab: 'cpu'; program: string }
  | { lab: 'alu'; op: AluOp; width: AluWidth; a: number; b: number; subCarry?: SubCarry }
  | { lab: 'radix'; text: string; base: Base; digits: number }
  | { lab: 'perf'; panel: 'machines'; machines: [MachineSetup, MachineSetup] }
  | { lab: 'perf'; panel: 'amdahl'; fraction: number; local: number }
  | { lab: 'signals'; panel: 'bus'; type: BufferType; drivers: { name: string; value: number; en: Bit }[] }
  | { lab: 'signals'; panel: 'control'; pins: ControlPins }
  | { lab: 'decode'; panel: 'chips'; lines: number; chipLines: number; chips: number; strategy: Strategy; probe: number; inverters?: boolean; dataWidth?: number }
  | { lab: 'decode'; panel: 'map'; devices: { name: string; bytes: number }[] }
  | { lab: 'pipeline'; panel: 'hazards'; program: PipeInstr[]; forwarding: boolean; sharedMemory: boolean }
  | { lab: 'pipeline'; panel: 'timing'; stages: number[]; latch: number; count: number }
  | { lab: 'pipeline'; panel: 'depth'; flushPct: number; a: { ghz: number; penalty: number }; b: { ghz: number; penalty: number } }
  | { lab: 'serial'; panel: 'uart'; byte: number; bytes: number; config: UartConfig }
  | { lab: 'serial'; panel: 'pins'; devices: number }
  | { lab: 'irq'; sources: IrqSource[]; nesting: boolean; criticalStart: number; criticalEnd: number };

export type LabId = SimPreset['lab'];

export interface Option {
  id: string;
  text: string;
  /** Why this option is wrong. Leave it out on the correct one. */
  why?: string;
  /** "None of the above" style options stay last when options are shuffled. */
  last?: boolean;
}

export interface Question {
  /** Stable: saved attempts refer to it. Never reuse or renumber. */
  id: string;
  topic: TopicId;
  difficulty: 2 | 3;
  stem: string;
  /** Optional table or listing shown in monospace under the stem. */
  exhibit?: string;
  options: Option[];
  correct: string;
  /** The distractor most people fall for. */
  trap: string;
  /** Step-by-step working for the correct answer. */
  steps: string[];
  /** One line to remember. */
  takeaway: string;
  /** Where it comes from in the notes. */
  source: string;
  sim?: SimPreset;
  /** What to watch once the simulator opens. */
  watch?: string;
}
