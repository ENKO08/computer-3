import type { Lesson } from '../../../kit/types';

export const PART2: Lesson[] = [
  {
    id: 'lu',
    part: 2,
    nav: 'LU decomposition',
    title: 'LU decomposition: A = LU, then Lz = b and Ux = z',
    short: 'Forward elimination already contains a factorisation: U is the triangular matrix it leaves and L holds its multipliers. Solve Lz = b forwards, then Ux = z backwards — and reuse L and U for every new right-hand side.',
    source: 'Lecture 1.3 · LU decomposition: when it beats Gaussian elimination; Doolittle and Crout; Examples 1 and 2 (rocket matrix)',
    minutes: 24,
    prereq: ['naive'],
    plain: String.raw`Gaussian elimination does two jobs at once: it reshapes the matrix into a triangle and it drags the right-hand side along. LU decomposition separates them. Do the elimination once on $A$ alone and write down two things: the triangle it leaves ($U$) and the multipliers you used ($L$). Then for any right-hand side $b$, two quick triangle solves finish the job: first $Lz = b$ from the top down, then $Ux = z$ from the bottom up. If you need to solve with the same $A$ many times — as you must to find an inverse — that saving is huge.`,
    body: String.raw`
## The idea

If naive forward elimination can be done on a non-singular $A$, then

$$A = LU,$$

where $L$ is **unit lower triangular** (ones on the diagonal) and $U$ is **upper triangular**. To solve $Ax = b$, write $LUx = b$ and put $z = Ux$:

$$\text{(1)}\quad Lz = b \quad\text{(forward substitution)}, \qquad \text{(2)}\quad Ux = z \quad\text{(back substitution)}.$$

## Where L and U come from

1. **U** is exactly the matrix left at the end of naive forward elimination.
2. **L** has 1s on its diagonal, and below the diagonal the **multipliers** that made each entry of $U$ zero: $\ell_{ij} = m_{ij}$.

:::example Example 1 — decomposing the rocket matrix
For $A = \begin{bmatrix}25&5&1\\64&8&1\\144&12&1\end{bmatrix}$, forward elimination used $m_{21} = 2.56$, $m_{31} = 5.76$ and $m_{32} = 3.5$, so

$$L = \begin{bmatrix}1&0&0\\2.56&1&0\\5.76&3.5&1\end{bmatrix}, \qquad U = \begin{bmatrix}25&5&1\\0&-4.8&-1.56\\0&0&0.7\end{bmatrix},$$

and multiplying out confirms $LU = A$.
:::

:::example Example 2 — solving with L and U
For $b = (106.8,\ 177.2,\ 279.2)$:

- **Forward:** $z_1 = 106.8$; $z_2 = 177.2 - 2.56(106.8) = -96.208$; $z_3 = 279.2 - 5.76(106.8) - 3.5(-96.208) = 0.76$.
- **Back:** $x_3 = 0.76/0.7 = 1.08571$; $x_2 = (-96.208 + 1.56 \times 1.08571)/(-4.8) = 19.6905$; $x_1 = (106.8 - 5 \times 19.6905 - 1.08571)/25 = 0.290472$.

Notice $z$ is exactly the right-hand side that Gaussian elimination produced — no coincidence: $Lz = b$ replays the same row operations on $b$.
:::

:::warn Round early, pay later
The notes round $z_2$ to $-96.21$ before using it, which pushes $z_3$ to $0.735$ and gives $x = (0.2900,\ 19.70,\ 1.050)$. Carried with the digits above, $z_3 = 0.76$ and $x$ agrees with Example 1. Keep at least six significant figures until the end.
:::

@widget lu | rocket

## The general algorithm (Doolittle and Crout)

Matching entries of $A = LU$ gives $a_{ij} = \sum_{k=1}^{\min(i,j)} \ell_{ik}u_{kj}$: $n^2$ equations for $n^2 + n$ unknowns, so fix one diagonal. For $k = 1, \dots, n$:

$$\ell_{kk}u_{kk} = a_{kk} - \sum_{m=1}^{k-1}\ell_{km}u_{mk},$$
$$\ell_{ik} = \frac{1}{u_{kk}}\Big(a_{ik} - \sum_{m=1}^{k-1}\ell_{im}u_{mk}\Big)\ (i > k), \qquad u_{kj} = \frac{1}{\ell_{kk}}\Big(a_{kj} - \sum_{m=1}^{k-1}\ell_{km}u_{mj}\Big)\ (j > k).$$

With $\ell_{kk} = 1$ this is **Doolittle** (the version above); with $u_{kk} = 1$ it is **Crout**.

## When is LU worth it?

| task | Gaussian elimination | LU decomposition |
|---|---|---|
| one system | $\dfrac{n^3}{3} + \dfrac{n^2}{2}$ | $\dfrac{n^3}{3} + n^2$ |
| inverse ($n$ systems, same $A$) | $n\Big(\dfrac{n^3}{3} + \dfrac{n^2}{2}\Big) = \dfrac{n^4}{3} + \dfrac{n^3}{2}$ | $\dfrac{n^3}{3} + n\cdot n^2 = \dfrac{4n^3}{3}$ |

For a single system Gaussian elimination is marginally cheaper. But when the **same $A$ meets many right-hand sides**, LU decomposes once and pays only $\approx n^2$ per new $b$ — for the inverse, $\tfrac{4n^3}{3}$ against $\tfrac{n^4}{3}$.
`,
    visual: { widget: 'lu', arg: 'rocket', title: 'L fills with multipliers while U takes shape', blurb: 'Step through the decomposition, then the forward solve for z and the back solve for x. Below, compare operation counts as n grows.' },
    worked: String.raw`
:::worked Find the LU decomposition of $A = \begin{bmatrix}2&1&1\\4&3&3\\8&7&9\end{bmatrix}$ and use it to solve $Ax = (4,\ 10,\ 24)$.
:::

:::solution
**Decompose.** Step 1 multipliers $4/2 = 2$ and $8/2 = 4$ give rows $[0,1,1]$ and $[0,3,5]$; step 2 multiplier $3/1 = 3$ gives $[0,0,2]$. So

$$L = \begin{bmatrix}1&0&0\\2&1&0\\4&3&1\end{bmatrix}, \qquad U = \begin{bmatrix}2&1&1\\0&1&1\\0&0&2\end{bmatrix}.$$

**Forward, $Lz = b$:** $z_1 = 4$; $z_2 = 10 - 2(4) = 2$; $z_3 = 24 - 4(4) - 3(2) = 2$.

**Back, $Ux = z$:** $x_3 = 2/2 = 1$; $x_2 = 2 - 1 = 1$; $x_1 = (4 - 1 - 1)/2 = 1$.
:::

:::worked Solve the lower triangular system $\begin{bmatrix}2&0&0&0\\2&-4&0&0\\-3&-7&6&0\\-12&-8&-4&3\end{bmatrix}x = (5,\ 3,\ 10,\ 12)$ by forward substitution (a midsem-style question).
:::

:::solution
- $2x_1 = 5 \Rightarrow x_1 = 5/2$.
- $2(5/2) - 4x_2 = 3 \Rightarrow -4x_2 = -2 \Rightarrow x_2 = 1/2$.
- $-3(5/2) - 7(1/2) + 6x_3 = 10 \Rightarrow 6x_3 = 10 + 7.5 + 3.5 = 21 \Rightarrow x_3 = 7/2$.
- $-12(5/2) - 8(1/2) - 4(7/2) + 3x_4 = 12 \Rightarrow 3x_4 = 12 + 30 + 4 + 14 = 60 \Rightarrow x_4 = 20$.

So $x = (5/2,\ 1/2,\ 7/2,\ 20)$. Keep the signs as you move $-30 - 4 - 14$ across.
:::
`,
    quiz: [
      { q: 'In Doolittle’s LU decomposition, the diagonal of L is …', o: ['the pivots', 'all ones', 'all zeros', 'the diagonal of A'], a: 1, w: 'L is unit lower triangular; with ones on U’s diagonal instead it is Crout.' },
      { q: 'The entries of L below the diagonal are …', o: ['the pivots', 'the multipliers from forward elimination', 'the entries of A', 'the negatives of U'], a: 1, w: 'ℓᵢⱼ = mᵢⱼ.' },
      { q: 'To solve Ax = b with A = LU you solve …', o: ['Ux = b then Lz = x', 'Lz = b by forward substitution, then Ux = z by back substitution', 'Lx = Ub', 'L and U separately for x'], a: 1, w: 'Forward first, then back.' },
      { q: 'LU is clearly better than Gaussian elimination when …', o: ['there is only one right-hand side', 'the same A is solved with many right-hand sides', 'A is 2 × 2', 'A has a zero pivot'], a: 1, w: 'Decompose once, then each b costs only ≈ n².' },
      { q: 'Approximate cost of the inverse by LU:', o: ['n²', 'n³/3', '4n³/3', 'n⁴/3'], a: 2, w: 'n³/3 to decompose plus n solves of ≈ n² each.' },
    ],
    exam: String.raw`
- When asked for $L$ and $U$, show the elimination **with each multiplier labelled** ($m_{21} = \dots$): those numbers *are* $L$.
- Always state the two stages by name: **forward substitution** for $Lz = b$, **back substitution** for $Ux = z$. Multiple-choice questions test exactly that order.
- If a question gives $L$ and $U$ already, do not redo the decomposition — go straight to the two solves.
- Carry six significant figures through $z$; the notes' own example shows how early rounding moves the answer.
`,
    practice: 'lu',
  },
  {
    id: 'inverse',
    part: 2,
    nav: 'Inverses, many right-hand sides',
    title: 'Many right-hand sides, the inverse, and elimination as matrices',
    short: 'Factor A once and reuse it: for AX = B, for each column of A⁻¹ (solve Ax = eⱼ), and for determinants. Written as matrices, elimination is MA = U with M built from row swaps Pₖ and multiplier matrices Mₖ (and column swaps Qₖ for complete pivoting).',
    source: 'Lecture 1.3 §1.2–1.4 (Gaussian transformation matrices; partial and complete pivoting, Example 3; inverse by LU) and Lecture 1.4 §1–3 (multiple right-hand sides, inverse, determinant from the factorisation)',
    minutes: 26,
    prereq: ['lu', 'pivoting'],
    plain: String.raw`Once a matrix is factored, every further system with that matrix is cheap. That idea answers three questions at once. Many right-hand sides? Factor once, then two triangle solves each. The inverse? Its columns are just the solutions for the right-hand sides $(1,0,0)$, $(0,1,0)$, $(0,0,1)$. The determinant? It is sitting on the diagonal of $U$ — times $-1$ for every row (or column) you swapped. Writing each elimination step as a matrix — a swap matrix $P$ and a matrix $M$ holding minus the multipliers — makes all of this precise.`,
    body: String.raw`
## Many right-hand sides

To solve $AX = B$ where $B = [b_1, \dots, b_m]$ holds $m$ right-hand sides:

1. **Factor** $MA = U$ by Gaussian elimination with partial pivoting.
2. **Solve** the $m$ upper triangular systems $Ux_i = \bar b_i = Mb_i$, $i = 1, \dots, m$.

:::example Example — two right-hand sides at once
$A = \begin{bmatrix}1&2&4\\4&5&6\\7&8&9\end{bmatrix}$, $B = \begin{bmatrix}1&2\\3&4\\5&6\end{bmatrix}$. Partial pivoting gives

$$U = \begin{bmatrix}7&8&9\\0&\tfrac67&\tfrac{19}7\\0&0&-\tfrac12\end{bmatrix}, \qquad Mb_1 = \begin{bmatrix}5\\0.2857\\0\end{bmatrix},\ Mb_2 = \begin{bmatrix}6\\1.1429\\0\end{bmatrix},$$

and back substitution gives $x_1 = (0.3333,\ 0.3333,\ 0)$ and $x_2 = (-0.6667,\ 1.3333,\ 0)$.
:::

## The inverse, one column at a time

$B = A^{-1}$ means $AB = I$, so column $j$ of $B$ solves

$$A\,b_j = e_j \qquad (e_j = \text{column } j \text{ of } I).$$

That is $n$ systems with the **same** $A$ — the perfect job for a factorisation.

:::example Example 3 of 1.3 — the inverse of the rocket matrix by LU
With $L$ and $U$ from the last lesson, column 1: $Lz = (1,0,0)$ gives $z = (1,\ -2.56,\ 3.2)$, and $Ux = z$ gives $(0.04762,\ -0.9524,\ 4.571)$. Columns 2 and 3 come the same way, so

$$A^{-1} = \begin{bmatrix}0.04762&-0.08333&0.03571\\-0.9524&1.417&-0.4643\\4.571&-5.000&1.429\end{bmatrix}.$$

(The notes' final matrix has two misprints: the top-left entry is 0.04762, not 0.4762, and the middle of the last row is −5.000, not 5.050 — as the column they solved shows.)
:::

@widget inverse

For the matrix $\begin{bmatrix}1&2&4\\4&5&6\\7&8&9\end{bmatrix}$ the same procedure with partial pivoting (Example 2.4.3) gives

$$A^{-1} = \begin{bmatrix}1&-4.6667&2.6667\\-2&6.3333&-3.3333\\1&-2&1\end{bmatrix}.$$

## Elimination written as matrices

Each elimination step is a multiplication by a **Gaussian transformation matrix**: the identity with $-m_{ik}$ below the diagonal in column $k$. For a $3\times3$,

$$M_1 = \begin{bmatrix}1&0&0\\-m_{21}&1&0\\-m_{31}&0&1\end{bmatrix}, \qquad M_2 = \begin{bmatrix}1&0&0\\0&1&0\\0&-m_{32}&1\end{bmatrix}, \qquad M_2M_1A = U.$$

With **partial pivoting** a permutation matrix $P_k$ (the identity with two rows swapped) acts first at each step:

$$M = M_{n-1}P_{n-1}\cdots M_2P_2M_1P_1, \qquad MA = U, \qquad Ux = Mb .$$

The right-hand side is updated step by step: $s^{(1)} = b$, $s^{(k+1)} = M_kP_ks^{(k)}$.

With **complete pivoting** a second permutation $Q_k$ multiplies on the **right** to swap columns: $M(PAQ) = U$. Swapping columns reorders the unknowns, so solve $Uy = \bar b$ and then put $y$ back in the original order.

@widget inverse | matrices

:::example Example 3 of 1.3 — partial and complete pivoting
$A = \begin{bmatrix}0&1&1\\1&2&3\\1&1&1\end{bmatrix}$, $b = (2,\ 6,\ 3)$.

- **Partial.** $P_1$ swaps rows 1 and 2; $M_1$ has $-1$ in position (3,1), giving $A^{(1)} = \begin{bmatrix}1&2&3\\0&1&1\\0&-1&-2\end{bmatrix}$. $P_2 = I$; $M_2$ has $+1$ in position (3,2), giving $U = \begin{bmatrix}1&2&3\\0&1&1\\0&0&-1\end{bmatrix}$ and $\bar b = (6,\ 2,\ -1)$. So $x = (1, 1, 1)$.
- **Complete.** The largest entry, 3, is at (2,3): swap rows 1, 2 **and** columns 1, 3, giving $\begin{bmatrix}3&2&1\\1&1&0\\1&1&1\end{bmatrix}$. After two such steps, $U = \begin{bmatrix}3&1&2\\0&\tfrac23&\tfrac13\\0&0&\tfrac12\end{bmatrix}$, $\bar b = (6,\ 1,\ \tfrac12)$, so $y = (1,1,1)$ and, undoing the column swaps, $x = (1,1,1)$.
:::

## Determinants from the factorisation

| elimination used | determinant |
|---|---|
| none (A = LU) | $\det A = u_{11}u_{22}\cdots u_{nn}$ — the product of the pivots ($\det L = 1$) |
| partial pivoting, $r$ row switches | $\det A = (-1)^r\,u_{11}u_{22}\cdots u_{nn}$ |
| complete pivoting, $r$ row and $s$ column switches | $\det A = (-1)^{r+s}\,u_{11}u_{22}\cdots u_{nn}$ |

For the matrix above: partial pivoting has $r = 1$ and pivots $1, 1, -1$, so $\det A = (-1)(-1) = 1$; complete pivoting has $r = s = 2$ and pivots $3, \tfrac23, \tfrac12$, so $\det A = (+1)(1) = 1$. (The notes print the first $U$ with a 4 where the 3 belongs and drop the minus on the last pivot; the determinant 1 is right.)

:::note Is the determinant a good test of singularity?
In theory $\det A = 0$ exactly when $A$ is singular. In computation it is a poor test — tiny determinants can belong to perfectly well-behaved matrices — so the determinant is seldom needed in practice.
:::
`,
    visual: { widget: 'inverse', title: 'The inverse, column by column', blurb: 'Decompose once, then solve Lz = eⱼ and Ux = z for each column; the inverse fills in, and the last step checks AA⁻¹ = I.' },
    worked: String.raw`
:::worked Use LU decomposition to find the inverse of $A = \begin{bmatrix}4&3\\6&3\end{bmatrix}$.
:::

:::solution
**Decompose.** $m_{21} = 6/4 = 1.5$, so $L = \begin{bmatrix}1&0\\1.5&1\end{bmatrix}$, $U = \begin{bmatrix}4&3\\0&3 - 1.5(3)\end{bmatrix} = \begin{bmatrix}4&3\\0&-1.5\end{bmatrix}$.

**Column 1** ($e_1 = (1,0)$): $z = (1,\ -1.5)$; then $x_2 = -1.5/-1.5 = 1$, $x_1 = (1 - 3)/4 = -0.5$.

**Column 2** ($e_2 = (0,1)$): $z = (0,\ 1)$; then $x_2 = 1/-1.5 = -0.6667$, $x_1 = (0 - 3(-0.6667))/4 = 0.5$.

$$A^{-1} = \begin{bmatrix}-0.5&0.5\\1&-0.6667\end{bmatrix}.$$

Check: $\begin{bmatrix}4&3\\6&3\end{bmatrix}\begin{bmatrix}-0.5&0.5\\1&-0.6667\end{bmatrix} = \begin{bmatrix}1&0\\0&1\end{bmatrix}$ ✓.
:::

:::worked $A = LU$ with $L = \begin{bmatrix}1&0&0\\0.33&1&0\\3&27&1\end{bmatrix}$, $U = \begin{bmatrix}3&4&1\\0&-0.33&0.67\\0&0&-12\end{bmatrix}$ (midsem style). Which system gives the **third** column of $A^{-1}$, and what is it?
:::

:::solution
The third column solves $Ax = e_3$, i.e. $LUx = (0, 0, 1)$: first $Lz = (0,0,1)$, which gives $z = (0, 0, 1)$; then $Ux = z$.

With exact entries ($\ell_{21} = \tfrac13$, $u_{22} = -\tfrac13$, $u_{23} = \tfrac23$): $x_3 = 1/(-12) = -0.08333$; $-\tfrac13x_2 + \tfrac23x_3 = 0 \Rightarrow x_2 = 2x_3 = -0.1667$; $3x_1 + 4x_2 + x_3 = 0 \Rightarrow x_1 = (0.6667 + 0.08333)/3 = 0.25$.

So the third column is $(0.25,\ -0.1667,\ -0.08333)$.
:::
`,
    quiz: [
      { q: 'Column j of A⁻¹ is the solution of …', o: ['Ax = b', 'Ax = eⱼ', 'Lx = eⱼ', 'Ux = eⱼ'], a: 1, w: 'AB = I column by column.' },
      { q: 'A Gaussian transformation matrix Mₖ has, below the diagonal in column k, …', o: ['the multipliers mᵢₖ', 'minus the multipliers, −mᵢₖ', 'the pivots', 'zeros'], a: 1, w: 'Multiplying by Mₖ subtracts mᵢₖ × row k from row i.' },
      { q: 'Complete pivoting differs from partial pivoting because it …', o: ['never swaps rows', 'also swaps columns, which reorders the unknowns', 'uses chopping', 'needs no back substitution'], a: 1, w: 'M(PAQ) = U; undo Q at the end.' },
      { q: 'With 2 row switches and 1 column switch, det A = …', o: ['det U', '−det U', '2 det U', '0'], a: 1, w: '(−1)^(r+s) = (−1)³ = −1.' },
      { q: 'For AX = B with m right-hand sides, the efficient plan is to …', o: ['run Gaussian elimination m times', 'factor once, then solve m triangular systems', 'invert A first', 'use Cramer’s rule'], a: 1, w: 'The factorisation does not depend on b.' },
    ],
    exam: String.raw`
- For "the solution in the $j$-th column of the inverse is obtained by solving …", the answer is **$Lz = e_j$ then $Ux = z$** — pick the option with the right unit vector.
- When asked to write $M_1$ or $M_2$, put **minus** the multipliers below the diagonal; a common trap offers the plus signs.
- For complete pivoting, say clearly that the final $y$ must be **reordered** to give $x$.
- Determinant questions: count $r$ (and $s$) and show $(-1)^{r}$ or $(-1)^{r+s}$ explicitly.
`,
    practice: 'inverse',
  },
  {
    id: 'cholesky',
    part: 2,
    nav: 'Cholesky (symmetric positive definite)',
    title: 'Symmetric positive definite systems: the Cholesky factorisation A = HHᵀ',
    short: 'A symmetric positive definite matrix factors as A = HHᵀ with H lower triangular and a positive diagonal. Compute H row by row (square roots on the diagonal), then solve Hy = b and Hᵀx = y.',
    source: 'Lecture 1.4 §4 · Symmetric positive definite systems; the Cholesky algorithm (row by row); solving Ax = b with A = HHᵀ; worked example',
    minutes: 20,
    prereq: ['lu'],
    plain: String.raw`For one important family of matrices — symmetric ones ($a_{ij} = a_{ji}$) that are also positive definite — the LU factorisation has a neater form: one triangular matrix $H$ and its own mirror image, $A = HH^T$. You only store and compute one triangle, so it is about half the work of LU, and no pivoting is needed. The diagonal of $H$ involves square roots, and positive definiteness is exactly what guarantees those square roots are of positive numbers. If one of them comes out negative, the matrix was not positive definite after all.`,
    body: String.raw`
## Which matrices?

A matrix is **symmetric** if $A = A^T$ and **positive definite** if $x^TAx > 0$ for every non-zero vector $x$. For such matrices there is a **unique** factorisation

$$A = HH^T,$$

with $H$ lower triangular and a **positive** diagonal — the **Cholesky factorisation**. Gaussian elimination without pivoting is stable for these matrices, but the Cholesky algorithm below is more efficient in practice.

:::note Quick checks for positive definiteness (beyond the notes)
A symmetric matrix is positive definite exactly when all its **leading principal minors** are positive — equivalently, when Gaussian elimination without pivoting gives **all positive pivots**. A negative or zero diagonal entry rules it out at once.
:::

## The Cholesky algorithm (row by row)

Multiplying out $A = HH^T$ entry by entry gives $h_{11} = \sqrt{a_{11}}$, $h_{i1} = a_{i1}/h_{11}$, and in general, for $k = 1, 2, \dots, n$:

$$h_{ki} = \frac{1}{h_{ii}}\Big(a_{ki} - \sum_{j=1}^{i-1}h_{ij}h_{kj}\Big), \quad i = 1, \dots, k-1; \qquad h_{kk} = \sqrt{a_{kk} - \sum_{j=1}^{k-1}h_{kj}^2}.$$

(An empty sum is 0; for $k = 1$ the inner loop is skipped.) $H$ is computed **row by row**, and positive definiteness keeps every quantity under the square root positive.

## Solving Ax = b

1. Find $A = HH^T$.
2. Solve the lower triangular system $Hy = b$ (forward substitution).
3. Solve the upper triangular system $H^Tx = y$ (back substitution).

:::example The notes' example
$A = \begin{bmatrix}1&1&1\\1&5&5\\1&5&14\end{bmatrix}$, $b = (3,\ 11,\ 20)$.

- **Row 1:** $h_{11} = \sqrt1 = 1$.
- **Row 2:** $h_{21} = a_{21}/h_{11} = 1$; $h_{22} = \sqrt{a_{22} - h_{21}^2} = \sqrt{5 - 1} = 2$ (take the + sign).
- **Row 3:** $h_{31} = 1$; $h_{32} = (a_{32} - h_{21}h_{31})/h_{22} = (5 - 1)/2 = 2$; $h_{33} = \sqrt{14 - 1 - 4} = 3$.

So $H = \begin{bmatrix}1&0&0\\1&2&0\\1&2&3\end{bmatrix}$. Then $Hy = b$ gives $y = (3,\ 4,\ 3)$, and $H^Tx = y$ gives $x = (1,\ 1,\ 1)$.
:::

@widget cholesky | chol

:::key Cholesky versus LU
Same idea as LU, but the "U" is the transpose of the "L", so only one triangle is computed and stored — about half the arithmetic ($\approx n^3/6$ instead of $n^3/3$). It works only for symmetric positive definite matrices, and needs no pivoting there.
:::
`,
    visual: { widget: 'cholesky', arg: 'chol', title: 'H built row by row, then two triangular solves', blurb: 'Each step shows the formula and the number it gives. Try the matrix that is symmetric but not positive definite: a square root of a negative number appears and the factorisation stops.' },
    worked: String.raw`
:::worked Find the Cholesky factor of $A = \begin{bmatrix}4&2&-2\\2&10&2\\-2&2&6\end{bmatrix}$ and solve $Ax = (4,\ 14,\ 6)$.
:::

:::solution
- $h_{11} = \sqrt4 = 2$.
- $h_{21} = 2/2 = 1$; $h_{22} = \sqrt{10 - 1^2} = 3$.
- $h_{31} = -2/2 = -1$; $h_{32} = (2 - (1)(-1))/3 = 1$; $h_{33} = \sqrt{6 - (-1)^2 - 1^2} = 2$.

$H = \begin{bmatrix}2&0&0\\1&3&0\\-1&1&2\end{bmatrix}$.

**$Hy = b$:** $2y_1 = 4 \Rightarrow y_1 = 2$; $y_1 + 3y_2 = 14 \Rightarrow y_2 = 4$; $-y_1 + y_2 + 2y_3 = 6 \Rightarrow y_3 = 2$.

**$H^Tx = y$:** $2x_3 = 2 \Rightarrow x_3 = 1$; $3x_2 + x_3 = 4 \Rightarrow x_2 = 1$; $2x_1 + x_2 - x_3 = 2 \Rightarrow x_1 = 1$.
:::

:::worked Is $A = \begin{bmatrix}1&2&3\\2&1&4\\3&4&1\end{bmatrix}$ positive definite?
:::

:::solution
It is symmetric, so try Cholesky: $h_{11} = 1$, $h_{21} = 2$, then $h_{22}^2 = a_{22} - h_{21}^2 = 1 - 4 = -3 < 0$. The square root of a negative number appears, so **$A$ is not positive definite** and has no Cholesky factor. (Its leading $2\times2$ minor is $1 - 4 = -3 < 0$, which says the same.)
:::
`,
    quiz: [
      { q: 'Cholesky factorisation applies to matrices that are …', o: ['upper triangular', 'symmetric positive definite', 'diagonally dominant only', 'any square matrix'], a: 1, w: 'A = HHᵀ needs symmetry and positive definiteness.' },
      { q: 'In A = HHᵀ the matrix H is …', o: ['upper triangular with ones on the diagonal', 'lower triangular with a positive diagonal', 'diagonal', 'orthogonal'], a: 1, w: 'Lower triangular, positive diagonal — and unique.' },
      { q: 'For A = [[9, 3], [3, 5]], h₂₂ = …', o: ['1', '2', '√5', '4'], a: 1, w: 'h₁₁ = 3, h₂₁ = 1, h₂₂ = √(5 − 1) = 2.' },
      { q: 'With A = HHᵀ, Ax = b is solved by …', o: ['Hy = b then Hᵀx = y', 'Hᵀy = b then Hx = y', 'x = H⁻²b', 'Gaussian elimination on H'], a: 0, w: 'Forward with H, back with Hᵀ.' },
      { q: 'If a number under a square root in the algorithm is negative, then …', o: ['take its absolute value', 'A is not positive definite', 'A is singular', 'switch rows and continue'], a: 1, w: 'Positive definiteness is what keeps them positive.' },
    ],
    exam: String.raw`
- Compute $H$ **in the notes' order** (row by row) and show each formula with numbers; a wrong entry early spoils everything after it.
- Always take the **positive** square root on the diagonal, and say so.
- Finish with the two triangular solves, naming them: $Hy = b$ forward, $H^Tx = y$ back.
- "Find all $\alpha$ for which $A$ is positive definite" questions: run the algorithm symbolically and require every diagonal quantity under the root to be $> 0$.
`,
    practice: 'cholesky',
  },
  {
    id: 'tridiagonal',
    part: 2,
    nav: 'Tridiagonal systems',
    title: 'Tridiagonal systems: LU in two short recurrences',
    short: 'A tridiagonal matrix has non-zeros only on three diagonals. Its LU factors are bidiagonal: u₁ = a₁, ℓᵢ = cᵢ/uᵢ₋₁, uᵢ = aᵢ − ℓᵢbᵢ₋₁. The whole solve takes about 4n operations instead of n³/3.',
    source: 'Lecture 1.4 §5 · Tridiagonal (and block tridiagonal) systems; LU of a tridiagonal matrix; solving the two bidiagonal systems; flop count; worked example by the formula and by Gaussian elimination',
    minutes: 18,
    prereq: ['lu'],
    plain: String.raw`Many real problems — heat flowing along a rod, a beam bending, a spline through data — give matrices whose entries are zero except on the main diagonal and its two neighbours. Gaussian elimination on such a matrix wastes almost all its time multiplying zeros. Factor it cleverly instead: each step involves only one row and its neighbour, so the factors $L$ and $U$ have just two diagonals each, and the whole solve costs about $4n$ operations. For a thousand unknowns that is a few thousand operations rather than hundreds of millions.`,
    body: String.raw`
## The shape

A **tridiagonal** matrix has non-zero entries only on the main diagonal ($a_i$), the diagonal above it ($b_i$) and the one below it ($c_i$):

$$T = \begin{bmatrix}a_1&b_1&&&\\c_2&a_2&b_2&&\\&\ddots&\ddots&\ddots&\\&&c_{n-1}&a_{n-1}&b_{n-1}\\&&&c_n&a_n\end{bmatrix}.$$

(**Block tridiagonal** matrices have the same pattern with small matrices in place of numbers; they come from two-dimensional problems.)

## Its LU factorisation

When it exists, $T = LU$ with both factors **bidiagonal**: $L$ has 1s on its diagonal and $\ell_2, \dots, \ell_n$ just below; $U$ has $u_1, \dots, u_n$ on its diagonal and **the same superdiagonal $b_i$ as $T$**. Matching entries gives

$$a_1 = u_1, \qquad c_i = \ell_iu_{i-1}, \qquad a_i = u_i + \ell_ib_{i-1} \quad (i = 2, \dots, n),$$

so:

:::key The recurrences (the Thomas algorithm)
$u_1 = a_1$; then for $i = 2, \dots, n$: $\quad\ell_i = \dfrac{c_i}{u_{i-1}}, \qquad u_i = a_i - \ell_ib_{i-1}.$
:::

## Solving Tx = r

Solve the two bidiagonal systems:

- $Ly = r$: $\ y_1 = r_1$, $\ y_i = r_i - \ell_iy_{i-1}$;
- $Ux = y$: $\ x_n = y_n/u_n$, $\ x_i = (y_i - b_ix_{i+1})/u_i$.

The notes count about $2n - 2$ operations for the two bidiagonal solves and **$4n - 4$** for the whole procedure — "a very cheap procedure indeed" against roughly $n^3/3$ for full Gaussian elimination.

:::example The notes' example — two ways
Triangularise $A = \begin{bmatrix}0.9&0.1&0\\0.8&0.5&0.1\\0&0.1&0.5\end{bmatrix}$.

**(a) By the formula.** $u_1 = 0.9$. For $i = 2$: $\ell_2 = 0.8/0.9 = 0.8889$, $u_2 = 0.5 - 0.8889(0.1) = 0.4111$. For $i = 3$: $\ell_3 = 0.1/0.4111 = 0.2432$, $u_3 = 0.5 - 0.2432(0.1) = 0.4757$. So

$$L = \begin{bmatrix}1&0&0\\0.8889&1&0\\0&0.2432&1\end{bmatrix}, \qquad U = \begin{bmatrix}0.9&0.1&0\\0&0.4111&0.1\\0&0&0.4757\end{bmatrix}.$$

**(b) By Gaussian elimination.** The multipliers are $m_{21} = 0.8/0.9 = 0.8889$ and $m_{32} = 0.1/0.4111 = 0.2432$ — the same numbers, and the same $U$. The formula is simply elimination with every zero skipped. (The notes print the last diagonal entry of $L$ in (a) as 0.1; it is 1.)
:::

@widget tridiag | notes

:::note When can you skip pivoting?
If a tridiagonal matrix is **diagonally dominant** ($|a_i| \ge |b_i| + |c_i|$ in every row), the $u_i$ never become zero or tiny, and the recurrences are safe without any row switches.
:::
`,
    visual: { widget: 'tridiag', arg: 'notes', title: 'The two recurrences, then the two bidiagonal solves', blurb: 'Watch ℓᵢ and uᵢ appear one row at a time, then y forwards and x backwards. The 5 × 5 heat-equation matrix shows why the cost grows only like n.' },
    worked: String.raw`
:::worked Solve $\begin{bmatrix}2&-1&0&0&0\\-1&2&-1&0&0\\0&-1&2&-1&0\\0&0&-1&2&-1\\0&0&0&-1&2\end{bmatrix}x = (1,\ 0,\ 0,\ 0,\ 1)$ with the tridiagonal algorithm.
:::

:::solution
Here $a_i = 2$, $b_i = -1$, $c_i = -1$.

**Factor.** $u_1 = 2$; $\ell_2 = -1/2 = -0.5$, $u_2 = 2 - (-0.5)(-1) = 1.5$; $\ell_3 = -1/1.5 = -0.6667$, $u_3 = 2 - 0.6667 = 1.3333$; $\ell_4 = -0.75$, $u_4 = 1.25$; $\ell_5 = -0.8$, $u_5 = 1.2$.

**$Ly = r$:** $y_1 = 1$; $y_2 = 0 + 0.5(1) = 0.5$; $y_3 = 0.6667(0.5) = 0.3333$; $y_4 = 0.75(0.3333) = 0.25$; $y_5 = 1 + 0.8(0.25) = 1.2$.

**$Ux = y$:** $x_5 = 1.2/1.2 = 1$; $x_4 = (0.25 + 1)/1.25 = 1$; $x_3 = (0.3333 + 1)/1.3333 = 1$; $x_2 = (0.5 + 1)/1.5 = 1$; $x_1 = (1 + 1)/2 = 1$.

So $x = (1, 1, 1, 1, 1)$ — check row 3: $-1 + 2 - 1 = 0$ ✓.
:::

:::worked Use the factors of the notes' example to solve $Ax = (1,\ 1,\ 1)$.
:::

:::solution
**$Ly = r$:** $y_1 = 1$; $y_2 = 1 - 0.8889(1) = 0.1111$; $y_3 = 1 - 0.2432(0.1111) = 0.9730$.

**$Ux = y$:** $x_3 = 0.9730/0.4757 = 2.0455$; $x_2 = (0.1111 - 0.1 \times 2.0455)/0.4111 = -0.2273$; $x_1 = (1 - 0.1 \times (-0.2273))/0.9 = 1.1364$.

Check row 2: $0.8(1.1364) + 0.5(-0.2273) + 0.1(2.0455) = 1.000$ ✓.
:::
`,
    quiz: [
      { q: 'In T = LU for a tridiagonal T, the superdiagonal of U is …', o: ['all ones', 'the same as T’s superdiagonal', 'the multipliers', 'zero'], a: 1, w: 'U keeps T’s bᵢ.' },
      { q: 'The recurrence for ℓᵢ is …', o: ['ℓᵢ = cᵢ uᵢ₋₁', 'ℓᵢ = cᵢ / uᵢ₋₁', 'ℓᵢ = aᵢ − cᵢ', 'ℓᵢ = bᵢ / aᵢ'], a: 1, w: 'From cᵢ = ℓᵢuᵢ₋₁.' },
      { q: 'For a = (4, 4), b₁ = 1, c₂ = 2: u₂ = …', o: ['3.5', '4.5', '2', '3'], a: 0, w: 'u₁ = 4, ℓ₂ = 2/4 = 0.5, u₂ = 4 − 0.5(1) = 3.5.' },
      { q: 'The cost of solving an n × n tridiagonal system this way grows like …', o: ['n', 'n²', 'n³', '2ⁿ'], a: 0, w: 'About 4n − 4 operations.' },
      { q: 'The tridiagonal formula and Gaussian elimination give …', o: ['different L and U', 'the same multipliers and the same U', 'the same L but a different U', 'unrelated results'], a: 1, w: 'The formula is elimination that skips the zeros.' },
    ],
    exam: String.raw`
- Lay the work out as a small table of $i$, $\ell_i$, $u_i$ — it is quick to check and examiners can follow it.
- Name the parts of $T$ clearly ($a_i$ diagonal, $b_i$ above, $c_i$ below) before you start; mixing up $b$ and $c$ is the classic slip.
- Be ready to quote the cost: **about $4n - 4$ operations**, compared with about $n^3/3$ for Gaussian elimination.
`,
    practice: 'tridiagonal',
  },
];
