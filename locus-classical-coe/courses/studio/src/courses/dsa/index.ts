import type { CourseDef } from '../../kit/types';
import { PART1 } from './lessons/part1';
import { PART2 } from './lessons/part2';
import { PART3 } from './lessons/part3';
import { PART3B } from './lessons/part3b';
import { PART4 } from './lessons/part4';
import { TOPICS, PROBLEMS } from './lab/problems';
import { VIDEOS } from './videos';
import { WIDGETS } from './widgets';
import { DsaHero } from './widgets/Hero';
import { createElement } from 'react';

export const DSA: CourseDef = {
  key: 'coe363',
  code: 'COE 363',
  name: 'Data Structures & Algorithms',
  short: 'DSA',
  accent: '#FF9B4A',
  accentRgb: '255 155 74',
  storageKey: 'calm-coe363-progress-v1',
  tagline: ['Watch the data move.', 'Then predict it.'],
  intro: 'Interactive lessons for COE 363: from Big-O and linked lists to binary search trees, heaps, hashing and sorting. Every structure is animated one step at a time, beside its code and pseudocode, with exam-style worked questions.',
  follows: 'Dr. (Mrs) Theresa-Samuelle Adjaidoo’s COE 363 slides',
  parts: [
    { n: 1, title: 'Foundations', blurb: 'What data structures and ADTs are, how to write pseudocode, and how to measure an algorithm with Big-O, Omega and Theta.' },
    { n: 2, title: 'Linear structures', blurb: 'Arrays, linked lists, stacks and queues: what each operation costs and when to use which.' },
    { n: 3, title: 'Trees, BSTs and heaps', blurb: 'Tree vocabulary and traversals, then the two structures the exam leans on hardest: binary search trees and heaps, traced step by step.' },
    { n: 4, title: 'Hashing and graphs', blurb: 'Hash functions and collision handling, dictionaries, and graphs with their representations and traversals.' },
    { n: 5, title: 'Searching and sorting', blurb: 'Linear and binary search, string matching and tries, and the sorting algorithms from bubble sort to quick sort.' },
  ],
  lessons: [...PART1, ...PART2, ...PART3, ...PART3B, ...PART4],
  topics: TOPICS,
  problems: PROBLEMS,
  videos: VIDEOS,
  preferredChannel: 'Neso Academy',
  widgets: WIDGETS,
  hero: () => createElement(DsaHero),
  heroCaption: 'Patients arrive in a random order of ID; the tree keeps them searchable, and reading it in-order lists them sorted.',
  features: [
    { t: 'Step through every algorithm', d: 'Insertions, deletions, heapify, probing, partitioning: each step is drawn and explained, with the matching line of Python or pseudocode lit up.' },
    { t: 'Built on your slides', d: 'Lessons follow the COE 363 slides topic by topic and reuse their examples — then go further with real-world datasets and exam-style questions.' },
    { t: 'Practise until it sticks', d: 'Quick questions after every lesson, a Mastery Lab of traces and calculations with step-by-step solutions, and Neso Academy videos for each topic.' },
  ],
  examNote: 'COE 363 questions usually ask you to **trace** a structure by hand — insert keys into a BST or heap, delete, traverse, hash with collisions, or sort a short array pass by pass — and to state and justify a Big-O. Practise drawing every intermediate state neatly.',
};
