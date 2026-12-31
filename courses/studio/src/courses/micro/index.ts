import type { CourseDef } from '../../kit/types';
import { PART1 } from './lessons/part1';
import { PART2 } from './lessons/part2';
import { PART3 } from './lessons/part3';
import { PART4 } from './lessons/part4';
import { PART5 } from './lessons/part5';
import { TOPICS, PROBLEMS, SOURCES } from './lab';
import { VIDEOS } from './videos';
import { WIDGETS } from './widgets';
import { MpuHero } from './widgets/Basics';
import { createElement } from 'react';

export const MPU: CourseDef = {
  key: 'coe381',
  code: 'COE 381',
  name: 'Microprocessors',
  short: 'Microprocessors',
  accent: '#0B6F87',
  accentRgb: '11 111 135',
  storageKey: 'calm-coe381-progress-v1',
  tagline: ['Fetch. Decode. Execute.', 'Then see every bit move.'],
  intro: 'Interactive lessons for COE 381: number systems and the four conversion axioms, fifty years of microprocessors, Von Neumann and Harvard architectures, CISC and RISC, CPU performance, the ALU, control unit, registers and buses, the fetch–decode–execute cycle, memory and I/O, full and partial address decoding, memory maps, pipelining, interrupts, and UART, I²C and SPI. **Every lecture example and both Try Questions** are worked in the Mastery Lab, step by step.',
  follows: 'the COE 381 lecture notes by Ing. Dr. Eliel Keelson (Lectures 1–6 and 8, and the Lecture 7 video)',
  parts: [
    { n: 1, title: 'Number systems', blurb: 'What a microprocessor is, then the number systems it lives in: any base to decimal, decimal to binary, octal and hexadecimal, and the grouping shortcuts between them. Lecture 1.' },
    { n: 2, title: 'Fundamentals', blurb: 'The history and generations of microprocessors, Von Neumann and Harvard architectures, instruction sets, word length and clock speed, CISC against RISC, and what makes a CPU fast. Lectures 2 and 3.' },
    { n: 3, title: 'Inside the CPU', blurb: 'The ALU, the control unit and every register; the address, data and control buses and the tri-state buffers that share them; and the fetch–decode–execute cycle, microcycle by microcycle. Lecture 4.' },
    { n: 4, title: 'Memory and I/O', blurb: 'Memory types, sizes and organisation, memory-mapped and port-mapped I/O, full and partial address decoding with both Try Questions, and memory address maps. Lecture 5.' },
    { n: 5, title: 'Execution and communication', blurb: 'Pipelining and its hazards, interrupts from the request to the return, and serial communication with UART, I²C and SPI. Lectures 6 and 8, and the Lecture 7 video.' },
  ],
  lessons: [...PART1, ...PART2, ...PART3, ...PART4, ...PART5],
  topics: TOPICS,
  problems: PROBLEMS,
  sources: SOURCES,
  videos: VIDEOS,
  preferredChannel: 'Neso Academy',
  widgets: WIDGETS,
  hero: () => createElement(MpuHero),
  heroCaption: 'Every instruction goes round this loop: the PC points, memory answers, the control unit decodes and the ALU acts. Part 3 slows it down to single microcycles.',
  extra: { href: './trainer/index.html', label: 'COE 381 Trainer', nav: 'Trainer', blurb: 'The original COE 381 trainer, kept beside the lessons: timed quizzes, a teaching-CPU simulator, and labs for number bases, decoding, pipelines, interrupts and serial frames.' },
  features: [
    { t: 'Watch every bit move', d: 'Convert numbers digit by digit, step a teaching CPU through every microcycle, drive a tri-state bus, decode addresses bit by bit, edit a memory map, fill a pipeline and watch hazards stall it, nest interrupts, and send UART, I²C and SPI frames.' },
    { t: 'Every example and Try Question, solved', d: 'All the Lecture 1 conversion examples, the decoding and memory-map examples and both Try Questions of Lecture 5, plus extra practice on every lecture, with answers checked instantly — type numbers with or without 0x, h or a base subscript — and solutions you open one step at a time. Slips in the printed notes are flagged and corrected.' },
    { t: 'Neso Academy for each lesson', d: 'Hand-picked Neso Academy videos from its Microprocessors and Computer Organization series for every lesson, with Craig\u2019n\u2019Dave, Rohde & Schwarz, Ben Eater and others where Neso has no video on the topic — and the Lecture 7 video itself.' },
  ],
  examNote: 'COE 381 papers ask you to **convert between bases** (show every division or every place value), **compare Von Neumann and Harvard** or **CISC and RISC**, describe the **fetch–decode–execute cycle** register by register, **decode addresses** and draw **memory maps** with start and end addresses in hexadecimal, and explain **pipelining, interrupts and serial protocols**. Write each step, label every base, and give address ranges in hex.',
};
