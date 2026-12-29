import type { Bit } from './bits';

/** 0, 1, Z (high impedance) or X (two drivers fighting). */
export type Level = 0 | 1 | 'Z' | 'X';

export type BufferType = 'high' | 'high-inv' | 'low' | 'low-inv';

export const BUFFER_LABEL: Record<BufferType, string> = {
  high: 'Active-high',
  'high-inv': 'Active-high inverting',
  low: 'Active-low',
  'low-inv': 'Active-low inverting',
};

export const isEnabled = (type: BufferType, en: Bit): boolean => (type.startsWith('high') ? en === 1 : en === 0);

export function triState(type: BufferType, input: Bit, en: Bit): Level {
  if (!isEnabled(type, en)) return 'Z';
  return type.endsWith('inv') ? ((1 - input) as Bit) : input;
}

/** Resolve one shared wire. */
export function resolveWire(levels: Level[]): Level {
  const driven = levels.filter((l) => l !== 'Z');
  if (!driven.length) return 'Z';
  return driven.every((l) => l === driven[0]) ? driven[0] : 'X';
}

/** Control bus from the 100-question paper: IO/M (high = I/O), RD and WR active low. */
export interface ControlPins {
  iom: Bit;
  rd: Bit;
  wr: Bit;
}

export type BusOp = 'memory read' | 'memory write' | 'I/O read' | 'I/O write' | 'idle' | 'illegal';

export function decodeControl({ iom, rd, wr }: ControlPins): { op: BusOp; detail: string } {
  if (rd === 1 && wr === 1) return { op: 'idle', detail: 'Neither strobe is asserted, so nothing drives or samples the data bus.' };
  if (rd === 0 && wr === 0)
    return { op: 'illegal', detail: 'Both strobes are low. The CPU and the device would drive the data bus at the same time.' };
  const target = iom === 1 ? 'I/O' : 'memory';
  return rd === 0
    ? { op: `${target} read` as BusOp, detail: `The ${target} device drives the data bus and the CPU samples it into the MDR.` }
    : { op: `${target} write` as BusOp, detail: `The CPU drives the data bus from the MDR and the ${target} device latches it.` };
}

/** One bus cycle drawn as four phases. Values are what each line does in that phase. */
export interface TimingPhase {
  name: string;
  address: boolean;
  iom: Bit;
  rd: Bit;
  wr: Bit;
  data: 'Z' | 'device' | 'cpu';
  note: string;
}

export function busCycle(kind: 'read' | 'write', space: 'memory' | 'io'): TimingPhase[] {
  const iom: Bit = space === 'io' ? 1 : 0;
  const dev = space === 'io' ? 'The I/O port' : 'The memory chip';
  if (kind === 'read')
    return [
      { name: 'Address', address: true, iom, rd: 1, wr: 1, data: 'Z', note: 'MAR drives the address bus. The decoder picks one chip select. RD is still high, so the data bus floats.' },
      { name: 'RD falls', address: true, iom, rd: 0, wr: 1, data: 'Z', note: `RD goes low. ${dev} turns its output buffers on, but needs its access time before the data is good.` },
      { name: 'Data valid', address: true, iom, rd: 0, wr: 1, data: 'device', note: `${dev} is driving the data bus. The CPU latches it into the MDR just before RD rises.` },
      { name: 'Release', address: false, iom, rd: 1, wr: 1, data: 'Z', note: 'RD returns high, the output buffers go to Hi-Z, and the bus is free for the next driver.' },
    ];
  return [
    { name: 'Address', address: true, iom, rd: 1, wr: 1, data: 'Z', note: 'MAR drives the address bus. Both strobes stay high until the address has settled.' },
    { name: 'WR falls', address: true, iom, rd: 1, wr: 0, data: 'cpu', note: 'WR goes low and the CPU drives the MDR onto the data bus.' },
    { name: 'Latch', address: true, iom, rd: 1, wr: 0, data: 'cpu', note: `${dev} captures the byte as WR rises, so data must still be valid at that edge.` },
    { name: 'Release', address: false, iom, rd: 1, wr: 1, data: 'Z', note: 'WR is high again and the CPU stops driving the data bus.' },
  ];
}
