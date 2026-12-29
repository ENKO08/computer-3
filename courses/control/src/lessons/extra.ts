import type { Lesson } from './types';

// Midsem-focused lessons: RLC modelling with impedances, block-diagram practice, and
// "finding the time" from a feedback diagram. They slot into Parts 1–3 (see index.ts).

export const RLC_LESSON: Lesson = {
  id: 'rlc-impedance',
  part: 1,
  title: 'Modelling RLC circuits with impedances',
  short: 'R, Ls and 1/(Cs): solve any RLC circuit with the voltage divider, then read off ωn and ζ.',
  source: 'Lecture 2 · Mathematical Models (electrical networks)',
  minutes: 18,
  practice: 'midsem-rlc',
  body: String.raw`
The previous lesson found $V_c(s)/V(s)$ for a series RLC circuit by writing a differential equation and transforming it. That always works, but it is slow and easy to get wrong. With zero initial conditions there is a much faster route: in the s-domain every element behaves like a resistor whose value depends on $s$. Then the whole circuit can be solved with series, parallel and voltage-divider rules — plain algebra.

## Impedance

The **impedance** of an element is $Z(s)=\dfrac{V(s)}{I(s)}$, its voltage over its current in the s-domain.

| Element | Time-domain law | Impedance $Z(s)$ | In plain words |
|---|---|---|---|
| Resistor $R$ | $v=Ri$ | $R$ | the same at every frequency |
| Inductor $L$ | $v=L\dfrac{di}{dt}$ | $Ls$ | fights change: large when $s$ is large |
| Capacitor $C$ | $i=C\dfrac{dv}{dt}$ | $\dfrac{1}{Cs}$ | blocks steady current: infinite at $s=0$ |

The inductor's $Ls$ is just the Laplace rule "differentiate = multiply by $s$". The capacitor's $1/(Cs)$ is "integrate = divide by $s$".

## The rules you already know

- **Series:** impedances add. $Z=Z_1+Z_2$.
- **Parallel:** $\dfrac{1}{Z}=\dfrac{1}{Z_1}+\dfrac{1}{Z_2}$, or for two elements $Z=\dfrac{Z_1Z_2}{Z_1+Z_2}$.
- **Voltage divider:** the voltage across one impedance in a series chain is $V_{out}=\dfrac{Z_{out}}{Z_{total}}\,V_{in}$.
- **Current through a series chain:** $I=\dfrac{V}{Z_{total}}$.

## The routine

1. **Redraw in the s-domain**: $R\to R$, $L\to Ls$, $C\to\dfrac{1}{Cs}$, sources become $V(s)$ or $I(s)$.
2. **Mark the output**: which voltage (across which element), or which current.
3. **Choose the tool**: one loop → voltage divider; elements in parallel → combine them first; two loops → nodal or mesh analysis.
4. **Write the ratio and clear the small fractions** — multiply top and bottom by whatever removes the $\tfrac{1}{Cs}$ terms.
5. **Tidy**: make the coefficient of $s^2$ equal to 1, then read $\omega_n$ and $\zeta$ from $s^2+2\zeta\omega_ns+\omega_n^2$.

## Example 1 · series RLC, voltage across C

@widget circuit | series:vc:s

:::derive $V_C(s)/V(s)$ by the voltage divider
1. Total impedance of the loop: $Z(s)=R+Ls+\dfrac{1}{Cs}$.
2. Divider: $\dfrac{V_C}{V}=\dfrac{1/(Cs)}{R+Ls+\frac{1}{Cs}}$.
3. Multiply top and bottom by $Cs$: $\dfrac{V_C}{V}=\dfrac{1}{LCs^2+RCs+1}$.
4. Divide top and bottom by $LC$: $\dfrac{V_C}{V}=\dfrac{1/LC}{s^2+\frac{R}{L}s+\frac{1}{LC}}$ — the same answer as the differential-equation route, in four lines.
:::

:::worked With R = 2 Ω, L = 1 H, C = 0.2 F
1. Substitute: $\dfrac{V_C}{V}=\dfrac{1/(0.2)}{s^2+2s+1/(0.2)}=\dfrac{5}{s^2+2s+5}$.
2. Match: $\omega_n^2=5\Rightarrow\omega_n=2.236$ rad/s, and $2\zeta\omega_n=2\Rightarrow\zeta=0.447$ — underdamped.
3. For a 1 V step: $\omega_d=\sqrt{5-1}=2$ rad/s, $t_p=\dfrac{\pi}{2}=1.57$ s, $\%OS=e^{-\zeta\pi/\sqrt{1-\zeta^2}}\times100=20.8\,\%$, $t_s=\dfrac{4}{\zeta\omega_n}=4$ s.
:::

In general, matching gives

$$\omega_n=\frac{1}{\sqrt{LC}},\qquad \zeta=\frac{R}{2}\sqrt{\frac{C}{L}}.$$

So the resistor is the only damping: $R=0$ means $\zeta=0$ and the circuit rings for ever.

## The same circuit, a different output

The examiner can ask for any voltage or the current. Only the top of the divider changes:

| Output | Ratio | Transfer function |
|---|---|---|
| $V_C$ | $\dfrac{1/Cs}{Z}$ | $\dfrac{1/LC}{s^2+\frac RLs+\frac1{LC}}$ |
| $V_R$ | $\dfrac{R}{Z}$ | $\dfrac{\frac RLs}{s^2+\frac RLs+\frac1{LC}}$ |
| $V_L$ | $\dfrac{Ls}{Z}$ | $\dfrac{s^2}{s^2+\frac RLs+\frac1{LC}}$ |
| $I$ | $\dfrac{1}{Z}$ | $\dfrac{\frac1Ls}{s^2+\frac RLs+\frac1{LC}}$ |

:::key The denominator never changes
Whatever output you choose, the poles are the same — they belong to the circuit, not to where you put the voltmeter. The output only adds zeros (here at $s=0$), which change how much of each motion you see.
:::

Try every output and watch the step response change while the poles stay put:

@widget rlc-bench

## Example 2 · parallel RLC driven by a current source

@widget circuit | parallel:v:s

:::derive V(s)/I(s) for R, L and C in parallel
1. In parallel the admittances (one over impedance) add: $\dfrac{1}{Z}=\dfrac1R+\dfrac{1}{Ls}+Cs$.
2. So $\dfrac{V}{I}=Z=\dfrac{1}{\frac1R+\frac1{Ls}+Cs}$.
3. Multiply top and bottom by $Ls$: $Z=\dfrac{Ls}{\frac{Ls}{R}+1+LCs^2}$.
4. Divide by $LC$: $\dfrac{V}{I}=\dfrac{\frac1Cs}{s^2+\frac{1}{RC}s+\frac{1}{LC}}$.
:::

With $R=1$ Ω, $L=0.5$ H and $C=0.5$ F:

$$\frac{V}{I}=\frac{2s}{s^2+2s+4},\qquad \omega_n=2,\quad \zeta=0.5.$$

Here a **bigger** $R$ means **less** damping, because $\zeta=\dfrac{1}{2R}\sqrt{\dfrac LC}$ — the opposite of the series circuit.

## Example 3 · inductor in series with R ∥ C

@widget circuit | l-rc:vo:s

:::derive $V_o(s)/V(s)$
1. Combine the parallel pair first: $Z_p=\dfrac{R\cdot\frac{1}{Cs}}{R+\frac{1}{Cs}}=\dfrac{R}{RCs+1}$.
2. Divider: $\dfrac{V_o}{V}=\dfrac{Z_p}{Ls+Z_p}=\dfrac{\frac{R}{RCs+1}}{Ls+\frac{R}{RCs+1}}$.
3. Multiply top and bottom by $RCs+1$: $\dfrac{V_o}{V}=\dfrac{R}{RLCs^2+Ls+R}$.
4. Divide by $RLC$: $\dfrac{V_o}{V}=\dfrac{1/LC}{s^2+\frac{1}{RC}s+\frac{1}{LC}}$.
:::

With $R=2$ Ω, $L=1$ H and $C=0.5$ F:

$$\frac{V_o}{V}=\frac{2}{s^2+s+2},\qquad \omega_n=1.414,\quad \zeta=0.354\quad(\text{about }30\,\%\text{ overshoot}).$$

## Example 4 · two RC sections (loading)

@widget circuit | two-rc:v2:s

It is tempting to say "each section is $\tfrac{1}{RCs+1}$, so the pair is the product". That is **wrong**: the second section draws current from the first and changes its voltage. This is called **loading**. Use nodal analysis instead.

:::derive V₂(s)/V(s) with nodal analysis
1. Unknown node voltages: $V_A$ (between the sections) and $V_2$ (the output).
2. KCL at the output node: $\dfrac{V_2-V_A}{R_2}+C_2sV_2=0\;\Rightarrow\;V_A=V_2(1+R_2C_2s)$.
3. KCL at node A: $\dfrac{V_A-V}{R_1}+C_1sV_A+\dfrac{V_A-V_2}{R_2}=0$.
4. Substitute and collect: $\dfrac{V_2}{V}=\dfrac{1}{R_1C_1R_2C_2s^2+(R_1C_1+R_2C_2+R_1C_2)s+1}$.
5. With every $R=1$ Ω and $C=1$ F: $\dfrac{V_2}{V}=\dfrac{1}{s^2+3s+1}$, not $\dfrac{1}{(s+1)^2}=\dfrac{1}{s^2+2s+1}$. The extra $R_1C_2$ term is the loading.
:::

## First-order circuits

One energy store gives one pole:

@widget circuit | rc:vc:s

$$\frac{V_C}{V}=\frac{1/(Cs)}{R+1/(Cs)}=\frac{1}{RCs+1}=\frac{1/RC}{s+1/RC},\qquad \tau=RC$$

and for a resistor and inductor in series, $\dfrac{I}{V}=\dfrac{1}{R+Ls}=\dfrac{1/L}{s+R/L}$ with $\tau=L/R$. Then $T_r=2.2\tau$ and $T_s=4\tau$, exactly as in the first-order lesson.

:::warn Three slips that cost marks
- Writing the capacitor as $Cs$ instead of $\dfrac{1}{Cs}$.
- Forgetting to make the $s^2$ coefficient 1 before reading $\omega_n$ and $\zeta$.
- Multiplying the transfer functions of two sections that load each other.
:::
`,
};

