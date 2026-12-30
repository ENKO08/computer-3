import type { Lesson } from '../../../kit/types';

export const PART4: Lesson[] = [
  {
    id: 'direct',
    part: 4,
    nav: 'Interpolation: the direct method',
    title: 'Polynomial interpolation by the direct method (undetermined coefficients)',
    short: 'Through n + 1 data points passes one polynomial of order n. The direct method writes y = a₀ + a₁x + … + aₙxⁿ, sets up one equation per point and solves for the aᵢ. Use the points nearest the target that also bracket it; then the polynomial also gives derivatives and integrals.',
    source: 'Lecture 3.1 · What interpolation is; why polynomials; the direct method; Examples 1–3 (rocket velocity at t = 16 s: linear, quadratic, cubic; distance from 11 to 16 s; acceleration at 16 s)',
    minutes: 22,
    plain: String.raw`You know the rocket's speed only at a few moments, but you want it at $t = 16$ s. Draw a smooth curve through the known points and read the curve at 16: that is interpolation. Polynomials make the best curves for the job because they are easy to evaluate, differentiate and integrate. The direct method simply writes the polynomial with unknown coefficients, makes it pass through each chosen point (one equation per point), and solves the resulting linear system. Use the points closest to where you want the answer, and more points usually means a better estimate.`,
    body: String.raw`
## What is interpolation?

Data often come only at discrete points $(x_0, y_0), (x_1, y_1), \dots, (x_n, y_n)$. To estimate $y$ at another $x$, pass a continuous function $f(x)$ through the points and evaluate it. That is **interpolation**. If $x$ lies outside the range of the data it is **extrapolation**, and much less reliable.

Polynomials are the usual choice because they are easy to **(A) evaluate, (B) differentiate and (C) integrate**, compared with, say, trigonometric or exponential series. Through $n + 1$ points passes exactly one polynomial of order (at most) $n$. The direct method, Lagrange's method and Newton's divided differences are three ways of finding that **same** polynomial.

## The direct method

Given $n + 1$ points, take

$$y = a_0 + a_1x + a_2x^2 + \cdots + a_nx^n$$

and make it pass through every point. That gives $n + 1$ linear equations for $a_0, \dots, a_n$; solve them, by Gaussian elimination for instance. You need not use every data point. Choose the order you want, then the **$n + 1$ points closest to the target that also bracket it**.

:::example The rocket data (Examples 1–3)
| $t$ (s) | 0 | 10 | 15 | 20 | 22.5 | 30 |
|---|---|---|---|---|---|---|
| $v(t)$ (m/s) | 0 | 227.04 | 362.78 | 517.35 | 602.97 | 901.67 |

Find $v(16)$.

**Linear** (points 15 and 20). $a_0 + 15a_1 = 362.78$ and $a_0 + 20a_1 = 517.35$ give $a_1 = 30.914$ and $a_0 = -100.93$. So $v(t) = -100.93 + 30.914t$ for $15 \le t \le 20$, and $v(16) = 393.69$ m/s. (The notes write $+100.92$ in the substitution line; the coefficient is $-100.93$.)

**Quadratic** (10, 15, 20). Solving

$$\begin{bmatrix}1&10&100\\1&15&225\\1&20&400\end{bmatrix}\begin{bmatrix}a_0\\a_1\\a_2\end{bmatrix} = \begin{bmatrix}227.04\\362.78\\517.35\end{bmatrix}$$

gives $a_0 = 12.05$, $a_1 = 17.733$, $a_2 = 0.3766$, so $v(16) = 392.19$ m/s. The absolute relative approximate error against the linear value is $|\epsilon_a| = \left|\dfrac{392.19 - 393.69}{392.19}\right| \times 100 = 0.38410\%$.

**Cubic** (10, 15, 20, 22.5). The $4\times4$ system gives $a_0 = -4.2540$, $a_1 = 21.266$, $a_2 = 0.13204$, $a_3 = 0.0054347$, so $v(16) = 392.06$ m/s with $|\epsilon_a| = 0.033269\%$.
:::

## Derivatives and integrals from the interpolant

With the cubic, valid for $10 \le t \le 22.5$:

$$s(16) - s(11) = \int_{11}^{16}\big(-4.2540 + 21.266t + 0.13204t^2 + 0.0054347t^3\big)\,dt = \Big[-4.2540t + 10.633t^2 + 0.044013t^3 + 0.0013587t^4\Big]_{11}^{16} = 1605 \text{ m},$$

$$a(16) = \frac{dv}{dt}\Big|_{t=16} = 21.266 + 0.26408(16) + 0.016304(16)^2 = 29.665 \text{ m/s}^2.$$

(In parts (c) and (d) the notes briefly quote a second set of coefficients, $-4.3810 + 21.289t + 0.13064t^2 + 0.0054606t^3$, before using the ones above. The answers 1605 m and 29.665 m/s² come from the coefficients found in (a).)

@widget direct | 3

## How many points?

| order | points used | $v(16)$ (m/s) | $\lvert\epsilon_a\rvert$ |
|---|---|---|---|
| 1 | 15, 20 | 393.69 | — |
| 2 | 10, 15, 20 | 392.19 | 0.38410% |
| 3 | 10, 15, 20, 22.5 | 392.06 | 0.033269% |
| 4 | 10, 15, 20, 22.5, 30 | 392.07 | 0.0042% |
| 5 | all six | 392.07 | 0.00080% |

The estimates settle quickly here. Each extra order costs a larger linear system, and higher-order polynomials through widely spaced data can wiggle between the points.

:::note Why not always the direct method? (beyond the notes)
The direct method's matrix (a Vandermonde matrix, with columns $1, t, t^2, \dots$) becomes badly conditioned as the order rises: its columns look more and more alike. Lagrange's formula and Newton's divided differences give the same polynomial with no system to solve.
:::
`,
    visual: { widget: 'direct', arg: '3', title: 'Fit the rocket data with orders 1 to 5', blurb: 'Choose the order; the nearest bracketing points are picked for you and the coefficients solved. Slide t to read v(t), set the limits to integrate for distance, and see the acceleration and the error against the order below.' },
    worked: String.raw`
:::worked Use the direct method to find the quadratic through $(1, 2)$, $(2, 3)$ and $(4, 11)$, and estimate $y(3)$.
:::

:::solution
With $y = a_0 + a_1x + a_2x^2$:

$$a_0 + a_1 + a_2 = 2, \qquad a_0 + 2a_1 + 4a_2 = 3, \qquad a_0 + 4a_1 + 16a_2 = 11.$$

Subtracting the first equation from the other two gives $a_1 + 3a_2 = 1$ and $3a_1 + 15a_2 = 9$, that is $a_1 + 5a_2 = 3$. So $2a_2 = 2$, giving $a_2 = 1$, $a_1 = -2$ and $a_0 = 3$:

$$y = 3 - 2x + x^2, \qquad y(3) = 3 - 6 + 9 = 6.$$

Check: $y(4) = 3 - 8 + 16 = 11$ ✓.
:::

:::worked Using the **quadratic** rocket interpolant $v(t) = 12.05 + 17.733t + 0.3766t^2$, find the distance covered from $t = 11$ to $t = 16$ s and the acceleration at $t = 16$ s. Compare with the cubic.
:::

:::solution
**Distance:** $\displaystyle\int_{11}^{16} v\,dt = \Big[12.05t + 8.8665t^2 + 0.12553t^3\Big]_{11}^{16} = 2976.81 - 1372.48 = 1604.3$ m.

**Acceleration:** $v'(t) = 17.733 + 0.7532t$, so $a(16) = 17.733 + 12.051 = 29.784$ m/s².

The cubic gave 1605.0 m and 29.665 m/s². The distances differ by about 0.04%, the accelerations by about 0.4%. Derivatives are more sensitive to the choice of interpolant than integrals are.
:::
`,
    quiz: [
      { q: 'Estimating y at an x outside the range of the data is called …', o: ['interpolation', 'extrapolation', 'regression', 'pivoting'], a: 1, w: 'And it is much less reliable.' },
      { q: 'How many data points does a polynomial of order 3 need?', o: ['2', '3', '4', '6'], a: 2, w: 'n + 1 points for order n.' },
      { q: 'For a quadratic estimate of v(16) from the rocket data, use the points …', o: ['0, 10, 15', '10, 15, 20', '15, 20, 22.5', '20, 22.5, 30'], a: 1, w: 'The three closest points that also bracket 16.' },
      { q: 'With v(t) = −100.93 + 30.914t, v(16) is about …', o: ['393.69', '392.19', '494.62', '362.78'], a: 0, w: '−100.93 + 494.62.' },
      { q: 'Why are polynomials the usual choice of interpolant?', o: ['They are easy to evaluate, differentiate and integrate', 'They never oscillate', 'They need no data', 'They are always linear'], a: 0, w: 'Points (A), (B) and (C) of the notes.' },
    ],
    exam: String.raw`
- **Say which points you chose and why**: the $n + 1$ nearest to the target that bracket it.
- Write the linear system in matrix form before solving. Then state the polynomial **with its range of validity**, for example $10 \le t \le 20$.
- For error questions use $|\epsilon_a| = |(\text{new} - \text{old})/\text{new}| \times 100\%$ between consecutive orders.
- For distance, integrate the interpolant; for acceleration, differentiate it. Check that the limits lie inside the range of validity.
`,
    practice: 'direct',
  },
  {
    id: 'lagrange',
    part: 4,
    nav: 'Lagrange interpolation',
    title: 'Lagrange interpolation: a weighted average of the data',
    short: 'fₙ(x) = Σ Lᵢ(x) f(xᵢ), with Lᵢ(x) = Πⱼ≠ᵢ (x − xⱼ)/(xᵢ − xⱼ). Each weight is 1 at its own point and 0 at the others; at the target they act like weightages on the data. No linear system to solve, and the same polynomial as the direct method.',
    source: 'Lecture 3.2 · The Lagrangian interpolating polynomial; Examples 1–3 (rocket velocity: linear, quadratic and cubic; distance; acceleration); derivatives of the weights without expansion',
    minutes: 20,
    prereq: ['direct'],
    plain: String.raw`Lagrange writes the interpolating polynomial as a weighted average of the data values. Each data point gets a weight function $L_i(x)$ that equals 1 at its own point and 0 at every other point, so the sum automatically passes through all the data. To estimate $v(16)$ you just work out the numbers $L_i(16)$ and form $\sum L_i(16)\,v_i$: with two points the weights are 0.8 and 0.2, a sensible "mostly the nearer point". No equations to solve, and you get exactly the same polynomial as the direct method.`,
    body: String.raw`
## The formula

$$f_n(x) = \sum_{i=0}^{n} L_i(x)\,f(x_i), \qquad L_i(x) = \prod_{\substack{j=0\\ j\ne i}}^{n}\frac{x - x_j}{x_i - x_j}.$$

$L_i(x)$ is a **weighting function**, a product of $n$ factors with the $j = i$ factor left out. It is 1 at $x_i$ and 0 at every other data point, which is why $f_n$ passes through all the data. The weights also always add up to 1 (beyond the notes, but a handy check).

:::example Example 1 — linear (points 15 and 20)
$$v(t) = \frac{t - 20}{15 - 20}(362.78) + \frac{t - 15}{20 - 15}(517.35), \qquad 15 \le t \le 20,$$

so $v(16) = 0.8(362.78) + 0.2(517.35) = 393.69$ m/s. The weights $L_0(16) = 0.8$ and $L_1(16) = 0.2$ act as weightages on the velocities at 15 and 20 s.
:::

:::example Example 2 — quadratic (10, 15, 20)
$$L_0(16) = \frac{(16-15)(16-20)}{(10-15)(10-20)} = -0.08, \quad L_1(16) = \frac{(16-10)(16-20)}{(15-10)(15-20)} = 0.96, \quad L_2(16) = \frac{(16-10)(16-15)}{(20-10)(20-15)} = 0.12.$$

$v(16) = -0.08(227.04) + 0.96(362.78) + 0.12(517.35) = 392.19$ m/s, with $|\epsilon_a| = 0.38410\%$ against the linear value. A weight can be **negative**; they still sum to 1.
:::

:::example Example 3 — cubic (10, 15, 20, 22.5)
$$L_0(16) = \frac{(1)(-4)(-6.5)}{(-5)(-10)(-12.5)} = -0.0416, \qquad L_1(16) = \frac{(6)(-4)(-6.5)}{(5)(-5)(-7.5)} = 0.832,$$
$$L_2(16) = \frac{(6)(1)(-6.5)}{(10)(5)(-2.5)} = 0.312, \qquad L_3(16) = \frac{(6)(1)(-4)}{(12.5)(7.5)(2.5)} = -0.1024.$$

$v(16) = -0.0416(227.04) + 0.832(362.78) + 0.312(517.35) - 0.1024(602.97) = 392.06$ m/s, with $|\epsilon_a| = 0.033269\%$. These are the same values as the direct method, because it is the same polynomial.

**Distance and acceleration.** Expanding the four weights gives $v(t) = -4.245 + 21.265t + 0.13195t^2 + 0.00544t^3$ on $10 \le t \le 22.5$. Integrating from 11 to 16 gives **1605 m**, and $v'(t) = 21.265 + 0.26390t + 0.01632t^2$ gives **$a(16) = 29.665$ m/s²**.
:::

@widget lagrange | 3

## Derivatives without expanding

You do not need to multiply the cubic out to differentiate it. By the product rule,

$$L_0'(t) = \frac{(t - t_2)(t - t_3) + (t - t_1)(t - t_3) + (t - t_1)(t - t_2)}{(t_0 - t_1)(t_0 - t_2)(t_0 - t_3)},$$

and similarly for the other weights. Then $v'(t) = \sum L_i'(t)\,v(t_i)$.

:::key Lagrange versus the direct method
Same polynomial, different bookkeeping. Lagrange needs **no linear system**, so there is nothing ill-conditioned to solve. Adding a data point, though, changes **every** weight. Newton's divided differences (next lesson) fix that.
:::
`,
    visual: { widget: 'lagrange', arg: '3', title: 'The weight functions Lᵢ(t) and the weights at t', blurb: 'Each Lᵢ is 1 at its own point and 0 at the others. Slide t: the bars show the weights at that time (they always sum to 1), and the estimate is the weighted sum of the velocities.' },
    worked: String.raw`
:::worked Use Lagrange's formula on $(1, 2)$, $(2, 3)$, $(4, 11)$ to estimate $y(3)$.
:::

:::solution
$$L_0(3) = \frac{(3-2)(3-4)}{(1-2)(1-4)} = \frac{-1}{3}, \qquad L_1(3) = \frac{(3-1)(3-4)}{(2-1)(2-4)} = \frac{-2}{-2} = 1, \qquad L_2(3) = \frac{(3-1)(3-2)}{(4-1)(4-2)} = \frac{2}{6} = \frac13.$$

Check that $-\tfrac13 + 1 + \tfrac13 = 1$ ✓. Then $y(3) = -\tfrac13(2) + 1(3) + \tfrac13(11) = -\tfrac23 + 3 + \tfrac{11}3 = 6$. That is the same answer as the direct method, as it must be.
:::

:::worked Find the acceleration of the rocket at $t = 16$ s from the **quadratic** Lagrange interpolant (points 10, 15, 20) without expanding it.
:::

:::solution
Differentiate each weight by the product rule:

- $L_0'(t) = \dfrac{(t - 15) + (t - 20)}{(10-15)(10-20)} = \dfrac{2t - 35}{50}$, so $L_0'(16) = -0.06$;
- $L_1'(t) = \dfrac{(t - 10) + (t - 20)}{(15-10)(15-20)} = \dfrac{2t - 30}{-25}$, so $L_1'(16) = -0.08$;
- $L_2'(t) = \dfrac{(t - 10) + (t - 15)}{(20-10)(20-15)} = \dfrac{2t - 25}{50}$, so $L_2'(16) = 0.14$.

These sum to 0 (the weights always sum to 1). So

$$a(16) = -0.06(227.04) - 0.08(362.78) + 0.14(517.35) = 29.784 \text{ m/s}^2,$$

which matches differentiating the direct-method quadratic.
:::
`,
    quiz: [
      { q: 'In Lagrange’s formula, Lᵢ(xⱼ) for j ≠ i equals …', o: ['1', '0', 'f(xⱼ)', 'xᵢ − xⱼ'], a: 1, w: 'Lᵢ is 1 at its own point and 0 at the others.' },
      { q: 'For linear interpolation between t = 15 and 20, L₀(16) = …', o: ['0.2', '0.8', '−0.8', '1'], a: 1, w: '(16 − 20)/(15 − 20) = 0.8.' },
      { q: 'The Lagrange weights at any x always …', o: ['are positive', 'sum to 1', 'sum to 0', 'equal 1/n'], a: 1, w: 'Interpolating the constant function 1 must give 1.' },
      { q: 'Compared with the direct method, Lagrange interpolation gives …', o: ['a different polynomial', 'the same polynomial, with no linear system to solve', 'a lower-order polynomial', 'only linear interpolants'], a: 1, w: 'There is only one polynomial of order n through n + 1 points.' },
      { q: 'How many factors does each Lᵢ(x) have for a cubic (4 points)?', o: ['2', '3', '4', '5'], a: 1, w: 'n factors, with the j = i factor omitted: 3 for n = 3.' },
    ],
    exam: String.raw`
- Write each $L_i$ out with numbers, and **check that the weights sum to 1** before using them. It catches most slips.
- Keep the signs: weights can be negative (for example $L_0(16) = -0.0416$). Printed copies often lose those minus signs.
- For derivatives, differentiate the weights with the product rule rather than expanding.
- State the interval of validity of the interpolant, for example $10 \le t \le 22.5$.
`,
    practice: 'lagrange',
  },
  {
    id: 'divided',
    part: 4,
    nav: 'Newton’s divided differences',
    title: 'Newton’s divided difference polynomial',
    short: 'fₙ(x) = b₀ + b₁(x − x₀) + b₂(x − x₀)(x − x₁) + …, with each bₖ a divided difference f[xₖ, …, x₀] read from a triangular table. Adding a point adds one term and leaves the rest untouched.',
    source: 'Lecture 3.3 · Linear and quadratic Newton interpolants; the general form and the divided-difference table; Examples 1–3 (rocket velocity, distance and acceleration)',
    minutes: 22,
    prereq: ['direct'],
    plain: String.raw`Newton builds the interpolating polynomial one term at a time. The first term is the first data value. The second adds the slope between the first two points. The third adds a correction for how that slope changes, and so on. The coefficients come from a neat triangular table of differences divided by distances. The big practical win is that adding another data point simply adds one more term; nothing you already computed changes.`,
    body: String.raw`
## Linear and quadratic

**Linear:** $f_1(x) = b_0 + b_1(x - x_0)$. Making it pass through both points gives

$$b_0 = f(x_0), \qquad b_1 = \frac{f(x_1) - f(x_0)}{x_1 - x_0}.$$

**Quadratic:** $f_2(x) = b_0 + b_1(x - x_0) + b_2(x - x_0)(x - x_1)$, with the same $b_0$ and $b_1$ and

$$b_2 = \frac{\dfrac{f(x_2) - f(x_1)}{x_2 - x_1} - \dfrac{f(x_1) - f(x_0)}{x_1 - x_0}}{x_2 - x_0}.$$

:::example Examples 1 and 2 — the rocket at t = 16
- **Linear** (15, 20): $b_0 = 362.78$, $b_1 = (517.35 - 362.78)/5 = 30.914$, so $v(16) = 362.78 + 30.914(1) = 393.69$ m/s. Expanding, $v(t) = -100.93 + 30.914t$, the same expression as the direct method.
- **Quadratic** (10, 15, 20): $b_0 = 227.04$, $b_1 = (362.78 - 227.04)/5 = 27.148$, $b_2 = (30.914 - 27.148)/(20 - 10) = 0.37660$, so

$$v(16) = 227.04 + 27.148(6) + 0.37660(6)(1) = 392.19 \text{ m/s}.$$
:::

## The general form

$$f_n(x) = b_0 + b_1(x - x_0) + b_2(x - x_0)(x - x_1) + \cdots + b_n(x - x_0)(x - x_1)\cdots(x - x_{n-1}),$$

with $b_0 = f[x_0]$, $b_1 = f[x_1, x_0]$, $b_2 = f[x_2, x_1, x_0]$, …, $b_n = f[x_n, \dots, x_0]$, where the **divided differences** are

$$f[x_i] = f(x_i), \qquad f[x_i, x_j] = \frac{f(x_i) - f(x_j)}{x_i - x_j}, \qquad f[x_i, x_j, x_k] = \frac{f[x_i, x_j] - f[x_j, x_k]}{x_i - x_k},$$

and in general $f[x_n, \dots, x_0] = \dfrac{f[x_n, \dots, x_1] - f[x_{n-1}, \dots, x_0]}{x_n - x_0}$. They are laid out in a triangular table, each column built from the one before; the $b$'s run along its top edge.

:::example Example 3 — cubic (10, 15, 20, 22.5)
| $t_i$ | $v(t_i)$ | first | second | third |
|---|---|---|---|---|
| 10 | **227.04** | | | |
| | | **27.148** | | |
| 15 | 362.78 | | **0.37660** | |
| | | 30.914 | | **0.0054347** |
| 20 | 517.35 | | 0.44453 | |
| | | 34.248 | | |
| 22.5 | 602.97 | | | |

For example, $v[t_3, t_2, t_1] = (34.248 - 30.914)/(22.5 - 15) = 0.44453$ and $b_3 = (0.44453 - 0.37660)/(22.5 - 10) = 5.4347 \times 10^{-3}$.

$$v(16) = 227.04 + 27.148(6) + 0.37660(6)(1) + 0.0054347(6)(1)(-4) = 392.06 \text{ m/s}.$$

The term-by-term contributions, $227.04 + 162.888 + 2.2596 - 0.1304$, show each correction getting smaller. Expanded, $v(t) = -4.2541 + 21.265t + 0.13204t^2 + 0.0054347t^3$ on $10 \le t \le 22.5$, which gives a distance of **1605 m** from 11 to 16 s and an acceleration of **29.665 m/s²** at 16 s, as before. (The notes' final polynomial prints $b_3$ as $5.5347\times10^{-3}$. The table gives $5.4347\times10^{-3}$, and only that value reproduces their $v(16) = 392.06$.)
:::

@widget divided | 3

:::key Why Newton's form is practical
- **Add a point, add a term.** Bringing in $t = 30$ needs one new diagonal of the table ($b_4 = 1.0604\times10^{-4}$) and one new term, $+0.016543$, giving $v(16) = 392.07$. Lagrange would recompute every weight; the direct method would solve a new $5\times5$ system.
- **Built-in error estimate.** The size of the last term shows how much the new order changed the answer.
- **Cheap evaluation** by nesting, as with Horner's rule.
:::
`,
    visual: { widget: 'divided', arg: '3', title: 'The divided-difference table, built column by column', blurb: 'Watch each divided difference computed from its two neighbours, then the Newton polynomial assembled term by term, with each term’s contribution to v(t) shown.' },
    worked: String.raw`
:::worked Build the divided-difference table for $(1, 2)$, $(2, 3)$, $(4, 11)$, write Newton's quadratic and estimate $y(3)$. Then add the point $(5, 20)$ and update the estimate.
:::

:::solution
**Table.** $f[x_1, x_0] = (3 - 2)/(2 - 1) = 1$; $f[x_2, x_1] = (11 - 3)/(4 - 2) = 4$; $f[x_2, x_1, x_0] = (4 - 1)/(4 - 1) = 1$.

$$p_2(x) = 2 + 1(x - 1) + 1(x - 1)(x - 2), \qquad p_2(3) = 2 + 2 + 2 = 6.$$

Expanded, this is $x^2 - 2x + 3$, the same as the direct and Lagrange answers.

**Add $(5, 20)$.** One new diagonal: $f[x_3, x_2] = (20 - 11)/1 = 9$; $f[x_3, x_2, x_1] = (9 - 4)/(5 - 2) = 5/3$; $f[x_3, x_2, x_1, x_0] = (5/3 - 1)/(5 - 1) = 1/6$.

$$p_3(x) = p_2(x) + \tfrac16(x - 1)(x - 2)(x - 4), \qquad p_3(3) = 6 + \tfrac16(2)(1)(-1) = 5.6667.$$

Nothing already computed had to change.
:::

:::worked From the cubic Newton form of Example 3, find the rocket's acceleration at $t = 16$ s by differentiating term by term.
:::

:::solution
$$v'(t) = b_1 + b_2\big[(t - 15) + (t - 10)\big] + b_3\big[(t - 15)(t - 20) + (t - 10)(t - 20) + (t - 10)(t - 15)\big].$$

At $t = 16$: the bracket after $b_2$ is $1 + 6 = 7$, and the bracket after $b_3$ is $(1)(-4) + (6)(-4) + (6)(1) = -22$. So

$$a(16) = 27.148 + 0.37660(7) + 0.0054347(-22) = 27.148 + 2.6362 - 0.1196 = 29.665 \text{ m/s}^2.$$
:::
`,
    quiz: [
      { q: 'In Newton’s form, b₁ for points (x₀, y₀), (x₁, y₁) is …', o: ['y₀', '(y₁ − y₀)/(x₁ − x₀)', 'y₁ − y₀', '(x₁ − x₀)/(y₁ − y₀)'], a: 1, w: 'The first divided difference: a slope.' },
      { q: 'f[x₂, x₁, x₀] equals …', o: ['(f[x₂, x₁] − f[x₁, x₀])/(x₂ − x₀)', '(f[x₂, x₁] − f[x₁, x₀])/(x₂ − x₁)', 'f[x₂, x₁] · f[x₁, x₀]', '(y₂ − y₀)/(x₂ − x₀)'], a: 0, w: 'Divide by the distance between the outermost points.' },
      { q: 'With b₀ = 227.04, b₁ = 27.148, b₂ = 0.3766 on points 10, 15, 20, v(16) is about …', o: ['392.19', '393.69', '389.93', '227.04'], a: 0, w: '227.04 + 27.148(6) + 0.3766(6)(1).' },
      { q: 'Adding one more data point to a Newton interpolant …', o: ['changes every coefficient', 'adds one new term; the old coefficients stay', 'needs a new linear system', 'lowers the order'], a: 1, w: 'That is its practical advantage over Lagrange and the direct method.' },
      { q: 'Newton, Lagrange and the direct method through the same 4 points give …', o: ['three different cubics', 'the same cubic', 'polynomials of different orders', 'the same only for equally spaced points'], a: 1, w: 'The interpolating polynomial is unique.' },
    ],
    exam: String.raw`
- **Draw the divided-difference table** in full. It is quick to mark and makes slips visible. Read the $b$'s from its top edge.
- In each division, use the **outermost** $x$ values of the group, for example $x_3 - x_0$ for $b_3$.
- Write $v(t)$ with the factors $(t - t_0)(t - t_1)\cdots$ before substituting, then list each term's value.
- For "add a point" questions, show only the new diagonal and the new term.
`,
    practice: 'divided',
  },
];
