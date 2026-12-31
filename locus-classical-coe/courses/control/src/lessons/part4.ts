import type { Lesson } from './types';

export const PART4: Lesson[] = [
  {
    id: 'root-locus',
    part: 6,
    title: 'The root locus: definition and sketching rules',
    short: 'Watch the closed-loop poles move as the gain K goes from 0 to ∞.',
    source: 'Root Locus Method',
    minutes: 18,
    practice: 'locus',
    body: String.raw`
Transient specs are really statements about where the closed-loop poles should be. The gain $K$ is the knob we can turn — so we want to know how the poles move as $K$ changes. The **root locus** is that picture: the path of every closed-loop pole as $K$ goes from $0$ to $\infty$.

## The characteristic equation

Whatever the loop looks like, the closed-loop poles are the roots of

$$1+K\frac{N(s)}{D(s)}=0\qquad\Longleftrightarrow\qquad D(s)+K\,N(s)=0$$

where $N(s)/D(s)$ collects everything else in the loop, with its gain pulled out as $K$. However $K$ is chosen, there are always $n$ closed-loop poles.

:::derive The angle and magnitude criteria
1. Rearrange: $K\dfrac{N(s)}{D(s)}=-1$.
2. A complex number equals $-1$ when its angle is $180^\circ$ (odd multiples) and its magnitude is 1.
3. **Angle criterion**: $\angle\dfrac{N(s)}{D(s)}=\sum\angle(s-z_i)-\sum\angle(s-p_j)=\pm180^\circ(2k+1)$. A point is on the locus exactly when it passes this test.
4. **Magnitude criterion**: $K=\dfrac{|s-p_1|\,|s-p_2|\cdots}{|s-z_1|\,|s-z_2|\cdots}$ gives the gain that puts a pole at that point.
:::

## The sketching rules

1. **Branches**: the number of branches equals the number of closed-loop poles (the larger of the number of open-loop poles and zeros).
2. **Start and end**: the locus starts at the open-loop poles ($K=0$) and ends at the open-loop zeros ($K\to\infty$). Extra branches go to (or come from) infinity.
3. **Symmetry**: the locus is symmetric about the real axis, because complex poles come in conjugate pairs.
4. **Real axis**: a real-axis point is on the locus if the number of real poles and zeros to its **right** is **odd**.
5. **Asymptotes**: if $N_P>N_Z$, then $N_P-N_Z$ branches approach straight lines at angles $\theta_k=\dfrac{(2k+1)\pi}{N_P-N_Z}$, meeting the real axis at $\sigma_0=\dfrac{\sum p_i-\sum z_i}{N_P-N_Z}$.
6. **Break-away and break-in points**: solutions of $\dfrac{d}{ds}\!\left(\dfrac{N(s)}{D(s)}\right)=0$ (equivalently $\dfrac{d}{ds}\!\left(\dfrac{D}{N}\right)=0$) that lie on the locus.
7. **Departure and arrival angles**: apply the angle criterion at a point just next to a complex pole (or zero): $\theta_{dep}=180^\circ-\sum\angle(p_i-p_j)+\sum\angle(p_i-z_k)$.
8. **jω-axis crossings**: substitute $s=j\omega$ into $D(s)+KN(s)=0$, set the real and imaginary parts to zero, and solve for $\omega$ and $K$ (Routh gives the same $K$).

:::note In the Simulator
Every rule is computed live: the shaded real-axis segments (rule 4), dashed asymptotes and the centroid $\sigma_0$ (rule 5), gold diamonds at break points (rule 6), departure arrows (rule 7) and gold rings with the gain at jω crossings (rule 8).
:::

## Example 1 — DC motor position control

With proportional gain $K_p$ the characteristic equation is $1+K_p\dfrac{0.48}{s(0.0174s+1)}=0$, i.e. $1+27.58K_p\dfrac{1}{s(s+57.47)}=0$.

:::derive Sketching it
1. Standard form: $K=27.58K_p$, $N=1$, $D=s(s+57.47)$.
2. No zeros; poles $p_1=0$, $p_2=-57.47$.
3. Rule 4: the real axis between $-57.47$ and $0$ is on the locus.
4. Rule 5: two asymptotes at $\pm90^\circ$, from $\sigma_0=\dfrac{-57.47}{2}=-28.74$.
5. Rule 6: $\dfrac{d}{ds}\big[s(0.0174s+1)\big]=0.0348s+1=0\Rightarrow s=-28.74$.
6. Rule 7: no complex poles. Rule 8: the locus never reaches the jω-axis — stable for every $K_p>0$.
:::

@sim rl-ex1 | Sweep K for the DC motor | The poles meet at −28.74 and split vertically. Drag along a branch to the ζ = 0.707 ray: the overshoot reads about 4.3 %.

:::key Design from the locus
The closed loop is $s^2+57.47s+27.58K_p$. For $\zeta=0.707$: $\omega_n=\dfrac{57.47}{2(0.707)}=40.6$, so $27.58K_p=\omega_n^2=1652$ and $K_p\approx59.9$. Choosing the gain to place the poles on a chosen ζ ray is the basic root-locus design move.
:::
`,
  },
  {
    id: 'root-locus-examples',
    part: 6,
    title: 'Root locus: worked examples',
    short: 'Break-in circles, four asymptotes, departure angles and conditional stability.',
    source: 'Root Locus Method (Examples 2–4)',
    minutes: 20,
    practice: 'locus',
    body: String.raw`
## Example 2 — a zero bends the locus into a circle

Adding a zero at $-80$ to the DC motor loop: $1+920K\dfrac{s+80}{s(s+57.47)}=0$.

:::derive Steps
1. Zero $-80$; poles $0$ and $-57.47$.
2. Rule 4: the segments $[-57.47,0]$ and $(-\infty,-80]$ are on the locus.
3. Rule 5: $N_P-N_Z=1$, so one asymptote along the negative real axis.
4. Rule 6: $\dfrac{d}{ds}\!\left[\dfrac{s+80}{s(s+57.47)}\right]=0\Rightarrow s^2+160s+4600=0\Rightarrow s=-37.6,\ -122.4$.
5. The poles leave the real axis at $-37.6$, travel round a circle centred on the zero, and rejoin at $-122.4$; one then heads to the zero, the other to $-\infty$.
:::

@sim rl-ex2 | Load Example 2 | Sweep K: the branches trace the circle round the zero at −80.

## Example 3 — four asymptotes and a crossing

$1+K\dfrac{1}{s(s+4)(s^2+4s+20)}=0$: poles $0,\ -4,\ -2\pm j4$, no zeros.

:::derive Steps
1. Rule 4: only $[-4,0]$ is on the real axis.
2. Rule 5: four asymptotes, $\sigma_0=\dfrac{0-4-2-2}{4}=-2$, at $45^\circ, 135^\circ, 225^\circ, 315^\circ$.
3. Rule 6: $\dfrac{d}{ds}\big[s^4+8s^3+36s^2+80s\big]=4s^3+24s^2+72s+80=0\Rightarrow s=-2,\ -2\pm j2.45$.
4. Rule 7: at $p_3=-2+j4$, the angles from the other poles are $116.6^\circ$ (from 0), $63.4^\circ$ (from −4) and $90^\circ$ (from $p_4$). $\theta=180^\circ-270^\circ=-90^\circ$: the branch leaves straight down.
5. Rule 8: $s^4+8s^3+36s^2+80s+K=0$ with $s=j\omega$: real part $\omega^4-36\omega^2+K=0$, imaginary part $-8\omega^3+80\omega=0$. So $\omega=\sqrt{10}=3.16$ and $K=260$.
:::

@widget locus | rl-ex3

:::key Reading it
For $K<260$ all four closed-loop poles are in the left half-plane. At $K=260$ two cross the jω-axis at $\pm j3.16$; above that the system is unstable. Routh on $s^4+8s^3+36s^2+80s+K$ gives the same limit.
:::

## Example 4 — complex zeros and conditional stability

$1+K\dfrac{s^2+2s+101}{(s+2)(s^2+2s+26)}=0$: zeros $-1\pm j10$, poles $-2$ and $-1\pm j5$.

:::derive Steps
1. Rule 4: $(-\infty,-2]$ is on the locus; one asymptote at $180^\circ$.
2. Rule 7: departure from $-1+j5$ is about $+11^\circ$; arrival at the zero $-1+j10$ is about $-6^\circ$.
3. Rule 8: $(s+2)(s^2+2s+26)+K(s^2+2s+101)=s^3+(4+K)s^2+(30+2K)s+(52+101K)$. With $s=j\omega$: $(52+101K)-(4+K)\omega^2=0$ and $\big[(30+2K)-\omega^2\big]\omega=0$.
4. Solving: $K=1.1$ at $\omega=5.7$, and $K=30.4$ at $\omega=9.5$.
5. The complex branches start in the left half-plane, cross into the right at $K=1.1$, and come back at $K=30.4$ on their way to the zeros.
:::

@sim rl-ex4 | Load Example 4 | Stable for 0 < K < 1.1 or K > 30.4. Sweep K and watch the badge change twice.

:::note Root locus as an analysis tool
The locus is not only for gains. The notes also vary a load mass, a flow capacitance or a friction coefficient: any single parameter that enters the characteristic equation linearly can be pulled out as "K" and swept.
:::
`,
  },
  {
    id: 'compensation',
    part: 6,
    title: 'Introduction to compensation',
    short: 'When gain alone is not enough: reshape the locus with added poles and zeros.',
    source: 'Introduction to Compensation',
    minutes: 12,
    practice: 'locus',
    body: String.raw`
A plant rarely gives optimum performance on its own, and it often cannot be changed. Adjusting the gain moves the poles only along the existing locus — and the point you need may not be on it. Then the structure must change: we insert a **compensator**, an additional component or circuit that makes up for deficient performance in stability, speed of response or steady-state error.

## Compensation via the root locus

Time-domain specs (peak time, overshoot, settling time, steady-state error) translate into desired closed-loop pole locations. Root-locus design adds poles and zeros to the open loop so that the reshaped locus passes through those locations. It relies on the closed loop having a dominant pair, so that the extra poles and zeros change the response only a little.

**Configurations.** A compensator can be placed in **series** with the plant or in **parallel** (in a feedback path). The choice depends on the signals, power levels, available components, experience and cost.

**Common compensators.**

- **Lead**: for a sinusoidal input, the steady-state output leads the input in phase.
- **Lag**: the output lags.
- **Lag–lead**: lag at low frequencies, lead at high frequencies.

They can be built with op-amp circuits, RC networks, or mechanical spring–mass–damper networks.

## Adding a pole pushes the locus right

Adding an open-loop pole pulls the root locus to the right: lower relative stability and slower settling. $\dfrac{K}{s}$ has a single branch along the negative real axis. $\dfrac{K}{s(s+1)}$ bends into vertical branches at $-0.5$ — oscillatory for large $K$, but never unstable. $\dfrac{K}{s(s+1)(s+2)}$ has asymptotes at $\pm60^\circ$ that cross the jω-axis: unstable for $K>6$.

@widget compensate | pole

## Adding a zero pulls the locus left

Adding an open-loop zero pulls the root locus to the left: more stable, faster settling. Physically, a zero in the forward path is **derivative action** — it adds anticipation and speeds up the transient response. With a zero at $-3$, $\dfrac{K(s+3)}{s(s+1)}$ turns its vertical branches into a circle round the zero; and $\dfrac{K(s+3)}{s(s+1)(s+2)}$ no longer crosses the jω-axis at all.

@widget compensate | zero

@sim comp-z2 | Compare K(s+3)/(s(s+1)(s+2)) in the Simulator | Then pick “K/(s(s+1)(s+2))” from the examples menu: without the zero the locus crosses into the right half-plane.

:::key The design idea in one line
A zero attracts the locus; a pole repels it. Lead compensation places a zero (with a pole farther left) to drag the locus through the desired dominant poles.
:::
`,
  },
];