export const BD_PRACTICE_LESSON: Lesson = {
  id: 'bd-practice',
  part: 2,
  title: 'Reducing feedback diagrams, step by step',
  short: 'A routine that works on every exam diagram, with eight fully worked reductions.',
  source: 'Lecture 3 · Block Diagrams (reduction rules and examples)',
  minutes: 22,
  practice: 'midsem-bd',
  body: String.raw`
Exam diagrams look different every time, but they are built from the same few pieces: blocks in a row, blocks side by side, loops inside loops, and the occasional loop that overlaps another. Learn one routine and apply it the same way each time.

## The routine

1. **Label** every summing point and pickoff point, and write the sign on every arrow that enters a summing point.
2. **Merge blocks in a row** (multiply) and **blocks side by side** that meet at a summing point (add), wherever nothing joins or leaves in between.
3. **Find an innermost loop** — one with no other summing or pickoff point inside it — and replace it with $\dfrac{G}{1+GH}$ (negative feedback) or $\dfrac{G}{1-GH}$ (positive feedback).
4. **If two loops overlap**, move a pickoff point or a summing point past a block so that one loop sits inside the other:
   moving a pickoff point **forward** past $G$ divides its branch by $G$; moving it **backward** multiplies by $G$; for summing points it is the other way round.
5. **Repeat** until one block is left. Clear fractions inside fractions by multiplying top and bottom by the small denominator.
6. **Check** with Mason's formula, or with a limit: if every $H\to0$, the answer must become the forward path alone.

:::key A shortcut worth knowing
When every loop touches every other loop **and** the forward path (very common in exams — for instance when all the feedback paths come from the output),

$$\frac{C}{R}=\frac{\text{product of the forward blocks}}{1-\sum(\text{loop gains})}$$

where a loop gain includes its sign: a negative-feedback loop round $G_2G_3$ with $H_1$ has loop gain $-G_2G_3H_1$. This is Mason's formula with nothing to cancel.
:::

## Worked reductions

Each one is a stepper — press **Next step** and watch the diagram shrink. Try each step yourself before you press.

### 1 · One loop

@widget bd-walk | bd1

### 2 · An inner loop inside an outer loop

@widget bd-walk | bd2

### 3 · Three nested loops, all from the output

@widget bd-walk | bd3

### 4 · Blocks in parallel inside a loop

@widget bd-walk | bd4

### 5 · A positive-feedback loop

@widget bd-walk | bd5

### 6 · Overlapping loops: move a pickoff point

@widget bd-walk | bd6

### 7 · A feedforward path into the middle: move a summing point

@widget bd-walk | bd7

### 8 · Two inputs: reference and disturbance

@widget bd-walk | bd8

:::warn Where marks are usually lost
- A **plus** sign on a feedback path (positive feedback) turns $1+GH$ into $1-GH$.
- A feedback path with **no block** is unity: $H=1$, not $H=0$.
- After moving a pickoff point, forgetting to divide (or multiply) by the block you moved it past.
- Treating overlapping loops as if they were nested. Check: does one loop contain the other's summing **and** pickoff point?
- Leaving fractions inside fractions — finish the algebra, so the denominator is $1+\dots$ with no small fractions left.
:::

Every one of these diagrams, and more, is waiting in the Mastery Lab with a check for your answer — type it the way you would write it on paper, for example :cy[G1G2/(1+G1H1+G1G2)].
`,
};

