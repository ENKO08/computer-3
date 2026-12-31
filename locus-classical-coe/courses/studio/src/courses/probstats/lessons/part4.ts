import type { Lesson } from '../../../kit/types';

export const PART4: Lesson[] = [
  {
    id: 'bernoulli',
    part: 4,
    nav: 'Discrete uniform and Bernoulli',
    title: 'The discrete uniform and Bernoulli distributions',
    short: 'Equally likely values, and a single yes/no trial — the two building blocks of the special discrete distributions.',
    source: 'Special Discrete Distributions slides · Discrete Uniform; Bernoulli Process (with examples)',
    minutes: 16,
    prereq: ['variance'],
    plain: 'The **discrete uniform** distribution gives every possible value the same chance — a fair die, a random digit. The **Bernoulli** distribution is a single trial with two results, success (1) with probability $p$ and failure (0) with probability $1 - p$. Repeat a Bernoulli trial independently and count, or wait, and you get the binomial, geometric and negative binomial distributions of the next lessons.',
    body: String.raw`
## The discrete uniform distribution

$X$ is **discrete uniform** on $k$ values $x_1, \dots, x_k$ when each has the same probability:

$$P(X = x_i) = \frac1k, \qquad i = 1, \dots, k.$$

When the values are the consecutive integers $a, a + 1, \dots, b$ (so $k = b - a + 1$),

$$E(X) = \frac{a + b}{2}, \qquad \operatorname{Var}(X) = \frac{k^2 - 1}{12} = \frac{(b - a + 1)^2 - 1}{12}.$$

The mean is the midpoint, by symmetry. For a fair die ($a = 1$, $b = 6$): $E(X) = 3.5$ and $\operatorname{Var}(X) = \tfrac{35}{12}$.

:::example The slides' uniform example
$X$ is uniform on the integers $0, 1, \dots, 9$, so $k = 10$, $f(x) = 0.1$,
$$E(X) = \tfrac{0 + 9}{2} = 4.5, \qquad \operatorname{Var}(X) = \tfrac{10^2 - 1}{12} = \tfrac{99}{12} = 8.25.$$
For $Y = 5X$, the rules for $aX + b$ give
$$E(Y) = 5(4.5) = 22.5, \qquad \operatorname{Var}(Y) = 25(8.25) = 206.25, \qquad \operatorname{SD}(Y) = \sqrt{206.25} \approx 14.36.$$
:::

The stretch by 5 spreads the ten bars five times as far apart; their heights stay at 0.1:

@widget mean | transform:digits:5:0

## The Bernoulli distribution

A **Bernoulli trial** has exactly two outcomes, labelled success ($X = 1$) and failure ($X = 0$):

$$P(X = 1) = p, \qquad P(X = 0) = 1 - p = q, \qquad\text{or}\qquad f(x) = p^x q^{1-x},\; x = 0, 1.$$

Its moments come straight from the definitions — and since $X^2 = X$ when $X$ is 0 or 1, $E(X^2) = E(X)$:

$$E(X) = 0 \cdot q + 1 \cdot p = p, \qquad \operatorname{Var}(X) = E(X^2) - p^2 = p - p^2 = pq, \qquad M_X(t) = q + pe^t.$$

:::example The slides' Bernoulli example
A fair die is tossed; $W = 1$ if a 2 shows and $W = 0$ otherwise.
(a) $W$ is Bernoulli with $p = \tfrac16$: $P(W = 1) = \tfrac16$, $P(W = 0) = \tfrac56$.
(b) $E(W) = \tfrac16$ and $\operatorname{Var}(W) = \tfrac16 \cdot \tfrac56 = \tfrac5{36}$.
:::

:::note "Success" is just a label
Success means "the outcome we are counting", not "a good thing". A defective item, a failed weld or a 2 on a die can all be the success.
:::

## The Bernoulli process

A **Bernoulli process** is a sequence of trials with three properties:

1. each trial is a success or a failure;
2. the probability of success, $p$, is the **same** on every trial;
3. the trials are **independent**.

Three questions about such a sequence give three distributions — the rest of this part of the course:

| question | random variable | distribution |
|---|---|---|
| how many successes in $n$ trials? | $X \in \{0, 1, \dots, n\}$ | **binomial** |
| on which trial is the first success? | $X \in \{1, 2, \dots\}$ | **geometric** |
| on which trial is the $k$th success? | $X \in \{k, k + 1, \dots\}$ | **negative binomial** |

Because the trials are independent, the probability of any particular sequence is a product: $S, F, S$ has probability $p \cdot q \cdot p = p^2 q$.
`,
    visual: { widget: 'mean', arg: 'transform:digits:5:0', title: 'A uniform digit, stretched', blurb: 'The ten equally likely digits and Y = 5X side by side: the mean moves from 4.5 to 22.5 and the SD from 2.87 to 14.36, exactly as E(aX) = aE(X) and SD(aX) = |a|SD(X) predict.' },
    worked: String.raw`
:::example Exam-style question
A ticket number is a random integer from 1 to 20, all equally likely. A ticket wins if its number is a multiple of 5.

**(a)** Find the mean and variance of the ticket number $X$.
**(b)** Let $W = 1$ if a ticket wins. What distribution does $W$ have? Find $E(W)$ and $\operatorname{Var}(W)$.
**(c)** Find the MGF of $W$ and use it to confirm $E(W)$.
:::

:::solution (a) Uniform on 1 … 20
$k = 20$: $E(X) = \tfrac{1 + 20}{2} = 10.5$ and $\operatorname{Var}(X) = \tfrac{20^2 - 1}{12} = \tfrac{399}{12} = 33.25$.
:::

:::solution (b) A Bernoulli trial
Four numbers (5, 10, 15, 20) win, so $p = \tfrac4{20} = 0.2$ and $W \sim$ Bernoulli(0.2): $E(W) = 0.2$, $\operatorname{Var}(W) = 0.2 \times 0.8 = 0.16$.
:::

:::solution (c) The MGF
$M_W(t) = E(e^{tW}) = 0.8e^{0} + 0.2e^{t} = 0.8 + 0.2e^t$, and $M_W'(t) = 0.2e^t$, so $M_W'(0) = 0.2 = E(W)$. ✓
:::
`,
    quiz: [
      { q: 'A fair die: $E(X) = $', o: ['3', '3.5', '4', '21/5'], a: 1, w: '$(1 + 6)/2 = 3.5$.' },
      { q: 'A Bernoulli variable has $p = 0.3$. Its variance is …', o: ['0.3', '0.09', '0.21', '0.7'], a: 2, w: '$pq = 0.3 \\times 0.7 = 0.21$.' },
      { q: 'Uniform on 0 … 9 has variance 8.25. What is $\\operatorname{Var}(5X)$?', o: ['41.25', '206.25', '8.25', '13.25'], a: 1, w: '$5^2 \\times 8.25$.' },
      { q: 'Which is NOT a property of a Bernoulli process?', o: ['Two outcomes per trial', 'Constant $p$', 'Independent trials', 'A fixed number of successes'], a: 3, w: 'The number of successes is what we count — it varies.' },
      { q: 'The MGF of a Bernoulli(p) variable is …', o: ['$pe^t$', '$q + pe^t$', '$(q + pe^t)^n$', '$e^{p(e^t - 1)}$'], a: 1, w: '$E(e^{tW}) = q\\,e^0 + p\\,e^t$.' },
    ],
    exam: String.raw`
- For a uniform variable, quote $E = \tfrac{a+b}2$ and $\operatorname{Var} = \tfrac{k^2 - 1}{12}$ with $k$ = **the number of values** (not $b - a$).
- For a Bernoulli variable, **define success** in words before writing $p$.
- Linear changes of a variable ($Y = 5X$) use the $aX + b$ rules — don't rebuild the distribution.
`,
    practice: 'binom',
  },
  {
    id: 'binomial',
    part: 4,
    nav: 'The binomial distribution',
    title: 'The binomial distribution',
    short: 'Successes in n independent trials with constant p: P(X = k) = C(n,k) p^k q^(n−k), mean np, variance npq.',
    source: 'Special Discrete Distributions slides · Binomial Distribution (three examples)',
    minutes: 24,
    prereq: ['bernoulli', 'mgf'],
    plain: 'Repeat the same yes/no trial a fixed number of times, independently, and count the yeses. Any particular arrangement of $k$ successes and $n - k$ failures has probability $p^k(1-p)^{n-k}$; the number of such arrangements is $\\binom nk$. Multiply, and you have the **binomial** probability. On average you get $np$ successes.',
    body: String.raw`
## When is it binomial?

$X \sim \text{Bin}(n, p)$ counts the successes in a Bernoulli process stopped after $n$ trials. Check four conditions — examiners often ask for them:

1. a **fixed** number of trials $n$;
2. each trial a **success or failure**;
3. the **same** probability of success $p$ on every trial;
4. the trials are **independent**.

## Where the formula comes from

Take $n = 4$ coins and ask for exactly 2 heads. One way is $HHTT$, with probability $p \cdot p \cdot q \cdot q = p^2q^2$. Every other arrangement of two H's and two T's — $HTHT$, $HTTH$, $THHT$, $THTH$, $TTHH$ — has the same probability. There are $\binom42 = 6$ of them, so

$$P(X = 2) = 6\,p^2 q^2 = 6\left(\tfrac12\right)^4 = \tfrac6{16} = \tfrac38.$$

In general, choosing which $k$ of the $n$ trials are the successes can be done in $\binom nk$ ways, each with probability $p^k q^{n-k}$:

$$P(X = k) = \binom{n}{k} p^k (1 - p)^{n-k}, \qquad k = 0, 1, \dots, n.$$

@widget binom | coins

## Mean, variance and MGF

$X$ is a sum of $n$ independent Bernoulli($p$) variables, so the means and variances add, and the MGFs multiply:

$$E(X) = np, \qquad \operatorname{Var}(X) = np(1 - p), \qquad M_X(t) = (q + pe^t)^n.$$

For the four coins: $E(X) = 4 \cdot \tfrac12 = 2$ heads and $\operatorname{Var}(X) = 4 \cdot \tfrac12 \cdot \tfrac12 = 1$.

:::example Defective items (the slides' second example)
Items are defective with probability 0.1, independently. In a sample of 3, what is the probability of **at most one** defective? $X \sim \text{Bin}(3, 0.1)$:
$$P(X \le 1) = P(0) + P(1) = (0.9)^3 + \binom31(0.1)(0.9)^2 = 0.729 + 0.243 = 0.972.$$
:::

:::example Spotting a binomial from its MGF (the slides' third example)
$M_X(t) = \dfrac{(2 + 3e^t)^6}{5^6} = \left(\tfrac25 + \tfrac35 e^t\right)^6$. This has the form $(q + pe^t)^n$ with $n = 6$, $p = \tfrac35$, $q = \tfrac25$ — and an MGF fixes the distribution — so $X \sim \text{Bin}(6, \tfrac35)$. Then
$$P(X \ge 1) = 1 - P(X = 0) = 1 - \left(\tfrac25\right)^6 = 1 - 0.004096 = 0.995904.$$
:::

## Shape

The binomial is symmetric when $p = \tfrac12$, piles up near 0 when $p$ is small (a long right tail) and near $n$ when $p$ is large. Its peak sits close to $np$. Drag $n$ and $p$ in the lab to see it.

:::key Complements save work
"At least one" is $1 - P(0)$. "At least 2" is $1 - P(0) - P(1)$. For $n = 12$, adding $P(2) + \dots + P(12)$ would take eleven terms; the complement takes two.
:::

:::warn Not binomial: sampling without replacement
If you draw 5 cars from a lot of 30 and don't put them back, the chance of a compact changes after every draw — condition 3 fails. That needs the **hypergeometric** distribution of the next lesson. Sampling *with* replacement, or from a very large population, is binomial.
:::
`,
    visual: { widget: 'binom', arg: 'coins', title: 'The binomial explorer', blurb: 'Set n and p, pick an event, and see the bars that make it up. For small n every success/failure sequence is listed, so you can count the C(n, k) arrangements yourself.' },
    worked: String.raw`
:::example Exam-style question
A machine fills bags, and 15% of bags are underweight, independently. An inspector takes 8 bags.

**(a)** Explain why the number underweight, $X$, is binomial, and state $n$ and $p$.
**(b)** Find $P(X = 2)$. **(c)** Find $P(X \ge 2)$. **(d)** Find the mean and SD of $X$.
:::

:::solution (a) The model
A fixed number of trials ($n = 8$ bags); each underweight or not; the same probability $p = 0.15$ for every bag; bags independent. So $X \sim \text{Bin}(8, 0.15)$.
:::

:::solution (b) Exactly two
$$P(X = 2) = \binom82(0.15)^2(0.85)^6 = 28 \times 0.0225 \times 0.37715 = 0.2376.$$
:::

:::solution (c) At least two — by the complement
$P(0) = 0.85^8 = 0.27249$ and $P(1) = 8(0.15)(0.85)^7 = 0.38469$, so
$$P(X \ge 2) = 1 - 0.27249 - 0.38469 = 0.3428.$$
:::

:::solution (d) Mean and SD
$E(X) = 8(0.15) = 1.2$ bags; $\operatorname{Var}(X) = 8(0.15)(0.85) = 1.02$, so $\operatorname{SD}(X) = \sqrt{1.02} \approx 1.01$.
:::

@widget binom | 8:0.15
`,
    quiz: [
      { q: 'Which situation is binomial?', o: ['Rolling a die until a 6', 'Counting heads in 10 coin tosses', 'Choosing 3 cards without replacement and counting aces', 'Counting cars passing in an hour'], a: 1, w: 'Fixed n, two outcomes, constant p, independent tosses. The others are geometric, hypergeometric and Poisson.' },
      { q: '$X \\sim \\text{Bin}(5, 0.2)$. $P(X = 0) = $', o: ['0.2', '0.32768', '0.8', '0.00032'], a: 1, w: '$0.8^5 = 0.32768$.' },
      { q: '$X \\sim \\text{Bin}(20, 0.3)$. $E(X)$ and $\\operatorname{Var}(X)$ are …', o: ['6 and 4.2', '6 and 6', '0.3 and 0.21', '14 and 4.2'], a: 0, w: '$np = 6$, $np(1-p) = 4.2$.' },
      { q: '$M_X(t) = (0.7 + 0.3e^t)^{10}$. The distribution is …', o: ['Bin(10, 0.7)', 'Bin(10, 0.3)', 'Bin(0.3, 10)', 'Poisson(3)'], a: 1, w: 'The coefficient of $e^t$ is $p$.' },
      { q: 'How many sequences of 5 trials have exactly 2 successes?', o: ['5', '10', '20', '32'], a: 1, w: '$\\binom52 = 10$.' },
    ],
    exam: String.raw`
- **Justify the model**: list the four conditions in the context of the question.
- Write the formula with numbers in before the answer: $\binom82(0.15)^2(0.85)^6$.
- "At least", "more than", "fewer than": decide which values are included, then use the **complement** when it is shorter.
- Keep 4–5 significant figures inside a calculation; round only the final answer.
`,
    practice: 'binom',
  },
  {
    id: 'sampling',
    part: 4,
    nav: 'Multinomial and hypergeometric',
    title: 'The multinomial and hypergeometric distributions',
    short: 'More than two outcome types (multinomial), and sampling without replacement from a finite lot (hypergeometric).',
    source: 'Special Discrete Distributions slides · Multinomial Distribution; Hypergeometric Distribution (with examples)',
    minutes: 24,
    prereq: ['binomial'],
    plain: 'The binomial has two weaknesses. If each trial can end in **more than two** ways — defect-free, scratched, dented — you need the **multinomial**, which counts how many trials land in each category. If you **don’t put items back** after choosing them, the chances change from draw to draw and the trials aren’t independent; counting combinations instead gives the **hypergeometric**.',
    body: String.raw`
## The multinomial: more than two categories

Each of $n$ independent trials lands in one of $k$ categories with probabilities $p_1, \dots, p_k$ (adding to 1). Let $Y_i$ be the number in category $i$, so $y_1 + \dots + y_k = n$. Then

$$P(Y_1 = y_1, \dots, Y_k = y_k) = \frac{n!}{y_1!\,y_2!\cdots y_k!}\;p_1^{y_1} p_2^{y_2}\cdots p_k^{y_k}.$$

The fraction counts the **orderings** of the $n$ trials that give these counts; the product of powers is the probability of any one ordering. With $k = 2$ it is exactly the binomial.

:::example The slides' multinomial example
Items are defect-free (60%), have a type X defect (30%) or a type Y defect (10%). In a sample of 10, the probability of 5 defect-free, 2 type X and 3 type Y is
$$\frac{10!}{5!\,2!\,3!}(0.6)^5(0.3)^2(0.1)^3 = 2520 \times 0.07776 \times 0.09 \times 0.001 \approx 0.0176.$$
:::

Each count on its own is binomial — a trial either is or isn't in category $i$ — so

$$E(Y_i) = np_i, \qquad \operatorname{Var}(Y_i) = np_i(1 - p_i).$$

For the items: $E(Y_1) = 6$, $\operatorname{Var}(Y_1) = 2.4$; $E(Y_2) = 3$, $\operatorname{Var}(Y_2) = 2.1$; $E(Y_3) = 1$, $\operatorname{Var}(Y_3) = 0.9$.

:::warn A slip on the slide
The slide's last line works $Y_3$ with $p_3 = 0.2$, giving 2 and 1.6. The question says 10% have a type Y defect, so $p_3 = 0.1$, $E(Y_3) = 1$ and $\operatorname{Var}(Y_3) = 0.9$. (The three means must add to $n = 10$: $6 + 3 + 1 = 10$. ✓)
:::

@widget multi

## The hypergeometric: sampling without replacement

A lot of $N$ items contains $K$ "successes" (compact cars, defectives). Draw $n$ **without replacement** and let $X$ be the number of successes drawn. Every set of $n$ items is equally likely, so count:

$$P(X = x) = \frac{\binom Kx\binom{N-K}{n-x}}{\binom Nn}, \qquad x = 0, 1, \dots, \min(n, K).$$

Choose the $x$ successes from the $K$ available, the $n - x$ failures from the $N - K$ others, and divide by all ways of choosing $n$ from $N$.

$$E(X) = n\frac KN, \qquad \operatorname{Var}(X) = n\frac KN\left(1 - \frac KN\right)\frac{N - n}{N - 1}.$$

The mean is the binomial's, with $p = K/N$. The variance carries an extra **finite population correction** $\frac{N - n}{N - 1} < 1$: without replacement the sample can't drift as far from the lot's make-up.

@widget urn | cars

:::example The slides' car-dealer example
A dealer has $N = 30$ cars, $K = 10$ of them compact, and makes the next $n = 5$ sales. $\binom{30}5 = 142\,506$.

| question | working | answer |
|---|---|---|
| exactly one compact | $\binom{10}1\binom{20}4 / \binom{30}5 = 10 \times 4845 / 142506$ | $0.3400$ |
| at least one compact | $1 - \binom{20}5/\binom{30}5 = 1 - 15504/142506$ | $0.8912$ |
| all five compact | $\binom{10}5/\binom{30}5 = 252/142506$ | $0.0018$ |
| expected number | $5 \times \tfrac{10}{30}$ | $1.67$ |
| variance | $5 \cdot \tfrac13 \cdot \tfrac23 \cdot \tfrac{25}{29}$ | $0.96$ |
:::

:::key With or without replacement?
Without replacement → hypergeometric. With replacement, or when $N$ is huge compared with $n$ (so removing a few items barely changes $K/N$) → binomial with $p = K/N$. In the lab the bars (hypergeometric) and dots (binomial) separate when $n$ is a large share of $N$ and merge when $N$ is large.
:::
`,
    visual: { widget: 'urn', arg: 'cars', title: 'Drawing without replacement', blurb: 'Sell five of thirty cars one at a time and watch the chance of a compact change on every draw. The chart compares the exact hypergeometric with the binomial you would get by putting cars back.' },
    worked: String.raw`
:::example Exam-style question
A box holds 12 fuses, 3 of them faulty. An electrician takes 4 at random, without replacement.

**(a)** Find the probability that none of the 4 is faulty.
**(b)** Find the probability that exactly 2 are faulty.
**(c)** Find the mean and variance of the number faulty.
**(d)** Repeat (a) as if the fuses were replaced after each draw, and explain the difference.
:::

:::solution (a) None faulty
$N = 12$, $K = 3$, $n = 4$, $\binom{12}4 = 495$:
$$P(X = 0) = \frac{\binom30\binom94}{495} = \frac{126}{495} = 0.2545.$$
:::

:::solution (b) Exactly two faulty
$$P(X = 2) = \frac{\binom32\binom92}{495} = \frac{3 \times 36}{495} = \frac{108}{495} = 0.2182.$$
:::

:::solution (c) Mean and variance
$E(X) = 4 \cdot \tfrac3{12} = 1$, $\operatorname{Var}(X) = 4 \cdot \tfrac14 \cdot \tfrac34 \cdot \tfrac{12 - 4}{12 - 1} = 0.75 \times \tfrac8{11} = 0.5455$.
:::

:::solution (d) With replacement
Then $X \sim \text{Bin}(4, 0.25)$ and $P(X = 0) = 0.75^4 = 0.3164$ — noticeably higher. Without replacement, every good fuse removed makes the next draw *more* likely to be faulty (3/11, then 3/10, …), so "no faulty fuse at all" is less likely. With only 12 fuses, 4 draws is a third of the box, so the difference is large.
:::
`,
    quiz: [
      { q: 'Drawing 5 cards from a deck without replacement and counting hearts is …', o: ['binomial', 'hypergeometric', 'geometric', 'multinomial'], a: 1, w: 'A finite deck, no replacement.' },
      { q: 'For a hypergeometric with $N = 20$, $K = 5$, $n = 4$, $E(X) = $', o: ['1', '1.25', '0.25', '4'], a: 0, w: '$nK/N = 4 \\times 5/20 = 1$.' },
      { q: 'The factor $\\frac{N - n}{N - 1}$ in the hypergeometric variance …', o: ['makes it larger than the binomial’s', 'makes it smaller than the binomial’s', 'is always 1', 'only matters when $n = 1$'], a: 1, w: 'It is less than 1 whenever $n > 1$.' },
      { q: 'In a multinomial with $n = 10$ and $p_1 = 0.6$, $E(Y_1)$ is …', o: ['0.6', '6', '2.4', '10'], a: 1, w: 'Each count is binomial: $np_1 = 6$.' },
      { q: '$\\frac{10!}{5!\\,2!\\,3!}$ counts …', o: ['the probability of the outcome', 'the orderings of 10 trials with counts 5, 2, 3', 'the number of categories', 'the variance'], a: 1, w: 'It is the number of arrangements; each has the same probability.' },
    ],
    exam: String.raw`
- Say **why** it's hypergeometric: "sampling without replacement from a finite lot of $N$".
- Write $\binom Kx\binom{N-K}{n-x}/\binom Nn$ with numbers before calculating; examiners give the method mark for it.
- For the multinomial, check that the **counts add to $n$** and the **probabilities add to 1**.
- "At least one" → $1 - P(X = 0)$, just as for the binomial.
`,
    practice: 'hyper',
  },
];
