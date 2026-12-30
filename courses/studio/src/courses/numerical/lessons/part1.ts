import type { Lesson } from '../../../kit/types';

export const PART1: Lesson[] = [
  {
    id: 'naive',
    part: 1,
    nav: 'Naive Gaussian elimination',
    title: 'Naive Gaussian elimination: forward elimination and back substitution',
    short: 'Remove the unknowns one column at a time until the system is upper triangular, then solve from the last equation upwards. The multiplier for each row is the entry to remove divided by the pivot.',
    source: 'Lecture 1.1 · Naive Gaussian elimination: forward elimination of unknowns, back substitution; Example 1 (rocket velocity)',
    minutes: 24,
    plain: String.raw`You already solve two equations by subtracting a multiple of one from the other to get rid of an unknown. Gaussian elimination does exactly that, in a fixed order, for any number of equations: use equation 1 to remove $x_1$ from every equation below it, then equation 2 to remove $x_2$ from every equation below *it*, and so on. What is left is a staircase: the last equation has one unknown, the one above it two, and so on. Solve the bottom one and climb back up, substituting as you go. "Naive" only means we never reorder the equations — which, as the next lesson shows, can go badly wrong.`,
    body: String.raw`
## The problem

A set of $n$ simultaneous linear equations in $n$ unknowns,

$$a_{11}x_1 + a_{12}x_2 + \dots + a_{1n}x_n = b_1, \quad \dots, \quad a_{n1}x_1 + a_{n2}x_2 + \dots + a_{nn}x_n = b_n,$$

written as $[A][X] = [C]$. Gaussian elimination has **two steps**:

1. **Forward elimination of unknowns** — remove one unknown at a time until the coefficient matrix is **upper triangular**.
2. **Back substitution** — starting from the last equation, find each unknown in turn.

## Forward elimination

**Step 1.** Equation 1 is the **pivot equation** and $a_{11}$ is the **pivot element**. To remove $x_1$ from row $i$, multiply row 1 by the **multiplier**

$$m_{i1} = \frac{a_{i1}}{a_{11}}$$

and subtract it from row $i$. Every entry of row $i$ changes:

$$a_{ij}' = a_{ij} - m_{i1}\,a_{1j}, \qquad b_i' = b_i - m_{i1}\,b_1 .$$

Do this for rows $2, 3, \dots, n$ and the first column is zero below the pivot.

**Step 2.** Now row 2 is the pivot equation and $a_{22}'$ the pivot; remove $x_2$ from rows $3, \dots, n$ with multipliers $a_{i2}'/a_{22}'$. And so on: there are **$n - 1$ steps** of forward elimination, and at the end the system is upper triangular.

:::key The one-line rule
At step $k$: **multiplier = (entry to remove) ÷ (pivot)**, then **row $i$ ← row $i$ − multiplier × row $k$** — for the right-hand side too.
:::

## Back substitution

The last equation now has one unknown:

$$x_n = \frac{b_n^{(n-1)}}{a_{nn}^{(n-1)}}.$$

Every equation above it has just one new unknown, so

$$x_i = \frac{b_i^{(i-1)} - \sum_{j=i+1}^{n} a_{ij}^{(i-1)}x_j}{a_{ii}^{(i-1)}}, \qquad i = n-1, n-2, \dots, 1 .$$

The superscript counts how many elimination steps have touched that row.

@widget elim | rocket

:::example Example 1 — the rocket's velocity
The velocity of a rocket is 106.8, 177.2 and 279.2 m/s at $t$ = 5, 8 and 12 s. Fitting $v(t) = a_1t^2 + a_2t + a_3$ through the three points gives

$$\begin{bmatrix}25&5&1\\64&8&1\\144&12&1\end{bmatrix}\begin{bmatrix}a_1\\a_2\\a_3\end{bmatrix}=\begin{bmatrix}106.8\\177.2\\279.2\end{bmatrix}.$$

- **Step 1.** Multipliers $64/25 = 2.56$ and $144/25 = 5.76$. Row 2 becomes $[0,\ -4.8,\ -1.56 \mid -96.208]$ and row 3 becomes $[0,\ -16.8,\ -4.76 \mid -335.968]$.
- **Step 2.** Multiplier $-16.8/-4.8 = 3.5$. Row 3 becomes $[0,\ 0,\ 0.7 \mid 0.76]$.
- **Back substitution.** $a_3 = 0.76/0.7 = 1.08571$; $a_2 = (-96.208 + 1.56 \times 1.08571)/(-4.8) = 19.6905$; $a_1 = (106.8 - 5 \times 19.6905 - 1.08571)/25 = 0.290472$.

So $v(t) = 0.290472t^2 + 19.6905t + 1.08571$ for $5 \le t \le 12$, and for example $v(6) = 129.686$ m/s, $v(7.5) = 165.104$, $v(9) = 201.828$ and $v(11) = 252.828$ m/s.
:::

## How much work?

Forward elimination costs about $n^3/3$ multiplications and back substitution about $n^2/2$ (Lecture 1.3 uses these counts). For large $n$ almost all the time goes on forward elimination — doubling the number of equations makes it roughly **eight times** slower.

:::note Why "naive"?
Nothing here ever switches two equations. If a pivot turns out to be zero (or tiny), naive elimination divides by it anyway. Lesson 2 shows the damage and Lesson 3 the cure.
:::
`,
    visual: { widget: 'elim', arg: 'rocket', title: 'Forward elimination and back substitution, step by step', blurb: 'Watch each row operation: the pivot row, the multiplier, the row it changes, then back substitution filling in the unknowns. Try the two systems where naive elimination hits a zero pivot, or type your own numbers.' },
    worked: String.raw`
:::worked Solve $2x_1 + x_2 + x_3 = 4$, $\ 4x_1 + 3x_2 + 3x_3 = 10$, $\ 8x_1 + 7x_2 + 9x_3 = 24$ by naive Gaussian elimination.
:::

:::solution
**Step 1** (pivot $a_{11} = 2$). Multipliers $4/2 = 2$ and $8/2 = 4$:

- Row 2 − 2 × Row 1: $[0,\ 1,\ 1 \mid 2]$.
- Row 3 − 4 × Row 1: $[0,\ 3,\ 5 \mid 8]$.

**Step 2** (pivot $a_{22}' = 1$). Multiplier $3/1 = 3$:

- Row 3 − 3 × Row 2: $[0,\ 0,\ 2 \mid 2]$.

**Back substitution.** $x_3 = 2/2 = 1$; $x_2 = (2 - 1 \times 1)/1 = 1$; $x_1 = (4 - 1 - 1)/2 = 1$. Check in equation 3: $8 + 7 + 9 = 24$ ✓.
:::

:::worked With the rocket polynomial $v(t) = 0.290472t^2 + 19.6905t + 1.08571$, find $v(6), v(7.5), v(9), v(11)$ in one matrix product.
:::

:::solution
Put the powers of each $t$ in a column:

$$\begin{bmatrix}0.290472 & 19.6905 & 1.08571\end{bmatrix}\begin{bmatrix}36 & 56.25 & 81 & 121\\ 6 & 7.5 & 9 & 11\\ 1 & 1 & 1 & 1\end{bmatrix} = \begin{bmatrix}129.686 & 165.104 & 201.828 & 252.828\end{bmatrix}.$$

So the velocities are 129.686, 165.104, 201.828 and 252.828 m/s.
:::
`,
    quiz: [
      { q: 'How many steps of forward elimination does a system of n equations need?', o: ['n', 'n − 1', 'n + 1', 'n²'], a: 1, w: 'Each step clears one column below the diagonal; the last column has nothing below it.' },
      { q: 'At step k, the multiplier for row i is …', o: ['a_kk / a_ik', 'a_ik / a_kk', 'a_ik × a_kk', 'b_i / b_k'], a: 1, w: 'Entry to remove ÷ pivot.' },
      { q: 'After forward elimination the coefficient matrix is …', o: ['diagonal', 'lower triangular', 'upper triangular', 'symmetric'], a: 2, w: 'Zeros below the diagonal.' },
      { q: 'Back substitution starts with …', o: ['the first equation', 'the equation with the largest pivot', 'the last equation', 'any equation'], a: 2, w: 'The last equation has only one unknown left.' },
      { q: 'For the rocket example the multiplier used to clear a₃₁ is …', o: ['2.56', '5.76', '3.5', '0.7'], a: 1, w: '144/25 = 5.76.' },
    ],
    exam: String.raw`
- Write each step as **"Row i − (multiplier) × Row k"** with the multiplier shown as a fraction and a decimal; examiners give method marks for it.
- Keep the right-hand side in the same row operation — the most common slip is updating the matrix but not $b$.
- After back substitution, **check** in one original equation. It costs ten seconds and catches sign errors.
- Know the **formula** for back substitution, not just the procedure: it is often asked for directly.
`,
    practice: 'naive',
  },
  {
    id: 'roundoff',
    part: 1,
    nav: 'Pitfalls: zero pivots, round-off',
    title: 'The pitfalls of naive elimination: division by zero and round-off',
    short: 'A zero pivot stops naive elimination outright, at any step. A tiny pivot is almost as bad: its huge multiplier magnifies the round-off from keeping only a few significant digits.',
    source: 'Lecture 1.1 · Pitfalls of naive Gaussian elimination: division by zero; round-off error; Examples 2 and 3 (six and five significant digits with chopping)',
    minutes: 22,
    prereq: ['naive'],
    plain: String.raw`A computer, like a calculator, keeps only so many digits of each number. Usually that is harmless. But if a pivot is tiny, the multiplier is huge, and the next row becomes the difference of two big, nearly equal numbers — and when you subtract nearly equal numbers, the leading digits cancel and only the doubtful last digits are left. In the notes' Example 3, dropping from six digits to five turns $x_1 = 0.9625$ into $x_1 = 0.625$ when the true answer is 1. And if a pivot is exactly zero, naive elimination simply cannot divide by it.`,
    body: String.raw`
## Pitfall 1 — division by zero

The multiplier divides by the pivot, so a **zero pivot** stops naive elimination. It can happen at the very first step:

$$5x_2 + 6x_3 = 11,\quad 4x_1 + 5x_2 + 7x_3 = 16,\quad 9x_1 + 2x_2 + 3x_3 = 15 \qquad (a_{11} = 0).$$

It can also appear **later**, even when the first pivot is fine. For

$$\begin{bmatrix}5&6&7\\10&12&3\\20&17&19\end{bmatrix}\begin{bmatrix}x_1\\x_2\\x_3\end{bmatrix}=\begin{bmatrix}18\\25\\56\end{bmatrix},$$

step 1 (multipliers 2 and 4) gives rows $[0,\ 0,\ -11 \mid -11]$ and $[0,\ -7,\ -9 \mid -16]$: the new pivot $a_{22}'$ is **zero**. So a zero pivot can turn up at the start of **any** step — and the system still has a perfectly good solution, $x = (1, 1, 1)$.

## Pitfall 2 — round-off

Keeping **$k$ significant digits with chopping** means cutting a number after its $k$-th significant digit (no rounding up): with six digits, $-23377.75$ becomes $-23377.7$; with five, $-23377$.

:::example Example 2 — six significant digits
Solve $20x_1 + 15x_2 + 10x_3 = 45$, $\ -3x_1 - 2.249x_2 + 7x_3 = 1.751$, $\ 5x_1 + x_2 + 3x_3 = 9$ (exact solution $x = (1, 1, 1)$).

- **Step 1.** Multipliers $-3/20 = -0.15$ and $5/20 = 0.25$ give rows $[0,\ 0.001,\ 8.5 \mid 8.501]$ and $[0,\ -2.75,\ 0.5 \mid -2.25]$.
- **Step 2.** The pivot is now **0.001**, so the multiplier is $-2.75/0.001 = -2750$. Row 2 × (−2750) $= [0,\ -2.75,\ -23375 \mid -23377.75]$, chopped to $-23377.7$. Row 3 becomes $[0,\ 0,\ 23375.5 \mid 23375.45]$, chopped to $23375.4$.
- **Back substitution.** $x_3 = 23375.4/23375.5 = 0.999995$; $x_2 = (8.501 - 8.5 \times 0.999995)/0.001 = (8.501 - 8.49995)/0.001 = 1.05$; $x_1 = (45 - 15.75 - 9.99995)/20 = 0.9625$.
:::

:::example Example 3 — five significant digits
The same work with five digits chops $-23377.75$ to $-23377$, so row 3 becomes $[0,\ 0,\ 23375 \mid 23374]$. Then $x_3 = 0.99995$, and $x_2 = (8.501 - 8.4995)/0.001 = 1.5$, and $x_1 = (45 - 22.5 - 9.9995)/20 = 0.625$. **One digit less, and $x_1$ is out by 37.5 %.**
:::

@widget chop | ex2

## Where the error really comes from

1. The tiny pivot 0.001 makes a **huge multiplier**, so the numbers in row 3 grow to about 23 375 — the original sizes (single digits) are swamped.
2. Back substitution then computes $x_2$ from $8.501 - 8.5x_3$: the **difference of two nearly equal numbers**. Their leading digits cancel, leaving only the last one or two, which are exactly the ones round-off has spoiled. Dividing by 0.001 then magnifies that spoiled difference a thousandfold.

:::key The cures
Using **more digits** (double or quad precision) shrinks round-off but does **nothing** for a zero pivot. **Partial pivoting** (next lesson) avoids zero pivots and keeps every multiplier at most 1 in size — it reduces round-off, though it cannot remove it.
:::

:::note Round-off grows with size
Errors made early are carried into every later step, so large systems are more prone to round-off than small ones — one reason iterative methods (Lecture 2.1) are attractive for very large systems.
:::
`,
    visual: { widget: 'chop', arg: 'ex2', title: 'Chop to k digits and watch the answer change', blurb: 'Choose 3 to 8 significant digits, chopping or rounding, with or without pivoting. The table shows the largest error for every choice at once.' },
    worked: String.raw`
:::worked Chop to 4 significant digits: (a) 0.000363636, (b) 23377.75, (c) −8.499575, (d) 1151.0 × 1.566.
:::

:::solution
- (a) The significant digits start at the first 3: **0.0003636**.
- (b) **23370** — four digits are 2, 3, 3, 7; everything after is cut, not rounded.
- (c) **−8.499** (chopping moves toward zero, so −8.4995… becomes −8.499).
- (d) $1151 \times 1.566 = 1802.466$, chopped to **1802**.
:::

:::worked Solve $0.0003x + 1.566y = 1.569$, $\ 0.3454x - 2.436y = 1.018$ with 4-digit chopping, naively. The exact solution is $x = 10$, $y = 1$.
:::

:::solution
**Step 1.** Multiplier $0.3454/0.0003 = 1151.33$, chopped to **1151**.

- $-2.436 - 1151 \times 1.566 = -2.436 - 1802 = -1804.436$, chopped to $-1804$.
- $1.018 - 1151 \times 1.569 = 1.018 - 1805 = -1803.982$, chopped to $-1803$.

**Back substitution.** $y = -1803/-1804 = 0.99944…$, chopped to **0.9994**. Then $x = (1.569 - 1.566 \times 0.9994)/0.0003 = (1.569 - 1.565)/0.0003 = 0.004/0.0003 = 13.33$.

So naive elimination gives $x = 13.33$ instead of 10 — a 33 % error, caused by the tiny pivot 0.0003. (Swapping the two equations first gives $x = 10$, $y = 1$ exactly; see the next lesson.)
:::
`,
    quiz: [
      { q: 'A zero pivot in naive Gaussian elimination can occur …', o: ['only at the first step', 'only at the last step', 'at the start of any step', 'only if the matrix is singular'], a: 2, w: 'The second example has a fine first pivot and a zero second pivot, yet a unique solution.' },
      { q: 'With six significant digits and chopping, 23375.45 becomes …', o: ['23375.5', '23375.4', '23375', '23380'], a: 1, w: 'Keep 2, 3, 3, 7, 5, 4 and cut the rest.' },
      { q: 'In Example 2, why is the multiplier in step 2 so large?', o: ['because b is large', 'because the pivot is 0.001', 'because of chopping', 'because the matrix is symmetric'], a: 1, w: '−2.75/0.001 = −2750.' },
      { q: 'Using more significant digits …', o: ['removes both pitfalls', 'reduces round-off but cannot fix a zero pivot', 'fixes a zero pivot but not round-off', 'makes no difference'], a: 1, w: 'Division by zero needs pivoting, not precision.' },
      { q: 'Subtracting two nearly equal numbers is dangerous because …', o: ['it is slow', 'the leading digits cancel and only the doubtful last digits remain', 'it always gives zero', 'computers cannot subtract'], a: 1, w: 'This is cancellation.' },
    ],
    exam: String.raw`
- When a question says "**$k$ significant digits with chopping**", chop **after every operation** — the multiplier, each product and each difference — not only at the end. Show the chopped values.
- Be ready to **name both pitfalls** and say which cure fixes which: pivoting fixes zero pivots and reduces round-off; extra digits only reduce round-off.
- A favourite short question: "Division by zero during forward elimination means the matrix is …" — the honest answer is "not necessarily singular": the zero-pivot example above has a unique solution.
`,
    practice: 'roundoff',
  },
  {
    id: 'pivoting',
    part: 1,
    nav: 'Partial pivoting, determinants',
    title: 'Gaussian elimination with partial pivoting, and determinants',
    short: 'Before each step, switch up the row with the largest |entry| in the pivot column. It avoids zero pivots, keeps multipliers at most 1, and the pivots then give the determinant — with a sign change for every switch.',
    source: 'Lecture 1.2 · Gaussian elimination with partial pivoting (Example 4); determinant by forward elimination, Theorems 1–3 (Examples 5–7); statements equivalent to det A ≠ 0',
    minutes: 24,
    prereq: ['roundoff'],
    plain: String.raw`Partial pivoting is one extra habit: at the start of each elimination step, look down the current column (from the diagonal down), find the entry that is biggest in size, and swap its row up into the pivot position. A big pivot means small multipliers, and small multipliers mean round-off cannot be blown up. Swapping two equations never changes the answer. As a bonus, once the matrix is triangular, its determinant is just the product of the diagonal entries — flip the sign once for every swap you made.`,
    body: String.raw`
## The rule

Partial pivoting is naive elimination plus **one row switch at the start of each step**. At the start of step $k$, find the largest of

$$|a_{kk}|,\ |a_{k+1,k}|,\ \dots,\ |a_{nk}|.$$

If it is $|a_{pk}|$ in row $p$ ($k \le p \le n$), **switch rows $p$ and $k$** (right-hand side included). Everything else — the multipliers, the row operations and back substitution — is exactly as before.

Because the pivot is now the biggest entry in its column, every multiplier satisfies $|m_{ik}| \le 1$.

:::example Example 4 — the same system, five digits, with pivoting
Solve Example 2's system with five significant digits and chopping, using partial pivoting.

- **Step 1.** Candidates $|20|, |-3|, |5|$: the largest is already in row 1, so no switch. As before, rows 2 and 3 become $[0,\ 0.001,\ 8.5 \mid 8.501]$ and $[0,\ -2.75,\ 0.5 \mid -2.25]$.
- **Step 2.** Candidates $|0.001|, |-2.75|$: the largest is in row 3, so **switch rows 2 and 3**. The multiplier is $0.001/(-2.75) = -0.00036363$, and the last row becomes $[0,\ 0,\ 8.5001 \mid 8.5001]$.
- **Back substitution.** $x_3 = 1$, $x_2 = (-2.25 - 0.5)/(-2.75) = 1$, $x_1 = (45 - 15 - 10)/20 = 1$.

With five digits, pivoting gives the **exact** answer here (the notes point out this is partly luck — pivoting reduces round-off, it does not remove it).
:::

@widget pivot | ex2

:::note Complete pivoting
**Complete** pivoting searches the whole remaining block (rows **and** columns $k$ to $n$) for the largest entry and switches columns too, which reorders the unknowns. It is more work for little extra gain in most problems; Lesson 5 shows it in matrix form.
:::

## Determinants by forward elimination

Two theorems make forward elimination the efficient way to find a determinant:

- **Theorem 1.** Adding or subtracting a multiple of one row to another does **not** change the determinant.
- **Theorem 2.** The determinant of a triangular (or diagonal) matrix is the **product of its diagonal entries**.

So after naive forward elimination, $\det A = \det U = u_{11}u_{22}\cdots u_{nn}$ — the product of the pivots.

- **Theorem 3.** Switching two rows **changes the sign** of the determinant. With partial pivoting and $r$ row switches,

$$\det A = (-1)^r\,u_{11}u_{22}\cdots u_{nn}.$$

:::example Examples 5 and 6
- **Example 5.** For the rocket matrix, forward elimination gave pivots 25, −4.8 and 0.7, so $\det A = 25 \times (-4.8) \times 0.7 = -84$. (The notes print 84.00; the minus sign belongs there.)
- **Example 6.** For $\begin{bmatrix}10&-7&0\\-3&2.099&6\\5&-1&5\end{bmatrix}$, partial pivoting ends with diagonal $10,\ 2.5,\ 6.002$ after **one** row switch, so $\det A = -(10 \times 2.5 \times 6.002) = -150.05$.
:::

:::derive Example 7 — det(A⁻¹) = 1/det(A)
From $AA^{-1} = I$: $\det(A)\det(A^{-1}) = \det(I) = 1$, so $\det(A^{-1}) = 1/\det(A)$.
:::

## What det A ≠ 0 tells you

For an $n \times n$ matrix, $\det A \ne 0$ is equivalent to each of these:

1. $A$ is invertible — $A^{-1}$ exists, and $AA^{-1} = I = A^{-1}A$;
2. $AX = C$ has a **unique** solution;
3. $AX = 0$ has only the solution $X = 0$.

If at some step **every** candidate $|a_{kk}|, \dots, |a_{nk}|$ is zero, no switch can help: the matrix is **singular**.
`,
    visual: { widget: 'pivot', arg: 'ex2', title: 'Partial pivoting with the determinant on the side', blurb: 'See the candidates in each column, the row switch, the elimination and back substitution — and the determinant read off the pivots, with its sign set by the number of switches.' },
    worked: String.raw`
:::worked Solve $5x_2 + 6x_3 = 11$, $\ 4x_1 + 5x_2 + 7x_3 = 16$, $\ 9x_1 + 2x_2 + 3x_3 = 15$ — the system naive elimination cannot start — using partial pivoting.
:::

:::solution
**Step 1.** Candidates $|0|, |4|, |9|$: switch rows 1 and 3 →

$$\begin{bmatrix}9&2&3\\4&5&7\\0&5&6\end{bmatrix}\begin{bmatrix}x_1\\x_2\\x_3\end{bmatrix}=\begin{bmatrix}15\\16\\11\end{bmatrix}.$$

Multipliers $4/9 = 0.44444$ and $0/9 = 0$: row 2 becomes $[0,\ 4.11111,\ 5.66667 \mid 9.33333]$; row 3 is unchanged.

**Step 2.** Candidates $|4.11111|, |5|$: switch rows 2 and 3. Multiplier $4.11111/5 = 0.822222$: the last row becomes $[0,\ 0,\ 0.733333 \mid 0.288889]$.

**Back substitution.** $x_3 = 0.288889/0.733333 = 0.393939$; $x_2 = (11 - 6 \times 0.393939)/5 = 1.72727$; $x_1 = (15 - 2 \times 1.72727 - 3 \times 0.393939)/9 = 1.15152$.

Two switches, so $\det A = (+1) \times 9 \times 5 \times 0.733333 = 33$.
:::

:::worked Find $\det\begin{bmatrix}1&2&3\\2&4&7\\3&5&8\end{bmatrix}$ by forward elimination with partial pivoting.
:::

:::solution
**Step 1.** Largest $|a_{i1}|$ is 3 (row 3): switch rows 1 and 3 (**$r = 1$**). Multipliers $2/3$ and $1/3$ give rows $[0,\ 0.66667,\ 1.66667]$ and $[0,\ 0.33333,\ 0.33333]$.

**Step 2.** Largest is 0.66667, already in place. Multiplier $0.33333/0.66667 = 0.5$: last row $[0,\ 0,\ -0.5]$.

So $\det A = (-1)^1 \times 3 \times 0.66667 \times (-0.5) = 1$. (Check by cofactors: $1(32 - 35) - 2(16 - 21) + 3(10 - 12) = -3 + 10 - 6 = 1$ ✓.)
:::
`,
    quiz: [
      { q: 'At the start of step k, partial pivoting switches row k with the row that has the largest …', o: ['|a_kj| in row k', '|a_ik| for i ≥ k in column k', 'b_i', 'diagonal entry overall'], a: 1, w: 'Look down the pivot column, from the diagonal down.' },
      { q: 'With partial pivoting every multiplier satisfies …', o: ['|m| ≥ 1', '|m| ≤ 1', 'm = 1', 'm > 0'], a: 1, w: 'The pivot is the largest entry in its column.' },
      { q: 'Adding a multiple of one row to another …', o: ['doubles the determinant', 'changes its sign', 'leaves the determinant unchanged', 'makes it zero'], a: 2, w: 'Theorem 1.' },
      { q: 'Forward elimination with 3 row switches ends with diagonal 2, −1, 4. det A = …', o: ['−8', '8', '−24', '24'], a: 1, w: '(−1)³ × 2 × (−1) × 4 = 8.' },
      { q: 'If at some step every candidate in the pivot column is zero, the matrix is …', o: ['diagonal', 'singular', 'positive definite', 'triangular'], a: 1, w: 'No switch can supply a non-zero pivot.' },
    ],
    exam: String.raw`
- State the **candidates** at each step ("$|0.001|, |-2.75|$ → largest in row 3, switch rows 2 and 3") — that sentence earns the pivoting mark.
- Midsem questions often ask for **particular entries of the augmented matrix after step 1 or 2** with 3-digit chopping: work carefully and give exactly the entries asked for.
- For determinants, count the switches and write $(-1)^r$ explicitly; a missing minus sign is the commonest loss.
- Remember the list of statements equivalent to $\det A \ne 0$; true/false questions are built from it.
`,
    practice: 'pivoting',
  },
];
