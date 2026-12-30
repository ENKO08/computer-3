import type { Lesson } from '../../../kit/types';

export const PART2: Lesson[] = [
  {
    id: 'rv',
    part: 2,
    nav: 'Random variables',
    title: 'Random variables: discrete and continuous',
    short: 'A random variable turns each outcome into a number. Countable values make it discrete; a whole interval makes it continuous.',
    source: 'Random Variables slides · Random variables; Types of random variables · Tutorial Set 2 PMF Q1, Q6, Q7',
    minutes: 16,
    prereq: ['intro'],
    plain: 'A **random variable** is a rule that gives every outcome of an experiment a number — "the number of heads", "the sum of the dice", "the time until the bus comes". If you can list its possible values one by one (0, 1, 2, …) it is **discrete**; if it can take any value in a stretch of the number line (any time, any length) it is **continuous**. The two kinds need different tools, and the rest of the course is about those tools.',
    body: String.raw`
## A rule from outcomes to numbers

Outcomes such as $HTH$ or "the third transistor fails" are awkward to calculate with. A **random variable** attaches a number to each outcome so we can add, average and plot:

$$X : S \to \mathbb{R}, \qquad \text{outcome} \mapsto \text{a number}.$$

Toss three coins and let $X$ = the number of heads. The eight outcomes $HHH, HHT, \dots, TTT$ are mapped onto just four values, $0, 1, 2, 3$ — several outcomes can share a value, and that sharing is exactly what decides the probabilities.

:::note Capital $X$, small $x$
The capital letter $X$ is the random variable (the rule, whose value isn't known yet). The small letter $x$ is a particular value it might take. So $P(X = x)$ reads "the probability that the random variable $X$ comes out equal to the number $x$".
:::

@widget rvmap | coins

## Two kinds

| | **discrete** | **continuous** |
|---|---|---|
| values | a list you can count: $0, 1, 2, \dots$ (finite or not) | every number in an interval |
| typical question | *how many?* | *how much? how long? how far?* |
| examples from the slides | errors a machine makes in an assembly operation; customers waiting at a supermarket; defective items in a batch | time to complete an operation in a plant; people's heights or weights; the lifetime of a component |
| described by | a probability mass function (PMF) | a probability density function (PDF) |

The test is whether the values can be *listed*. A count is discrete even if it has no upper limit (calls arriving at a switchboard: $0, 1, 2, \dots$). A measurement is continuous even if we round it when we record it (a height written as 1.73 m could have been 1.7312… m).

:::try Classify them (Tutorial Set 2, PMF Q1)
(a) the weight of grain produced per acre — **continuous** (a measurement);
(b) the number of road traffic accidents per year in Accra — **discrete** (a count);
(c) the distance between two towns — **continuous**;
(d) the length of time to write an examination — **continuous**.
:::

## A probability distribution

A **probability distribution** says which values a random variable can take and how likely each one is. It can be given as a table, a formula or a graph. The slides open with this one for the number of defective electronic components $X$:

| $x$ | 0 | 1 | 2 |
|---|---|---|---|
| $P(X = x)$ | $\tfrac14$ | $\tfrac24$ | $\tfrac14$ |

## Building one from a sample space

When the outcomes are equally likely, the distribution comes from **counting** how many outcomes give each value. Two fair dice have 36 equally likely ordered pairs. For the sum $X$, the value 7 collects six of them — $(1,6), (2,5), (3,4), (4,3), (5,2), (6,1)$ — so $P(X = 7) = 6/36$. Doing the same for every value gives a triangle:

| $x$ | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ways | 1 | 2 | 3 | 4 | 5 | 6 | 5 | 4 | 3 | 2 | 1 |

so $P(X = x) = \dfrac{6 - |x - 7|}{36}$ for $x = 2, \dots, 12$. Pick a rule and click the bars to see the outcomes behind each probability:

@widget dice | sum

:::key Events about $X$ are sums
Once you have the distribution, every question is a sum over values. Tutorial Set 2 PMF Q6: $P(X > 8) = P(9) + P(10) + P(11) + P(12) = \tfrac{4+3+2+1}{36} = \tfrac{10}{36} = \tfrac5{18}$, and $P(3 < X < 11) = \tfrac{3+4+5+6+5+4+3}{36} = \tfrac{30}{36} = \tfrac56$.
:::
`,
    visual: { widget: 'dice', arg: 'sum', title: 'Two dice: outcomes become numbers', blurb: 'Choose a rule — sum, larger value, difference, number of sixes — and watch the 36 outcomes sort themselves into a PMF. Roll thousands of times to see frequencies settle onto it.' },
    worked: String.raw`
:::example Tutorial Set 2, PMF Q7
The sample space of an experiment is $\{a, b, c, d, e, f\}$, all six outcomes equally likely, and $X$ is defined by $a, b \mapsto 0$, $c, d \mapsto 1.5$, $e \mapsto 2$, $f \mapsto 3$.

**(a)** Find the probability distribution of $X$.
**(b)** Find (i) $P(X = 1.5)$, (ii) $P(0.5 < X < 2.7)$, (iii) $P(X > 3)$, (iv) $P(0 \le X < 2)$.
:::

:::solution (a) The distribution
Each outcome has probability $\tfrac16$. Count the outcomes on each value:

| $x$ | 0 | 1.5 | 2 | 3 |
|---|---|---|---|---|
| outcomes | $a, b$ | $c, d$ | $e$ | $f$ |
| $P(X = x)$ | $\tfrac26 = \tfrac13$ | $\tfrac13$ | $\tfrac16$ | $\tfrac16$ |

The four probabilities add to 1, as they must.
:::

:::solution (b) The four probabilities
(i) $P(X = 1.5) = \tfrac13$.
(ii) The values between 0.5 and 2.7 are 1.5 and 2: $\tfrac13 + \tfrac16 = \tfrac12$.
(iii) No value exceeds 3, so $P(X > 3) = 0$.
(iv) $0 \le X < 2$ takes 0 and 1.5 (not 2): $\tfrac13 + \tfrac13 = \tfrac23$.
:::

@widget rvmap | letters
`,
    quiz: [
      { q: 'Which random variable is discrete?', o: ['The time a printer takes to warm up', 'The number of emails received in an hour', 'The temperature of a transformer', 'The length of a cable'], a: 1, w: 'A number of emails can be listed 0, 1, 2, … — a count. The others are measurements.' },
      { q: 'Three fair coins are tossed and $X$ counts heads. What is $P(X = 2)$?', o: ['1/4', '3/8', '1/2', '2/3'], a: 1, w: 'Three of the eight outcomes (HHT, HTH, THH) have two heads.' },
      { q: 'For the sum of two dice, $P(X = 4)$ is …', o: ['1/12', '1/9', '1/6', '4/36'], a: 0, w: '(1,3), (2,2), (3,1): three of 36, so $3/36 = 1/12$.' },
      { q: 'A random variable can take every value between 0 and 5. It is …', o: ['discrete', 'continuous', 'neither', 'both'], a: 1, w: 'Values filling an interval make it continuous.' },
      { q: 'In $P(X = x)$, the small $x$ stands for …', o: ['the random variable', 'a particular value it can take', 'the sample space', 'the probability'], a: 1, w: 'Capital $X$ is the variable; small $x$ is a number it might equal.' },
    ],
    exam: String.raw`
- When asked to **classify**, give the reason in a few words: "discrete — it is a count", "continuous — it is a measured length".
- When building a distribution from a sample space, show the **count of outcomes** for each value and check the probabilities **add to 1**.
- Watch strict and non-strict inequalities: $P(0 \le X < 2)$ includes 0 but not 2.
`,
    practice: 'pmf',
  },
  {
    id: 'pmf',
    part: 2,
    nav: 'Probability mass functions',
    title: 'Probability mass functions (PMFs)',
    short: 'Two conditions make a PMF: no negative values, and a total of exactly 1. Use them to test functions and to find unknown constants.',
    source: 'Random Variables slides · Probability Mass Function; Examples 1–2; Try 1 · Tutorial Set 2 PMF Q2–Q5, Q8, Q9',
    minutes: 22,
    prereq: ['rv'],
    plain: 'A **PMF** is the list of probabilities for a discrete random variable — one probability for each value. Since they are probabilities, none can be negative, and since *some* value must happen, they must add up to exactly 1. Those two checks are all you need to decide whether a function is a PMF, and "make them add to 1" is how you find a missing constant.',
    body: String.raw`
## The definition

A function $f$ is the **probability mass function** of a discrete random variable $X$ when $f(x) = P(X = x)$ and

$$\text{(1)}\;\; f(x) \ge 0 \text{ for every value } x, \qquad \text{(2)}\;\; \sum_{\text{all } x} f(x) = 1.$$

Condition 1 comes from the first axiom (no negative probabilities). Condition 2 says the values of $X$ use up the whole sample space. A function that fails either one is not a PMF, however tidy it looks.

## Checking a candidate

Work value by value: compute every $f(x)$, look for a negative one, then add them.

:::example Example 1 from the slides
**(a)** $f(x) = \tfrac12(x - 2)$ for $x = 1, 2, 3, 4$. Already $f(1) = -\tfrac12 < 0$, so condition 1 fails: **not a PMF**.

**(b)** $g(x) = \tfrac{x+1}{10}$ for $x = 0, 1, 2, 3$. The values are $0.1, 0.2, 0.3, 0.4$ — all non-negative — and they add to $1$: **a PMF**.

**(c)** $h(t) = \tfrac{t^2}{20}$ for $t = 1, 2, 3, 4$. The values $0.05, 0.20, 0.45, 0.80$ are non-negative but add to $1.5$: **not a PMF**.
:::

Both conditions matter on their own. Tutorial Set 2 PMF Q3(a), $f(x) = \tfrac12(x-1)$ for $x = 0, 1, 2, 3$, *adds to exactly 1* ($-\tfrac12 + 0 + \tfrac12 + 1$) and still fails, because $f(0) = -\tfrac12$. Q5(c), $f(x) = 1 - x$ for $x = 0, \tfrac12, \tfrac32$, does the same trick. Try the slides' and the tutorial's functions here:

@widget pmf | ex1b

## Finding an unknown constant

Often the shape is known but not its size: $f(x) = c(x+1)$, $f(x) = c(x^2 + 4)$, or a table with a missing entry $k$. Condition 2 gives one equation for the one unknown.

$$f(x) = c\,g(x) \quad\Longrightarrow\quad c \sum_x g(x) = 1 \quad\Longrightarrow\quad c = \frac{1}{\sum_x g(x)}.$$

- Tutorial 2 Q2: $c(1 + 2 + 3 + 4) = 10c = 1$, so $c = \tfrac1{10}$.
- Tutorial 2 Q8(a): $c(4 + 5 + 8 + 13) = 30c = 1$, so $c = \tfrac1{30}$.
- Tutorial 2 Q8(b): $c\left[\binom20\binom33 + \binom21\binom32 + \binom22\binom31\right] = c(1 + 6 + 3) = 1$, so $c = \tfrac1{10}$.
- Example 2: $\tfrac14 + k + \tfrac12 + \tfrac18 = 1$, so $k = \tfrac18$.

@widget pmf | const:t2p2

:::warn Then check condition 1
After you find the constant, make sure no value is negative. A constant that makes the sum 1 but leaves a negative probability means *no* constant works.
:::

## Infinitely many values

A PMF can have infinitely many values as long as the infinite sum is 1. The tool is the **geometric series**:

$$1 + r + r^2 + r^3 + \dots = \frac{1}{1 - r}, \qquad |r| < 1.$$

- Try 1(b): $g(x) = (\tfrac12)^x$, $x = 1, 2, \dots$ adds to $\tfrac12 \cdot \tfrac{1}{1 - 1/2} = 1$ and every term is positive: **a PMF**.
- Try 1(2) and Tutorial 2 Q9: $f(z) = \lambda(\tfrac13)^{z-1}$, $z = 1, 2, \dots$. The sum is $\lambda \cdot \tfrac{1}{1 - 1/3} = \tfrac32\lambda = 1$, so $\lambda = \tfrac23$, and then $P(Z = 3) = \tfrac23 \cdot (\tfrac13)^2 = \tfrac2{27}$.

## Probabilities of events

Once you have the PMF, the probability of any event is the **sum of $f(x)$ over the values in it**. Tutorial 2 Q4 has $f(-2) = \tfrac1{10}$, $f(0) = \tfrac2{10}$, $f(4) = \tfrac4{10}$, $f(11) = \tfrac3{10}$:

| event | values included | probability |
|---|---|---|
| $-2 \le X < 4$ | $-2, 0$ | $\tfrac3{10}$ |
| $X > 0$ | $4, 11$ | $\tfrac7{10}$ |
| $X \le 4$ | $-2, 0, 4$ | $\tfrac7{10}$ |

## Drawing a PMF: probability graph or histogram

Tutorial 2 Q2(b) asks for two pictures. A **probability graph** draws a vertical line (spike) of height $f(x)$ at each value. A **probability histogram** draws a bar of width 1 centred on each value, so that each bar's **area** equals its probability — the idea that leads straight to densities in the next lesson. The PMF lab draws both (switch the view at the top right).
`,
    visual: { widget: 'pmf', arg: 'ex1b', title: 'Is it a PMF?', blurb: 'Every function from the slides and Tutorial Set 2, checked against both conditions. Click bars to build events, switch to a histogram, or slide a constant until the total is 1.' },
    worked: String.raw`
:::example Tutorial Set 2, PMF Q2
A discrete random variable has $f(x) = c(x + 1)$ for $x = 0, 1, 2, 3$.

**(a)** Find $c$. **(b)** Draw a probability graph and a probability histogram. **(c)** Find (i) $P(0 \le X < 2)$ and (ii) $P(X > 1)$.
:::

:::solution (a) The constant
Condition 2: $c(1) + c(2) + c(3) + c(4) = 10c = 1$, so $c = \tfrac1{10}$. The probabilities are $0.1, 0.2, 0.3, 0.4$ — all positive, so condition 1 holds too.
:::

:::solution (b) The two graphs
Probability graph: spikes of heights 0.1, 0.2, 0.3, 0.4 at $x = 0, 1, 2, 3$. Histogram: touching bars from $-0.5$ to $0.5$, $0.5$ to $1.5$, and so on, with the same heights; each bar has width 1, so its area is its probability.

@widget pmf | hist:t2p2
:::

:::solution (c) Two probabilities
(i) $0 \le X < 2$ means $x = 0$ or $1$: $0.1 + 0.2 = 0.3$.
(ii) $X > 1$ means $x = 2$ or $3$: $0.3 + 0.4 = 0.7$.
:::

:::example Tutorial Set 2, PMF Q5(b) and (d)
Do $f(x) = \tfrac1x$ for $x = 1, 2, 3, 4$, and $f(x) = (\tfrac12)^x$ for $x = 1, 2, 3, \dots$, satisfy the conditions of a PMF?
:::

:::solution Solution
$\tfrac1x$: all values positive, but $1 + \tfrac12 + \tfrac13 + \tfrac14 = \tfrac{25}{12} \ne 1$ — **not a PMF**.
$(\tfrac12)^x$: all positive, and $\tfrac12 + \tfrac14 + \tfrac18 + \dots = \dfrac{1/2}{1 - 1/2} = 1$ — **a PMF**.
:::
`,
    quiz: [
      { q: 'Which of these could be a PMF on $x = 1, 2, 3$?', o: ['0.2, 0.5, 0.4', '0.5, 0.5, −0.0', '0.3, 0.3, 0.3', '0.6, 0.3, 0.2'], a: 1, w: '0.5 + 0.5 + 0 = 1 and none is negative (0 is allowed). The others add to 1.1, 0.9 and 1.1.' },
      { q: '$f(x) = kx$ for $x = 1, 2, 3, 4$. What is $k$?', o: ['1/4', '1/10', '1/24', '1/8'], a: 1, w: '$k(1+2+3+4) = 10k = 1$.' },
      { q: '$f(x) = \\tfrac12(x-1)$ on $x = 0, 1, 2, 3$ adds to 1. Is it a PMF?', o: ['Yes', 'No — $f(0)$ is negative', 'No — it adds to more than 1', 'Only if $x$ starts at 1'], a: 1, w: 'Both conditions must hold; $f(0) = -\\tfrac12$.' },
      { q: '$\\sum_{z=1}^{\\infty} \\lambda (\\tfrac13)^{z-1} = 1$ gives $\\lambda = $', o: ['1/3', '2/3', '3/2', '1'], a: 1, w: 'The series adds to $\\lambda/(1 - \\tfrac13) = \\tfrac32\\lambda$.' },
      { q: 'In a probability histogram the probability of a value is shown by a bar’s …', o: ['height only', 'area', 'width', 'position'], a: 1, w: 'Bars have width 1, so area equals height equals probability — area is the idea that carries over to densities.' },
    ],
    exam: String.raw`
- **State both conditions** and test each explicitly; a one-word "yes" earns little.
- For "find $c$", write the equation $\sum f(x) = 1$, solve, and then **confirm** condition 1.
- Infinite sums: name the **geometric series** and its ratio.
- Read inequalities carefully when summing: list the values included before adding.
`,
    practice: 'pmf',
  },
  {
    id: 'pdf',
    part: 2,
    nav: 'Probability density functions',
    title: 'Probability density functions (PDFs)',
    short: 'For continuous variables probability is area under a curve: f ≥ 0, total area 1, and P(X = a) = 0.',
    source: 'Random Variables slides · Probability Density Function; Examples 3–4; Try 2 · Tutorial Set 2 PDF Q1–Q13',
    minutes: 26,
    prereq: ['pmf'],
    plain: 'A continuous variable has too many possible values to give each one a probability. Instead it has a **density curve**, and the probability of landing in an interval is the **area under the curve** over that interval. The whole area is 1. A single exact value has no width, so its probability is 0 — only intervals carry probability.',
    body: String.raw`
## From bars to a curve

Think of a probability histogram with narrower and narrower bars. The bar *areas* stay probabilities while the tops merge into a smooth curve $f(x)$. That curve is the **probability density function** of a continuous random variable $X$, and probability is area:

$$P(a < X < b) = \int_a^b f(x)\,dx.$$

A function $f$ is a PDF when

$$\text{(1)}\;\; f(x) \ge 0 \text{ for all } x, \qquad \text{(2)}\;\; \int_{-\infty}^{\infty} f(x)\,dx = 1.$$

They are the PMF conditions with the sum replaced by an integral. Outside the stated range ("elsewhere") $f$ is 0, so in practice you integrate only over the support.

:::warn $f(x)$ is not a probability
A density value can be bigger than 1 — $f(y) = 3y^2$ reaches 3 at $y = 1$. It is probability **per unit length**; only its area means probability. Never answer "$P(X = 2) = f(2)$".
:::

## A single point has probability zero

The area above a single point has width 0, so for a continuous variable

$$P(X = a) = \int_a^a f(x)\,dx = 0.$$

That is why the slides' Try 2 asks for a call lasting *exactly* 7 minutes and expects 0. A useful consequence: **endpoints don't matter**,

$$P(a < X < b) = P(a \le X < b) = P(a < X \le b) = P(a \le X \le b).$$

Shrink the interval and watch the area vanish:

@widget pdf | call:point:7

## Working out probabilities

:::example Example 3 from the slides
The proportion $Y$ of people who reply to a mail-order offer has $f(y) = \tfrac19 y^2$ for $0 < y < 3$.
(a) It is a PDF: $f(y) \ge 0$, and $\int_0^3 \tfrac19 y^2\,dy = \tfrac1{27}\left[y^3\right]_0^3 = \tfrac{27}{27} = 1$.
(b) $P(Y > 1) = \int_1^3 \tfrac19 y^2\,dy = \tfrac1{27}(27 - 1) = \tfrac{26}{27} \approx 0.9630$.
:::

Daily rainfall (Tutorial 2 PDF Q2) has $f(x) = \tfrac34(2x - x^2)$ on $(0, 2)$ — a symmetric hump. Drag the ends of the interval and read the area:

@widget pdf | rain

| question | integral | value |
|---|---|---|
| no more than 1 inch | $\int_0^1 \tfrac34(2x - x^2)\,dx = \tfrac34\left(1 - \tfrac13\right)$ | $\tfrac12$ |
| more than 1.5 inches | $\tfrac34\left[x^2 - \tfrac{x^3}3\right]_{1.5}^{2} = \tfrac34\left(\tfrac43 - \tfrac98\right)$ | $\tfrac5{32} = 0.15625$ |
| exactly 1 inch | a single point | $0$ |
| less than 1 inch | same as "no more than", endpoints don't matter | $\tfrac12$ |

## Finding the constant

Condition 2 again gives one equation:

- Example 4: $c\int_0^1 \sqrt x\,dx = c \cdot \tfrac23 = 1 \Rightarrow c = \tfrac32$, and then $P(X < \tfrac14) = \tfrac32 \cdot \tfrac23 (\tfrac14)^{3/2} = (\tfrac14)^{3/2} = \tfrac18$.
- Tutorial 2 PDF Q1: (a) $\int_0^\infty c e^{-4x}dx = \tfrac c4 = 1 \Rightarrow c = 4$; (b) $c\int_{-1}^{10} x^2 dx = c \cdot \tfrac{1001}{3} = 1 \Rightarrow c = \tfrac3{1001}$; (c) $c\int_0^2 (1 + 2x)\,dx = 6c = 1 \Rightarrow c = \tfrac16$; (d) $\int_0^\infty \tfrac12 e^{-cx}dx = \tfrac1{2c} = 1 \Rightarrow c = \tfrac12$.

@widget pdf | const:ce4x

## Flat densities and specification limits

When $f$ is constant on an interval (a **uniform** density), areas are rectangles: width × height. A hinge length with $f(x) = 1.25$ on $(74.6, 75.4)$ mm meets specifications 74.7–75.3 mm with probability $0.6 \times 1.25 = 0.75$ (Tutorial 2 PDF Q9). For the metal rods of Q10 ($f(y) = 2$ on $(2.3, 2.8)$), only the part of the specification 2.25–2.75 m that overlaps the support counts: $P(2.3 < Y < 2.75) = 0.45 \times 2 = 0.9$, so **10%** fail. Use *Outside* in the lab to shade the failures directly.

## Which functions are densities?

Check both conditions (Tutorial 2 PDF Q12): $f(x) = x$ on $(-0.5, 0.5)$ is negative on the left half — **no**; $\tfrac12$ on $(-1, 1)$ has area 1 — **yes**; $\tfrac1x$ on $(0, 1)$ has $\int_0^1 \tfrac{dx}x = \infty$ — **no**; $\tfrac13$ on $(0, 1)$ with $\tfrac23$ on $(2, 3)$ has area $\tfrac13 + \tfrac23 = 1$ — **yes**, a density can come in pieces.

## Conditioning on part of the line

Conditional probability works exactly as before, with areas: $P(A \mid B) = P(A \cap B)/P(B)$. For $f(x) = \tfrac1{30}$ on $(0, 30)$ (Tutorial 2 PDF Q13), $P(X > 25 \mid X > 15) = \dfrac{5/30}{15/30} = \tfrac13$.

@widget pdf | u030:cond:gt:25:gt:15
`,
    visual: { widget: 'pdf', arg: 'rain', title: 'Probability is area', blurb: 'Over thirty densities from the slides and both tutorial sheets. Shade any interval, shrink one to a point, condition on part of the line, or find the constant that makes the area 1.' },
    worked: String.raw`
:::example Tutorial Set 2, PDF Q3
$X$ has the PDF $f(x) = -4x$ for $-0.5 < x < 0$, $f(x) = 4x$ for $0 < x < 0.5$, and 0 elsewhere.

**(a)** Sketch $f$. **(b)** Find (i) $P(X \le -0.3)$, (ii) $P(X \le 0.3)$, (iii) $P(-0.2 \le X \le 0.2)$.
:::

:::solution (a) The sketch
A V: two straight lines meeting at 0 at the origin and rising to height 2 at $x = \pm0.5$. Each half is a triangle of area $\tfrac12 \times 0.5 \times 2 = 0.5$, so the total is 1. ✓
:::

:::solution (b) Three areas
(i) $\int_{-0.5}^{-0.3} -4x\,dx = \left[-2x^2\right]_{-0.5}^{-0.3} = -0.18 + 0.5 = 0.32$.
(ii) The whole left half (0.5) plus $\int_0^{0.3} 4x\,dx = 2(0.3)^2 = 0.18$: total $0.68$.
(iii) By symmetry, twice $\int_0^{0.2} 4x\,dx = 2 \times 0.08 = 0.16$.
:::

@widget pdf | vee:area:-0.5:-0.3

:::example Tutorial Set 2, PDF Q11
The time $X$ seconds to complete an assembly operation has $f(x) = 0.1$ for $30 < x < 40$.
**(a)** What proportion of assemblies take more than 35 seconds? **(b)** What time is exceeded by 90% of assemblies?
:::

:::solution Solution
(a) A rectangle: $P(X > 35) = (40 - 35)(0.1) = 0.5$.
(b) We need $t$ with $P(X > t) = 0.9$: $(40 - t)(0.1) = 0.9 \Rightarrow t = 31$ seconds. Only the fastest 10% finish within 31 s.
:::
`,
    quiz: [
      { q: 'For a continuous $X$, $P(X = 2)$ equals …', o: ['$f(2)$', '0', '$F(2)$', 'It depends on $f$'], a: 1, w: 'A single point has no width, so no area.' },
      { q: '$f(x) = cx$ on $0 < x < 2$. What is $c$?', o: ['1/2', '2', '1/4', '1'], a: 0, w: '$c\\int_0^2 x\\,dx = 2c = 1$.' },
      { q: 'Can a density value $f(x)$ be larger than 1?', o: ['No, it is a probability', 'Yes — only the area must be at most 1', 'Only at one point', 'Only for discrete variables'], a: 1, w: 'Density is probability per unit length; $3y^2$ on $(0,1)$ reaches 3.' },
      { q: '$f(x) = 0.25$ on $(-2, 2)$. $P(-1 < X < 0.5) = $', o: ['0.25', '0.375', '0.5', '0.125'], a: 1, w: 'Width 1.5 × height 0.25 = 0.375.' },
      { q: 'For a continuous variable, $P(1 \\le X \\le 3)$ compared with $P(1 < X < 3)$ is …', o: ['bigger', 'smaller', 'the same', 'impossible to compare'], a: 2, w: 'The endpoints carry zero probability.' },
    ],
    exam: String.raw`
- **Show the integral with limits** before evaluating: $\int_1^3 \tfrac19 y^2\,dy$. Most of the marks are there.
- **Cut the limits to the support.** If $f = 0$ outside $(2.3, 2.8)$, integrate only over the overlap.
- "Exactly" for a continuous variable → **0**, with the reason.
- For "verify it is a PDF", show **both** $f \ge 0$ (a sentence is enough) and the integral equal to 1.
`,
    practice: 'pdf',
  },
  {
    id: 'cdf',
    part: 2,
    nav: 'Cumulative distribution functions',
    title: 'Cumulative distribution functions (CDFs)',
    short: 'F(x) = P(X ≤ x): a staircase for discrete variables, a smooth climb for continuous ones — and the fastest way to interval probabilities.',
    source: 'Random Variables slides · CDF; Examples 5–8; Try 3–4 · Tutorial Set 3 CDF Q1–Q17',
    minutes: 28,
    prereq: ['pmf', 'pdf'],
    plain: 'The **cumulative distribution function** answers one question for every $x$: what is the chance that $X$ is **at most** $x$? It starts at 0 on the far left, climbs to 1 on the far right and never goes down. For a discrete variable it climbs in jumps (one jump per value, as tall as that value’s probability); for a continuous variable it climbs smoothly, and its slope is the density.',
    body: String.raw`
## The definition

For any random variable $X$,

$$F(x) = P(X \le x), \qquad -\infty < x < \infty.$$

$$\text{discrete: } F(x) = \sum_{t \le x} f(t), \qquad \text{continuous: } F(x) = \int_{-\infty}^{x} f(t)\,dt.$$

Every CDF has three properties, and a function without them is not a CDF:

1. $0 \le F(x) \le 1$, with $F(x) \to 0$ as $x \to -\infty$ and $F(x) \to 1$ as $x \to \infty$;
2. $F$ is **non-decreasing**: if $a < b$ then $F(a) \le F(b)$;
3. $F$ is **right-continuous** (it takes the upper value at a jump).

## Discrete: a staircase

Example 5 has $f(1) = \tfrac14$, $f(2) = \tfrac12$, $f(5) = \tfrac14$ (the same PMF as Tutorial 3 CDF Q1). Add the probabilities up to each value:

$$F(x) = \begin{cases} 0, & x < 1 \\ \tfrac14, & 1 \le x < 2 \\ \tfrac34, & 2 \le x < 5 \\ 1, & x \ge 5. \end{cases}$$

Between the values $F$ is flat; at each value it jumps by that value's probability. Notice the inequality pattern: $\le$ on the left of each interval, $<$ on the right.

@widget cdf | ex5

### Reading probabilities off a discrete CDF

| want | use |
|---|---|
| $P(X \le a)$ | $F(a)$ |
| $P(X > a)$ | $1 - F(a)$ |
| $P(a < X \le b)$ | $F(b) - F(a)$ |
| $P(X = a)$ | the jump at $a$: $F(a) - F(a^-)$ |
| $P(X < a)$ | $F(a^-)$, the level just *before* $a$ |

Tutorial 3 Q2 has $F = 0, \tfrac16, \tfrac12, 1$ with jumps at $-3, 6, 10$. So $P(X \le 4) = F(4) = \tfrac16$, $P(-5 < X \le 4) = F(4) - F(-5) = \tfrac16$, and $P(X = 4) = 0$ because $F$ has no jump at 4.

### Going back: the PMF from the CDF

The PMF is the list of **jump sizes**. Example 6 has $F = 0.2$ from $-2$, $0.7$ from $0$, $1$ from $2$, so $f(-2) = 0.2$, $f(0) = 0.7 - 0.2 = 0.5$, $f(2) = 1 - 0.7 = 0.3$.

:::warn A printed PMF that doesn't add to 1
The slides' Try 3 lists $f(-5) = 0.3$, $f(-1) = 0.1$, $f(0) = 0.1$, $f(7) = 0.4$. These add to **0.9**, so the staircase would stop at 0.9 and never reach 1 — not a valid distribution. Tutorial 3 CDF Q4 asks the same question with $f(0) = 0.2$, which does add to 1, giving $F = 0, 0.3, 0.4, 0.6, 1$ with jumps at $-5, -1, 0, 7$. Choose *Try 3 as printed* in the lab to see the problem.
:::

## Continuous: a smooth climb

For a density, $F(x)$ is the **area to the left of $x$**, and the two are linked by calculus:

$$F(x) = \int_{-\infty}^{x} f(t)\,dt, \qquad f(x) = F'(x).$$

Example 7 has $f(y) = \tfrac13 y^2$ on $(-1, 2)$. Integrating from the start of the support,

$$F(y) = \int_{-1}^{y} \tfrac13 t^2\,dt = \tfrac19\left(y^3 + 1\right), \quad -1 < y < 2,$$

with $F = 0$ for $y \le -1$ and $F = 1$ for $y \ge 2$. Check the ends: $F(-1) = 0$ and $F(2) = \tfrac{8+1}{9} = 1$. ✓

:::key For continuous variables every interval is $F(b) - F(a)$
Since points carry no probability, $P(a < X < b) = P(a \le X \le b) = F(b) - F(a)$ — no endpoint fuss. And $P(X > a) = 1 - F(a)$.
:::

### Pieces: integrate each one, carrying the total forward

When $f$ is defined in pieces, the CDF on a later piece starts from the area already collected. Try 4 (and Tutorial 3 CDF Q14) gives the CDF $F(z) = \tfrac z8$ on $[0, 2]$ and $\tfrac{z^2}{16}$ on $[2, 4]$. Differentiating piece by piece gives the PDF $f(z) = \tfrac18$ on $(0, 2)$ and $\tfrac z8$ on $(2, 4)$, and

$$P(1 \le Z \le 3) = F(3) - F(1) = \tfrac9{16} - \tfrac18 = \tfrac7{16}, \qquad P(Z < 3) = \tfrac9{16}.$$

@widget cdf | try4

For the reverse direction — the PDF from a CDF, Example 8 — differentiate each piece: $F = \tfrac12(x + 1)^2$ on $[-1, 0]$ and $1 - \tfrac12(1 - x)^2$ on $[0, 1]$ give $f = x + 1$ and $f = 1 - x$: a triangle.

## Conditional probabilities with $F$

$P(A \mid B) = P(A \cap B)/P(B)$, and the CDF supplies both pieces. If the condition contains the event, the intersection is just the event:

$$P(X > 8 \mid X > 3) = \frac{P(X > 8)}{P(X > 3)} = \frac{1 - F(8)}{1 - F(3)}.$$

Two traps from the sheets: in Try 4(c), $P(Z > 1 \mid Z > 2) = 1$, because $Z > 2$ already guarantees $Z > 1$ (the reverse, $P(Z > 2 \mid Z > 1)$, is $\tfrac{3/4}{7/8} = \tfrac67$). And Tutorial 3 Q13's exponential $F(x) = 1 - e^{-x}$ gives $P(X > 8 \mid X > 3) = e^{-5} = P(X > 5)$: the waiting time forgets the 3 units already waited.

## Is it a CDF?

Tutorial 3 CDF Q10 lists four candidates for a *continuous* variable. Only (b), $F(x) = x^2$ on $[0, 1]$, works: (a) jumps from 0 to 1 at $x = -1$ and then decreases; (c) jumps to $\tfrac12$ at 0, so it belongs to a discrete (or mixed) variable, not a continuous one; (d) takes the value $-1$, but a CDF can never be negative.
`,
    visual: { widget: 'cdf', arg: 'ex5', title: 'The CDF lab', blurb: 'Discrete staircases and smooth continuous CDFs from the slides and Tutorial Set 3, drawn under their PMF or PDF with a linked cursor, plus an interval tool that handles ≤ and < correctly.' },
    worked: String.raw`
:::example Tutorial Set 3, CDF Q8
$X$ has PDF $f(x) = kx$ for $1 \le x \le 5$.

**(a)** Find $k$. **(b)** Find (i) $P(X < 4)$, (ii) $P(2 \le X \le 3)$, (iii) $P(X > 7)$, (iv) $P(X > 4 \mid X > 2)$. **(c)** Find the CDF. **(d)** Redo (b) with it. **(e)** Sketch it. **(f)** Is $F$ continuous everywhere?
:::

:::solution (a) and (c): k and the CDF
$k\int_1^5 x\,dx = k \cdot \tfrac{25 - 1}{2} = 12k = 1$, so $k = \tfrac1{12}$.
$$F(x) = \int_1^x \tfrac t{12}\,dt = \frac{x^2 - 1}{24}, \quad 1 \le x \le 5,$$
with $F = 0$ for $x < 1$ and $F = 1$ for $x > 5$.
:::

:::solution (b) and (d): the probabilities, by the CDF
(i) $F(4) = \tfrac{15}{24} = \tfrac58$. (ii) $F(3) - F(2) = \tfrac{8 - 3}{24} = \tfrac5{24}$. (iii) $X$ never exceeds 5, so $0$.
(iv) $\dfrac{1 - F(4)}{1 - F(2)} = \dfrac{9/24}{21/24} = \dfrac37$.
:::

:::solution (e) and (f): the graph
$F$ is 0 up to $x = 1$, rises along the curve $(x^2 - 1)/24$ to 1 at $x = 5$, then stays at 1. It is continuous everywhere: at $x = 1$ the formula gives 0 and at $x = 5$ it gives 1, matching the flat parts — as every continuous variable's CDF must be.

@widget cdf | kx
:::

:::example Tutorial Set 3, CDF Q6
A motor still working after 4 years lasts $X$ years in total, with $F(x) = 1 - \dfrac{16}{x^2}$ for $x \ge 4$ (and 0 before). Find the PDF, and the probability that a 4-year-old motor works (i) at least 5 years, (ii) less than 10 years, (iii) between 5 and 7 years.
:::

:::solution Solution
$f(x) = F'(x) = \dfrac{32}{x^3}$ for $x > 4$.
(i) $1 - F(5) = \tfrac{16}{25} = 0.64$. (ii) $F(10) = 1 - 0.16 = 0.84$. (iii) $F(7) - F(5) = \tfrac{16}{25} - \tfrac{16}{49} = \tfrac{384}{1225} \approx 0.3135$.
:::
`,
    quiz: [
      { q: 'For any random variable, $F(x)$ as $x \\to \\infty$ tends to …', o: ['0', '1', '$\\infty$', 'the mean'], a: 1, w: 'Eventually all the probability is to the left.' },
      { q: 'A discrete CDF jumps from 0.4 to 0.9 at $x = 5$. What is $P(X = 5)$?', o: ['0.9', '0.4', '0.5', '0'], a: 2, w: 'The jump size is the probability at that value.' },
      { q: 'For a continuous $X$ with CDF $F$, $P(X > 2)$ is …', o: ['$F(2)$', '$1 - F(2)$', '$F\'(2)$', '$F(2) - F(0)$'], a: 1, w: 'The complement of $X \\le 2$.' },
      { q: 'Given $F(x) = 1 - e^{-0.01x}$ for $x \\ge 0$, the PDF is …', o: ['$e^{-0.01x}$', '$0.01e^{-0.01x}$', '$-0.01e^{-0.01x}$', '$1 - 0.01e^{-0.01x}$'], a: 1, w: 'Differentiate: $f = F\' = 0.01e^{-0.01x}$.' },
      { q: 'Which of these can never happen for a CDF?', o: ['It is flat for a while', 'It jumps up', 'It goes down', 'It equals 1 for all large $x$'], a: 2, w: 'A CDF is non-decreasing.' },
    ],
    exam: String.raw`
- Write a CDF **for all $x$**, with the 0 and 1 pieces and the right inequality signs ($\le$ on the left of each discrete step).
- For a continuous CDF, **check the joins**: the formula must give 0 at the start of the support and 1 at the end.
- For discrete variables, $P(X < a)$ and $P(X \le a)$ differ by the jump at $a$; for continuous variables they are equal.
- "Find the PDF from the CDF" → **differentiate each piece**; "find the CDF from the PDF" → **integrate from the start of the support**, carrying earlier area forward.
`,
    practice: 'cdf',
  },
];
