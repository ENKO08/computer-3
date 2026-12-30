import type { Lesson } from './types';

export const PART3: Lesson[] = [
  {
    id: 'stability',
    part: 4,
    title: 'Stability and pole locations',
    short: 'Stable, marginally stable or unstable — decided by which side of the jω-axis the poles sit.',
    source: 'Unit 3 · Stability; Lecture 4 · Time Response',
    minutes: 9,
    practice: 'stability',
    body: String.raw`
An unstable closed-loop system is of no practical use, so stability comes before every other specification. The notes define it through the **natural response** — what the system does on its own once the input's direct effect is set aside:

- **Stable**: the natural response approaches zero as $t\to\infty$.
- **Unstable**: the natural response grows without bound.
- **Marginally stable**: the natural response neither decays nor grows; it stays constant or oscillates.

The equivalent input–output view is **BIBO** stability: every bounded input gives a bounded output. A marginally stable system fails that test for some inputs — only certain bounded inputs give a bounded output.

:::key The pole test
A feedback system is stable **if and only if every closed-loop pole has a negative real part** (all poles in the left half-plane). One pole in the right half-plane is enough to make it unstable. Simple poles on the jω-axis (and none on the right) give marginal stability.
:::

The notes picture it with a cone: standing on its base it returns after a nudge (stable); balanced on its tip it falls (unstable); lying on its side it rolls to a new position and stays there (marginal).

## Why the location decides it

Each pole $p=\sigma+j\omega$ puts a mode $e^{\sigma t}(\cos\omega t+\dots)$ into the natural response. If $\sigma<0$ the mode dies away; if $\sigma>0$ it grows; if $\sigma=0$ it persists. One growing mode is enough to swamp everything else.

@sim unstable-pair | Push the poles into the right half-plane | Poles at 0.4 ± j2: the response grows, the plot clamps it, and the mass flies off the scale. Drag the pair back across the jω-axis.

@sim marginal-2j | Poles on the jω-axis | ±j2: sustained oscillation with period π s. The specs table reports that the response never settles.

## Two tricky cases

- **A pole at the origin** (an integrator): marginally stable. Its step response is a ramp, which grows — but its impulse response is a constant.
- **Repeated poles on the jω-axis**: unstable, because the natural response grows like $t\sin(\omega t+\phi)$. The notes call this Case IV of the Routh table, and it is the one case the table does not reveal by itself.

@sim repeated-jw | Repeated poles at ±j2 | Two identical pairs on the axis: the oscillation grows linearly with time.

## Absolute versus relative stability

Asking "stable or not?" is **absolute** stability. Once a system is stable we can ask **how** stable: how far its poles sit from the jω-axis, or how much it overshoots. That is **relative** stability — and it is why overshoot is said to indicate relative stability.

Finding the poles of a high-order polynomial by hand is hard. The Routh–Hurwitz criterion, next, tells you how many are in the right half-plane without finding any of them.
`,
  },
  {
    id: 'routh',
    part: 4,
    title: 'The Routh–Hurwitz criterion',
    short: 'Count right-half-plane roots from the coefficients alone.',
    source: 'Unit 3 · Stability; Lecture 4 · Stability',
    minutes: 14,
    practice: 'stability',
    body: String.raw`
The Routh–Hurwitz criterion tells you **how many** closed-loop poles lie in the left half-plane, the right half-plane and on the jω-axis — not where they are — using only the coefficients of the characteristic equation.

## A quick necessary condition

For all roots to be in the left half-plane, every coefficient of
$q(s)=a_ns^n+a_{n-1}s^{n-1}+\dots+a_0$ must be non-zero and have the same sign. If that fails, the system is unstable — no table needed. If it holds, you still need the table: the condition is necessary, not sufficient.

## Building the table

:::derive The Routh array
1. Label rows $s^n, s^{n-1},\dots,s^0$.
2. Row 1: $a_n,\ a_{n-2},\ a_{n-4},\dots$ (every other coefficient, starting with the highest).
3. Row 2: $a_{n-1},\ a_{n-3},\dots$ (the ones skipped).
4. Each new entry is a negative 2×2 determinant divided by the first entry of the row above: $b_1=\dfrac{a_{n-1}a_{n-2}-a_na_{n-3}}{a_{n-1}}$, $\ b_2=\dfrac{a_{n-1}a_{n-4}-a_na_{n-5}}{a_{n-1}}$, and so on.
5. Continue until the $s^0$ row. Any row may be multiplied or divided by a positive number to simplify the arithmetic without changing the result.
:::

:::key The criterion
The number of roots with positive real parts **equals the number of sign changes in the first column**. No sign changes means stable.
:::

## Second and third order, in general

- $q(s)=a_2s^2+a_1s+a_0$: stable exactly when all three coefficients have the same sign.
- $q(s)=a_3s^3+a_2s^2+a_1s+a_0$: the $s^1$ entry is $\dfrac{a_2a_1-a_0a_3}{a_2}$. With positive coefficients, stable exactly when $a_2a_1>a_0a_3$. Equality gives a row of zeros and a pair of roots on the jω-axis.

## Try it

Pick an example or type your own coefficients (highest power first). The first column is shaded; sign changes are marked; the roots on the right are computed numerically as a check.

@widget routh | ex2

:::example Example-2 — s³ + s² + 2s + 24
First column: $1,\ 1,\ -22,\ 24$. Two sign changes ($1\to-22\to24$), so two roots in the right half-plane: unstable. (The roots are $-3$ and $1\pm j\sqrt7$.)
:::

:::example Example-4 — a closed loop
$G(s)=\dfrac{1000}{(s+2)(s+3)(s+5)}$ with unity feedback gives $T(s)=\dfrac{1000}{s^3+10s^2+31s+1030}$. Dividing the $s^2$ row by 10 gives $1,\ 103$; then the $s^1$ entry is $31-103=-72$. Two sign changes: unstable — too much gain.
:::

:::example Example-5 — 2s⁴ + s³ + 3s² + 5s + 10
First column $2,\ 1,\ -7,\ 6.43,\ 10$: two sign changes, two right-half-plane roots.
:::

@sim routh-ex2 | See Example-2's roots | The pair at 1 ± j√7 sits in the right half-plane.
`,
  },
  {
    id: 'routh-special',
    part: 4,
    title: 'Routh special cases and gain ranges',
    short: 'Zeros in the first column, rows of zeros, and finding the range of K for stability.',
    source: 'Unit 3 · Stability; Lecture 4 · Stability',
    minutes: 16,
    practice: 'stability',
    body: String.raw`
Two things can stop the table: a zero in the first column (you would divide by it), or an entire row of zeros. The notes list four configurations of the first column:

1. **Case I** — no zero in the first column: the ordinary table.
2. **Case II** — a zero in the first column, but the rest of that row is not all zero.
3. **Case III** — a zero in the first column and the whole row is zero.
4. **Case IV** — as Case III, but with repeated roots on the jω-axis.

## Case II, method 1: epsilon

Replace the zero by a small positive number $\varepsilon$, finish the table, then let $\varepsilon\to0$ and count sign changes.

:::example Example-6 — s⁵ + 2s⁴ + 2s³ + 4s² + 11s + 10
The $s^3$ row starts with 0, so it becomes $\varepsilon,\ 6$. Then $c_1=\dfrac{4\varepsilon-12}{\varepsilon}\to-\dfrac{12}{\varepsilon}$, a large negative number, and $d_1=\dfrac{6c_1-10\varepsilon}{c_1}\to6$. First column $1,2,\varepsilon,-\tfrac{12}{\varepsilon},6,10$: two sign changes, so two right-half-plane roots.
:::

@widget routh | ex6

## Case II, method 2: reverse the coefficients

A polynomial with the coefficients in reverse order has the **reciprocal roots** of the original, and taking reciprocals never moves a root to another half-plane. The reversed table often has no zero in the first column (Phillips, 1991). For Example-8, $s^5+2s^4+3s^3+6s^2+5s+3$ becomes $3s^5+5s^4+6s^3+3s^2+2s+1$, whose first column $3,\ 5,\ 4.2,\ 1.33,\ -1.75,\ 1$ shows the same two sign changes. In the widget above, pick Ex.8 and press "Try reversed coefficients".

## Case III: a row of zeros

A whole row of zeros means the polynomial has an **even factor** — roots placed symmetrically about the origin (often a pair on the jω-axis).

:::derive What to do
1. Form the **auxiliary polynomial** $U(s)$ from the row *above* the zero row. It has only even powers, and its order is always even.
2. Differentiate it, $\dfrac{dU}{ds}$, and use those coefficients in place of the zero row.
3. Carry on as usual. The roots of $U(s)$ are roots of the original polynomial; it is a factor.
:::

:::example Example-10 — s³ + 2s² + 4s + K
The $s^1$ entry is $\dfrac{8-K}{2}$, so stability needs $0<K<8$. At $K=8$ the $s^1$ row is all zero. From the $s^2$ row: $U(s)=2s^2+8=2(s+j2)(s-j2)$. Dividing, $q(s)=(s+2)(s+j2)(s-j2)$: two roots on the jω-axis — marginally stable, oscillating at 2 rad/s.
:::

@widget routh | ex10

@sim routh-k8 | Load K = 8 in the Simulator | Poles at −2 and ±j2: a sustained 2 rad/s oscillation.

## Case IV: repeated jω roots

If $U(s)$ has repeated roots on the jω-axis, the response grows like $t\sin(\omega t+\phi)$ — unstable — and the sign changes alone will not tell you. Always look at the roots of $U(s)$.

:::example Example-11 — s⁵ + s⁴ + 4s³ + 24s² + 3s + 63
The $s^1$ row vanishes. $U(s)=21s^2+63=21(s^2+3)$: two roots at $\pm j\sqrt3$. Dividing out, $\dfrac{q(s)}{s^2+3}=s^3+s^2+s+21$, whose table has two sign changes. So: two roots in the right half-plane ($s=1\pm j\sqrt6$), two on the jω-axis and one in the left ($s=-3$). Unstable.
:::

## Finding the range of K

Leave $K$ as a symbol, build the table, and require every first-column entry to be positive.

:::example Example-3 — s³ + 3s² + 3s + 1 + K
First column: $1,\ 3,\ \dfrac{8-K}{3},\ 1+K$. Stability needs $8-K>0$ and $1+K>0$: $\ -1<K<8$.
:::

@widget routh | ex3

:::example Lecture 4, Example 2 — G = K/(s⁴ + 3s³ + 3s² + 2s + K)
First column $1,\ 3,\ \tfrac73,\ 2-\tfrac97K,\ K$, so $0<K<\dfrac{14}{9}$.
:::

:::example Example-7 — no K works
For $s^4+s^3+s^2+s+K$ the $s^2$ row starts with 0; with $\varepsilon$, $c_1=\dfrac{\varepsilon-K}{\varepsilon}\to-\dfrac{K}{\varepsilon}$. Any $K>0$ gives two sign changes, and $K<0$ makes the last entry negative. Unstable for all K.
:::
`,
  },
  {
    id: 'sse',
    part: 5,
    title: 'Steady-state error',
    short: 'How far the output ends up from the input — computed with the final value theorem.',
    source: 'Lecture 7 · Steady-State Error',
    minutes: 13,
    practice: 'sse',
    body: String.raw`
Control design has three main specifications: the transient response, stability, and the **steady-state error** — the difference between input and output as $t\to\infty$, for a prescribed test input.

Only stable systems have a steady state, so the first step of every steady-state error problem is to **check stability**.

## Test inputs

@widget inputs

## Error from the closed-loop T(s)

:::derive e(∞) = lim s R(s)[1 − T(s)]
1. $E(s)=R(s)-C(s)=R(s)-R(s)T(s)=R(s)\,[1-T(s)]$.
2. Final value theorem: $e(\infty)=\lim_{s\to0}sE(s)=\lim_{s\to0}sR(s)\,[1-T(s)]$.
:::

:::example T(s) = 5/(s² + 7s + 10), unit step
$$E(s)=\frac1s\left[1-T(s)\right]=\frac{s^2+7s+5}{s\,(s^2+7s+10)}$$
$T(s)$ is stable, so $E(s)$ has no right-half-plane or jω poles except the one at the origin, and the final value theorem applies:
$$e(\infty)=\lim_{s\to0}\frac{s^2+7s+5}{s^2+7s+10}=\frac12$$
:::

## Error from the open-loop G(s) (unity feedback)

:::derive E(s) = R(s)/(1 + G(s))
1. With unity feedback, $E(s)=R(s)-C(s)$ and $C(s)=G(s)E(s)$.
2. So $E(s)=R(s)-G(s)E(s)$, giving $E(s)=\dfrac{R(s)}{1+G(s)}$.
3. $e(\infty)=\lim_{s\to0}\dfrac{sR(s)}{1+G(s)}$.
:::

Substituting each test input:

| Input | $R(s)$ | $e(\infty)$ |
|---|---|---|
| Step $u(t)$ | $\tfrac1s$ | $\dfrac{1}{1+\lim_{s\to0}G(s)}$ |
| Ramp $t\,u(t)$ | $\tfrac{1}{s^2}$ | $\dfrac{1}{\lim_{s\to0}sG(s)}$ |
| Parabola $\tfrac12t^2u(t)$ | $\tfrac{1}{s^3}$ | $\dfrac{1}{\lim_{s\to0}s^2G(s)}$ |

:::example G = 120(s+2)/((s+3)(s+4)) with inputs 5u(t), 5tu(t), 5t²u(t)
The closed loop is stable. $\lim_{s\to0}G=\dfrac{240}{12}=20$, so the step error is $\dfrac{5}{1+20}=\dfrac{5}{21}$. But $\lim sG=0$ and $\lim s^2G=0$: the ramp and parabola errors are infinite — the output falls further and further behind.
:::

:::example G = 100(s+2)(s+6)/(s(s+3)(s+4)), same inputs
Now there is an integrator. $\lim G=\infty$, so the step error is $0$. $\lim sG=\dfrac{1200}{12}=100$, so the ramp error is $\dfrac{5}{100}=\dfrac{1}{20}$. The parabola error is still infinite.
:::

@sim sse-type0 | See a constant step error | The purple area is e(t) = r(t) − y(t). With K = 120 the output settles at 20/21 and e(∞) = 1/21 per unit step. Raise K: the error shrinks, but never reaches zero.

@sim sse-ramp | See a ramp error | Lecture 4, Problem 2: a type-1 loop follows a ramp with a constant lag of 1/Kv = 4.
`,
  },
  {
    id: 'error-constants',
    part: 5,
    title: 'System type and static error constants',
    short: 'Count the integrators, compute Kp, Kv, Ka — and read the error straight off.',
    source: 'Lecture 7 · Steady-State Error; Lecture 4 · Stability',
    minutes: 14,
    practice: 'sse',
    body: String.raw`
The limits in the error formulas get names — the **static error constants** — and they depend mostly on how many pure integrators ($1/s$ factors) the forward path has.

$$K_p=\lim_{s\to0}G(s),\qquad K_v=\lim_{s\to0}sG(s),\qquad K_a=\lim_{s\to0}s^2G(s)$$

$$e_{step}(\infty)=\frac{1}{1+K_p},\qquad e_{ramp}(\infty)=\frac{1}{K_v},\qquad e_{parabola}(\infty)=\frac{1}{K_a}$$

## System type

Write the open loop as $G(s)=\dfrac{K\prod(s+z_i)}{s^n\prod(s+p_j)}$. The **type** is $n$, the number of pure integrations in the forward path.

| Type | Step | Ramp | Parabola |
|---|---|---|---|
| 0 | $\dfrac{1}{1+K_p}$ | $\infty$ | $\infty$ |
| 1 | $0$ | $\dfrac{1}{K_v}$ | $\infty$ |
| 2 | $0$ | $0$ | $\dfrac{1}{K_a}$ |

:::key Reading the table
Each integrator in the loop removes the error for one more kind of input. If the error is finite but not zero, raising the DC gain (more controller gain, poles nearer the origin, zeros farther away) reduces it.
:::

@widget sse | a

:::example The three systems of the notes
All three have $K=500$ and are stable in closed loop.
(a) $\dfrac{500(s+2)(s+5)}{(s+8)(s+10)(s+12)}$, type 0: $K_p=\dfrac{500\cdot2\cdot5}{8\cdot10\cdot12}=5.208$, step error $0.161$.
(b) adds $(s+6)/s$, type 1: $K_v=\dfrac{500\cdot2\cdot5\cdot6}{8\cdot10\cdot12}=31.25$, ramp error $0.032$.
(c) has $s^2$ and five zeros, type 2: $K_a=\dfrac{500\cdot2\cdot4\cdot5\cdot6\cdot7}{8\cdot10\cdot12}=875$, parabola error $1.14\times10^{-3}$.
:::

:::example A type-2 loop: G = 5(s+1)/(s²(s+12))
Closed-loop poles $-11.61$ and $-0.197\pm j0.626$: stable. Zero error for step and ramp. $K_a=\dfrac{5}{12}$, so the parabola error is $\dfrac{12}{5}=2.4$.
:::

@sim sse-type2 | Watch a type-2 loop follow ½t² | The output trails the parabola by a constant 2.4.

## Error constants as specifications

A specification such as $K_v=1000$ says a lot: the system is stable, it is type 1 (only type 1 has a finite $K_v$), the test input is a ramp, and the ramp error is $1/K_v=0.001$. Likewise $K_p=1000$ means a stable type-0 system with step error $\dfrac{1}{1+1000}$.

:::example Design: K for 10 % ramp error
$G(s)=\dfrac{K(s+5)}{s(s+6)(s+7)(s+8)}$ is type 1, so the 10 % must refer to a ramp: $e=\dfrac{1}{K_v}=0.1\Rightarrow K_v=10=\dfrac{5K}{6\cdot7\cdot8}\Rightarrow K=672$. Check stability at that gain — it holds.
:::

@sim sse-672 | Load K = 672 with a ramp input | The error settles at 0.1. Lower K and the lag grows; raise it far enough and the loop goes unstable.

:::warn Check stability first
The notes' Lecture 4 problems include loops such as $\dfrac{-10s+2}{(s^2+4)(s^2+30s+50)}$ whose closed loop is unstable. The formulas still produce numbers — meaningless ones. The widget above checks for you.
:::
`,
  },
  {
    id: 'disturbance-sensitivity',
    part: 5,
    title: 'Disturbances, non-unity feedback and sensitivity',
    short: 'Errors caused by disturbances, systems with H(s) ≠ 1, and how feedback desensitises.',
    source: 'Lecture 7 · Steady-State Error; Lecture 4 · Stability (sensitivity)',
    minutes: 14,
    practice: 'sse',
    body: String.raw`
## Errors caused by a disturbance

Feedback exists partly to fight disturbances. Put a disturbance $D(s)$ between a controller $G_1(s)$ and a plant $G_2(s)$:

:::derive The disturbance error
1. $C(s)=E(s)G_1(s)G_2(s)+D(s)G_2(s)$, and $E(s)=R(s)-C(s)$.
2. Eliminate $C$: $E(s)=\dfrac{1}{1+G_1G_2}R(s)-\dfrac{G_2}{1+G_1G_2}D(s)$.
3. The disturbance part: $e_D(\infty)=-\lim_{s\to0}\dfrac{sG_2(s)}{1+G_1(s)G_2(s)}D(s)$.
4. For a unit step disturbance: $e_D(\infty)=-\dfrac{1}{\lim\limits_{s\to0}\dfrac{1}{G_2(s)}+\lim\limits_{s\to0}G_1(s)}$.
:::

So a large DC gain in the **controller** $G_1$ — before the disturbance enters — makes the disturbance error small.

:::example Controller 1000, plant 1/(s(s+25))
The system is stable. $\lim 1/G_2=\lim s(s+25)=0$ and $\lim G_1=1000$, so $e_D(\infty)=-\dfrac{1}{0+1000}=-\dfrac{1}{1000}$.
:::

## Non-unity feedback

The error constants assume unity feedback. With a feedback element $H(s)$, convert first: adding and subtracting a unity path gives an equivalent unity-feedback forward path

$$G_e(s)=\frac{G(s)}{1+G(s)H(s)-G(s)}$$

and then the usual formulas apply to $G_e$ (assuming input and output have the same units).

:::example G = 100/(s(s+10)), H = 1/(s+5)
It is tempting to call this type 1. But $G_e(s)=\dfrac{100(s+5)}{s^3+15s^2-50s-400}$ has no pure integrator, so it is **type 0**. $K_p=\dfrac{100\cdot5}{-400}=-\dfrac54$, and $e(\infty)=\dfrac{1}{1+K_p}=\dfrac{1}{1-5/4}=-4$. The output settles at 5 for a unit step — the sensor scales it by $H(0)=1/5$.
:::

## Sensitivity

Parameters drift with heat, age and wear. **Sensitivity** measures how much a system's behaviour changes when a parameter changes:

$$S_{F:P}=\lim_{\Delta P\to0}\frac{\Delta F/F}{\Delta P/P}=\frac{P}{F}\,\frac{\partial F}{\partial P}$$

Zero sensitivity is ideal. The notes' illustration uses $F=\dfrac{K}{K+a}$ with $K=10$, $a=100$: $F=0.091$. Tripling $a$ (a 200 % change) gives $F=0.032$ — only a 65 % change. The function is less sensitive than the parameter.

@widget sensitivity

:::example Closed loop T(s) = K/(s² + as + K)
$S_{T:a}=\dfrac{a}{T}\dfrac{\partial T}{\partial a}=\dfrac{-as}{s^2+as+K}$. For any $s$, increasing $K$ reduces the sensitivity to changes in $a$.
:::

:::example Sensitivity of the ramp error
For $\dfrac{K}{s(s+a)}$, $e(\infty)=\dfrac{1}{K_v}=\dfrac aK$. Then $S_{e:a}=1$ and $S_{e:K}=-1$: a change in either parameter shows up one-for-one in the error, with no reduction. The minus sign means more $K$ means less error.
:::

## Why feedback reduces sensitivity

For the loop $\dfrac{Y}{R}=\dfrac{G}{1+GH}$: when $|GH|\gg1$, $\dfrac{Y}{R}\approx\dfrac1H$. The output then depends almost only on the sensor $H$, not on the plant $G$ — so changes in the process are suppressed. The catch, in the notes' words: making $GH$ large can make the response highly oscillatory, or even unstable.
`,
  },
];
