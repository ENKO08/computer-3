import { type Bit, fromBits, popcount, toBits } from './bits';

export type Parity = 'none' | 'even' | 'odd';

export interface UartConfig {
  baud: number;
  parity: Parity;
  stopBits: 1 | 2;
  /** Real UART hardware sends the least significant bit first. */
  order: 'lsb' | 'msb';
}

export interface FrameBit {
  role: 'start' | 'data' | 'parity' | 'stop';
  level: Bit;
  /** For data bits: which bit of the byte this is. */
  index?: number;
}

export function uartFrame(byte: number, c: UartConfig): FrameBit[] {
  const bits = toBits(byte, 8);
  const order = c.order === 'lsb' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const frame: FrameBit[] = [{ role: 'start', level: 0 }];
  order.forEach((i) => frame.push({ role: 'data', level: bits[i], index: i }));
  if (c.parity !== 'none') {
    const odd = popcount(byte) % 2;
    frame.push({ role: 'parity', level: (c.parity === 'even' ? odd : 1 - odd) as Bit });
  }
  for (let i = 0; i < c.stopBits; i++) frame.push({ role: 'stop', level: 1 });
  return frame;
}

export function uartTiming(bytes: number, c: UartConfig) {
  const bitsPerFrame = 1 + 8 + (c.parity === 'none' ? 0 : 1) + c.stopBits;
  return {
    bitsPerFrame,
    bitTime: 1 / c.baud,
    frameTime: bitsPerFrame / c.baud,
    total: (bytes * bitsPerFrame) / c.baud,
    efficiency: 8 / bitsPerFrame,
    bytesPerSecond: c.baud / bitsPerFrame,
  };
}

/**
 * Receiver model: it sees the falling edge of the start bit, then samples the middle of each bit
 * using its OWN clock. errorPct is how much faster (+) or slower (-) that clock runs.
 */
export function uartReceive(frame: FrameBit[], order: 'lsb' | 'msb', errorPct: number) {
  const rx = 1 + errorPct / 100;
  const samples = frame.map((_, i) => {
    const at = (i + 0.5) / rx; // position in transmitter bit-times
    const cell = Math.floor(at);
    return { at, cell, level: (cell < frame.length ? frame[cell].level : 1) as Bit, correct: cell === i };
  });
  const data = samples.slice(1, 9).map((s) => s.level);
  const byte = fromBits(order === 'lsb' ? data : [...data].reverse());
  const stopOk = samples.every((s, i) => frame[i].role !== 'stop' || s.level === 1);
  return { samples, byte, framingError: !stopOk };
}

/** Decode a list of levels captured after the start bit. */
export const readBits = (levels: number[], order: 'lsb' | 'msb'): number => fromBits(order === 'lsb' ? levels : [...levels].reverse());

export interface I2cBit {
  label: string;
  level: Bit;
  driver: 'master' | 'slave';
  group: 'address' | 'rw' | 'ack' | 'data';
}

/** 7-bit address, R/W, ACK, then one data byte and its ACK. ACK is the receiver pulling SDA low. */
export function i2cTransfer(address: number, read: boolean, data: number, present: boolean): I2cBit[] {
  const out: I2cBit[] = toBits(address, 7)
    .reverse()
    .map((level, i) => ({ label: `A${6 - i}`, level, driver: 'master', group: 'address' }) as I2cBit);
  out.push({ label: 'R/W', level: read ? 1 : 0, driver: 'master', group: 'rw' });
  out.push({ label: present ? 'ACK' : 'NACK', level: present ? 0 : 1, driver: 'slave', group: 'ack' });
  if (!present) return out;
  toBits(data, 8)
    .reverse()
    .forEach((level, i) => out.push({ label: `D${7 - i}`, level, driver: read ? 'slave' : 'master', group: 'data' }));
  // The receiver acknowledges. A master ends a read by NOT acknowledging the last byte.
  out.push(read ? { label: 'NACK', level: 1, driver: 'master', group: 'ack' } : { label: 'ACK', level: 0, driver: 'slave', group: 'ack' });
  return out;
}

export const i2cAddressByte = (address: number, read: boolean): number => address * 2 + (read ? 1 : 0);

/** SPI is two shift registers in a ring: 8 clocks swap the two bytes (MSB first here). */
export function spiExchange(master: number, slave: number) {
  let m = toBits(master, 8).reverse();
  let s = toBits(slave, 8).reverse();
  const steps = [{ clock: 0, mosi: null as Bit | null, miso: null as Bit | null, master: fromBits([...m].reverse()), slave: fromBits([...s].reverse()) }];
  for (let i = 1; i <= 8; i++) {
    const mosi = m[0];
    const miso = s[0];
    m = [...m.slice(1), miso];
    s = [...s.slice(1), mosi];
    steps.push({ clock: i, mosi, miso, master: fromBits([...m].reverse()), slave: fromBits([...s].reverse()) });
  }
  return steps;
}

/** Signal wires, not counting ground. */
export const wireCount = {
  parallel: (bits: number) => bits,
  uart: (devices: number) => 2 * devices,
  i2c: (_devices: number) => 2,
  spi: (devices: number) => 3 + devices,
};
