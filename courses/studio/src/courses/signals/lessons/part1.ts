import type { Lesson } from '../../../kit/types';

export const PART1: Lesson[] = [
  {
    id: 'signals',
    part: 1,
    nav: 'What a signal is',
    title: 'Signals and how they are classified',
    short: 'A signal is information that changes with time. Continuous or discrete, analog or digital, even or odd: the labels decide which tools apply.',
    source: 'Lecture 1 · Signals; continuous- and discrete-time signals; even and odd signals · Past papers A and B · Q2(c)',
    minutes: 18,
    plain: 'A **signal** is any quantity that changes and carries information — a microphone voltage, the temperature of a transformer, the daily price of cocoa. Before doing any maths we sort signals into kinds: is it defined at **every** instant or only at **separate** instants? Can its value be **anything** in a range or only a **few** levels? Is it a mirror image of itself about $t=0$? Each label tells you which formulas and tools you are allowed to use.',
    body: String.raw`
## A signal is a function

A signal is a function of an independent variable — usually time — that carries information about some physical quantity. We write it $x(t)$ when time runs continuously and $x[n]$ when it only exists at whole-numbered instants $n = \dots,-2,-1,0,1,2,\dots$. Speech, an ECG trace and the voltage across a capacitor are signals of time; a photograph is a signal of two space variables. This course treats signals of one variable.

## Continuous time and discrete time

| | **continuous-time (CT)** | **discrete-time (DT)** |
|---|---|---|
| defined for | every real $t$ | integers $n$ only |
| written | $x(t)$, round brackets | $x[n]$, square brackets |
| drawn as | a smooth or piecewise curve | stems with dots |
| examples | microphone voltage, a capacitor charging | a temperature logged every hour, the samples inside a CD |

A discrete-time signal is often made by **sampling** a continuous one every $T_s$ seconds: $x[n] = x(nT_s)$. Between samples the sequence simply has no value — it is not zero there, it is not defined.

## Analog and digital

The second split is about the **values**, not the times. An **analog** signal can take any value in a continuous range; a **digital** signal can only take values from a finite set (for example 0 and 1, or the 65 536 levels of a 16-bit converter). Rounding each sample to the nearest allowed level is called **quantisation**.

| | analog amplitude | digital amplitude |
|---|---|---|
| **continuous time** | a microphone output | a logic line switching between 0 V and 5 V |
| **discrete time** | samples held before conversion | the numbers stored by a computer |

:::key Two independent questions
"Continuous or discrete?" asks **when** the signal has values. "Analog or digital?" asks **which** values it can take. A past-paper favourite is "differentiate, with well-labelled diagrams, between discrete- and continuous-time signals and between digital and analog signals" — answer each pair with one sentence and one sketch.
:::

## Other ways to sort signals

- **Periodic or aperiodic** — does it repeat exactly? (the next lesson)
- **Energy or power** — is its total energy finite, or only its average power? (Lesson 3)
- **Deterministic or random** — can the value at any time be written down by a formula, or only described by probabilities (like noise)?
- **Even or odd** — is it a mirror image of itself about $t = 0$?

## Even and odd signals

A signal is **even** if folding it about the vertical axis changes nothing, and **odd** if folding turns it upside down:

$$\text{even: } x(-t) = x(t), \qquad \text{odd: } x(-t) = -x(t).$$

$\cos\omega t$, $t^2$ and $|t|$ are even; $\sin\omega t$, $t$ and $t^3$ are odd. An odd signal must pass through zero at $t = 0$, because $x(0) = -x(0)$.

Every signal — even one that is neither — splits into an even part and an odd part:

$$x_e(t) = \tfrac12\big[x(t) + x(-t)\big], \qquad x_o(t) = \tfrac12\big[x(t) - x(-t)\big], \qquad x(t) = x_e(t) + x_o(t).$$

The same formulas work for sequences with $n$ in place of $t$. Pick a signal below and toggle the parts on and off; slide $t$ to check $x_e + x_o = x$ at any instant.

@widget evenodd | step

:::note Products and integrals
even × even = even, odd × odd = even, even × odd = odd — exactly like multiplying positive and negative numbers. Over a symmetric interval, an odd signal integrates to **zero** and an even one gives **twice** the integral over half the interval:
$$\int_{-a}^{a} x_o(t)\,dt = 0, \qquad \int_{-a}^{a} x_e(t)\,dt = 2\int_0^a x_e(t)\,dt.$$
These two facts make Fourier series much shorter (Lesson 9).
:::
`,
    visual: { widget: 'evenodd', arg: 'step', title: 'Split any signal into even and odd parts', blurb: 'Choose a signal from the notes, fold it about t = 0, and watch the even part (the average) and the odd part (half the difference) add back up to the original.' },
    worked: String.raw`
:::example Past papers A and B, Q2(c)
With well-labelled diagrams, differentiate between (i) periodic and aperiodic signals, (ii) discrete- and continuous-time signals, (iii) digital and analog signals.
:::

:::solution A model answer
**(i)** A **periodic** signal repeats exactly: $x(t+T_0) = x(t)$ for every $t$, with $T_0$ the smallest such time. Sketch a sine wave with one period $T_0$ marked. An **aperiodic** signal never repeats — sketch a single decaying pulse such as $e^{-t}u(t)$.

**(ii)** A **continuous-time** signal $x(t)$ has a value at every instant — sketch an unbroken curve against $t$. A **discrete-time** signal $x[n]$ exists only at integer instants — sketch stems with dots at $n = 0, 1, 2, \dots$ (for example the samples of the same sine wave).

**(iii)** An **analog** signal can take any value in a range — sketch a smooth curve. A **digital** signal takes values from a finite set — sketch a staircase or a 0/5 V square wave, with the allowed levels labelled.

Label the axes on every sketch ($t$ in seconds, $n$ as a sample number) and mark the feature that defines the class.
:::

:::example Even and odd parts of a sequence
$x[n] = \{2,\ 1,\ \underset{\uparrow}{0},\ 4,\ 3\}$, where the arrow marks $n = 0$. Find $x_e[1]$ and $x_o[-2]$.
:::

:::solution Fold, then average or subtract
Reading the list: $x[-2] = 2$, $x[-1] = 1$, $x[0] = 0$, $x[1] = 4$, $x[2] = 3$.

$x_e[1] = \tfrac12\big(x[1] + x[-1]\big) = \tfrac12(4 + 1) = 2.5$.

$x_o[-2] = \tfrac12\big(x[-2] - x[2]\big) = \tfrac12(2 - 3) = -0.5$.

Check at $n = 1$: $x_o[1] = \tfrac12(4 - 1) = 1.5$, and $x_e[1] + x_o[1] = 2.5 + 1.5 = 4 = x[1]$.
:::

:::example The unit step
Find the even and odd parts of $u(t)$.
:::

:::solution
For $t > 0$: $u(t) = 1$ and $u(-t) = 0$, so $x_e = \tfrac12$ and $x_o = \tfrac12$. For $t < 0$: $u(t) = 0$ and $u(-t) = 1$, so $x_e = \tfrac12$ and $x_o = -\tfrac12$.

So $x_e(t) = \tfrac12$ for all $t$ (a constant — even), and $x_o(t) = \tfrac12\,\mathrm{sgn}(t)$ (odd). The step is a constant half plus an odd jump.
:::
`,
    quiz: [
      { q: 'Which of these is a discrete-time signal?', o: ['The voltage across a charging capacitor', 'The closing price of a share, recorded once a day', 'The speed of a car on a road', 'The current in an RL circuit'], a: 1, w: 'It has a value only once per day — at separate instants — so it is a sequence $x[n]$.' },
      { q: 'A digital signal is one whose …', o: ['time axis is continuous', 'values come from a finite set of levels', 'values are always 0 or 1 and nothing else', 'period is an integer'], a: 1, w: 'Digital refers to the amplitude being restricted to a finite set (binary is only one example).' },
      { q: 'The even part of $u(t)$ is …', o: ['$u(t)$', '$\\tfrac12$ for all $t$', '$\\tfrac12\\,\\mathrm{sgn}(t)$', '$0$'], a: 1, w: '$\\tfrac12[u(t)+u(-t)] = \\tfrac12$ for every $t \\ne 0$.' },
      { q: 'The product of two odd signals is …', o: ['odd', 'even', 'neither', 'zero'], a: 1, w: '$x(-t)y(-t) = (-x)(-y) = xy$, so the product is even.' },
      { q: '$\\int_{-2}^{2} t^3\\cos t\\,dt$ equals …', o: ['$0$', '$2\\int_0^2 t^3\\cos t\\,dt$', '$4$', 'It cannot be found without integrating'], a: 0, w: '$t^3$ is odd and $\\cos t$ is even, so the product is odd and its integral over $[-2, 2]$ is 0.' },
    ],
    exam: String.raw`
- **Two different splits.** Continuous/discrete is about the time axis; analog/digital is about the values. Do not mix them in a "differentiate" answer.
- **Square brackets mean integers.** $x[n]$ has no value at $n = 1.5$; do not join the stems with a curve.
- **Check odd signals at zero.** An odd signal must have $x(0) = 0$. A signal with $x(0) \ne 0$ cannot be odd.
- **Even/odd parts at a point:** always compute $x(-t)$ first, then average (even) or halve the difference (odd), and check that they add back to $x(t)$.
`,
    practice: 'classify',
  },
  {
    id: 'periodic',
    part: 1,
    nav: 'Periodic signals',
    title: 'Periodic signals and the fundamental period',
    short: 'A periodic signal repeats every T₀ seconds. A sum repeats only if the periods of its parts have a rational ratio; then T₀ is their least common multiple.',
    source: 'Lecture 1 · Periodic and aperiodic signals; sum of periodic signals; sinusoids and complex exponentials · Past papers A and B · Q2(b) · Midsem Q2',
    minutes: 24,
    prereq: ['signals'],
    plain: 'A **periodic** signal repeats the same pattern for ever, every $T_0$ seconds; $T_0$ (the smallest such time) is the **fundamental period**. For a single sinusoid it is just $2\\pi/\\omega$. For a **sum** of sinusoids, each part ticks on its own clock, and the sum only repeats when all the clocks strike together again. That happens only if the ratio of the periods is a fraction of whole numbers — and then the common period is their least common multiple.',
    body: String.raw`
## The definition

A continuous-time signal is **periodic** if there is a positive $T$ with
$$x(t + T) = x(t) \quad \text{for every } t.$$
If $T$ works, so do $2T, 3T, \dots$. The smallest positive one is the **fundamental period** $T_0$, the **fundamental frequency** is $f_0 = 1/T_0$ (hertz) and the **angular frequency** is $\omega_0 = 2\pi f_0 = 2\pi/T_0$ (rad/s). A signal with no such $T$ is **aperiodic**.

"For every $t$" matters: $\sin(4\pi t)\,u(t)$ is a perfect sine wave for $t > 0$ but zero for $t < 0$, so shifting it by any $T$ changes it. It is **not periodic**.

## Sinusoids

$$x(t) = A\cos(\omega_0 t + \theta)$$
has **amplitude** $A$, **angular frequency** $\omega_0$ and **phase** $\theta$, and period $T_0 = 2\pi/\omega_0$. The phase only slides the wave sideways; it never changes the period.

:::example Amplitude and period (midsem Q2)
| signal | amplitude | period |
|---|---|---|
| $6\sin 5x$ | 6 | $2\pi/5$ |
| $\cos nx$ | 1 | $2\pi/n$ |
| $x/2$ | — (not periodic: a straight line) | — |
| $2\sin x$ | 2 | $2\pi$ |
| $6\,\dfrac{\sin 2x}{3} = 2\sin 2x$ | 2 | $\pi$ |

Simplify first: in the last line the 6 and the 3 combine before you read off the amplitude.
:::

## Complex exponentials

Euler's formula $e^{j\theta} = \cos\theta + j\sin\theta$ makes $e^{j\omega_0 t}$ a point going round the unit circle once every $T_0 = 2\pi/\omega_0$ seconds. Adding the formula for $+\theta$ and $-\theta$ gives the identity asked for in Lecture 1's "Try":

$$e^{j\omega_0 t} + e^{-j\omega_0 t} = 2\cos\omega_0 t \quad\Longrightarrow\quad \cos\omega_0 t = \tfrac12\big(e^{j\omega_0 t} + e^{-j\omega_0 t}\big).$$

Subtracting instead gives $\sin\omega_0 t = \dfrac{1}{2j}\big(e^{j\omega_0 t} - e^{-j\omega_0 t}\big)$. These two lines are the bridge to Fourier series.

## When is a sum periodic?

Let $x_1$ have period $T_1$ and $x_2$ have period $T_2$. Their sum repeats when both have completed a whole number of cycles at the same moment:
$$T_0 = rT_1 = qT_2 \quad\Longleftrightarrow\quad \frac{T_1}{T_2} = \frac{q}{r} \text{ with whole numbers } q, r.$$
So the sum is periodic **only if $T_1/T_2$ is rational**, and then $T_0$ is the least common multiple of $T_1$ and $T_2$ (with $q/r$ in lowest terms).

:::example Lecture 1: $x(t) = \cos\!\big(2\pi t + \tfrac{\pi}{4}\big) + \sin 7\pi t$
$T_1 = 2\pi/2\pi = 1$ and $T_2 = 2\pi/7\pi = \tfrac27$. Then $\dfrac{T_1}{T_2} = \dfrac{7}{2}$, so $q = 7$, $r = 2$ and $T_0 = 2T_1 = 7T_2 = 2$ s.
:::

:::example Lecture 1: $x(t) = \sin \pi t + \sin t$
$T_1 = 2$ and $T_2 = 2\pi$, so $T_1/T_2 = 1/\pi$ — irrational. The sum is **aperiodic**, even though each part is periodic.
:::

A quick test: if one angular frequency contains $\pi$ and the other does not, the ratio contains $\pi$ and the sum is not periodic. Watch the two rows of ticks below — the sum repeats exactly where both rows tick together.

@widget period | l1

## Simplify before you test

Products and powers hide sums. Rewrite them first:

- $\cos 2t\,\sin 3t = \tfrac12\big[\sin 5t + \sin t\big]$, so $T_1 = \tfrac{2\pi}{5}$, $T_2 = 2\pi$, ratio $\tfrac15$, $T_0 = 2\pi$.
- $\sin^2 t = \tfrac12 - \tfrac12\cos 2t$, so $T_0 = \pi$ — half the period of $\sin t$.
- $\cos^2\!\big(2t - \tfrac{\pi}{3}\big) = \tfrac12 + \tfrac12\cos\!\big(4t - \tfrac{2\pi}{3}\big)$, so $T_0 = \tfrac{\pi}{2}$.

## Sampled sinusoids

A sequence must repeat after a **whole number** $N$ of samples: $x[n+N] = x[n]$. For $x[n] = \cos\Omega_0 n$ that needs $\Omega_0 N = 2\pi m$, i.e.
$$\frac{\Omega_0}{2\pi} = \frac{m}{N} \text{ is rational}, \qquad N = \text{the denominator in lowest terms}.$$
So sampling a periodic signal can give a sequence that is **not** periodic: $\cos(n/2)$ never repeats because $\tfrac{1/2}{2\pi} = \tfrac{1}{4\pi}$ is irrational. Sampling $\cos(8\pi t/7)$ once a second gives $\cos(8\pi n/7)$ with $\tfrac{\Omega_0}{2\pi} = \tfrac47$, so $N = 7$ samples — while the continuous signal's period is $\tfrac74$ s.

@widget period | s87
`,
    visual: { widget: 'period', arg: 'l1', title: 'Two clocks, one period', blurb: 'Every past-paper and lecture example is a preset. Each term ticks on its own period; the sum repeats only where both rows of ticks line up. Switch to "Sampled" to test sequences.' },
    worked: String.raw`
:::example Past paper A, Q2(b)
Determine whether each signal is periodic, and if so find its fundamental period: (i) $2\cos\!\big(3t + \tfrac{\pi}{3}\big)$; (ii) $\big|\cos\!\big(2t - \tfrac{\pi}{3}\big)\big|^2$; (iii) $\sin(4\pi t)\,u(t)$; (iv) $\cos 2\pi t + \sin 10\pi t$; (vi) $\cos 2t\,\sin 3t$.
:::

:::solution (i) and (ii)
**(i)** One sinusoid with $\omega_0 = 3$: periodic, $T_0 = \dfrac{2\pi}{3}$ s. The phase $\tfrac{\pi}{3}$ does not matter.

**(ii)** For a real signal $|\cdot|^2$ is just the square: $\cos^2\!\big(2t - \tfrac{\pi}{3}\big) = \tfrac12 + \tfrac12\cos\!\big(4t - \tfrac{2\pi}{3}\big)$. The only sinusoid has $\omega = 4$, so $T_0 = \dfrac{2\pi}{4} = \dfrac{\pi}{2}$ s — half the period of the cosine inside.
:::

:::solution (iii) and (iv)
**(iii)** Not periodic: $u(t)$ makes it zero for all $t < 0$, so no shift can leave it unchanged.

**(iv)** $T_1 = \dfrac{2\pi}{2\pi} = 1$, $T_2 = \dfrac{2\pi}{10\pi} = \dfrac15$. $\dfrac{T_1}{T_2} = 5 = \dfrac51$, rational. $T_0 = 1\cdot T_1 = 5T_2 = 1$ s.
:::

:::solution (vi)
Product to sum: $\cos 2t\,\sin 3t = \tfrac12\big[\sin(3t + 2t) + \sin(3t - 2t)\big] = \tfrac12\sin 5t + \tfrac12\sin t$.
$T_1 = \dfrac{2\pi}{5}$, $T_2 = 2\pi$, $\dfrac{T_1}{T_2} = \dfrac15$, rational. $T_0 = 5T_1 = T_2 = 2\pi$ s.
:::

@widget period | pa6
`,
    quiz: [
      { q: 'What is the fundamental period of $3\\cos(4t + 1)$?', o: ['$4$', '$\\pi/2$', '$2\\pi$', '$\\pi/4$'], a: 1, w: '$T_0 = 2\\pi/\\omega_0 = 2\\pi/4 = \\pi/2$. The amplitude and phase do not change the period.' },
      { q: '$x(t) = \\cos(\\pi t/3) + \\sin(\\pi t/4)$ has fundamental period …', o: ['12', '24', '7', 'not periodic'], a: 1, w: '$T_1 = 6$, $T_2 = 8$, ratio $3/4$, so $T_0 = 4T_1 = 3T_2 = 24$.' },
      { q: 'Is $\\cos t + \\sin\\sqrt2\\,t$ periodic?', o: ['Yes, $T_0 = 2\\pi$', 'Yes, $T_0 = 2\\sqrt2\\,\\pi$', 'No: the ratio of periods is $\\sqrt2$', 'No: sums are never periodic'], a: 2, w: '$T_1/T_2 = 2\\pi/(\\sqrt2\\pi) = \\sqrt2$ is irrational, so the clocks never strike together again.' },
      { q: 'The sequence $x[n] = \\cos(3\\pi n/4)$ repeats every …', o: ['$8/3$ samples', '8 samples', '4 samples', 'it never repeats'], a: 1, w: '$\\Omega_0/2\\pi = 3/8$, so $N = 8$ (the denominator in lowest terms).' },
      { q: 'What is the fundamental period of $\\sin^2 t$?', o: ['$2\\pi$', '$\\pi$', '$\\pi/2$', 'not periodic'], a: 1, w: '$\\sin^2 t = \\tfrac12 - \\tfrac12\\cos 2t$, so $T_0 = 2\\pi/2 = \\pi$.' },
    ],
    exam: String.raw`
- **Simplify first.** Products, squares and $|\cdot|^2$ become sums of sinusoids with new frequencies; read the periods off those.
- **The $\pi$ test.** If one frequency has $\pi$ in it and another does not, the sum is not periodic.
- **$u(t)$ kills periodicity.** Periodic means for **all** $t$, so anything switched on at $t = 0$ is aperiodic.
- **Write the ratio and the multiples:** "$T_1/T_2 = 7/2$, so $T_0 = 2T_1 = 7T_2 = 2$ s." Examiners look for that line.
- **Period or frequency?** Lecture 1 calls $rT_1 = qT_2$ a "fundamental frequency", but it is the fundamental **period** (seconds). Give the units the question asks for.
`,
    practice: 'periodic',
  },
  {
    id: 'energy',
    part: 1,
    nav: 'Energy and power',
    title: 'Energy and power signals',
    short: 'Energy is the area under |x|². Short-lived signals have finite energy and zero average power; everlasting ones like sinusoids have finite power and infinite energy.',
    source: 'Lecture 1 · Energy and power signals; examples · Past paper A · Q1(c) · Past paper B · Q1(c)',
    minutes: 20,
    prereq: ['periodic'],
    plain: 'Think of $x(t)$ as a voltage across a 1-ohm resistor: the heat produced each second is $x^2$, so the **total energy** is the area under $x^2$. A pulse or a dying exponential delivers a finite amount of energy and then stops — an **energy signal**. A sinusoid never stops, so its total energy is infinite, but the **average power** (energy per second) settles to a finite value — a **power signal**. A signal that grows without limit is neither.',
    body: String.raw`
## Definitions

For a continuous-time signal,
$$E = \int_{-\infty}^{\infty} |x(t)|^2\,dt, \qquad P = \lim_{T\to\infty} \frac{1}{2T}\int_{-T}^{T} |x(t)|^2\,dt.$$
For a sequence the integral becomes a sum:
$$E = \sum_{n=-\infty}^{\infty} |x[n]|^2, \qquad P = \lim_{N\to\infty} \frac{1}{2N+1}\sum_{n=-N}^{N} |x[n]|^2.$$
The square makes every contribution positive, and with $x$ a voltage across $1\ \Omega$, $E$ is in joules and $P$ in watts.

## Three kinds

| kind | energy | power | examples |
|---|---|---|---|
| **energy signal** | $0 < E < \infty$ | $P = 0$ | pulses, $e^{-at}u(t)$, anything of finite length and height |
| **power signal** | $E = \infty$ | $0 < P < \infty$ | sinusoids, every periodic signal, $u(t)$, a constant |
| **neither** | $E = \infty$ | $P = \infty$ | $t\,u(t)$, $e^{at}u(t)$ with $a > 0$ |

A signal cannot be both: finite energy spread over an infinitely long window gives zero average power.

@widget energy | cos3

## Shortcuts for periodic signals

For a periodic signal, averaging over one period is the same as averaging for ever:
$$P = \frac{1}{T_0}\int_{T_0} |x(t)|^2\,dt.$$

- A constant $A$: $P = A^2$.
- A sinusoid $A\cos(\omega t + \theta)$: $P = \dfrac{A^2}{2}$, whatever $\omega$ and $\theta$ are.
- A sum of sinusoids at **different** frequencies: the powers add, because every cross term averages to zero. This is Lecture 1's example:
$$x(t) = a_1\sin\omega_0 t + a_2\sin 2\omega_0 t \quad\Longrightarrow\quad P = \frac{a_1^2}{2} + \frac{a_2^2}{2}.$$
- Terms at the **same** frequency must be combined first: $3\cos\omega_0 t + 4\cos\omega_0 t = 7\cos\omega_0 t$ has power $\tfrac{49}{2}$, not $\tfrac92 + \tfrac{16}{2}$.

:::example Lecture 1: energy of $\cos 3\pi t$ for $-3 \le t \le 3$ (zero elsewhere)
$$E = \int_{-3}^{3}\cos^2 3\pi t\,dt = \int_{-3}^{3}\frac{1 + \cos 6\pi t}{2}\,dt = \frac{6}{2} + 0 = 3\ \text{J}.$$
The cosine term integrates to zero over the 9 whole periods. Finite length, so it is an energy signal, and $P = 0$.
:::

## How operations change energy

If $y(t) = A\,x(at - b)$, then the shift $b$ changes nothing, the amplitude multiplies the energy by $A^2$, and squeezing time by $a$ divides it by $|a|$:
$$E_y = \frac{A^2}{|a|}\,E_x.$$
For example, if $x$ has 6 J, then $2x(3t - 1)$ has $\dfrac{4}{3}\times 6 = 8$ J.

:::warn Not every aperiodic signal is an energy signal
Lecture 1 lists non-periodic signals as examples of energy signals. Only some are: $u(t)$ is not periodic and is a **power** signal ($P = \tfrac12$), and $t\,u(t)$ is neither. Always calculate $E$ first; if it is infinite, calculate $P$.
:::
`,
    visual: { widget: 'energy', arg: 'cos3', title: 'Widen the window: does E or P settle?', blurb: 'The shaded area is the energy inside [−T, T]. Drag T out and watch which of E(T) and P(T) = E/2T settles to a finite value.' },
    worked: String.raw`
:::example Past paper A, Q1(c)
For $x(t) = e^{-t}u(t)$, calculate its energy and hence its power. Use the limits of integration from 0 to $\infty$.
:::

:::solution
$x(t) = 0$ for $t < 0$, so
$$E = \int_0^{\infty} \big(e^{-t}\big)^2 dt = \int_0^{\infty} e^{-2t}\,dt = \Big[-\tfrac12 e^{-2t}\Big]_0^{\infty} = 0 - \big(-\tfrac12\big) = \tfrac12\ \text{J}.$$
The energy is finite, so this is an **energy signal** and its average power is
$$P = \lim_{T\to\infty}\frac{1}{2T}\cdot\tfrac12\big(1 - e^{-2T}\big) = 0.$$
:::

:::example Past paper B, Q1(c)
$x(t) = t$ for $0 \le t \le 2$, $x(t) = 4 - t$ for $2 \le t \le 4$, and $0$ otherwise. Find its energy.
:::

:::solution Split at the corner
$$E = \int_0^2 t^2\,dt + \int_2^4 (4 - t)^2\,dt = \Big[\tfrac{t^3}{3}\Big]_0^2 + \Big[-\tfrac{(4-t)^3}{3}\Big]_2^4 = \tfrac83 + \tfrac83 = \tfrac{16}{3} \approx 5.333\ \text{J}.$$
The two halves are mirror images, which is why they give the same $\tfrac83$.
:::

@widget energy | tri

:::example Same frequency, combine first
Find the average power of $x(t) = 2 + 3\cos\omega_0 t + 4\cos\omega_0 t + 2\sin 3\omega_0 t$.
:::

:::solution
Combine the terms at $\omega_0$: $3\cos\omega_0 t + 4\cos\omega_0 t = 7\cos\omega_0 t$. Now the frequencies are all different, so the powers add:
$$P = 2^2 + \frac{7^2}{2} + \frac{2^2}{2} = 4 + 24.5 + 2 = 30.5\ \text{W}.$$
:::
`,
    quiz: [
      { q: 'What is the energy of $x(t) = 3$ for $0 \\le t \\le 2$ (zero elsewhere)?', o: ['6', '9', '18', '$\\infty$'], a: 2, w: '$E = \\int_0^2 3^2\\,dt = 9 \\times 2 = 18$.' },
      { q: 'What is the average power of $5\\cos(100t + 0.3)$?', o: ['5', '12.5', '25', '0'], a: 1, w: 'A sinusoid of amplitude $A$ has $P = A^2/2 = 25/2 = 12.5$.' },
      { q: '$x(t) = u(t)$ is …', o: ['an energy signal', 'a power signal with $P = \\tfrac12$', 'a power signal with $P = 1$', 'neither'], a: 1, w: 'Over $[-T, T]$ the signal is 1 for half the window: $E(T) = T$ and $P = T/(2T) = \\tfrac12$.' },
      { q: 'If $x(t)$ has energy 6, what is the energy of $2x(3t - 1)$?', o: ['8', '12', '4', '36'], a: 0, w: '$E_y = A^2E_x/|a| = 4 \\times 6/3 = 8$. The shift by 1 changes nothing.' },
      { q: 'Which is neither an energy nor a power signal?', o: ['$e^{-2|t|}$', '$\\cos t$', '$t\\,u(t)$', '$u(t) - u(t-5)$'], a: 2, w: 'For $t\\,u(t)$, $E(T) = T^3/3$ and $P(T) = T^2/6$ both grow without limit.' },
    ],
    exam: String.raw`
- **Square first, then integrate.** $E$ uses $|x|^2$, never $x$.
- **Split piecewise signals** at every corner and add the pieces.
- **Say which kind.** "E is finite, so it is an energy signal and P = 0" earns the marks for "and hence its power".
- **Sinusoids:** $P = A^2/2$; DC: $P = A^2$; different frequencies add; equal frequencies combine first.
`,
    practice: 'energy',
  },
  {
    id: 'elementary',
    part: 1,
    nav: 'Impulse, step, ramp',
    title: 'The building blocks: impulse, step, ramp and exponentials',
    short: 'The unit impulse has area 1, the step switches on, the ramp climbs steadily. Each is the derivative of the next, and together they build any piecewise signal.',
    source: 'Lecture 2 · Unit impulse, unit step, ramp and sinusoidal signals · Lecture 1 · complex exponentials',
    minutes: 22,
    prereq: ['signals'],
    plain: 'A handful of standard signals do most of the work in this course. The **step** $u(t)$ switches something on at $t = 0$. The **ramp** $r(t)$ starts climbing at $t = 0$ with slope 1. The **impulse** $\\delta(t)$ is a kick of zero width and **unit area** at $t = 0$. They are linked: the impulse is the slope of the step, and the step is the slope of the ramp. With steps and ramps you can write down any signal made of straight pieces.',
    body: String.raw`
## Discrete time first

$$\delta[n] = \begin{cases}1, & n = 0\\ 0, & n \ne 0\end{cases}\qquad u[n] = \begin{cases}1, & n \ge 0\\ 0, & n < 0\end{cases}\qquad r[n] = n\,u[n].$$
They are linked by differences and running sums:
$$\delta[n] = u[n] - u[n-1], \qquad u[n] = \sum_{k=-\infty}^{n}\delta[k].$$
Here $\delta[n]$ really does have the value 1 at $n = 0$ — nothing strange happens in discrete time.

## Continuous time

$$u(t) = \begin{cases}1, & t > 0\\ 0, & t < 0\end{cases}\qquad r(t) = t\,u(t) = \begin{cases}t, & t \ge 0\\ 0, & t < 0\end{cases}$$
The step is undefined (or sometimes taken as $\tfrac12$) at $t = 0$. The **unit impulse** $\delta(t)$ is zero for every $t \ne 0$ and has
$$\int_{-\infty}^{\infty}\delta(t)\,dt = 1.$$
Picture a pulse of width $\varepsilon$ and height $1/\varepsilon$: its area is always 1, and as $\varepsilon \to 0$ it becomes $\delta(t)$. The **1 is the area, not the height** — the height is not defined.

The family is linked by calculus:
$$\delta(t) = \frac{du}{dt}, \qquad u(t) = \int_{-\infty}^{t}\delta(\tau)\,d\tau, \qquad r(t) = \int_{-\infty}^{t} u(\tau)\,d\tau, \qquad u(t) = \frac{dr}{dt}.$$

## What the impulse does inside an integral

| property | formula |
|---|---|
| **sifting** | $\displaystyle\int_{-\infty}^{\infty} f(t)\,\delta(t - t_0)\,dt = f(t_0)$ |
| **sampling** | $f(t)\,\delta(t - t_0) = f(t_0)\,\delta(t - t_0)$ |
| **scaling** | $\delta(at) = \dfrac{1}{|a|}\,\delta(t)$ |
| **even** | $\delta(-t) = \delta(t)$ |

Sifting only works if $t_0$ lies **inside** the limits of the integral; otherwise the answer is 0. Squeeze the pulse below and watch the integral settle on $f(t_0)$; switch to $\delta(at)$ to see why scaling changes the area.

@widget impulse | quad

:::warn A slip in the notes
Lecture 2 writes $\int_{-\infty}^{\infty}u(t)\,dt = 1$. That is wrong — the area under the step is infinite. It is $\delta(t)$ that has unit area. The same line appears again in Lectures 5 and 6.
:::

## Exponentials and sinusoids

The real exponential $Ce^{at}$ grows ($a > 0$) or decays ($a < 0$). The complex exponential $e^{j\omega_0 t}$ spins round the unit circle, and a sinusoid is its real part:
$$A\cos(\omega_0 t + \theta) = A\,\mathrm{Re}\big\{e^{j(\omega_0 t + \theta)}\big\}.$$
(Lecture 2, slide 12 adds an imaginary part as well; the cosine is the real part **alone**.) The general $e^{st}$ with $s = \sigma + j\omega$ is a sinusoid inside a growing or decaying envelope — the building block of the Laplace transform.

## Building signals from steps and ramps

Read a piecewise-linear signal from left to right:

- at a **jump** of size $c$ at $t = d$, add $c\,u(t - d)$;
- at a **corner** where the slope changes by $c$ at $t = d$, add $c\,r(t - d)$.

A pulse of height 1 on $[0, 1]$ is $u(t) - u(t - 1)$. Load the past-paper signal below — a ramp up to 3 at $t = 4$ and a drop — and edit the terms.

@widget build | pastA
`,
    visual: { widget: 'impulse', arg: 'quad', title: 'Squeeze a pulse into an impulse', blurb: 'A pulse of width ε and height 1/ε keeps area 1. Shrink ε and the integral of f(t) times the pulse locks onto f(t₀): the sifting property.' },
    worked: String.raw`
:::example Two impulse integrals
Evaluate $\displaystyle I = \int_{-1}^{1}(t^2 + 3t + 2)\,\delta(t - 2)\,dt + \int_{-\infty}^{\infty} 3\,\delta(4t)\,dt$.
:::

:::solution
**First integral.** The impulse sits at $t = 2$, which is **outside** $[-1, 1]$. The integrand is zero everywhere inside the limits, so the integral is 0. (Sifting would give $f(2) = 12$ only if 2 were inside the limits.)

**Second integral.** $\delta(4t) = \tfrac14\delta(t)$, so $\int 3\,\delta(4t)\,dt = \tfrac34\int\delta(t)\,dt = \tfrac34$.

$I = 0 + \tfrac34 = \tfrac34$.
:::

:::example The past-paper signal with steps and ramps
The signal in past papers A and B rises in a straight line from 0 at $t = 0$ to 3 at $t = 4$, then drops back to 0. Write it with $u$ and $r$.
:::

:::solution Corners get ramps, jumps get steps
Slope $\tfrac34$ starts at $t = 0$: $\tfrac34 r(t)$. At $t = 4$ the slope returns to 0 — change $-\tfrac34$: $-\tfrac34 r(t - 4)$. At $t = 4$ the value jumps from 3 to 0: $-3u(t - 4)$.
$$x(t) = \tfrac34 r(t) - \tfrac34 r(t - 4) - 3u(t - 4).$$
Check $t = 5$: $\tfrac34(5) - \tfrac34(1) - 3 = 3.75 - 0.75 - 3 = 0$. ✓
:::

:::example The triangle of past paper B, Q1(c)
$x(t) = t$ on $[0, 2]$ and $4 - t$ on $[2, 4]$.
:::

:::solution
Slope $+1$ from $t = 0$: $r(t)$. At $t = 2$ the slope changes from $+1$ to $-1$ (a change of $-2$): $-2r(t - 2)$. At $t = 4$ it changes from $-1$ to 0 (a change of $+1$): $+r(t - 4)$. No jumps.
$$x(t) = r(t) - 2r(t - 2) + r(t - 4).$$
:::

@widget build | tri
`,
    quiz: [
      { q: '$\\int_{-\\infty}^{\\infty}\\cos(t)\\,\\delta(t - \\pi)\\,dt = $', o: ['$0$', '$1$', '$-1$', '$\\pi$'], a: 2, w: 'Sifting: $\\cos\\pi = -1$.' },
      { q: 'What is the area under $\\delta(2t)$?', o: ['2', '1', '$\\tfrac12$', '0'], a: 2, w: '$\\delta(2t) = \\tfrac12\\delta(t)$.' },
      { q: '$u[n] - u[n - 3]$ is the sequence …', o: ['$\\{1, 1, 1\\}$ for $n = 0, 1, 2$', '$\\{1, 1, 1, 1\\}$ for $n = 0, \\dots, 3$', '$\\delta[n - 3]$', '$\\{0, 0, 0, 1\\}$'], a: 0, w: 'It is 1 for $n = 0, 1, 2$ and 0 from $n = 3$ on.' },
      { q: 'The derivative of $r(t - 2)$ is …', o: ['$\\delta(t - 2)$', '$u(t - 2)$', '$t\\,u(t - 2)$', '$r(t)$'], a: 1, w: 'The ramp’s slope is 0 before $t = 2$ and 1 after, which is $u(t - 2)$.' },
      { q: 'Which statement about $\\delta(t)$ is correct?', o: ['Its height is 1', 'Its area is 1', 'It equals $u(t)$ at $t = 0$', 'It is odd'], a: 1, w: 'The impulse has unit **area**; its height is not defined. It is even.' },
    ],
    exam: String.raw`
- **Check the limits before sifting.** If the impulse lies outside them, the integral is 0.
- **Scaling divides the area:** $\delta(at) = \delta(t)/|a|$ — but a sequence $\delta[an]$ is still 1 at $n = 0$.
- **Steps and ramps:** jumps → steps, slope changes → ramps. Test your expression at one point on each piece.
`,
    practice: 'elementary',
  },
  {
    id: 'operations',
    part: 1,
    nav: 'Shift, scale, reverse',
    title: 'Operations on signals: shifting, scaling and reversal',
    short: 'x(t − t₀) delays, x(αt) squeezes or stretches, x(−t) mirrors. For x(αt + β): shift by β first, then scale — or push each corner through t = (τ − β)/α.',
    source: 'Lecture 2 · Signal operations: time shifting, time scaling, time reversal, amplitude scaling and their examples · Past papers A and B · Q2(a)',
    minutes: 22,
    prereq: ['elementary'],
    plain: 'Sketching questions ask you to move a graph sideways, squash or stretch it, flip it, or make it taller. Each operation is simple on its own. The only trap is doing two at once: **shift first, then scale**. Better still, take each corner of the original and work out where it lands with one formula, $t = (\\tau - \\beta)/\\alpha$ — then join the dots.',
    body: String.raw`
## Time shifting

$y(t) = x(t - t_0)$ is the same signal **delayed** by $t_0$ (moved right) when $t_0 > 0$, and **advanced** (moved left) when $t_0 < 0$. A minus sign inside means later; a plus sign means earlier.

:::example Lecture 2: shifting a pulse
$x(t) = 1$ for $0 \le t \le 1$. Delayed by 2: $x(t - 2) = 1$ for $0 \le t - 2 \le 1$, i.e. $2 \le t \le 3$. Advanced by 2: $x(t + 2) = 1$ for $-2 \le t \le -1$.
:::

## Time scaling and reversal

$y(t) = x(\alpha t)$:

- $|\alpha| > 1$ **compresses** the signal towards $t = 0$ by the factor $|\alpha|$;
- $|\alpha| < 1$ **stretches** it by $1/|\alpha|$;
- $\alpha = -1$ **reverses** (mirrors) it about $t = 0$; any negative $\alpha$ scales and reverses.

Values are not changed — only **where** they happen.

:::example Lecture 2: scaling $x(t) = 2$ for $0 \le t \le 2$
(a) $x(2t) = 2$ for $0 \le 2t \le 2$, i.e. $0 \le t \le 1$ — half as long.
(b) $x(0.5t) = 2$ for $0 \le 0.5t \le 2$, i.e. $0 \le t \le 4$ — twice as long.
(c) **Amplitude** scaling $\beta x(t)$ changes the height instead: $2x(t) = 4$ and $0.5x(t) = 1$, both still on $0 \le t \le 2$.
:::

## Doing two at once: $x(\alpha t + \beta)$

**Method 1 — shift, then scale.** Let $v(t) = x(t + \beta)$ (shift), then $y(t) = v(\alpha t) = x(\alpha t + \beta)$ (scale). Doing it the other way round is also possible, but then the shift is $\beta/\alpha$, not $\beta$: $x(\alpha t + \beta) = x\big(\alpha(t + \beta/\alpha)\big)$.

**Method 2 — move the corners.** A feature of $x$ at time $\tau$ appears in $y$ when $\alpha t + \beta = \tau$:
$$t = \frac{\tau - \beta}{\alpha}.$$
Push every corner of $x$ through this formula, keep its height, and join the points. It always works, including reversal.

Step through the stages below. The table follows every corner; load each past-paper part from the menu.

@widget ops | pa2

:::note Discrete time is different
$x[2n]$ keeps only the even-numbered samples and throws the rest away (**decimation**). $x[n/2]$ is defined only for even $n$ — the gaps must be filled by a rule. Shifts must be whole numbers of samples.
:::
`,
    visual: { widget: 'ops', arg: 'pa2', title: 'Shift first, then scale', blurb: 'Every part of past-paper Q2(a) and the Lecture 2 examples are presets. Step from x(t) through the shift and the scaling, and check each corner in the table.' },
    worked: String.raw`
:::example Past paper A, Q2(a)
The signal $x(t)$ rises in a straight line from 0 at $t = 0$ to 3 at $t = 4$ and is zero elsewhere. Sketch and label (i) $x(t + 2)$, (ii) $x(2t - 2)$, (iii) $x(t/2)$, (iv) $x(-t)$, and (v) comment on each.
:::

:::solution (i) $x(t + 2)$: an advance
$\alpha = 1$, $\beta = 2$: corners at $\tau = 0$ and $\tau = 4$ land at $t = 0 - 2 = -2$ and $t = 4 - 2 = 2$. The ramp now runs from 0 at $t = -2$ to 3 at $t = 2$, then drops. **Comment:** same shape, 2 s earlier.
:::

:::solution (ii) $x(2t - 2)$: shift, then compress
$\alpha = 2$, $\beta = -2$: $t = (\tau + 2)/2$, so $\tau = 0 \to t = 1$ and $\tau = 4 \to t = 3$. The ramp runs from 0 at $t = 1$ to 3 at $t = 3$ (slope $\tfrac32$), then drops. Formula on that interval: $x(2t - 2) = \tfrac34(2t - 2) = \tfrac32(t - 1)$. **Comment:** half as long, steeper, starts at $t = 1$.
:::

:::solution (iii) $x(t/2)$: a stretch
$\alpha = \tfrac12$: $t = 2\tau$, so the corners go to $t = 0$ and $t = 8$. The ramp runs from 0 to 3 over $0 \le t \le 8$ (slope $\tfrac38$). **Comment:** twice as long, same height.
:::

:::solution (iv) $x(-t)$: a reflection
$\alpha = -1$: $t = -\tau$, so the corners go to $t = 0$ and $t = -4$. The signal is 3 at $t = -4$ (with the drop on the left) and falls in a straight line to 0 at $t = 0$. **Comment:** a mirror image about $t = 0$.
:::

@widget ops | pa4

:::example Past paper B, Q2(a)(i) and (ii)
For the same $x(t)$, sketch $x(t - 2)$ and $x(2t)$.
:::

:::solution
$x(t - 2)$: corners at $t = 2$ and $t = 6$ — a delay of 2. $x(2t)$: corners at $t = 0$ and $t = 2$ — compressed by 2, slope $\tfrac32$, same height 3.
:::
`,
    quiz: [
      { q: '$x(t) = 1$ for $0 \\le t \\le 4$. Over which interval is $x(6 - 2t)$ non-zero?', o: ['$1 \\le t \\le 3$', '$-3 \\le t \\le -1$', '$2 \\le t \\le 6$', '$3 \\le t \\le 5$'], a: 0, w: '$0 \\le 6 - 2t \\le 4$ gives $1 \\le t \\le 3$. Or use $t = (\\tau - 6)/(-2)$: $\\tau = 0 \\to 3$, $\\tau = 4 \\to 1$.' },
      { q: 'You have $x(t)$ and want $x(3t - 6)$. Which sequence works?', o: ['Delay by 6, then compress by 3', 'Compress by 3, then delay by 6', 'Advance by 6, then compress by 3', 'Delay by 2, then compress by 3'], a: 0, w: 'Shift first by the $\\beta$ inside: $x(t - 6)$, then replace $t$ by $3t$. (Compress first, then the delay is $6/3 = 2$.)' },
      { q: '$x(t + 3)$ is $x(t)$ …', o: ['delayed by 3', 'advanced by 3', 'compressed by 3', 'reflected and shifted'], a: 1, w: 'A plus sign means the same values happen 3 s earlier: an advance (moved left).' },
      { q: 'A corner of $x(t)$ is at $\\tau = 4$. Where is it in $x(-2t + 2)$?', o: ['$t = 1$', '$t = -1$', '$t = 3$', '$t = -3$'], a: 1, w: '$t = (\\tau - \\beta)/\\alpha = (4 - 2)/(-2) = -1$.' },
      { q: 'Which operation changes the values of the signal, not just their timing?', o: ['$x(t - 2)$', '$x(2t)$', '$2x(t)$', '$x(-t)$'], a: 2, w: 'Amplitude scaling multiplies every value; the time operations only move values around.' },
    ],
    exam: String.raw`
- **Label every sketch:** the times of the corners and the heights. Most marks are for those numbers.
- **Shift first, then scale**, or use $t = (\tau - \beta)/\alpha$ for every corner — never scale first and then shift by the full $\beta$.
- **Check one point** of your final sketch by substituting back: e.g. at $t = 3$, $x(2\cdot3 - 2) = x(4) = 3$. ✓
- **"Comment on each signal"** wants a short phrase: "advanced by 2", "compressed by 2 and delayed by 1", "reflected about $t = 0$".
`,
    practice: 'ops',
  },
];
