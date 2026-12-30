import type { Lesson } from '../../../kit/types';

export const PART2: Lesson[] = [
  {
    id: 'systems',
    part: 2,
    nav: 'System properties',
    title: 'Systems and their properties',
    short: 'A system maps an input signal to an output signal. Memory, causality, linearity and time invariance are yes/no properties you test from the definitions.',
    source: 'Lecture 7 · Systems; continuous- and discrete-time systems; causal, linear and time-invariant systems; systems with and without memory; LTI systems',
    minutes: 24,
    prereq: ['operations'],
    plain: 'A **system** is anything that takes a signal in and gives a signal out — an amplifier, a filter, a whole radio. Four questions sort systems: Does the output depend only on the **present** input (no memory)? Does it ever need the **future** (causality)? Does it obey **superposition** (linearity)? Does it behave the **same today as tomorrow** (time invariance)? Systems that are both linear and time-invariant — **LTI** — are the ones the rest of the course can analyse completely.',
    body: String.raw`
## A system is a rule

We write $y = T\{x\}$: the system $T$ turns the input $x$ into the output $y$. Continuous-time systems map $x(t)$ to $y(t)$ (circuits, motors); discrete-time systems map $x[n]$ to $y[n]$ (programs, digital filters). Each property below is a **yes/no question about the rule**, and each has a test.

## Memory

A system is **memoryless** (static) if $y$ at time $t$ depends only on $x$ at the same time $t$. Otherwise it has **memory** (dynamic).

- $y(t) = 3x(t)$, $y(t) = x^2(t)$, $y(t) = t\,x(t)$ — memoryless.
- $y(t) = x(t - 2)$, $y[n] = x[n] + x[n - 1]$, $y(t) = \int_{-\infty}^{t} x(\tau)\,d\tau$ — memory.

An LTI system without memory can only be a gain: $y(t) = Kx(t)$, whose impulse response is $h(t) = K\delta(t)$ (Lecture 7).

## Causality

A system is **causal** if the output at any time never depends on **future** input. Every real-time physical system is causal.

The test: look at the argument of $x$ in the formula and ask whether, for **some** time $t$, it is later than $t$.

- $x(t - 2)$, $\int_{-\infty}^{t} x\,d\tau$ — causal.
- $x(t + 1)$ — not causal.
- $x(-t)$: at $t = -2$ it needs $x(2)$, from the future — **not causal**.
- $x(2t)$: at $t = 1$ it needs $x(2)$ — not causal. $x(t/2)$: fine for $t > 0$, but at $t = -2$ it needs $x(-1)$, which is later — **not causal**.

One bad instant is enough.

## Linearity

A system is **linear** if it obeys superposition — both

$$\text{additivity: } T\{x_1 + x_2\} = T\{x_1\} + T\{x_2\}, \qquad \text{homogeneity: } T\{ax\} = a\,T\{x\}.$$

The test: compute the two sides with symbols and compare. Two quick warnings:

- **Zero in, zero out.** A linear system must give $y = 0$ when $x = 0$. So $y(t) = 2x(t) + 3$ is **not** linear, even though its graph is a straight line.
- **Both conditions are needed.** $y = x^2(t)/x(t - 1)$ passes homogeneity but fails additivity.

$y(t) = t\,x(t)$ and $y(t) = x(t)\cos 5t$ are linear (the coefficients may depend on $t$); $y = x^2$, $|x|$ and $\cos(5t + x)$ are not.

## Time invariance

A system is **time-invariant** if delaying the input simply delays the output:
$$x(t) \to y(t) \quad\Longrightarrow\quad x(t - t_0) \to y(t - t_0) \quad \text{for every } t_0.$$

The test, in two lines:

1. Feed in the delayed input $x(t - t_0)$ and write the output, $y_1(t)$.
2. Delay the original output: $y(t - t_0)$ — replace **every** $t$ in the formula by $t - t_0$.

If they agree, the system is time-invariant. For $y(t) = t\,x(t)$: $y_1(t) = t\,x(t - t_0)$ but $y(t - t_0) = (t - t_0)\,x(t - t_0)$ — different, so it is **time-variant**: the gain $t$ is a clock that does not wait for the delayed input. Time scaling ($x(2t)$) also breaks time invariance.

Choose a system below and run the three experiments. When two curves separate, you have found the counter-example.

@widget props | offset

## LTI systems

| system | linear | time-invariant | causal | memoryless |
|---|---|---|---|---|
| $3x(t)$ | ✓ | ✓ | ✓ | ✓ |
| $x(t - 2)$ | ✓ | ✓ | ✓ | ✗ |
| $2x(t) + 3$ | ✗ | ✓ | ✓ | ✓ |
| $t\,x(t)$ | ✓ | ✗ | ✓ | ✓ |
| $x(-t)$ | ✓ | ✗ | ✗ | ✗ |
| $x^2(t)$ | ✗ | ✓ | ✓ | ✓ |
| $\int_{-\infty}^{t} x\,d\tau$ | ✓ | ✓ | ✓ | ✗ |

Systems that are **linear and time-invariant** are called LTI. For them, one measurement — the response to an impulse — predicts the response to every input. That is the next lesson.
`,
    visual: { widget: 'props', arg: 'offset', title: 'Find the counter-example', blurb: 'Pick any of 17 systems and compare the two sides of each definition on test signals. A single mismatch breaks the property; the chips give the verdict on all four.' },
    worked: String.raw`
:::example Is $y(t) = 2x(t) + 3$ linear? Time-invariant?
:::

:::solution
**Linear?** Additivity: $T\{x_1 + x_2\} = 2(x_1 + x_2) + 3$, but $T\{x_1\} + T\{x_2\} = 2x_1 + 3 + 2x_2 + 3 = 2(x_1 + x_2) + 6$. Different, so **not linear**. (Faster: $x = 0$ gives $y = 3 \ne 0$.)

**Time-invariant?** Delayed input gives $2x(t - t_0) + 3$; delayed output is $2x(t - t_0) + 3$. Same, so **time-invariant**. It is also memoryless and causal.
:::

:::example Classify $y[n] = n\,x[n]$
:::

:::solution
**Linear:** $T\{ax_1 + bx_2\} = n(ax_1[n] + bx_2[n]) = a\,n\,x_1[n] + b\,n\,x_2[n]$. ✓

**Time-invariant?** Delayed input: $y_1[n] = n\,x[n - n_0]$. Delayed output: $y[n - n_0] = (n - n_0)\,x[n - n_0]$. Different, so **time-variant**.

**Causal** (uses only $x[n]$) and **memoryless** (only the present sample).
:::

:::example Is $y(t) = x(t/2)$ causal?
:::

:::solution
For $t > 0$, $t/2 < t$, so it looks into the past. But at $t = -2$ the output is $x(-1)$, and $-1 > -2$ is in the future. One such instant is enough: **not causal**. It is linear, not time-invariant (scaling time), and has memory.
:::

@widget props | expand
`,
    quiz: [
      { q: 'Which system is linear but not time-invariant?', o: ['$y(t) = x(t - 3)$', '$y(t) = x(t)\\cos 5t$', '$y(t) = x^2(t)$', '$y(t) = 2x(t) + 1$'], a: 1, w: 'Modulation is linear (the carrier is a fixed coefficient), but the carrier does not shift when the input is delayed.' },
      { q: 'Which system is causal?', o: ['$y(t) = x(t + 1)$', '$y(t) = x(-t)$', '$y(t) = \\int_{-\\infty}^{t-1} x(\\tau)\\,d\\tau$', '$y(t) = x(2t)$'], a: 2, w: 'It only uses input up to one second before now.' },
      { q: 'Why is $y(t) = 5x(t) + 2$ not linear?', o: ['It has memory', 'A zero input gives a non-zero output', 'It is not causal', 'Its gain is greater than 1'], a: 1, w: 'Every linear system maps $x = 0$ to $y = 0$; here $y = 2$.' },
      { q: 'An LTI system has no memory. Its impulse response must be …', o: ['$h(t) = K\\delta(t)$', '$h(t) = Ku(t)$', '$h(t) = Ke^{-t}u(t)$', '$h(t) = 0$'], a: 0, w: 'The only memoryless LTI system is a gain $y = Kx$, so $h = K\\delta$.' },
      { q: '$y[n] = x[n] - x[n - 1]$ is …', o: ['linear, time-invariant, causal, with memory', 'linear, time-variant, causal, memoryless', 'non-linear, time-invariant', 'linear, time-invariant, non-causal'], a: 0, w: 'It is a difference of the present and the previous sample: LTI, causal, and it remembers one sample.' },
    ],
    exam: String.raw`
- **Show both sides** of each test with symbols, then say "equal, so …" or "not equal, so …". A numerical counter-example is also a full answer for a "no".
- **Time invariance:** replace every $t$ (including any outside $x$) by $t - t_0$ when delaying the output.
- **Causality:** look for any single instant at which the argument of $x$ is ahead of $t$ — check negative $t$ too.
- **Constant terms** ($+3$) break linearity; **time-varying coefficients** ($t\,x$, $x\cos\omega t$) break time invariance but not linearity.
`,
    practice: 'systems',
  },
  {
    id: 'convolution',
    part: 2,
    nav: 'Convolution',
    title: 'Impulse response and convolution',
    short: 'An LTI system is fully described by its impulse response h. The output is the input convolved with h: flip, slide, multiply, and add (or integrate).',
    source: 'Lecture 7 · Response of LTI systems; impulse response; convolution sum; convolution integral',
    minutes: 28,
    prereq: ['systems'],
    plain: 'Hit an LTI system with a single impulse and record what comes out: that is its **impulse response** $h$. Any input is a row of impulses of different sizes at different times. Because the system is linear, each impulse produces its own scaled copy of $h$; because it is time-invariant, each copy starts when its impulse arrives. The output is the sum of all the copies. That sum is called **convolution**, written $y = x * h$.',
    body: String.raw`
## The impulse response

The **impulse response** of an LTI system is its output when the input is an impulse:
$$h[n] = T\{\delta[n]\}, \qquad h(t) = T\{\delta(t)\}.$$
It is the system's fingerprint: two LTI systems with the same $h$ are the same system.

## Discrete time: the convolution sum

Any sequence is a sum of shifted, scaled impulses — each sample is an impulse of that height at that place:
$$x[n] = \sum_{k=-\infty}^{\infty} x[k]\,\delta[n - k].$$
Apply the system. Linearity lets the sum and the scale factors pass through, and time invariance turns each $\delta[n - k]$ into $h[n - k]$:
$$y[n] = \sum_{k=-\infty}^{\infty} x[k]\,h[n - k] = x[n] * h[n].$$

To compute $y[n]$ for one $n$:

1. **Flip** $h[k]$ about $k = 0$ to get $h[-k]$.
2. **Slide** it right by $n$ to get $h[n - k]$.
3. **Multiply** by $x[k]$ sample by sample.
4. **Add** the products.

Repeat for every $n$. If $x$ starts at $n_x$ with $L_x$ samples and $h$ starts at $n_h$ with $L_h$ samples, then $y$ starts at $n_x + n_h$ and has $L_x + L_h - 1$ samples. Step through it:

@widget dconv | tr

## Continuous time: the convolution integral

The same argument with integrals gives
$$y(t) = \int_{-\infty}^{\infty} x(\tau)\,h(t - \tau)\,d\tau = x(t) * h(t).$$
Flip $h(\tau)$ to $h(-\tau)$, slide it to $h(t - \tau)$, multiply by $x(\tau)$ and find the **area** of the product. The limits of the integral are the edges of the overlap. They change each time an edge of one signal passes an edge of the other, so the answer comes in **cases** — one formula for each range of $t$.

@widget cconv | pulses

## Properties

| property | statement |
|---|---|
| commutative | $x * h = h * x$ — flip whichever is easier |
| associative | $(x * h_1) * h_2 = x * (h_1 * h_2)$ — systems in cascade |
| distributive | $x * (h_1 + h_2) = x * h_1 + x * h_2$ — systems in parallel |
| identity | $x * \delta = x$ |
| shift | $x(t) * \delta(t - t_0) = x(t - t_0)$ |
| area | area of $y$ = (area of $x$) × (area of $h$) |

The last line is a free check on any answer: for sequences, $\sum y = \big(\sum x\big)\big(\sum h\big)$.

:::key Reading a system from h
- **Memoryless** ⇔ $h = K\delta$.
- **Causal** ⇔ $h(t) = 0$ for $t < 0$ (or $h[n] = 0$ for $n < 0$): the system cannot respond before it is kicked.
- A delay of $t_0$ has $h(t) = \delta(t - t_0)$, so $x * h = x(t - t_0)$.
:::
`,
    visual: { widget: 'dconv', arg: 'tr', title: 'Flip, slide, multiply, add', blurb: 'Type your own sequences or use the presets. Step through each output sample: the flipped h slides along, the products appear, and y[n] builds up.' },
    worked: String.raw`
:::example A full discrete convolution
$x[n] = \{\underset{\uparrow}{1},\ 2,\ -1\}$ starts at $n = 0$ and $h[n] = \{\underset{\uparrow}{3},\ 1,\ 2\}$ starts at $n = -1$. Find $y[n] = x[n] * h[n]$.
:::

:::solution Set up
$x[0] = 1$, $x[1] = 2$, $x[2] = -1$; $h[-1] = 3$, $h[0] = 1$, $h[1] = 2$. The output starts at $0 + (-1) = -1$ and has $3 + 3 - 1 = 5$ samples, so it runs from $n = -1$ to $n = 3$.
:::

:::solution Each sample
$y[-1] = x[0]h[-1] = 1(3) = 3$
$y[0] = x[0]h[0] + x[1]h[-1] = 1(1) + 2(3) = 7$
$y[1] = x[0]h[1] + x[1]h[0] + x[2]h[-1] = 1(2) + 2(1) + (-1)(3) = 1$
$y[2] = x[1]h[1] + x[2]h[0] = 2(2) + (-1)(1) = 3$
$y[3] = x[2]h[1] = (-1)(2) = -2$

So $y[n] = \{\underset{\uparrow}{3},\ 7,\ 1,\ 3,\ -2\}$ with the arrow at $n = -1$. Check: $\sum y = 12 = (\sum x)(\sum h) = 2 \times 6$. ✓
:::

:::example Two pulses
$x(t) = 1$ for $0 \le t \le 2$ and $h(t) = 2$ for $0 \le t \le 3$ (zero elsewhere). Find $y = x * h$.
:::

:::solution Cases from the overlap
Flip and slide $h$: $h(t - \tau) = 2$ for $t - 3 \le \tau \le t$. The overlap with $[0, 2]$ is from $\max(0, t - 3)$ to $\min(2, t)$.

- $t < 0$: no overlap, $y = 0$.
- $0 \le t \le 2$: overlap $[0, t]$, $y = \int_0^t 1\cdot 2\,d\tau = 2t$.
- $2 \le t \le 3$: overlap $[0, 2]$ (all of $x$), $y = 4$.
- $3 \le t \le 5$: overlap $[t - 3, 2]$, $y = 2(5 - t)$.
- $t > 5$: $y = 0$.

A trapezoid: up for 2 s, flat at 4 for 1 s, down for 2 s. Area check: $\tfrac12(5 + 1)(4) = 12 = 2 \times 6$. ✓
:::

:::example Two exponentials
Find $e^{-t}u(t) * e^{-2t}u(t)$.
:::

:::solution
Both are zero for negative arguments, so for $t \ge 0$ the overlap is $0 \le \tau \le t$:
$$y(t) = \int_0^t e^{-\tau}e^{-2(t - \tau)}\,d\tau = e^{-2t}\int_0^t e^{\tau}\,d\tau = e^{-2t}\big(e^t - 1\big) = e^{-t} - e^{-2t}.$$
So $y(t) = \big(e^{-t} - e^{-2t}\big)u(t)$. (The Laplace transform will give this in one line in Lesson 13.)
:::

@widget cconv | exps
`,
    quiz: [
      { q: '$x[n]$ has 4 samples starting at $n = 1$ and $h[n]$ has 3 samples starting at $n = -2$. Where does $y = x * h$ start, and how many samples does it have?', o: ['$n = -1$, 6 samples', '$n = -2$, 7 samples', '$n = 1$, 12 samples', '$n = -1$, 7 samples'], a: 0, w: 'Start $1 + (-2) = -1$; length $4 + 3 - 1 = 6$.' },
      { q: '$x(t) * \\delta(t - 3) = $', o: ['$x(3)$', '$x(t - 3)$', '$x(t + 3)$', '$3x(t)$'], a: 1, w: 'Convolving with a shifted impulse shifts the signal.' },
      { q: 'An LTI system has $h(t) = e^{2t}u(-t)$. It is …', o: ['causal', 'not causal', 'memoryless', 'not LTI'], a: 1, w: '$h(t) \\ne 0$ for $t < 0$, so the output responds before the impulse arrives.' },
      { q: '$x = \\{1, 1\\}$ and $h = \\{1, 1\\}$, both starting at $n = 0$. $y[1] = $', o: ['1', '2', '0', '4'], a: 1, w: '$y[1] = x[0]h[1] + x[1]h[0] = 1 + 1 = 2$; $y = \\{1, 2, 1\\}$.' },
      { q: 'Two unit-height pulses of width 1 are convolved. The result is …', o: ['a pulse of width 2', 'a triangle of height 1 and base 2', 'a triangle of height 2 and base 1', 'a ramp'], a: 1, w: 'The overlap grows linearly to the full width 1 (area 1) at $t = 1$, then shrinks: a triangle on $[0, 2]$ with peak 1.' },
    ],
    exam: String.raw`
- **Write the formula with limits** for each case of a continuous convolution, then integrate. Examiners give marks for the limits.
- **Check with areas** (or sums): area of $y$ = area of $x$ × area of $h$.
- **Sequences:** state where $y$ starts and how many samples it has before computing — it catches indexing slips.
- **Flip the simpler signal** (convolution is commutative).
`,
    practice: 'conv',
  },
  {
    id: 'difference',
    part: 2,
    nav: 'Difference equations',
    title: 'Difference equations and block diagrams',
    short: 'A digital LTI system is a difference equation, a block diagram of delays, gains and adders, and a step-by-step recursion — three views of the same thing.',
    source: 'Lecture 7 · Linear constant-coefficient difference equations; block diagrams; Examples 1–4; Exercise',
    minutes: 26,
    prereq: ['convolution'],
    plain: 'A digital filter computes each new output from the present input and a few **past** inputs and outputs, multiplied by fixed numbers. Written as an equation, that rule is a **difference equation**. Drawn, it is a **block diagram** of unit delays, gains and adders. Run by hand or by computer, it is a **recursion**: plug in $n = 0, 1, 2, \\dots$ one at a time.',
    body: String.raw`
## Linear constant-coefficient difference equations

A discrete-time LTI system is described by
$$\sum_{k=0}^{N} a_k\,y[n - k] = \sum_{k=0}^{M} b_k\,x[n - k],$$
with constant numbers $a_k$ and $b_k$. The **order** is the largest delay of the output, $N$ — in a block diagram, the number of delay elements. (Lecture 7 sometimes calls these "differential" equations; with $n$ instead of $t$ they are **difference** equations.)

## The three building blocks

| block | symbol | does |
|---|---|---|
| unit delay | $z^{-1}$ or D | output now = input one step ago: $x[n] \to x[n-1]$ |
| scalar multiplier | triangle with $a$ | $x[n] \to a\,x[n]$ |
| adder | circle with Σ | adds its inputs (with the signs shown) |

**Lecture 7, Example 1.** One delay and one multiplier $a$ fed back to the input adder: the delay's output is $y[n-1]$, so
$$y[n] = a\,y[n-1] + x[n] \quad\text{or}\quad y[n] - a\,y[n-1] = x[n].$$

**Example 2.** Two delays in a chain give $y[n-1]$ and $y[n-2]$, multiplied by $a_1$ and $a_2$:
$$y[n] = a_1y[n-1] + a_2y[n-2] + x[n] \quad\text{— second order.}$$

## Reading a block diagram

1. Name the output of every adder (an intermediate signal such as $q[n]$ if needed).
2. Write one equation per adder from the arrows going into it.
3. Eliminate the intermediate signals.

Paths that bring back past **outputs** (feedback) give the left-hand side; paths that carry past **inputs** forward give the right-hand side. Run the diagram below with an impulse: the output is the impulse response $h[n]$.

@widget recur | exer

## Solving by recursion

Put $n$ (or $k$) $= 0, 1, 2, \dots$ into the equation in turn. Each time, every term is already known except the most advanced one, so solve for it. Initial values start the process: a first-order equation needs one, a second-order equation two.

@widget recur | ex4

:::note FIR and IIR
With no feedback ($a_k = 0$ for $k \ge 1$), $y[n]$ is a weighted sum of a few inputs and $h[n]$ is just the list of $b_k$ — a **finite** impulse response (FIR). Any feedback makes $h[n]$ go on for ever — an **infinite** impulse response (IIR), like $(\tfrac12)^n u[n]$ for $y[n] - \tfrac12 y[n-1] = x[n]$.
:::
`,
    visual: { widget: 'recur', arg: 'exer', title: 'Delays, gains and adders in action', blurb: 'The Lecture 7 examples and exercise as live block diagrams. Step the clock and watch the values move through the delays; switch to "Recursion" for Examples 3 and 4.' },
    worked: String.raw`
:::example Lecture 7, Exercise
The input adder sums $x[n]$ and $2q[n-1]$ to give $q[n]$. A unit delay turns $q[n]$ into $q[n-1]$. The output adder sums $q[n]$ and $3q[n-1]$ to give $y[n]$. Write the difference equation relating $y[n]$ and $x[n]$.
:::

:::solution One equation per adder, then eliminate $q$
$$q[n] = x[n] + 2q[n-1], \qquad y[n] = q[n] + 3q[n-1].$$
Form $y[n] - 2y[n-1]$ and use the first equation twice:
$$y[n] - 2y[n-1] = \big(q[n] - 2q[n-1]\big) + 3\big(q[n-1] - 2q[n-2]\big) = x[n] + 3x[n-1].$$
So $y[n] - 2y[n-1] = x[n] + 3x[n-1]$: the feedback gain 2 lands on the left, the feed-forward gain 3 on the right. First order (one delay).
:::

:::example Lecture 7, Example 3
$x[n+1] - x[n] = n$ with $x[0] = 1$. Find $x[1]$, $x[2]$, $x[3]$.
:::

:::solution
$n = 0$: $x[1] - x[0] = 0 \Rightarrow x[1] = 1$.
$n = 1$: $x[2] - x[1] = 1 \Rightarrow x[2] = 2$.
$n = 2$: $x[3] - x[2] = 2 \Rightarrow x[3] = 4$.
:::

:::example Lecture 7, Example 4
$2x[k+2] - x[k+1] + x[k] = -k^2$ with $x[0] = 1$, $x[1] = 3$. Find $x[4]$.
:::

:::solution
$k = 0$: $2x[2] - 3 + 1 = 0 \Rightarrow x[2] = 1$.
$k = 1$: $2x[3] - 1 + 3 = -1 \Rightarrow x[3] = -\tfrac32$.
$k = 2$: $2x[4] - \big(-\tfrac32\big) + 1 = -4 \Rightarrow 2x[4] = -\tfrac{13}{2} \Rightarrow x[4] = -\tfrac{13}{4}$.
:::

:::example An impulse response by recursion
A causal system obeys $y[n] - \tfrac12 y[n-1] = x[n] + 2x[n-1]$. Find $h[0]$ to $h[3]$.
:::

:::solution
Put $x[n] = \delta[n]$ and use $h[-1] = 0$ (causal, at rest):
$h[0] = \tfrac12(0) + 1 + 0 = 1$, $h[1] = \tfrac12(1) + 0 + 2 = \tfrac52$, $h[2] = \tfrac12\cdot\tfrac52 = \tfrac54$, $h[3] = \tfrac58$.
From $n = 1$ on, each value is half the previous one: the feedback at work.
:::
`,
    quiz: [
      { q: 'What is the order of $y[n] - 0.4y[n-1] + 0.2y[n-3] = x[n]$?', o: ['1', '2', '3', '4'], a: 2, w: 'The largest output delay is 3, so three delay elements are needed.' },
      { q: 'A block diagram has $y[n]$ fed back through one delay and a gain of $-0.5$ into the input adder. The equation is …', o: ['$y[n] = x[n] - 0.5y[n-1]$', '$y[n] = x[n] + 0.5y[n-1]$', '$y[n] = -0.5x[n-1]$', '$y[n] = x[n] - 0.5x[n-1]$'], a: 0, w: 'The adder sums $x[n]$ and $-0.5$ times the delayed output.' },
      { q: '$x[n+1] = 2x[n] + 1$ with $x[0] = 0$. What is $x[3]$?', o: ['3', '5', '7', '15'], a: 2, w: '$x[1] = 1$, $x[2] = 3$, $x[3] = 7$.' },
      { q: '$y[n] = x[n] + x[n-1] + x[n-2]$ has impulse response …', o: ['$\\{1, 1, 1\\}$', '$(1)^n u[n]$', '$\\{1, 2, 3\\}$', '$\\{3\\}$'], a: 0, w: 'No feedback: $h[n]$ is the list of input weights — an FIR filter.' },
      { q: 'In a block diagram, feedback paths carry …', o: ['past inputs, giving the right-hand side', 'past outputs, giving the left-hand side', 'future outputs', 'only constants'], a: 1, w: 'Feedback returns delayed outputs to the adder; moved across, they form the left-hand side.' },
    ],
    exam: String.raw`
- **Label intermediate signals** (like $q[n]$) at adder outputs before writing anything; then eliminate them.
- **Show each step of a recursion** as "k = 0: … ⇒ x[2] = …" — the method marks are in those lines.
- **Signs:** a gain of $+a$ fed back gives $-a\,y[n-1]$ on the left-hand side.
- **Order = number of delays** in a minimal diagram = highest output delay in the equation.
`,
    practice: 'diffeq',
  },
];
