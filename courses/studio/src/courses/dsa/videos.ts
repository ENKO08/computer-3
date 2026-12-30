// "Watch" videos for each lesson. Neso Academy first where it covers the topic; titles and channels
// were checked against YouTube's oEmbed data (noembed.com) on 29 Dec 2026.
import type { Video } from '../../kit/types';

const N = 'Neso Academy';
export const VIDEOS: Record<string, Video[]> = {
  intro: [{ id: 'xLetJpcjHS0', title: 'Introduction to Data Structures', channel: N, why: 'Data versus information, and what a data structure is for.' }],
  analysis: [
    { id: '4nUDZtRX38U', title: 'Introduction to Big O Notation', channel: N, why: 'Why we count steps, using linear search as the example.' },
    { id: 'lRy3RmxjR0k', title: 'Basics of Asymptotic Analysis (Part 5)', channel: N, why: 'Worked examples of finding the Big-O of small programs.' },
  ],
  asymptotic: [{ id: 'Bk5OmiRUjSo', title: 'Asymptotic Notations - Summary', channel: N, why: 'Big-O, Big-Omega and Big-Theta side by side, with their definitions.' }],
  arrays: [{ id: 'b5QR4AmrspU', title: 'Array vs. Single Linked List (In Terms of Representation)', channel: N, why: 'How the same list of numbers sits in memory as an array and as a linked list.' }],
  'linked-lists': [
    { id: 'R9PTBwOzceo', title: 'Introduction to Linked List', channel: N, why: 'Nodes, pointers and the types of linked list.' },
    { id: '0hGxILnKvJk', title: 'Single Linked List (Inserting a Node at a Certain Position)', channel: N, why: 'The insert-at-position case, pointer by pointer, with C code.' },
  ],
  stacks: [
    { id: 'I37kGX-nZEI', title: 'Introduction to Stacks', channel: N, why: 'LIFO, real-life examples and the stack ADT.' },
    { id: '8HeJxuJ8qeY', title: 'Application of Stacks (Infix to Postfix) - Part 5', channel: N, why: 'Evaluating a postfix expression with a stack, token by token.' },
  ],
  queues: [
    { id: 'XuCbpw6Bj1U', title: 'Data structures: Introduction to Queues', channel: 'mycodeschool', why: 'FIFO, the queue ADT and where queues are used.' },
    { id: 'okr-XE8yTO8', title: 'Data structures: Array implementation of Queue', channel: 'mycodeschool', why: 'Why a plain array wastes space, and how the circular array fixes it.' },
  ],
  trees: [{ id: 'lAo9r_asiew', title: 'Binary Trees | Chapter-8 | Data Structures | nesoacademy.org', channel: N, why: 'An overview of binary trees and their terminology.' }],
  traversals: [{ id: 'gm8DUJJhmY4', title: 'Binary tree traversal: Preorder, Inorder, Postorder', channel: 'mycodeschool', why: 'The three depth-first orders traced on one tree, with the recursion explained.' }],
  'bst-1': [{ id: 'pYT9F8_LFTM', title: 'Data structures: Binary Search Tree', channel: 'mycodeschool', why: 'The BST property and why search and insert cost O(log n) on a balanced tree.' }],
  'bst-2': [{ id: 'gcULXE7ViZw', title: 'Delete a node from Binary Search Tree', channel: 'mycodeschool', why: 'All three deletion cases, including the in-order successor, with code.' }],
  'heaps-1': [
    { id: 'NEtwJASLU8Q', title: '7.8 Max Heap Insertion and Deletion | Heap Tree Insertion and Deletion with example| Data Structure', channel: "Jenny's Lectures CS IT", why: 'Max-heap insertion and deletion traced step by step, with the array representation.' },
    { id: 'HqPJF2L5h9U', title: '2.6.3 Heap - Heap Sort - Heapify - Priority Queues', channel: 'Abdul Bari', why: 'Complete trees, the array formulas and heapify-up, clearly drawn.' },
  ],
  'heaps-2': [
    { id: 'HqPJF2L5h9U', title: '2.6.3 Heap - Heap Sort - Heapify - Priority Queues', channel: 'Abdul Bari', why: 'Deletion, heapify and heap sort, and how a heap serves as a priority queue.' },
    { id: '2DmK_H7IdTo', title: 'Heap sort in 4 minutes', channel: 'Michael Sambol', why: 'A quick animated run of heap sort to fix the idea.' },
  ],
  hashing: [
    { id: 'mFY0J5W8Udk', title: 'Hashing Technique - Simplified', channel: 'Abdul Bari', why: 'Hash functions, chaining, linear and quadratic probing and double hashing in one lecture.' },
    { id: 'j612Fj-mgCY', title: 'L-6.2: Collision Resolution Techniques in Hashing | What are the collision resolution techniques?', channel: 'Gate Smashers', why: 'A short overview of open addressing versus chaining.' },
  ],
  graphs: [
    { id: 'pcKY4hjDrxk', title: '5.1 Graph Traversals - BFS & DFS -Breadth First Search and Depth First Search', channel: 'Abdul Bari', why: 'BFS with a queue and DFS with a stack, traced on the same graph.' },
    { id: 'HZ5YTanv5QE', title: 'Breadth-first search in 4 minutes', channel: 'Michael Sambol', why: 'An animated BFS to watch after tracing it yourself.' },
  ],
  searching: [{ id: 'fDKIpRe8GW4', title: 'Binary search in 4 minutes', channel: 'Michael Sambol', why: 'low, mid and high in motion, with the code.' }],
  strings: [
    { id: 'qQ8vS2btsxI', title: '9.2 Rabin-Karp String Matching Algorithm', channel: 'Abdul Bari', why: 'Rolling hashes and spurious hits, worked by hand.' },
    { id: 'zIjfhVPRZCg', title: 'Data Structures: Tries', channel: 'HackerRank', why: 'How a trie stores words and answers prefix queries.' },
  ],
  'sorting-1': [
    { id: 'xli_FI7CuzA', title: 'Bubble sort in 2 minutes', channel: 'Michael Sambol', why: 'Neighbours swapping until a pass makes no swap.' },
    { id: 'JU767SDMDvA', title: 'Insertion sort in 2 minutes', channel: 'Michael Sambol', why: 'The sorted hand growing one card at a time.' },
  ],
  'sorting-2': [
    { id: '4VqmGXwpLqc', title: 'Merge sort in 3 minutes', channel: 'Michael Sambol', why: 'Split to single elements, then merge back up.' },
    { id: 'Hoixgm4-P4M', title: 'Quick sort in 4 minutes', channel: 'Michael Sambol', why: 'Partitioning around a pivot, animated.' },
    { id: '7h1s2SojIRw', title: '2.8.1  QuickSort Algorithm', channel: 'Abdul Bari', why: 'A full partition traced by hand, and the O(n²) worst case explained.' },
  ],
};