export const FIND_TIME_LESSON: Lesson = {
  id: 'find-the-time',
  part: 3,
  title: 'From a block diagram to the time response',
  short: 'Exam style: reduce the diagram, match ζ and ωn, then rise, peak and settling time — and c(t).',
  source: 'Lecture 3 · Block Diagrams; Lecture 4 · Time Domain Analysis of 2nd Order Systems',
  minutes: 20,
  practice: 'midsem-time',
  body: String.raw`
A very common exam question reads: *"For the system shown, find the rise time, peak time, maximum overshoot and settling time for a unit step input."* The diagram is there to hide a standard second-order system. Once you have uncovered it, every time comes from two numbers, $\zeta$ and $\omega_n$.

## The routine

1. **Reduce the diagram** to one block: $T(s)=\dfrac{C(s)}{R(s)}$. Use the closed-loop $T$, never the open-loop $G$.
2. **Tidy the denominator** so it reads $s^2+as+b$ (divide through if the $s^2$ coefficient is not 1).
3. **Match** with $s^2+2\zeta\omega_ns+\omega_n^2$: $\;\omega_n=\sqrt b$, $\;\zeta=\dfrac{a}{2\omega_n}$.
4. **Check $\zeta$.** Below 1: underdamped, use the formulas below. At or above 1: no overshoot and no peak time.
5. **Work out the geometry**: $\sigma=\zeta\omega_n$, $\;\omega_d=\omega_n\sqrt{1-\zeta^2}$, $\;\beta=\cos^{-1}\zeta$ (in radians).
6. **Compute the times**, and the final value $c(\infty)=T(0)$.

| Quantity | Formula | Depends on |
|---|---|---|
| Rise time (0 → 100 %) | $t_r=\dfrac{\pi-\beta}{\omega_d}$ | $\zeta,\omega_n$ |
| Peak time | $t_p=\dfrac{\pi}{\omega_d}$ | $\zeta,\omega_n$ |
| Percent overshoot | $\%OS=e^{-\zeta\pi/\sqrt{1-\zeta^2}}\times100$ | $\zeta$ only |
| Settling time (2 %) | $t_s=\dfrac{4}{\sigma}=\dfrac{4}{\zeta\omega_n}$ | $\sigma$ only |
| Settling time (5 %) | $t_s=\dfrac{3}{\zeta\omega_n}$ | $\sigma$ only |
| Time response | $c(t)=c(\infty)\left[1-e^{-\sigma t}\left(\cos\omega_dt+\dfrac{\zeta}{\sqrt{1-\zeta^2}}\sin\omega_dt\right)\right]$ | all |

## Example 1 · unity feedback

@widget bd | ft1-0

:::worked G(s) = 25/(s(s+6)) with unity feedback
1. Reduce: $T=\dfrac{G}{1+G}=\dfrac{25}{s(s+6)+25}=\dfrac{25}{s^2+6s+25}$.
2. Match: $\omega_n^2=25\Rightarrow\omega_n=5$ rad/s; $\;2\zeta\omega_n=6\Rightarrow\zeta=0.6$.
3. Geometry: $\sigma=3$, $\;\omega_d=5\sqrt{1-0.36}=4$ rad/s, $\;\beta=\cos^{-1}0.6=0.927$ rad. The poles are at $-3\pm j4$.
4. Times: $t_r=\dfrac{\pi-0.927}{4}=0.554$ s, $\;t_p=\dfrac{\pi}{4}=0.785$ s, $\;\%OS=e^{-0.6\pi/0.8}\times100=9.48\,\%$, $\;t_s=\dfrac43=1.33$ s.
5. Response: $\dfrac{\zeta}{\sqrt{1-\zeta^2}}=\dfrac{0.6}{0.8}=0.75$, so $c(t)=1-e^{-3t}(\cos4t+0.75\sin4t)$, and $c(\infty)=T(0)=1$.
:::

@sim ex5-z06 | See it in the Simulator | Poles at −3 ± j4 are this system: ζ = 0.6, ωn = 5. Compare the measured tp, %OS and ts with the hand calculation.

## Try the routine live

Pick a diagram, move the slider, and watch every step of the calculation — and the response — update together.

@widget find-time | k

## Example 2 · a sensor in the feedback path

@widget bd | ft2-0

:::worked G(s) = 4/(s(s+2)) with H = 0.5
1. Reduce: $T=\dfrac{G}{1+GH}=\dfrac{4}{s(s+2)+4(0.5)}=\dfrac{4}{s^2+2s+2}$.
2. Match: $\omega_n=\sqrt2=1.414$, $\;\zeta=\dfrac{2}{2\sqrt2}=0.707$.
3. $\omega_d=\sqrt2\sqrt{1-0.5}=1$ rad/s, $\;\sigma=1$, $\;\beta=\cos^{-1}0.707=\pi/4$.
4. $t_r=\dfrac{\pi-\pi/4}{1}=2.36$ s, $\;t_p=\pi=3.14$ s, $\;\%OS=e^{-\pi}\times100=4.32\,\%$, $\;t_s=4$ s.
5. The final value is $T(0)=\dfrac42=2$, **not 1**: $c(t)=2\left[1-e^{-t}(\cos t+\sin t)\right]$. The overshoot is measured from 2.
:::

## Example 3 · rate (tachometer) feedback

@widget bd | ft3-0

An inner loop feeds back $K_ts$ — a signal proportional to the output's speed. It adds damping without changing $\omega_n$.

:::worked Forward 10/(s(s+1)), inner feedback Kₜs, outer unity
1. Inner loop: $\dfrac{\frac{10}{s(s+1)}}{1+\frac{10}{s(s+1)}K_ts}=\dfrac{10}{s(s+1)+10K_ts}=\dfrac{10}{s(s+1+10K_t)}$.
2. Outer unity loop: $T=\dfrac{10}{s^2+(1+10K_t)s+10}$.
3. Without the tachometer ($K_t=0$): $\omega_n=\sqrt{10}=3.16$, $\zeta=\dfrac{1}{2\sqrt{10}}=0.158$ — about **60 %** overshoot and $t_s=8$ s.
4. For $\zeta=0.5$: $1+10K_t=2(0.5)(3.162)=3.162$, so $K_t=0.216$. Then $\%OS=16.3\,\%$, $t_p=\dfrac{\pi}{3.162\sqrt{0.75}}=1.15$ s and $t_s=\dfrac{4}{1.581}=2.53$ s.
:::

The notes' Example #6 (choose $K$ and $K_h$ for $M_p=0.2$ and $t_p=1$ s) is the same structure, solved backwards.

@widget find-time | kt

## Example 4 · an inner loop that is not rate feedback

@widget bd | ft7-0

:::worked Inner feedback 0.4 around 10/(s+1), then 1/s, outer unity
1. Inner loop: $\dfrac{10/(s+1)}{1+0.4\cdot10/(s+1)}=\dfrac{10}{s+1+4}=\dfrac{10}{s+5}$.
2. Cascade with $\tfrac1s$: $\dfrac{10}{s(s+5)}$. Outer unity loop: $T=\dfrac{10}{s^2+5s+10}$.
3. $\omega_n=3.16$, $\zeta=\dfrac{5}{2(3.162)}=0.791$, $\omega_d=3.162\sqrt{1-0.625}=1.94$ rad/s.
4. $t_r=\dfrac{\pi-0.659}{1.94}=1.28$ s, $\;t_p=1.62$ s, $\;\%OS=1.73\,\%$, $\;t_s=\dfrac{4}{2.5}=1.6$ s.
:::

## First-order loops

If the closed loop has a single pole, $T=\dfrac{b}{s+a}$, there is no overshoot and no peak time. The only time is the time constant $\tau=\tfrac1a$.

:::worked K = 4 in front of 1/(s+2), unity feedback
$T=\dfrac{4}{s+2+4}=\dfrac{4}{s+6}$, so $\tau=\tfrac16=0.167$ s, $T_r=2.2\tau=0.367$ s, $T_s=4\tau=0.667$ s. The final value is $T(0)=\tfrac46=0.667$, so a unit step leaves a steady-state error of $\tfrac13$ — a preview of the steady-state error lessons.
:::

:::warn Traps in "find the time" questions
- Using the open-loop $G(s)$ instead of the closed-loop $T(s)$. Always reduce first.
- Reading $\zeta$ before making the $s^2$ coefficient 1: $2s^2+4s+8$ must become $s^2+2s+4$.
- Forgetting the 2 in $2\zeta\omega_n$.
- Putting $\beta$ in degrees into $t_r=(\pi-\beta)/\omega_d$. Use radians.
- Assuming the final value is 1. It is $T(0)$.
- Using these formulas when $\zeta\ge1$: there is no overshoot, and $t_r$ must be found as 10 → 90 %.
:::

When you are ready, the Mastery Lab has a full set of these, each with a step-by-step solution you can open one step at a time.
`,
};
