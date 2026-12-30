import type { Lesson } from '../../../kit/types';

export const PART5: Lesson[] = [
  {
    id: 'trapezium',
    part: 5,
    nav: 'The trapezium rule',
    title: 'The trapezium (trapezoidal) rule, single and multiple segment',
    short: 'Replace f by the straight line through its end points: ∫ₐᵇ f dx ≈ (b − a)(f(a) + f(b))/2. Split [a, b] into n segments of width h for (h/2)[f(a) + 2Σf(a + ih) + f(b)]. The error is about −(b − a)³f̄″/(12n²): doubling n cuts it by four.',
    source: 'Lecture 4.1 · Newton–Cotes idea; four derivations of the trapezoidal rule; Example 1 (rocket distance, single segment); the multiple-segment rule; Example 2 and Table 1; Example 3 (300x/(1 + eˣ)); Example 4 (1/√x); error in the multiple-segment rule',
    minutes: 24,
    plain: String.raw`An integral is an area. If you cannot find the area under a curve exactly, cut it into strips and pretend the top of each strip is a straight line. Each strip is then a trapezium, whose area is its width times the average of its two heights. Add the strips up. One strip over the rocket's whole flight is crude, about 7% out. Eight strips are already within 0.12%, and every doubling of the strips makes the error about four times smaller.`,
    body: String.raw`
## The idea (Newton–Cotes)

To approximate $I = \int_a^b f(x)\,dx$, replace $f$ by a polynomial $f_n(x)$ and integrate that instead; integrating polynomials is easy. The **trapezoidal rule** takes $n = 1$, the straight line through $(a, f(a))$ and $(b, f(b))$:

$$\int_a^b f(x)\,dx \approx (b - a)\,\frac{f(a) + f(b)}{2}.$$

The notes derive it four ways, all giving the same formula:

1. by integrating the line $f_1(x) = f(a) + \frac{f(b) - f(a)}{b - a}(x - a)$;
2. by integrating another form of the same line;
3. from geometry, as the area of a trapezium;
4. by the **method of coefficients**: choose $c_1, c_2$ in $c_1f(a) + c_2f(b)$ so that the rule is exact for $f = 1$ and $f = x$. This gives $c_1 = c_2 = (b - a)/2$.

:::example Example 1 — rocket distance, single segment
The distance from $t = 8$ to $t = 30$ s is $x = \int_8^{30}\Big(2000\ln\frac{140000}{140000 - 2100t} - 9.8t\Big)dt$. With $f(8) = 177.27$ and $f(30) = 901.67$ m/s,

$$I \approx (30 - 8)\,\frac{177.27 + 901.67}{2} = 11868 \text{ m}.$$

The exact value is 11061 m (11061.34). So the **true error** is $E_t = 11061 - 11868 = -807$ m, and the **absolute relative true error** is $|\epsilon_t| = \frac{807}{11061}\times100 = 7.296\%$.
:::

## Multiple segments

Divide $[a, b]$ into $n$ equal segments of width $h = (b - a)/n$ and apply the rule to each:

$$\int_a^b f(x)\,dx \approx \frac{h}{2}\Big[f(a) + 2\sum_{i=1}^{n-1}f(a + ih) + f(b)\Big] = \frac{b - a}{2n}\Big[f(a) + 2\sum_{i=1}^{n-1}f(a + ih) + f(b)\Big].$$

The interior points are counted twice, because each is shared by two trapeziums.

:::example Example 2 and Table 1 — two segments and more
With $n = 2$, $h = 11$ and $f(19) = 484.75$: $I \approx \frac{22}{4}\big[177.27 + 2(484.75) + 901.67\big] = 11266$ m, so $E_t = -205$ m and $|\epsilon_t| = 1.853\%$.

| $n$ | value | $E_t$ | $\lvert\epsilon_t\rvert$ % | $\lvert\epsilon_a\rvert$ % |
|---|---|---|---|---|
| 1 | 11868 | −807 | 7.296 | — |
| 2 | 11266 | −205 | 1.853 | 5.343 |
| 3 | 11153 | −91.4 | 0.8265 | 1.019 |
| 4 | 11113 | −51.5 | 0.4655 | 0.3594 |
| 5 | 11094 | −33.0 | 0.2981 | 0.1669 |
| 6 | 11084 | −22.9 | 0.2070 | 0.09082 |
| 7 | 11078 | −16.8 | 0.1521 | 0.05482 |
| 8 | 11074 | −12.9 | 0.1165 | 0.03560 |
:::

@widget trap | rocket

:::example Example 3 — when few segments badly miss
$\int_0^{10}\frac{300x}{1 + e^x}dx = 246.59$. With $n = 2$ ($h = 5$): $f(0) = 0$, $f(5) = 10.039$, $f(10) = 0.136$, so $I \approx \frac{10}{4}\big[0 + 2(10.039) + 0.136\big] = 50.535$, a 79.5% error. The curve is a narrow hump near $x = 1$ to $2$, and two "trapezoids" (really triangles) miss most of it. Refining: $n = 4$ gives 170.61, $n = 8$ gives 227.04, $n = 16$ gives 241.70, $n = 32$ gives 245.37 and $n = 64$ gives 246.28.
:::

:::example Example 4 — an infinite integrand
$\int_0^2\frac{dx}{\sqrt x} = 2\sqrt2 = 2.8284$, but $f(0)$ is infinite. A single point does not change the area, so **define $f(0) = 0$** and use the rule anyway. With $n = 2$: $I \approx \frac{2}{4}\big[0 + 2(1) + 0.70711\big] = 1.3536$, a 52.1% error. Convergence is painfully slow: even $n = 4096$ gives 2.796 (1.1% error), because near $x = 0$ no straight line fits $1/\sqrt x$.
:::

## The error of the multiple-segment rule

A single segment has true error $E_t = -\dfrac{(b - a)^3}{12}f''(\zeta)$ for some $\zeta$ in $(a, b)$. Adding the errors of the $n$ segments, each of width $h$:

$$E_t = -\frac{h^3}{12}\sum_{i=1}^{n}f''(\zeta_i) = -\frac{(b - a)^3}{12n^2}\,\bar f'', \qquad \bar f'' = \frac1n\sum_{i=1}^{n}f''(\zeta_i).$$

:::key Read the error formula
- $E_t \propto 1/n^2$: **doubling $n$ divides the error by about 4.** Table 1 shows it: from $n = 4$ to $n = 8$ the error goes from −51.5 to −12.9.
- $E_t \propto f''$: the rule is **exact for straight lines**. It overestimates where $f$ curves upwards ($f'' > 0$), as the rocket's velocity does.
:::
`,
    visual: { widget: 'trap', arg: 'rocket', title: 'Trapeziums under the curve, n from 1 to 64', blurb: 'Double or halve n and watch the shaded error shrink. The table keeps every n you visit with its error and the ratio between successive errors (about 4). Try the narrow hump of Example 3 and the infinite spike of Example 4.' },
    worked: String.raw`
:::worked Use the 4-segment trapezium rule to estimate $\int_0^1 e^{-x^2}dx$ and find the true error, given the exact value $0.746824$.
:::

:::solution
$h = 0.25$, with $f(0) = 1$, $f(0.25) = 0.939413$, $f(0.5) = 0.778801$, $f(0.75) = 0.569783$, $f(1) = 0.367879$.

$$I \approx \frac{0.25}{2}\Big[1 + 2(0.939413 + 0.778801 + 0.569783) + 0.367879\Big] = 0.125 \times 5.943873 = 0.742984.$$

$E_t = 0.746824 - 0.742984 = 0.003840$, so $|\epsilon_t| = 0.514\%$. Here $E_t > 0$, an underestimate: $e^{-x^2}$ curves downwards ($f'' < 0$) over most of $[0, 1]$. With $n = 8$ the estimate is 0.745866, an error of 0.000958, about a quarter as before.
:::

:::worked Using the error formula, estimate how many segments the trapezium rule needs for the rocket distance (8 to 30 s) to be within 1 m.
:::

:::solution
For the rocket, $f'(t) = \dfrac{2000 \times 2100}{140000 - 2100t} - 9.8$, so $f'(8) = 24.291$ and $f'(30) = 44.745$. Over the whole interval, the average of $f''$ is $\bar f'' \approx \dfrac{f'(30) - f'(8)}{30 - 8} = 0.92975$. Then

$$|E_t| \approx \frac{(30 - 8)^3}{12n^2}(0.92975) = \frac{825.0}{n^2}.$$

That predicts 825 m for $n = 1$ (true 807) and 206 m for $n = 2$ (true 205). It is very close. For $|E_t| < 1$ we need $n^2 > 825$, so **$n = 29$**. The computed values agree: $n = 28$ gives an error of $-1.05$ m and $n = 29$ gives $-0.98$ m.
:::
`,
    quiz: [
      { q: 'The single-segment trapezium rule for ∫ₐᵇ f dx is …', o: ['(b − a)(f(a) + f(b))/2', '(b − a)f((a + b)/2)', '(b − a)(f(a) + 4f(m) + f(b))/6', 'f(b) − f(a)'], a: 0, w: 'Width times average height.' },
      { q: 'In the multiple-segment rule, interior points are weighted …', o: ['1', '2 (inside the bracket, times h/2)', '4', '3/8'], a: 1, w: 'Each interior point is shared by two trapeziums.' },
      { q: 'Doubling the number of segments reduces the trapezium error by a factor of about …', o: ['2', '4', '8', '16'], a: 1, w: 'Because Eₜ ∝ 1/n².' },
      { q: 'The trapezium rule is exact for …', o: ['all quadratics', 'straight lines', 'all cubics', 'no functions'], a: 1, w: 'Its error is proportional to f″.' },
      { q: 'For ∫₀² dx/√x, how do the notes handle the infinite integrand at x = 0?', o: ['They switch to Simpson’s rule', 'They define f(0) = 0, since one point does not change the area', 'They start at x = 0.001', 'They say the integral diverges'], a: 1, w: 'The integral exists (2√2); convergence is just slow.' },
    ],
    exam: String.raw`
- Write $h = (b - a)/n$ and **list every $x_i$ with its $f(x_i)$** before applying the formula. Most marks are lost on a missing or double-counted point.
- Report the true error $E_t = \text{true} - \text{approximate}$ with its **sign**, and $|\epsilon_t|$ as a percentage.
- Be ready to state the error formula $E_t = -\frac{(b-a)^3}{12n^2}\bar f''$, and say that doubling $n$ quarters the error.
- Keep the function values to at least five significant figures; the rocket's $f(t)$ values (177.27, 484.75, 901.67 …) come up again and again.
`,
    practice: 'trapezium',
  },
  {
    id: 'simpson13',
    part: 5,
    nav: 'Simpson’s 1/3 rule',
    title: 'Simpson’s 1/3 rule: a parabola through three points',
    short: 'Fit a quadratic through a, the midpoint and b: ∫ ≈ (h/3)[f₀ + 4f₁ + f₂] with h = (b − a)/2. For an even number of segments, (b − a)/(3n)[f₀ + 4Σodd + 2Σeven + fₙ]. The error depends on f⁽⁴⁾ and falls like 1/n⁴; the rule is exact for cubics.',
    source: 'Lecture 4.2 · Simpson’s 1/3 rule and its derivations (quadratic interpolant, Lagrange, method of coefficients); Example 1 (rocket); multiple-segment Simpson’s 1/3 rule; Example 2 and Table 1; error in the multiple-segment rule',
    minutes: 22,
    prereq: ['trapezium'],
    plain: String.raw`The trapezium rule joins the points with straight lines. Simpson's 1/3 rule joins them, three at a time, with a parabola, which follows a curve far more faithfully. You still only need function values, now weighted 1, 4, 1 on each pair of strips (1, 4, 2, 4, 2, …, 4, 1 across many). For the rocket, two Simpson strips beat eight trapeziums, and doubling the strips cuts the error by about sixteen. It needs an even number of strips.`,
    body: String.raw`
## The rule

Approximate $f$ on $[a, b]$ by the **second-order polynomial** through $a$, the midpoint $m = \frac{a+b}{2}$ and $b$. Integrating it gives

$$\int_a^b f(x)\,dx \approx \frac{b - a}{6}\Big[f(a) + 4f\Big(\frac{a + b}{2}\Big) + f(b)\Big] = \frac{h}{3}\big[f(x_0) + 4f(x_1) + f(x_2)\big], \qquad h = \frac{b - a}{2}.$$

The $\frac13$ in front of $h$ gives the rule its name. The notes derive it three ways:

1. by fitting $a_0 + a_1x + a_2x^2$ through the three points and integrating;
2. by writing the same quadratic in **Lagrange** form;
3. by the **method of coefficients**: require $c_1f(a) + c_2f(m) + c_3f(b)$ to be exact for $1$, $x$ and $x^2$. This gives $c_1 = c_3 = \frac{b-a}{6}$ and $c_2 = \frac{4(b-a)}{6}$.

:::example Example 1 — the rocket with two segments
$h = 11$, with $f(8) = 177.27$, $f(19) = 484.75$ and $f(30) = 901.67$:

$$x \approx \frac{30 - 8}{6}\big[177.27 + 4(484.75) + 901.67\big] = 11065.72 \text{ m}.$$

The exact value is 11061.34 m, so $E_t = -4.38$ m and $|\epsilon_t| = 0.0396\%$. The two-segment trapezium rule was off by 205 m.
:::

## Multiple segments (n even)

Apply the rule to each pair of segments, $[x_0, x_2], [x_2, x_4], \dots$, with $h = (b - a)/n$:

$$\int_a^b f(x)\,dx \approx \frac{b - a}{3n}\Big[f(x_0) + 4\sum_{\substack{i=1\\ i\ \text{odd}}}^{n-1}f(x_i) + 2\sum_{\substack{i=2\\ i\ \text{even}}}^{n-2}f(x_i) + f(x_n)\Big].$$

The weights run $1, 4, 2, 4, 2, \dots, 2, 4, 1$. Odd points are midpoints, so they get 4. Even interior points are shared by two parabolas, so they get $1 + 1 = 2$. **$n$ must be even.**

:::example Example 2 — four segments
$h = 5.5$: $t = 8, 13.5, 19, 24.5, 30$ with $f = 177.27,\ 320.25,\ 484.75,\ 676.05,\ 901.67$.

$$x \approx \frac{22}{12}\big[177.27 + 4(320.25) + 4(676.05) + 2(484.75) + 901.67\big] = 11061.64 \text{ m},$$

so $E_t = -0.30$ m and $|\epsilon_t| = 0.0027\%$.

| $n$ | value | $E_t$ | $\lvert\epsilon_t\rvert$ |
|---|---|---|---|
| 2 | 11065.72 | −4.38 | 0.0396% |
| 4 | 11061.64 | −0.30 | 0.0027% |
| 6 | 11061.40 | −0.06 | 0.0005% |
| 8 | 11061.35 | −0.02 | 0.0002% |
| 10 | 11061.34 | −0.01 | 0.0001% |
:::

@widget simpson | rocket

## The error

A single application has true error $E_t = -\dfrac{(b - a)^5}{2880}f^{(4)}(\zeta)$, with $a < \zeta < b$. Summed over the $n/2$ applications of a multiple-segment rule:

$$E_t = -\frac{(b - a)^5}{90n^4}\,\bar f^{(4)}, \qquad \bar f^{(4)} = \frac{1}{n}\sum_{i=1}^{n/2}f^{(4)}(\zeta_i).$$

This is the notes' form. Equivalently, $E_t = -\frac{(b - a)h^4}{180}\times$(the average of $f^{(4)}$ over the $n/2$ panels).

:::key What the error formula says
- $E_t \propto 1/n^4$: **doubling $n$ divides the error by about 16.** From $n = 2$ to $n = 4$ the error went from 4.38 m to 0.30 m.
- $E_t \propto f^{(4)}$: although it is built on a parabola, Simpson's 1/3 rule is **exact for cubics**, because their fourth derivative is zero.
:::
`,
    visual: { widget: 'simpson', arg: 'rocket', title: 'Parabolas through each pair of segments', blurb: 'Each colour is one parabola over two segments, against the trapezium estimate for the same n. Change n (even) and watch both errors fall: by about 16 per doubling for Simpson, 4 for the trapezium.' },
    worked: String.raw`
:::worked Use the 4-segment Simpson's 1/3 rule for $\int_0^1 e^{-x^2}dx$ (exact value 0.746824), and compare with the 4-segment trapezium rule.
:::

:::solution
$h = 0.25$: $f_0 = 1$, $f_1 = 0.939413$, $f_2 = 0.778801$, $f_3 = 0.569783$, $f_4 = 0.367879$.

$$I \approx \frac{0.25}{3}\Big[1 + 4(0.939413 + 0.569783) + 2(0.778801) + 0.367879\Big] = 0.083333 \times 8.962265 = 0.746855.$$

$E_t = 0.746824 - 0.746855 = -0.000031$, so $|\epsilon_t| = 0.0042\%$. The trapezium rule with the same five function values gave 0.742984, an error of 0.00384, more than 100 times larger.
:::

:::worked Show that the 2-segment Simpson's 1/3 rule gives $\int_0^2 (x^3 + 2x)\,dx$ exactly, while the trapezium rule does not.
:::

:::solution
Exactly, $\int_0^2(x^3 + 2x)\,dx = \Big[\frac{x^4}{4} + x^2\Big]_0^2 = 4 + 4 = 8$.

**Simpson** ($h = 1$): $f(0) = 0$, $f(1) = 3$, $f(2) = 12$, so $\frac13\big[0 + 4(3) + 12\big] = \frac{24}{3} = 8$ — exact. The error term has $f^{(4)} = 0$ for a cubic.

**Trapezium** ($n = 2$): $\frac12\big[0 + 2(3) + 12\big] = 9$, an error of $-1$, since $f'' = 6x \ne 0$.
:::
`,
    quiz: [
      { q: 'Simpson’s 1/3 rule over two segments is …', o: ['(h/3)[f₀ + 4f₁ + f₂]', '(h/2)[f₀ + 2f₁ + f₂]', '(3h/8)[f₀ + 3f₁ + 3f₂ + f₃]', 'h[f₀ + f₁ + f₂]'], a: 0, w: 'With h = (b − a)/2.' },
      { q: 'In the multiple-segment 1/3 rule, the weight on an odd-numbered interior point is …', o: ['1', '2', '3', '4'], a: 3, w: 'Odd points are midpoints of a parabola: weight 4. Even interior points get 2.' },
      { q: 'The multiple-segment Simpson’s 1/3 rule requires n to be …', o: ['odd', 'even', 'a multiple of 3', 'a power of 2'], a: 1, w: 'Each parabola spans two segments.' },
      { q: 'Doubling n in Simpson’s 1/3 rule reduces the error by about …', o: ['2', '4', '8', '16'], a: 3, w: 'Eₜ ∝ 1/n⁴.' },
      { q: 'Simpson’s 1/3 rule is exact for polynomials up to degree …', o: ['1', '2', '3', '4'], a: 2, w: 'Its error involves f⁽⁴⁾, which vanishes for cubics.' },
    ],
    exam: String.raw`
- Check that **$n$ is even** before you start. If it is odd, you need the 3/8 rule for three of the segments (next lesson).
- Tabulate $i$, $x_i$, $f(x_i)$ and the weight $1, 4, 2, 4, \dots, 4, 1$, then add up the weighted column. The factor in front is $\frac{h}{3} = \frac{b - a}{3n}$.
- Quote the error formula with $f^{(4)}$ and $1/n^4$; "exact for cubics" is a favourite short question.
`,
    practice: 'simpson13',
  },
  {
    id: 'simpson38',
    part: 5,
    nav: 'Simpson’s 3/8 rule and mixed rules',
    title: 'Simpson’s 3/8 rule, and mixing it with the 1/3 rule',
    short: 'Fit a cubic through four equally spaced points: ∫ ≈ (3h/8)[f₀ + 3f₁ + 3f₂ + f₃] with h = (b − a)/3. Multiple segments need n to be a multiple of 3. For other n, use the 1/3 rule on an even number of segments and the 3/8 rule on the last three.',
    source: 'Lecture 4.3 · Simpson’s 3/8 rule from a cubic interpolant; its true error; Example 1 (rocket); multiple segments, Example 2; mixing 1/3 and 3/8 rules, Example 3 (seven segments); comparing the error formulas',
    minutes: 20,
    prereq: ['simpson13'],
    plain: String.raw`Simpson's 3/8 rule takes the next step up: a cubic through four equally spaced points, with weights 1, 3, 3, 1. On its own it is about as accurate as the 1/3 rule. Its real job is practical. The 1/3 rule needs an even number of strips, so if your data come in, say, seven strips, you use the 1/3 rule on four of them and the 3/8 rule on the remaining three. Together they cover any number of strips from two up.`,
    body: String.raw`
## The rule

Approximate $f$ on $[a, b]$ by the **third-order polynomial** through four equally spaced points $x_0 = a$, $x_1 = a + h$, $x_2 = a + 2h$, $x_3 = b$, where $h = \frac{b - a}{3}$. Integrating it gives

$$\int_a^b f(x)\,dx \approx \frac{3h}{8}\big[f(x_0) + 3f(x_1) + 3f(x_2) + f(x_3)\big].$$

The $\frac38$ gives the name. Its true error is

$$E_t = -\frac{(b - a)^5}{6480}f^{(4)}(\zeta), \qquad a < \zeta < b.$$

:::example Example 1 — the rocket with three segments
$h = 22/3 = 7.3333$, with points $t = 8,\ 15.3333,\ 22.6667,\ 30$:

$$x \approx \frac{3(7.3333)}{8}\big[f(8) + 3f(15.3333) + 3f(22.6667) + f(30)\big] = 11063.31 \text{ m}.$$

Against the exact 11061.34 m, $E_t = -1.97$ m.
:::

## Multiple segments (n a multiple of 3)

A single application uses 3 segments, so $n$ must be $3, 6, 9, \dots$ With $h = (b - a)/n$:

$$\int_a^b f(x)\,dx \approx \frac{3h}{8}\Big[f(x_0) + 3\sum_{\substack{i = 1\\ i \ne 3, 6, 9, \dots}}^{n-1}f(x_i) + 2\sum_{i = 3, 6, \dots}^{n-3}f(x_i) + f(x_n)\Big].$$

Every interior point gets weight 3, except those at the joins between cubics ($i = 3, 6, \dots$), which get $1 + 1 = 2$.

:::example Example 2 — six segments
$h = 22/6 = 3.6667$ ($t = 8,\ 11.6667,\ 15.3333,\ 19,\ 22.6667,\ 26.3333,\ 30$, with $f(11.6667) = 270.41$, for example):

$$x \approx \frac{3h}{8}\big[f_0 + 3f_1 + 3f_2 + 2f_3 + 3f_4 + 3f_5 + f_6\big] = 11061.47 \text{ m}, \qquad E_t = -0.13 \text{ m}.$$

(The notes print the result as 11,601.4696, which swaps two digits; it is 11,061.4696.)
:::

@widget simpson38 | rocket

## Mixing the two rules

The 1/3 rule needs $n = 2, 4, 6, \dots$ and the 3/8 rule $n = 3, 6, 9, \dots$ For any other $n$, split it as

$$n = n_1 + n_2, \qquad n_1 \text{ a multiple of 2 (Simpson 1/3)}, \qquad n_2 \text{ a multiple of 3 (Simpson 3/8)}.$$

For example, 7 segments are 4 by the 1/3 rule and 3 by the 3/8 rule.

:::example Example 3 — seven segments: 4 by the 1/3 rule, 3 by the 3/8 rule
$h = 22/7 = 3.1429$, so the points are $8,\ 11.1429,\ 14.2857,\ \dots,\ 30$, with $f(11.1429) = 256.59$, for example.

- **First 4 segments** ($8 \le t \le 20.5714$), by Simpson's 1/3 rule: $I_1 = \frac{h}{3}\big[f_0 + 4f_1 + 2f_2 + 4f_3 + f_4\big] = 4364.12$.
- **Last 3 segments** ($20.5714 \le t \le 30$), by Simpson's 3/8 rule: $I_2 = \frac{3h}{8}\big[f_4 + 3f_5 + 3f_6 + f_7\big] = 6697.27$.

$$I = I_1 + I_2 = 4364.12 + 6697.27 = 11061.39 \text{ m}, \qquad E_t = -0.06 \text{ m}.$$
:::

## Comparing the two Simpson rules

| | 1/3 rule | 3/8 rule |
|---|---|---|
| fits a | quadratic (3 points) | cubic (4 points) |
| single application over $[a, b]$ | $-\dfrac{(b-a)^5}{2880}f^{(4)}$ | $-\dfrac{(b-a)^5}{6480}f^{(4)}$ |
| segments allowed | 2, 4, 6, … | 3, 6, 9, … |
| exact for | cubics | cubics |

Over the same interval, a single 3/8 application has the smaller error constant, so it is slightly more accurate, but it needs one more function value. It uses a third-order polynomial, so its cost is significantly higher.

:::note For the same number of segments (beyond the notes)
Compare the two rules with the same $n$ and the 1/3 rule wins. Its multiple-segment error is about $(b - a)h^4/180$ times $f^{(4)}$, against $(b - a)h^4/80$ for the 3/8 rule. For the rocket with $n = 6$: 1/3 rule error $-0.061$ m, 3/8 rule error $-0.134$ m. So use the 1/3 rule wherever you can, and the 3/8 rule to handle an odd number of segments.
:::
`,
    visual: { widget: 'simpson38', arg: 'rocket', title: 'Cubics over three segments, and mixed rules for any n', blurb: 'Pick any n from 2 to 15. The segments are coloured by the rule that covers them: 1/3 for an even block and 3/8 for a block of three. I₁, I₂ and the total are shown with their errors.' },
    worked: String.raw`
:::worked Apply Simpson's 3/8 rule (one application, $n = 3$) to $\int_0^1 e^{-x^2}dx$, and compare its error with the 2-segment 1/3 rule.
:::

:::solution
$h = \frac13$: $f(0) = 1$, $f(\tfrac13) = e^{-1/9} = 0.894839$, $f(\tfrac23) = e^{-4/9} = 0.641180$, $f(1) = 0.367879$.

$$I \approx \frac{3(1/3)}{8}\big[1 + 3(0.894839) + 3(0.641180) + 0.367879\big] = \frac18(5.975937) = 0.746992.$$

$E_t = 0.746824 - 0.746992 = -0.000168$. The 2-segment 1/3 rule gives $\frac{0.5}{3}\big[1 + 4(0.778801) + 0.367879\big] = 0.747180$, an error of $-0.000356$. So over the same interval, the single 3/8 application is about twice as accurate. The error constants predict that: $6480/2880 = 2.25$.
:::

:::worked Estimate $\int_0^1 e^{-x^2}dx$ with **five** segments, mixing the rules.
:::

:::solution
Five is neither even nor a multiple of 3, so split it as $2 + 3$. $h = 0.2$, with $f_0 = 1$, $f_1 = 0.960789$, $f_2 = 0.852144$, $f_3 = 0.697676$, $f_4 = 0.527292$, $f_5 = 0.367879$.

- **1/3 rule on $[0, 0.4]$:** $I_1 = \frac{0.2}{3}\big[1 + 4(0.960789) + 0.852144\big] = 0.379687$.
- **3/8 rule on $[0.4, 1]$:** $I_2 = \frac{3(0.2)}{8}\big[0.852144 + 3(0.697676) + 3(0.527292) + 0.367879\big] = 0.367120$.

$I = 0.379687 + 0.367120 = 0.746807$, an error of only $1.7 \times 10^{-5}$.
:::
`,
    quiz: [
      { q: 'Simpson’s 3/8 rule over three segments is …', o: ['(3h/8)[f₀ + 3f₁ + 3f₂ + f₃]', '(h/3)[f₀ + 4f₁ + f₂]', '(3h/8)[f₀ + 4f₁ + 4f₂ + f₃]', '(h/8)[f₀ + 3f₁ + 3f₂ + f₃]'], a: 0, w: 'With h = (b − a)/3.' },
      { q: 'The multiple-segment 3/8 rule needs n to be …', o: ['even', 'odd', 'a multiple of 3', 'at least 5'], a: 2, w: 'Each cubic spans three segments.' },
      { q: 'With 7 segments, the notes recommend …', o: ['the 3/8 rule on all 7', 'the 1/3 rule on the first 4 and the 3/8 rule on the last 3', 'the trapezium rule only', 'dropping a segment'], a: 1, w: '7 = 4 + 3.' },
      { q: 'In the 6-segment 3/8 rule, the weight on f(x₃) is …', o: ['1', '2', '3', '4'], a: 1, w: 'x₃ is the join of two cubics: 1 + 1 = 2.' },
      { q: 'Single-application error constants over [a, b]: 1/3 rule (b − a)⁵/2880, 3/8 rule …', o: ['(b − a)⁵/6480', '(b − a)³/12', '(b − a)⁵/90', '(b − a)⁴/80'], a: 0, w: 'The 3/8 rule’s constant is smaller, by a factor of 2.25.' },
    ],
    exam: String.raw`
- **Decide the split first**: $n$ even → 1/3 rule; $n$ a multiple of 3 → 3/8 rule (or 1/3 if it is also even); otherwise $n = n_1 + n_2$ with $n_1$ even and $n_2$ a multiple of 3.
- In a mixed rule, compute $I_1$ and $I_2$ separately with the **same $h$**. Say which interval each covers.
- Weights for the 3/8 rule: $1, 3, 3, 2, 3, 3, 2, \dots, 3, 3, 1$. The 2s sit at $i = 3, 6, \dots$
- Know both error formulas and which rule is "more accurate" in which sense (same interval, or same number of segments).
`,
    practice: 'simpson38',
  },
];
