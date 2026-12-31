import type { Lesson } from '../../../kit/types';

export const PART4: Lesson[] = [
  {
    id: 'laplace',
    part: 4,
    nav: 'Laplace transform',
    title: 'The Laplace transform and its region of convergence',
    short: 'X(s) = ∫x(t)e^{−st}dt. The same formula can belong to a right-sided or a left-sided signal, so every answer needs its ROC: a half-plane or strip bounded by poles.',
    source: 'Lecture 5 and Lecture 12 · Definition; s-plane; Examples 1–3; properties of the ROC; pole-zero plots; table of pairs · Lecture 5 · Examples 1 · Past paper B · Q3(a)',
    minutes: 30,
    prereq: ['ftransform'],
    plain: 'The Fourier transform fails for signals that grow, like $e^{2t}u(t)$. The Laplace transform fixes that by first multiplying by a decaying exponential $e^{-\\sigma t}$, so it works for far more signals. The catch: two different signals can give exactly the same formula $X(s)$. What tells them apart is the **region of convergence** (ROC) — the set of $s$ for which the integral converges. An answer without its ROC is incomplete.',
    body: String.raw`
## Definition

$$X(s) = \int_{-\infty}^{\infty}x(t)\,e^{-st}\,dt, \qquad s = \sigma + j\omega.$$
This is the **bilateral** (two-sided) transform used in Lectures 5 and 12. Writing $e^{-st} = e^{-\sigma t}e^{-j\omega t}$ shows that $X(s)$ is the Fourier transform of $x(t)e^{-\sigma t}$. On the $j\omega$ axis ($\sigma = 0$) it **is** the Fourier transform: $X(j\omega) = X(\omega)$ — when the ROC includes that axis.

## Three examples from Lecture 12

:::example Example 1: $x(t) = e^{-at}u(t)$
$$X(s) = \int_0^\infty e^{-(s+a)t}\,dt = \frac{1}{s+a}, \quad\text{provided } \mathrm{Re}\{s\} > -a.$$
For $\mathrm{Re}\{s\} \le -a$ the integrand does not die away and the integral diverges.
:::

:::example Example 2: $x(t) = -e^{-at}u(-t)$
$$X(s) = -\int_{-\infty}^{0}e^{-(s+a)t}\,dt = \frac{1}{s+a}, \quad\text{provided } \mathrm{Re}\{s\} < -a.$$
**The same expression** as Example 1 — but the opposite ROC. The expression alone does not identify the signal.
:::

:::example Example 3: $x(t) = 3e^{-2t}u(t) - 2e^{-t}u(t)$
$$X(s) = \frac{3}{s+2} - \frac{2}{s+1} = \frac{3(s+1) - 2(s+2)}{(s+1)(s+2)} = \frac{s - 1}{(s+1)(s+2)}.$$
The first term needs $\mathrm{Re}\{s\} > -2$, the second $\mathrm{Re}\{s\} > -1$; both hold when $\mathrm{Re}\{s\} > -1$. **The ROC of a sum is the overlap of the ROCs.**
:::

## Poles, zeros and the pole-zero plot

When $X(s) = N(s)/D(s)$ is a ratio of polynomials, the roots of $N$ are **zeros** (marked ○) and the roots of $D$ are **poles** (marked ×). Example 3 has a zero at $s = 1$ and poles at $s = -1, -2$. The ROC is drawn as a shaded region of the $s$-plane.

## Properties of the ROC

1. It is a **vertical strip** (or half-plane), because convergence depends only on $\sigma = \mathrm{Re}\{s\}$.
2. It contains **no poles** — $X(s)$ is infinite there.
3. A **finite-duration** signal (with finite area) has the **whole** $s$-plane as its ROC.
4. A **right-sided** signal has the ROC to the **right of the rightmost pole**: $\mathrm{Re}\{s\} > \sigma_{\max}$.
5. A **left-sided** signal has the ROC to the **left of the leftmost pole**.
6. A **two-sided** signal has a **strip** between two poles — or no ROC at all.
7. The Fourier transform exists exactly when the ROC contains the $j\omega$ axis.

Flip any term below between right-sided and left-sided and watch its half-plane swap sides; when the halves stop overlapping there is no ROC and no transform.

@widget splane | ex3

## Table of pairs

| $x(t)$ | $X(s)$ | ROC |
|---|---|---|
| $\delta(t)$ | $1$ | all $s$ |
| $u(t)$ | $\dfrac1s$ | $\mathrm{Re}\{s\} > 0$ |
| $-u(-t)$ | $\dfrac1s$ | $\mathrm{Re}\{s\} < 0$ |
| $t^k u(t)$ | $\dfrac{k!}{s^{k+1}}$ | $\mathrm{Re}\{s\} > 0$ |
| $e^{-at}u(t)$ | $\dfrac{1}{s+a}$ | $\mathrm{Re}\{s\} > -a$ |
| $-e^{-at}u(-t)$ | $\dfrac{1}{s+a}$ | $\mathrm{Re}\{s\} < -a$ |
| $\cos\omega_0t\,u(t)$ | $\dfrac{s}{s^2 + \omega_0^2}$ | $\mathrm{Re}\{s\} > 0$ |
| $\sin\omega_0t\,u(t)$ | $\dfrac{\omega_0}{s^2 + \omega_0^2}$ | $\mathrm{Re}\{s\} > 0$ |
| $e^{-at}\cos\omega_0t\,u(t)$ | $\dfrac{s + a}{(s + a)^2 + \omega_0^2}$ | $\mathrm{Re}\{s\} > -a$ |
| $e^{-at}\sin\omega_0t\,u(t)$ | $\dfrac{\omega_0}{(s + a)^2 + \omega_0^2}$ | $\mathrm{Re}\{s\} > -a$ |

:::warn Slips in the printed tables
Lecture 5, slide 7 gives the ROC of $e^{-at}u(t)$ as $\mathrm{Re}\{s\} > a$, and Table 9.2 (Lecture 12, entry 6) has the same slip — the pole is at $-a$, so it is $\mathrm{Re}\{s\} > -a$. Lecture 5, slide 14 drops the minus sign in $-e^{-at}u(-t) \leftrightarrow \frac{1}{s+a}$.
:::

:::note Signals with no Laplace transform
A constant $x(t) = a$ for **all** $t$ has none: its right half needs $\mathrm{Re}\{s\} > 0$ and its left half needs $\mathrm{Re}\{s\} < 0$, and the two never overlap. The same goes for $e^{at}$ for all $t$. If a question clearly means the signal switched on at $t = 0$, it means $a\,u(t) \leftrightarrow \frac as$ — say which you are doing.
:::
`,
    visual: { widget: 'splane', arg: 'ex3', title: 'The ROC is where every term converges', blurb: 'Every Laplace example from Lectures 5 and 12 and past paper B. Click a term to flip it between right- and left-sided and watch its half-plane, the ROC, the poles and the signal change together.' },
    worked: String.raw`
:::example Past paper B, Q3(a)
Find the Laplace transform of each signal, state the ROC and sketch the $s$-plane: (i) $-e^{-at}u(-t)$; (ii) $e^{-at}u(-t)$; (iii) $-e^{-at}u(t)$; (iv) $e^{-2t}u(-t) + e^{-3t}u(t)$; (v) $e^{at}u(-t)$.
:::

:::solution (i) to (iii)
**(i)** Straight from Lecture 12, Example 2: $X(s) = \dfrac{1}{s+a}$, $\mathrm{Re}\{s\} < -a$. Pole at $-a$, ROC to its left.

**(ii)** This is $-1$ times (i): $X(s) = -\dfrac{1}{s+a}$, $\mathrm{Re}\{s\} < -a$.

**(iii)** $-1$ times Example 1: $X(s) = -\dfrac{1}{s+a}$, $\mathrm{Re}\{s\} > -a$. The same formula as (ii) with the opposite ROC.
:::

:::solution (iv) A two-sided signal
$e^{-2t}u(-t)$ is left-sided: $-\dfrac{1}{s+2}$ with $\mathrm{Re}\{s\} < -2$. $e^{-3t}u(t)$ is right-sided: $\dfrac{1}{s+3}$ with $\mathrm{Re}\{s\} > -3$. Overlap: $-3 < \mathrm{Re}\{s\} < -2$, which is not empty, so
$$X(s) = \frac{1}{s+3} - \frac{1}{s+2} = \frac{(s+2) - (s+3)}{(s+2)(s+3)} = \frac{-1}{(s+2)(s+3)}, \qquad -3 < \mathrm{Re}\{s\} < -2.$$
Poles at $-2$ and $-3$; the ROC is the strip between them. It does not contain the $j\omega$ axis, so this signal has no Fourier transform.
:::

@widget splane | pb4

:::solution (v)
$e^{at}u(-t) = e^{-(-a)t}u(-t)$ is (ii) with $a$ replaced by $-a$: $X(s) = -\dfrac{1}{s - a}$, $\mathrm{Re}\{s\} < a$. Pole at $+a$, ROC to its left.
:::

:::example Lecture 5, Examples 1, Q3
Find $X(s)$ and sketch the pole-zero plot with the ROC for (i) $e^{-2t}u(t) + e^{-3t}u(t)$ and (ii) $e^{-3t}u(t) + e^{2t}u(-t)$.
:::

:::solution
**(i)** $\dfrac{1}{s+2} + \dfrac{1}{s+3} = \dfrac{2s + 5}{(s+2)(s+3)}$, $\mathrm{Re}\{s\} > -2$ (right of the rightmost pole). Zero at $-\tfrac52$, poles at $-2, -3$. The ROC contains the $j\omega$ axis.

**(ii)** $\dfrac{1}{s+3} - \dfrac{1}{s-2} = \dfrac{(s-2) - (s+3)}{(s+3)(s-2)} = \dfrac{-5}{(s+3)(s-2)}$, $-3 < \mathrm{Re}\{s\} < 2$. No finite zeros; poles at $-3$ and $2$; the strip contains the $j\omega$ axis, so the Fourier transform exists.
:::
`,
    quiz: [
      { q: '$x(t) = 5e^{-4t}u(t) - 2e^{t}u(t)$. What is the ROC?', o: ['$\\mathrm{Re}\\{s\\} > -4$', '$\\mathrm{Re}\\{s\\} > 1$', '$-4 < \\mathrm{Re}\\{s\\} < 1$', 'no ROC'], a: 1, w: 'Both terms are right-sided, so the ROC is right of the rightmost pole, $s = 1$. It misses the $j\\omega$ axis, so there is no Fourier transform.' },
      { q: 'Two different signals have $X(s) = \\dfrac{1}{s+3}$. What distinguishes them?', o: ['Nothing; they are equal', 'Their ROCs', 'Their zeros', 'Their poles'], a: 1, w: '$e^{-3t}u(t)$ ($\\mathrm{Re}\\{s\\} > -3$) and $-e^{-3t}u(-t)$ ($\\mathrm{Re}\\{s\\} < -3$).' },
      { q: 'Which signal has no Laplace transform at all?', o: ['$e^{-t}u(t)$', '$e^{2t}u(t)$', '$e^{-|t|}$', '$1$ for all $t$'], a: 3, w: 'A constant for all time needs $\\mathrm{Re}\\{s\\} > 0$ and $< 0$ at once.' },
      { q: 'What is the ROC of a finite-duration pulse?', o: ['the whole $s$-plane', 'the right half-plane', 'a strip', 'none'], a: 0, w: 'The integral over a finite interval converges for every $s$.' },
      { q: '$\\mathcal{L}\\{\\sin 3t\\,u(t)\\}$ is …', o: ['$\\dfrac{s}{s^2 + 9}$', '$\\dfrac{3}{s^2 + 9}$', '$\\dfrac{3}{s^2 - 9}$', '$\\dfrac{1}{s + 3}$'], a: 1, w: '$\\omega_0/(s^2 + \\omega_0^2)$ with $\\omega_0 = 3$, ROC $\\mathrm{Re}\\{s\\} > 0$.' },
    ],
    exam: String.raw`
- **Always give the ROC** with every $X(s)$, and mark it on any sketch: poles ×, zeros ○, shading, and the boundary lines.
- **Right-sided → right of the rightmost pole; left-sided → left of the leftmost pole; mixed → the strip between, or none.**
- **No common ROC means no transform** — say so; it is a complete answer.
- **Fourier transform test:** does the ROC contain the $j\omega$ axis?
`,
    practice: 'laplace',
  },
  {
    id: 'ilaplace',
    part: 4,
    nav: 'Inverse Laplace',
    title: 'Inverse Laplace transform by partial fractions',
    short: 'Long-divide if needed, split X(s) into simple fractions A/(s − p), then let the ROC decide each term: right of the pole gives Ae^{pt}u(t), left gives −Ae^{pt}u(−t).',
    source: 'Lecture 5 · Inverse Laplace transform; partial-fraction expansion and its example; Examples 2 · Lecture 12 · inverse example; properties; unilateral transform · Past papers A and B · Q3(b)',
    minutes: 28,
    prereq: ['laplace'],
    plain: 'To go back from $X(s)$ to $x(t)$, break $X(s)$ into small pieces that each appear in the table — usually $\\frac{A}{s-p}$. The **cover-up rule** finds each $A$ in one line. Then look at the ROC: a pole to the **left** of the ROC gives a right-sided term $Ae^{pt}u(t)$; a pole to the **right** gives a left-sided term $-Ae^{pt}u(-t)$. Same algebra, different ROC, different signal.',
    body: String.raw`
## The recipe

1. **Is it proper?** If the degree of the numerator is not less than that of the denominator, long-divide first. The quotient gives impulses ($c$ becomes $c\,\delta(t)$).
2. **Factor the denominator** to find the poles.
3. **Partial fractions.** For distinct poles,
$$X(s) = \sum_k \frac{A_k}{s - p_k}, \qquad A_k = \big[(s - p_k)X(s)\big]_{s = p_k} \quad\text{(cover-up)}.$$
4. **Use the ROC term by term.** For each pole $p_k$:
   - ROC to the **right** of $p_k$ → $A_ke^{p_kt}u(t)$;
   - ROC to the **left** of $p_k$ → $-A_ke^{p_kt}u(-t)$.

:::example Lecture 5's example: $\dfrac{s+5}{(s+1)(s+4)}$
$A = \Big[\dfrac{s+5}{s+4}\Big]_{s=-1} = \dfrac43$, $\quad B = \Big[\dfrac{s+5}{s+1}\Big]_{s=-4} = \dfrac{1}{-3} = -\dfrac13$.

So $\dfrac{s+5}{(s+1)(s+4)} = \dfrac{4/3}{s+1} - \dfrac{1/3}{s+4}$, and for the causal signal ($\mathrm{Re}\{s\} > -1$): $x(t) = \big(\tfrac43e^{-t} - \tfrac13e^{-4t}\big)u(t)$.
:::

## One X(s), three signals

$X(s) = \dfrac{1}{(s+1)(s+2)} = \dfrac{1}{s+1} - \dfrac{1}{s+2}$ has poles at $-1$ and $-2$, so three ROCs are possible (Lecture 12):

| ROC | $x(t)$ | kind | FT? |
|---|---|---|---|
| $\mathrm{Re}\{s\} > -1$ | $\big(e^{-t} - e^{-2t}\big)u(t)$ | right-sided | yes |
| $-2 < \mathrm{Re}\{s\} < -1$ | $-e^{-t}u(-t) - e^{-2t}u(t)$ | two-sided | no |
| $\mathrm{Re}\{s\} < -2$ | $\big(-e^{-t} + e^{-2t}\big)u(-t)$ | left-sided | no |

Choose each ROC below and watch the signal change while the algebra stays the same.

@widget spfe | l12

## Repeated and complex poles

- A double pole: $\dfrac{1}{(s+a)^2} \leftrightarrow t\,e^{-at}u(t)$, and in general $\dfrac{1}{(s+a)^n} \leftrightarrow \dfrac{t^{n-1}}{(n-1)!}e^{-at}u(t)$ (Lecture 12's unilateral example).
- A complex pair: complete the square and use the damped cosine and sine pairs, e.g.
$$\frac{s + 5}{s^2 + 4s + 13} = \frac{(s + 2) + 3}{(s + 2)^2 + 9} \leftrightarrow e^{-2t}\big(\cos 3t + \sin 3t\big)u(t) \quad (\mathrm{Re}\{s\} > -2).$$

## Properties of the Laplace transform

| property | $x(t)$ | $X(s)$ | ROC |
|---|---|---|---|
| linearity | $a\,x_1 + b\,x_2$ | $a\,X_1 + b\,X_2$ | at least the overlap |
| time shift | $x(t - t_0)$ | $e^{-st_0}X(s)$ | same |
| shift in $s$ | $e^{s_0t}x(t)$ | $X(s - s_0)$ | moved by $\mathrm{Re}\{s_0\}$ |
| time scaling | $x(at)$ | $\dfrac{1}{\lvert a\rvert}X\big(\tfrac sa\big)$ | $aR$ |
| differentiation | $\dfrac{dx}{dt}$ | $sX(s)$ | at least $R$ |
| multiply by $t$ | $-t\,x(t)$ | $\dfrac{dX}{ds}$ | same |
| convolution | $x_1 * x_2$ | $X_1X_2$ | at least the overlap |

:::warn Time scaling: the ROC on Lecture 12, slide 35
The slide gives the new ROC as $R/a$; it is $aR$. Check: $e^{-2t}u(t)$ ($\mathrm{Re}\{s\} > -2$) squeezed by 3 is $e^{-6t}u(t)$, whose ROC is $\mathrm{Re}\{s\} > -6 = 3 \times (-2)$.
:::

## The unilateral transform

$\mathcal{X}(s) = \int_{0^-}^{\infty}x(t)e^{-st}\,dt$ ignores everything before $t = 0$. For signals that are zero for $t < 0$ it equals the bilateral transform (Lecture 12's example $\frac{t^{n-1}}{(n-1)!}e^{-at}u(t) \leftrightarrow \frac{1}{(s+a)^n}$). It is the version used with initial conditions in circuits and control.
`,
    visual: { widget: 'spfe', arg: 'pasco', title: 'Same X(s), different ROC, different signal', blurb: 'The partial-fraction expansion of each example is worked for you; choose the ROC and the signal is rebuilt term by term, with the reason each term is right- or left-sided.' },
    worked: String.raw`
:::example Past papers A and B, Q3(b)
Find the inverse Laplace transform of $X(s) = \dfrac{s^2 + 6s + 7}{s^2 + 3s + 2}$, $\mathrm{Re}\{s\} > -1$. (Hint: long-divide first, because $X(s)$ is improper.)
:::

:::solution Step 1: long division
The numerator and denominator have the same degree:
$$\frac{s^2 + 6s + 7}{s^2 + 3s + 2} = 1 + \frac{3s + 5}{s^2 + 3s + 2} = 1 + \frac{3s + 5}{(s + 1)(s + 2)}.$$
:::

:::solution Step 2: partial fractions (cover-up)
$A = \Big[\dfrac{3s + 5}{s + 2}\Big]_{s=-1} = \dfrac{2}{1} = 2$, $\quad B = \Big[\dfrac{3s + 5}{s + 1}\Big]_{s=-2} = \dfrac{-1}{-1} = 1$.
$$X(s) = 1 + \frac{2}{s + 1} + \frac{1}{s + 2}.$$
:::

:::solution Step 3: the ROC and the table
$\mathrm{Re}\{s\} > -1$ lies to the right of both poles, so both terms are right-sided. With $1 \leftrightarrow \delta(t)$ and $\frac{1}{s+a} \leftrightarrow e^{-at}u(t)$:
$$x(t) = \delta(t) + \big(2e^{-t} + e^{-2t}\big)u(t).$$
:::

@widget spfe | pasco

:::example Lecture 5, Examples 2
Find the inverse transforms: (i) $\frac{1}{s+1}$, $\mathrm{Re}\{s\} > -1$; (ii) $\frac{1}{s+1}$, $\mathrm{Re}\{s\} < -1$; (iii) $\frac{1}{s^2 + 4}$, $\mathrm{Re}\{s\} > 0$; (iv) $\frac{2s + 4}{s^2 + 4s + 3}$, $\mathrm{Re}\{s\} > -1$.
:::

:::solution
**(i)** $e^{-t}u(t)$. **(ii)** $-e^{-t}u(-t)$ — same expression, ROC on the left.

**(iii)** $\frac{1}{s^2 + 4} = \frac12\cdot\frac{2}{s^2 + 2^2}$, so $x(t) = \frac12\sin 2t\,u(t)$.

**(iv)** $s^2 + 4s + 3 = (s + 1)(s + 3)$. Cover-up: $A = \frac{2(-1) + 4}{-1 + 3} = 1$, $B = \frac{2(-3) + 4}{-3 + 1} = 1$. Both poles are left of the ROC: $x(t) = \big(e^{-t} + e^{-3t}\big)u(t)$.
:::
`,
    quiz: [
      { q: 'For $X(s) = \\dfrac{s + 5}{(s + 1)(s + 4)}$, the coefficient of $\\dfrac{1}{s + 1}$ is …', o: ['$\\tfrac43$', '$-\\tfrac13$', '$5$', '$\\tfrac54$'], a: 0, w: 'Cover up $(s + 1)$ and put $s = -1$: $\\frac{-1 + 5}{-1 + 4} = \\frac43$.' },
      { q: '$X(s) = \\dfrac{2}{s + 3}$ with $\\mathrm{Re}\\{s\\} < -3$. Then $x(t) = $', o: ['$2e^{-3t}u(t)$', '$-2e^{-3t}u(-t)$', '$2e^{3t}u(-t)$', '$-2e^{-3t}u(t)$'], a: 1, w: 'The ROC is left of the pole, so the term is left-sided with a minus sign.' },
      { q: 'Why must $\\dfrac{s^2 + 6s + 7}{s^2 + 3s + 2}$ be long-divided first?', o: ['It has complex poles', 'It is improper: equal degrees', 'Its ROC is a strip', 'It has a zero at the origin'], a: 1, w: 'Partial fractions need a proper fraction; the quotient 1 becomes $\\delta(t)$.' },
      { q: '$X(s) = \\dfrac{1}{(s + 1)(s + 2)}$ with $-2 < \\mathrm{Re}\\{s\\} < -1$ gives a signal that is …', o: ['right-sided', 'left-sided', 'two-sided', 'of finite length'], a: 2, w: 'The pole at $-2$ (left of the ROC) gives a right-sided term and the pole at $-1$ (right of it) a left-sided one.' },
      { q: '$\\mathcal{L}\\{x(t - 2)\\} = $', o: ['$X(s - 2)$', '$e^{-2s}X(s)$', '$e^{2s}X(s)$', '$\\tfrac12X(s/2)$'], a: 1, w: 'A delay of $t_0$ multiplies by $e^{-st_0}$.' },
    ],
    exam: String.raw`
- **Check the degrees first** and say "improper, so long-divide" when needed — the hint in the past paper is worth marks.
- **Show the cover-up line** for each coefficient, then **state the ROC rule** for each term ("$\mathrm{Re}\{s\} > -1$ is right of both poles, so both terms are right-sided").
- **Verify** one coefficient by recombining the fractions or by checking a value such as $X(0)$.
- **Impulses:** a constant in $X(s)$ is an impulse in $x(t)$ — do not drop it.
`,
    practice: 'ilaplace',
  },
];
