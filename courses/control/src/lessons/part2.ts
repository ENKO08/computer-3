import type { Lesson } from './types';

export const PART2: Lesson[] = [
  {
    id: 'poles-zeros',
    part: 3,
    title: 'Poles, zeros and the final value theorem',
    short: 'Where the poles sit decides the shape of the response; the final value theorem gives where it ends.',
    source: 'Lecture 4 · Time Response',
    minutes: 10,
    practice: 'first-order',
    body: String.raw`
Write $G(s)=N(s)/D(s)$. The **zeros** are the roots of $N(s)=0$ and the **poles** are the roots of $D(s)=0$. On the s-plane we mark poles with :co[×] and zeros with :mi[○].

The response to any input has two parts. The **forced** part has the shape of the input. The **natural** part is a sum of modes $e^{pt}$, one per pole. Poles decide how the system moves on its own; zeros only change how much of each mode appears.

## Two theorems that save work

$$\text{Initial value: } x(0^+)=\lim_{s\to\infty}sX(s)\qquad\text{Final value: } x(\infty)=\lim_{s\to0}sX(s)$$

:::warn The final value theorem has a condition
It holds only if every pole of $sX(s)$ is in the left half-plane. Apply it to an unstable system and it returns a finite number for a response that actually blows up.
:::

## DC gain

The **DC gain** (static gain) of a stable system is the ratio of its steady output to a constant input — the final value of its unit-step response. By the final value theorem:

$$\text{DC gain}=\lim_{s\to0}s\cdot G(s)\cdot\frac1s=G(0)$$

## The first-order system and its pole

$$H(s)=\frac{b}{s+a}\quad\Rightarrow\quad h(t)=b\,e^{-at}\,u(t),\qquad y_{step}(t)=\frac{b}{a}\left(1-e^{-at}\right)$$

The single pole sits at $s=-a$. Move it and watch the impulse and step responses:

@widget first-order

- $a>0$: the pole is in the left half-plane and the response decays. The farther left, the faster.
- $a=0$: a pure integrator, $\tfrac{b}{s}$. Its impulse response is a constant and its step response a ramp.
- $a<0$: the pole is in the right half-plane and the response grows without bound — unstable.

:::example The notes' MATLAB example, G = 5/(s+2)
Impulse response $5e^{-2t}$, starting at 5. Step response $2.5\left(1-e^{-2t}\right)$, settling at the DC gain $G(0)=5/2=2.5$, with time constant $1/2$ s. The impulse response is also the physical meaning of $G$: it is the system's reaction to a short, sharp kick.
:::

@sim first-5s2 | Load 5/(s+2) in the Simulator | Switch between Step and Impulse above the plot. The step response settles at the DC gain 2.5 and reaches 63 % of it at τ = 0.5 s.
`,
  },
  {
    id: 'first-order',
    part: 3,
    title: 'First-order systems',
    short: 'One pole, one time constant, and no overshoot ever.',
    source: 'Lecture 4 · Transient & Steady State Response; Time Domain Analysis',
    minutes: 10,
    practice: 'first-order',
    body: String.raw`
A first-order system has a single real pole. It can only do one thing: approach its final value exponentially. Changing its one parameter changes the speed, never the shape — no overshoot, no oscillation.

## The step response

:::derive From the transfer function to c(t)
1. Take $\dfrac{C(s)}{R(s)}=\dfrac{1}{\tau s+1}$ with a unit step, $R(s)=\dfrac1s$.
2. $C(s)=\dfrac{1}{s(\tau s+1)}=\dfrac{1}{s}-\dfrac{1}{s+1/\tau}$.
3. Invert: $c(t)=1-e^{-t/\tau}$.
:::

## The time constant

At $t=\tau$: $c(\tau)=1-e^{-1}=1-0.37=0.63$. **The time constant is the time to reach 63 % of the final value.** It is measured in seconds, and it is the single number that says how fast the system is. Writing the system as $\dfrac{a}{s+a}$, the time constant is $\tau=\dfrac1a$, and the initial slope of the step response is $\dfrac1\tau=a$.

## Rise time and settling time

:::derive Where 2.2 and 4 come from
1. Solve $c(t)=x$ for $t$: $t=-\tau\ln(1-x)$.
2. 10 %: $t=0.105\tau$. 90 %: $t=2.303\tau$. So $T_r=2.303\tau-0.105\tau\approx 2.2\tau=\dfrac{2.2}{a}$.
3. Within 2 % of final: $e^{-t/\tau}=0.02\Rightarrow t=3.91\tau$. So $T_s\approx 4\tau=\dfrac{4}{a}$.
:::

| Spec | Formula |
|---|---|
| Time constant | $\tau=1/a$ (63 %) |
| Rise time (10 → 90 %) | $T_r=2.2/a$ |
| Settling time (2 %) | $T_s=4/a$ |

## Identifying a system from a measured response

The notes give a measured step response and ask for the transfer function. The method uses two readings: the final value gives the DC gain $K/a$, and the 63 % time gives $\tau=1/a$.

:::example Example 1 — find G(s) from the graph
The response settles at about $0.72$. Then $0.63\times0.72\approx0.45$, reached at $t\approx0.13$ s, so $a=1/0.13\approx7.7$. The DC gain $K/a=0.72$ gives $K\approx5.54$. Result: $G(s)=\dfrac{5.54}{s+7.7}$.
:::

Fit it yourself — drag $K$ and $a$ until the model goes through the measured points:

@widget first-order-fit

@sim first-fit | Load 5.54/(s+7.7) in the Simulator | Check the measured specs: tr ≈ 2.2/7.7 = 0.29 s and ts ≈ 4/7.7 = 0.52 s.
`,
  },
  {
    id: 'second-order',
    part: 3,
    title: 'Second-order systems: ωn and ζ',
    short: 'Two numbers decide the whole shape: how fast, and how much it rings.',
    source: 'Lecture 4 · 1st & 2nd Order Systems; Time Domain Analysis of 2nd Order Systems',
    minutes: 15,
    practice: 'second-order',
    body: String.raw`
With a first-order system, changing the parameter only changes the speed. With a second-order system, changing the parameters can change the **form** of the response: it may creep up like a first-order system, ring and settle, or oscillate forever.

## The standard form

$$\frac{C(s)}{R(s)}=\frac{\omega_n^2}{s^2+2\zeta\omega_ns+\omega_n^2}$$

- $\omega_n$, the **undamped natural frequency**: how fast the system would oscillate with no damping.
- $\zeta$, the **damping ratio**: how strongly the system resists change in its output.

The poles are the roots of the denominator:

$$s_{1,2}=-\zeta\omega_n\pm\omega_n\sqrt{\zeta^2-1}$$

They are complex whenever $\zeta<1$.

:::example Example #1 — read off ωn and ζ
For $\dfrac{4}{s^2+2s+4}$: matching $\omega_n^2=4$ gives $\omega_n=2$ rad/s, and $2\zeta\omega_n=2$ gives $\zeta=0.5$. Likewise Example 2, $\dfrac{36}{s^2+4.2s+36}$, has $\omega_n=6$ and $\zeta=4.2/12=0.35$.
:::

## Four kinds of response

The notes use $\dfrac{9}{s^2+as+9}$ (so $\omega_n=3$) and change only $a=2\zeta\omega_n$:

| $a$ | $\zeta$ | Poles | Response |
|---|---|---|---|
| 9 | 1.5 | $-7.854,\ -1.146$ | **Overdamped**: $c(t)=K_1+K_2e^{-7.854t}+K_3e^{-1.146t}$ |
| 3 | 0.5 | $-1.5\pm j2.598$ | **Underdamped**: $c(t)=K_1+e^{-1.5t}(K_2\cos2.598t+K_3\sin2.598t)$ |
| 0 | 0 | $\pm j3$ | **Undamped**: $c(t)=K_1+K_2\cos3t$ |
| 6 | 1 | $-3,\ -3$ | **Critically damped**: $c(t)=K_1+K_2e^{-3t}+K_3te^{-3t}$ |

@sim under-a3 | Underdamped (a = 3) | Drag the upper pole down onto the real axis: you pass through critical damping into the overdamped case.

@sim over-a9 | Overdamped (a = 9) | Two real poles: the slow one at −1.146 dominates and the response never overshoots.

@sim undamped-a0 | Undamped (a = 0) | Poles on the jω-axis: the mass oscillates forever between 0 and 2.

@sim crit-a6 | Critically damped (a = 6) | The fastest response with no overshoot. Watch the ×2 label: a repeated pole.

## Feel it

Slide $\zeta$ and $\omega_n$. The mass–spring–damper uses $m=1$, $b=2\zeta\omega_n$ and $k=\omega_n^2$, so it is exactly the system on the plot.

@widget damping

:::key What to remember
$\zeta$ sets the **shape** (how much overshoot and ringing). $\omega_n$ sets the **speed** (it stretches the time axis). Increasing $\zeta$ reduces overshoot; past $\zeta=1$ the response becomes sluggish again.
:::

:::try Example 4 / Example 10 — do it yourself
Classify $\dfrac{12}{s^2+8s+12}$, $\dfrac{16}{s^2+8s+16}$ and $\dfrac{20}{s^2+8s+20}$. Compute $\omega_n$ and $\zeta$ for each, then check in the Mastery Lab.
:::
`,
  },
  {
    id: 's-plane',
    part: 3,
    title: 'Reading the s-plane',
    short: 'Distance is ωn, angle is ζ, the real part is the decay rate.',
    source: 'Lecture 4 · Time Domain Analysis (S-Plane)',
    minutes: 9,
    practice: 'second-order',
    body: String.raw`
Every quantity in the second-order formulas has a picture on the s-plane. Once you can see them, you can read a pole-zero map at a glance — and design by placing poles.

For a pole $p=-\sigma+j\omega_d$:

- :au[Distance from the origin] $=|p|=\omega_n$. Poles on the same circle share the same natural frequency.
- :au[Angle] $\theta$ from the negative real axis: $\cos\theta=\zeta$. Poles on the same ray share the same damping ratio.
- :cy[Real part] $\sigma=\zeta\omega_n$: the decay rate of the envelope, which sets the settling time.
- :cy[Imaginary part] $\omega_d=\omega_n\sqrt{1-\zeta^2}$: the **damped** natural frequency, the actual frequency of the ringing.

$$\zeta=\cos\theta,\qquad \sigma=\zeta\omega_n,\qquad \omega_d=\omega_n\sqrt{1-\zeta^2},\qquad \omega_n^2=\sigma^2+\omega_d^2$$

So the s-plane is divided into constant-$\omega_n$ circles and constant-$\zeta$ rays. Underdamped poles have $0^\circ<\theta<90^\circ$ ($0<\zeta<1$); undamped poles sit on the jω-axis ($\theta=90^\circ$, $\zeta=0$); overdamped and critically damped poles are on the negative real axis ($\theta=0$).

:::example A pole at 45°
A vector at $45^\circ$ from the negative real axis gives $\zeta=\cos45^\circ=0.707$ — the ray you will meet again in root-locus design.
:::

@sim ex5-z06 | Load −3 ± j4 (ζ = 0.6, ωn = 5) | The geometry overlay draws |p|, θ, σ and ωd. Drag the pole along its ray: ζ stays fixed and only the speed changes.

:::example Example-4 — double ωn, keep ζ
The closed-loop poles of $\dfrac{4}{s^2+2s+4}$ have $\omega_n=2$, $\zeta=0.5$: $s=-1\pm j1.732$. To double $\omega_n$ with the same $\zeta$, slide out along the same ray to radius 4: $s=-2\pm j3.464$, so the new system is $\dfrac{16}{s^2+4s+16}$. The response keeps its shape and runs twice as fast.
:::

@sim ex4-double | Load the doubled-ωn poles | Compare with Example #1 (4/(s²+2s+4)) in the examples menu: same overshoot, half the peak and settling times.

:::example Example-2 — reading a pole-zero map
The notes' map has poles at $-1$ and $-4$ on the real axis. The denominator is $(s+1)(s+4)=s^2+5s+4$, so $\omega_n=2$ and $\zeta=5/4=1.25$: overdamped.
:::
`,
  },
  {
    id: 'specs',
    part: 3,
    title: 'Time-domain specifications',
    short: 'Rise time, peak time, overshoot and settling time — derived and measured.',
    source: 'Lecture 4 · Time Domain Analysis of 2nd Order Systems',
    minutes: 18,
    practice: 'specs',
    body: String.raw`
For an underdamped system ($0<\zeta<1$) the step response is described by a few numbers:

- **Delay time** $t_d$: first time the response reaches half its final value.
- **Rise time** $t_r$: 10 → 90 % (common for overdamped systems), or 0 → 100 % (normal for underdamped systems — the formula below).
- **Peak time** $t_p$: time to the first peak of the overshoot.
- **Maximum (percent) overshoot** $M_p$: how far the peak exceeds the final value, as a percentage. It directly indicates relative stability.
- **Settling time** $t_s$: time to reach and stay within a band (2 % or 5 %) of the final value.

## The underdamped step response

:::derive c(t) by partial fractions
1. $C(s)=\dfrac{\omega_n^2}{s\,(s^2+2\zeta\omega_ns+\omega_n^2)}=\dfrac1s-\dfrac{s+2\zeta\omega_n}{s^2+2\zeta\omega_ns+\omega_n^2}$.
2. Complete the square: $s^2+2\zeta\omega_ns+\omega_n^2=(s+\zeta\omega_n)^2+\omega_d^2$, with $\omega_d=\omega_n\sqrt{1-\zeta^2}$.
3. Split the numerator: $C(s)=\dfrac1s-\dfrac{s+\zeta\omega_n}{(s+\zeta\omega_n)^2+\omega_d^2}-\dfrac{\zeta\omega_n}{\omega_d}\cdot\dfrac{\omega_d}{(s+\zeta\omega_n)^2+\omega_d^2}$.
4. Invert: $c(t)=1-e^{-\zeta\omega_nt}\left(\cos\omega_dt+\dfrac{\zeta}{\sqrt{1-\zeta^2}}\sin\omega_dt\right)$.
:::

## Rise time (0 → 100 %)

:::derive $t_r=(\pi-\beta)/\omega_d$
1. Set $c(t_r)=1$. Since $e^{-\zeta\omega_nt_r}\neq0$: $\cos\omega_dt_r+\dfrac{\zeta}{\sqrt{1-\zeta^2}}\sin\omega_dt_r=0$.
2. So $\tan\omega_dt_r=-\dfrac{\sqrt{1-\zeta^2}}{\zeta}$.
3. The first positive solution is $\omega_dt_r=\pi-\beta$, where $\beta=\cos^{-1}\zeta$ (the pole angle).
4. $t_r=\dfrac{\pi-\beta}{\omega_d}$.
:::

## Peak time

:::derive $t_p=\pi/\omega_d$
1. At a peak $\dfrac{dc}{dt}=0$. Differentiating and simplifying: $\dfrac{dc}{dt}=\dfrac{\omega_n}{\sqrt{1-\zeta^2}}e^{-\zeta\omega_nt}\sin\omega_dt$.
2. This is zero when $\sin\omega_dt=0$, i.e. $\omega_dt=0,\pi,2\pi,\dots$
3. The first peak (also the largest, for a stable system) is at $t_p=\dfrac{\pi}{\omega_d}=\dfrac{\pi}{\omega_n\sqrt{1-\zeta^2}}$.
:::

## Percent overshoot

:::derive $M_p=e^{-\zeta\pi/\sqrt{1-\zeta^2}}$
1. Substitute $t_p=\pi/\omega_d$: $\cos\pi=-1$ and $\sin\pi=0$.
2. $c(t_p)=1+e^{-\zeta\omega_n\pi/\omega_d}=1+e^{-\zeta\pi/\sqrt{1-\zeta^2}}$.
3. With $c(\infty)=1$: $\%M_p=e^{-\zeta\pi/\sqrt{1-\zeta^2}}\times100\,\%$.
4. Inverting it for design: $\zeta=\dfrac{-\ln(\%OS/100)}{\sqrt{\pi^2+\ln^2(\%OS/100)}}$.
:::

Overshoot depends **only on ζ**. That is why the constant-ζ rays are also constant-overshoot rays.

## Settling time

:::derive $t_s\approx 4/(\zeta\omega_n)$
1. The oscillation lives inside the envelope $1\pm\dfrac{e^{-\zeta\omega_nt}}{\sqrt{1-\zeta^2}}$.
2. Require the envelope to fall to 2 %: $\dfrac{e^{-\zeta\omega_nt_s}}{\sqrt{1-\zeta^2}}=0.02$.
3. Ignoring the $\sqrt{1-\zeta^2}$ factor, $\zeta\omega_nt_s=-\ln0.02=3.91\approx4$.
4. So $t_s\approx\dfrac{4}{\zeta\omega_n}=4T$ (2 %), and $t_s\approx\dfrac{3}{\zeta\omega_n}=3T$ (5 %), where $T=\dfrac{1}{\zeta\omega_n}$.
:::

:::note Formula versus measurement
The envelope is an upper bound, so the real response usually settles a little *earlier* than $4/(\zeta\omega_n)$. The simulator shows both: the solid line is the measured settling time, the dashed cyan line the formula.
:::

## Worked examples from the notes

:::example Example #5 — ζ = 0.6, ωn = 5
$\omega_d=5\sqrt{1-0.36}=4$, $\beta=\cos^{-1}0.6=0.93$ rad.
$t_r=\dfrac{3.141-0.93}{4}=0.55$ s, $\ t_p=\dfrac{\pi}{4}=0.785$ s, $\ M_p=e^{-0.6\pi/0.8}=9.5\,\%$, $\ t_s=\dfrac{4}{3}=1.33$ s (2 %) or $1$ s (5 %).
:::

@sim ex5-z06 | Check Example #5 in the Simulator | The plot labels tp, %OS and ts; the table compares measurement with formula. The measured 2 % settling time is about 1.19 s — earlier than the envelope estimate of 1.33 s.

:::example Example 3 — G = 100/(s²+15s+100)
$\omega_n=10$, $\zeta=0.75$: $T_s=\dfrac{4}{7.5}=0.533$ s, $\%OS=2.838\,\%$, $T_p=\dfrac{\pi}{10\sqrt{1-0.5625}}=0.475$ s.
:::

@sim ex3-100 | Load 100/(s²+15s+100)

:::example Example #6 — choose $K$ and $K_h$
The velocity-feedback system has $\dfrac{C(s)}{R(s)}=\dfrac{K}{s^2+(1+KK_h)s+K}$ (with $J=1$, $B=1$). Required: $M_p=0.2$ and $t_p=1$ s.
1. $M_p=0.2\Rightarrow\zeta=0.456$.
2. $t_p=1\Rightarrow\omega_d=\pi\Rightarrow\omega_n=\dfrac{\pi}{\sqrt{1-0.456^2}}=3.53$.
3. $K=\omega_n^2=12.5$, and $2\zeta\omega_n=1+KK_h\Rightarrow K_h=0.178$.
4. Then $t_r=0.65$ s, $t_s=2.48$ s (2 %) and $1.86$ s (5 %).
:::

@sim ex6-K | Load Example #6 | The measured peak time is 1 s and the overshoot 20 %.

:::example Example #9 — torsional system
$G(s)=\dfrac{1/J}{s^2+\frac{D}{J}s+\frac{K}{J}}$ with $K=5$ N·m/rad, for 20 % overshoot and $T_s=2$ s. 20 % gives $\zeta=0.456$. $T_s=2=\dfrac{4}{\zeta\omega_n}$ gives $2\zeta\omega_n=\dfrac{D}{J}=4$. Since $\omega_n=\sqrt{K/J}$, $\zeta=2\sqrt{J/K}=0.456$, so $J=0.26$ kg·m² and $D=4J=1.04$ N·m·s/rad.
:::

:::key How many specs can you set?
A second-order system has only two free parameters, $\zeta$ and $\omega_n$. So you can meet **two** independent specifications exactly — say overshoot and settling time. The rest follow.
:::
`,
  },
  {
    id: 'design-region',
    part: 3,
    title: 'Designing with specs: the allowable region',
    short: 'Turn %OS and ts limits into a shaded region and put the poles inside it.',
    source: 'Lecture 4 · 1st & 2nd Order Systems (design exercise)',
    minutes: 9,
    practice: 'specs',
    body: String.raw`
Specifications are inequalities, so they carve the s-plane into allowed and forbidden regions. Design then means: put the dominant poles in the allowed region.

- **Overshoot** $\%OS\le$ limit $\Rightarrow\zeta\ge\zeta_{min}$ $\Rightarrow$ the poles must lie inside a wedge around the negative real axis, $|\theta|\le\cos^{-1}\zeta_{min}$.
- **Settling time** $t_s\le$ limit $\Rightarrow\zeta\omega_n\ge4/t_s$ $\Rightarrow$ the poles must lie to the left of the vertical line $\sigma=-4/t_s$.
- **Peak time** $t_p\le$ limit $\Rightarrow\omega_d\ge\pi/t_p$ $\Rightarrow$ the poles must lie above (and below) the horizontal lines $\pm\pi/t_p$.

:::example The exercise in the notes
Specs: $M_p\le0.046$ and 2 % settling time $t_s\le1.43$ s, for the loop with an inner rate-feedback gain $k$:

$$H_{CL}(s)=\frac{Y(s)}{R(s)}=\frac{K}{s^2+(2+Kk)s+K}$$

1. $M_p=0.046\Rightarrow\zeta=0.7$ (the wedge is $\pm45.6^\circ$).
2. $t_s=1.43\Rightarrow\zeta\omega_n=4/1.43=2.80$ (the line $\sigma=-2.80$).
3. So $\omega_n=2.80/0.7=4.0$ and $K=\omega_n^2\approx16$.
4. $2+Kk=2\zeta\omega_n=5.59\Rightarrow k\approx0.225$.
5. Then $t_r=\dfrac{\pi-\cos^{-1}0.7}{\omega_d}=0.82$ s and $t_p=\dfrac{\pi}{\omega_d}=1.10$ s, with $\omega_d=2.86$.
:::

@sim slide47 | Load the design with its allowable region | The green region satisfies both specs. Drag the poles around inside it and outside it and watch %OS and ts.

:::try The sandbox challenges
The Mastery Lab has challenges built on exactly this idea: you are given specs, the allowed region is drawn, and the lab checks your pole placement against the **measured** response as you drag.
:::
`,
  },
  {
    id: 'dominant-poles',
    part: 3,
    title: 'Extra poles, zeros and dominant poles',
    short: 'When the second-order formulas still work — and when they do not.',
    source: 'Lecture 4 · Stability (effects of a third pole and a zero); Introduction to Compensation',
    minutes: 10,
    practice: 'specs',
    body: String.raw`
Real systems rarely have exactly two poles and no zeros. The second-order formulas still work when one complex pair **dominates**: the other poles are much farther left, so their modes die out long before the pair's.

## A third pole

Each pole adds a mode $e^{pt}$. A pole far to the left decays quickly and leaves the pair in charge. A pole close to the pair decays just as slowly and reshapes the whole response — usually slower, with less overshoot.

@widget third-pole

:::key Rule of thumb
If the extra real pole is at least **five times** farther from the jω-axis than the dominant pair ($|p_3|\ge5\zeta\omega_n$), the pair's formulas for $\%OS$, $t_p$ and $t_s$ hold to within a few percent.
:::

## A zero

The notes put it this way: if a system has finite zeros located relatively near the dominant poles, those zeros will significantly affect the transient response. Why? Adding a zero at $s=-z$ to $G(s)$ gives

$$Y_{new}(s)=\left(\frac{s}{z}+1\right)Y(s)\quad\Rightarrow\quad y_{new}(t)=y(t)+\frac1z\,\dot y(t)$$

(with the DC gain kept at 1). The derivative term is large while the response is rising, so a nearby zero adds overshoot and speeds up the rise. A zero far away has $1/z$ small and hardly matters.

@widget zero-effect

:::note Why this matters later
Root-locus design assumes the closed loop has a dominant pair, so that the extra poles and zeros "do not affect the response characteristics very much". When that assumption fails, check the design by simulation — which is exactly what the measured column in the Simulator is for.
:::

@sim third-near | Load a pair with a nearby third pole | Compare the measured %OS with the formula column: they no longer agree, because the pair is not dominant.
`,
  },
];
