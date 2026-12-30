import type { Lesson } from '../../../kit/types';

export const PART5: Lesson[] = [
  {
    id: 'ztransform',
    part: 5,
    nav: 'z-transform',
    title: 'The z-transform and its region of convergence',
    short: 'X(z) = Σx[n]z^{−n}. A geometric series gives aⁿu[n] ↔ z/(z − a) for |z| > |a|; the ROC is a ring bounded by poles, and the unit circle plays the role of the jω axis.',
    source: 'Lecture 6 and Lecture 13 · Definition; ROC; Examples 1–3; properties of the ROC; finite sequences; properties · Lecture 6 · Examples 1 and 2 · Past paper A · Q3(a)',
    minutes: 30,
    prereq: ['laplace', 'difference'],
    plain: 'The **z-transform** does for sequences what the Laplace transform does for continuous signals. It turns $x[n]$ into a function $X(z)$ in which a one-step delay is just multiplication by $z^{-1}$. As with Laplace, the formula alone is not enough: the **ROC** — here a ring centred on the origin — tells you which sequence the formula belongs to.',
    body: String.raw`
## Definition

$$X(z) = \sum_{n=-\infty}^{\infty}x[n]\,z^{-n}, \qquad z = re^{j\Omega}.$$
On the **unit circle** ($r = 1$) it becomes the discrete-time Fourier transform. The unit circle plays the part that the $j\omega$ axis played for Laplace.

Most z-transforms come from one fact, the geometric series:
$$\sum_{n=0}^{\infty}w^n = \frac{1}{1 - w}, \quad\text{valid only for } |w| < 1.$$

## Lecture 13's examples

:::example Example 1: $x[n] = a^nu[n]$
$$X(z) = \sum_{n=0}^{\infty}\big(az^{-1}\big)^n = \frac{1}{1 - az^{-1}} = \frac{z}{z - a}, \qquad |az^{-1}| < 1 \iff |z| > |a|.$$
A right-sided sequence: the ROC is **outside** the circle through the pole.
:::

:::example Example 2: $x[n] = -a^nu[-n-1]$
$$X(z) = -\sum_{n=-\infty}^{-1}a^nz^{-n} = -\sum_{m=1}^{\infty}\big(a^{-1}z\big)^m = 1 - \frac{1}{1 - a^{-1}z} = \frac{z}{z - a}, \qquad |z| < |a|.$$
**The same expression**, the opposite ROC — **inside** the circle.
:::

:::example Example 3: $x[n] = 7\big(\tfrac13\big)^nu[n] - 6\big(\tfrac12\big)^nu[n]$
$$X(z) = \frac{7}{1 - \frac13z^{-1}} - \frac{6}{1 - \frac12z^{-1}} = \frac{1 - \frac32z^{-1}}{\big(1 - \frac13z^{-1}\big)\big(1 - \frac12z^{-1}\big)} = \frac{z\big(z - \frac32\big)}{\big(z - \frac13\big)\big(z - \frac12\big)}, \qquad |z| > \tfrac12.$$
Both terms are right-sided, so the ROC is outside the outermost pole.
:::

## Properties of the ROC

1. It is a **ring** (annulus) centred on the origin, because convergence depends only on $|z|$.
2. It contains **no poles**.
3. A **finite-length** sequence converges everywhere except possibly $z = 0$ (if it has samples at $n > 0$) and $z = \infty$ (if it has samples at $n < 0$).
4. **Right-sided** → outside the outermost pole, $|z| > r_{\max}$ (and including $\infty$ if causal).
5. **Left-sided** → inside the innermost pole, $|z| < r_{\min}$.
6. **Two-sided** → a ring between two poles, or nothing.
7. The Fourier transform exists exactly when the ROC contains the unit circle.

Flip the terms below between $u[n]$ and $u[-n-1]$ and watch the ring.

@widget zplane | ex3

## Table and properties

| $x[n]$ | $X(z)$ | ROC |
|---|---|---|
| $\delta[n]$ | $1$ | all $z$ |
| $\delta[n - m]$ | $z^{-m}$ | all $z$ except $0$ (if $m > 0$) or $\infty$ (if $m < 0$) |
| $u[n]$ | $\dfrac{z}{z - 1}$ | $\lvert z\rvert > 1$ |
| $a^nu[n]$ | $\dfrac{z}{z - a}$ | $\lvert z\rvert > \lvert a\rvert$ |
| $-a^nu[-n-1]$ | $\dfrac{z}{z - a}$ | $\lvert z\rvert < \lvert a\rvert$ |
| $n\,a^nu[n]$ | $\dfrac{az}{(z - a)^2}$ | $\lvert z\rvert > \lvert a\rvert$ |
| $\cos(\Omega_0n)\,u[n]$ | $\dfrac{z(z - \cos\Omega_0)}{z^2 - 2z\cos\Omega_0 + 1}$ | $\lvert z\rvert > 1$ |

| property | $x[n]$ | $X(z)$ |
|---|---|---|
| linearity | $a\,x_1 + b\,x_2$ | $a\,X_1 + b\,X_2$ |
| time shift | $x[n - n_0]$ | $z^{-n_0}X(z)$ |
| scaling in $z$ | $a^nx[n]$ | $X(z/a)$, ROC $\lvert a\rvert R$ |
| time reversal | $x[-n]$ | $X(1/z)$ |
| convolution | $x_1 * x_2$ | $X_1X_2$ |
| differentiation in $z$ | $n\,x[n]$ | $-z\dfrac{dX}{dz}$ |

:::warn Slips in Lecture 6
Slides 11–13 pair $a^nu[-n]$ with $\frac{z}{z-a}$, but the sum there runs the wrong way; the pair is $-a^nu[-n-1] \leftrightarrow \frac{z}{z-a}$ (and $a^nu[-n] \leftrightarrow \frac{-a}{z-a}$). Slide 23 gives $u[n]$ the ROC $|z| > 0$; it is $|z| > 1$, because the pole is at $z = 1$. Slides 10 and 14 write $|z| > a$; the condition is on the magnitude, $|z| > |a|$.
:::
`,
    visual: { widget: 'zplane', arg: 'ex3', title: 'Rings in the z-plane', blurb: 'The z-transform examples of Lectures 6 and 13. Click a term to switch it between u[n] and u[−n−1] and watch the ring of convergence, the poles and the sequence respond.' },
    worked: String.raw`
:::example Past paper A, Q3(a)
The signals are sampled every $T$ seconds. Find the z-transform of the samples of (i) $f(t) = e^{-at}$, (ii) $f(t) = t$, (iii) $f(t) = \cos t$ (taking $k \ge 0$).
:::

:::solution (i) The sampled exponential
$f[k] = e^{-akT} = \big(e^{-aT}\big)^k$: a geometric sequence with ratio $e^{-aT}$.
$$F(z) = \sum_{k=0}^{\infty}\big(e^{-aT}z^{-1}\big)^k = \frac{1}{1 - e^{-aT}z^{-1}} = \frac{z}{z - e^{-aT}}, \qquad |z| > e^{-aT}.$$
:::

:::solution (ii) The sampled ramp
$f[k] = kT$. Start from $\sum_{k\ge0}z^{-k} = \frac{z}{z-1}$ and use $k\,x[k] \leftrightarrow -z\frac{dX}{dz}$:
$$\sum_{k=0}^{\infty}kz^{-k} = -z\frac{d}{dz}\Big(\frac{z}{z - 1}\Big) = -z\cdot\frac{-1}{(z - 1)^2} = \frac{z}{(z - 1)^2}, \quad\text{so}\quad F(z) = \frac{Tz}{(z - 1)^2}, \qquad |z| > 1.$$
:::

:::solution (iii) The sampled cosine
$\cos kT = \tfrac12\big(e^{jkT} + e^{-jkT}\big)$, two geometric sequences:
$$F(z) = \frac12\Big(\frac{z}{z - e^{jT}} + \frac{z}{z - e^{-jT}}\Big) = \frac{z\,(z - \cos T)}{z^2 - 2z\cos T + 1}, \qquad |z| > 1.$$
:::

:::example Lecture 6, Examples 1
Find the z-transform and ROC of (1)(i) $-a^nu[-n-1]$; (ii) $a^{-n}u[-n-1]$; (2) the finite sequence $\{5, 3, -2, 0, 4, -3\}$ with the first sample at $n = -2$.
:::

:::solution
**(i)** Example 2 above: $\frac{z}{z - a}$, $|z| < |a|$.

**(ii)** $\sum_{n=-\infty}^{-1}a^{-n}z^{-n} = \sum_{m=1}^{\infty}(az)^m = \frac{az}{1 - az}$, valid for $|az| < 1$, i.e. $|z| < \frac{1}{|a|}$.

**(2)** $x[-2] = 5$, $x[-1] = 3$, $x[0] = -2$, $x[1] = 0$, $x[2] = 4$, $x[3] = -3$, so
$$X(z) = 5z^2 + 3z - 2 + 4z^{-2} - 3z^{-3}, \qquad 0 < |z| < \infty.$$
Positive powers of $z$ exclude $z = \infty$; negative powers exclude $z = 0$. (If the same six samples started at $n = 0$, $X(z) = 5 + 3z^{-1} - 2z^{-2} + 4z^{-4} - 3z^{-5}$ with ROC $|z| > 0$.)
:::

:::example Lecture 6, Examples 2
Find $X(z)$ for (i) $\big(\tfrac12\big)^nu[n] + \big(\tfrac13\big)^nu[n]$; (ii) $\big(\tfrac13\big)^nu[n] + \big(\tfrac12\big)^nu[-n-1]$; (iii) $\big(\tfrac12\big)^nu[n] + \big(\tfrac13\big)^nu[-n-1]$. (The slide asks for the "inverse" transform, but these are sequences, so the task is to find $X(z)$.)
:::

:::solution
**(i)** $\frac{z}{z - \frac12} + \frac{z}{z - \frac13}$, ROC $|z| > \frac12$ (outside both poles).

**(ii)** $\frac{z}{z - \frac13} - \frac{z}{z - \frac12} = \frac{-\frac16z}{\big(z - \frac13\big)\big(z - \frac12\big)}$, ROC $\frac13 < |z| < \frac12$ — a ring.

**(iii)** The right-sided term needs $|z| > \frac12$ and the left-sided term $|z| < \frac13$. They do not overlap: **no ROC, so no z-transform**.
:::

@widget zplane | e2iii
`,
    quiz: [
      { q: '$\\mathcal{Z}\\{(0.8)^nu[n]\\}$ is …', o: ['$\\dfrac{z}{z - 0.8}$, $|z| > 0.8$', '$\\dfrac{z}{z - 0.8}$, $|z| < 0.8$', '$\\dfrac{1}{z - 0.8}$, $|z| > 0.8$', '$\\dfrac{0.8}{z - 1}$'], a: 0, w: 'Geometric series with ratio $0.8z^{-1}$; right-sided, so outside the pole.' },
      { q: 'What is the ROC of $x[n] = \\{1, 0, -2, 4\\}$ with $-2$ at $n = 0$?', o: ['all $z$', '$|z| > 0$', '$0 < |z| < \\infty$', '$|z| > 1$'], a: 2, w: 'Samples at $n = -2$ and $n = 1$ give $z^2$ and $z^{-1}$ terms, so both $0$ and $\\infty$ are excluded.' },
      { q: 'Which sequence has no z-transform?', o: ['$(\\tfrac12)^nu[n] + (\\tfrac13)^nu[n]$', '$(\\tfrac13)^nu[n] + (\\tfrac12)^nu[-n-1]$', '$(\\tfrac12)^nu[n] + (\\tfrac13)^nu[-n-1]$', '$2^nu[n]$'], a: 2, w: '$|z| > \\tfrac12$ and $|z| < \\tfrac13$ cannot both hold.' },
      { q: 'If $x[n] \\leftrightarrow X(z)$, then $x[n - 3] \\leftrightarrow$ …', o: ['$z^3X(z)$', '$z^{-3}X(z)$', '$X(z - 3)$', '$X(z/3)$'], a: 1, w: 'Each sample of delay multiplies by $z^{-1}$.' },
      { q: 'The Fourier transform of $x[n]$ exists when the ROC …', o: ['contains $z = 0$', 'contains the unit circle', 'is outside the outermost pole', 'contains the $j\\omega$ axis'], a: 1, w: 'On $|z| = 1$ the z-transform is the DTFT.' },
    ],
    exam: String.raw`
- **Write the sum, then the geometric series** with its condition $|w| < 1$ — that condition **is** the ROC.
- **Use $|a|$, not $a$**, in every ROC.
- **Finite sequences:** write $X(z)$ term by term and state which of $z = 0$ and $z = \infty$ are excluded.
- **Two terms, opposite sides:** check the overlap before combining; "no ROC, so no z-transform" is a complete answer.
`,
    practice: 'ztrans',
  },
  {
    id: 'zinverse',
    part: 5,
    nav: 'Inverse z & systems',
    title: 'The inverse z-transform and LTI systems in the z-domain',
    short: 'Expand X(z)/z in partial fractions, then let the ROC decide each term. Short polynomials can be read off directly. A difference equation becomes H(z) = Y(z)/X(z).',
    source: 'Lecture 13 · Inverse z-transform (partial fractions, power series); differentiation property; LTI systems from LCCDEs; unilateral z-transform · Lecture 6 · inverse examples',
    minutes: 28,
    prereq: ['ztransform'],
    plain: 'Going back from $X(z)$ to $x[n]$ works like Laplace: split it into simple pieces, then use the ROC to decide whether each piece is a right-sided or a left-sided sequence. One trick makes the pieces match the table — expand $X(z)/z$, not $X(z)$. And because a delay is just $z^{-1}$, a difference equation turns into ordinary algebra: the system function $H(z) = Y(z)/X(z)$.',
    body: String.raw`
## Partial fractions on $X(z)/z$

The table pair $a^nu[n] \leftrightarrow \frac{z}{z - a}$ has a $z$ on top. So:

1. Divide by $z$ and expand $\frac{X(z)}{z}$ in partial fractions (cover-up for distinct poles).
2. Multiply back by $z$: $X(z) = \sum_k \frac{A_kz}{z - p_k}$ (plus a constant if $\frac{X}{z}$ had a pole at $z = 0$, which becomes $A_0\delta[n]$).
3. For each pole: ROC **outside** $|p_k|$ → $A_kp_k^nu[n]$; ROC **inside** → $-A_kp_k^nu[-n-1]$.

The same thing in the notation of Lecture 13 is $\frac{A}{1 - pz^{-1}}$ in place of $\frac{Az}{z - p}$.

:::example Lecture 13, Example 1
$X(z) = \dfrac{3 - \frac56z^{-1}}{\big(1 - \frac14z^{-1}\big)\big(1 - \frac13z^{-1}\big)}$, $|z| > \frac13$.

The expansion is $X(z) = \dfrac{1}{1 - \frac14z^{-1}} + \dfrac{2}{1 - \frac13z^{-1}}$ (check: $1\big(1 - \frac13z^{-1}\big) + 2\big(1 - \frac14z^{-1}\big) = 3 - \frac56z^{-1}$ ✓). The ROC is outside both poles, so
$$x[n] = \big(\tfrac14\big)^nu[n] + 2\big(\tfrac13\big)^nu[n].$$
:::

:::example Lecture 13, Example 2: same $X(z)$, ROC $\frac14 < |z| < \frac13$
The pole at $\frac14$ is inside the ROC's inner edge → right-sided; the pole at $\frac13$ is outside the ring → left-sided:
$$x[n] = \big(\tfrac14\big)^nu[n] - 2\big(\tfrac13\big)^nu[-n-1].$$
:::

@widget zpfe | l13

## Reading off a polynomial

If $X(z)$ is a finite sum of powers of $z$, the definition $\sum x[n]z^{-n}$ lets you read the samples directly (Lecture 13, Example 3):
$$X(z) = 4z^2 + 2 + 3z^{-1} \quad\Longrightarrow\quad x[n] = 4\delta[n + 2] + 2\delta[n] + 3\delta[n - 1].$$
For a right-sided rational $X(z)$, long division in powers of $z^{-1}$ gives the first few samples one after another — a good check on a partial-fraction answer.

## The differentiation property

$n\,x[n] \leftrightarrow -z\frac{dX}{dz}$ produces pairs with repeated poles (Lecture 13):
$$\frac{az^{-1}}{\big(1 - az^{-1}\big)^2} \;\leftrightarrow\; n\,a^nu[n], \qquad |z| > |a|.$$

## Difference equations become algebra

Take the z-transform of every term, using $x[n - k] \leftrightarrow z^{-k}X(z)$. Lecture 13's example:
$$y[n] - \tfrac12y[n-1] = x[n] + \tfrac13x[n-1] \;\Longrightarrow\; Y(z)\big(1 - \tfrac12z^{-1}\big) = X(z)\big(1 + \tfrac13z^{-1}\big),$$
$$H(z) = \frac{Y(z)}{X(z)} = \frac{1 + \frac13z^{-1}}{1 - \frac12z^{-1}}.$$
The equation alone does not fix the ROC. With $|z| > \tfrac12$ the system is **causal**:
$$h[n] = \big(\tfrac12\big)^nu[n] + \tfrac13\big(\tfrac12\big)^{n-1}u[n-1];$$
with $|z| < \tfrac12$ it is **anti-causal**:
$$h[n] = -\big(\tfrac12\big)^nu[-n-1] - \tfrac13\big(\tfrac12\big)^{n-1}u[-n].$$
(Lecture 13, slide 49 drops the first minus sign; only the version with both minus signs satisfies the equation.) A causal system is stable when every pole lies **inside** the unit circle — here $\tfrac12$, so the causal one is stable.

## The unilateral z-transform

$\mathcal{X}(z) = \sum_{n=0}^{\infty}x[n]z^{-n}$ ignores samples before $n = 0$, which is what you need for difference equations with initial conditions. For a sequence that starts before $n = 0$ the two transforms differ — Lecture 13's example $x[n] = a^{n+1}u[n+1]$ has $x[-1] = 1$:
$$\text{bilateral: } \frac{z}{1 - az^{-1}}, \qquad \text{unilateral: } \sum_{n=0}^{\infty}a^{n+1}z^{-n} = \frac{a}{1 - az^{-1}}, \qquad |z| > |a|.$$
`,
    visual: { widget: 'zpfe', arg: 'l13', title: 'One X(z), several sequences', blurb: 'Each example from Lectures 6 and 13, expanded in partial fractions. Pick the ROC and the sequence is rebuilt, with its first samples listed and the reason each term is right- or left-sided.' },
    worked: String.raw`
:::example Lecture 6: $X(z) = \dfrac{z}{z^2 - 5z + 6}$ (causal)
:::

:::solution
$z^2 - 5z + 6 = (z - 2)(z - 3)$. Expand $\frac{X(z)}{z} = \frac{1}{(z - 2)(z - 3)}$: cover-up gives $\frac{1}{2 - 3} = -1$ at $z = 2$ and $\frac{1}{3 - 2} = 1$ at $z = 3$. So
$$X(z) = -\frac{z}{z - 2} + \frac{z}{z - 3}, \qquad x[k] = \big(3^k - 2^k\big)u[k].$$
Check: $x[0] = 0$, $x[1] = 1$, $x[2] = 5$ — and long division of $\frac{z}{z^2 - 5z + 6} = z^{-1} + 5z^{-2} + \cdots$ agrees.
:::

:::example Three ROCs for one X(z) (Lecture 13)
$X(z) = \dfrac{1}{\big(1 - \frac13z^{-1}\big)\big(1 - 2z^{-1}\big)}$. Find $x[n]$ when it has a Fourier transform.
:::

:::solution
$X(z) = \frac{z^2}{(z - \frac13)(z - 2)}$, so $\frac{X(z)}{z} = \frac{z}{(z - \frac13)(z - 2)}$. Cover-up: at $z = \frac13$, $\frac{1/3}{1/3 - 2} = -\frac15$; at $z = 2$, $\frac{2}{2 - 1/3} = \frac65$.
$$X(z) = -\frac15\cdot\frac{z}{z - \frac13} + \frac65\cdot\frac{z}{z - 2}.$$
A Fourier transform needs the unit circle in the ROC, so the ROC is the ring $\frac13 < |z| < 2$: the pole at $\frac13$ gives a right-sided term and the pole at 2 a left-sided one.
$$x[n] = -\tfrac15\big(\tfrac13\big)^nu[n] - \tfrac65\,2^nu[-n-1].$$
:::

@widget zpfe | roc3

:::example A system function and its impulse response
For $y[n] - \tfrac12y[n-1] = x[n] + \tfrac13x[n-1]$ (causal), find $h[0]$, $h[1]$ and $h[2]$ two ways.
:::

:::solution
From the formula: $h[0] = 1$, $h[1] = \frac12 + \frac13 = \frac56$, $h[2] = \frac14 + \frac13\cdot\frac12 = \frac5{12}$.

By recursion with $x = \delta$: $h[0] = 1$; $h[1] = \frac12(1) + \frac13 = \frac56$; $h[2] = \frac12\cdot\frac56 = \frac5{12}$. ✓
:::
`,
    quiz: [
      { q: 'Why expand $X(z)/z$ rather than $X(z)$?', o: ['It is always proper', 'So each term becomes $\\dfrac{Az}{z - p}$, which matches the table', 'Because the ROC is a ring', 'To remove the zeros'], a: 1, w: 'Multiplying back by $z$ turns $\\frac{A}{z - p}$ into $\\frac{Az}{z - p} \\leftrightarrow Ap^nu[n]$.' },
      { q: '$X(z) = \\dfrac{z}{z - 0.5}$, $|z| < 0.5$. Then $x[n] = $', o: ['$(0.5)^nu[n]$', '$-(0.5)^nu[-n-1]$', '$(0.5)^nu[-n]$', '$-(0.5)^nu[n]$'], a: 1, w: 'The ROC is inside the pole, so the sequence is left-sided.' },
      { q: '$X(z) = 2z + 5 - z^{-2}$. What is $x[-1]$?', o: ['2', '5', '−1', '0'], a: 0, w: 'The coefficient of $z^{-n}$ is $x[n]$; $z^{1} = z^{-(-1)}$, so $x[-1] = 2$.' },
      { q: 'A causal system has $H(z) = \\dfrac{1}{1 - 1.5z^{-1}}$. It is …', o: ['stable', 'unstable', 'not causal', 'FIR'], a: 1, w: 'The pole at 1.5 is outside the unit circle; $h[n] = (1.5)^nu[n]$ grows without limit.' },
      { q: 'For $y[n] - \\tfrac12y[n-1] = x[n] + 2x[n-1]$, $H(z) = $', o: ['$\\dfrac{1 + 2z^{-1}}{1 - \\frac12z^{-1}}$', '$\\dfrac{1 - \\frac12z^{-1}}{1 + 2z^{-1}}$', '$\\dfrac{1 + 2z}{1 - \\frac12z}$', '$1 + 2z^{-1} - \\tfrac12z^{-1}$'], a: 0, w: 'Output terms go to the denominator, input terms to the numerator.' },
    ],
    exam: String.raw`
- **Say "expand $X(z)/z$"** and show the cover-up for each pole.
- **Draw or state the ROC rule for each pole** before writing the answer; for a ring, the inner pole is right-sided and the outer pole left-sided.
- **Check two or three samples** by long division or by the recursion.
- **System questions:** $H(z) = Y/X$ from the difference equation; causal and stable means all poles inside the unit circle with ROC outside the outermost pole.
`,
    practice: 'izt',
  },
];
