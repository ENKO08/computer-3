import type { Lesson } from '../../../kit/types';

export const PART5: Lesson[] = [
  {
    id: 'geometric',
    part: 5,
    nav: 'Geometric and negative binomial',
    title: 'Waiting for success: the geometric and negative binomial distributions',
    short: 'How long until the first (or kth) success? Two ways to count, P(X > x) = qˣ, and the lack-of-memory property.',
    source: 'Special Discrete Distributions slides · Geometric Distribution; Negative Binomial Distribution (with examples)',
    minutes: 24,
    prereq: ['binomial'],
    plain: 'Keep repeating the same independent trial until it succeeds. The **geometric** distribution gives the chance that the first success comes on trial 1, 2, 3, …: you need $x - 1$ failures and then a success, so $P(X = x) = (1-p)^{x-1}p$. The **negative binomial** waits for the $k$th success instead. On average you wait $1/p$ trials for one success and $k/p$ for $k$. And the geometric has no memory: however long you’ve waited, the wait still to come looks exactly like a fresh start.',
    body: String.raw`
## Two ways to count the wait

The slides define the geometric random variable in two ways, and both appear in exams:

| | trials **until** the first success | failures **before** the first success |
|---|---|---|
| values | $x = 1, 2, 3, \dots$ | $y = 0, 1, 2, \dots$ |
| PMF | $p(1 - p)^{x-1}$ | $p(1 - p)^{y}$ |
| mean | $\dfrac1p$ | $\dfrac{1 - p}{p} = \dfrac1p - 1$ |
| variance | $\dfrac{1 - p}{p^2}$ | $\dfrac{1 - p}{p^2}$ |
| MGF | $\dfrac{pe^t}{1 - qe^t}$ | $\dfrac{p}{1 - qe^t}$ |

They differ only by a shift, $Y = X - 1$, so the variance is the same. The MGFs exist for $t < -\ln q$, where $qe^t < 1$. Always say **which** you are using.

:::derive Where the PMF comes from
The first success is on trial $x$ exactly when trials $1, \dots, x - 1$ fail and trial $x$ succeeds. By independence that is $q^{x-1}p$. The probabilities add to 1 because $p(1 + q + q^2 + \dots) = p \cdot \tfrac1{1 - q} = 1$.
:::

## The tail: $P(X > x) = q^x$

"More than $x$ trials are needed" means "the first $x$ trials all fail", so

$$P(X > x) = q^x \qquad (X = \text{trials}).$$

(The slides prove it by adding the geometric series $pq^x + pq^{x+1} + \dots = pq^x/(1 - q) = q^x$.) This turns "at least" and "more than" questions into one power.

:::example The slides' first geometric example
A consignment is 10% defective; items are drawn until a defective is found. $P(\text{fewer than 4 draws})$:
$$P(X < 4) = P(1) + P(2) + P(3) = 0.1 + 0.1(0.9) + 0.1(0.9)^2 = 0.1 + 0.09 + 0.081 = 0.271,$$
or by the tail, $1 - P(X > 3) = 1 - 0.9^3 = 0.271$. Counting non-defectives $Y$ instead, "fewer than 4 draws" is $Y \le 2$, and $P(0) + P(1) + P(2)$ gives the same 0.271.
:::

:::example The slides' second geometric example
A die is thrown until a 6 appears. More than 20 throws are needed exactly when the first 20 throws all miss:
$$P(X > 20) = \left(\tfrac56\right)^{20} \approx 0.0261 \approx 2.6\%.$$
In failure-counting terms it is "at least 20 failures before the first 6", the same number.
:::

@widget wait | consign

## No memory

$$P(X > s + t \mid X > s) = \frac{P(X > s + t)}{P(X > s)} = \frac{q^{s+t}}{q^s} = q^t = P(X > t).$$

Having already waited $s$ trials without success changes nothing: the future wait has the same distribution as if you were starting now. In the slides' words, if a six came up twice in 15 rolls, the chance of a six in the next $n$ rolls doesn't depend on what happened in those 15. The geometric is the only discrete distribution with this property (the exponential is its continuous twin — compare Tutorial 3 CDF Q13).

:::warn Gambler's fallacy
"No six for 20 throws, so one is due" is false. The die has no memory; the next throw is a six with probability $\tfrac16$, as always.
:::

## The negative binomial: waiting for the $k$th success

Now wait for $k$ successes. The $k$th success falls on trial $x$ when the first $x - 1$ trials contain exactly $k - 1$ successes (a binomial count) and trial $x$ is a success:

$$P(X = x) = \binom{x - 1}{k - 1}p^k(1 - p)^{x - k}, \qquad x = k, k + 1, \dots$$

$$E(X) = \frac kp, \qquad \operatorname{Var}(X) = \frac{k(1 - p)}{p^2}, \qquad M_X(t) = \left(\frac{pe^t}{1 - qe^t}\right)^k.$$

With $k = 1$ it is the geometric. It is also the sum of $k$ independent geometric waits, which is why the mean and variance are $k$ times the geometric's. Counting failures $Y = X - k$ instead gives $P(Y = y) = \binom{y + k - 1}{k - 1}p^k q^y$ for $y = 0, 1, 2, \dots$, with mean $kq/p$. (The slide's second definition writes the range as $x = k, k + 1, \dots$; for failures it should start at 0.)

:::example The slides' negative binomial example
An exploratory well strikes oil with probability 0.3. The probability that the 4th strike comes on the 8th well:
$$P(X = 8) = \binom73(0.3)^4(0.7)^4 = 35 \times 0.0081 \times 0.2401 \approx 0.0681.$$
For **five** producing wells ($k = 5$), the number of wells drilled has
$$E(X) = \frac5{0.3} \approx 16.67, \qquad \operatorname{Var}(X) = \frac{5(0.7)}{0.3^2} \approx 38.89.$$
:::

:::warn The slide uses k = 4 for the five-well part
The slide's working for the mean and variance keeps $k = 4$ (giving 13.33 and 31.11), although the question asks about five producing wells. With $k = 5$ the answers are 16.67 and 38.89.
:::

@widget wait | oil
`,
    visual: { widget: 'wait', arg: 'consign', title: 'Waiting for a success', blurb: 'The distribution of the trial on which the first — or kth — success arrives, with the event shaded, both counting conventions, a simulated run of trials, and the lack-of-memory property in numbers.' },
    worked: String.raw`
:::example Exam-style question
A quality inspector tests circuit boards one at a time; each independently fails the test with probability 0.08.

**(a)** Find the probability that the first failed board is the 5th tested.
**(b)** Find the probability that more than 10 boards must be tested to find a failure.
**(c)** Six boards have passed. What is the probability that more than 10 *further* boards are needed?
**(d)** Find the probability that the 2nd failure is found on the 10th board, and the expected number of boards tested to find 2 failures.
:::

:::solution (a) First failure on board 5
Geometric (trials), $p = 0.08$: $P(X = 5) = 0.08(0.92)^4 = 0.08 \times 0.71639 = 0.0573$.
:::

:::solution (b) More than 10 boards
The first 10 all pass: $P(X > 10) = 0.92^{10} = 0.4344$.
:::

:::solution (c) Six already passed
By the lack of memory, $P(X > 16 \mid X > 6) = P(X > 10) = 0.4344$ — exactly (b). The six passes don't change the future.
:::

:::solution (d) The second failure
Negative binomial with $k = 2$: $P(X = 10) = \binom91(0.08)^2(0.92)^8 = 9 \times 0.0064 \times 0.51322 = 0.0296$. Expected boards: $k/p = 2/0.08 = 25$.
:::
`,
    quiz: [
      { q: '$p = 0.2$, counting trials. $P(X = 3) = $', o: ['0.128', '0.008', '0.16', '0.512'], a: 0, w: '$0.2(0.8)^2 = 0.128$.' },
      { q: '$p = 0.25$, counting trials. $P(X > 4) = $', o: ['0.25', '0.3164', '0.75', '0.0039'], a: 1, w: '$0.75^4 = 0.3164$: the first four fail.' },
      { q: 'The mean number of trials to the first success when $p = 0.1$ is …', o: ['9', '10', '0.1', '90'], a: 1, w: '$1/p = 10$ (failures before it: 9).' },
      { q: 'After 50 failures, the probability that the next trial succeeds is …', o: ['larger than $p$', 'smaller than $p$', 'still $p$', '1'], a: 2, w: 'Independent trials have no memory.' },
      { q: 'The expected number of trials to the 3rd success with $p = 0.5$ is …', o: ['3', '6', '1.5', '8'], a: 1, w: '$k/p = 3/0.5 = 6$.' },
    ],
    exam: String.raw`
- **Say which convention** you're using — trials until, or failures before — and keep to it.
- "More than $x$ trials" → $q^x$; "fewer than $x$" → $1 - q^{x-1}$. Faster than adding terms.
- For the negative binomial, the last trial **must** be a success: that's the $\binom{x-1}{k-1}$, not $\binom xk$.
- Use the question's own $k$ for every part (see the five-wells slip).
`,
    practice: 'waiting',
  },
  {
    id: 'poisson',
    part: 5,
    nav: 'The Poisson distribution',
    title: 'The Poisson distribution and the Poisson approximation',
    short: 'Counts of events at a steady rate in time or space: P(X = x) = μˣe^(−μ)/x!, mean = variance = μ, and a shortcut for big binomials.',
    source: 'Special Discrete Distributions slides · Poisson Distribution; Poisson approximation to the binomial (with examples)',
    minutes: 22,
    prereq: ['binomial'],
    plain: 'When events happen one at a time, independently, at a steady average rate — insurance claims, road accidents, typing errors, power surges — the number in a fixed interval follows a **Poisson** distribution. It needs only one number, the average count $\mu$ for that interval, and $\mu$ scales with the length of the interval. It is also a fast stand-in for a binomial with many trials and a tiny success probability.',
    body: String.raw`
## The model

The slides' examples are counts in an interval: claims an insurer processes in a month, road accidents in an area in a given time, a typist's errors on a page, admissions to a clinic. The **Poisson distribution** with mean $\mu$ is

$$P(X = x) = \frac{\mu^x e^{-\mu}}{x!}, \qquad x = 0, 1, 2, \dots, \quad \mu > 0.$$

It fits when events occur

1. **independently** of each other,
2. **one at a time** (no two at exactly the same instant),
3. at a **constant average rate**, so the expected count is proportional to the length of the interval.

$$E(X) = \operatorname{Var}(X) = \mu, \qquad M_X(t) = e^{\mu(e^t - 1)}.$$

:::key Scale μ to the interval
$\mu$ is the average count **for the interval in the question**: $\mu = \text{rate} \times \text{length}$. One surge per 12 hours means $\mu = 2$ for 24 hours, $\mu = 0.5$ for 6 hours. Rescale before using the formula.
:::

:::example The slides' power-surge example
Surges average one every 12 hours, so for a 24-hour period $\mu = 2$.
**(a)** No more than one surge:
$$P(X \le 1) = e^{-2} + 2e^{-2} = 3e^{-2} \approx 0.4060.$$
**(b)** More than three surges:
$$P(X > 3) = 1 - e^{-2}\left(1 + 2 + \tfrac{4}{2} + \tfrac{8}{6}\right) = 1 - \tfrac{19}{3}e^{-2} = 1 - 0.8571 = 0.1429.$$
:::

:::warn The slide stops one line early
The slide's working for (b) ends at 0.857, which is $P(X \le 3)$, the bracket. The question asks for *more than three*, so the answer is $1 - 0.857 = 0.143$.
:::

@widget poisson | surge

## The Poisson approximation to the binomial

For a binomial with large $n$ and small $p$, the exact formula needs huge factorials, but

$$\lim_{n \to \infty} \binom nx p^x(1 - p)^{n - x} = \frac{\mu^x e^{-\mu}}{x!}, \qquad \text{with } np = \mu \text{ held fixed.}$$

So when $n$ is large and $p$ small, use the Poisson with $\mu = np$. (A common rule of thumb is $n \ge 20$ and $p \le 0.05$, or $np$ under about 10.)

:::derive Why it works, in one line
With $p = \mu/n$, $\binom nx p^x(1-p)^{n-x} = \underbrace{\frac{n(n-1)\cdots(n-x+1)}{n^x}}_{\to 1} \cdot \frac{\mu^x}{x!} \cdot \underbrace{\left(1 - \frac\mu n\right)^{n}}_{\to e^{-\mu}} \cdot \underbrace{\left(1 - \frac\mu n\right)^{-x}}_{\to 1}.$
:::

:::example The slides' tax-form example
One person in 1000 makes an error on their tax return; 9000 forms are checked. $X \sim \text{Bin}(9000, 0.001)$, approximated by Poisson with $\mu = 9000 \times 0.001 = 9$:
$$P(X < 3) \approx e^{-9}\left(1 + 9 + \tfrac{81}{2}\right) = 50.5\,e^{-9} \approx 0.0062.$$
The exact binomial value is 0.0062 to four decimal places too (0.00622 against 0.00623).
:::

@widget poisson | taxes

## Mean equals variance

A distinctive Poisson feature is $E(X) = \operatorname{Var}(X)$. If count data have a variance much larger than their mean, the Poisson model is suspect — events may be clustering rather than arriving independently.
`,
    visual: { widget: 'poisson', arg: 'surge', title: 'The Poisson explorer', blurb: 'Set a rate and an interval to get μ, pick an event, and see the terms add up. Switch to the approximation view to watch a big binomial and its Poisson stand-in line up.' },
    worked: String.raw`
:::example Exam-style question
A call centre receives an average of 4.5 calls every 10 minutes, at random.

**(a)** Find the probability of exactly 3 calls in a 10-minute period.
**(b)** Find the probability of at least 2 calls in a 2-minute period.
**(c)** Find the mean and SD of the number of calls in an hour.
**(d)** Over a day, 0.2% of calls are abusive. Of 1500 calls, estimate the probability that at most one is abusive.
:::

:::solution (a) Ten minutes: μ = 4.5
$$P(X = 3) = \frac{4.5^3 e^{-4.5}}{3!} = \frac{91.125 \times 0.011109}{6} = 0.1687.$$
:::

:::solution (b) Two minutes: rescale first
$\mu = 4.5 \times \tfrac2{10} = 0.9$. Then
$$P(X \ge 2) = 1 - P(0) - P(1) = 1 - e^{-0.9}(1 + 0.9) = 1 - 1.9 \times 0.40657 = 0.2275.$$
:::

:::solution (c) One hour: μ = 27
Mean $= \mu = 27$ calls, variance $= 27$, so SD $= \sqrt{27} \approx 5.20$.
:::

:::solution (d) The approximation
$X \sim \text{Bin}(1500, 0.002)$ has large $n$, small $p$: use Poisson with $\mu = 3$.
$$P(X \le 1) \approx e^{-3}(1 + 3) = 4e^{-3} = 0.1991.$$
:::
`,
    quiz: [
      { q: 'For a Poisson variable with $\\mu = 3$, the variance is …', o: ['$\\sqrt 3$', '3', '9', '1/3'], a: 1, w: 'Mean and variance are both $\\mu$.' },
      { q: 'Accidents average 6 per week. The mean for one day is …', o: ['6', '6/7', '42', '7/6'], a: 1, w: 'Scale the rate: $6 \\times \\tfrac17$.' },
      { q: '$\\mu = 2$: $P(X = 0) = $', o: ['$e^{-2}$', '$2e^{-2}$', '0', '$1 - e^{-2}$'], a: 0, w: '$\\mu^0 e^{-\\mu}/0! = e^{-2} \\approx 0.135$.' },
      { q: 'The Poisson approximates Bin(n, p) best when …', o: ['n small, p near 0.5', 'n large, p small', 'n large, p near 1', 'n = 1'], a: 1, w: 'Many trials, rare successes, $np$ moderate.' },
      { q: 'Bin(400, 0.005) is approximated by a Poisson with $\\mu = $', o: ['0.005', '2', '400', '80'], a: 1, w: '$np = 2$.' },
    ],
    exam: String.raw`
- **State $\mu$ for the interval asked** and show the rescaling: "1 per 12 h ⇒ $\mu = 2$ per 24 h".
- For "more than $k$", write $1 - [P(0) + \dots + P(k)]$ and **finish the subtraction**.
- When approximating, say so: "$n$ large, $p$ small, so $X \approx \text{Poisson}(np)$".
- Keep $e^{-\mu}$ as a factor outside the bracket — fewer rounding errors.
`,
    practice: 'poisson',
  },
  {
    id: 'choosing',
    part: 5,
    nav: 'Choosing the right model',
    title: 'Choosing the right model: an exam toolkit',
    short: 'A decision path from the wording of a question to its distribution, a one-page summary of every formula, and a mixed exam question.',
    source: 'Special Discrete Distributions slides, all sections · Random Variables slides · Tutorial Sets 2 and 3',
    minutes: 20,
    prereq: ['sampling', 'geometric', 'poisson'],
    plain: 'Most exam marks are lost before any calculation — by choosing the wrong model. Ask the same questions every time: is it a count or a measurement? A fixed number of trials, or a wait? With or without replacement? Events at a steady rate? The answers point to one distribution, and its formula, mean and variance follow.',
    body: String.raw`
## The decision path

1. **Count or measurement?** A measurement (time, length, weight, rainfall) is continuous: work with its PDF and CDF, integrating.
2. **A fixed number $n$ of trials, counting successes?**
   - drawn **without replacement** from a small lot → **hypergeometric**;
   - more than two kinds of outcome → **multinomial**;
   - otherwise → **binomial** (with $n = 1$, **Bernoulli**; with $n$ large and $p$ small, compute it as a **Poisson** with $\mu = np$).
3. **No fixed $n$ — waiting for a success?** First success → **geometric**; $k$th success → **negative binomial**.
4. **Events at a steady rate in time or space?** → **Poisson**, with $\mu$ = rate × length.
5. **All values equally likely?** → **discrete uniform**.

Test yourself on every scenario from the slides:

@widget chooser

## Everything on one page

| distribution | $P(X = x)$ | values | $E(X)$ | $\operatorname{Var}(X)$ | MGF |
|---|---|---|---|---|---|
| uniform ($k$ values $a \dots b$) | $\tfrac1k$ | $a, \dots, b$ | $\tfrac{a+b}2$ | $\tfrac{k^2 - 1}{12}$ | — |
| Bernoulli | $p^xq^{1-x}$ | 0, 1 | $p$ | $pq$ | $q + pe^t$ |
| binomial | $\binom nx p^xq^{n-x}$ | $0, \dots, n$ | $np$ | $npq$ | $(q + pe^t)^n$ |
| hypergeometric | $\binom Kx\binom{N-K}{n-x}\big/\binom Nn$ | $0, \dots, n$ | $\tfrac{nK}N$ | $n\tfrac KN\left(1 - \tfrac KN\right)\tfrac{N-n}{N-1}$ | — |
| geometric (trials) | $pq^{x-1}$ | $1, 2, \dots$ | $\tfrac1p$ | $\tfrac q{p^2}$ | $\tfrac{pe^t}{1 - qe^t}$ |
| negative binomial (trials) | $\binom{x-1}{k-1}p^kq^{x-k}$ | $k, k+1, \dots$ | $\tfrac kp$ | $\tfrac{kq}{p^2}$ | $\left(\tfrac{pe^t}{1 - qe^t}\right)^k$ |
| Poisson | $\tfrac{\mu^xe^{-\mu}}{x!}$ | $0, 1, \dots$ | $\mu$ | $\mu$ | $e^{\mu(e^t - 1)}$ |

And for any random variable:

| quantity | discrete | continuous |
|---|---|---|
| valid distribution | $f \ge 0$, $\sum f = 1$ | $f \ge 0$, $\int f = 1$ |
| $P(a \le X \le b)$ | $\sum_{a \le x \le b} f(x)$ | $\int_a^b f(x)\,dx$ |
| CDF $F(x)$ | $\sum_{t \le x} f(t)$ — a staircase | $\int_{-\infty}^x f(t)\,dt$ — smooth, $f = F'$ |
| $E[g(X)]$ | $\sum g(x)f(x)$ | $\int g(x)f(x)\,dx$ |
| variance | $E(X^2) - \mu^2$ | $E(X^2) - \mu^2$ |
| linear change | $E(aX + b) = aE(X) + b$ | $\operatorname{Var}(aX + b) = a^2\operatorname{Var}(X)$ |
| MGF | $\sum e^{tx}f(x)$ | $\int e^{tx}f(x)\,dx$; $M^{(r)}(0) = E(X^r)$ |

## The traps that cost the most marks

:::warn Ten things to check before you hand in
1. **Prior vs posterior** in Bayes: $P(B \mid D)$ is not $P(D \mid B)$.
2. **Percentages** converted to probabilities (0.005% = 0.00005).
3. For a PMF, **both conditions** checked; for a "find $c$", condition 1 checked afterwards.
4. For a PDF, **limits cut to the support**; "exactly" is 0.
5. For a discrete CDF, **$<$ versus $\le$** at the jumps.
6. **$E[g(X)] \ne g(E[X])$** for curved $g$.
7. **$\operatorname{Var}(aX + b) = a^2\operatorname{Var}(X)$** — the $b$ disappears, the $a$ is squared.
8. **With or without replacement** decides binomial versus hypergeometric.
9. **Trials or failures** in geometric and negative binomial questions, and the question's own $k$.
10. **Rescale $\mu$** to the interval, and **finish "$1 - \dots$"** for "more than".
:::

## Mistakes in the printed notes

Working every question in the slides turned up a few slips. They are flagged in the lessons where they occur and in the Mastery Lab solutions:

| where | as printed | corrected |
|---|---|---|
| Random Variables, Try 3 | $f(-5) = 0.3, f(-1) = 0.1, f(0) = 0.1, f(7) = 0.4$ — adds to 0.9 | Tutorial 3 Q4 has $f(0) = 0.2$, which adds to 1 |
| Discrete, multinomial | $E(Y_3)$ and $\operatorname{Var}(Y_3)$ worked with $p_3 = 0.2$ | $p_3 = 0.1$: $E = 1$, $\operatorname{Var} = 0.9$ |
| Discrete, negative binomial | mean and variance for five wells worked with $k = 4$ | $k = 5$: $16.67$ and $38.89$ |
| Discrete, Poisson | $P(X > 3)$ ends at 0.857 | that is $P(X \le 3)$; the answer is $0.143$ |
| Discrete, geometric theorem | $h(x; p) = p(1 - p)^{1-x}$ | $p(1 - p)^{x-1}$ |
| Discrete, second geometric theorem | for failures $Y$, "$P(X > x) = q^x$" | $P(Y > y) = q^{y+1}$ (equivalently $P(Y \ge y) = q^y$) |
| Discrete, first geometric example | non-defectives written as $P(Y < 4) = P(Y \le 3)$, but three terms summed | "fewer than 4 draws" is $Y \le 2$; the value 0.271 is right |
| Discrete, negative binomial definition 2 | failures range $x = k, k+1, \dots$ | $y = 0, 1, 2, \dots$ |
`,
    visual: { widget: 'chooser', title: 'Which distribution?', blurb: 'Twelve scenarios from the slides and tutorials, sorted by the same five questions. Quiz yourself, then see the path, the formula and the parameters.' },
    worked: String.raw`
:::example A mixed exam question
A university print unit runs all day.

**(a)** Paper jams occur at random at an average of 3 per 8-hour day. Find the probability of no jam in a 4-hour session.
**(b)** Each print job fails independently with probability 0.05. Of 20 jobs, find the probability that at most one fails.
**(c)** A technician watches jobs until the first failure. Find the probability that more than 10 jobs are needed.
**(d)** A box of 15 toner cartridges contains 4 faulty ones. Three are taken at random. Find the probability that exactly one is faulty.
**(e)** Find the mean and variance of the number of failed jobs in (b).
:::

:::solution (a) Poisson, rescaled
Events at a steady rate → Poisson. For 4 hours, $\mu = 3 \times \tfrac48 = 1.5$, so $P(X = 0) = e^{-1.5} = 0.2231$.
:::

:::solution (b) Binomial
Fixed $n = 20$, constant $p = 0.05$, independent jobs → $\text{Bin}(20, 0.05)$:
$$P(X \le 1) = 0.95^{20} + 20(0.05)(0.95)^{19} = 0.35849 + 0.37735 = 0.7358.$$
:::

:::solution (c) Geometric
Waiting for the first failure → geometric (trials). More than 10 jobs means the first 10 succeed: $0.95^{10} = 0.5987$.
:::

:::solution (d) Hypergeometric
Without replacement from a small box → hypergeometric with $N = 15$, $K = 4$, $n = 3$:
$$P(X = 1) = \frac{\binom41\binom{11}2}{\binom{15}3} = \frac{4 \times 55}{455} = 0.4835.$$
:::

:::solution (e) Binomial mean and variance
$E(X) = np = 1$ job and $\operatorname{Var}(X) = np(1 - p) = 0.95$.
:::
`,
    quiz: [
      { q: 'Counting how many of 6 bulbs chosen from a box of 20 (5 faulty) are faulty needs …', o: ['binomial', 'hypergeometric', 'Poisson', 'geometric'], a: 1, w: 'A small box, no replacement.' },
      { q: 'The number of typing errors on a page is usually modelled as …', o: ['binomial', 'geometric', 'Poisson', 'uniform'], a: 2, w: 'Events scattered at a steady rate over space.' },
      { q: 'The number of coin tosses until the first head is …', o: ['geometric', 'binomial', 'negative binomial with k = 2', 'Poisson'], a: 0, w: 'Waiting for the first success.' },
      { q: 'Which distribution has mean equal to variance?', o: ['binomial', 'geometric', 'Poisson', 'uniform'], a: 2, w: '$E(X) = \\operatorname{Var}(X) = \\mu$.' },
      { q: 'Which is a measurement, needing a PDF?', o: ['defectives in a batch', 'calls per hour', 'the lifetime of a fuse', 'heads in 10 tosses'], a: 2, w: 'A lifetime is a continuous quantity.' },
    ],
    exam: String.raw`
- **Name the distribution and justify it** in one sentence before calculating — it is often worth a mark on its own.
- Write the **parameters** explicitly: $X \sim \text{Bin}(20, 0.05)$, $X \sim \text{Poisson}(1.5)$.
- Use the **summary table** to check a mean or variance you've derived.
- If a printed answer disagrees with your careful working, check the arithmetic — then trust the working (see the corrections table).
`,
    practice: 'mixed',
  },
];
