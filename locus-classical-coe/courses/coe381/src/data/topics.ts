import type { TopicId } from './types';

export const TOPICS: { id: TopicId; name: string; short: string; lecture: string }[] = [
  { id: 'numbers', name: 'Number systems', short: 'Numbers', lecture: 'Lecture 1' },
  { id: 'flags', name: 'Signed arithmetic and PSW flags', short: 'Flags', lecture: 'Lecture 4 and the 100-question paper' },
  { id: 'history', name: 'History and architectures', short: 'Architecture', lecture: 'Lecture 2' },
  { id: 'perf', name: 'ISA and CPU performance', short: 'Performance', lecture: 'Lecture 3 and the 100-question paper' },
  { id: 'cpu', name: 'Registers, buses and microcycles', short: 'CPU internals', lecture: 'Lecture 4' },
  { id: 'memory', name: 'Memory, I/O and address decoding', short: 'Memory', lecture: 'Lecture 5' },
  { id: 'pipeline', name: 'Pipelining', short: 'Pipelining', lecture: 'Lecture 6' },
  { id: 'serial', name: 'UART, I²C and SPI', short: 'Serial', lecture: 'Lecture 7 video' },
  { id: 'irq', name: 'Interrupts', short: 'Interrupts', lecture: 'Lecture 8' },
];

export const topicById = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<TopicId, (typeof TOPICS)[number]>;
