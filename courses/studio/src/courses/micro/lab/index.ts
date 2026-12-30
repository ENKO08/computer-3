// Mastery Lab topics and problems for COE 381. Every conversion example in Lecture 1, every
// decoding and memory-map example and both Try Questions in Lecture 5, and extra practice on
// every other lecture (including the Lecture 7 video on UART, I2C and SPI).
import type { Topic } from '../../../kit/types';
import { P1 } from './problems1';
import { P2 } from './problems2';
import { P3 } from './problems3';

export const TOPICS: Topic[] = [
  { id: 'intro', label: 'What a microprocessor is', lessons: ['intro'] },
  { id: 'todecimal', label: 'Any base to decimal', lessons: ['positional'] },
  { id: 'fromdecimal', label: 'Decimal to any base', lessons: ['fromdecimal'] },
  { id: 'grouping', label: 'Binary, octal & hex', lessons: ['grouping'] },
  { id: 'history', label: 'History & generations', lessons: ['history'] },
  { id: 'architecture', label: 'Von Neumann & Harvard', lessons: ['architecture'] },
  { id: 'isa', label: 'Instruction sets, CISC & RISC', lessons: ['isa'] },
  { id: 'performance', label: 'CPU performance', lessons: ['performance'] },
  { id: 'registers', label: 'ALU, CU & registers', lessons: ['registers'] },
  { id: 'buses', label: 'Buses & tri-state buffers', lessons: ['buses'] },
  { id: 'cycle', label: 'Fetch–decode–execute', lessons: ['cycle'] },
  { id: 'memory', label: 'Memory & I/O', lessons: ['memory'] },
  { id: 'decoding', label: 'Address decoding', lessons: ['decoding'] },
  { id: 'memmap', label: 'Memory maps', lessons: ['memmap'] },
  { id: 'pipelining', label: 'Pipelining', lessons: ['pipelining'] },
  { id: 'interrupts', label: 'Interrupts', lessons: ['interrupts'] },
  { id: 'serial', label: 'UART, I²C & SPI', lessons: ['serial'] },
];

export const PROBLEMS = [...P1, ...P2, ...P3];

/** The documents the questions come from, for the Lab's "from" filter (matched anywhere in Problem.source). */
export const SOURCES = [
  { label: 'Lecture examples', match: 'Lecture' },
  { label: 'Try Questions (Lecture 5)', match: 'Try Question' },
  { label: 'Extra practice', match: 'Extra practice' },
];
