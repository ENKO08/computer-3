import type { TopicId } from './types';

export const TOPICS: { id: TopicId; name: string; lecture: string }[] = [
  { id: 'signals', name: 'Signal types, energy and power', lecture: 'Lecture 1' },
  { id: 'ops', name: 'Basic signals and operations', lecture: 'Lecture 2' },
  { id: 'series', name: 'Fourier series', lecture: 'Lecture 3' },
  { id: 'transform', name: 'Fourier transform', lecture: 'Lecture 4' },
  { id: 'laplace', name: 'Laplace transform', lecture: 'Lectures 5 and 12' },
  { id: 'ztrans', name: 'z-transform', lecture: 'Lectures 6 and 13' },
  { id: 'systems', name: 'Systems, LTI and convolution', lecture: 'Lecture 7' },
];

export const topicById = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<TopicId, (typeof TOPICS)[number]>;
