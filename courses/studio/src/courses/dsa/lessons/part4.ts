import type { Lesson } from '../../../kit/types';

export const PART4: Lesson[] = [
  {
    id: 'hashing',
    part: 4,
    nav: 'Hash tables and dictionaries',
    title: 'Hash tables: hash functions, collisions and dictionaries',
    short: 'Turn a key into a slot number, handle collisions by chaining or probing, and keep the load factor in check.',
    source: 'Hash Table, Dictionary & Graph · Hash Tables; Symbol Tables',
    minutes: 22,
    prereq: ['arrays', 'linked-lists'],
    plain: 'A hash table is a row of pigeonholes. A **hash function** looks at a key — a phone number, a name — and says which pigeonhole to use, so you can go straight there instead of searching. Two keys sometimes get the same pigeonhole (a **collision**); you either keep a little list in that hole, or try the next empty one.',
    body: String.raw`
## The idea

With an array you can find element $k$ instantly if you store it at index $k$ — **direct addressing**. That only works when the number of possible keys is small. Ten-digit phone numbers have ten billion possible values; you cannot have an array that big for a class list.

**Hashing** maps the huge set of possible keys onto a small table of $m$ slots. A **hash function** $h$ turns each key into a slot number from 0 to $m-1$, and the record is stored there. Searching, inserting and deleting all start by computing $h(\text{key})$ — on average $O(1)$.

The hash table ADT: \`CreateHashTable\`, \`HashSearch\`, \`HashInsert\`, \`HashDelete\`, \`DeleteHashTable\`.

## Hash functions

A **perfect** hash function gives every key its own slot, but for an arbitrary set of keys there is no systematic way to find one. Luckily a good-enough function is enough. A good hash function:

- spreads keys **evenly** over the table,
- is **quick** to compute,
- uses **all of the key** (not just its first digits),
- keeps **collisions** rare.

### Division

$$h(k) = k \bmod m$$

Choose $m$ to be a **prime** not close to a power of 2, so that patterns in the keys don't all land on the same slots.

### Folding

Split the key into equal pieces, add the pieces, then take the remainder mod $m$. For the phone number 436-555-4601 and $m = 11$:

$$43 + 65 + 55 + 46 + 01 = 210, \qquad 210 \bmod 11 = 1$$

A variant reverses every other piece before adding: $43 + 56 + 55 + 64 + 01 = 219$, and $219 \bmod 11 = 10$.

:::example The notes' phone book
The slides hash nine contacts by **folding their numbers in pairs, then mod 7**. Kofi Manu, 0241222334: $02 + 41 + 22 + 23 + 34 = 122$, and $122 \bmod 7 = 3$ → slot 3. Every name in the lab lands exactly where the slide shows it.
:::

@widget hash

## Collisions

Two keys with the same hash value **collide**. With more keys than slots they are unavoidable, and even with few keys they happen surprisingly often. There are two families of fixes.

### Separate (direct) chaining

Each slot holds a **linked list** of every record that hashed there. Insert at the head or tail of the list; search walks the short list. In the notes' phone book, Yaw Barima (0271798120) folds to 253, which is $1 \bmod 7$ — the slot Gifty Doe already holds — so he is chained behind her. Maku Gyimah folds to 217 → slot 0, behind Alima Abdul.

### Open addressing

Every record lives in the table itself. On a collision, **probe** other slots in a fixed order until an empty one appears:

| Method | Slots tried for probe $i = 0, 1, 2, \dots$ |
|---|---|
| **Linear probing** | $(h(k) + i) \bmod m$ — the next slot, then the next… |
| **Quadratic probing** | $(h(k) + i^2) \bmod m$ — jumps of 1, 4, 9, … |
| **Double hashing** | $(h(k) + i\cdot h_2(k)) \bmod m$ — the step size comes from a second hash, e.g. $h_2(k) = R - (k \bmod R)$ for a prime $R < m$ |

Linear probing is simple but builds **clusters**: runs of full slots that keep growing because every collision near them lands at their end. Quadratic probing and double hashing spread the probes out.

:::warn Searching and deleting in open addressing
A search follows the same probe sequence and stops at an **empty** slot. That means you cannot simply empty a slot on deletion — a later search would stop there too early. Mark it "deleted" instead.
:::

## Load factor

$$\lambda = \frac{n}{m} = \frac{\text{keys stored}}{\text{slots}}$$

With chaining, the average chain has length $\lambda$, so keep $\lambda$ around 1. With open addressing $\lambda$ must stay below 1, and performance falls sharply as it nears 1 — tables are usually **resized and rehashed** at about 0.7. **Static hashing** keeps the set of slots fixed (good when the data is fixed in advance); **dynamic hashing** lets the table grow as keys arrive.

## When not to hash

Hash tables give up **order**: they cannot list keys in sorted order, answer "every name starting with K" (prefix search), find ranges, or handle multidimensional data well. They also need **unique** keys. For those jobs, use a BST or a trie.

## Symbol tables (dictionaries)

A **symbol table** or **dictionary** associates a **value** with each **key** and supports three basic operations: **search**, **insert** and **delete** (plus reading or changing a key's attributes). Examples: a DNS lookup maps a website name to its IP address; a spell checker maps words to "valid"; a compiler maps variable names to their types and memory locations. Dictionaries are implemented with hash tables (Python's \`dict\`, Java's \`HashMap\`) or with balanced BSTs when sorted order is needed.

Hashing also appears in password checking and cryptography (SHA-256), and in game programs that remember positions they have already analysed (chess, tic-tac-toe).
`,
    visual: { widget: 'hash', title: 'Hash table lab', blurb: 'The notes’ phone book folded into 7 slots, or integer keys with k mod m. Switch between chaining, linear and quadratic probing and double hashing, and watch every collision.' },
    worked: String.raw`
:::example Exam-style question
Insert the keys **54, 26, 93, 17, 77, 31, 44, 55, 20** in that order into a hash table of size $m = 11$ with $h(k) = k \bmod 11$.

**(a)** Compute $h(k)$ for each key.
**(b)** Show the table using **separate chaining**.
**(c)** Show the table using **linear probing**, listing the probes for every collision.
**(d)** Give the load factor, and say how many probes a search for 20 needs in (c).
:::

:::solution (a) Hash values
| k | 54 | 26 | 93 | 17 | 77 | 31 | 44 | 55 | 20 |
|---|---|---|---|---|---|---|---|---|---|
| k mod 11 | 10 | 4 | 5 | 6 | 0 | 9 | 0 | 0 | 9 |
:::

:::solution (b) Separate chaining
| slot | chain |
|---|---|
| 0 | 77 → 44 → 55 |
| 4 | 26 |
| 5 | 93 |
| 6 | 17 |
| 9 | 31 → 20 |
| 10 | 54 |
| 1, 2, 3, 7, 8 | empty |
:::

:::solution (c) Linear probing
- 54 → 10, 26 → 4, 93 → 5, 17 → 6, 77 → 0, 31 → 9: no collisions.
- 44: slot 0 taken (77) → try 1: free. **44 in slot 1.**
- 55: 0 taken, 1 taken (44) → try 2: free. **55 in slot 2.**
- 20: 9 taken (31), 10 taken (54), 0 taken, 1 taken, 2 taken → try 3: free. **20 in slot 3.**

| slot | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| key | 77 | 44 | 55 | 20 | 26 | 93 | 17 | – | – | 31 | 54 |

Notice the cluster forming in slots 9 → 10 → 0 → 1 → 2 → 3: one long run of full slots.
:::

:::solution (d) Load factor and a search
$\lambda = 9/11 \approx 0.82$ — high for open addressing. Searching for 20 retraces its insertion: slots 9, 10, 0, 1, 2, 3 — **6 probes**, against 1 for most keys.
:::
`,
    quiz: [
      { q: 'With $h(k) = k \\bmod 13$, which slot does 100 go to?', o: ['7', '9', '13', '10'], a: 1, w: '100 = 7 × 13 + 9.' },
      { q: 'Folding 0241222334 in pairs gives 02+41+22+23+34. Mod 7, the slot is…', o: ['2', '3', '5', '1'], a: 1, w: 'The sum is 122, and 122 = 17 × 7 + 3.' },
      { q: 'Which method stores colliding keys in a linked list at their slot?', o: ['linear probing', 'quadratic probing', 'separate chaining', 'double hashing'], a: 2, w: 'Chaining keeps a list per slot.' },
      { q: 'A table of 20 slots holds 15 keys. The load factor is…', o: ['0.75', '1.33', '5', '15'], a: 0, w: 'λ = n/m = 15/20.' },
      { q: 'Which task suits a hash table worst?', o: ['checking whether a username exists', 'listing all keys in sorted order', 'looking up a word’s definition', 'counting how often each word appears'], a: 1, w: 'Hashing scatters keys, so there is no order to list them in.' },
    ],
    exam: String.raw`
- Write the hash value of **every** key first, in a row — it makes the collisions obvious and earns method marks.
- For probing, list each slot tried ("9 taken, 10 taken, 0 taken… 3 free").
- Know the three probe formulas and the definition $\lambda = n/m$.
- If asked for disadvantages of hashing: no ordering, no prefix or range search, needs unique keys, worst case $O(n)$ when many keys collide.
`,
    practice: 'hashing',
  },
  {
    id: 'graphs',
    part: 4,
    nav: 'Graphs',
    title: 'Graphs: vocabulary, representations, BFS and DFS',
    short: 'Vertices and edges, directed and weighted graphs, adjacency matrices and lists, and the two ways to explore.',
    source: 'Hash Table, Dictionary & Graph · Graphs',
    minutes: 20,
    prereq: ['queues', 'trees'],
    plain: 'A graph is a map: places (**vertices**) and the roads between them (**edges**). Roads can be one-way (directed) or two-way, and can have lengths (weights). Computers store a graph either as a big yes/no table of who connects to whom, or as a list of neighbours for each place.',
    body: String.raw`
## What a graph is

A **graph** $G = (V, E)$ is a set of **vertices** (nodes) and a set of **edges** connecting pairs of them. It models networks of every kind: roads and flights, computer networks and the web, circuits, database relationships, and friendships on social media.

| Term | Meaning |
|---|---|
| **directed edge** | an ordered pair $(u, v)$: from origin $u$ to destination $v$ — like a one-way road |
| **undirected edge** | an unordered pair $\{u, v\}$: travel either way — like a railway line |
| **directed / undirected graph** | all its edges are directed / undirected |
| **adjacent** | two vertices joined by an edge; the edge is **incident** on both |
| **self loop** | an edge from a vertex to itself |
| **path** | a sequence of adjacent vertices; **simple** if no vertex repeats |
| **cycle** | a path that starts and ends at the same vertex; **simple** if nothing else repeats |
| **tree** | a connected graph with no cycles |
| **weighted graph** | each edge carries a number (distance, cost, time); a directed weighted graph is often called a **network** |

## Two representations

### Adjacency matrix

A $V \times V$ grid of 0s and 1s: $\text{Adj}[u][v] = 1$ if there is an edge from $u$ to $v$. For an undirected graph the matrix is **symmetric**. For a weighted graph, store the weight instead of 1.

- Test whether an edge exists: $O(1)$.
- Space: $O(V^2)$, however few edges there are.

### Adjacency list

An array of linked lists, one per vertex, listing its neighbours.

- Space: $O(V + E)$ — much better for **sparse** graphs (few edges), which most real networks are.
- Listing a vertex's neighbours is quick; testing one particular edge means scanning a list.

\`\`\`c
struct Graph {
    int V, E;
    int **Adj;     /* matrix version: V x V */
};
\`\`\`

The notes' first directed graph: a → b, a → d, b → c, c → a, c → d. As a list: a: b, d · b: c · c: a, d · d: (none). Click the matrix in the explorer to change edges and watch both representations update.

@widget graph | notes

## Exploring a graph

Two traversals visit every vertex reachable from a start vertex $s$, each in $O(V + E)$ with adjacency lists.

**Breadth-first search (BFS)** uses a **queue**: visit $s$, then all its neighbours, then their neighbours… Vertices come out in order of distance from $s$ (in edges), so BFS finds shortest paths in unweighted graphs.

**Depth-first search (DFS)** uses a **stack** (or recursion): go to an unvisited neighbour, then to one of *its* unvisited neighbours, as deep as possible; back up only when stuck. It is the basis for detecting cycles and ordering tasks.

\`\`\`python
from collections import deque

def bfs(adj, s):
    seen, order, q = {s}, [], deque([s])
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                q.append(v)
    return order

def dfs(adj, u, seen=None, order=None):
    seen = set() if seen is None else seen
    order = [] if order is None else order
    seen.add(u); order.append(u)
    for v in adj[u]:
        if v not in seen:
            dfs(adj, v, seen, order)
    return order
\`\`\`

:::note Beyond the slides
BFS and DFS are not on the COE 363 graph slides, which stop at representations; they are here because they are the first thing anyone does with a graph, and they reuse the queues and stacks you already know.
:::
`,
    visual: { widget: 'graph', title: 'Graph explorer', blurb: 'Edit a graph through its adjacency matrix and see the list change with it, then step through BFS (a queue) and DFS (a stack) from any start vertex.' },
    worked: String.raw`
:::example Exam-style question
An undirected graph has vertices A–G and edges A–B, A–C, B–D, C–D, C–E, D–F, E–F, F–G.

**(a)** Write its adjacency list (neighbours in alphabetical order) and say how many 1s its adjacency matrix contains.
**(b)** Give a shortest simple path from A to G with its length, and a simple cycle.
**(c)** Perform BFS from A, showing the queue after each vertex is visited.
**(d)** Perform DFS from A (alphabetical order of neighbours).
**(e)** Which representation would you choose for a road map joining 260 towns, each linked to only a few neighbours, and why?
:::

:::solution (a) Representation
A: B, C · B: A, D · C: A, D, E · D: B, C, F · E: C, F · F: D, E, G · G: F.
8 undirected edges, each appearing twice in a symmetric matrix: **16 ones**.
:::

:::solution (b) Paths and cycles
Every route to G passes F, and F is at least 3 edges from A, so the shortest paths have **4 edges**: **A – B – D – F – G** (or A–C–D–F–G, or A–C–E–F–G). A simple cycle: **A – B – D – C – A**.
:::

:::solution (c) BFS from A
| visit | queue afterwards |
|---|---|
| A | B, C |
| B | C, D |
| C | D, E |
| D | E, F |
| E | F |
| F | G |
| G | (empty) |
Order: **A, B, C, D, E, F, G**.
:::

:::solution (d) DFS from A
A → B (first neighbour) → D (B's first unvisited) → C (D's first unvisited; A is visited) → E → F → G. Back up to the start.
Order: **A, B, D, C, E, F, G**.
:::

:::solution (e) Choice
Each of the 260 towns has only a handful of roads, so the graph is **sparse**: an adjacency **list** uses space proportional to the roads, while a matrix would store $260^2 = 67{,}600$ cells, almost all 0.
:::
`,
    quiz: [
      { q: 'An undirected graph’s adjacency matrix is always…', o: ['diagonal', 'symmetric', 'all ones', 'upper triangular'], a: 1, w: 'An edge u–v puts a 1 at both [u][v] and [v][u].' },
      { q: 'Space for an adjacency matrix of V vertices and E edges is…', o: ['$O(V + E)$', '$O(V^2)$', '$O(E^2)$', '$O(E)$'], a: 1, w: 'Every pair of vertices gets a cell.' },
      { q: 'A connected graph with no cycles is a…', o: ['network', 'tree', 'complete graph', 'self loop'], a: 1, w: 'That is the definition of a (free) tree.' },
      { q: 'BFS uses a…', o: ['stack', 'queue', 'heap', 'hash table'], a: 1, w: 'First discovered, first explored: level by level.' },
      { q: 'In the notes’ directed graph (a→b, a→d, b→c, c→a, c→d), which vertex has no outgoing edges?', o: ['a', 'b', 'c', 'd'], a: 3, w: 'd’s row of the matrix is all zeros.' },
    ],
    exam: String.raw`
- Draw directed edges with arrows; a missing arrowhead changes the answer.
- For BFS and DFS, state the neighbour order you use (alphabetical unless told otherwise) and show the queue or stack.
- Comparison answer: matrix = $O(V^2)$ space, $O(1)$ edge test, good for dense graphs; list = $O(V+E)$ space, good for sparse graphs.
`,
    practice: 'graphs',
  },
  {
    id: 'searching',
    part: 5,
    nav: 'Linear and binary search',
    title: 'Searching: linear search and binary search',
    short: 'Scan everything, stop early when sorted, or halve the range every step — and when each one applies.',
    source: 'Searching Algorithms',
    minutes: 16,
    prereq: ['asymptotic', 'arrays'],
    plain: 'If a list is jumbled you have to look at items one by one. If it is sorted you can do what you do with a dictionary: open it in the middle, see whether your word comes before or after, and throw away the half it can’t be in. Each look halves the problem, so even a million items need only about twenty looks.',
    body: String.raw`
## Searching

**Searching** finds an item with given properties in a collection — a record in a database, a value in an array, text in a file, a node in a tree. Computers hold huge amounts of data, so fast searching matters, and the biggest speed-up comes from **organising the data first**.

## Unordered linear search

When nothing is known about the order, check every element:

\`\`\`python
def unordered_linear_search(A, n, data):
    for i in range(n):
        if A[i] == data:
            return i
    return -1
\`\`\`

Worst case (missing, or last): $n$ comparisons — **$O(n)$**. Average for a present item: about $n/2$.

## Ordered linear search

If the array is **sorted**, you can stop as soon as you pass where the item would be:

\`\`\`python
def ordered_linear_search(A, n, data):
    for i in range(n):
        if A[i] == data:
            return i
        elif A[i] > data:
            return -1          # everything after is bigger too
    return -1
\`\`\`

The worst case is still $O(n)$, but unsuccessful searches usually finish early, so the average improves.

## Binary search

On a sorted array, look at the **middle** element. If it is the target, stop. If the target is bigger, it can only be in the right half; if smaller, the left half. Repeat on that half. Each comparison **halves** the range.

:::pair
\`\`\`python Iterative (notes)
def binary_search_iterative(A, n, data):
    low = 0
    high = n - 1
    while low <= high:
        mid = low + (high - low) // 2
        if A[mid] == data:
            return mid
        elif A[mid] < data:
            low = mid + 1
        else:
            high = mid - 1
    return -1
\`\`\`
\`\`\`python Recursive (notes)
def binary_search_recursive(A, low, high, data):
    if low > high:
        return -1
    mid = low + (high - low) // 2
    if A[mid] == data:
        return mid
    elif A[mid] < data:
        return binary_search_recursive(A, mid + 1, high, data)
    else:
        return binary_search_recursive(A, low, mid - 1, data)
\`\`\`
:::

\`\`\`pseudo
FUNCTION BinarySearch(A, n, x)
    SET low ← 0, high ← n − 1
    WHILE low ≤ high DO
        SET mid ← low + (high − low) DIV 2
        IF A[mid] = x THEN RETURN mid
        ELSE IF A[mid] < x THEN SET low ← mid + 1
        ELSE SET high ← mid − 1
        END IF
    END WHILE
    RETURN −1
END FUNCTION
\`\`\`

:::note Why low + (high − low) // 2?
It equals $(\text{low} + \text{high})/2$, but never adds two large numbers together, so in languages with fixed-size integers it cannot overflow. Python's integers don't overflow, but the habit is worth keeping.
:::

The range shrinks $n \to n/2 \to n/4 \to \dots \to 1$, so the worst case is $\lfloor\log_2 n\rfloor + 1$ comparisons: **$O(\log n)$**. For 10 items, at most 4; for 1,000,000, at most 20.

@widget search

## Comparing the methods

| Data | Worst case | Average |
|---|---|---|
| unordered array | $n$ | $n/2$ |
| ordered array, binary search | $\log n$ | $\log n$ |
| unordered linked list | $n$ | $n/2$ |
| ordered linked list | $n$ | $n/2$ — no jumping to the middle! |
| binary search tree | $n$ (skew) | $\log n$ |

:::warn Binary search needs two things
**Sorted** data, and **random access** (jumping straight to index mid). That is why it works on arrays but not on linked lists, even sorted ones.
:::
`,
    visual: { widget: 'search', title: 'Search lab', blurb: 'Step through linear and binary search on the notes’ arrays, with the running line of Python lit up and the low, mid and high pointers moving. The chart compares worst cases as n grows.' },
    worked: String.raw`
:::example Exam-style question
The sorted array $A$ = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91] (indices 0–9).

**(a)** Trace binary search for 23, giving low, high and mid at each step.
**(b)** Trace binary search for 60.
**(c)** How many comparisons would linear search need for each?
**(d)** What is the largest number of comparisons binary search can ever need on this array?
:::

:::solution (a) Search for 23
| step | low | high | mid | A[mid] | decision |
|---|---|---|---|---|---|
| 1 | 0 | 9 | 4 | 16 | 16 < 23 → low = 5 |
| 2 | 5 | 9 | 7 | 56 | 56 > 23 → high = 6 |
| 3 | 5 | 6 | 5 | 23 | **found at index 5** |
3 comparisons.
:::

:::solution (b) Search for 60
| step | low | high | mid | A[mid] | decision |
|---|---|---|---|---|---|
| 1 | 0 | 9 | 4 | 16 | low = 5 |
| 2 | 5 | 9 | 7 | 56 | 56 < 60 → low = 8 |
| 3 | 8 | 9 | 8 | 72 | 72 > 60 → high = 7 |
| 4 | 8 | 7 | – | – | low > high: **not found** |
3 comparisons.
:::

:::solution (c) Linear search
Unordered linear search: **6** comparisons to find 23 (index 5), **10** to conclude 60 is missing. Ordered linear search stops at 72 for 60: **9** comparisons.
:::

:::solution (d) Worst case
$\lfloor \log_2 10 \rfloor + 1 = 3 + 1 = $ **4** comparisons (for example, searching for 91).
:::
`,
    quiz: [
      { q: 'Binary search on [3, 9, 14, 21, 30, 42, 57] for 42: what is the first mid?', o: ['index 2 (14)', 'index 3 (21)', 'index 4 (30)', 'index 5 (42)'], a: 1, w: 'mid = 0 + (6 − 0) // 2 = 3, which holds 21.' },
      { q: 'At most how many comparisons does binary search need on 1,000 sorted items?', o: ['500', '100', '10', '1000'], a: 2, w: '⌊log₂ 1000⌋ + 1 = 9 + 1 = 10.' },
      { q: 'Why can’t binary search be used on a sorted linked list efficiently?', o: ['Linked lists cannot be sorted', 'Reaching the middle element needs a walk: there is no random access', 'It would find the wrong element', 'It needs a hash function'], a: 1, w: 'Jumping to mid is the whole trick, and lists can’t jump.' },
      { q: 'Ordered linear search improves on unordered linear search by…', o: ['reducing the worst case to O(log n)', 'stopping early once an element larger than the target is seen', 'skipping every other element', 'starting from the middle'], a: 1, w: 'The worst case is still O(n); the average improves.' },
      { q: 'In binary search, when A[mid] < target, the next step sets…', o: ['high = mid − 1', 'low = mid + 1', 'mid = mid + 1', 'low = mid'], a: 1, w: 'The target can only be to the right of mid.' },
    ],
    exam: String.raw`
- Trace binary search in a table: low, high, mid, A[mid], decision. Integer division for mid!
- An unsuccessful search ends when **low > high** — show that last line.
- State the precondition: the array must be sorted (and allow random access).
`,
    practice: 'search',
  },
  {
    id: 'strings',
    part: 5,
    nav: 'String algorithms',
    title: 'String algorithms: pattern matching, tries and ternary search trees',
    short: 'Brute force and Rabin–Karp matching, and storing many strings for fast and prefix search.',
    source: 'Searching and String Algorithms · String Algorithms',
    minutes: 18,
    prereq: ['searching', 'hashing', 'bst-1'],
    plain: 'Finding a word inside a long text is like sliding a card with the word written on it along the text, one letter at a time, checking whether every letter lines up. Storing lots of words for quick lookup is like a phone keypad tree: each letter you type narrows down the possible words, which is how autocomplete works.',
    body: String.raw`
## Exact string matching

Given a text $T$ of length $n$ and a pattern $P$ of length $m$, find where $P$ occurs in $T$ (as \`strstr()\` in C++ or \`find()\` in Python do).

### Brute force

Try every alignment (shift) $i = 0, 1, \dots, n-m$, comparing $P$ with $T[i \dots i+m-1]$ character by character until a mismatch or a full match.

\`\`\`python
def brute_force_string_match(T, n, P, m):
    for i in range(n - m + 1):
        j = 0
        while j < m and P[j] == T[i + j]:
            j += 1
        if j == m:              # every character matched
            return i
    return -1
\`\`\`

There are $n - m + 1$ shifts (the last $m-1$ positions of $T$ can't start a match), each costing up to $m$ comparisons: worst case $O((n-m+1)\,m)$.

@widget strings

### Rabin–Karp

Instead of comparing characters at every shift, compare **hash values**. Hash the pattern once; hash the first window of $m$ characters of $T$; slide the window one place at a time. Only when the hashes agree are the characters actually compared — two different strings can share a hash (a **spurious hit**).

The trick that makes it fast is the **rolling hash**: treat the window as a number in base $d$ (mod a prime $q$). Moving right drops the leading digit and appends a new one in $O(1)$:

$$t_{i+1} = \big(d\,(t_i - T[i]\cdot d^{m-1}) + T[i+m]\big) \bmod q$$

Expected time $O(n + m)$; the worst case (many spurious hits) is still $O(nm)$.

## Storing many strings

To search a *set* of strings quickly — a dictionary, a list of URLs for autocomplete — the choice of structure matters.

| Structure | Lookup | Memory | Keeps order? | Prefix search? |
|---|---|---|---|---|
| hash table | $O(L)$ to hash, then $O(1)$ average | good | no | no |
| BST of strings | $O(L\log n)$: a full string comparison at each node | good | yes | awkward |
| **trie** | $O(L)$ | **large** | yes | **yes** |
| **ternary search tree** | about $O(L + \log n)$ | good | yes | yes |

($L$ is the length of the word being searched.)

### Tries

A **trie** has one node per **prefix**. Each node holds an array of child pointers, one per letter of the alphabet (26 for a–z), and a flag marking the end of a word. To insert or search, follow one pointer per character: $O(L)$, independent of how many words are stored.

\`\`\`python
class TrieNode:
    def __init__(self, data):
        self.data = data                 # the character
        self.is_end_of_string = False    # does a word end here?
        self.child = [None] * 26         # one pointer for each of 'a' to 'z'
\`\`\`

The price is memory: most of those 26 pointers are empty.

### Ternary search trees

A **ternary search tree** (TST) combines the memory economy of a BST with the speed of a trie. Each node holds one character and three pointers:

- **left** → strings whose next character is alphabetically **smaller**,
- **eq** → strings that **match** this character (continue with the next character),
- **right** → strings whose next character is **larger**.

Inserting **boats, boat, bat, bats** (the notes' example): *boats* makes a chain b–o–a–t–s; *boat* only sets the end flag on its t; *bat* matches b, then a < o so it branches **left** of o to a new a, then t; *bats* adds an s under that t.

\`\`\`python
def insert_in_tst(root, word):
    if root is None:
        root = TSTNode(word[0])
    if word[0] < root.data:
        root.left = insert_in_tst(root.left, word)
    elif word[0] > root.data:
        root.right = insert_in_tst(root.right, word)
    else:
        if len(word) > 1:
            root.eq = insert_in_tst(root.eq, word[1:])
        else:
            root.is_end_of_string = True
    return root
\`\`\`

@widget strings | trie

TSTs grow and shrink freely, support partial and prefix search, and list their words in sorted order — none of which a hash table can do.
`,
    visual: { widget: 'strings', title: 'Pattern matching, step by step', blurb: 'Slide a pattern along a text with brute force, or let Rabin–Karp skip shifts whose hashes differ. Then build a trie and a ternary search tree from the notes’ words.' },
    worked: String.raw`
:::example Exam-style question
**(a)** Using brute force, how many character comparisons are needed to find $P$ = DAAB in $T$ = AABAACAADAABAABA? Where is the first match?
**(b)** In the worst case, how many comparisons can brute force make for $n = 16$, $m = 4$?
**(c)** Draw the ternary search tree after inserting **boats, boat, bat, bats**. How many nodes does it have?
**(d)** How many nodes would a trie need for the same four words (count the root)?
:::

:::solution (a) Brute force on DAAB
At shifts 0 to 7 the very first comparison fails, because none of T[0…7] (A A B A A C A A) is D: 8 comparisons. At shift 8: D=D, A=A, A=A, B=B — 4 more. The first match is at **index 8**, after **12** comparisons. (Type it into the lab to watch it.)
:::

:::solution (b) Worst case
$(n - m + 1)\cdot m = 13 \times 4 = $ **52** comparisons — for example $T$ = AAAA…A and $P$ = AAAB, where every shift matches three characters before failing.
:::

:::solution (c) The TST
\`\`\`text
b
└ eq: o
      ├ left: a        (from "bat", "bats": a < o)
      │  └ eq: t*      (end of "bat")
      │     └ eq: s*   (end of "bats")
      └ eq: a
         └ eq: t*      (end of "boat")
            └ eq: s*   (end of "boats")
\`\`\`
Nodes: b, o, a, t, s (boats) + a, t, s (bat/bats) = **8 nodes**.
:::

:::solution (d) The trie
Root, then b; under b two branches, o and a. o → a → t → s; a → t → s. Count: root 1 + b 1 + o, a, t, s (4) + a, t, s (3) = **9 nodes**, each carrying 26 pointers — 234 pointer slots for 4 short words.
:::
`,
    quiz: [
      { q: 'Brute-force matching tries how many alignments for a text of length n and pattern of length m?', o: ['n', 'm', 'n − m + 1', 'n · m'], a: 2, w: 'The pattern can start at positions 0 to n − m.' },
      { q: 'Rabin–Karp compares characters only when…', o: ['the first characters match', 'the window hash equals the pattern hash', 'the window is at the end of the text', 'always, at every shift'], a: 1, w: 'Equal hashes may still be a spurious hit, so the characters are then checked.' },
      { q: 'What does the “rolling” hash achieve?', o: ['It avoids collisions completely', 'It updates the window’s hash in O(1) when it slides', 'It sorts the text', 'It compresses the pattern'], a: 1, w: 'Drop the old leading digit, add the new last one.' },
      { q: 'The main disadvantage of a trie is…', o: ['slow search', 'no prefix search', 'large memory use', 'it cannot store duplicates'], a: 2, w: 'Every node reserves a pointer per letter of the alphabet.' },
      { q: 'In a ternary search tree, the eq pointer leads to…', o: ['strings with a smaller next character', 'strings that share this character, continuing with the next one', 'the parent node', 'strings with a larger next character'], a: 1, w: 'eq means “matched this character, move on to the next”.' },
    ],
    exam: String.raw`
- For brute force, show the alignment and count comparisons shift by shift.
- Know the comparison table: hash tables lose order and prefix search; tries are fast but memory-hungry; TSTs combine BST memory use with trie speed.
- For TST insertion, say at each character whether you go left, eq or right.
`,
    practice: 'search',
  },
  {
    id: 'sorting-1',
    part: 5,
    nav: 'Sorting I: bubble, insertion, selection',
    title: 'Sorting I: bubble sort, insertion sort and selection sort',
    short: 'The three simple O(n²) sorts, traced pass by pass on the notes’ arrays, and when each is still useful.',
    source: 'Sorting Algorithms · Bubble Sort; Insertion Sort',
    minutes: 18,
    prereq: ['arrays', 'asymptotic'],
    plain: '**Bubble sort** keeps swapping neighbours that are the wrong way round, so big numbers float to the end. **Insertion sort** works like sorting cards in your hand: pick up the next card and slide it left into place. **Selection sort** finds the smallest and puts it first, then the next smallest, and so on.',
    body: String.raw`
## Why sort?

**Sorting** arranges the elements of a list in order (ascending or descending); the output is a permutation of the input. Sorted data makes many problems much easier: binary search, finding duplicates, merging, and producing reports. Database systems sort constantly.

The notes cover bubble, insertion, merge and quick sort; selection, shell, heap and tree sort are "other types" (heap sort was in Heaps II).

## Bubble sort

Walk through the array comparing **neighbours**, swapping any pair in the wrong order. After the first pass the largest element has "bubbled" to the end; after the second, the second-largest is in place; and so on.

\`\`\`c
void BubbleSort(int A[], int n) {
    for (int pass = n - 1; pass >= 0; pass--) {
        for (int i = 0; i <= pass - 1; i++) {
            if (A[i] > A[i + 1]) {      /* swap elements */
                int temp = A[i];
                A[i] = A[i + 1];
                A[i + 1] = temp;
            }
        }
    }
}
\`\`\`

:::example The notes' array: 6 3 0 5 1
| after pass | array |
|---|---|
| 1 | 3 0 5 1 **6** |
| 2 | 0 3 1 **5 6** |
| 3 | 0 1 **3 5 6** |
| 4 | no swaps → sorted: 0 1 3 5 6 |
:::

Bubble sort is $O(n^2)$ comparisons and slow in practice. Its one advantage: with a "did anything swap?" flag it **detects a sorted array** in a single $O(n)$ pass and stops.

## Insertion sort

Treat the left part of the array as a sorted hand. Take the next element $v$, shift every larger element of the sorted part one place right, and drop $v$ into the gap. After $k$ iterations the first $k + 1$ entries are sorted.

\`\`\`c
void InsertionSort(int A[], int n) {
    int i, j, v;
    for (i = 1; i <= n - 1; i++) {
        v = A[i];
        j = i;
        while (j >= 1 && A[j - 1] > v) {
            A[j] = A[j - 1];
            j--;
        }
        A[j] = v;
    }
}
\`\`\`

(The slide writes the loop test as \`A[j-1] > v && j >= 1\`; checking \`j >= 1\` **first** is the safe order, because it stops before reading \`A[-1]\`.)

:::example The notes' array: 6 8 1 4 5 3 7 2
| take | sorted part after inserting |
|---|---|
| 8 | **6 8** · 1 4 5 3 7 2 |
| 1 | **1 6 8** · 4 5 3 7 2 |
| 4 | **1 4 6 8** · 5 3 7 2 |
| 5 | **1 4 5 6 8** · 3 7 2 |
| 3 | **1 3 4 5 6 8** · 7 2 |
| 7 | **1 3 4 5 6 7 8** · 2 |
| 2 | **1 2 3 4 5 6 7 8** |
:::

Insertion sort is $O(n^2)$ in the worst case (reverse order) but **$O(n)$ on nearly-sorted data**, sorts **in place**, and is **stable** (equal keys keep their order). It is the sort of choice for small or almost-sorted arrays — many fast library sorts switch to it for short pieces.

## Selection sort

For each position $i$ from the left, **find the minimum** of the unsorted part and swap it into position $i$. It always makes about $n^2/2$ comparisons, but at most $n - 1$ swaps — handy when writing to memory is expensive.

@widget sort | simple

| Sort | Worst | Best | Extra space | Notes |
|---|---|---|---|---|
| Bubble | $O(n^2)$ | $O(n)$ with the flag | $O(1)$ | simplest; detects sorted input |
| Insertion | $O(n^2)$ | $O(n)$ | $O(1)$ | great for small or nearly-sorted data |
| Selection | $O(n^2)$ | $O(n^2)$ | $O(1)$ | fewest swaps |
`,
    visual: { widget: 'sort', arg: 'simple', title: 'Bubble, insertion and selection', blurb: 'Watch each simple sort on the notes’ example arrays, with every comparison and swap counted. Try “already sorted” to see bubble and insertion finish early.' },
    worked: String.raw`
:::example Exam-style question
Sort **[29, 10, 14, 37, 13]** into ascending order.

**(a)** With bubble sort: give the array after each pass. How many swaps?
**(b)** With insertion sort: give the array after each insertion.
**(c)** With selection sort: give the array after each round.
**(d)** Which of the three would you use for an array that is already sorted except for one element at the end? Why?
:::

:::solution (a) Bubble sort
| pass | array | swaps in the pass |
|---|---|---|
| 1 | 10 14 29 13 **37** | 3 (29↔10, 29↔14, 37↔13) |
| 2 | 10 14 13 **29 37** | 29 > 13 swap → 1 |
| 3 | 10 13 **14 29 37** | 14 > 13 swap → 1 |
| 4 | 10 13 14 29 37 | none → stop |
**5 swaps** in total.
:::

:::solution (b) Insertion sort
| insert | array |
|---|---|
| 10 | 10 29 · 14 37 13 |
| 14 | 10 14 29 · 37 13 |
| 37 | 10 14 29 37 · 13 |
| 13 | 10 13 14 29 37 |
:::

:::solution (c) Selection sort
| round | minimum of the unsorted part | array |
|---|---|---|
| 1 | 10 (swap with 29) | 10 · 29 14 37 13 |
| 2 | 13 (swap with 29) | 10 13 · 14 37 29 |
| 3 | 14 (already in place) | 10 13 14 · 37 29 |
| 4 | 29 (swap with 37) | 10 13 14 29 · 37 |
:::

:::solution (d) Nearly sorted
**Insertion sort**: every element but the last is already in place, so each takes one comparison; the last one slides left to its spot. About $2n$ steps — $O(n)$. Bubble sort would also need several passes to carry a small last element to the front (it moves left only one place per pass); selection sort always does $O(n^2)$ comparisons.
:::
`,
    quiz: [
      { q: 'After the first pass of bubble sort on [6, 3, 0, 5, 1], the array is…', o: ['[0, 1, 3, 5, 6]', '[3, 0, 5, 1, 6]', '[3, 6, 0, 5, 1]', '[0, 3, 5, 1, 6]'], a: 1, w: 'Each larger neighbour is swapped rightwards; 6 bubbles to the end.' },
      { q: 'Insertion sort on [6, 8, 1, 4]: the array after 1 is inserted is…', o: ['[1, 6, 8, 4]', '[6, 1, 8, 4]', '[1, 4, 6, 8]', '[6, 8, 1, 4]'], a: 0, w: '1 is smaller than 8 and 6, so both shift right and 1 goes to index 0.' },
      { q: 'Which simple sort makes the fewest swaps?', o: ['bubble', 'insertion', 'selection', 'they all make the same'], a: 2, w: 'Selection sort swaps at most once per position: n − 1 swaps.' },
      { q: 'Insertion sort on an already sorted array of n elements takes…', o: ['$O(1)$', '$O(n)$', '$O(n\\log n)$', '$O(n^2)$'], a: 1, w: 'Each new element needs one comparison and no shifts.' },
      { q: 'The one real advantage of bubble sort is…', o: ['it is O(n log n)', 'it uses no comparisons', 'it can detect that the list is already sorted', 'it is stable and fast'], a: 2, w: 'A pass with no swaps proves the list is sorted.' },
    ],
    exam: String.raw`
- Write the array **after each pass** (bubble), **after each insertion** (insertion) or **after each round** (selection), and mark the sorted part.
- Count swaps or comparisons only if asked — but if asked, count carefully pass by pass.
- Know which sorts are in place (all three) and stable (bubble and insertion; selection is not, in its usual form).
`,
    practice: 'sorting',
  },
  {
    id: 'sorting-2',
    part: 5,
    nav: 'Sorting II: merge sort and quick sort',
    title: 'Sorting II: merge sort and quick sort',
    short: 'Divide and conquer twice: split then merge, or partition around a pivot then recurse.',
    source: 'Sorting Algorithms · Merge Sort; Quick Sort',
    minutes: 22,
    prereq: ['sorting-1'],
    plain: '**Merge sort** cuts the list in half again and again until every piece has one item, then zips the pieces back together in order. **Quick sort** picks one item (the pivot), moves everything smaller to its left and everything bigger to its right, and then does the same to each side. Both are “divide and conquer”, and both are far faster than the simple sorts on big lists.',
    body: String.raw`
## Divide and conquer

Both algorithms split the problem into smaller pieces, solve the pieces the same way (recursion), and combine the results. Halving the problem each level gives about $\log_2 n$ levels; if each level costs $O(n)$, the whole sort costs **$O(n\log n)$** — for a million items, about 20 million steps instead of the trillion an $O(n^2)$ sort needs.

## Merge sort

**Merging** two sorted lists is easy: repeatedly take the smaller of the two front items. Merge sort is built on that:

1. If the list has 0 or 1 element, it is sorted.
2. Find the middle: \`mid = (left + right) / 2\`.
3. Merge-sort the left half, \`A[left … mid]\`.
4. Merge-sort the right half, \`A[mid+1 … right]\`.
5. **Merge** the two sorted halves.

:::warn A slip on the slide
Step 4 on the slide reads \`mergeSort(array, mid+left, right)\`; the second half starts at **mid + 1**.
:::

:::example The notes' array: 85 24 63 45 17 31 96 50
**Divide** until single elements: [85 24 63 45] [17 31 96 50] → [85 24] [63 45] [17 31] [96 50] → single items.
**Merge** back up:
| merge | result |
|---|---|
| [85] + [24] | [24 85] |
| [63] + [45] | [45 63] |
| [24 85] + [45 63] | [24 45 63 85] |
| [17] + [31] | [17 31] |
| [96] + [50] | [50 96] |
| [17 31] + [50 96] | [17 31 50 96] |
| [24 45 63 85] + [17 31 50 96] | **[17 24 31 45 50 63 85 96]** |
:::

Merge sort is **$O(n\log n)$ in every case**, is stable, and accesses data sequentially (good for files and linked lists). Its cost: an extra $O(n)$ array for merging.

## Quick sort

Quick sort (also called **partition-exchange sort**) does the hard work *before* recursing:

1. If the part has 0 or 1 element, return.
2. Pick a **pivot** — usually the leftmost element.
3. **Partition**: rearrange so everything smaller than the pivot is on its left and everything larger on its right. The pivot is now in its **final** place.
4. Quick-sort the left part and the right part.

### The slides' animation

The pictures follow a "pivot moves" scheme. On **25 7 27 15 18 30** with pivot 25:

| | array | what happens |
|---|---|---|
| 1 | 25 7 27 15 18 **30** | scan from the right: 30 ≥ 25, move left |
| 2 | 25 7 27 15 **18** 30 | 18 < 25: swap it with the pivot |
| 3 | 18 7 27 15 **25** 30 | now scan from the left: 18, 7 ≤ 25 … 27 > 25: swap with the pivot |
| 4 | 18 7 **25** 15 27 30 | scan from the right: 27 ≥ 25, then 15 < 25: swap |
| 5 | 18 7 15 **25** 27 30 | scanning from the left reaches the pivot: **25 is in place** |

Left part [18 7 15], right part [27 30] — then each is sorted the same way, giving **7 15 18 25 27 30**.

:::warn Keep going until every part has one element
One slide shows 7 18 15 25 27 30 as the finished array, but the left part is not finished there: [18 7 15] still needs partitioning (pivot 18 → [15 7] 18 → [7 15]). The fully sorted result is 7 15 18 25 27 30.
:::

### The code slide's Partition

The implementation slide uses a slightly different partition: \`left\` scans right past keys **≤ pivot**, \`right\` scans left past keys **> pivot**, the two out-of-place keys are swapped, and when the scans cross the pivot is swapped into \`A[right]\`.

\`\`\`c
void Quicksort(int A[], int low, int high) {
    int pivot;
    if (high > low) {                     /* termination condition */
        pivot = Partition(A, low, high);
        Quicksort(A, low, pivot - 1);
        Quicksort(A, pivot + 1, high);
    }
}

int Partition(int A[], int low, int high) {
    int left = low, right = high, pivot_item = A[low];
    while (left < right) {
        while (A[left] <= pivot_item) left++;    /* move left while item <= pivot */
        while (A[right] > pivot_item) right--;   /* move right while item > pivot */
        if (left < right) swap(A, left, right);
    }
    A[low] = A[right];                     /* right is the pivot's final position */
    A[right] = pivot_item;
    return right;
}
\`\`\`

On the same array its first partition gives **15 7 18 25 27 30** — a different arrangement of the left part from the animation, the same pivot position, and the same final result. (A careful implementation also stops \`left\` at \`high\`, so it cannot run off the end when every key is ≤ the pivot.)

@widget sort | divide

### How fast is quick sort?

- **Average case $O(n\log n)$** — the pivot usually lands near the middle, so the parts halve.
- **Worst case $O(n^2)$** — if the pivot is always the smallest or largest key (an already-sorted array with the leftmost pivot!), one part is empty and the other has $n-1$ elements: $n + (n-1) + \dots = O(n^2)$. Choosing a random or median-of-three pivot avoids this in practice.
- Sorts **in place** (only the recursion stack), and is usually the fastest general-purpose sort in practice.

| | Merge sort | Quick sort |
|---|---|---|
| where the work is | in the **merge**, after the recursive calls | in the **partition**, before them |
| worst case | $O(n\log n)$ | $O(n^2)$ |
| average | $O(n\log n)$ | $O(n\log n)$, small constants |
| extra space | $O(n)$ | $O(\log n)$ stack |
| stable | yes | no |
`,
    visual: { widget: 'sort', arg: 'divide', title: 'Merge sort and quick sort', blurb: 'Merge sort splitting and merging the notes’ eight numbers, and quick sort partitioning 25 7 27 15 18 30 — both the slides’ pivot-moving animation and the code slide’s Partition.' },
    worked: String.raw`
:::example Exam-style question
**(a)** Sort **[38, 27, 43, 3, 9, 82, 10]** with merge sort. Show the splits and every merge.
**(b)** Apply one partition step of the **code slide's** quick sort to **[25, 7, 27, 15, 18, 30]**. Give the positions of left and right at each swap and the array afterwards.
**(c)** Why is quick sort with a leftmost pivot $O(n^2)$ on an already-sorted array? How many comparisons does the first partition make on [1, 2, 3, 4, 5, 6]?
:::

:::solution (a) Merge sort
Splits (mid = (left + right) / 2, rounded down): [38 27 43 3] [9 82 10] → [38 27] [43 3] [9 82] [10] → single elements.
Merges:
| merge | result |
|---|---|
| [38] + [27] | [27 38] |
| [43] + [3] | [3 43] |
| [27 38] + [3 43] | [3 27 38 43] |
| [9] + [82] | [9 82] |
| [9 82] + [10] | [9 10 82] |
| [3 27 38 43] + [9 10 82] | **[3 9 10 27 38 43 82]** |
:::

:::solution (b) One Partition, pivot_item = 25
1. \`left\` moves past 25 and 7 and stops at index 2 (27 > 25). \`right\` moves past 30 and stops at index 4 (18 ≤ 25). left < right: **swap A[2] and A[4]** → [25, 7, 18, 15, 27, 30].
2. \`left\` moves past 18 and 15, stops at index 4 (27). \`right\` moves past 27, stops at index 3 (15). Now left (4) > right (3): no swap, the loop ends.
3. A[low] = A[right] = 15 and A[right] = 25 → **[15, 7, 18, 25, 27, 30]**; the pivot is in its final place, index 3.
:::

:::solution (c) The sorted-input trap
With the leftmost pivot 1, nothing is smaller, so the left part is empty and the right part holds all the other $n-1$ keys. The same happens at every level: work $n + (n-1) + \dots + 1 = O(n^2)$. In the first partition of [1, 2, 3, 4, 5, 6], \`right\` walks from 6 all the way down to 1: 6 comparisons on the right scan plus the left scan's 2 (1 ≤ 1, then 2 > 1) — about $n$ comparisons, just to place one element.
:::
`,
    quiz: [
      { q: 'Merging [3, 27, 38, 43] with [9, 10, 82], the first three items written are…', o: ['3, 27, 38', '3, 9, 10', '3, 9, 27', '9, 10, 82'], a: 1, w: 'Take the smaller front item each time: 3, then 9, then 10.' },
      { q: 'Merge sort’s worst-case running time is…', o: ['$O(n)$', '$O(n\\log n)$', '$O(n^2)$', '$O(\\log n)$'], a: 1, w: 'log n levels of splitting, O(n) merging per level, always.' },
      { q: 'After one partition of quick sort, which element is certainly in its final position?', o: ['the first element', 'the pivot', 'the smallest element', 'the middle element'], a: 1, w: 'Everything smaller is left of it and everything larger right of it.' },
      { q: 'Quick sort with a leftmost pivot is slowest on…', o: ['random data', 'already sorted data', 'data with all different keys', 'small arrays'], a: 1, w: 'The pivot is always the minimum, so the partitions are as unbalanced as possible.' },
      { q: 'Which sort needs an extra array as big as the input?', o: ['quick sort', 'insertion sort', 'merge sort', 'heap sort'], a: 2, w: 'Merging needs a temporary array.' },
    ],
    exam: String.raw`
- Merge sort: draw the split tree down to single elements, then the merges back up — one line per merge.
- Quick sort: name the pivot, show the array after each swap, and say where the pivot ends up. Then list the two sub-arrays still to sort.
- If the method is not specified, say which partition scheme you are using; the intermediate arrays differ between schemes but the result does not.
`,
    practice: 'sorting',
  },
];
