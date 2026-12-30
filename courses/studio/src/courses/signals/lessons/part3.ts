import type { Lesson } from '../../../kit/types';

export const PART3: Lesson[] = [
  {
    id: 'fseries',
    part: 3,
    nav: 'Fourier series',
    title: 'Fourier series: periodic signals as sums of sinusoids',
    short: 'Any periodic signal is a constant plus cosines and sines at whole multiples of its fundamental frequency. Three integrals give the coefficients; symmetry kills half of them.',
    source: 'Lecture 3 · Trigonometric Fourier series; Example 1 (the square wave) · Midsem Q3 · Past paper A Q1(a) · Past paper B Q1(a)',
    minutes: 30,
    prereq: ['periodic', 'energy'],
    plain: 'A square wave, a triangle wave, a train of pulses — any periodic signal you meet can be rebuilt by adding a constant and a set of sine and cosine waves whose frequencies are **1, 2, 3, … times** the fundamental. The **Fourier coefficients** say how much of each harmonic to use. You find each one with an integral over one period, and symmetry often tells you half of them are zero before you start.',
    body: String.raw`
## The series

A signal with period $T$ and $\omega_0 = 2\pi/T$ can be written (Lecture 3's form)
$$x(t) = a_0 + \sum_{n=1}^{\infty}\big(a_n\cos n\omega_0 t + b_n\sin n\omega_0 t\big)$$
with
$$a_0 = \frac1T\int_{-T/2}^{T/2} x(t)\,dt, \qquad a_n = \frac2T\int_{-T/2}^{T/2} x(t)\cos n\omega_0 t\,dt, \qquad b_n = \frac2T\int_{-T/2}^{T/2} x(t)\sin n\omega_0 t\,dt.$$
Any interval of length $T$ will do for the integrals. $a_0$ is the **average value** (the DC term); the term with $n = 1$ is the **fundamental**; the others are **harmonics**.

For a period written as $2L$ (as in the past papers' $f(x+2) = f(x)$, where $L = 1$), the same formulas read
$$f(x) = a_0 + \sum_{n\ge1}\Big(a_n\cos\frac{n\pi x}{L} + b_n\sin\frac{n\pi x}{L}\Big),\quad a_0 = \frac{1}{2L}\int_{-L}^{L}f,\quad a_n = \frac1L\int_{-L}^{L}f\cos\frac{n\pi x}{L},\quad b_n = \frac1L\int_{-L}^{L}f\sin\frac{n\pi x}{L}.$$

## Why the integrals work

Over one period, the product of two different harmonics integrates to zero (**orthogonality**), and $\cos^2$ or $\sin^2$ of a harmonic averages to $\tfrac12$. Multiply the series by $\cos n\omega_0 t$ and integrate: every term dies except $a_n\cos^2 n\omega_0 t$, which leaves $a_n\cdot\frac T2$. That is where the $\frac2T$ comes from.

## Let symmetry do half the work

| if $x(t)$ is … | then | because |
|---|---|---|
| **even** | $b_n = 0$; only $a_0$ and cosines | $x\sin$ is odd, so its integral is 0 |
| **odd** | $a_0 = a_n = 0$; only sines | $x$ and $x\cos$ are odd |
| **half-wave symmetric** ($x(t + \tfrac T2) = -x(t)$, apart from the average) | only **odd** harmonics | even harmonics cancel over each half period |

For an even signal you may also write $a_n = \frac4T\int_0^{T/2}x\cos n\omega_0t\,dt$ — twice the integral over half a period.

## Useful values

$$\sin n\pi = 0, \qquad \cos n\pi = (-1)^n, \qquad \sin\frac{n\pi}{2} = 1, 0, -1, 0, \dots \ (n = 1, 2, 3, 4, \dots)$$
$$\int x\cos ax\,dx = \frac{x\sin ax}{a} + \frac{\cos ax}{a^2}, \qquad \int x\sin ax\,dx = -\frac{x\cos ax}{a} + \frac{\sin ax}{a^2}.$$

:::example Lecture 3, Example 1: the square wave
$f(x) = 0$ for $-\pi < x < 0$ and $1$ for $0 < x < \pi$, period $2\pi$ (so $\omega_0 = 1$).

$a_0 = \frac{1}{2\pi}\int_0^{\pi}1\,dx = \frac12$ — it spends half its time at 1.

$a_n = \frac1\pi\int_0^\pi\cos nx\,dx = \frac{1}{n\pi}\big[\sin nx\big]_0^\pi = 0$.

$b_n = \frac1\pi\int_0^\pi\sin nx\,dx = \frac{1}{n\pi}\big[-\cos nx\big]_0^\pi = \frac{1 - (-1)^n}{n\pi} = \begin{cases}\frac{2}{n\pi}, & n\text{ odd}\\ 0, & n\text{ even}\end{cases}$

$$f(x) = \frac12 + \frac2\pi\Big(\sin x + \frac13\sin 3x + \frac15\sin 5x + \cdots\Big).$$
Take away the average $\tfrac12$ and what is left is odd, which is why there are only sines.
:::

Add harmonics one at a time and watch the sum close in on the wave:

@widget fourier | square01

:::warn Is $a_0$ halved?
These notes put the average straight into $a_0$: $x = a_0 + \sum\dots$ with $a_0 = \frac1T\int x\,dt$. Many books write $\frac{a_0}{2} + \sum\dots$ with $a_0 = \frac2T\int x\,dt$. The DC term is the same either way — just do not halve the notes' $a_0$ again.
:::

:::note At a jump
At a discontinuity the series converges to the **midpoint** of the jump. Near the jump the partial sums overshoot by about 9% of the jump however many terms you take (the Gibbs phenomenon) — the overshoot gets narrower, not smaller.
:::
`,
    visual: { widget: 'fourier', arg: 'square01', title: 'Harmonics, one at a time', blurb: 'All the Fourier-series examples from the notes and past papers. Add harmonics, isolate any one of them, and read the exact coefficients and how much of the power the partial sum already carries.' },
    worked: String.raw`
:::example Midsem paper, Q3
Find the Fourier series of the function that is 0 for $-\pi < x < -\frac\pi2$, 4 for $-\frac\pi2 < x < \frac\pi2$ and 0 for $\frac\pi2 < x < \pi$ (one period of a $2\pi$-periodic wave).
:::

:::solution Symmetry first
The function is **even**, so $b_n = 0$. Period $2\pi$, $\omega_0 = 1$.
:::

:::solution The coefficients
$a_0 = \frac{1}{2\pi}\int_{-\pi/2}^{\pi/2}4\,dx = \frac{4\pi}{2\pi} = 2.$

$a_n = \frac1\pi\int_{-\pi/2}^{\pi/2}4\cos nx\,dx = \frac{4}{n\pi}\big[\sin nx\big]_{-\pi/2}^{\pi/2} = \frac{8}{n\pi}\sin\frac{n\pi}{2}.$

So $a_1 = \frac8\pi$, $a_2 = 0$, $a_3 = -\frac{8}{3\pi}$, $a_4 = 0$, $a_5 = \frac{8}{5\pi}$, …
$$f(x) = 2 + \frac8\pi\Big(\cos x - \frac13\cos 3x + \frac15\cos 5x - \cdots\Big).$$
:::

@widget fourier | midsem

:::example Past paper A, Q1(a)
Find the Fourier series of the triangular wave $f(x) = |x|$ for $-1 \le x \le 1$, with $f(x + 2) = f(x)$.
:::

:::solution
Period $2L = 2$, so $L = 1$. The function is **even**: $b_n = 0$.

$a_0 = \frac12\int_{-1}^{1}|x|\,dx = \frac12(1) = \frac12$.

$a_n = \int_{-1}^{1}|x|\cos n\pi x\,dx = 2\int_0^1 x\cos n\pi x\,dx = 2\Big[\frac{x\sin n\pi x}{n\pi} + \frac{\cos n\pi x}{n^2\pi^2}\Big]_0^1 = \frac{2\big((-1)^n - 1\big)}{n^2\pi^2}.$

So $a_n = -\frac{4}{n^2\pi^2}$ for odd $n$ and 0 for even $n$:
$$f(x) = \frac12 - \frac{4}{\pi^2}\Big(\cos\pi x + \frac19\cos 3\pi x + \frac{1}{25}\cos 5\pi x + \cdots\Big).$$
The coefficients fall as $1/n^2$ — much faster than the square wave's $1/n$ — because the triangle has no jumps.
:::

:::example Past paper B, Q1(a)
The wave is $-A$ for $-\pi < t < 0$ and $A$ for $0 < t < \pi$, repeating every $2\pi$. Find the Fourier coefficients and the first three terms of the series.
:::

:::solution
The wave is **odd**, so $a_0 = 0$ and $a_n = 0$.
$$b_n = \frac1\pi\int_{-\pi}^{\pi}f\sin nt\,dt = \frac{2A}{\pi}\int_0^\pi\sin nt\,dt = \frac{2A}{n\pi}\big(1 - (-1)^n\big) = \begin{cases}\frac{4A}{n\pi}, & n\text{ odd}\\ 0, & n\text{ even}\end{cases}$$
First three (non-zero) terms:
$$f(t) = \frac{4A}{\pi}\sin t + \frac{4A}{3\pi}\sin 3t + \frac{4A}{5\pi}\sin 5t + \cdots$$
:::
`,
    quiz: [
      { q: 'For an even periodic signal, which coefficients are zero?', o: ['all $a_n$', 'all $b_n$', '$a_0$ only', 'none'], a: 1, w: '$x(t)\\sin n\\omega_0t$ is odd, so every $b_n$ integral is 0.' },
      { q: 'A wave of period $2\\pi$ is $-2$ for $-\\pi \\le t < 0$ and $4$ for $0 \\le t < \\pi$. What is $a_0$ in the notes’ form?', o: ['1', '2', '3', '6'], a: 0, w: '$a_0$ is the average: $\\tfrac12(-2) + \\tfrac12(4) = 1$.' },
      { q: 'For the same wave, what is $b_3$?', o: ['$\\dfrac{4}{\\pi}$', '$\\dfrac{12}{\\pi}$', '$\\dfrac{2}{3\\pi}$', '$0$'], a: 0, w: 'It is $1 + 3\\times$(a ±1 square wave), whose $b_n = \\frac{4}{n\\pi}$ for odd $n$; so $b_3 = 3\\cdot\\frac{4}{3\\pi} = \\frac{4}{\\pi}$.' },
      { q: 'A square wave has only odd harmonics because it …', o: ['is even', 'has half-wave symmetry about its average', 'has a jump', 'has $a_0 = 0$'], a: 1, w: 'Shifting by half a period flips it (about its average), which cancels every even harmonic.' },
      { q: 'At a jump from 0 to 1, the Fourier series converges to …', o: ['0', '1', '$\\tfrac12$', 'it does not converge'], a: 2, w: 'The series converges to the midpoint of the jump.' },
    ],
    exam: String.raw`
- **State the symmetry first** ("$f$ is even, so $b_n = 0$") — it saves time and earns a mark.
- **Write $\omega_0$ (or $L$) explicitly** before integrating; most slips come from the wrong period.
- **Simplify with $\cos n\pi = (-1)^n$** and list the first few coefficients numerically.
- **"First three terms"** means the first three **non-zero** terms, written out in full.
`,
    practice: 'fseries',
  },
  {
    id: 'spectra',
    part: 3,
    nav: 'Line spectra',
    title: 'Complex exponential Fourier series and line spectra',
    short: 'With e^{jnω₀t} one complex coefficient Xₙ holds the size and phase of each harmonic. |Xₙ| against frequency is the line spectrum; for a pulse train it follows a sinc envelope.',
    source: 'Lecture 3 · Complex exponential Fourier series; Example 2 (the rectangular pulse train) and its discrete spectrum',
    minutes: 24,
    prereq: ['fseries'],
    plain: 'Instead of separate cosines and sines, use spinning complex exponentials $e^{jn\\omega_0t}$. Then **one complex number** $X_n$ per harmonic carries both how big it is and how far it is shifted. Plot $|X_n|$ against frequency and you get the **line spectrum** — exactly what a spectrum analyser shows. For a train of pulses, the lines follow a sinc-shaped envelope set by the pulse width.',
    body: String.raw`
## The complex form

$$x(t) = \sum_{n=-\infty}^{\infty} X_n\,e^{jn\omega_0 t}, \qquad X_n = \frac1T\int_{-T/2}^{T/2} x(t)\,e^{-jn\omega_0 t}\,dt.$$
One formula replaces the three of the trigonometric form, and $n$ now runs over **negative** values too.

## Linking the two forms

Using $\cos\theta = \tfrac12(e^{j\theta} + e^{-j\theta})$ and $\sin\theta = \tfrac1{2j}(e^{j\theta} - e^{-j\theta})$:
$$X_0 = a_0, \qquad X_n = \frac{a_n - jb_n}{2}, \qquad X_{-n} = \frac{a_n + jb_n}{2} = X_n^*\ \text{(for real } x\text{)}.$$
So each real harmonic is a pair of lines at $\pm n\omega_0$, and
$$X_ne^{jn\omega_0t} + X_{-n}e^{-jn\omega_0t} = 2|X_n|\cos\big(n\omega_0t + \angle X_n\big).$$
**$|X_n|$ is half the amplitude of the $n$-th harmonic**, and $\angle X_n$ is its phase.

## Line spectra

Plot $|X_n|$ and $\angle X_n$ against $\omega = n\omega_0$: vertical lines spaced $\omega_0$ apart. For a real signal the magnitude spectrum is **even** and the phase spectrum **odd**. A periodic signal has power only at these discrete frequencies, and Parseval's relation adds it up:
$$P = \frac1T\int_T |x(t)|^2\,dt = \sum_{n=-\infty}^{\infty}|X_n|^2.$$

## Lecture 3, Example 2: the rectangular pulse train

Pulses of height $A$ and width $\tau$, centred on $t = 0$ and repeating every $T_0$:
$$X_n = \frac{A}{T_0}\int_{-\tau/2}^{\tau/2}e^{-jn\omega_0t}\,dt = \frac{A}{T_0}\cdot\frac{2\sin(n\omega_0\tau/2)}{n\omega_0} = \frac{A\tau}{T_0}\,\mathrm{sinc}\Big(\frac{n\tau}{T_0}\Big),$$
with $\mathrm{sinc}\,x = \dfrac{\sin\pi x}{\pi x}$ (Lecture 3's definition) and $\omega_0 = 2\pi/T_0$.

- $X_0 = \dfrac{A\tau}{T_0}$: the average, or the **duty cycle** times $A$.
- The **envelope** $\dfrac{A\tau}{T_0}\mathrm{sinc}\big(\frac{\omega\tau}{2\pi}\big)$ has nulls at $\omega = \pm\dfrac{2\pi}{\tau}, \pm\dfrac{4\pi}{\tau}, \dots$ — set by the **pulse width** only.
- The **spacing** of the lines is $\omega_0 = 2\pi/T_0$ — set by the **period** only.

Narrow the pulse and the envelope widens. Lengthen the period and the lines crowd closer together (and get smaller). Try it:

@widget spectrum | l3

:::key From lines to a continuous spectrum
Scale by $T_0$: $T_0X_n = A\tau\,\mathrm{sinc}(n\tau/T_0)$ no longer depends on $T_0$ except through where the lines sit. As $T_0\to\infty$ the lines fill in the curve $A\tau\,\mathrm{sinc}$ — the Fourier transform of a **single** pulse. That is the next lesson.
:::

:::warn Two sinc functions
Lecture 3 uses $\mathrm{sinc}\,x = \frac{\sin\pi x}{\pi x}$; Lecture 4 uses $\mathrm{sinc}\,x = \frac{\sin x}{x}$. Both are standard. In an exam, write the sine form, e.g. $\dfrac{2A\sin(n\omega_0\tau/2)}{n\omega_0T_0}$, or say which sinc you mean.
:::
`,
    visual: { widget: 'spectrum', arg: 'l3', title: 'Pulse width sets the envelope, period sets the spacing', blurb: 'Change the pulse width and the period of a pulse train and watch its line spectrum. Switch to T₀·Xₙ to see the lines fill in the Fourier transform as the period grows.' },
    worked: String.raw`
:::example Lecture 3, Example 2 with numbers
A pulse train has $A = 1$, $\tau = 1$ and $T_0 = 4$. Find $X_0$ to $X_4$.
:::

:::solution
$\frac{A\tau}{T_0} = \frac14$, and $X_n = \frac14\,\mathrm{sinc}\frac n4 = \frac14\cdot\frac{\sin(n\pi/4)}{n\pi/4}$:

| $n$ | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| $X_n$ | 0.25 | 0.2251 | 0.1592 | 0.0750 | 0 |

$X_4 = 0$ because $\omega = 4\omega_0 = 2\pi$ is the first null, $2\pi/\tau$. Three lines on each side of $n = 0$ sit inside the main lobe.
:::

:::example From the trigonometric form
$x(t) = 2 + 4\cos 3\pi t + 6\sin 5\pi t$. Find $\omega_0$ and the non-zero $X_n$.
:::

:::solution
The frequencies $3\pi$ and $5\pi$ are both whole multiples of $\pi$, and $\pi$ is the largest such frequency, so $\omega_0 = \pi$ (period 2). The terms are harmonics 3 and 5.

$X_0 = 2$. From $4\cos 3\pi t = 2e^{j3\pi t} + 2e^{-j3\pi t}$: $X_{\pm3} = 2$. From $6\sin 5\pi t = \frac{6}{2j}\big(e^{j5\pi t} - e^{-j5\pi t}\big)$: $X_5 = -3j$, $X_{-5} = 3j$.

Check with Parseval: $P = 2^2 + 2(2^2) + 2(3^2) = 4 + 8 + 18 = 30$, and directly $4 + \frac{16}{2} + \frac{36}{2} = 30$. ✓
:::

:::example Reading a coefficient
A real periodic signal has $X_2 = 3e^{-j\pi/4}$. Write its second harmonic and give $X_{-2}$.
:::

:::solution
$X_{-2} = X_2^* = 3e^{j\pi/4}$. Together they make $2|X_2|\cos(2\omega_0t + \angle X_2) = 6\cos\big(2\omega_0t - \frac\pi4\big)$.
:::
`,
    quiz: [
      { q: 'How is $X_n$ related to $a_n$ and $b_n$ (for $n \\ge 1$)?', o: ['$X_n = a_n + jb_n$', '$X_n = \\dfrac{a_n - jb_n}{2}$', '$X_n = \\dfrac{a_n + b_n}{2}$', '$X_n = 2(a_n - jb_n)$'], a: 1, w: 'Expanding the cosine and sine into exponentials gives $X_n = (a_n - jb_n)/2$.' },
      { q: 'A pulse train has width 1 ms and period 5 ms. The period becomes 10 ms. The lines …', o: ['spread twice as far apart and double in height', 'come twice as close together and halve in height', 'stay where they are', 'change only in phase'], a: 1, w: 'Spacing $\\omega_0 = 2\\pi/T_0$ halves and the height $A\\tau/T_0$ halves; the envelope’s nulls (set by $\\tau$) stay put.' },
      { q: 'For a real signal, $|X_{-n}|$ equals …', o: ['$|X_n|$', '$-|X_n|$', '$0$', '$|X_n|^2$'], a: 0, w: '$X_{-n} = X_n^*$, which has the same magnitude.' },
      { q: 'Where is the first null of the envelope for pulses of width $\\tau$?', o: ['$\\omega = \\pi/\\tau$', '$\\omega = 2\\pi/\\tau$', '$\\omega = 2\\pi/T_0$', '$\\omega = \\tau$'], a: 1, w: '$\\mathrm{sinc}(\\omega\\tau/2\\pi)$ first vanishes when $\\omega\\tau/2\\pi = 1$.' },
      { q: '$|X_3| = 2$ for a real signal. The amplitude of its third harmonic is …', o: ['2', '4', '1', '8'], a: 1, w: 'The harmonic is $2|X_3|\\cos(\\dots)$, amplitude 4.' },
    ],
    exam: String.raw`
- **Find $\omega_0$ first** — the largest frequency of which every term is a whole multiple — then name each term's harmonic number.
- **Remember the pairs:** a real cosine of amplitude $A$ gives two lines of height $A/2$; a sine gives $\mp jA/2$.
- **Pulse trains:** quote $X_n = \frac{A\tau}{T_0}\mathrm{sinc}\frac{n\tau}{T_0}$ with your sinc definition, then the nulls ($2\pi/\tau$) and the spacing ($2\pi/T_0$).
`,
    practice: 'spectra',
  },
  {
    id: 'ftransform',
    part: 3,
    nav: 'Fourier transform',
    title: 'The Fourier transform',
    short: 'A non-repeating signal has a continuous spectrum X(ω). A rectangular pulse gives a sinc; narrow in time means wide in frequency; a delay only changes the phase.',
    source: 'Lecture 4 · Fourier transform; inverse transform; linearity, time shift, frequency shift; the rectangular pulse; Example 2 · Midsem Q1',
    minutes: 28,
    prereq: ['spectra'],
    plain: 'A signal that happens once — a pulse, a decaying exponential — has no period and so no harmonics. Its spectrum is **continuous**: the **Fourier transform** $X(\\omega)$ tells you how much of every frequency $\\omega$ it contains. Two rules of thumb carry you a long way: the value at $\\omega = 0$ is the **area** of the signal, and the **narrower** a pulse is in time, the **wider** its spectrum.',
    body: String.raw`
## From series to transform

Take a pulse train and let the period $T_0\to\infty$: only one pulse is left, the line spacing $\omega_0\to0$, and $T_0X_n$ becomes a continuous function of $\omega$. That function is the **Fourier transform**:
$$X(\omega) = \int_{-\infty}^{\infty} x(t)\,e^{-j\omega t}\,dt, \qquad x(t) = \frac{1}{2\pi}\int_{-\infty}^{\infty}X(\omega)\,e^{j\omega t}\,d\omega.$$
It exists for any signal with finite area under $|x(t)|$ (and finitely many jumps). $X(\omega)$ is complex in general: $|X(\omega)|$ is the **magnitude spectrum**, $\angle X(\omega)$ the **phase spectrum**.

## The rectangular pulse

$x(t) = A$ for $|t| \le \tau/2$, zero elsewhere:
$$X(\omega) = A\int_{-\tau/2}^{\tau/2}e^{-j\omega t}\,dt = A\,\frac{e^{-j\omega\tau/2} - e^{j\omega\tau/2}}{-j\omega} = \frac{2A\sin(\omega\tau/2)}{\omega} = A\tau\,\mathrm{sinc}\frac{\omega\tau}{2},$$
with Lecture 4's $\mathrm{sinc}\,x = \frac{\sin x}{x}$. The peak $X(0) = A\tau$ is the area of the pulse, and the first nulls are at $\omega = \pm\frac{2\pi}{\tau}$. Halve the width and the spectrum doubles in width: **time and bandwidth trade off**.

## Pairs to know

| $x(t)$ | $X(\omega)$ |
|---|---|
| $A$ for $\lvert t\rvert\le\tau/2$ | $A\tau\,\mathrm{sinc}(\omega\tau/2) = \dfrac{2A\sin(\omega\tau/2)}{\omega}$ |
| $e^{-at}u(t)$, $a > 0$ | $\dfrac{1}{a + j\omega}$ |
| $e^{-a\lvert t\rvert}$, $a > 0$ | $\dfrac{2a}{a^2 + \omega^2}$ |
| $\delta(t)$ | $1$ |

## Properties (Lecture 4)

| property | time | frequency |
|---|---|---|
| linearity | $a\,x_1 + b\,x_2$ | $a\,X_1 + b\,X_2$ |
| time shift | $x(t - t_0)$ | $e^{-j\omega t_0}X(\omega)$ |
| frequency shift | $e^{j\omega_0t}x(t)$ | $X(\omega - \omega_0)$ |

A delay multiplies by $e^{-j\omega t_0}$, whose magnitude is 1: **the magnitude spectrum does not change**, only the phase (by $-\omega t_0$, a straight line). Multiplying by $e^{j\omega_0t}$ slides the whole spectrum to $\omega_0$ — the idea behind radio modulation.

@widget ft | l4

:::warn Lecture 4, Example 2 — the last line is wrong
For $f(t) = 3$ on $[-2, 2]$ the slide reaches $X(\omega) = \frac{6\sin 2\omega}{\omega}$ correctly, then writes "$\frac{3}{\omega^2}\mathrm{sinc}(2\omega)$". The right form is
$$X(\omega) = \frac{6\sin 2\omega}{\omega} = 12\cdot\frac{\sin 2\omega}{2\omega} = 12\,\mathrm{sinc}(2\omega).$$
Check: the pulse has area $3 \times 4 = 12$, and $X(0)$ must equal it.
:::
`,
    visual: { widget: 'ft', arg: 'l4', title: 'A pulse in time, a sinc in frequency', blurb: 'Change the width, delay and modulation of a pulse or an exponential and watch |X(ω)| and the phase. X(0) is always the area; a delay never changes the magnitude.' },
    worked: String.raw`
:::example Lecture 4, Example 2
Sketch $f(t) = 3$ for $-2 \le t \le 2$ (zero elsewhere) and find its Fourier transform.
:::

:::solution
A rectangle of height 3 from $t = -2$ to $t = 2$ ($\tau = 4$).
$$F(\omega) = \int_{-2}^{2}3e^{-j\omega t}\,dt = 3\Big[\frac{e^{-j\omega t}}{-j\omega}\Big]_{-2}^{2} = \frac{3\big(e^{j2\omega} - e^{-j2\omega}\big)}{j\omega} = \frac{3\cdot2j\sin2\omega}{j\omega} = \frac{6\sin 2\omega}{\omega}.$$
In sinc form, $F(\omega) = 12\,\mathrm{sinc}(2\omega)$ with $\mathrm{sinc}\,x = \frac{\sin x}{x}$. $F(0) = 12$ (the area); the first nulls are at $\omega = \pm\frac\pi2$.
:::

:::example Midsem paper, Q1
Sketch $f(x) = e^{-ax}$ for $x \ge 0$ and $e^{ax}$ for $x < 0$ ($a > 0$), and find its Fourier transform.
:::

:::solution
This is $e^{-a|x|}$: a symmetric peak of height 1 at $x = 0$, decaying to both sides. Split the integral at 0:
$$F(\omega) = \int_{-\infty}^{0}e^{ax}e^{-j\omega x}\,dx + \int_0^{\infty}e^{-ax}e^{-j\omega x}\,dx = \frac{1}{a - j\omega} + \frac{1}{a + j\omega} = \frac{2a}{a^2 + \omega^2}.$$
It is real and even (because $f$ is real and even), with $F(0) = \frac2a$ — the area under $e^{-a|x|}$.
:::

@widget ft | mid

:::example A delay changes only the phase
$x(t) = 10e^{-3t}u(t)$ is delayed by 1 s. Find the magnitude of the transform of the delayed signal at $\omega = 4$ rad/s.
:::

:::solution
$X(\omega) = \frac{10}{3 + j\omega}$; the delayed signal has $e^{-j\omega}X(\omega)$, with the same magnitude. At $\omega = 4$: $\frac{10}{\sqrt{3^2 + 4^2}} = \frac{10}{5} = 2$.
:::
`,
    quiz: [
      { q: '$x(t) = 5$ for $-3 \\le t \\le 3$. With $\\mathrm{sinc}\\,x = \\sin x/x$, $X(\\omega) = $', o: ['$30\\,\\mathrm{sinc}(3\\omega)$', '$15\\,\\mathrm{sinc}(3\\omega)$', '$30\\,\\mathrm{sinc}(6\\omega)$', '$\\frac{5}{\\omega}\\sin 3\\omega$'], a: 0, w: '$A\\tau\\,\\mathrm{sinc}(\\omega\\tau/2)$ with $A = 5$, $\\tau = 6$.' },
      { q: 'A 6 V pulse lasting 4 ms is replaced by a 6 V pulse lasting 2 ms. The magnitude spectrum …', o: ['halves in height and doubles in width', 'doubles in height and halves in width', 'is unchanged', 'shifts to higher frequency'], a: 0, w: 'The peak (area) halves and the first null moves from $2\\pi/\\tau$ to twice that.' },
      { q: '$x(t) \\leftrightarrow X(\\omega)$. The transform of $e^{j5t}x(t - 2)$ is …', o: ['$e^{-j2\\omega}X(\\omega - 5)$', '$e^{-j2(\\omega - 5)}X(\\omega - 5)$', '$e^{j5\\omega}X(\\omega - 2)$', '$e^{-j2\\omega}X(\\omega + 5)$'], a: 1, w: 'Delay first: $e^{-j2\\omega}X(\\omega)$. Then the frequency shift replaces every $\\omega$ by $\\omega - 5$.' },
      { q: 'What is $X(0)$ for any signal?', o: ['its peak value', 'its energy', 'the area under $x(t)$', 'zero'], a: 2, w: '$X(0) = \\int x(t)\\,dt$.' },
      { q: 'Delaying a signal by $t_0$ changes its magnitude spectrum by …', o: ['a factor $e^{-t_0}$', 'nothing', 'a factor $t_0$', 'a shift of $t_0$'], a: 1, w: 'It multiplies by $e^{-j\\omega t_0}$, which has magnitude 1.' },
    ],
    exam: String.raw`
- **Integrate over where the signal is non-zero** and simplify with $e^{j\theta} - e^{-j\theta} = 2j\sin\theta$.
- **Check $X(0)$ = area** before moving on; it catches most algebra slips (including the one on Lecture 4's slide 15).
- **State your sinc**, or leave the answer as $\frac{2A\sin(\omega\tau/2)}{\omega}$.
- **"Sketch the signal"** — draw it with heights and times marked; that part has its own marks.
`,
    practice: 'ft',
  },
];
