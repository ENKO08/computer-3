import type { Lesson } from './types';

export const PART1: Lesson[] = [
  {
    id: 'laplace',
    part: 1,
    title: 'The Laplace transform and the s-plane',
    short: 'Turn differential equations into algebra, and see every pole as a time function.',
    source: 'Lecture 2 · Mathematical Models',
    minutes: 10,
    practice: 'modelling',
    body: String.raw`
A differential equation does describe a system, but it tangles three things together: the input, the output and the system's own coefficients all appear in the same equation. The Laplace transform separates them. After the transform the input, the output and the system are separate factors, and the relationship between them is ordinary algebra.

That is the whole reason we use it: once everything is algebra, we can draw a system as a block, chain blocks together, and read behaviour straight off the location of a few numbers called poles.

## The definition

$$\mathcal{L}\{f(t)\} = F(s) = \int_{0^-}^{\infty} f(t)\,e^{-st}\,dt, \qquad s=\sigma+j\omega$$

The variable $s$ is complex. Its real part $\sigma$ measures growth or decay, and its imaginary part $\omega$ measures oscillation. A useful bonus from the notes: with the transform you only need the initial conditions *before* a discontinuity, not after it.

:::key Every point of the s-plane is a time function
The function $e^{st}=e^{\sigma t}(\cos\omega t + j\sin\omega t)$ decays if $\sigma<0$, grows if $\sigma>0$, and oscillates at $\omega$ rad/s. When a system has a pole at $s=p$, its natural response contains $e^{pt}$. So the position of a pole *is* the shape of part of the response.
:::

@widget modes

## A short table

The pairs you will use most often:

| $f(t)$ | $F(s)$ |
|---|---|
| $\delta(t)$ (unit impulse) | $1$ |
| $u(t)$ (unit step) | $\dfrac{1}{s}$ |
| $t\,u(t)$ (ramp) | $\dfrac{1}{s^2}$ |
| $e^{-at}$ | $\dfrac{1}{s+a}$ |
| $t\,e^{-at}$ | $\dfrac{1}{(s+a)^2}$ |
| $\sin at$ | $\dfrac{a}{s^2+a^2}$ |
| $\cos at$ | $\dfrac{s}{s^2+a^2}$ |
| $e^{-at}\cos\omega t$ | $\dfrac{s+a}{(s+a)^2+\omega^2}$ |
| $e^{-at}\sin\omega t$ | $\dfrac{\omega}{(s+a)^2+\omega^2}$ |

:::example Example #1 — transform of 5 + 4e^{−2t}
1. Write the integral: $F(s)=\int_0^\infty (5+4e^{-2t})e^{-st}\,dt=\int_0^\infty 5e^{-st}\,dt+\int_0^\infty 4e^{-(s+2)t}\,dt$.
2. Each piece is a standard integral: $\int_0^\infty e^{-at}dt = \tfrac1a$ when $\mathrm{Re}(a)>0$.
3. So $F(s)=\dfrac{5}{s}+\dfrac{4}{s+2}$.
4. Over a common denominator: $F(s)=\dfrac{5(s+2)+4s}{s(s+2)}=\dfrac{9s+10}{s(s+2)}$.
:::

:::example Examples #2 and #3 — straight from the table
$F(s)=\dfrac{1}{s+3}$ matches $\dfrac{1}{s+a}$ with $a=3$, so $f(t)=e^{-3t}$.

$F(s)=\dfrac{1}{(s+3)^2}$ matches $\dfrac{1}{(s+a)^2}$, so $f(t)=t\,e^{-3t}$ — a repeated pole multiplies the mode by $t$.
:::

When $F(s)$ is not already in the table, we break it into pieces that are. That is the next lesson.
`,
  },
  {
    id: 'partial-fractions',
    part: 1,
    title: 'Partial fractions and the inverse transform',
    short: 'Split F(s) into simple terms — one per pole — and read off f(t).',
    source: 'Lecture 2 · Mathematical Models',
    minutes: 12,
    practice: 'modelling',
    body: String.raw`
A complicated $F(s)$ is really a sum of simple ones, one for each pole. Partial-fraction expansion finds that sum. Each term then maps to a familiar time function, and $f(t)$ is the sum of those functions.

## First, make it proper

If the numerator's order is at least the denominator's, divide first. The notes' example:

$$F(s)=\frac{s^3+2s^2+6s+7}{s^2+s+5}=s+1+\frac{2}{s^2+s+5}$$

The polynomial part $s+1$ becomes impulses ($\delta'(t)+\delta(t)$); only the proper remainder is expanded.

## Case 1 — real, distinct roots

:::derive F(s) = 2/((s+1)(s+2))
1. Write one term per pole: $F(s)=\dfrac{A_1}{s+1}+\dfrac{A_2}{s+2}$.
2. Cover-up rule: multiply by the pole's factor and set $s$ to the pole. $A_1=(s+1)F(s)\big|_{s=-1}=\dfrac{2}{s+2}\Big|_{s=-1}=2$.
3. Likewise $A_2=(s+2)F(s)\big|_{s=-2}=\dfrac{2}{s+1}\Big|_{s=-2}=-2$.
4. Invert term by term: $f(t)=\left(2e^{-t}-2e^{-2t}\right)u(t)$.
:::

## Case 2 — repeated roots

A pole of multiplicity $m$ needs $m$ terms, with powers $1,\dots,m$. The highest-power coefficient comes from the cover-up rule; the lower ones need derivatives.

:::derive F(s) = 2/((s+1)(s+2)²)
1. $F(s)=\dfrac{A_1}{s+1}+\dfrac{A_2}{(s+2)^2}+\dfrac{A_3}{s+2}$.
2. $A_1=\dfrac{2}{(s+2)^2}\Big|_{s=-1}=2$, and $A_2=\dfrac{2}{s+1}\Big|_{s=-2}=-2$.
3. $A_3=\dfrac{d}{ds}\left[\dfrac{2}{s+1}\right]_{s=-2}=-\dfrac{2}{(s+1)^2}\Big|_{s=-2}=-2$.
4. $f(t)=2e^{-t}-2te^{-2t}-2e^{-2t}$. (The slide prints the middle term without its $t$; the repeated pole needs it.)
:::

## Case 3 — complex roots

Keep a conjugate pair together as one quadratic, then complete the square so it matches the damped sine and cosine entries of the table.

:::derive F(s) = 3/(s(s²+2s+5))
1. $F(s)=\dfrac{A_1}{s}+\dfrac{A_2s+A_3}{s^2+2s+5}$, with $A_1=\dfrac{3}{s^2+2s+5}\Big|_{s=0}=\dfrac35$.
2. Clear fractions and match powers of $s$: $A_2=-\tfrac35$, $A_3=-\tfrac65$.
3. Complete the square: $s^2+2s+5=(s+1)^2+2^2$, and write $s+2=(s+1)+\tfrac12\cdot 2$.
4. $F(s)=\dfrac{3/5}{s}-\dfrac35\left[\dfrac{s+1}{(s+1)^2+2^2}+\dfrac12\cdot\dfrac{2}{(s+1)^2+2^2}\right]$.
5. $f(t)=\dfrac35-\dfrac35e^{-t}\left(\cos 2t+\dfrac12\sin 2t\right)$.
:::

The explorer below does this numerically for the notes' examples — and for anything you type. The dashed curves are the individual terms; the gold curve is their sum.

@widget pf | c3

:::note What the cases mean physically
Each real pole contributes an exponential, each repeated pole a $t\,e^{pt}$ term, and each complex pair a decaying sinusoid. The step response of every linear system is built from exactly these pieces.
:::
`,
  },
  {
    id: 'transfer-functions',
    part: 1,
    title: 'Transfer functions from physical laws',
    short: 'Kirchhoff and Newton give a differential equation; the transform gives G(s).',
    source: 'Lecture 2 · Mathematical Models',
    minutes: 14,
    practice: 'modelling',
    body: String.raw`
Every model starts from a physical law: Kirchhoff's laws for circuits (sum voltages round a loop or currents at a node), Newton's laws for mechanisms (sum forces or torques). That gives a differential equation. The transfer function is what that equation becomes in the s-domain.

## Definition

The **transfer function** is the ratio of the Laplace transform of the output to that of the input, **with all initial conditions zero**. For the general LTI equation

$$a_n\frac{d^nc}{dt^n}+\dots+a_0c(t)=b_m\frac{d^mr}{dt^m}+\dots+b_0r(t)$$

transforming with zero initial conditions gives $(a_ns^n+\dots+a_0)C(s)=(b_ms^m+\dots+b_0)R(s)$, so

$$G(s)=\frac{C(s)}{R(s)}=\frac{b_ms^m+\dots+b_0}{a_ns^n+\dots+a_0},\qquad C(s)=G(s)R(s).$$

Input, system and output are now separate factors — exactly the separation the differential equation could not give us.

## Electrical: the series RLC network

:::derive $V_c(s)/V(s)$ for a series RLC circuit
1. Sum voltages round the loop: $L\dfrac{di}{dt}+Ri+\dfrac1C\displaystyle\int_0^t i\,d\tau=v(t)$.
2. Change to charge, $i=\dfrac{dq}{dt}$: $L\ddot q+R\dot q+\dfrac1Cq=v(t)$.
3. The capacitor voltage is $v_c=q/C$, so $LC\ddot v_c+RC\dot v_c+v_c=v(t)$.
4. Transform with zero initial conditions: $(LCs^2+RCs+1)V_c(s)=V(s)$.
5. $\dfrac{V_c(s)}{V(s)}=\dfrac{1}{LCs^2+RCs+1}=\dfrac{1/LC}{s^2+\frac{R}{L}s+\frac{1}{LC}}$.
:::

@widget rlc-model

## Mechanical: mass, spring and damper

A translational system has the same three kinds of element: two store energy (the mass $M$ and the spring $K$) and one dissipates it (the viscous damper $f_v$).

:::derive X(s)/F(s) for a mass–spring–damper
1. Free-body diagram: the spring pulls back with $Kx$, the damper with $f_v\dot x$, and inertia needs $M\ddot x$.
2. Newton: $M\ddot x+f_v\dot x+Kx=f(t)$.
3. Transform: $(Ms^2+f_vs+K)X(s)=F(s)$.
4. $G(s)=\dfrac{X(s)}{F(s)}=\dfrac{1}{Ms^2+f_vs+K}$.
:::

Compare the two denominators. They have exactly the same form, which is why one simulator can stand in for both. Matching coefficients gives $\omega_n=\sqrt{K/M}$ and $\zeta=\dfrac{f_v}{2\sqrt{KM}}$.

@widget msd-model

## The analogy

| Mechanical | Electrical | Role |
|---|---|---|
| Mass $M$ ($Ms^2$) | Inductor $L$ ($Ls$) | stores kinetic / magnetic energy |
| Damper $f_v$ ($f_vs$) | Resistor $R$ | dissipates energy |
| Spring $K$ | Capacitor $1/C$ ($\tfrac{1}{Cs}$) | stores potential / electric energy |
| Force $f$ | Voltage $v$ | the input |

Rotational systems work the same way with torque in place of force and angular displacement in place of displacement: inertia $J$, viscous friction $D$ and torsional stiffness $K$.

:::try From the notes — "Try the following"
The notes end with two-mass systems (find $X_2(s)/F(s)$). The method is the same: draw a free-body diagram for each mass, write one Newton equation per mass, transform, and eliminate $X_1(s)$. Expect a fourth-order denominator — two masses, two energy stores each.
:::
`,
  },
  {
    id: 'block-diagrams',
    part: 2,
    title: 'Block diagrams and reduction rules',
    short: 'Seven algebraic moves reduce any diagram to a single block.',
    source: 'Lecture 3 · Block Diagrams; Block Diagrams & Signal-Flow Graphs (Golnaraghi & Kuo)',
    minutes: 16,
    practice: 'structure',
    body: String.raw`
A block diagram shows how signals flow between the parts of a system: blocks hold transfer functions, arrows carry signals, summing points add and subtract, and pickoff points copy a signal without changing it. A typical loop has a controller, an actuator, the plant, and a sensor in the feedback path.

## The basic feedback loop

:::derive Why negative feedback gives G/(1+GH)
1. The error is the reference minus the measured output: $E(s)=R(s)-H(s)Y(s)$.
2. The forward path gives $Y(s)=G(s)E(s)=G(s)R(s)-G(s)H(s)Y(s)$.
3. Collect $Y$: $Y(s)\,[1+G(s)H(s)]=G(s)R(s)$.
4. $\dfrac{Y(s)}{R(s)}=\dfrac{G(s)}{1+G(s)H(s)}$. With positive feedback the sign flips: $\dfrac{G}{1-GH}$.
:::

## The reduction rules

Each rule rewrites part of a diagram without changing any signal. Everything else in reduction is choosing the order to apply them.

@widget block-rules

## A worked reduction

This is Example 1(b) from the notes. Step through it, then compare with Mason's formula, which reaches the same answer without redrawing anything.

@widget block-example

:::key A strategy that always works
Remove the innermost loops first. When two loops overlap, move a summing or pickoff point (rules 2–5) until one loop sits entirely inside the other, then eliminate it with rule 6.
:::

## Two inputs: superposition

The notes' Example 2 has a reference $R$ and a disturbance $N$. Because the system is linear, find each effect separately and add:

$$Y=Y_1+Y_2=\left.Y\right|_{N=0}+\left.Y\right|_{R=0}=T_1R+T_2N$$

Set $N=0$ and reduce to get $T_1$; set $R=0$ and reduce again (now with $N$ as the input) to get $T_2$. In the notes' example both share the same denominator $1+G_2H_1+G_1G_2+G_1G_3+G_1G_2G_3H_1$ — the loops of a system do not depend on where the input enters.
`,
  },
  {
    id: 'signal-flow',
    part: 2,
    title: "Signal-flow graphs and Mason's gain formula",
    short: 'Find any transfer function in one step by listing paths and loops.',
    source: 'Lecture 3 · Block Diagrams & Signal-Flow Graphs (Golnaraghi & Kuo)',
    minutes: 15,
    practice: 'structure',
    body: String.raw`
A signal-flow graph is a block diagram stripped to its skeleton. Signals become **nodes**, blocks become **branches** with a gain, and a signal travels only in the direction of the arrow. A node adds up everything that enters it and sends that sum out along every leaving branch.

## Vocabulary

- **Input node (source)**: only outgoing branches. **Output node (sink)**: only incoming branches. Any non-input node can be made an output; a non-input node cannot be made an input.
- **Path**: a continuous run of branches in the arrow direction.
- **Forward path**: from the input to the output, visiting no node twice. Its **gain** is the product of its branch gains.
- **Loop**: a path that starts and ends on the same node, visiting no other node twice.
- **Non-touching loops**: loops with no node in common.

## Mason's gain formula

$$M=\frac{y_{out}}{y_{in}}=\sum_{k=1}^{N}\frac{M_k\Delta_k}{\Delta}$$

$$\Delta = 1-\sum L_i+\sum L_iL_j-\sum L_iL_jL_k+\cdots$$

Here the second sum is over pairs of non-touching loops, the third over triples, and so on. $\Delta_k$ is $\Delta$ computed only from the loops that do **not** touch the $k$th forward path.

:::derive How to apply it
1. List every forward path and its gain $M_k$.
2. List every loop and its gain $L_i$.
3. Find all pairs (then triples, …) of loops that do not touch.
4. Build $\Delta$ with alternating signs.
5. For each path, delete the loops it touches to get $\Delta_k$.
6. Combine: $M=\sum M_k\Delta_k/\Delta$.
:::

The lab below does exactly these steps on the graphs from the notes and traces each item on the graph when you click it.

@widget mason | fig333

:::example Reading Figure 3-33
Two forward paths: $G_1G_2G_3G_4$ and $G_1G_5$. Four loops: $-G_1H_1$, $-G_3H_2$, $-G_1G_2G_3H_3$ and the self-loop $-H_4$. Four pairs of loops do not touch, and one triple ($-G_1H_1$, $-G_3H_2$, $-H_4$). Path 2 ($G_1G_5$) misses the loop $-G_3H_2$, so $\Delta_2=1+G_3H_2$, which gives the notes' result:

$$\frac{y_7}{y_1}=\frac{G_1G_2G_3G_4+G_1G_5(1+G_3H_2)}{\Delta}$$
:::

## When every loop touches every path

If all loops touch each other and every forward path, every $\Delta_k=1$ and $\Delta=1-\sum L_i$:

$$M=\frac{\sum \text{forward path gains}}{1-\sum \text{loop gains}}$$

That is the case for the block-diagram graph (Figure 3-34) — switch to it above. Mason also gives the error signal, because $E$ is just another node:

$$\frac{E}{R}=\frac{1+G_1G_2H_1+G_2G_3H_2+G_4H_2}{\Delta}$$

Only the loops that miss node $E$ survive in its $\Delta_1$.

:::note Outputs at non-input nodes
To find a ratio between two internal nodes, divide two Mason results that share the same input — the $\Delta$s cancel:

$$\frac{y_{out}}{y_2}=\frac{y_{out}/y_{in}}{y_2/y_{in}}$$
:::
`,
  },
];
