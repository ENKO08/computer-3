import type { Lesson } from '../../../kit/types';

export const PART3: Lesson[] = [
  {
    id: 'jacobi',
    part: 3,
    nav: 'Jacobi iteration',
    title: 'Jacobi iteration: guess, correct every unknown, repeat',
    short: 'Rewrite equation i for xᵢ and feed in the previous guesses: xᵢ⁽ᵏ⁾ = (bᵢ − Σⱼ≠ᵢ aᵢⱼxⱼ⁽ᵏ⁻¹⁾)/aᵢᵢ. Stop when every relative error is below the tolerance. In matrix form x⁽ᵏ⁾ = T_J x⁽ᵏ⁻¹⁾ + c_J with T_J = −D⁻¹(L + U).',
    source: 'Lecture 2.1 §1.1 · Iterative methods x⁽ᵏ⁾ = Tx⁽ᵏ⁻¹⁾ + c; the Jacobi method; Examples 1 (rocket) and 2; Jacobi in matrix form, Example 3',
    minutes: 22,
    prereq: ['naive'],
    plain: String.raw`Guess the answer, then use each equation to improve one unknown: equation 1, with your current guesses for the others plugged in, tells you a better $x_1$; equation 2 a better $x_2$; and so on. Jacobi does all of these at once from the old guesses, then repeats. If each diagonal number is big compared with the rest of its row, every round brings the guesses closer to the truth. If not, they can run away — the rocket system does exactly that.`,
    body: String.raw`
## Why iterate?

For a large system, elimination costs about $n^3/3$ operations and its round-off errors build up. An **iterative method** starts from a guess $x^{(0)}$ and improves it again and again,

$$x^{(k)} = Tx^{(k-1)} + c,$$

where $T$ is the **iteration matrix** and $c$ a constant vector. You decide how accurate you need the answer and stop there, so you control the round-off error yourself. Each sweep costs only about $n^2$ operations, far fewer when most $a_{ij}$ are zero. The three schemes in these notes build $T$ and $c$ in different ways: **Jacobi**, **Gauss–Seidel** and **SOR**.

## The Jacobi scheme

If every $a_{ii} \ne 0$, solve equation $i$ for $x_i$ and put the **previous** iterate on the right:

$$x_i^{(k)} = \frac{1}{a_{ii}}\Big(b_i - \sum_{j=1,\ j\ne i}^{n} a_{ij}x_j^{(k-1)}\Big), \qquad i = 1, 2, \dots, n.$$

## When to stop

After each iteration compute the **absolute relative approximate error** of every unknown,

$$|\epsilon_a|_i = \left|\frac{x_i^{\text{new}} - x_i^{\text{old}}}{x_i^{\text{new}}}\right| \times 100\%,$$

and stop when every $|\epsilon_a|_i$ is below the tolerance you chose.

:::example Example 1 — the rocket system from (1, 2, 5)
Two iterations on $25x_1 + 5x_2 + x_3 = 106.8$, $64x_1 + 8x_2 + x_3 = 177.2$, $144x_1 + 12x_2 + x_3 = 279.2$.

- **Iteration 1:** $x_1 = (106.8 - 5(2) - 5)/25 = 3.6720$, $x_2 = (177.2 - 64(1) - 5)/8 = 13.525$, $x_3 = 279.2 - 144(1) - 12(2) = 111.2$. Errors 72.76%, 85.21%, 95.50%.
- **Iteration 2:** $x_1 = (106.8 - 5(13.525) - 111.2)/25 = -2.881$, $x_2 = (177.2 - 64(3.672) - 111.2)/8 = -21.126$, $x_3 = 279.2 - 144(3.672) - 12(13.525) = -411.868$. Errors 227.46%, 164.02%, 127.0%.

The true solution is $(0.29048,\ 19.690,\ 1.0858)$: these iterates are running away. (The notes give the largest error after iteration 1 as 108.53%; the three errors show it is 95.50%. They also give 73.0% for $x_3$ in iteration 2, where $|-411.868 - 111.2|/411.868 = 127.0\%$.)
:::

:::example Example 2 — a system that converges, from (1, 0, 1)
$12x_1 + 3x_2 - 5x_3 = 1$, $\ x_1 + 5x_2 + 3x_3 = 28$, $\ 3x_1 + 7x_2 + 13x_3 = 76$.

| $k$ | $x_1$ | $\lvert\epsilon_a\rvert_1$ | $x_2$ | $\lvert\epsilon_a\rvert_2$ | $x_3$ | $\lvert\epsilon_a\rvert_3$ |
|---|---|---|---|---|---|---|
| 1 | 0.50000 | 100% | 4.8000 | 100% | 5.6154 | 82.19% |
| 2 | 1.2231 | 59.12% | 2.1308 | 125.27% | 3.1462 | 78.48% |
| 3 | 0.86154 | 41.96% | 3.4677 | 38.55% | 4.4166 | 28.76% |

In iteration 2, $x_1 = (1 - 3(4.8) + 5(5.6154))/12 = 14.677/12 = 1.2231$. Carried on, the iterates converge to the exact solution $(1, 3, 4)$: 13 sweeps bring every error below 0.05%. (The notes print 67.662% as the first error of $x_1$; it is $|0.5 - 1|/0.5 = 100\%$. They also stop $x_1^{(2)}$ at the numerator 14.677 before dividing by 12, which changes its error but not the 125.27% maximum.)
:::

## Jacobi in matrix form

Split $A = L + D + U$: $D$ holds the diagonal of $A$, and $L$ and $U$ the entries strictly below and strictly above it. These are not the $L$ and $U$ of LU decomposition. Then $Ax = b$ is $Dx = -(L + U)x + b$, and Jacobi is

$$Dx^{(k)} = -(L+U)x^{(k-1)} + b \quad\Longrightarrow\quad x^{(k)} = \underbrace{-D^{-1}(L+U)}_{T_J}\,x^{(k-1)} + \underbrace{D^{-1}b}_{c_J}.$$

:::example Example 3 — the matrix form at work
$A = \begin{bmatrix}5&1&1\\1&5&1\\1&1&5\end{bmatrix}$, $b = (7, 7, 7)$, $x^{(0)} = 0$:

$$T_J = \begin{bmatrix}0&-0.2&-0.2\\-0.2&0&-0.2\\-0.2&-0.2&0\end{bmatrix}, \qquad c_J = \begin{bmatrix}1.4\\1.4\\1.4\end{bmatrix}.$$

All three components stay equal: $1.4,\ 0.84,\ 1.064,\ 0.9744,\ 1.0102,\ 0.9959,\ 1.0016,\ \dots \to 1$. Each sweep multiplies the error by $-0.4$; in fact $x_i^{(k)} = 1 - (-0.4)^k$.
:::

@widget jacobi | dd

:::note Jacobi runs in parallel
Every component of $x^{(k)}$ uses only $x^{(k-1)}$, so all $n$ updates can be computed at the same moment. On modern parallel hardware that is Jacobi's great strength.
:::
`,
    visual: { widget: 'jacobi', arg: 'dd', title: 'Jacobi sweeps, with the error on a log scale', blurb: 'Step through each sweep: every new value uses only the old ones. The error plot shows steady convergence for the diagonally dominant systems and a blow-up for the rocket matrix; T_J, c_J and the spectral radius are shown alongside.' },
    worked: String.raw`
:::worked Perform two Jacobi iterations on $4x_1 + 2x_2 = 1$, $x_1 + x_2 = 2$ from $x^{(0)} = (1, 1)$, giving the errors.
:::

:::solution
$x_1^{(k)} = (1 - 2x_2^{(k-1)})/4$ and $x_2^{(k)} = 2 - x_1^{(k-1)}$.

- **$k = 1$:** $x_1 = (1 - 2)/4 = -0.25$, $x_2 = 2 - 1 = 1$. Errors $|(-0.25 - 1)/(-0.25)| = 500\%$ and $0\%$.
- **$k = 2$:** $x_1 = (1 - 2(1))/4 = -0.25$, $x_2 = 2 - (-0.25) = 2.25$. Errors $0\%$ and $|(2.25 - 1)/2.25| = 55.56\%$.

So $x^{(2)} = (-0.25,\ 2.25)$. The exact solution is $(-1.5,\ 3.5)$. In matrix form, $T_J = \begin{bmatrix}0&-0.5\\-1&0\end{bmatrix}$ and $c_J = (0.25,\ 2)$; check: $T_J(1,1) + c_J = (-0.25,\ 1)$ ✓. A 0% error on one unknown does not mean that unknown has converged.
:::

:::worked Write $T_J$ and $c_J$ for Example 2 and use them to reproduce $x^{(1)}$.
:::

:::solution
$D = \mathrm{diag}(12, 5, 13)$, and dividing each row of $-(L + U)$ by its diagonal entry:

$$T_J = \begin{bmatrix}0&-0.25&0.41667\\-0.2&0&-0.6\\-0.23077&-0.53846&0\end{bmatrix}, \qquad c_J = \begin{bmatrix}1/12\\28/5\\76/13\end{bmatrix} = \begin{bmatrix}0.08333\\5.6\\5.8462\end{bmatrix}.$$

$T_Jx^{(0)} + c_J$ with $x^{(0)} = (1, 0, 1)$: $(0.41667 + 0.08333,\ -0.2 - 0.6 + 5.6,\ -0.23077 + 5.8462) = (0.5,\ 4.8,\ 5.6154)$ ✓. Watch the signs: $-5x_3$ in row 1 becomes $+5/12$.
:::
`,
    quiz: [
      { q: 'In Jacobi iteration, the new value of xᵢ is computed from …', o: ['the newest values of the other unknowns', 'only the previous iterate', 'the exact solution', 'the LU factors'], a: 1, w: 'Every right-hand side uses x⁽ᵏ⁻¹⁾; using new values is Gauss–Seidel.' },
      { q: 'The Jacobi iteration matrix is …', o: ['−D⁻¹(L + U)', '−(L + D)⁻¹U', 'D⁻¹b', '(D + ωL)⁻¹'], a: 0, w: 'From Dx = −(L + U)x + b.' },
      { q: 'One Jacobi sweep for 4x + y = 9, x + 3y = 7 from (0, 0) gives …', o: ['(2.25, 2.333)', '(2.25, 1.583)', '(9, 7)', '(1.75, 1.75)'], a: 0, w: 'x = 9/4 and y = 7/3, both from the old (0, 0). Gauss–Seidel would give y = (7 − 2.25)/3 = 1.583.' },
      { q: 'The stopping test compares, for each unknown, …', o: ['|new − old| / |new| × 100% with the tolerance', 'the residual of the first equation only', 'the determinant with zero', 'new with the exact solution'], a: 0, w: 'The absolute relative approximate error.' },
      { q: 'Jacobi on the rocket system from (1, 2, 5) …', o: ['converges in two iterations', 'runs away, because the matrix is far from diagonally dominant', 'stops on a zero pivot', 'converges to (1, 2, 5)'], a: 1, w: 'Its errors grow: 95.50% after one sweep, 227.46% after two.' },
    ],
    exam: String.raw`
- Start by writing the **rearranged equations**, one per unknown, then tabulate $k$, each $x_i$ and each error.
- In Jacobi, **only old values** go on the right. Using the new $x_1$ when you compute $x_2$ is Gauss–Seidel, and it is the commonest slip.
- Give errors as percentages with the **new** value in the denominator, and state the maximum error at the end of each iteration.
- For matrix-form questions, write $D$, $L$ and $U$ explicitly before forming $T_J = -D^{-1}(L + U)$.
`,
    practice: 'jacobi',
  },
  {
    id: 'gaussseidel',
    part: 3,
    nav: 'Gauss–Seidel and diagonal dominance',
    title: 'Gauss–Seidel: use each new value at once, and know when it converges',
    short: 'Gauss–Seidel uses each updated xⱼ as soon as it is available. Diagonally dominant matrices guarantee convergence; reordering the equations can make or break it. Matrix form: T_GS = −(L + D)⁻¹U, c_GS = (L + D)⁻¹b.',
    source: 'Lecture 2.1 §2.0 · The Gauss–Seidel method; Example 1 (rocket, divergence); diagonal dominance; Examples 2 and 3 (reordering); Example 4; Gauss–Seidel in matrix notation',
    minutes: 24,
    prereq: ['jacobi'],
    plain: String.raw`Gauss–Seidel is Jacobi with one change. As soon as you have a better $x_1$, use it straight away when you work out $x_2$, and so on down the list. Fresher numbers usually mean faster progress, and you need only one copy of the unknowns. The catch is the same as before: unless each diagonal number outweighs the rest of its row, the guesses can run away. Simply writing the same equations in a different order can make the difference.`,
    body: String.raw`
## Use each new value as soon as you have it

$$x_i^{(k)} = \frac{1}{a_{ii}}\Big(b_i - \sum_{j=1}^{i-1} a_{ij}x_j^{(k)} - \sum_{j=i+1}^{n} a_{ij}x_j^{(k-1)}\Big), \qquad i = 1, \dots, n.$$

The unknowns above row $i$ are already updated in this sweep. Those below are still from the last one.

:::example Example 1 — the rocket system diverges
From $(1, 2, 5)$: $x_1 = (106.8 - 5(2) - 5)/25 = 3.6720$, then $x_2 = (177.2 - 64(3.6720) - 5)/8 = -7.8510$ (using the **new** $x_1$), then $x_3 = 279.2 - 144(3.6720) - 12(-7.8510) = -155.36$. Errors 72.76%, 125.47%, 103.22%.

| $k$ | $x_1$ | $x_2$ | $x_3$ |
|---|---|---|---|
| 1 | 3.6720 | −7.8510 | −155.36 |
| 2 | 12.056 | −54.882 | −798.34 |
| 3 | 47.182 | −255.51 | −3448.9 |
| 4 | 193.33 | −1093.4 | −14440 |
| 5 | 800.53 | −4577.2 | −60072 |
| 6 | 3322.6 | −19049 | −249580 |

The true solution is $(0.29048,\ 19.690,\ 1.0858)$. The iterates diverge, with the errors settling near 76% per sweep. (The notes' table gives the iteration-2 error of $x_1$ as 67.542%; it is $|12.056 - 3.672|/12.056 = 69.54\%$, as their worked line says.)
:::

## Diagonal dominance

A pitfall of iterative methods is that they may or may not converge. One class of systems always converges under Gauss–Seidel: those whose matrix is **diagonally dominant**,

$$|a_{ii}| \ \ge\ \sum_{j\ne i}|a_{ij}| \ \text{ for every } i, \qquad\text{and}\qquad |a_{ii}| > \sum_{j\ne i}|a_{ij}| \ \text{ for at least one } i.$$

Many physical systems produce diagonally dominant matrices. If $A$ is not diagonally dominant, the method may or may not converge.

:::note A fine point
Strictly, the guarantee needs strict inequality in every row, or a matrix that does not split into independent blocks. The notes' version is the one exams ask you to check.
:::

:::example Example 2 — a diagonally dominant system, from (1, 0, 1)
$12x_1 + 3x_2 - 5x_3 = 1$, $x_1 + 5x_2 + 3x_3 = 28$, $3x_1 + 7x_2 + 13x_3 = 76$: here $12 > 3 + 5$, $5 > 1 + 3$ and $13 > 3 + 7$.

Iteration 1: $x_1 = (1 - 0 + 5)/12 = 0.5$; $x_2 = (28 - 0.5 - 3)/5 = 4.9$; $x_3 = (76 - 3(0.5) - 7(4.9))/13 = 3.0923$.

| $k$ | $x_1$ | $\lvert\epsilon_a\rvert_1$ | $x_2$ | $\lvert\epsilon_a\rvert_2$ | $x_3$ | $\lvert\epsilon_a\rvert_3$ |
|---|---|---|---|---|---|---|
| 1 | 0.50000 | 100% | 4.9000 | 100% | 3.0923 | 67.662% |
| 2 | 0.14679 | 240.62% | 3.7153 | 31.887% | 3.8118 | 18.876% |
| 3 | 0.74275 | 80.23% | 3.1644 | 17.409% | 3.9708 | 4.0042% |
| 4 | 0.94675 | 21.547% | 3.0281 | 4.5012% | 3.9971 | 0.65798% |
| 5 | 0.99177 | 4.5394% | 3.0034 | 0.82240% | 4.0001 | 0.07499% |
| 6 | 0.99919 | 0.74260% | 3.0001 | 0.11000% | 4.0001 | 0.0010% |

The largest error **rises** to 240.62% at iteration 2, yet the iterates converge to $(1, 3, 4)$. A single bad iteration is not divergence. (The notes print 67.662% as the first error of $x_1$; it is 100%, the same as $x_2$. Their last entry is 0 because both values of $x_3$ round to 4.0001; unrounded they differ by about 0.001%.)
:::

:::example Example 3 — the same equations in another order
Swap the first and third equations: $3x_1 + 7x_2 + 13x_3 = 76$, $x_1 + 5x_2 + 3x_3 = 28$, $12x_1 + 3x_2 - 5x_3 = 1$. Row 1 is no longer dominant ($3 < 7 + 13$), and Gauss–Seidel from $(1, 0, 1)$ diverges:

$x^{(1)} = (21.000,\ 0.80000,\ 50.680)$, $x^{(2)} = (-196.15,\ 14.421,\ -462.30)$, $x^{(3)} = (-1995.0,\ -116.02,\ 4718.1)$, …

(The notes print $x_3^{(1)}$ as 5.0680. It is $(1 - 12(21) - 3(0.8))/(-5) = 50.680$, the value its 98.03% error and the next row both use.)

Reordering can sometimes make a system diagonally dominant, but not always. For $x_1 + x_2 + x_3 = 3$, $2x_1 + 3x_2 + 4x_3 = 9$, $x_1 + 7x_2 + x_3 = 9$ it is impossible: the first equation has no coefficient as large as the other two together.
:::

:::example Example 4 — two iterations on a 2 × 2
$A = \begin{bmatrix}4&2\\1&1\end{bmatrix}$, $b = (1, 2)$, $x^{(0)} = (1, 1)$:

- $k = 1$: $x_1 = (1 - 2(1))/4 = -\tfrac14$, then $x_2 = 2 - (-\tfrac14) = \tfrac94$.
- $k = 2$: $x_1 = (1 - 2 \cdot \tfrac94)/4 = -\tfrac78$, then $x_2 = 2 + \tfrac78 = \tfrac{23}8$.

So $x^{(2)} = (-0.875,\ 2.875)$, against Jacobi's $(-0.25,\ 2.25)$. The exact solution is $(-1.5,\ 3.5)$.
:::

## Gauss–Seidel in matrix notation

With $A = L + D + U$ as before, Gauss–Seidel keeps the lower part on the left:

$$(L + D)x^{(k)} = -Ux^{(k-1)} + b \quad\Longrightarrow\quad T_{GS} = -(L+D)^{-1}U, \qquad c_{GS} = (L+D)^{-1}b.$$

For $A = \begin{bmatrix}5&1&1\\1&5&1\\1&1&5\end{bmatrix}$, $b = (7, 7, 7)$:

$$T_{GS} = \begin{bmatrix}0&-0.2&-0.2\\0&0.04&-0.16\\0&0.032&0.072\end{bmatrix}, \qquad c_{GS} = \begin{bmatrix}1.4\\1.12\\0.896\end{bmatrix},$$

and from $x^{(0)} = 0$: $(1.4, 1.12, 0.896)$, $(0.9968, 1.0214, 0.9964)$, $(0.9964, 1.0014, 1.0004)$, $(0.9996, 1.0000, 1.0001)$, $(1.0000, 1.0000, 1.0000)$. That is four-decimal accuracy in five sweeps; Jacobi is still at 1.0016 after seven.

@widget seidel | dd

:::key Jacobi or Gauss–Seidel?
Gauss–Seidel overwrites each unknown in place, so it needs only one vector of storage. It usually converges faster: for Example 2, $\rho(T_{GS}) = 0.186$ against $\rho(T_J) = 0.544$ (the spectral radius, next lesson), and Gauss–Seidel needs 8 sweeps where Jacobi needs 13. Jacobi's advantage is that all its updates are independent, so they can run in parallel.
:::
`,
    visual: { widget: 'seidel', arg: 'dd', title: 'Jacobi and Gauss–Seidel side by side', blurb: 'The same system, the same start: watch the error of both methods sweep by sweep, check diagonal dominance row by row, and see the reordered system blow up.' },
    worked: String.raw`
:::worked Solve $2x_1 + x_2 + 8x_3 = 28$, $7x_1 + 2x_2 + x_3 = 14$, $x_1 + 9x_2 + 2x_3 = 25$ by Gauss–Seidel from $(0, 0, 0)$, after first reordering the equations so that convergence is guaranteed. Do three iterations.
:::

:::solution
**Reorder.** Put the equation with the large $x_1$ coefficient first, then the one with the large $x_2$, then $x_3$: $7x_1 + 2x_2 + x_3 = 14$, $x_1 + 9x_2 + 2x_3 = 25$, $2x_1 + x_2 + 8x_3 = 28$. Now $7 > 3$, $9 > 3$, $8 > 3$: diagonally dominant.

**Iterate:** $x_1 = (14 - 2x_2 - x_3)/7$, $x_2 = (25 - x_1 - 2x_3)/9$, $x_3 = (28 - 2x_1 - x_2)/8$, always with the newest values.

| $k$ | $x_1$ | $x_2$ | $x_3$ |
|---|---|---|---|
| 1 | 2.0000 | 2.5556 | 2.6806 |
| 2 | 0.88690 | 2.0836 | 3.0178 |
| 3 | 0.97357 | 1.9990 | 3.0067 |

For example, at $k = 1$: $x_2 = (25 - 2 - 0)/9 = 2.5556$ uses the new $x_1 = 2$. The iterates approach the exact solution $(1, 2, 3)$.
:::

:::worked Find $T_{GS}$ and $c_{GS}$ for $A = \begin{bmatrix}4&2\\1&1\end{bmatrix}$, $b = (1, 2)$, and say how fast the error shrinks.
:::

:::solution
$L + D = \begin{bmatrix}4&0\\1&1\end{bmatrix}$, so $(L + D)^{-1} = \begin{bmatrix}1/4&0\\-1/4&1\end{bmatrix}$, and $U = \begin{bmatrix}0&2\\0&0\end{bmatrix}$.

$$T_{GS} = -(L+D)^{-1}U = \begin{bmatrix}0&-0.5\\0&0.5\end{bmatrix}, \qquad c_{GS} = (L+D)^{-1}b = \begin{bmatrix}0.25\\1.75\end{bmatrix}.$$

Check: $T_{GS}(1, 1) + c_{GS} = (-0.25,\ 2.25)$ ✓, as in Example 4. $T_{GS}$ is triangular, so its eigenvalues are its diagonal entries, 0 and 0.5. The error is halved every sweep.
:::
`,
    quiz: [
      { q: 'Gauss–Seidel differs from Jacobi because it …', o: ['uses each new value immediately within the same sweep', 'needs a relaxation factor', 'factors A first', 'only works for 2 × 2 systems'], a: 0, w: 'x₂⁽ᵏ⁾ uses x₁⁽ᵏ⁾, not x₁⁽ᵏ⁻¹⁾.' },
      { q: 'A matrix is diagonally dominant (as defined in the notes) when …', o: ['every |aᵢᵢ| ≥ the sum of the other |aᵢⱼ| in its row, strictly in at least one row', 'its determinant is positive', 'it is symmetric', 'its diagonal is all ones'], a: 0, w: 'Row by row: diagonal against the rest of the row.' },
      { q: 'Is [[3, 7, 13], [1, 5, 3], [12, 3, −5]] diagonally dominant?', o: ['Yes', 'No: row 1 has 3 < 7 + 13', 'No: it is not symmetric', 'Only after pivoting'], a: 1, w: 'It is Example 2 with rows swapped, and Gauss–Seidel then diverges.' },
      { q: 'One Gauss–Seidel sweep for 4x + y = 9, x + 3y = 7 from (0, 0) gives …', o: ['(2.25, 2.333)', '(2.25, 1.583)', '(1.583, 2.25)', '(9, 7)'], a: 1, w: 'x = 9/4 = 2.25, then y = (7 − 2.25)/3 = 1.583.' },
      { q: 'The Gauss–Seidel iteration matrix is …', o: ['−D⁻¹(L + U)', '−(L + D)⁻¹U', '(L + D)⁻¹b', 'I − A'], a: 1, w: 'From (L + D)x⁽ᵏ⁾ = −Ux⁽ᵏ⁻¹⁾ + b.' },
    ],
    exam: String.raw`
- **Check diagonal dominance first**, row by row with numbers. If it fails, see whether reordering the equations fixes it, and say whether convergence is then guaranteed.
- Update in the order $x_1, x_2, x_3$ and **substitute the new values at once**. Show each substitution with numbers.
- Tabulate iterates and percentage errors. An error that grows for one iteration (Example 2) does not prove divergence.
- Matrix form: $T_{GS} = -(L + D)^{-1}U$. For a $2\times2$ it is quickest to invert $L + D$ directly.
`,
    practice: 'gaussseidel',
  },
  {
    id: 'sor',
    part: 3,
    nav: 'SOR and convergence',
    title: 'Successive over-relaxation, and when an iteration converges',
    short: 'SOR stretches each Gauss–Seidel step by a factor ω: xᵢ⁽ᵏ⁾ = (1 − ω)xᵢ⁽ᵏ⁻¹⁾ + ω·(Gauss–Seidel value). ω = 1 is Gauss–Seidel; 1 < ω < 2 over-relaxes. Any scheme x⁽ᵏ⁾ = Tx⁽ᵏ⁻¹⁾ + c converges for every start exactly when Tᵏ → 0, that is when ρ(T) < 1.',
    source: 'Lecture 2.1 §3.0–4.0 · The SOR method and its matrix form; Example 1 (ω = 1.2); a necessary and sufficient condition for convergence, e⁽ᵏ⁾ = Tᵏe⁽⁰⁾',
    minutes: 22,
    prereq: ['gaussseidel'],
    plain: String.raw`Gauss–Seidel takes a step from your old guess towards a better one. SOR takes that step and stretches it: with $\omega = 1.2$ it goes 20% further, betting that the guesses are heading the right way. A well-chosen $\omega$ can cut the number of rounds dramatically. Too large a value overshoots and wobbles, and $\omega = 1$ is plain Gauss–Seidel. Behind all three methods sits one number, the spectral radius of the iteration matrix. If it is below 1 the errors die away, and the smaller it is, the faster they go.`,
    body: String.raw`
## Over-relaxing the Gauss–Seidel step

Write Gauss–Seidel as "old value plus a correction":

$$x_i^{(k)} = x_i^{(k-1)} + \frac{1}{a_{ii}}\Big(b_i - \sum_{j<i} a_{ij}x_j^{(k)} - \sum_{j\ge i} a_{ij}x_j^{(k-1)}\Big).$$

Multiply the correction by a factor $\omega$:

$$x_i^{(k)} = \frac{\omega}{a_{ii}}\Big(b_i - \sum_{j<i} a_{ij}x_j^{(k)} - \sum_{j>i} a_{ij}x_j^{(k-1)}\Big) + (1-\omega)\,x_i^{(k-1)}, \qquad i = 1, \dots, n.$$

This is the **SOR** (successive over-relaxation) method. $\omega$ is the **relaxation factor** or **acceleration parameter**, and lies in $0 < \omega < 2$:

| $\omega$ | name |
|---|---|
| $\omega = 1$ | Gauss–Seidel |
| $0 < \omega < 1$ | under-relaxation |
| $1 < \omega < 2$ | over-relaxation |

In words: compute the Gauss–Seidel value $\tilde x_i$, then move $\omega$ times as far from the old value, $x_i^{\text{new}} = x_i^{\text{old}} + \omega(\tilde x_i - x_i^{\text{old}})$.

## Matrix form

Collecting terms, $(D + \omega L)x^{(k)} = \big((1-\omega)D - \omega U\big)x^{(k-1)} + \omega b$, so

$$T_{SOR} = (D + \omega L)^{-1}\big((1-\omega)D - \omega U\big), \qquad c_{SOR} = \omega(D + \omega L)^{-1}b.$$

The notes write this as $T_{SOR} = \omega(I + \omega D^{-1}L)^{-1}D^{-1}\big((\omega^{-1} - 1)D - U\big)$. Since $(I + \omega D^{-1}L)^{-1}D^{-1} = (D + \omega L)^{-1}$, the two forms are equal.

:::example Example 1 — two SOR sweeps with ω = 1.2
$A = \begin{bmatrix}4&2\\1&1\end{bmatrix}$, $b = (1, 2)$, $x^{(0)} = (1, 1)$.

- $k = 1$: $x_1 = \tfrac{1.2}{4}(1 - 2(1)) + (1 - 1.2)(1) = -0.3 - 0.2 = -0.5$; then $x_2 = 1.2(2 - (-0.5)) - 0.2(1) = 3 - 0.2 = 2.8$.
- $k = 2$: $x_1 = \tfrac{1.2}{4}(1 - 2(2.8)) - 0.2(-0.5) = -1.38 + 0.1 = -1.28$; then $x_2 = 1.2(2 + 1.28) - 0.2(2.8) = 3.936 - 0.56 = 3.376$.

After two sweeps SOR has $(-1.28,\ 3.376)$, Gauss–Seidel $(-0.875,\ 2.875)$ and Jacobi $(-0.25,\ 2.25)$. The exact solution is $(-1.5,\ 3.5)$.
:::

## A necessary and sufficient condition for convergence

For any scheme $x^{(k)} = Tx^{(k-1)} + c$ with exact solution $x$ (so $x = Tx + c$), the error $e^{(k)} = x - x^{(k)}$ satisfies

$$e^{(k)} = Te^{(k-1)} = T^2e^{(k-2)} = \cdots = T^ke^{(0)}.$$

The iterates converge for every starting vector exactly when $T^k \to 0$ as $k \to \infty$, which is the case exactly when the **spectral radius** is below one:

$$\rho(T) = \max_i |\lambda_i(T)| < 1.$$

Each sweep shrinks the error by roughly the factor $\rho(T)$, so the smaller it is, the faster the method converges.

| system | $\rho(T_J)$ | $\rho(T_{GS})$ | best SOR |
|---|---|---|---|
| $\begin{bmatrix}4&2\\1&1\end{bmatrix}$ | 0.7071 | 0.5 | $\rho \approx 0.17$ at $\omega \approx 1.17$ |
| $5, 1, 1$ system | 0.4 | 0.0894 | $\omega \approx 1.02$ |
| Example 2 ($12, 5, 13$) | 0.5439 | 0.1861 | $\omega \approx 1.03$ |
| rocket matrix | 3.33 | 4.15 | — (both diverge) |

For the $2\times2$, $\rho(T_{SOR}) = 0.2$ at $\omega = 1.2$: that is why Example 1 closes in so fast.

:::note Choosing ω (beyond the notes)
The notes leave the best $\omega$ aside. Two facts help. SOR can converge only for $0 < \omega < 2$ (Kahan's theorem). For many matrices met in applications, the $2\times2$ above among them, the best value is $\omega_{opt} = 2/(1 + \sqrt{1 - \rho(T_J)^2})$: here $2/(1 + \sqrt{0.5}) \approx 1.17$. Push $\omega$ too far and it overshoots: at $\omega = 1.9$ the spectral radius is back up to 0.9.
:::

@widget sor | two

:::key Sufficient tests you can check by eye
- $A$ strictly diagonally dominant ⇒ Jacobi and Gauss–Seidel both converge.
- $\|T\| < 1$ in any matrix norm (for example the largest absolute row sum) ⇒ $\rho(T) < 1$ ⇒ convergence.
- $A$ symmetric positive definite ⇒ Gauss–Seidel converges, and so does SOR for every $0 < \omega < 2$.
:::
`,
    visual: { widget: 'sor', arg: 'two', title: 'Slide ω and watch the spectral radius', blurb: 'Drag ω from under- to over-relaxation. The iterates, the curve of ρ(T_SOR) against ω and the bar chart of sweeps-to-converge all update together; ω = 1 is Gauss–Seidel.' },
    worked: String.raw`
:::worked Perform two SOR iterations with $\omega = 1.1$ on $12x_1 + 3x_2 - 5x_3 = 1$, $x_1 + 5x_2 + 3x_3 = 28$, $3x_1 + 7x_2 + 13x_3 = 76$ from $(1, 0, 1)$.
:::

:::solution
Each line: Gauss–Seidel value $\tilde x_i$ (with the newest values), then $x_i = 1.1\,\tilde x_i - 0.1\,x_i^{\text{old}}$.

**$k = 1$**
- $\tilde x_1 = (1 - 3(0) + 5(1))/12 = 0.5$, so $x_1 = 0.55 - 0.1 = 0.45$.
- $\tilde x_2 = (28 - 0.45 - 3(1))/5 = 4.91$, so $x_2 = 5.401 - 0 = 5.401$.
- $\tilde x_3 = (76 - 3(0.45) - 7(5.401))/13 = 2.83408$, so $x_3 = 3.11748 - 0.1 = 3.01748$.

**$k = 2$**
- $\tilde x_1 = (1 - 3(5.401) + 5(3.01748))/12 = -0.009631$, so $x_1 = -0.010594 - 0.045 = -0.05559$.
- $\tilde x_2 = (28 + 0.05559 - 3(3.01748))/5 = 3.80063$, so $x_2 = 4.18069 - 0.5401 = 3.64059$.
- $\tilde x_3 = (76 + 3(0.05559) - 7(3.64059))/13 = 3.89867$, so $x_3 = 4.28853 - 0.30175 = 3.98678$.

$x^{(2)} = (-0.05559,\ 3.64059,\ 3.98678)$, heading for $(1, 3, 4)$. Use the **relaxed** values, not the $\tilde x_i$, in the later formulas.
:::

:::worked For $A = \begin{bmatrix}4&2\\1&1\end{bmatrix}$, find $\rho(T_J)$, $\rho(T_{GS})$ and $\rho(T_{SOR})$ at $\omega = 1.2$. Which method converges fastest?
:::

:::solution
- $T_J = \begin{bmatrix}0&-0.5\\-1&0\end{bmatrix}$: $\lambda^2 - 0.5 = 0$, $\lambda = \pm0.7071$, so $\rho = 0.7071$.
- $T_{GS} = \begin{bmatrix}0&-0.5\\0&0.5\end{bmatrix}$ (triangular): $\lambda = 0, 0.5$, so $\rho = 0.5$.
- $T_{SOR} = (D + 1.2L)^{-1}\big(-0.2D - 1.2U\big) = \begin{bmatrix}0.25&0\\-0.3&1\end{bmatrix}\begin{bmatrix}-0.8&-2.4\\0&-0.2\end{bmatrix} = \begin{bmatrix}-0.2&-0.6\\0.24&0.52\end{bmatrix}$. For a $2\times2$, $\lambda^2 - (\operatorname{tr}T)\lambda + \det T = 0$: $\lambda^2 - 0.32\lambda + 0.04 = 0$. The roots are complex with $|\lambda|^2 = \det T = 0.04$, so $\rho = 0.2$.

All three are below 1, so all converge. SOR is fastest: about 0.2 per sweep, against 0.5 for Gauss–Seidel and 0.71 for Jacobi. Note $\rho(T_{GS}) = \rho(T_J)^2$ here.
:::
`,
    quiz: [
      { q: 'SOR with ω = 1 is …', o: ['Jacobi', 'Gauss–Seidel', 'Newton’s method', 'divergent'], a: 1, w: 'With ω = 1 the (1 − ω) term vanishes.' },
      { q: 'Over-relaxation means …', o: ['0 < ω < 1', 'ω = 1', '1 < ω < 2', 'ω > 2'], a: 2, w: 'Under-relaxation is 0 < ω < 1.' },
      { q: 'The old value is 2 and the Gauss–Seidel value is 3. SOR with ω = 1.5 gives …', o: ['2.5', '3', '3.5', '4.5'], a: 2, w: '2 + 1.5 × (3 − 2) = 3.5.' },
      { q: 'x⁽ᵏ⁾ = Tx⁽ᵏ⁻¹⁾ + c converges for every starting vector exactly when …', o: ['det T = 0', 'ρ(T) < 1, i.e. Tᵏ → 0', 'T is symmetric', 'c = 0'], a: 1, w: 'Because e⁽ᵏ⁾ = Tᵏe⁽⁰⁾.' },
      { q: 'For one system ρ(T_J) = 0.71 and ρ(T_GS) = 0.5. Which converges faster?', o: ['Jacobi', 'Gauss–Seidel', 'They are the same', 'Neither converges'], a: 1, w: 'The error shrinks by about ρ each sweep, so the smaller ρ wins.' },
    ],
    exam: String.raw`
- Write the SOR formula with the $(1 - \omega)x_i^{(k-1)}$ term explicit, and use the **relaxed** values in the later rows of the same sweep.
- Asked whether a scheme converges, find $\rho(T)$. For a $2\times2$, use $\lambda^2 - (\operatorname{tr}T)\lambda + \det T = 0$, or a norm below 1, and quote the condition $\rho(T) < 1$.
- Remember the special values: $\omega = 1$ is Gauss–Seidel, $0 < \omega < 1$ under-relaxation, $1 < \omega < 2$ over-relaxation.
`,
    practice: 'sor',
  },
  {
    id: 'fixedpoint',
    part: 3,
    nav: 'Fixed-point iteration for systems',
    title: 'Nonlinear systems by fixed-point (functional) iteration',
    short: 'Rewrite F(x) = 0 as x = G(x) and iterate x⁽ᵏ⁾ = G(x⁽ᵏ⁻¹⁾). If G maps a box D into itself and every |∂gᵢ/∂xⱼ| ≤ K/n with K < 1, the iteration converges to the unique fixed point in D. The Gauss–Seidel variant uses each new component at once.',
    source: 'Lecture 2.2 §1.1 · Fixed-point method for functions of several variables; the convergence theorem; Examples 1–3 (3 × 3 system, both variants); Exercises 1–4',
    minutes: 24,
    prereq: ['gaussseidel'],
    plain: String.raw`Rewrite each equation so that one unknown stands alone on the left, $x = $ (something in $x, y, z$). Then feed your guess into the right-hand sides, get a new guess, and feed that back in. If the right-hand sides change only a little when their inputs change (all the partial derivatives are small), each round shrinks the error by about the same factor, and the guesses settle on the solution. Using each new value at once, Gauss–Seidel style, usually saves a few rounds.`,
    body: String.raw`
## From F(x) = 0 to x = G(x)

A system of $n$ nonlinear equations $f_1(x_1, \dots, x_n) = 0$, …, $f_n(x_1, \dots, x_n) = 0$ is written $F(x) = 0$ with $F: \mathbb{R}^n \to \mathbb{R}^n$. Transform it into an equivalent **fixed-point problem** $x = G(x)$, often by solving equation $i$ for $x_i$. Then:

1. choose $x^{(0)}$;
2. generate $x^{(k)} = G(x^{(k-1)})$, that is $x_i^{(k)} = g_i\big(x_1^{(k-1)}, \dots, x_n^{(k-1)}\big)$ for $k = 1, 2, \dots$

## When does it converge?

:::key Theorem (fixed points in several variables)
Let $D = \{x : a_i \le x_i \le b_i,\ i = 1, \dots, n\}$. Suppose $G$ is continuous with continuous first partial derivatives on $D$, and $G(x) \in D$ whenever $x \in D$. If a constant $K < 1$ exists with

$$\left|\frac{\partial g_i(x)}{\partial x_j}\right| \le \frac{K}{n} \quad \text{for all } x \in D \text{ and all } i, j,$$

then $G$ has a unique fixed point $p \in D$, the iteration converges to it from any $x^{(0)} \in D$, and

$$\|x^{(k)} - p\|_\infty \le \frac{K^k}{1 - K}\,\|x^{(1)} - x^{(0)}\|_\infty.$$
:::

:::example Examples 1–3 — the notes' 3 × 3 system
$$3x_1 - \cos(x_2x_3) - \tfrac12 = 0, \qquad x_1^2 - 81(x_2 + 0.1)^2 + \sin x_3 + 1.06 = 0, \qquad e^{-x_1x_2} + 20x_3 + \tfrac{10\pi - 3}{3} = 0.$$

**Solve equation $i$ for $x_i$:**
$$x_1 = \tfrac13\cos(x_2x_3) + \tfrac16, \qquad x_2 = \tfrac19\sqrt{x_1^2 + \sin x_3 + 1.06} - 0.1, \qquad x_3 = -\tfrac1{20}e^{-x_1x_2} - \tfrac{10\pi - 3}{60}.$$

**$G$ maps $D = [-1, 1]^3$ into itself:** $|g_1| \le \tfrac12$, $|g_2| \le \tfrac19\sqrt{1 + \sin 1 + 1.06} - 0.1 < 0.09$ (the notes quote the looser $0.90$) and $|g_3| \le \tfrac{e}{20} + \tfrac{10\pi - 3}{60} \approx 0.61$.

**Derivative bounds on $D$:** $|\partial g_1/\partial x_2|$ and $|\partial g_1/\partial x_3| \le \tfrac13\sin 1 = 0.281$; $|\partial g_2/\partial x_1| \le \tfrac{1}{9\sqrt{0.218}} = 0.238$; $|\partial g_2/\partial x_3| \le \tfrac{1}{18\sqrt{0.218}} = 0.119$; $|\partial g_3/\partial x_1|$ and $|\partial g_3/\partial x_2| \le \tfrac{e}{20} = 0.14$. The rest are 0. Every bound is at most $0.281 = K/3$, so $K = 0.843 < 1$. There is a unique solution in $D$, and the iteration finds it.

**Iterating from $(0.1, 0.1, -0.1)$:**

| $k$ | $x_1$ | $x_2$ | $x_3$ | $\lVert x^{(k)} - x^{(k-1)}\rVert_\infty$ |
|---|---|---|---|---|
| 0 | 0.10000000 | 0.10000000 | −0.10000000 | — |
| 1 | 0.49998333 | 0.00944115 | −0.52310127 | 0.423 |
| 2 | 0.49999593 | 0.00002557 | −0.52336331 | $9.4 \times 10^{-3}$ |
| 3 | 0.50000000 | 0.00001234 | −0.52359814 | $2.3 \times 10^{-4}$ |
| 4 | 0.50000000 | 0.00000003 | −0.52359847 | $1.2 \times 10^{-5}$ |
| 5 | 0.50000000 | 0.00000002 | −0.52359877 | $3.1 \times 10^{-7}$ |

The exact root is $p = (0.5,\ 0,\ -\pi/6) = (0.5,\ 0,\ -0.5235987757)$. The theorem's bound for $k = 5$ is $\tfrac{(0.843)^5}{1 - 0.843}(0.423) \approx 1.15$. That is true, but very pessimistic: the actual error is about $2 \times 10^{-8}$.
:::

## The Gauss–Seidel variant

As with linear systems, use each new component as soon as it is computed: $x_1^{(k)} = g_1(x^{(k-1)})$, then $x_2^{(k)} = g_2(x_1^{(k)}, x_2^{(k-1)}, x_3^{(k-1)})$, then $x_3^{(k)} = g_3(x_1^{(k)}, x_2^{(k)}, x_3^{(k-1)})$. For the same system:

| $k$ | $x_1$ | $x_2$ | $x_3$ | $\lVert x^{(k)} - x^{(k-1)}\rVert_\infty$ |
|---|---|---|---|---|
| 1 | 0.49998333 | 0.02222979 | −0.52304613 | 0.423 |
| 2 | 0.49997747 | 0.00002815 | −0.52359807 | $2.2 \times 10^{-2}$ |
| 3 | 0.50000000 | 0.00000004 | −0.52359877 | $2.8 \times 10^{-5}$ |
| 4 | 0.50000000 | 0.00000000 | −0.52359877 | $3.8 \times 10^{-8}$ |

The change is down to $10^{-8}$ in four iterations instead of more than five.

:::example Exercise 1 — does Gauss–Seidel accelerate convergence?
$x^2 - 10x + y^2 + 8 = 0$, $xy^2 + x - 10y + 8 = 0$ becomes $G(x, y) = \Big(\dfrac{x^2 + y^2 + 8}{10},\ \dfrac{xy^2 + x + 8}{10}\Big)$. From $(0, 0)$:

- **Functional iteration:** $(0.8, 0.8)$, $(0.928, 0.9312)$, $(0.972832, 0.97327)$, … It takes 13 iterations to bring the change below $10^{-5}$, reaching $(0.999997, 0.999997)$.
- **Gauss–Seidel variant:** $(0.8, 0.88)$, $(0.94144, 0.967049)$, $(0.982149, 0.990064)$, … It takes 11 iterations.

Both converge to $(1, 1)$, and Gauss–Seidel does accelerate convergence. But both converge only **linearly**: each step cuts the error by a roughly constant factor, about 0.4 for functional iteration and 0.3 for the Gauss–Seidel variant.
:::

@widget fixedpt | ex1

:::warn The rearrangement matters
The same $F(x) = 0$ can be rearranged into many different $G$s; some converge and some do not. The theorem's test is that the partial derivatives of $G$ are small near the root.
:::
`,
    visual: { widget: 'fixedpt', arg: 'ex1', title: 'Fixed-point iteration on the curves f₁ = 0 and f₂ = 0', blurb: 'The two zero curves cross at the root; each iterate is a point that hops towards the crossing. Switch between functional iteration and the Gauss–Seidel variant, and try Exercise 4, where both crawl.' },
    worked: String.raw`
:::worked Exercise 3: starting with $x_0 = y_0 = 1$, use fixed-point iteration on $2x^2 + y^2 = 4.32$, $x^2 - y^2 = 0$, performing 5 iterations.
:::

:::solution
**Rearrange.** From the second equation $y = x$ (taking the positive root), and from the first $x = \sqrt{(4.32 - y^2)/2}$. So $G(x, y) = \big(\sqrt{(4.32 - y^2)/2},\ x\big)$.

**Functional iteration** (both components from the old values):

| $k$ | $x$ | $y$ |
|---|---|---|
| 1 | $\sqrt{1.66} = 1.28841$ | 1 |
| 2 | 1.28841 | 1.28841 |
| 3 | $\sqrt{1.33} = 1.15326$ | 1.28841 |
| 4 | 1.15326 | 1.15326 |
| 5 | $\sqrt{1.495} = 1.22270$ | 1.15326 |

The root is $(1.2, 1.2)$: $2(1.44) + 1.44 = 4.32$ ✓. The iterates swing above and below it, and every two steps the error roughly halves.

**Gauss–Seidel variant:** the new $x$ goes straight into $y$, giving $(1.28841, 1.28841)$, $(1.15326, 1.15326)$, $(1.22270, 1.22270)$, $(1.18849, 1.18849)$, $(1.20572, 1.20572)$. Now the error halves every step, changing sign each time, because $\big|\tfrac{d}{dx}\sqrt{(4.32 - x^2)/2}\big| = 0.5$ at $x = 1.2$.
:::

:::worked Exercise 4: $2x + xy - 1 = 0$, $2y - xy + 1 = 0$ has the unique root $(1, -1)$. Starting from $(0, 0)$, perform 5 iterations of functional iteration and of its Gauss–Seidel variant.
:::

:::solution
Rearrange as $x = (1 - xy)/2$, $y = (xy - 1)/2$.

| $k$ | functional $(x, y)$ | Gauss–Seidel $(x, y)$ |
|---|---|---|
| 1 | (0.5, −0.5) | (0.5, −0.5) |
| 2 | (0.625, −0.625) | (0.625, −0.65625) |
| 3 | (0.69531, −0.69531) | (0.70508, −0.73135) |
| 4 | (0.74173, −0.74173) | (0.75783, −0.77712) |
| 5 | (0.77508, −0.77508) | (0.79446, −0.80870) |

Both crawl towards $(1, -1)$. Adding the equations gives $2x + 2y = 0$, so $y = -x$, and then $(x - 1)^2 = 0$: a **double root**. On the line $y = -x$ the iteration is $x \leftarrow (1 + x^2)/2$, whose slope at $x = 1$ is exactly 1. The theorem's condition $K < 1$ fails at the root, so convergence is slower than linear. Newton's method (next lesson) is compared on this system there.
:::
`,
    quiz: [
      { q: 'Fixed-point iteration for F(x) = 0 first rewrites the system as …', o: ['x = G(x)', 'J h = −F', 'A = LU', 'F(x) = x'], a: 0, w: 'An equivalent fixed-point problem, often by solving equation i for xᵢ.' },
      { q: 'The convergence theorem needs |∂gᵢ/∂xⱼ| ≤ K/n on D, with …', o: ['K < 1, and G mapping D into D', 'K > 1', 'K = n', 'no conditions on G'], a: 0, w: 'Then the fixed point in D is unique and the iteration converges.' },
      { q: 'In the Gauss–Seidel variant, x₂⁽ᵏ⁾ is computed from …', o: ['x₁⁽ᵏ⁻¹⁾ and x₃⁽ᵏ⁻¹⁾', 'x₁⁽ᵏ⁾ (new) and x₃⁽ᵏ⁻¹⁾ (old)', 'x₁⁽ᵏ⁾ and x₃⁽ᵏ⁾', 'the exact root'], a: 1, w: 'New values are used as soon as they exist.' },
      { q: 'For Exercise 1, G(x, y) = ((x² + y² + 8)/10, (xy² + x + 8)/10). From (0, 0) the first iterate is …', o: ['(0.8, 0.8)', '(0.8, 0.88)', '(1, 1)', '(0, 0.8)'], a: 0, w: 'Both components from (0, 0): 8/10 each. Gauss–Seidel would give (0.8, 0.88).' },
      { q: 'Fixed-point iteration near a root where the theorem holds converges …', o: ['quadratically', 'linearly: the error shrinks by a roughly constant factor', 'in one step', 'never'], a: 1, w: 'Newton’s method is the quadratic one.' },
    ],
    exam: String.raw`
- Show the rearranged $G$ first, then tabulate $k$, every component and the change $\|x^{(k)} - x^{(k-1)}\|_\infty$.
- State the stopping rule you use (for example change $< 10^{-5}$ in the $\infty$-norm) and the iteration where it is first met.
- For "does Gauss–Seidel accelerate convergence?", compare the **number of iterations** each variant needs for the same tolerance.
- For the theorem, show both conditions: $G(D) \subseteq D$, and a bound on every partial derivative that gives $K < 1$.
`,
    practice: 'fixedpoint',
  },
  {
    id: 'newton',
    part: 3,
    nav: 'Newton’s method for systems',
    title: 'Newton’s method for nonlinear systems: linearise, solve, repeat',
    short: 'Newton’s method is the fixed-point iteration with G(x) = x − J(x)⁻¹F(x). Each step evaluates F and the Jacobian J, solves J h = −F, and sets x ← x + h. Near a simple root it converges quadratically; the modified method freezes J to save work.',
    source: 'Lecture 2.2 · Newton’s method (G(x) = x − A(x)⁻¹F(x), the quadratic-convergence theorem, A = J); Example 1 (3 × 3 system); Exercises 4–7',
    minutes: 26,
    prereq: ['fixedpoint', 'lu'],
    plain: String.raw`Newton's method replaces the curved equations, near your current guess, by their straight-line (tangent-plane) approximations. It solves that linear system exactly and jumps to the answer. Near a root the straight-line picture is very accurate, so each jump roughly doubles the number of correct digits. The price is that every step needs all the partial derivatives (the Jacobian) and a linear solve, which is where Gaussian elimination comes back in.`,
    body: String.raw`
## Choosing G for fast convergence

Look for a fixed-point function of the form

$$G(x) = x - A(x)^{-1}F(x),$$

with $A(x)$ an $n\times n$ matrix of functions, non-singular at the root. Its fixed points are exactly the solutions of $F(x) = 0$.

:::key Theorem (quadratic convergence)
Let $p$ solve $G(x) = x$. Suppose that near $p$ (for $\|x - p\| < \delta$) every $\partial g_i/\partial x_j$ is continuous, every second derivative $\partial^2 g_i/\partial x_j\partial x_k$ is continuous and bounded by $M$, and

$$\frac{\partial g_i(p)}{\partial x_j} = 0 \quad \text{for all } i, j.$$

Then $x^{(k)} = G(x^{(k-1)})$ converges **quadratically** to $p$ from any start close enough, with $\|x^{(k)} - p\|_\infty \le \tfrac{n^2M}{2}\|x^{(k-1)} - p\|_\infty^2$.
:::

Working out $\partial g_i/\partial x_k = 0$ at $p$ for $G = x - A^{-1}F$ forces $A(p)^{-1}J(p) = I$, so $A(p) = J(p)$. Here $J$ is the **Jacobian matrix**

$$J(x) = \begin{bmatrix}\dfrac{\partial f_1}{\partial x_1}&\cdots&\dfrac{\partial f_1}{\partial x_n}\\\vdots&&\vdots\\\dfrac{\partial f_n}{\partial x_1}&\cdots&\dfrac{\partial f_n}{\partial x_n}\end{bmatrix}, \qquad\text{and}\qquad x^{(k)} = x^{(k-1)} - J\big(x^{(k-1)}\big)^{-1}F\big(x^{(k-1)}\big).$$

## In practice: solve, don't invert

Each step:

1. evaluate $F(x^{(k-1)})$ and $J(x^{(k-1)})$;
2. solve the **linear** system $J(x^{(k-1)})\,h = -F(x^{(k-1)})$ for $h$, by Gaussian elimination;
3. set $x^{(k)} = x^{(k-1)} + h$.

:::example Example 1 — the 3 × 3 system once more
For the system of the last lesson,

$$J(x) = \begin{bmatrix}3 & x_3\sin(x_2x_3) & x_2\sin(x_2x_3)\\ 2x_1 & -162(x_2 + 0.1) & \cos x_3\\ -x_2e^{-x_1x_2} & -x_1e^{-x_1x_2} & 20\end{bmatrix}.$$

From $(0.1, 0.1, -0.1)$:

| $k$ | $x_1$ | $x_2$ | $x_3$ | $\lVert x^{(k)} - x^{(k-1)}\rVert_\infty$ |
|---|---|---|---|---|
| 1 | 0.49986967 | 0.01946685 | −0.52152047 | 0.422 |
| 2 | 0.50001424 | 0.00158859 | −0.52355696 | $1.79 \times 10^{-2}$ |
| 3 | 0.50000011 | 0.00001244 | −0.52359845 | $1.58 \times 10^{-3}$ |
| 4 | 0.50000000 | 0.00000000 | −0.52359878 | $1.24 \times 10^{-5}$ |
| 5 | 0.50000000 | 0.00000000 | −0.52359878 | $7.8 \times 10^{-10}$ |

Once close, each change is roughly the square of the one before (times a constant): $1.6\times10^{-3} \to 1.2\times10^{-5} \to 7.8\times10^{-10}$. The number of correct digits doubles each step. (The notes' $x_1$ column for $k = 1$ to 3 reads 0.50003702, 0.50004593, 0.50000034, and their $x_3$ at $k = 2$ is −0.52355711. These differ slightly from a direct computation, shown here; the last column agrees.)
:::

:::example Exercise 5 — two Newton steps by hand
$F = \big(x^2 - 2x - y + \tfrac12,\ x^2 + 4y^2 - 4\big)$, $J = \begin{bmatrix}2x - 2&-1\\2x&8y\end{bmatrix}$, from $(2, \tfrac14)$.

**Step 1.** $F(2, 0.25) = (0.25,\ 0.25)$ and $J = \begin{bmatrix}2&-1\\4&2\end{bmatrix}$ with $\det J = 8$, so

$$J^{-1}F = \tfrac18\begin{bmatrix}2&1\\-4&2\end{bmatrix}\begin{bmatrix}0.25\\0.25\end{bmatrix} = \begin{bmatrix}0.09375\\-0.0625\end{bmatrix}, \qquad x^{(1)} = (2 - 0.09375,\ 0.25 + 0.0625) = (1.90625,\ 0.3125).$$

**Step 2.** $F(1.90625, 0.3125) = (0.0087891,\ 0.0244141)$ and $J = \begin{bmatrix}1.8125&-1\\3.8125&2.5\end{bmatrix}$ with $\det J = 8.34375$, so

$$J^{-1}F = \tfrac{1}{8.34375}\begin{bmatrix}2.5&1\\-3.8125&1.8125\end{bmatrix}\begin{bmatrix}0.0087891\\0.0244141\end{bmatrix} = \begin{bmatrix}0.0055595\\0.0012875\end{bmatrix}, \qquad x^{(2)} = (1.9006905,\ 0.3112125).$$

**Step 3** gives $x^{(3)} = (1.9006767,\ 0.3112186)$, which is the root to seven decimals.

(The notes use $f_2 = -1.70312$ in step 2, which leads them to $(2.10773,\ 0.68232)$. In fact $f_2 = 1.90625^2 + 4(0.3125)^2 - 4 = 0.0244141$, and the correct $x^{(2)}$ is $(1.90069,\ 0.31121)$.)
:::

@widget newton | ex5

:::example Exercise 6 — two starting points, two roots
$F = (ye^x - 2,\ x^2 + y^2 - 4)$, $J = \begin{bmatrix}ye^x & e^x\\ 2x & 2y\end{bmatrix}$.

- **(a)** From $(-0.6, 3.7)$: $x^{(1)} = (-0.26279,\ 2.39657)$, $x^{(2)} = (-0.03029,\ 2.04390)$. This is closing on the root $(0, 2)$: $2e^0 = 2$ and $0 + 4 = 4$.
- **(b)** From $(1.9, 0.4)$: $x^{(1)} = (1.98928,\ 0.26343)$, $x^{(2)} = (1.98095,\ 0.27578)$. This is closing on the root $(1.98088,\ 0.27590)$.

The circle and the curve $y = 2e^{-x}$ cross twice, and the start decides which crossing Newton finds.
:::

:::example Exercise 7 — full versus modified Newton
$F = (x^2 + y^2 + 0.6y - 0.16,\ x^2 - y^2 + x - 1.6y)$, $J = \begin{bmatrix}2x & 2y + 0.6\\ 2x + 1 & -2y - 1.6\end{bmatrix}$.

- **Full Newton from $(0.6, 0.25)$:** $(0.313866, 0.187146)$, $(0.227020, 0.155013)$, $(0.216839, 0.150670)$.
- **Modified Newton from $(0.3, 0.1)$**, with $J = \begin{bmatrix}0.6&0.8\\1.6&-1.8\end{bmatrix}$ evaluated once and held constant: $(0.225424, 0.155932)$, $(0.217971, 0.150659)$, $(0.216923, 0.150689)$.

The root is $(0.216693,\ 0.150604)$. The modified method saves a Jacobian evaluation, and even the factorisation, at every step (factor $J$ once by LU, then solve cheaply). But it converges only linearly, gaining less than one digit per step. Full Newton, even from the worse start, ends closer after three steps, and its fourth step is accurate to about $3 \times 10^{-8}$.
:::

:::warn When Newton struggles
- **A singular Jacobian at the root** slows Newton to linear convergence. In Exercise 4 ($2x + xy - 1 = 0$, $2y - xy + 1 = 0$) the root $(1, -1)$ is a double root with $\det J(1, -1) = 0$. From $(0, 0)$ Newton only halves the error each step: $(0.5, -0.5)$, $(0.75, -0.75)$, $(0.875, -0.875)$, $(0.9375, -0.9375)$, $(0.96875, -0.96875)$. That is still better than the two fixed-point variants, which reach about 0.78 and 0.79 after five steps.
- **A poor start** can lead to another root, or to no convergence at all.
- **Cost:** each step needs $n^2$ partial derivatives and an $n\times n$ solve (about $n^3/3$ operations). This is why the modified method exists.
:::
`,
    visual: { widget: 'newton', arg: 'ex5', title: 'Newton’s method step by step, on the two zero curves', blurb: 'Each step shows F, the Jacobian, the correction h and the new point, drawn on the curves f₁ = 0 and f₂ = 0. Try both starts of Exercise 6, the singular Exercise 4, and the frozen-Jacobian (modified) method.' },
    worked: String.raw`
:::worked Exercise 4 again, with Newton's method: two steps from $(0, 0)$ for $2x + xy - 1 = 0$, $2y - xy + 1 = 0$. Why is the convergence only linear?
:::

:::solution
$F = (2x + xy - 1,\ 2y - xy + 1)$ and $J = \begin{bmatrix}2 + y & x\\ -y & 2 - x\end{bmatrix}$.

**Step 1.** $F(0, 0) = (-1,\ 1)$ and $J = 2I$, so $h = -F/2 = (0.5,\ -0.5)$ and $x^{(1)} = (0.5,\ -0.5)$.

**Step 2.** $F(0.5, -0.5) = (1 - 0.25 - 1,\ -1 + 0.25 + 1) = (-0.25,\ 0.25)$ and $J = \begin{bmatrix}1.5&0.5\\0.5&1.5\end{bmatrix}$ with $\det J = 2$. Solve $Jh = (0.25,\ -0.25)$: $h = \tfrac12\begin{bmatrix}1.5&-0.5\\-0.5&1.5\end{bmatrix}\begin{bmatrix}0.25\\-0.25\end{bmatrix} = (0.25,\ -0.25)$, so $x^{(2)} = (0.75,\ -0.75)$.

The error goes $1 \to 0.5 \to 0.25$: it halves each step. At the root, $J(1, -1) = \begin{bmatrix}1&1\\1&1\end{bmatrix}$ is **singular**. The theorem needs $J$ non-singular at $p$, so the quadratic convergence is lost at this double root.
:::

:::worked Exercise 6(a): carry out the first Newton step from $(-0.6, 3.7)$ for $ye^x = 2$, $x^2 + y^2 = 4$.
:::

:::solution
$e^{-0.6} = 0.548812$, so $F = (3.7 \times 0.548812 - 2,\ 0.36 + 13.69 - 4) = (0.030604,\ 10.05)$ and

$$J = \begin{bmatrix}ye^x & e^x\\2x & 2y\end{bmatrix} = \begin{bmatrix}2.030604 & 0.548812\\ -1.2 & 7.4\end{bmatrix}, \qquad \det J = 15.026470 + 0.658574 = 15.685044.$$

$h = -J^{-1}F = -\dfrac{1}{15.685044}\begin{bmatrix}7.4 & -0.548812\\ 1.2 & 2.030604\end{bmatrix}\begin{bmatrix}0.030604\\10.05\end{bmatrix} = -\dfrac{1}{15.685044}\begin{bmatrix}-5.289091\\20.444295\end{bmatrix} = \begin{bmatrix}0.337206\\-1.303426\end{bmatrix}.$

So $x^{(1)} = (-0.6 + 0.337206,\ 3.7 - 1.303426) = (-0.262794,\ 2.396574)$. The second step gives $(-0.030288,\ 2.043899)$.
:::
`,
    quiz: [
      { q: 'Each Newton step for a system solves …', o: ['J(x⁽ᵏ⁻¹⁾) h = −F(x⁽ᵏ⁻¹⁾), then x⁽ᵏ⁾ = x⁽ᵏ⁻¹⁾ + h', 'F(x) = h', 'x = G(x) once', 'J h = F, then x⁽ᵏ⁾ = x⁽ᵏ⁻¹⁾ + h'], a: 0, w: 'The sign matters: h = −J⁻¹F.' },
      { q: 'Entry (i, j) of the Jacobian is …', o: ['∂fⱼ/∂xᵢ', '∂fᵢ/∂xⱼ', 'fᵢ(xⱼ)', '∂²fᵢ/∂xⱼ²'], a: 1, w: 'Row i holds the partial derivatives of fᵢ.' },
      { q: 'For F = (x² − 2x − y + ½, x² + 4y² − 4) at (2, ¼), F equals …', o: ['(0.25, 0.25)', '(0.5, 0)', '(0, 0.25)', '(−0.25, 0.25)'], a: 0, w: '4 − 4 − 0.25 + 0.5 = 0.25 and 4 + 0.25 − 4 = 0.25.' },
      { q: 'Near a simple root (non-singular J), Newton’s method converges …', o: ['linearly', 'quadratically', 'only with ω > 1', 'only for 2 × 2 systems'], a: 1, w: 'The correct digits roughly double each step.' },
      { q: 'In the modified Newton method the Jacobian is …', o: ['recomputed twice per step', 'evaluated once and held constant', 'replaced by the identity', 'never needed'], a: 1, w: 'Cheaper steps, but only linear convergence.' },
    ],
    exam: String.raw`
- Write $F$ and $J$ **symbolically first**, then substitute numbers. One wrong partial derivative spoils every step.
- For a $2\times2$, use $J^{-1} = \tfrac{1}{\det J}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}$ and show $\det J$. For a $3\times3$, solve $Jh = -F$ by elimination.
- **Check each step:** $F$ at the new point should be much smaller. In Exercise 5 it falls from 0.25 to about 0.02, then to $4\times10^{-5}$. If it does not, look for an arithmetic slip, as in the notes' second step.
- "Compare full and modified Newton" questions want both tables **and** a sentence on cost per step against speed of convergence.
`,
    practice: 'newton',
  },
];
