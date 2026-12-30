import type { Lesson } from '../../../kit/types';

export const PART1: Lesson[] = [
  {
    id: 'intro',
    part: 1,
    nav: 'Data structures, ADTs and pseudocode',
    title: 'Data structures, abstract data types and pseudocode',
    short: 'What a data structure is, what an ADT promises, and how to write an algorithm any programmer can read.',
    source: 'Introduction to Data Structures and Algorithms',
    minutes: 14,
    plain: 'A **data structure** is a way of arranging data in memory so the jobs you need — finding, adding, removing — are quick. An **abstract data type** is the promise of what operations exist (push, pop…), without saying how they are built. An **algorithm** is the recipe, and **pseudocode** is how we write the recipe so any programmer can follow it.',
    body: String.raw`
## Why arrangement matters

Imagine the KNUST library with its books piled in one heap on the floor. Every book is "stored", but finding one copy of Cormen’s *Introduction to Algorithms* means checking every book. Shelve them by subject and call number and the same search takes seconds. Nothing about the books changed — only how they are **organised**. That is the whole subject of this course.

A **data structure** is a specific way of storing and organising data so that it can be used efficiently. Arrays, linked lists, stacks, queues, trees, hash tables and graphs are all data structures, and each one makes some operations cheap and others expensive. Choosing well is half of programming.

### Linear and non-linear

| | How the data is reached | Examples |
|---|---|---|
| **Linear** | one after another, in a sequence (even if not stored side by side in memory) | arrays, linked lists, stacks, queues |
| **Non-linear** | not in a single sequence: each item can lead to several others | trees, graphs |

:::note Stored versus accessed
A linked list is *linear* even though its nodes can sit anywhere in memory: you still visit them one after another by following pointers. "Linear" is about the order of access, not the addresses.
:::

## Abstract data types

An **abstract data type (ADT)** describes a structure by *what it does*, not *how it is built*. It has two parts:

1. **the data** it holds, and
2. **the operations** allowed on it.

The stack ADT says: data is kept in last-in-first-out order; the operations are push, pop, top, size and isEmpty. It does not say whether the stack lives in an array or a linked list — both work, and the code that *uses* the stack never needs to know. That separation is why ADTs matter: you can swap the implementation later without touching the rest of the program.

:::key ADT = interface, data structure = implementation
"Stack" is the ADT. "An array plus a top index" and "a linked list with pushes at the head" are two data structures that implement it.
:::

## Algorithms

An **algorithm** is a finite, step-by-step procedure for solving a problem. A recipe for jollof, the long-division method from primary school and the steps an ATM follows to dispense cash are all algorithms. Every algorithm is built from three kinds of statement:

- **sequence** — do this, then this;
- **decision (selection)** — if a condition holds do one thing, otherwise another;
- **iteration (repetition)** — repeat some steps while a condition holds.

Two properties matter above all: the algorithm must be **correct** (right answer for every valid input) and **efficient** (no more time and memory than necessary). The next two lessons are about measuring efficiency.

## Pseudocode

**Pseudocode** is a structured, language-free way to write an algorithm. It reads like English but follows a few rules, so a C programmer, a Python programmer and an examiner all read it the same way.

| Construct | Meaning |
|---|---|
| \`SEQUENCE\` | steps done one after another |
| \`WHILE … END WHILE\` | loop with the test at the top |
| \`REPEAT … UNTIL\` | loop with the test at the bottom (runs at least once) |
| \`FOR … END FOR\` | loop over a range |
| \`IF … THEN … ELSE … END IF\` | a decision |
| \`CASE\` | a many-way decision (a generalised IF) |

The rules your lecturer asks for:

1. Write the leading keyword of each line in CAPITALS.
2. One statement per line.
3. Indent to show what is inside what.
4. Stay independent of any programming language — no semicolons, no \`range()\`.
5. Close every multi-line block with an END keyword (END IF, END WHILE, END FOR).

Here is the notes' example — print the even numbers below 10 — in pseudocode and in Python:

:::pair
\`\`\`pseudo
BEGIN
    SET i to 0
    WHILE i < 10
        IF i is even THEN
            PRINT i, "is even"
        END IF
        INCREMENT i
    END WHILE
END
\`\`\`
\`\`\`python
for i in range(0, 10):
    if i % 2 == 0:
        print(i, "is even")
\`\`\`
:::

Notice what pseudocode does *not* say: how to test evenness (\`i % 2 == 0\` in Python) is a detail for the programmer. Pseudocode keeps the logic and drops the syntax — which is exactly why it is easy to read, quick to write, and a natural starting point for documentation.

@widget trace
`,
    visual: { widget: 'trace', title: 'Run pseudocode by hand', blurb: 'Step through three short algorithms — the notes’ even-number loop, finding a maximum, and long division (the class activity) — watching each variable change. This is what a trace table on paper does.' },
    worked: String.raw`
:::example Question
**(a)** Write pseudocode for an algorithm that returns the maximum value in an array $A$ of $n$ numbers.
**(b)** Trace it on $A = [12, 45, 7, 23, 56, 9]$.
**(c)** Classify the statements in your algorithm as sequence, decision or iteration.
:::

:::solution (a) The algorithm
\`\`\`pseudo
FUNCTION FindMax(A, n)
    SET max ← A[0]
    FOR i ← 1 TO n − 1
        IF A[i] > max THEN
            SET max ← A[i]
        END IF
    END FOR
    RETURN max
END FUNCTION
\`\`\`
Start with the first element as the "best so far" — never with 0, which would be wrong for an array of negative numbers.
:::

:::solution (b) The trace
| i | A[i] | A[i] > max? | max |
|---|---|---|---|
| – | – | – | 12 |
| 1 | 45 | yes | 45 |
| 2 | 7 | no | 45 |
| 3 | 23 | no | 45 |
| 4 | 56 | yes | 56 |
| 5 | 9 | no | 56 |

The algorithm returns **56** after looking at each element once.
:::

:::solution (c) The statement types
- \`SET max ← A[0]\` and \`RETURN max\` — **sequence**.
- \`IF A[i] > max THEN … END IF\` — **decision**.
- \`FOR i ← 1 TO n − 1 … END FOR\` — **iteration**.
:::
`,
    quiz: [
      { q: 'A linked list stores its nodes at scattered memory addresses. Is it a linear data structure?', o: ['No — linear means stored side by side in memory', 'Yes — its items are accessed one after another', 'Only if it is a doubly linked list', 'Only if it is sorted'], a: 1, w: 'Linear refers to the order of access. You reach a linked list’s nodes one after another, whatever their addresses.' },
      { q: 'Which describes an abstract data type?', o: ['The memory layout of a structure', 'A set of data plus the operations allowed on it, without the implementation', 'A program written in pseudocode', 'A data structure that cannot be changed'], a: 1, w: 'An ADT declares the data and the operations; how they are built is left to the implementation.' },
      { q: 'Which loop always runs its body at least once?', o: ['`WHILE … END WHILE`', '`FOR … END FOR`', '`REPEAT … UNTIL`', '`IF … END IF`'], a: 2, w: 'REPEAT–UNTIL tests its condition at the bottom, after the body has run.' },
      { q: 'Which line breaks the pseudocode rules in the notes?', o: ['`SET total ← 0`', '`for i in range(n):`', '`END WHILE`', '`IF x > max THEN`'], a: 1, w: '`range()` and the colon are Python syntax. Pseudocode should be independent of any programming language.' },
      { q: 'The two most important properties of an algorithm are…', o: ['length and readability', 'correctness and efficiency', 'recursion and iteration', 'speed of typing and testing'], a: 1, w: 'It must give the right answer, and it must not waste time or memory.' },
    ],
    exam: String.raw`
- When asked to "write pseudocode", use the capitalised keywords and END markers — examiners mark the structure as well as the logic.
- Initialise a running maximum or minimum from the **first element**, not from 0.
- A trace table with one row per loop pass is the clearest way to show an algorithm works; keep a column for every variable that changes.
`,
    practice: 'analysis',
  },
  {
    id: 'analysis',
    part: 1,
    nav: 'Algorithm analysis and growth rates',
    title: 'Algorithm analysis: time, space and growth rate',
    short: 'Count steps, not seconds; focus on the fastest-growing term; know best, average and worst cases.',
    source: 'Algorithm Analysis',
    minutes: 16,
    prereq: ['intro'],
    plain: 'To compare two algorithms we don’t time them on a laptop — that depends on the laptop. We count how many basic steps each takes **as the input gets bigger**. Only the fastest-growing part of that count matters for large inputs, the way the price of the waakye matters and the sachet of water doesn’t.',
    body: String.raw`
## Comparing algorithms fairly

There are many roads from Kumasi to Accra; a good driver picks the one that is fastest for the vehicle and the load. In programming there are usually many algorithms for a job, and **algorithm analysis** is how we choose: we compare their running time (and sometimes memory, or effort to write).

Two tempting measures are both poor:

- **Clock time** depends on the computer, the compiler and what else is running. Measuring is also slow.
- **Lines of code executed** depends on the language and the programmer's style.

So we measure in a way that is independent of both: **count the basic operations** (comparisons, assignments, arithmetic) as a function of the **input size** $n$ — the number of items to sort, the number of records to search, and so on.

:::key Time and space complexity
**Time complexity** says how the number of steps grows with $n$. **Space complexity** says how the extra memory grows with $n$. An ATM that takes hours to give cash is useless however clever it is: the waiting time must stay reasonable as the problem grows.
:::

## Best, average and worst case

The same algorithm can take different numbers of steps on different inputs of the same size. Searching a list of $n$ names one by one:

- **best case** — the name is first: 1 comparison;
- **worst case** — the name is last or missing: $n$ comparisons;
- **average case** — over random inputs, about $n/2$.

Which matters? Usually we want good *typical* behaviour, but for some systems the worst case is what counts: air-traffic software tracking aircraft must never take too long, even on its worst input. The trade-off depends on the problem.

## Growth rate

The **growth rate** is how fast the running time rises as $n$ rises — how the algorithm *scales*. When you buy waakye and a sachet of water, the total is

$$\text{total} = \text{waakye} + \text{water} \approx \text{waakye}$$

because the water is tiny by comparison. Step counts work the same way:

$$n^4 + 2n^2 + 100n + 500 \;\approx\; n^4 \quad\text{for large } n$$

At $n = 100$: $n^4 = 100{,}000{,}000$ while $2n^2 + 100n + 500 = 30{,}500$ — less than 0.04 % of the total. So we keep the **dominant term** and drop the rest.

| Growth | Name | Typical example |
|---|---|---|
| $1$ | constant | add an item to the front of a linked list |
| $\log n$ | logarithmic | binary search in a sorted array |
| $n$ | linear | linear search in an unsorted array |
| $n\log n$ | linearithmic | merge sort |
| $n^2$ | quadratic | bubble sort; comparing every pair |
| $n^3$ | cubic | multiplying two $n\times n$ matrices the schoolbook way |
| $2^n$ | exponential | Towers of Hanoi with $n$ discs |
| $n!$ | factorial | trying every route for the travelling salesman |

The list is in increasing order of growth: **the higher the growth rate, the slower the algorithm on large inputs.** Play with the chart — switch to the log axis to see all of them at once.

@widget growth

## Linear search versus binary search

The notes compare the two on a sorted list of 8 numbers. Linear search may need all **8** comparisons; double the list to 16 and it may need **16** — the work doubles. Binary search checks the middle and throws half away each time: at most **3** checks for 8 items, **4** for 16, **5** for 32. Doubling $n$ adds only one step. That is the difference between $O(n)$ and $O(\log n)$, and it becomes enormous: for a million sorted records, linear search may need a million comparisons, binary search about 20.
`,
    visual: { widget: 'growth', title: 'How fast do the step counts grow?', blurb: 'Every common growth rate on one chart, plus a table of how long each would take at one microsecond per step. Try n = 1,000,000 and compare n log n with n².' },
    worked: String.raw`
:::example Question
A program processes records with three algorithms whose step counts are
$T_A(n) = 50n + 200$, $T_B(n) = 2n^2 + 3n$ and $T_C(n) = 2^n$.

**(a)** Which is fastest for $n = 5$? **(b)** Which is fastest for $n = 1000$? **(c)** At one microsecond per step, how long does $T_C$ take for $n = 50$? **(d)** Give the dominant term of each.
:::

:::solution (a) n = 5
$T_A = 50(5)+200 = 450$, $T_B = 2(25)+15 = 65$, $T_C = 2^5 = 32$. For this tiny input the **exponential** one is quickest — constants dominate when $n$ is small.
:::

:::solution (b) n = 1000
$T_A = 50{,}200$, $T_B = 2{,}003{,}000$, and $T_C = 2^{1000} \approx 10^{301}$. Now **A** wins easily: the growth rate decides once $n$ is large.
:::

:::solution (c) 2⁵⁰ microseconds
$2^{50} \approx 1.13\times10^{15}$ µs $= 1.13\times10^{9}$ s $\approx$ **36 years**.
:::

:::solution (d) Dominant terms
$50n$ for A (linear), $2n^2$ for B (quadratic), $2^n$ for C (exponential). Constants like 50 and 2 do not change the class.
:::
`,
    quiz: [
      { q: 'Why do we count operations instead of timing a program with a stopwatch?', o: ['Counting is more accurate on fast computers', 'Timings depend on the computer, compiler and language; operation counts depend only on the algorithm and n', 'Stopwatches cannot measure milliseconds', 'Operation counts are always smaller'], a: 1, w: 'We want a measure of the algorithm itself, independent of machine and language.' },
      { q: 'What is the dominant term of $n^3 + 1000n^2 + 10^6$?', o: ['$10^6$', '$1000n^2$', '$n^3$', 'They are all equal'], a: 2, w: 'For large enough n, n³ outgrows everything else, however big the constants.' },
      { q: 'A list of names is searched one by one. The name is not in the list. This is the…', o: ['best case', 'average case', 'worst case', 'impossible case'], a: 2, w: 'Every element is checked: n comparisons, the most possible.' },
      { q: 'Doubling n makes a binary search take…', o: ['twice as long', 'four times as long', 'about one more step', 'the same time'], a: 2, w: 'Binary search halves the range each step, so doubling n adds one halving.' },
      { q: 'Which grows fastest?', o: ['$n^2$', '$n\\log n$', '$2^n$', '$n^3$'], a: 2, w: 'Exponential growth eventually beats every polynomial.' },
    ],
    exam: String.raw`
- "Time complexity" questions want a function of $n$, not seconds.
- When asked which algorithm is better, say *for large n* and compare growth rates; mention that constants can win for small inputs.
- Learn the growth-rate ladder in order: $1 < \log n < n < n\log n < n^2 < n^3 < 2^n < n!$.
`,
    practice: 'analysis',
  },
  {
    id: 'asymptotic',
    part: 1,
    nav: 'Big-O, Omega and Theta',
    title: 'Asymptotic notation: Big-O, Omega and Theta',
    short: 'Upper, lower and tight bounds with the c and n₀ definitions, and the rules for loops, nested loops and if-else.',
    source: 'Algorithm Analysis · Asymptotic Notation',
    minutes: 20,
    prereq: ['analysis'],
    plain: '**Big-O** says "it never grows faster than this", **Omega** says "it never grows slower than this", and **Theta** says "it grows exactly like this". To prove one, you find a multiplier $c$ and a starting point $n_0$ after which the inequality always holds.',
    body: String.raw`
## Three ways to bound a function

Write the running time of an algorithm as $f(n)$. **Asymptotic notation** compares $f$ with a simple function $g$ (like $n$, $n^2$, $\log n$) for large $n$, ignoring constants and smaller terms.

### Big-O: an upper bound

$$O(g(n)) = \{\, f(n) : \exists\, c>0,\ n_0>0 \text{ such that } 0 \le f(n) \le c\,g(n) \text{ for all } n \ge n_0 \,\}$$

"From $n_0$ onwards, $f$ never rises above $c$ times $g$." Big-O is used for the **worst case**: searching $n$ student names one by one is $O(n)$, because in the worst case you check all $n$.

To write a Big-O quickly: keep the fastest-growing term and drop its constant. $100n$ is $O(n)$; $n^2 + 100n + 500$ is $O(n^2)$.

:::derive Proof that 3n + 8 is O(n)
We need $c$ and $n_0$ with $3n + 8 \le cn$ for all $n \ge n_0$.
1. Try $c = 4$: we need $3n + 8 \le 4n$, i.e. $8 \le n$.
2. So $c = 4$, $n_0 = 8$ works: for every $n \ge 8$, $3n + 8 \le 4n$.
3. Another valid choice: $c = 11$, $n_0 = 1$, since $3n + 8 \le 3n + 8n = 11n$ for $n \ge 1$.
Any one pair that works is a complete proof.
:::

### Omega: a lower bound

$$\Omega(g(n)) = \{\, f(n) : \exists\, c>0,\ n_0>0 \text{ such that } 0 \le c\,g(n) \le f(n) \text{ for all } n \ge n_0 \,\}$$

"From $n_0$ on, $f$ never drops below $c\,g$." Omega describes the **best case** — the least work the algorithm can do. Example: $f(n) = 100n^2 + 10n + 50$ is $\Omega(n^2)$.

:::derive Proof that 5n² is Ω(n²)
Take $c = 5$, $n_0 = 1$: $5n^2 \le 5n^2$ for every $n \ge 1$. (Any $c \le 5$ works too.)
:::

### Theta: a tight bound

$$\Theta(g(n)) = \{\, f(n) : \exists\, c_1,c_2,n_0>0 \text{ such that } 0 \le c_1 g(n) \le f(n) \le c_2 g(n) \text{ for all } n \ge n_0 \,\}$$

Theta means $f$ is sandwiched between two multiples of $g$ — it grows at **exactly** the rate of $g$. If the Big-O and Omega bounds agree, the function is Theta of that rate. The notes' example: $f(n) = 10n + n$ is both $O(n)$ and $\Omega(n)$, so it is $\Theta(n)$.

:::derive Proof that 10 log₂n + 4 is Θ(log₂n)
- Lower: $10\log_2 n \le 10\log_2 n + 4$ always, so $c_1 = 10$.
- Upper: for $n \ge 2$, $\log_2 n \ge 1$, so $4 \le 4\log_2 n$ and $10\log_2 n + 4 \le 14\log_2 n$; take $c_2 = 14$.
- With $n_0 = 2$: $10\log_2 n \le 10\log_2 n + 4 \le 14\log_2 n$ for all $n \ge 2$.
:::

Try the constants yourself — the chart shades every $n$ where the inequality fails:

@widget bound

:::warn Big-O is not "the worst case" by definition
Strictly, O, Ω and Θ are bounds on *functions*. We usually apply O to the worst-case running time and Ω to the best case, which is why the notes link them — but "O" itself only means "at most this fast-growing".
:::

## Rules of thumb for code

| Code shape | Running time | Why |
|---|---|---|
| a loop running $n$ times with a constant-time body | $O(n)$ | $c \times n$ |
| a loop inside a loop, each $n$ times | $O(n^2)$ | multiply the sizes: $c\,n\cdot n$ |
| statements one after another | add them; keep the biggest | $c_0 + c_1 n + c_2 n^2 = O(n^2)$ |
| if–else | take the costlier branch | the worst case runs the slower branch |
| a loop where $i$ doubles each time | $O(\log n)$ | $i$ reaches $n$ after $\log_2 n$ doublings |

:::example The class activity
\`\`\`python
i = 1
while i * i < n:
    print("find complexity")
    i = i + 1
\`\`\`
After $k$ rounds, $i = k+1$. The loop stops when $i^2 \ge n$, i.e. when $k \approx \sqrt{n}$. So the running time is $O(\sqrt{n})$.
:::

@widget loops
`,
    visual: { widget: 'bound', title: 'Find c and n₀', blurb: 'Pick a claim — 3n + 8 is O(n), 5n² is Ω(n²), 10 log₂n + 4 is Θ(log₂n) — and drag the constants until the inequality holds for every n past n₀.' },
    worked: String.raw`
:::example Question
**(a)** Prove from the definition that $f(n) = 2n^2 + 5n + 3$ is $O(n^2)$.
**(b)** Is $f(n)$ also $\Omega(n^2)$? Hence give its Theta class.
**(c)** Find the time complexity of the code below, giving a reason.

\`\`\`python
for i in range(0, n):          # loop A
    for j in range(0, n):      # loop B
        total = total + i * j
for k in range(0, n):          # loop C
    total = total - k
\`\`\`
:::

:::solution (a) Upper bound
For $n \ge 1$: $5n \le 5n^2$ and $3 \le 3n^2$. So
$$2n^2 + 5n + 3 \le 2n^2 + 5n^2 + 3n^2 = 10n^2.$$
Take $c = 10$, $n_0 = 1$: $f(n) \le 10n^2$ for all $n \ge 1$, so $f(n) = O(n^2)$.
:::

:::solution (b) Lower bound and Theta
For $n \ge 1$, $5n + 3 > 0$, so $2n^2 \le 2n^2 + 5n + 3$. Take $c = 2$, $n_0 = 1$: $f(n) = \Omega(n^2)$.
Both bounds are $n^2$, so $f(n) = \Theta(n^2)$ with $c_1 = 2$, $c_2 = 10$, $n_0 = 1$.
:::

:::solution (c) The code
Loops A and B are nested, each running $n$ times: the body runs $n \times n = n^2$ times — $O(n^2)$. Loop C comes after them and runs $n$ times — $O(n)$. Consecutive parts add: $c_1 n^2 + c_2 n$, and the dominant term gives **$O(n^2)$**.
:::
`,
    quiz: [
      { q: 'Which constants prove $3n + 8 = O(n)$?', o: ['$c = 3$, $n_0 = 1$', '$c = 4$, $n_0 = 8$', '$c = 1$, $n_0 = 100$', 'No constants can'], a: 1, w: '$3n + 8 \\le 4n$ exactly when $n \\ge 8$. With c = 3 it never holds: 3n + 8 > 3n always.' },
      { q: '$f(n) = 7n^3 + 2n$. Which is true?', o: ['$f = O(n^2)$', '$f = \\Omega(n^4)$', '$f = \\Theta(n^3)$', '$f = \\Theta(n)$'], a: 2, w: 'The dominant term is 7n³, so both bounds are n³.' },
      { q: 'Two nested loops each run n times, then a separate loop runs n times. The total is…', o: ['$O(n)$', '$O(2n)$', '$O(n^2)$', '$O(n^3)$'], a: 2, w: 'n² + n, and the n² term dominates.' },
      { q: 'An if–else: the if-branch is one loop of n, the else-branch two nested loops of n. Its worst case is…', o: ['$O(n)$', '$O(n^2)$', '$O(n + n^2)$ which is not allowed', '$O(1)$'], a: 1, w: 'Take the costlier branch for the worst case.' },
      { q: 'In `while i < n: i = i * 2` (starting from i = 1), how many times does the loop run?', o: ['about $n$', 'about $n/2$', 'about $\\log_2 n$', 'about $\\sqrt{n}$'], a: 2, w: 'i takes the values 1, 2, 4, 8, … and passes n after about log₂n doublings.' },
    ],
    exam: String.raw`
- A proof needs **specific numbers**: state $c$ and $n_0$, then show the inequality for all $n \ge n_0$. "Because the dominant term is $n^2$" is the intuition, not the proof.
- Bounding lower-order terms by the leading power for $n \ge 1$ ($5n \le 5n^2$, $3 \le 3n^2$) is the fastest way to find $c$.
- For loops: nested → multiply; consecutive → add, keep the largest; if–else → the costlier branch; halving or doubling → $\log n$.
`,
    practice: 'analysis',
  },
];
