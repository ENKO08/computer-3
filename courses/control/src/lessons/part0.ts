import type { Lesson } from './types';

// Part 0 — the basic ideas the lecture notes assume. Written for a first read, from the ground up.
export const PART0: Lesson[] = [
  {
    id: 'f-control',
    part: 0,
    title: 'What a control system is',
    short: 'The thing you control, the controller, and the loop that measures and corrects.',
    source: 'Lecture 3 · Block Diagrams (the parts of a loop); Lecture 4 · Stability (open versus closed loop)',
    minutes: 8,
    practice: 'foundations',
    body: String.raw`
A control system makes something behave the way you want: keep a room at 22 °C, a car at 80 km/h, a motor shaft at 30°. Every control system has the same few parts, and learning their names now makes every later diagram easier to read.

| Name | What it is | Heater example |
|---|---|---|
| **Plant** | the thing being controlled | the room |
| **Reference** $R$ (input) | what you want | 22 °C |
| **Output** $C$ (or $Y$) | what you actually get | the room temperature |
| **Controller** | decides what to do | the thermostat's electronics |
| **Actuator** | does it | the heater |
| **Sensor** | measures the output | the thermometer |
| **Disturbance** $D$ | an outside push you did not ask for | a door opening |
| **Error** $E=R-C$ | how far off you are | 22 °C − 19 °C = 3 °C |

## Open loop: decide in advance, never check

An open-loop system works out its input beforehand and applies it without ever looking at the result. A toaster runs for a fixed time; a washing machine runs a fixed programme.

@widget bd | f-open

It works only if you know the plant exactly and nothing disturbs it. Burn the toast once and the toaster will happily burn the next slice too.

## Closed loop: measure, compare, correct

A closed-loop system measures the output, compares it with the reference, and acts on the difference — the **error**. That is what a thermostat does, and what you do when you steer a bicycle.

@widget bd | f-closed

:::key The minus sign is the whole idea
The summing point subtracts the measured output from the reference. If the output gets too big, the error shrinks or goes negative, and the controller pushes less. That self-correcting behaviour is **negative feedback**.
:::

Try it. The purple curve never looks at the room; the gold curve does.

@widget open-closed

## What feedback buys, and what it costs

- **It rejects disturbances.** Open the door: the closed-loop room recovers almost completely.
- **It tolerates changes in the plant.** Weaken the heater by a third: the open-loop room settles a third too cold; the closed-loop room barely notices.
- **It can make the system faster.** A bigger gain $K$ drives the output to the target more quickly.
- **The price:** you need a sensor, and if the correction is too aggressive the loop can overshoot, oscillate or even run away — it can become **unstable**. Much of this course is about getting the benefits without that cost.

:::note Where the maths comes in
Each box in those diagrams will become a **transfer function**, and the whole loop collapses to one formula, $\dfrac{C}{R}=\dfrac{G}{1+GH}$. You will derive it in the block-diagram lesson. For now, the picture is enough: forward through the controller and plant, back through the sensor, and a minus sign where they meet.
:::
`,
  },
  {
    id: 'f-complex',
    part: 0,
    title: 'Complex numbers, the parts you need',
    short: 'j, magnitude and angle, conjugates, and Euler’s formula — why a complex pole means oscillation.',
    source: 'Lecture 2 · Mathematical Models (Laplace); Lecture 4 · second-order poles',
    minutes: 12,
    practice: 'foundations',
    body: String.raw`
Systems that oscillate — a bouncing suspension, a ringing circuit — have poles that are complex numbers. You cannot read a second-order response without them, so here is everything the course uses, and nothing more.

## The number j

There is no real number whose square is negative, so we invent one: $j$, with

$$j^2=-1.$$

Engineers write $j$ because $i$ already means current. Square roots of negative numbers are now easy: $\sqrt{-16}=\sqrt{16}\,\sqrt{-1}=4j$.

A **complex number** has a real part and an imaginary part: $z=a+jb$. For $z=-3+4j$ the real part is $-3$ and the imaginary part is $4$.

## A complex number is a point

Plot the real part across and the imaginary part up. Every complex number is a point on this plane — and in a few lessons this exact plane becomes the **s-plane**, where poles live.

@widget complex

## Arithmetic

- **Add:** add the real parts and the imaginary parts. $(3+2j)+(1+j)=4+3j$.
- **Multiply:** multiply out the brackets and replace $j^2$ by $-1$.

$$(3+2j)(1+j)=3+3j+2j+2j^2=3+5j-2=1+5j$$

- **Conjugate:** flip the sign of the imaginary part, $\bar z=a-jb$. A number times its conjugate is always real: $z\bar z=a^2+b^2$.

:::note Why poles come in pairs
A polynomial with real coefficients that has $-3+4j$ as a root also has $-3-4j$. Complex poles always arrive as conjugate pairs, mirror images across the real axis — you will see this on every s-plane in the course.
:::

## Magnitude and angle

The distance from the origin is the **magnitude**, and the direction is the **angle**:

$$|z|=\sqrt{a^2+b^2},\qquad \theta=\tan^{-1}\frac{b}{a}\quad(\text{add }180^\circ\text{ if }a<0).$$

So $z=|z|\,(\cos\theta+j\sin\theta)$. For $z=-3+4j$: $|z|=\sqrt{9+16}=5$, and since $a<0$, $\theta=180^\circ-53.13^\circ=126.87^\circ$.

When you multiply two complex numbers, their **magnitudes multiply and their angles add**. Multiplying by $j$ (magnitude 1, angle 90°) is simply a quarter turn — switch the explorer to "multiply" and watch.

## Euler's formula: why j means oscillation

$$e^{j\theta}=\cos\theta+j\sin\theta$$

As $\theta$ grows, $e^{j\theta}$ walks round a circle of radius 1. Now take any complex number $s=\sigma+j\omega$ and look at $e^{st}$:

$$e^{st}=e^{(\sigma+j\omega)t}=\underbrace{e^{\sigma t}}_{\text{grow or decay}}\;\underbrace{(\cos\omega t+j\sin\omega t)}_{\text{oscillate at }\omega}$$

:::key One line that explains the s-plane
The real part $\sigma$ decides whether the motion decays ($\sigma<0$) or grows ($\sigma>0$). The imaginary part $\omega$ decides how fast it oscillates. A pole at $s=-3\pm 4j$ therefore means "oscillate at 4 rad/s while dying away like $e^{-3t}$".
:::

:::worked Looking ahead — the pole of s² + 6s + 25
That polynomial's roots are $-3\pm 4j$. Their magnitude, $5$, will be called the **natural frequency** $\omega_n$. The cosine of the angle they make with the negative real axis, $3/5=0.6$, will be called the **damping ratio** $\zeta$. Magnitude and angle are not just geometry — they are the two numbers that describe a second-order system.
:::
`,
  },
  {
    id: 'f-roots',
    part: 0,
    title: 'Polynomials, roots and completing the square',
    short: 'Poles are roots. The quadratic formula, the discriminant, and the square you will complete in every exam.',
    source: 'Lectures 2–4 · partial fractions, poles, second-order systems',
    minutes: 10,
    practice: 'foundations',
    body: String.raw`
A **root** of a polynomial $p(s)$ is a value of $s$ that makes $p(s)=0$. The poles of a transfer function are the roots of its denominator, so almost every question in this course — is it stable? does it overshoot? how fast is it? — comes down to "where are the roots?"

## First order

$s+a=0$ gives $s=-a$. The polynomial $s+5$ has its root at $-5$.

## Second order: the quadratic formula

For $s^2+bs+c=0$:

$$s=\frac{-b\pm\sqrt{b^2-4c}}{2}$$

The **discriminant** $b^2-4c$ tells you what kind of roots you get:

| $b^2-4c$ | Roots | In a control system |
|---|---|---|
| $>0$ | two different real roots | overdamped — slow, no overshoot |
| $=0$ | one repeated real root | critically damped |
| $<0$ | a complex-conjugate pair | underdamped — overshoot and ringing |

:::worked s² + 5s + 6
$b^2-4c=25-24=1>0$, so $s=\dfrac{-5\pm1}{2}=-2,\,-3$. Check by factoring: $(s+2)(s+3)=s^2+5s+6$.
:::

:::worked s² + 6s + 25
$b^2-4c=36-100=-64<0$, so $s=\dfrac{-6\pm\sqrt{-64}}{2}=\dfrac{-6\pm8j}{2}=-3\pm4j$.
:::

## Completing the square

Rewrite the quadratic as a perfect square plus whatever is left over:

$$s^2+bs+c=\left(s+\frac b2\right)^2+\left(c-\frac{b^2}{4}\right)$$

:::derive s² + 6s + 25 = (s + 3)² + 4²
1. Half of the middle coefficient: $\tfrac62=3$, so start from $(s+3)^2=s^2+6s+9$.
2. That uses up $9$ of the $25$; the rest is $25-9=16=4^2$.
3. So $s^2+6s+25=(s+3)^2+4^2$, and the roots are $-3\pm j4$.
:::

This form matters twice. In **partial fractions**, complex poles must be written as $(s+\sigma)^2+\omega_d^2$ to match the damped sine and cosine in the table. In **second-order systems**, matching $s^2+2\zeta\omega_ns+\omega_n^2$ gives $\zeta$ and $\omega_n$ directly — here $\omega_n^2=25$ and $2\zeta\omega_n=6$, so $\omega_n=5$ and $\zeta=0.6$.

@widget quadratic

## Higher order: find one root, divide it out

For a cubic, guess a simple root and divide. If the coefficients add up to zero with alternating signs, $s=-1$ is a root: for $s^3+6s^2+11s+6$, $-1+6-11+6=0$. Dividing by $(s+1)$ leaves $s^2+5s+6=(s+2)(s+3)$, so

$$s^3+6s^2+11s+6=(s+1)(s+2)(s+3).$$

:::note A quick sign check
If all the roots are in the left half of the s-plane (all have negative real parts), every coefficient of the polynomial is positive. So a missing or negative coefficient already tells you a root is somewhere it should not be. The Routh–Hurwitz lesson makes this test exact.
:::
`,
  },
  {
    id: 'f-de',
    part: 0,
    title: 'Exponentials and differential equations',
    short: 'Why $e^{-at}$ is the answer to almost everything, and what a time constant is.',
    source: 'Lecture 2 · Mathematical Models; Lecture 4 · first-order response',
    minutes: 10,
    practice: 'foundations',
    body: String.raw`
Physical laws usually tell you how fast something changes, not what its value is. A cup of tea cools faster when it is much hotter than the room; a capacitor charges faster when it is far from the supply voltage. Equations about rates of change are **differential equations**.

## The exponential is special

$$\frac{d}{dt}e^{at}=a\,e^{at}$$

The exponential's rate of change is proportional to the exponential itself. So whenever a law says "the rate of change is proportional to the amount", the answer is an exponential. With $a<0$ it decays, with $a>0$ it grows without limit.

## A first-order equation

The RC circuit, the cooling cup and the speed of a car with air drag all look like

$$\frac{dy}{dt}+a\,y=b\,u(t).$$

:::derive The step response of dy/dt + ay = b·u(t)
1. In the long run nothing changes, so $\dfrac{dy}{dt}=0$ and $y(\infty)=\dfrac{b}{a}$.
2. On the way there, the gap to that final value obeys $\dfrac{d}{dt}(\text{gap})=-a\cdot\text{gap}$, so the gap decays like $e^{-at}$.
3. Starting from $y(0)=0$: $y(t)=\dfrac ba\left(1-e^{-at}\right)$.
:::

## The time constant

Write $\tau=\dfrac1a$. After one time constant $e^{-1}=0.37$, so the response has covered **63 %** of the way. After each further $\tau$ the remaining gap shrinks by the same factor of 0.37:

| time | $\tau$ | $2\tau$ | $3\tau$ | $4\tau$ |
|---|---|---|---|---|
| gap left | 37 % | 14 % | 5 % | 2 % |

That last column is why a first-order system is said to **settle in 4τ** (to within 2 %).

@widget exp

## Second order: try e^{st}

A mass on a spring with a damper obeys $m\ddot x+c\dot x+kx=f(t)$. Try $x=e^{st}$: each derivative brings down a factor of $s$, so

$$ms^2+cs+k=0.$$

This is the **characteristic equation**. Its roots are the exponents the motion is built from. Real roots give decaying exponentials. Complex roots $\sigma\pm j\omega$ give, by Euler's formula, a decaying oscillation $e^{\sigma t}\cos\omega t$ — the bounce of a car's suspension.

:::key The bridge to the Laplace transform
"Try $e^{st}$, so that $\tfrac{d}{dt}$ becomes multiplication by $s$" is exactly what the Laplace transform does — systematically, for any input, with the initial conditions included. That is the next lesson.
:::
`,
  },
];
