import type { Lesson } from '../../../kit/types';

export const PART3B: Lesson[] = [
  {
    id: 'heaps-1',
    part: 3,
    nav: 'Heaps I: the heap property and insertion',
    title: 'Heaps I: the heap property, the array, and insertion',
    short: 'A complete tree where every parent beats its children — stored in a plain array — and heapify-up.',
    source: 'BSTs & Heaps · Heaps; Steps to insert data into a heap',
    minutes: 22,
    prereq: ['trees', 'queues'],
    plain: 'A heap is a tree with a simple rule: **every parent is bigger than its children** (a max-heap) — or smaller, for a min-heap. So the biggest item is always at the top, ready to take. To add an item you put it in the next free spot at the bottom and let it "bubble up", swapping with its parent while it beats it.',
    body: String.raw`
## Two rules

A **binary heap** is a binary tree with two properties:

1. **The heap property.** Every node's key is $\ge$ its children's keys (**max-heap**) — or $\le$ them (**min-heap**).
2. **The shape property.** The tree is **complete**: every level is full except possibly the last, which fills from the left. (The notes phrase it as: all leaves are on level $h$ or $h-1$.)

Both are needed. The heap property puts the most urgent item at the root; the shape property keeps the tree short — height $\lfloor\log_2 n\rfloor$ — and lets it live in an array with no gaps.

:::warn A heap is not a sorted tree
In a BST, left < node < right. In a heap, **siblings are in no particular order** and there is nothing like "everything on the left is smaller". The only guarantees are vertical: each parent beats its children, so every path from the root down is sorted, and the root is the maximum (or minimum). The notes' "not a heap" picture breaks the rule because a child (11) is greater than its parent (2) in what claims to be a min-heap.
:::

## The array is the heap

Number the nodes level by level, left to right, starting at 0. Because the tree is complete, these numbers fill an array with no holes, and the family relations become arithmetic:

$$\text{left}(i) = 2i + 1, \qquad \text{right}(i) = 2i + 2, \qquad \text{parent}(i) = \left\lfloor \tfrac{i-1}{2} \right\rfloor$$

No pointers are stored at all. The max-heap \`[44, 42, 35, 33, 31, 19, 27, 10, 26, 14]\` has 44 at the root, its children at indices 1 and 2 (42 and 35), 42's children at 3 and 4 (33 and 31), and so on. The last internal node is at index $\lfloor n/2 \rfloor - 1$; everything after it is a leaf.

:::try Read a heap from an array
In \`[44, 42, 35, 33, 31, 19, 27, 10, 26, 14]\`, who is the parent of 26 (index 8)? $\lfloor 7/2 \rfloor = 3$ → **33**. Who are 35's children (index 2)? Indices 5 and 6 → **19 and 27**.
:::

## Insertion: add at the bottom, bubble up

1. **Put the new key in the next free spot** — index $n$, the leftmost gap on the last level. The tree stays complete.
2. **Heapify up** (bubble up, sift up): compare the key with its parent. If it is in the wrong order (bigger than its parent in a max-heap, smaller in a min-heap), swap them. Repeat from its new position until the order is right or it reaches the root.

\`\`\`python
def insert(heap, key):                 # max-heap in a Python list
    heap.append(key)                   # next free spot keeps it complete
    i = len(heap) - 1
    while i > 0:
        p = (i - 1) // 2
        if heap[i] > heap[p]:          # use < for a min-heap
            heap[i], heap[p] = heap[p], heap[i]
            i = p                      # keep bubbling up
        else:
            break                      # order restored
\`\`\`

\`\`\`pseudo
PROCEDURE HeapifyUp(H, i)
    WHILE i > 0 AND H[i] > H[parent(i)] DO
        SWAP H[i], H[parent(i)]
        SET i ← parent(i)
    END WHILE
END PROCEDURE
\`\`\`

A key can rise at most from the bottom to the root — $\lfloor\log_2 n\rfloor$ swaps — so insertion is **$O(\log n)$**.

## Example: emergency-room triage

An emergency department scores incoming patients by severity (higher = more urgent) and keeps the scores in a **max-heap**, so the most urgent case is always at the root. Patients arrive with scores **35, 33, 42, 10, 14, 19, 27, 44, 26, 31**. Watch them go in one at a time — the lab starts at the finished heap, so press *First step* and *Play*:

@widget heap | er:max

| insert | array after insertion and heapify-up | swaps |
|---|---|---|
| 35 | 35 | 0 |
| 33 | 35, 33 | 0 |
| 42 | **42**, 33, **35** | 1 (42 beats its parent 35) |
| 10 | 42, 33, 35, 10 | 0 |
| 14 | 42, 33, 35, 10, 14 | 0 |
| 19 | 42, 33, 35, 10, 14, 19 | 0 |
| 27 | 42, 33, 35, 10, 14, 19, 27 | 0 |
| 44 | **44**, **42**, 35, **33**, 14, 19, 27, **10** | 3 (past 10, 33 and 42 to the root) |
| 26 | 44, 42, 35, 33, 14, 19, 27, 10, 26 | 0 |
| 31 | 44, 42, 35, 33, **31**, 19, 27, 10, 26, **14** | 1 (31 beats 14) |

Five swaps in total. The final max-heap is **[44, 42, 35, 33, 31, 19, 27, 10, 26, 14]**: the most urgent patient, score 44, is at the root.

:::key What the heap guarantees — and what it doesn't
The root is the maximum. Each path down is decreasing: 44 → 42 → 33 → 10. But 42 and 35 are siblings in no particular order, and the array is **not** sorted (26 comes after 10). A heap keeps just enough order to find the top in $O(1)$ and repair itself in $O(\log n)$.
:::

## Min-heaps

Flip every comparison and the **smallest** key rises to the root — useful when "most urgent" means "earliest deadline" or "shortest job". The same ten scores inserted into a min-heap give **[10, 14, 19, 26, 31, 42, 27, 44, 35, 33]** (7 swaps). Switch the lab to *Min-heap* and compare.
`,
    visual: { widget: 'heap', arg: 'er:max', title: 'Heap lab: triage scores', blurb: 'Ten patients’ severity scores going into a max-heap one at a time — the tree and its array stay in step. Switch to a min-heap, insert your own key, and watch it bubble up.' },
    worked: String.raw`
:::example Exam-style question
A print server keeps waiting jobs in a **min-heap** keyed by size in pages, so the shortest job prints next. Jobs arrive with sizes **35, 33, 42, 10, 14, 19, 27, 44, 26, 31**.

**(a)** Insert them one at a time into an empty min-heap. Give the array after each insertion that causes a swap.
**(b)** Draw the final heap as a tree.
**(c)** Using the array formulas, give the parent of the job at index 8 and the children of the job at index 2.
**(d)** A new job of 12 pages arrives. Insert it, showing every comparison.
**(e)** What is the height of the heap after (d), and what is the most swaps any single insertion could have needed?
:::

:::solution (a) Insertions that swap
| insert | array afterwards | swaps |
|---|---|---|
| 33 | 33, 35 | 1 |
| 10 | 10, 33, 42, 35 | 2 (past 35 and 33) |
| 14 | 10, 14, 42, 35, 33 | 1 (past 33) |
| 19 | 10, 14, 19, 35, 33, 42 | 1 (past 42) |
| 26 | 10, 14, 19, 26, 33, 42, 27, 44, 35 | 1 (past 35) |
| 31 | 10, 14, 19, 26, 31, 42, 27, 44, 35, 33 | 1 (past 33) |

The other insertions (35, 42, 27, 44) needed no swap. Final array: **[10, 14, 19, 26, 31, 42, 27, 44, 35, 33]**, 7 swaps in all.
:::

:::solution (b) The tree
\`\`\`text
                 10
             /        \
           14          19
          /  \        /  \
        26    31    42    27
       /  \   /
     44   35 33
\`\`\`
:::

:::solution (c) Index arithmetic
Parent of index 8: $\lfloor (8-1)/2 \rfloor = 3$ → **26** (and 35 ≥ 26 ✓). Children of index 2: indices 5 and 6 → **42 and 27**.
:::

:::solution (d) Insert 12
1. Put 12 at index 10, the next free spot; its parent is index 4 (31).
2. 12 < 31 → swap: 12 moves to index 4. Parent is now index 1 (14).
3. 12 < 14 → swap: 12 moves to index 1. Parent is index 0 (10).
4. 12 > 10 → stop.

Result: **[10, 12, 19, 26, 14, 42, 27, 44, 35, 33, 31]**.
:::

:::solution (e) Height and worst case
11 nodes: height $\lfloor \log_2 11 \rfloor = 3$. An insertion can swap at most once per level above the new leaf, so at most **3 swaps** — that is the $O(\log n)$.
:::
`,
    quiz: [
      { q: 'Which array is a valid max-heap?', o: ['[9, 7, 8, 6, 5, 3]', '[9, 7, 8, 8, 5, 3]', '[3, 5, 6, 7, 8, 9]', '[9, 5, 8, 6, 7, 3]'], a: 0, w: 'Check each parent: 9 ≥ 7, 8; 7 ≥ 6, 5; 8 ≥ 3. In the second, index 3 (8) beats its parent 7; the fourth has 6 and 7 under 5.' },
      { q: 'In a heap stored in an array, the children of index 4 are at…', o: ['5 and 6', '8 and 9', '9 and 10', '3 and 5'], a: 2, w: '2·4 + 1 = 9 and 2·4 + 2 = 10.' },
      { q: 'Inserting into a heap, the new key is first placed…', o: ['at the root', 'in the next free spot on the last level', 'next to its parent in sorted order', 'wherever a search for it ends'], a: 1, w: 'That keeps the tree complete; heapify-up then fixes the order.' },
      { q: 'Inserting into a heap of n keys costs…', o: ['$O(1)$', '$O(\\log n)$', '$O(n)$', '$O(n\\log n)$'], a: 1, w: 'At most one swap per level, and a complete tree has about log₂n levels.' },
      { q: 'Which statement is true of every max-heap?', o: ['The array is sorted in descending order', 'The left child is always larger than the right', 'The largest key is at index 0', 'The smallest key is at the last index'], a: 2, w: 'Only the root is guaranteed: the maximum. The smallest can be any leaf.' },
    ],
    exam: String.raw`
- Show the array **and** the tree after each insertion, and mark every swap — examiners follow the swaps.
- Bubble up only while the order is broken; stop at the first parent that is in the right order.
- State which kind of heap you are building. A min-heap answer to a max-heap question scores nothing.
- Use the index formulas to check your tree drawing: parent(i) = ⌊(i−1)/2⌋.
`,
    practice: 'heaps',
  },
  {
    id: 'heaps-2',
    part: 3,
    nav: 'Heaps II: delete, heapify, heap sort',
    title: 'Heaps II: deletion, building a heap, heap sort and priority queues',
    short: 'Delete the root and sift down, build a heap in O(n), sort with it, and use heapq as a priority queue.',
    source: 'BSTs & Heaps · Steps to delete from a heap; Binary heaps; Priority queue code',
    minutes: 26,
    prereq: ['heaps-1'],
    plain: 'To take the top item out of a heap, move the last item into the empty top spot and let it **sink**: swap it with its bigger child (or smaller, in a min-heap) until it is bigger than both children again. Doing that over and over takes items out in order — which is a whole sorting algorithm, heap sort.',
    body: String.raw`
## Deleting the root

The root holds the item a heap exists to hand out: the maximum in a max-heap. To remove it:

1. **Take the root** out.
2. **Move the last element into the root.** The tree is complete again, but the new root is probably too small.
3. **Heapify down** (sink, sift down): compare it with its children; if a child beats it, swap with the **better** child — the **larger** one in a max-heap, the **smaller** in a min-heap. Repeat until both children are in order, or it reaches a leaf.

:::derive Why always the larger child?
Suppose 14 sits above children 42 and 35. Swap 14 with 35 and 35 becomes the parent of 42 — broken again. Swap with 42 and 42 is the parent of 35 and 14: correct. Only the larger child can sit above its sibling.
:::

\`\`\`python
def delete_max(heap):
    top = heap[0]
    last = heap.pop()                 # take the last element off
    if heap:
        heap[0] = last                # move it into the root
        i, n = 0, len(heap)
        while True:                   # heapify down
            l, r, best = 2*i + 1, 2*i + 2, i
            if l < n and heap[l] > heap[best]: best = l
            if r < n and heap[r] > heap[best]: best = r
            if best == i:
                break
            heap[i], heap[best] = heap[best], heap[i]
            i = best
    return top
\`\`\`

Like insertion, at most one swap per level: **$O(\log n)$**.

:::example The triage heap again
From **[44, 42, 35, 33, 31, 19, 27, 10, 26, 14]**, treat the most urgent patient:
1. Remove 44; move the last element, 14, to the root: [14, 42, 35, 33, 31, 19, 27, 10, 26].
2. 14's children are 42 and 35 → swap with **42**: [42, 14, 35, 33, 31, …].
3. 14's children are now 33 and 31 → swap with **33**: [42, 33, 35, 14, 31, 19, 27, 10, 26].
4. 14's children are 10 and 26 → swap with **26**: [42, 33, 35, 26, 31, 19, 27, 10, 14]. 14 is a leaf: done.
:::

### Deleting any element

The notes also delete an element in the middle. Replace it with the last element, then repair: if the moved key beats its new parent, heapify **up**; otherwise heapify **down**. Deleting 33 (index 3) from the triage heap: 14 moves in, is smaller than its children's larger one (26), so it sinks one level → [44, 42, 35, 26, 31, 19, 27, 10, 14].

## Building a heap from a whole dataset

There are two ways to turn an unordered array into a heap.

**Repeated insertion** — insert the keys one by one, as in the last lesson. Each insertion is $O(\log n)$, so building costs $O(n\log n)$.

**Bottom-up heapify** (Floyd's method) — treat the array as a complete tree as it stands. Every leaf is already a one-node heap. Starting from the **last internal node**, index $\lfloor n/2 \rfloor - 1$, and moving back to the root, **heapify down** each node. When you reach the root, the whole array is a heap.

\`\`\`python
def build_max_heap(A):
    n = len(A)
    for i in range(n // 2 - 1, -1, -1):   # last internal node down to the root
        sift_down(A, i, n)
\`\`\`

Most nodes are near the bottom and sink only a level or two, so the total work adds up to just **$O(n)$** — faster than inserting one by one.

@widget heap | er:max:heapify

:::example Bottom-up on the triage scores
Start: **[35, 33, 42, 10, 14, 19, 27, 44, 26, 31]**, $n = 10$, so begin at index 4.
| heapify index | what happens | array afterwards |
|---|---|---|
| 4 (14) | child 31 is larger → swap | 35, 33, 42, 10, **31**, 19, 27, 44, 26, **14** |
| 3 (10) | children 44, 26 → swap with 44 | 35, 33, 42, **44**, 31, 19, 27, **10**, 26, 14 |
| 2 (42) | children 19, 27 → no swap | unchanged |
| 1 (33) | children 44, 31 → swap with 44; then 33's children 10, 26 → stop | 35, **44**, 42, **33**, 31, 19, 27, 10, 26, 14 |
| 0 (35) | children 44, 42 → swap with 44; then 35's children 33, 31 → stop | **44**, **35**, 42, 33, 31, 19, 27, 10, 26, 14 |

Result **[44, 35, 42, 33, 31, 19, 27, 10, 26, 14]** with 4 swaps — a different, equally valid max-heap from the one repeated insertion gave ([44, 42, 35, …], 5 swaps).
:::

:::key More than one right answer
A set of keys can form many valid heaps. Two correct methods can give different arrays — so in an exam, follow the method the question names, and check the heap property at every parent.
:::

## Heap sort

1. Build a max-heap from the array ($O(n)$).
2. Swap the root (the maximum) with the **last** element of the heap; the maximum is now in its final place at the end.
3. Shrink the heap by one and heapify the new root down.
4. Repeat until one element is left.

Each of the $n$ extractions costs $O(\log n)$, so heap sort is **$O(n\log n)$** in every case, and it sorts **in place** — no extra array. Try *Heap sort the dataset* in the lab: green cells are the sorted part growing from the right.

## Heaps as priority queues

A priority queue (from the Queues lesson) is almost always a binary heap: insert is heapify-up and delete-max is heapify-down, both $O(\log n)$. Python's \`heapq\` module is a **min-heap** on a plain list; the notes' class gets max-priority behaviour by storing **negated** priorities:

\`\`\`python
import heapq

class PriorityQueue:
    def __init__(self):
        self.heap = []
    def insert(self, item, priority):
        heapq.heappush(self.heap, (-priority, item))   # negate: biggest priority = smallest key
    def remove(self):
        return heapq.heappop(self.heap)[1]             # highest priority first
    def peek(self):
        return self.heap[0][1] if self.heap else None
\`\`\`

:::try The assignment: top-K elements
Build a max-heap from the data and delete the root $K$ times: those $K$ roots are the $K$ largest, in order. Cost: $O(n + K\log n)$. Or keep a **min-heap of size K** while scanning — whenever a new value beats the heap's smallest, replace it — for $O(n\log K)$ and only $K$ items of memory.
:::
`,
    visual: { widget: 'heap', arg: 'er:max:heapify', title: 'Build bottom-up, delete, sort', blurb: 'The triage scores turned into a max-heap by bottom-up heapify. Then delete the root, delete any index, insert a key, or run heap sort — with before-and-after arrays for every operation.' },
    worked: String.raw`
:::example Exam-style question
The scores **35, 33, 42, 10, 14, 19, 27, 44, 26, 31** are stored in an array.

**(a)** Build a max-heap **by inserting** the keys one at a time. Give the final array.
**(b)** Build a max-heap from the same array **bottom-up**. Give the final array. Are (a) and (b) the same?
**(c)** Starting from your heap in (a), delete the maximum **twice**, showing each heapify-down.
**(d)** Starting again from (a), insert 50. Show the swaps.
**(e)** Heap sort the shorter array [35, 33, 42, 10, 14, 19, 27]. Give the array after the heap is built and after each extraction.
:::

:::solution (a) By insertion
See the table in the previous lesson: **[44, 42, 35, 33, 31, 19, 27, 10, 26, 14]**, 5 swaps.
:::

:::solution (b) Bottom-up
Heapify indices 4, 3, 2, 1, 0 in turn (the table above): **[44, 35, 42, 33, 31, 19, 27, 10, 26, 14]**, 4 swaps. Not the same array — both are valid max-heaps. Bottom-up used fewer swaps, as its $O(n)$ bound suggests.
:::

:::solution (c) Two deletions
**First (removes 44):** 14 → root; swap with 42 (larger of 42, 35); swap with 33 (larger of 33, 31); swap with 26 (larger of 10, 26).
Array: **[42, 33, 35, 26, 31, 19, 27, 10, 14]**.

**Second (removes 42):** the last element, 14, goes to the root; swap with 35 (larger of 33, 35); then 14's children are 19 and 27 → swap with 27; 14 is now a leaf.
Array: **[35, 33, 27, 26, 31, 19, 14, 10]**.
:::

:::solution (d) Insert 50
Place 50 at index 10 (parent index 4, 31). 50 > 31 → swap; 50 > 42 (index 1) → swap; 50 > 44 (index 0) → swap; it is the root.
Array: **[50, 44, 35, 33, 42, 19, 27, 10, 26, 14, 31]** — 3 swaps, one per level.
:::

:::solution (e) Heap sort
Built max-heap: **[42, 33, 35, 10, 14, 19, 27]**. Then each extraction swaps the root to the end of the heap part and sifts down:

| extraction | array (sorted part in bold) |
|---|---|
| 42 | 35, 33, 27, 10, 14, 19, **42** |
| 35 | 33, 19, 27, 10, 14, **35, 42** |
| 33 | 27, 19, 14, 10, **33, 35, 42** |
| 27 | 19, 10, 14, **27, 33, 35, 42** |
| 19 | 14, 10, **19, 27, 33, 35, 42** |
| 14 | 10, **14, 19, 27, 33, 35, 42** |

Sorted: **[10, 14, 19, 27, 33, 35, 42]**.
:::
`,
    quiz: [
      { q: 'After removing the root of a heap, which element moves into the root?', o: ['the larger child', 'the last element in the array', 'the smallest leaf', 'the in-order successor'], a: 1, w: 'That keeps the tree complete; heapify-down then restores the order.' },
      { q: 'In a max-heap, a sinking key with children 20 and 25 swaps with…', o: ['20', '25', 'neither', 'whichever is on the left'], a: 1, w: 'Always the larger child, so it can sit above its sibling.' },
      { q: 'Bottom-up heapify on an array of 15 elements starts at index…', o: ['0', '6', '7', '14'], a: 1, w: '⌊15/2⌋ − 1 = 6, the last internal node.' },
      { q: 'Building a heap bottom-up costs…', o: ['$O(\\log n)$', '$O(n)$', '$O(n\\log n)$', '$O(n^2)$'], a: 1, w: 'Most nodes sink only a level or two; the total is linear.' },
      { q: 'Python’s heapq is a min-heap. The notes push (−priority, item) because…', o: ['negative numbers sort faster', 'it makes the highest priority the smallest key, so it comes out first', 'heapq needs negative keys', 'it avoids collisions'], a: 1, w: 'Negating turns the min-heap into max-priority behaviour.' },
    ],
    exam: String.raw`
- Deletion: "last element to the root, then sink, swapping with the larger child (max-heap)". Show the array after each swap.
- Building: if the question says "heapify" or "build-heap", use bottom-up from index ⌊n/2⌋ − 1; if it says "insert the keys", insert one by one. They can give different answers.
- Heap sort sorts ascending with a **max**-heap. Show the array after each extraction with the sorted tail marked.
- Complexities to quote: insert and delete $O(\log n)$, peek $O(1)$, build $O(n)$, heap sort $O(n\log n)$.
`,
    practice: 'heaps',
  },
];
