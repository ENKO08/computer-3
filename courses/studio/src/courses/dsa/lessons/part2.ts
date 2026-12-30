import type { Lesson } from '../../../kit/types';

export const PART2: Lesson[] = [
  {
    id: 'arrays',
    part: 2,
    nav: 'Arrays',
    title: 'Arrays: constant-time access, costly shifting',
    short: 'Why A[i] is instant, why inserting near the front is O(n), and when an array is the right choice.',
    source: 'Arrays & Linked Lists',
    minutes: 12,
    prereq: ['asymptotic'],
    plain: 'An array is a row of numbered boxes, all the same size, side by side in memory. Because they are side by side, the computer can jump straight to box $i$ with one sum. But to squeeze a new item into the middle, everything after it has to shuffle along one box — and that takes time.',
    body: String.raw`
## What an array is

An **array** is a collection of elements of the **same type**, stored in **consecutive** memory locations and numbered from 0. In C and Java a plain array has a **fixed size**, chosen when it is created; it cannot grow while the program runs.

\`\`\`c
int marks[10];          /* room for 10 integers: marks[0] … marks[9] */
\`\`\`

## Why access is O(1)

Because the elements are side by side and all the same size, the address of element $i$ is a single calculation:

$$\text{address}(A[i]) = \text{base} + i \times \text{size of one element}$$

If \`marks\` starts at address 1000 and an \`int\` takes 4 bytes, \`marks[7]\` is at $1000 + 7\times4 = 1028$. One multiply and one add, whether $i$ is 7 or 7 million: **constant time, O(1)**. This is the array's superpower.

## The array ADT and its costs

| Operation | What it does | Cost |
|---|---|---|
| \`FindKth(k)\` | read the element at index $k$ | $O(1)$ |
| \`Insert(x, k)\` replacing | overwrite position $k$ | $O(1)$ |
| \`Insert(x, k)\` keeping the rest | shift positions $k \dots n-1$ right, then write | $O(n)$ |
| \`Delete(k)\` leaving a gap | mark position $k$ empty | $O(1)$ |
| \`Delete(k)\` closing the gap | shift positions $k+1 \dots n-1$ left | $O(n)$ |
| \`Find(x)\`, unsorted | check one by one | $O(n)$ |
| \`Find(x)\`, sorted | binary search | $O(\log n)$ |
| \`PrintList()\` | visit every element | $O(n)$ |

:::warn Shift from the right
To insert at index $k$, move the **last** element first: $A[n] \leftarrow A[n-1]$, then $A[n-1] \leftarrow A[n-2]$, down to $A[k+1] \leftarrow A[k]$. Shifting left to right overwrites values before you have moved them.
:::

@widget array

## Strengths and weaknesses

**Strengths:** simple; instant access by index; no extra memory per element; elements sit together, which modern caches love.

**Weaknesses:** the size is fixed, so you either waste unused slots or run out of room; inserting or deleting anywhere but the end means shifting up to $n$ elements.

:::key When to choose an array
When you know (roughly) how many items there will be and you mostly **read by position**. If items arrive and leave all the time, especially in the middle, a linked list may suit better — next lesson.
:::
`,
    visual: { widget: 'array', title: 'Insert, delete and access', blurb: 'An array of capacity 10 holding the notes’ seven integers. Insert near the front and count the shifts; then access any index and see the one-line address calculation.' },
    worked: String.raw`
:::example Question
An array \`A\` of capacity 8 holds \`[14, 3, 22, 9, 17]\` in indices 0–4. It starts at address 2000 and each element takes 4 bytes.

**(a)** Give the address of \`A[3]\`.
**(b)** Insert 30 at index 1, keeping the order of the others. Show the array after each shift and count the moves.
**(c)** Then delete the element at index 3, closing the gap. Show the result.
**(d)** What is the worst-case number of shifts for an insertion into an array of $n$ elements, and when does it happen?
:::

:::solution (a) Address
$2000 + 3 \times 4 = $ **2012**.
:::

:::solution (b) Insert 30 at index 1
Shift from the right end:
| step | array |
|---|---|
| start | 14, 3, 22, 9, 17, _, _, _ |
| A[5] ← A[4] | 14, 3, 22, 9, 17, 17, _, _ |
| A[4] ← A[3] | 14, 3, 22, 9, 9, 17, _, _ |
| A[3] ← A[2] | 14, 3, 22, 22, 9, 17, _, _ |
| A[2] ← A[1] | 14, 3, 3, 22, 9, 17, _, _ |
| A[1] ← 30 | **14, 30, 3, 22, 9, 17**, _, _ |

4 shifts and 1 write.
:::

:::solution (c) Delete index 3
\`A[3]\` holds 22. Shift left: A[3] ← A[4] (9), A[4] ← A[5] (17), then clear A[5]. Result: **14, 30, 3, 9, 17**. 2 shifts.
:::

:::solution (d) Worst case
Inserting at index 0 moves all $n$ elements: $n$ shifts, $O(n)$. Inserting at the end needs none: $O(1)$.
:::
`,
    quiz: [
      { q: 'An `int` array starts at address 500 and each `int` is 4 bytes. Where is `A[10]`?', o: ['510', '540', '504', '5000'], a: 1, w: '500 + 10 × 4 = 540.' },
      { q: 'Why is reading `A[i]` O(1)?', o: ['Arrays are always small', 'The address is base + i × size, one calculation for any i', 'The computer caches every element', 'Because i is an integer'], a: 1, w: 'Contiguous, equal-sized elements make the address a formula.' },
      { q: 'Inserting into the middle of an array of n elements, keeping the order, costs…', o: ['$O(1)$', '$O(\\log n)$', '$O(n)$', '$O(n^2)$'], a: 2, w: 'Up to n elements have to shift one place.' },
      { q: 'When inserting at index k, why shift from the right end?', o: ['It is faster', 'Shifting from the left would overwrite elements before they are moved', 'Arrays can only be read backwards', 'To keep the array sorted'], a: 1, w: 'Copy A[n−1] into A[n] first, so nothing is lost.' },
      { q: 'Which is a disadvantage of a static array?', o: ['Slow access by index', 'Extra memory for pointers', 'Its size cannot change at run time', 'It cannot hold integers'], a: 2, w: 'The size is fixed when it is created.' },
    ],
    exam: String.raw`
- Show every shift when asked to insert or delete "keeping the order" — and say how many moves were needed.
- State both cases: replacing or deleting without shifting is $O(1)$; with shifting it is $O(n)$.
- Address questions: base $+\ i\times$ size. Watch whether the question's indices start at 0 or 1.
`,
    practice: 'lists',
  },
  {
    id: 'linked-lists',
    part: 2,
    nav: 'Linked lists',
    title: 'Linked lists: singly, doubly and circular',
    short: 'Nodes joined by pointers: insert and delete by changing links, but no jumping to position i.',
    source: 'Arrays & Linked Lists',
    minutes: 18,
    prereq: ['arrays'],
    plain: 'A linked list is a chain of little boxes. Each box holds a value and an arrow to the next box; the last arrow points to nothing (null). To add a box you just redraw one or two arrows — nothing has to shift. But to reach the 50th box you must follow 49 arrows: there is no jumping straight there.',
    body: String.raw`
## Nodes and pointers

A **linked list** is a dynamic structure: each element is a **node** holding the data and a pointer (\`next\`) to the following node. The list is reached through a \`head\` pointer, and the last node's \`next\` is \`null\`. Memory is allocated one node at a time, so the list grows and shrinks while the program runs — until memory runs out.

\`\`\`python
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

node1, node2, node3, node4 = Node(4), Node(7), Node(2), Node(9)
node1.next = node2          # 4 → 7
node2.next = node3          # 7 → 2
node3.next = node4          # 2 → 9 → None
head = node1
\`\`\`

In C you would use a \`struct\` with a pointer; in C++ or Python, a class.

## Traversing

Start at \`head\`, process the node, follow \`next\`, and stop at \`null\`. Visiting $n$ nodes is $O(n)$ — and there is no shortcut, because node $i$'s address is only known from node $i-1$.

## Inserting: three cases

1. **At the beginning.** Point the new node's \`next\` at the current head; move \`head\` to the new node. Two pointer changes: $O(1)$.
2. **At the end.** Walk to the last node; set its \`next\` to the new node, whose \`next\` is \`null\`. The walk makes it $O(n)$ — unless you keep a \`tail\` pointer, which makes it $O(1)$.
3. **At position $p$.** Walk $p-1$ nodes; set the new node's \`next\` to the node now at position $p$; then set node $p-1$'s \`next\` to the new node.

:::warn Order matters
In case 3, link the new node to its successor **before** redirecting the predecessor. Do it the other way and the rest of the list is lost — nothing points to it any more.
:::

## Deleting: three cases

1. **The first node.** Keep a temporary pointer to it, move \`head\` to \`head.next\`, dispose of the old node. $O(1)$.
2. **The last node.** Walk with two pointers — \`prev\` one step behind \`cur\` — until \`cur\` is the tail. Set \`prev.next = null\` and dispose of the tail. $O(n)$, because only the node *before* the tail can be updated, and finding it needs a walk.
3. **The node at position $p$.** Walk with \`prev\` and \`cur\`; when \`cur\` is at $p$, set \`prev.next = cur.next\` and dispose of \`cur\`.

@widget linked-list

## Doubly and circular lists

A **doubly linked list** gives each node a second pointer, \`prev\`, to its predecessor. You can walk both ways and delete a node given only a pointer to it — at the cost of one extra pointer per node.

A **circular linked list** has no end: the last node points back to the first. Useful for round-robin turns (players in a game, processes sharing a CPU). Traversal must stop when it returns to the start, or it runs forever.

## Arrays versus linked lists

| | Array | Linked list |
|---|---|---|
| Size | fixed (resizing means copying) | grows and shrinks as needed |
| Memory per element | just the data | data + a pointer (or two) |
| Access element $i$ | $O(1)$ | $O(n)$ — follow the chain |
| Insert/delete at the head | $O(n)$ (shift everything) | $O(1)$ |
| Insert/delete in the middle | $O(n)$ shifting | $O(1)$ relinking, once you are there (finding the spot is $O(n)$) |
| Search | $O(n)$, or $O(\log n)$ if sorted | $O(n)$ even if sorted |

:::key Rule of thumb
Known size and lots of reading by position → **array**. Unknown size and frequent insertion or deletion → **linked list**. Linked lists are poor at random access, inserting at arbitrary positions found by index, and searching.
:::
`,
    visual: { widget: 'linked-list', title: 'Pointers in action', blurb: 'Insert and delete at the head, the end or position p, and watch which pointers change. Switch to doubly or circular to see the extra links.' },
    worked: String.raw`
:::example Question
A singly linked list holds \`head → 4 → 7 → 2 → 9 → null\`.

**(a)** Insert 5 at position 2 (positions counted from 0). List the pointer changes in order and draw the result.
**(b)** Delete the last node. Which node must you find, and why does that make it O(n)?
**(c)** Write a Python function that counts the nodes.
**(d)** The assignment asks to find the *middle* element in one traversal. Explain how.
:::

:::solution (a) Insert 5 at position 2
1. Walk to position 1 (the node holding 7) — call it \`prev\`.
2. Create the node 5 and set \`new.next = prev.next\` (the node holding 2).
3. Set \`prev.next = new\`.
Result: \`head → 4 → 7 → 5 → 2 → 9 → null\`.
:::

:::solution (b) Delete the last node
You must find the **second-last** node (holding 2), because it is the one whose \`next\` has to become \`null\`. A singly linked list has no backward pointers, so reaching it means walking from the head: $n-1$ steps, $O(n)$. Result: \`head → 4 → 7 → 5 → 2 → null\`.
:::

:::solution (c) Counting nodes
\`\`\`python
def count(head):
    n = 0
    cur = head
    while cur is not None:
        n += 1
        cur = cur.next
    return n
\`\`\`
:::

:::solution (d) The middle in one pass
Use two pointers from the head: \`slow\` moves one node at a time, \`fast\` moves two. When \`fast\` reaches the end, \`slow\` is at the middle. One traversal, $O(n)$, no counting first.
:::
`,
    quiz: [
      { q: 'To insert a new node at the head of a singly linked list you…', o: ['walk to the end first', 'set new.next = head, then head = new', 'set head = new, then new.next = head', 'shift every node one place'], a: 1, w: 'Link to the old head first; reversing the order loses the list.' },
      { q: 'Why is deleting the last node of a singly linked list O(n)?', o: ['Freeing memory is slow', 'You must find the node before it, which needs a walk from the head', 'Every node must be shifted', 'It is O(1)'], a: 1, w: 'The previous node’s next must become null, and only a walk finds it.' },
      { q: 'What extra does each node of a doubly linked list store?', o: ['its index', 'a pointer to the previous node', 'the length of the list', 'a copy of the head'], a: 1, w: 'A prev pointer, so the list can be walked both ways.' },
      { q: 'Which operation is faster on an array than on a linked list?', o: ['inserting at the head', 'deleting the first element', 'reading the element at position i', 'growing beyond the original size'], a: 2, w: 'Arrays give O(1) access by index; lists need O(n).' },
      { q: 'In a circular linked list the last node points to…', o: ['null', 'itself', 'the first node', 'the middle node'], a: 2, w: 'There is no end; traversal must stop when it returns to the start.' },
    ],
    exam: String.raw`
- Draw boxes and arrows, and **number the pointer changes** — the order is what is being marked.
- Say whether you keep a tail pointer: it changes "insert at the end" from $O(n)$ to $O(1)$ (but not "delete the last node" in a singly linked list).
- For reversing a list, the standard answer walks once with three pointers (\`prev\`, \`cur\`, \`next\`), turning each arrow round.
`,
    practice: 'lists',
  },
  {
    id: 'stacks',
    part: 2,
    nav: 'Stacks',
    title: 'Stacks: last in, first out',
    short: 'Push and pop at one end, overflow and underflow, and the classic uses: brackets, postfix and undo.',
    source: 'Stacks & Queues',
    minutes: 15,
    prereq: ['linked-lists'],
    plain: 'A stack works like a pile of plates: you put a plate on top, and you take from the top. The last plate on is the first plate off. That simple rule turns out to be exactly what you need for undo buttons, the back button in a browser, and checking that brackets match.',
    body: String.raw`
## The LIFO rule

A **stack** is an ADT that follows **Last-In-First-Out** (LIFO, also called FILO). Insertion and deletion happen at the same end, the **top**. The most recently added item is always the next one out.

| Operation | Effect | Cost |
|---|---|---|
| \`Push(x)\` | put x on top | $O(1)$ |
| \`Pop()\` | remove and return the top item | $O(1)$ |
| \`Top()\` | return the top item without removing it | $O(1)$ |
| \`Size()\` | number of items | $O(1)$ |
| \`IsEmptyStack()\` | is it empty? | $O(1)$ |
| \`IsFullStack()\` | is it full? (array version) | $O(1)$ |

:::warn Overflow and underflow
Popping or reading the top of an **empty** stack is an **underflow**. Pushing onto a **full** stack is an **overflow**. Both are errors your code must check for.
:::

@widget stack | basic

## Two implementations

**Array:** keep an index \`top\` of the last used slot (−1 when empty). Push: \`top += 1; S[top] = x\`. Pop: \`x = S[top]; top -= 1\`. Simple and fast, but the capacity is fixed — hence overflow.

**Linked list:** push = insert at the head, pop = delete the head. Both $O(1)$, and the stack only overflows when memory runs out.

\`\`\`python
class Stack:
    def __init__(self, capacity):
        self.S = [None] * capacity
        self.top = -1
    def push(self, x):
        if self.top == len(self.S) - 1:
            raise OverflowError("stack overflow")
        self.top += 1
        self.S[self.top] = x
    def pop(self):
        if self.top == -1:
            raise IndexError("stack underflow")
        x = self.S[self.top]
        self.top -= 1
        return x
\`\`\`

## Where stacks appear

- **Function calls and recursion** — each call's local variables go on the call stack and come off when it returns.
- **Back button** — pages you visit are pushed; Back pops.
- **Undo** in an editor — every edit is pushed; Undo pops the latest.
- **Matching tags and brackets** in HTML, XML and code.

### Balanced brackets

Scan left to right. Push every opening bracket. At a closing bracket, pop and check it matches. The expression is balanced if no check fails and the stack ends empty.

@widget stack | brackets

### Evaluating postfix

In **postfix** (reverse Polish) the operator comes after its operands: \`5 3 + 8 2 - *\` means $(5+3)\times(8-2)$. Push numbers; on an operator, pop the right operand, pop the left, apply, push the result.

@widget stack | postfix

:::note Why pop "right" first
For \`8 2 -\`, the stack holds 8 below 2. The first pop gives 2 — the *right* operand — so the result is $8 - 2$, not $2 - 8$.
:::
`,
    visual: { widget: 'stack', arg: 'basic', title: 'Push, pop and the two classic uses', blurb: 'Push and pop until you hit overflow and underflow, then switch modes to check brackets and evaluate postfix expressions one token at a time.' },
    worked: String.raw`
:::example Question
**(a)** Starting with an empty stack of capacity 4, show the stack after each operation: Push(3), Push(8), Pop(), Push(5), Push(1), Push(9), Push(6), Pop(). Note any errors.
**(b)** Use a stack to check whether \`{ [ ( ) ] ( }\` is balanced. Show the stack after each symbol.
**(c)** Evaluate the postfix expression \`6 2 / 3 - 4 2 * +\`.
:::

:::solution (a) The operations
| operation | stack (bottom → top) | note |
|---|---|---|
| Push(3) | 3 | |
| Push(8) | 3 8 | |
| Pop() | 3 | returns 8 |
| Push(5) | 3 5 | |
| Push(1) | 3 5 1 | |
| Push(9) | 3 5 1 9 | now full |
| Push(6) | 3 5 1 9 | **overflow** — 6 is not added |
| Pop() | 3 5 1 | returns 9 |
:::

:::solution (b) Brackets
| symbol | action | stack |
|---|---|---|
| { | push | { |
| [ | push | { [ |
| ( | push | { [ ( |
| ) | pop ( — matches | { [ |
| ] | pop [ — matches | { |
| ( | push | { ( |
| } | pop ( — **does not match** } | |

**Not balanced:** the \`(\` opened after \`]\` is never closed, so \`}\` meets \`(\`.
:::

:::solution (c) Postfix
| token | stack |
|---|---|
| 6 | 6 |
| 2 | 6 2 |
| / | 3 (6 ÷ 2) |
| 3 | 3 3 |
| − | 0 (3 − 3) |
| 4 | 0 4 |
| 2 | 0 4 2 |
| * | 0 8 |
| + | 8 |

The value is **8**.
:::
`,
    quiz: [
      { q: 'A stack holds (bottom→top) 4 9 2. After Pop(), Push(7), Push(1), Pop(), what is on top?', o: ['1', '7', '9', '2'], a: 1, w: 'Pop removes 2; push 7 then 1; pop removes 1; 7 is on top.' },
      { q: 'Popping an empty stack is called…', o: ['overflow', 'underflow', 'a collision', 'wrap-around'], a: 1, w: 'Underflow: there is nothing to remove.' },
      { q: 'Evaluate the postfix `2 3 4 * +`.', o: ['20', '14', '24', '9'], a: 1, w: '3 × 4 = 12, then 2 + 12 = 14.' },
      { q: 'Which of these is naturally a stack?', o: ['a print queue', 'the browser Back button', 'a ticket line', 'a round-robin scheduler'], a: 1, w: 'The most recently visited page comes back first.' },
      { q: 'In the linked-list implementation, push and pop both work on…', o: ['the tail', 'the head', 'the middle', 'alternate ends'], a: 1, w: 'Insert at the head and delete at the head: both O(1).' },
    ],
    exam: String.raw`
- Show the stack after **every** operation in a table; mark the top clearly.
- In postfix evaluation, write which value was popped first: the first pop is the **right** operand.
- Bracket checks fail in two different ways: a mismatch (or underflow) *during* the scan, or items left over *at the end* — mention which.
`,
    practice: 'stacks',
  },
  {
    id: 'queues',
    part: 2,
    nav: 'Queues, deques and priority queues',
    title: 'Queues: first in, first out — and two useful variations',
    short: 'Enqueue at the rear, dequeue at the front; the circular array; double-ended and priority queues.',
    source: 'Stacks & Queues',
    minutes: 15,
    prereq: ['stacks'],
    plain: 'A queue is the line at the bank: the first person to join is the first to be served. New people join at the back; service happens at the front. A priority queue is the hospital emergency room instead — the most serious case goes first, whenever they arrived.',
    body: String.raw`
## The FIFO rule

A **queue** follows **First-In-First-Out** (FIFO). Items join at the **rear** and leave from the **front** — a queue has two openings, unlike a stack.

| Operation | Effect | Cost |
|---|---|---|
| \`EnQueue(x)\` | add x at the rear | $O(1)$ |
| \`DeQueue()\` | remove and return the front item | $O(1)$ |
| \`Front()\` | look at the front item | $O(1)$ |
| \`QueueSize()\`, \`IsEmptyQueue()\` | size and emptiness | $O(1)$ |

DeQueue on an empty queue raises an "empty queue" exception (**underflow**); EnQueue on a full one raises "full queue" (**overflow**).

Queues are everywhere first-come-first-served is fair: the operating system's job scheduler and print queue, simulating a ticket counter, and buffers for data arriving asynchronously (files, pipes, network sockets).

## The circular array

Put a queue in an ordinary array and the front moves right every time you dequeue; soon the rear hits the end of the array while empty slots sit wasted at the start. The fix is to treat the array as a **circle**: indices wrap round with \`mod\`.

$$\text{rear} = (\text{front} + \text{count} - 1) \bmod N, \qquad \text{front} \leftarrow (\text{front} + 1) \bmod N \text{ on DeQueue}$$

With a \`count\` kept alongside, "empty" is \`count == 0\` and "full" is \`count == N\`. Nothing ever shifts, so both operations stay $O(1)$.

@widget queue

:::example Wrap-around
$N = 8$, front = 6, count = 2 (slots 6 and 7 are used). EnQueue puts the new item at $(6 + 2) \bmod 8 = 0$ — back at the start of the array.
:::

A linked list works too: enqueue at the tail (keep a tail pointer), dequeue at the head.

## Double-ended queue (deque)

A **deque** allows adding and removing at **both** ends: \`EnqueueFront\`, \`EnqueueBack\`, \`DequeueFront\`, \`DequeueBack\`, \`PeekFront\`, \`PeekBack\`. Use only one end and it behaves as a stack; use one end for adding and the other for removing and it is an ordinary queue.

## Priority queue

A **priority queue** orders items by a **key** (the priority), not by arrival. The highest-priority item leaves first, so the order out can differ from the order in.

- **Descending-priority queue:** the item with the **largest** key comes out first (\`DeleteMax\`).
- **Ascending-priority queue:** the **smallest** key comes out first (\`DeleteMin\`).

Main operations: \`Insert(key, data)\`, \`DeleteMax()\`/\`DeleteMin()\`, \`GetMaximum()\`/\`GetMinimum()\`; auxiliary ones include the $k$-th largest/smallest, \`Size()\` and \`HeapSort()\`.

:::key How priority queues are really built
Keeping a sorted list makes insertion $O(n)$. A **binary heap** makes both insert and delete $O(\log n)$ — that is the subject of the heap lessons, and why Python's \`heapq\` module is the standard priority queue.
:::
`,
    visual: { widget: 'queue', title: 'Circular queue, deque and priority queue', blurb: 'Enqueue and dequeue on an 8-slot circular array and watch front and rear chase each other round the ring. Then try the deque and the priority queue.' },
    worked: String.raw`
:::example Question
A circular queue uses an array of size 6 (indices 0–5). It starts empty with front = 0.

**(a)** Show front, rear, count and the array after: EnQueue(A), EnQueue(B), EnQueue(C), DeQueue(), DeQueue(), EnQueue(D), EnQueue(E), EnQueue(F), EnQueue(G).
**(b)** What happens if we now call EnQueue(H)?
**(c)** Why is a plain (non-circular) array a poor home for a queue?
:::

:::solution (a) The trace
| operation | array (0–5) | front | count | rear |
|---|---|---|---|---|
| EnQueue A | A _ _ _ _ _ | 0 | 1 | 0 |
| EnQueue B | A B _ _ _ _ | 0 | 2 | 1 |
| EnQueue C | A B C _ _ _ | 0 | 3 | 2 |
| DeQueue → A | _ B C _ _ _ | 1 | 2 | 2 |
| DeQueue → B | _ _ C _ _ _ | 2 | 1 | 2 |
| EnQueue D | _ _ C D _ _ | 2 | 2 | 3 |
| EnQueue E | _ _ C D E _ | 2 | 3 | 4 |
| EnQueue F | _ _ C D E F | 2 | 4 | 5 |
| EnQueue G | **G** _ C D E F | 2 | 5 | **0** |

G goes to $(2 + 4) \bmod 6 = 0$: it wraps round to the start.
:::

:::solution (b) EnQueue(H)
H goes to $(2+5) \bmod 6 = 1$, filling the last free slot: count becomes 6 = N, so the queue is now **full**. A further EnQueue would be an overflow.
:::

:::solution (c) Why circular
Without wrap-around the front drifts right as items leave; once the rear reaches index 5 the queue reports "full" even though slots 0 and 1 are empty. Shifting everything left on each DeQueue would fix it but costs $O(n)$. Wrapping keeps every operation $O(1)$ and uses every slot.
:::
`,
    quiz: [
      { q: 'Items join a queue in the order P, Q, R. What does the first DeQueue return?', o: ['R', 'Q', 'P', 'It depends on priority'], a: 2, w: 'First in, first out.' },
      { q: 'In a circular queue with N = 10, front = 8 and count = 4, where is the rear?', o: ['index 12', 'index 1', 'index 2', 'index 11'], a: 1, w: '(8 + 4 − 1) mod 10 = 11 mod 10 = 1.' },
      { q: 'A descending-priority queue holds keys 4, 9, 1. DeleteMax returns…', o: ['4 (it arrived first)', '9', '1', '14'], a: 1, w: 'The largest key leaves first, regardless of arrival order.' },
      { q: 'A deque used only through EnqueueBack and DequeueBack behaves like…', o: ['a queue', 'a stack', 'a priority queue', 'a heap'], a: 1, w: 'Adding and removing at the same end is LIFO.' },
      { q: 'Which data structure is the usual efficient implementation of a priority queue?', o: ['a sorted array', 'a binary heap', 'a stack', 'a circular linked list'], a: 1, w: 'A heap gives O(log n) insert and delete.' },
    ],
    exam: String.raw`
- For circular queues, write front, rear and count after **every** operation and show the mod arithmetic when the index wraps.
- Distinguish the two priority-queue types by name: descending (largest out first) and ascending (smallest out first).
- If asked to compare stacks and queues: one opening vs two; LIFO vs FIFO; push/pop vs enqueue/dequeue.
`,
    practice: 'stacks',
  },
];
