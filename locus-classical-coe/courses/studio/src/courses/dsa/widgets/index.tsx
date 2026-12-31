// The DSA widget registry: names used by "@widget name | arg" in lesson text and by lesson visuals.
import type { ReactNode } from 'react';
import { BSTLab } from './BSTLab';
import { HeapLab } from './HeapLab';
import { TreeTerms, TreeTypes, Traversal } from './TreeWidgets';
import { ArrayOps, LinkedList, StackLab, QueueLab } from './LinearWidgets';
import { GraphLab, HashLab } from './GraphHash';
import { SearchLab, StringLab, SortLab } from './AlgoWidgets';
import { Growth, Bound, Loops, TraceTable } from './Analysis';

export const WIDGETS: Record<string, (arg: string) => ReactNode> = {
  trace: () => <TraceTable />,
  growth: () => <Growth />,
  bound: () => <Bound />,
  loops: () => <Loops />,
  array: () => <ArrayOps />,
  'linked-list': () => <LinkedList />,
  stack: (a) => <StackLab arg={a} />,
  queue: () => <QueueLab />,
  'tree-terms': () => <TreeTerms />,
  'tree-types': () => <TreeTypes />,
  traversal: (a) => <Traversal arg={a} />,
  bst: (a) => <BSTLab arg={a} />,
  heap: (a) => <HeapLab arg={a} />,
  hash: (a) => <HashLab arg={a} />,
  graph: (a) => <GraphLab arg={a} />,
  search: (a) => <SearchLab arg={a} />,
  strings: (a) => <StringLab arg={a} />,
  sort: (a) => <SortLab arg={a} />,
};
