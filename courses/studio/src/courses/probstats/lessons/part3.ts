import type { Lesson } from '../../../kit/types';

export const PART3: Lesson[] = [
  {
    id: 'expectation',
    part: 3,
    nav: 'Expected value',
    title: 'Expected value: the mean of a random variable',
    short: 'The long-run average and the balance point: E(X) = Σ x f(x) or ∫ x f(x) dx, E[g(X)] for functions, and linearity.',
    source: 'Random Variables slides · Measures of Central Tendency; Examples 9–10; Try 4',
    minutes: 20,
    prereq: ['pmf', 'pdf'],
    plain: 'The **expected value** $E(X)$ is what $X$ averages out to if you repeat the experiment many times. Weight every value by its probability and add. Picture the probabilities as weights on a see-saw: the mean is the point where it balances. Doubling $X$ doubles the mean; adding 4 to $X$ adds 4 to the mean.',
    body: String.raw`
## The definition

$$\mu = E(X) = \begin{cases} \displaystyle\sum_{x} x\,f(x) & \text{discrete} \\[2mm] \displaystyle\int_{-\infty}^{\infty} x\,f(x)\,dx & \text{continuous.} \end{cases}$$

It is a **weighted average** of the possible values, each weighted by how likely it is. (The slides add a technical condition: the sum or integral of $|x|f(x)$ must be finite, otherwise the mean doesn't exist. Every distribution in this course passes.)

:::example Example 9 from the slides
$X$ takes $-3, 0, 8$ with probabilities $\tfrac19, \tfrac29, \tfrac69$.
$$E(X) = (-3)\tfrac19 + 0 \cdot \tfrac29 + 8 \cdot \tfrac69 = \tfrac{-3 + 0 + 48}{9} = 5.$$
:::

Notice that 5 is not a value $X$ can take. The mean is a long-run average, not a "typical outcome".

## The balance point

Put each probability as a weight at its value on a weightless plank. The plank balances at exactly one point — where the turning effects $\sum (x - c)\,f(x)$ cancel — and solving $\sum (x - c) f(x) = 0$ gives $c = \sum x f(x) = E(X)$. Move the pivot and watch the plank tip:

@widget mean | balance:ex9

## Continuous variables

Replace the sum by an integral over the support.

:::example Example 10 (first half)
$f(y) = 3y^2$ on $0 < y < 1$:
$$E(Y) = \int_0^1 y \cdot 3y^2\,dy = \left[\tfrac34 y^4\right]_0^1 = \tfrac34.$$
The density piles up near 1, so the mean sits right of centre.
:::

## Expected value of a function of $X$

To find the mean of $g(X)$ — such as $X^2$, $\sqrt X$ or $e^{tX}$ — you don't need the distribution of $g(X)$. Apply $g$ to each value and keep the same weights:

$$E[g(X)] = \sum_x g(x)\,f(x) \quad\text{or}\quad \int g(x)\,f(x)\,dx.$$

:::example Try 4, part 1
$Y = 1, 4, 9$ with probabilities $0.1, 0.4, 0.5$.
$$E(Y^2) = 1(0.1) + 16(0.4) + 81(0.5) = 47, \qquad E(\sqrt Y) = 1(0.1) + 2(0.4) + 3(0.5) = 2.4,$$
and $E(2\sqrt Y) = 2E(\sqrt Y) = 4.8$.
:::

:::warn $E[g(X)]$ is not $g(E[X])$
Here $E(Y) = 0.1 + 1.6 + 4.5 = 6.2$, so $(E(Y))^2 = 38.44$, but $E(Y^2) = 47$. They agree only for straight-line functions $g(x) = ax + b$. Squaring, square-rooting and absolute values all need the full sum.
:::

## Linearity

For any constants $a$ and $b$,

$$E(aX + b) = a\,E(X) + b, \qquad E(X + Y) = E(X) + E(Y).$$

Both follow from splitting the sum (or integral) into two. They turn Example 10's question into one line: $E(2Y + 4) = 2 \cdot \tfrac34 + 4 = 5.5$.

:::example Try 4, part 2: a continuous $E[g(Z)]$
$f(z) = \tfrac34(1 - z^2)$ on $(-1, 1)$, a dome symmetric about 0 (so $E(Z) = 0$).
- $E(Z^2) = \int_{-1}^1 z^2 \cdot \tfrac34(1 - z^2)\,dz = \tfrac34\left(\tfrac23 - \tfrac25\right) = \tfrac34 \cdot \tfrac4{15} = \tfrac15$.
- $E(Z - 1) = E(Z) - 1 = -1$.
- $E|Z| = 2\int_0^1 z \cdot \tfrac34(1 - z^2)\,dz = \tfrac32\left(\tfrac12 - \tfrac14\right) = \tfrac38$ — split at 0, because $|z| = -z$ on the left half; symmetry doubles the right half.
:::
`,
    visual: { widget: 'mean', arg: 'balance:ex9', title: 'The mean is the balance point', blurb: 'Probabilities as weights on a see-saw: slide the pivot until it balances at E(X). The table beside it builds E(X), E(X²) and the variance column by column.' },
    worked: String.raw`
:::example Exam-style question
A technician is paid by the number of faulty boards $X$ she repairs in a shift: $P(X = 0) = 0.1$, $P(X = 1) = 0.3$, $P(X = 2) = 0.4$, $P(X = 3) = 0.2$. She earns GH¢40 per shift plus GH¢25 per board.

**(a)** Find $E(X)$. **(b)** Find her expected pay. **(c)** Find $E(X^2)$ and compare it with $[E(X)]^2$.
:::

:::solution (a) The mean
$E(X) = 0(0.1) + 1(0.3) + 2(0.4) + 3(0.2) = 0 + 0.3 + 0.8 + 0.6 = 1.7$ boards.
:::

:::solution (b) Expected pay
Pay $W = 40 + 25X$, a straight-line function, so by linearity $E(W) = 40 + 25E(X) = 40 + 25(1.7) = $ **GH¢82.50**.
:::

:::solution (c) The second moment
$E(X^2) = 0(0.1) + 1(0.3) + 4(0.4) + 9(0.2) = 0.3 + 1.6 + 1.8 = 3.7$, while $[E(X)]^2 = 2.89$. They differ; the gap $3.7 - 2.89 = 0.81$ is the **variance** — the subject of the next lesson.
:::
`,
    quiz: [
      { q: '$X = 1, 2, 3$ with probabilities 0.2, 0.5, 0.3. $E(X) = $', o: ['2', '2.1', '1.9', '2.5'], a: 1, w: '$0.2 + 1.0 + 0.9 = 2.1$.' },
      { q: 'If $E(X) = 4$, then $E(3X - 2) = $', o: ['12', '10', '14', '4'], a: 1, w: '$3(4) - 2 = 10$ by linearity.' },
      { q: '$f(x) = 2x$ on $(0, 1)$. $E(X) = $', o: ['1/2', '2/3', '1/3', '1'], a: 1, w: '$\\int_0^1 2x^2\\,dx = 2/3$.' },
      { q: 'Which is always true?', o: ['$E(X^2) = [E(X)]^2$', '$E(X^2) \\ge [E(X)]^2$', '$E(X^2) \\le [E(X)]^2$', '$E(\\sqrt X) = \\sqrt{E(X)}$'], a: 1, w: 'Their difference is the variance, which is never negative.' },
      { q: 'Must the expected value be one of the values $X$ can take?', o: ['Yes, always', 'No — Example 9’s mean is 5, which $X$ never equals', 'Only for continuous variables', 'Only when the PMF is symmetric'], a: 1, w: 'A mean is a weighted average, and an average need not be a possible value: a fair die has mean 3.5.' },
    ],
    exam: String.raw`
- Lay discrete expectations out as a **table** with an $x f(x)$ column (and $x^2 f(x)$ if variance follows) — it is quick to mark and to check.
- For $E(aX + b)$ use **linearity**; for anything curved (squares, roots, $|X|$) use $\sum g(x)f(x)$.
- For $E|X|$ with a density that crosses 0, **split the integral at 0**.
- A continuous mean must lie **inside the support** — a quick sanity check.
`,
    practice: 'expect',
  },
  {
    id: 'variance',
    part: 3,
    nav: 'Variance and standard deviation',
    title: 'Variance and standard deviation',
    short: 'Spread around the mean: Var(X) = E(X²) − μ², SD = √Var, and Var(aX + b) = a² Var(X).',
    source: 'Random Variables slides · Measures of Dispersion; Examples 11–12; Try 5 · Tutorial Set 3 Mean and Variance Q1–Q7',
    minutes: 24,
    prereq: ['expectation'],
    plain: 'The mean says where a distribution sits; the **variance** says how spread out it is. It is the average **squared** distance from the mean. Because squaring changes the units, we also quote its square root, the **standard deviation**, which is back in the units of $X$. Adding a constant slides everything along without changing the spread; multiplying by $a$ stretches the spread by $|a|$, so the variance by $a^2$.',
    body: String.raw`
## The definition and the shortcut

$$\sigma^2 = \operatorname{Var}(X) = E\left[(X - \mu)^2\right], \qquad \sigma = \operatorname{SD}(X) = \sqrt{\operatorname{Var}(X)}.$$

Expanding the square and using linearity gives the form you will use almost every time:

$$\operatorname{Var}(X) = E(X^2) - \mu^2.$$

:::derive Why the shortcut works
$E[(X - \mu)^2] = E[X^2 - 2\mu X + \mu^2] = E(X^2) - 2\mu E(X) + \mu^2 = E(X^2) - 2\mu^2 + \mu^2 = E(X^2) - \mu^2.$
:::

:::example Example 11 from the slides
$X = -3, 0, 8$ with probabilities $\tfrac19, \tfrac29, \tfrac69$, and $\mu = 5$ (Example 9).
$$E(X^2) = 9 \cdot \tfrac19 + 0 + 64 \cdot \tfrac69 = 1 + \tfrac{128}{3} = \tfrac{131}3, \qquad \operatorname{Var}(X) = \tfrac{131}3 - 25 = \tfrac{56}3 \approx 18.667,$$
so $\sigma = \sqrt{56/3} \approx 4.3205$.
:::

## Shifting and stretching

$$\operatorname{Var}(aX + b) = a^2\operatorname{Var}(X), \qquad \operatorname{SD}(aX + b) = |a|\operatorname{SD}(X).$$

Adding $b$ moves every value — and the mean — by the same amount, so the distances from the mean don't change. Multiplying by $a$ multiplies every distance by $|a|$, so squared distances by $a^2$. A negative $a$ flips the distribution, but spread is never negative: $\operatorname{Var}(2 - 3X) = 9\operatorname{Var}(X)$.

@widget mean | transform:try5

:::example Example 12 from the slides
$f(y) = 3y^2$ on $(0, 1)$ with $\mu = \tfrac34$. Then $E(Y^2) = \int_0^1 3y^4\,dy = \tfrac35$, so
$$\operatorname{Var}(Y) = \tfrac35 - \tfrac9{16} = \tfrac{3}{80}, \qquad \operatorname{Var}(2Y + 4) = 4 \cdot \tfrac3{80} = \tfrac3{20} = 0.15.$$
:::

:::example Try 5, part 1
$Y = -3, 6, 9$ with probabilities $\tfrac16, \tfrac12, \tfrac13$. Find the SD of $X = 2Y + 1$.
$E(Y) = -\tfrac12 + 3 + 3 = 5.5$, $E(Y^2) = \tfrac96 + 18 + 27 = 46.5$, so $\operatorname{Var}(Y) = 46.5 - 30.25 = 16.25$.
Then $\operatorname{Var}(X) = 4(16.25) = 65$ and $\operatorname{SD}(X) = \sqrt{65} \approx 8.062$.
:::

## Variance of a density

The integrals change but the method doesn't: find $\mu$, find $E(X^2)$, subtract.

@widget mean | cont:pepsi

:::example Tutorial Set 3, Mean and Variance Q4
Weekly Pepsi demand $X$ (thousands of litres) has $f(x) = 2(x - 1)$ on $(1, 2)$.
$$E(X) = \int_1^2 2x(x - 1)\,dx = 2\left[\tfrac{x^3}3 - \tfrac{x^2}2\right]_1^2 = 2\left(\tfrac23 + \tfrac16\right) = \tfrac53,$$
$$E(X^2) = \int_1^2 2x^2(x - 1)\,dx = 2\left[\tfrac{x^4}4 - \tfrac{x^3}3\right]_1^2 = 2\left(\tfrac43 + \tfrac1{12}\right) = \tfrac{17}6,$$
$$\operatorname{Var}(X) = \tfrac{17}6 - \tfrac{25}9 = \tfrac{51 - 50}{18} = \tfrac1{18} \approx 0.0556.$$
:::

## When you are given moments, not a distribution

Tutorial 3 Q1 gives only $E(X) = 1$ and $E[X(X - 1)] = 4$. Expand: $E(X^2) - E(X) = 4$, so $E(X^2) = 5$ and $\operatorname{Var}(X) = 5 - 1 = 4$. Then $\operatorname{Var}(2 - 3X) = (-3)^2 \cdot 4 = 36$.

## A curved transformation

For $Y = (2X + 1)^2$ (Tutorial 3 Q7, with the Try 5 distribution) the rule $a^2\operatorname{Var}$ does **not** apply — it isn't a straight line. List the values of $Y$ and work from scratch:

| $x$ | $-3$ | 6 | 9 |
|---|---|---|---|
| $y = (2x + 1)^2$ | 25 | 169 | 361 |
| $f$ | $\tfrac16$ | $\tfrac12$ | $\tfrac13$ |

$E(Y) = \tfrac{25}6 + \tfrac{169}2 + \tfrac{361}3 = 209$, $E(Y^2) = \tfrac{625}6 + \tfrac{28561}2 + \tfrac{130321}3 = 57825$, so $\operatorname{Var}(Y) = 57825 - 209^2 = 14144$ and $\operatorname{SD}(Y) = \sqrt{14144} \approx 118.93$.
`,
    visual: { widget: 'mean', arg: 'transform:try5', title: 'Shift and stretch', blurb: 'See Y = aX + b move and widen a distribution while E(Y) = aE(X) + b and SD(Y) = |a|SD(X) update — then square it to see why curved functions need the full sum.' },
    worked: String.raw`
:::example Tutorial Set 3, Mean and Variance Q2(b)
$X$ has density $f(x) = \tfrac12$ on $(0, 1)$ and $\tfrac12$ on $(2, 3)$. Find $\operatorname{Var}(X)$. (The sheet calls $X$ "discrete", but a density makes it continuous.)
:::

:::solution Solution
Integrate over **both** pieces:
$$E(X) = \tfrac12\left[\tfrac{x^2}2\right]_0^1 + \tfrac12\left[\tfrac{x^2}2\right]_2^3 = \tfrac14 + \tfrac54 = \tfrac32,$$
$$E(X^2) = \tfrac12\left[\tfrac{x^3}3\right]_0^1 + \tfrac12\left[\tfrac{x^3}3\right]_2^3 = \tfrac16 + \tfrac{19}6 = \tfrac{10}3,$$
$$\operatorname{Var}(X) = \tfrac{10}3 - \tfrac94 = \tfrac{13}{12} \approx 1.0833.$$
The mean 1.5 lies in the gap where $X$ never falls — the two blocks balance there.
:::

:::example Tutorial Set 3, Mean and Variance Q6
Clearance time is $Y = 3X - 2$, where $f(x) = \tfrac14 e^{-x/4}$ for $x > 0$. Find $E(Y)$ and $\operatorname{Var}(Y)$.
:::

:::solution Solution
Integrating by parts, $E(X) = \int_0^\infty \tfrac x4 e^{-x/4}dx = 4$ and $E(X^2) = \int_0^\infty \tfrac{x^2}4 e^{-x/4}dx = 32$, so $\operatorname{Var}(X) = 32 - 16 = 16$. (In general $\lambda e^{-\lambda x}$ has mean $1/\lambda$ and variance $1/\lambda^2$; here $\lambda = \tfrac14$.)
Then $E(Y) = 3(4) - 2 = 10$ and $\operatorname{Var}(Y) = 9(16) = 144$.
:::
`,
    quiz: [
      { q: '$E(X) = 3$ and $E(X^2) = 13$. $\\operatorname{Var}(X) = $', o: ['10', '4', '16', '13'], a: 1, w: '$13 - 9 = 4$.' },
      { q: '$\\operatorname{Var}(X) = 5$. $\\operatorname{Var}(4 - 2X) = $', o: ['-10', '6', '20', '10'], a: 2, w: '$(-2)^2 \\cdot 5 = 20$; the 4 has no effect.' },
      { q: 'If every value of $X$ is increased by 10, the SD …', o: ['increases by 10', 'is unchanged', 'is multiplied by 10', 'increases by 100'], a: 1, w: 'A shift doesn’t change distances from the mean.' },
      { q: '$\\operatorname{SD}(X) = 3$. $\\operatorname{SD}(-2X + 7) = $', o: ['-6', '6', '13', '36'], a: 1, w: '$|{-2}| \\times 3 = 6$.' },
      { q: 'Which is never negative?', o: ['$E(X)$', '$E(X) - E(X^2)$', '$\\operatorname{Var}(X)$', '$E(X - 5)$'], a: 2, w: 'It is an average of squares.' },
    ],
    exam: String.raw`
- Always compute **$E(X)$ first, then $E(X^2)$, then subtract** — and show all three.
- If the answer comes out **negative**, something is wrong: recheck $E(X^2)$.
- "Standard deviation" means **take the square root** at the end; "variance of $aX + b$" means **multiply by $a^2$**.
- A **curved** transformation needs its own table of values — no shortcut.
`,
    practice: 'expect',
  },
  {
    id: 'mgf',
    part: 3,
    nav: 'Moments and MGFs',
    title: 'Moments and moment generating functions',
    short: 'Moments describe shape; the MGF M(t) = E(e^{tX}) packs them all into one function whose derivatives at 0 give E(X), E(X²), …',
    source: 'Random Variables slides · Types of Moments; Moment Generating Functions; Theorems 3–6; Examples 13–16; Try 6',
    minutes: 26,
    prereq: ['variance'],
    plain: 'The mean, $E(X^2)$, $E(X^3)$ and so on are the **moments** of a distribution: the first gives its centre, the second its spread, the third its lopsidedness, the fourth how heavy its tails are. The **moment generating function** $M(t) = E(e^{tX})$ is a single formula that stores all of them: differentiate it once and put $t = 0$ to get the mean, twice to get $E(X^2)$. It also acts as a fingerprint — two variables with the same MGF have the same distribution.',
    body: String.raw`
## Moments

The **$r$th moment about the origin** and the **$r$th moment about the mean** are

$$\mu_r' = E(X^r), \qquad \mu_r = E\left[(X - \mu)^r\right].$$

| moment | what it measures |
|---|---|
| $\mu_1' = E(X) = \mu$ | centre |
| $\mu_2 = E[(X - \mu)^2] = \sigma^2$ | spread (the variance) |
| $\alpha_3 = \dfrac{\mu_3}{\sigma^3}$ | **skewness**: 0 for a symmetric distribution, positive for a long right tail |
| $\alpha_4 = \dfrac{\mu_4}{\sigma^4} - 3$ | **kurtosis** (as the slides define it, with the $-3$): heaviness of the tails compared with a normal curve |

Dividing by a power of $\sigma$ makes $\alpha_3$ and $\alpha_4$ free of units, so you can compare shapes of distributions measured in different units.

## The moment generating function

$$M_X(t) = E\left(e^{tX}\right) = \begin{cases} \displaystyle\sum_x e^{tx} f(x) & \text{discrete} \\[2mm] \displaystyle\int_{-\infty}^{\infty} e^{tx} f(x)\,dx & \text{continuous,} \end{cases}$$

defined for the values of $t$ near 0 where the sum or integral converges.

:::derive Why it "generates" moments
Expand $e^{tX} = 1 + tX + \tfrac{t^2X^2}{2!} + \tfrac{t^3X^3}{3!} + \dots$ and take expectations term by term:
$$M_X(t) = 1 + E(X)\,t + E(X^2)\,\tfrac{t^2}{2!} + E(X^3)\,\tfrac{t^3}{3!} + \dots$$
Differentiating $r$ times and setting $t = 0$ leaves only $E(X^r)$:
$$M_X'(0) = E(X), \qquad M_X''(0) = E(X^2), \qquad M_X^{(r)}(0) = E(X^r).$$
:::

So $M(0) = 1$ always, the **slope at 0 is the mean**, and the **curvature at 0 gives $E(X^2)$**:

$$\operatorname{Var}(X) = M_X''(0) - \left[M_X'(0)\right]^2.$$

@widget mgf | exp3

## Finding MGFs

:::example Example 13: a continuous MGF
$f(y) = 3e^{-3y}$ for $y \ge 0$.
$$M_Y(t) = \int_0^\infty e^{ty} \cdot 3e^{-3y}\,dy = 3\int_0^\infty e^{-(3 - t)y}\,dy = \frac{3}{3 - t}, \qquad t < 3.$$
For $t \ge 3$ the exponent is no longer negative and the integral diverges — the MGF exists only for $t < 3$.
:::

:::example Example 14: a discrete MGF and the binomial theorem
$P(X = x) = \binom{12}{x}(0.6)^x(0.4)^{12-x}$, $x = 0, \dots, 12$.
$$M_X(t) = \sum_{x=0}^{12} \binom{12}{x}(0.6e^t)^x(0.4)^{12-x} = (0.6e^t + 0.4)^{12},$$
by the binomial expansion $(a + b)^n = \sum \binom nx a^x b^{n-x}$ with $a = 0.6e^t$, $b = 0.4$.
:::

## Moments from MGFs

:::example Examples 15 and 16
From $M_Y(t) = 3(3 - t)^{-1}$: $M_Y'(t) = 3(3 - t)^{-2}$ and $M_Y''(t) = 6(3 - t)^{-3}$, so $E(Y) = \tfrac13$, $E(Y^2) = \tfrac6{27} = \tfrac29$ and $\operatorname{Var}(Y) = \tfrac29 - \tfrac19 = \tfrac19$.

From $M_X(t) = (0.6e^t + 0.4)^{12}$: $M_X'(0) = 12(1)^{11}(0.6) = 7.2$, and $M_X''(0) = 7.2 \times 7.6 = 54.72$, so $\operatorname{Var}(X) = 54.72 - 51.84 = 2.88$ — the binomial's $np$ and $np(1-p)$.
:::

## Four properties from the slides

1. **Moments by derivatives:** $M_X^{(r)}(0) = E(X^r)$.
2. **Scaling:** $M_{aX}(t) = M_X(at)$.
3. **Shift and scale:** $M_{a + bX}(t) = e^{at}M_X(bt)$.
4. **Sums of independent variables multiply:** $M_{X+Y}(t) = M_X(t)\,M_Y(t)$.

Property 4 is why a binomial's MGF is a power: $X$ is a sum of $n$ independent Bernoulli trials, each with MGF $q + pe^t$, so $M_X(t) = (q + pe^t)^n$.

:::key The MGF is a fingerprint
If two random variables have the same MGF (on an interval around 0), they have the same distribution. So if you meet $M_X(t) = \left(\tfrac25 + \tfrac35 e^t\right)^6$, you can say at once that $X \sim \text{Bin}(6, \tfrac35)$ — the slides use exactly this in the binomial lesson.
:::
`,
    visual: { widget: 'mgf', arg: 'exp3', title: 'Moments from the curve', blurb: 'Seven MGFs from the slides drawn as curves. The tangent at t = 0 has slope E(X); the parabola that hugs the curve there carries E(X²). Move the tangent along to see the slope change.' },
    worked: String.raw`
:::example Try 6 from the slides
**(1)** $Y$ has PMF $f(y) = \tfrac15(y - 3)^2$ for $y = 3, 4, 5$. Find its MGF.
**(2)** $Z$ has PDF $f(z) = z e^{-z}$ for $z \ge 0$. (a) Find $M_Z(t)$. (b) Use it to find $E(Z)$ and $\operatorname{Var}(Z)$.
:::

:::solution (1) A discrete MGF
The probabilities are $f(3) = 0$, $f(4) = \tfrac15$, $f(5) = \tfrac45$. So
$$M_Y(t) = e^{3t}(0) + e^{4t}\left(\tfrac15\right) + e^{5t}\left(\tfrac45\right) = \tfrac15 e^{4t} + \tfrac45 e^{5t}.$$
Check: $M_Y(0) = 1$. ✓
:::

:::solution (2a) A continuous MGF by parts
$$M_Z(t) = \int_0^\infty z\,e^{-(1 - t)z}\,dz = \frac{1}{(1 - t)^2}, \qquad t < 1,$$
using $\int_0^\infty z e^{-az}dz = 1/a^2$ with $a = 1 - t > 0$.
:::

:::solution (2b) Mean and variance
$M_Z'(t) = 2(1 - t)^{-3}$ and $M_Z''(t) = 6(1 - t)^{-4}$, so $E(Z) = 2$, $E(Z^2) = 6$ and $\operatorname{Var}(Z) = 6 - 4 = 2$.
:::
`,
    quiz: [
      { q: 'For every random variable, $M_X(0)$ equals …', o: ['0', '1', '$E(X)$', 'it depends'], a: 1, w: '$E(e^{0}) = E(1) = 1$.' },
      { q: '$M_X(t) = e^{2(e^t - 1)}$. $E(X) = M_X\'(0) = $', o: ['1', '2', '$e^2$', '4'], a: 1, w: '$M\' = 2e^t M$, which is 2 at $t = 0$.' },
      { q: 'If $M_X(t) = \\tfrac{2}{2 - t}$, then $M_{3X}(t) = $', o: ['$\\tfrac{6}{2 - t}$', '$\\tfrac{2}{2 - 3t}$', '$\\tfrac{2}{6 - t}$', '$\\tfrac{2}{2 - t} + 3$'], a: 1, w: '$M_{aX}(t) = M_X(at)$.' },
      { q: '$X$ and $Y$ are independent with MGFs $M_X$ and $M_Y$. The MGF of $X + Y$ is …', o: ['$M_X + M_Y$', '$M_X M_Y$', '$M_X(M_Y(t))$', '$M_X(t) M_Y(0)$'], a: 1, w: 'Independent sums multiply MGFs.' },
      { q: 'A symmetric distribution has skewness …', o: ['1', '−1', '0', '3'], a: 2, w: 'Its third central moment is 0.' },
    ],
    exam: String.raw`
- **State the definition** first, $M_X(t) = E(e^{tX})$, then substitute.
- For continuous MGFs, give the **range of $t$** where the integral converges ($t < 3$, $t < 1$).
- Show $M'(t)$ and $M''(t)$ as functions **before** putting $t = 0$.
- Recognise MGFs: $(q + pe^t)^n$ is binomial, $\tfrac{\lambda}{\lambda - t}$ is exponential, $e^{\mu(e^t - 1)}$ is Poisson.
`,
    practice: 'mgf',
  },
];
