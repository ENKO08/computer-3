/** Places where the slides disagree with each other or with a calculation. All are checked in tests/. */
const r = String.raw;

/** A slip in the slides, and what it should say. */
export interface Fix {
  where: string;
  printed: string;
  right: string;
  because: string;
}

export const FIXES: Fix[] = [
  { where: 'Lecture 4, slide 15', printed: r`$\dfrac{3}{\omega^2}\,\mathrm{sinc}(2\omega)$`, right: r`$12\,\mathrm{sinc}(2\omega)$`, because: r`$\frac{6\sin2\omega}{\omega}=12\cdot\frac{\sin2\omega}{2\omega}$. The area of the pulse is $3\times4=12$, and $X(0)$ must equal it.` },
  { where: 'Lecture 5, slide 7', printed: r`$e^{-at}u(t)$: ROC $\mathrm{Re}\{s\}>a$`, right: r`$\mathrm{Re}\{s\}>-a$`, because: r`The pole is at $-a$. The sketch on slide 8 and Lecture 12, slide 10 both show $-a$.` },
  { where: 'Lecture 5, slide 14', printed: r`$e^{-at}u(-t)\leftrightarrow\dfrac{1}{s+a}$`, right: r`$-e^{-at}u(-t)\leftrightarrow\dfrac{1}{s+a}$`, because: r`The minus sign is missing. Lecture 12, slide 12 has it.` },
  { where: 'Lecture 6, slides 11 to 13', printed: r`$a^nu[-n]\leftrightarrow\dfrac{z}{z-a}$`, right: r`$a^nu[-n]\leftrightarrow\dfrac{-a}{z-a}$`, because: r`The sum on slide 12 runs from 0 to $\infty$, but $u[-n]$ needs $-\infty$ to 0. The pair that gives $\frac{z}{z-a}$ is $-a^nu[-n-1]$.` },
  { where: 'Lecture 6, slide 23', printed: r`$u[n]$: $|z|>0$, and $-u[-n-1]$: $|z|<0$`, right: r`$|z|>1$ and $|z|<1$`, because: r`The pole is at $z=1$. Slide 22 gets it right, and $|z|<0$ is impossible.` },
  { where: 'Lecture 12, slide 35', printed: r`$x(at)$: ROC $R/a$`, right: r`ROC $aR$`, because: r`$e^{-2t}u(t)$ squeezed by 3 is $e^{-6t}u(t)$. The edge moves from $-2$ to $-6$, not to $-\tfrac23$.` },
  { where: 'Lecture 12, slide 42', printed: r`Table 9.2, entry 6: $\mathrm{Re}\{s\}>\alpha$`, right: r`$\mathrm{Re}\{s\}>-\alpha$`, because: r`Entries 7 to 9 of the same table have the minus sign.` },
  { where: 'Lecture 13, slide 49', printed: r`Left-sided $h[n]=\left(\tfrac12\right)^nu[-n-1]-\dots$`, right: r`$h[n]=-\left(\tfrac12\right)^nu[-n-1]-\dots$`, because: r`Only the version with both minus signs satisfies the difference equation on slide 47.` },
  { where: 'Lecture 2, slide 7', printed: r`$\displaystyle\int_{-\infty}^{\infty}u(t)\,dt=1$`, right: r`The area is infinite`, because: r`It is $\delta(t)$ that has unit area. The same line returns in Lectures 5 and 6.` },
  { where: 'Lecture 2, slide 12', printed: r`$x(t)=A\,\mathrm{Re}\{\cdot\}+A\,\mathrm{Im}\{\cdot\}$`, right: r`$A\cos(\omega_0t+\theta)=A\,\mathrm{Re}\{e^{j(\omega_0t+\theta)}\}$`, because: r`The cosine is the real part alone, as the next line of the slide says.` },
  { where: 'Lecture 6, slide 20', printed: r`Left-sided: the exterior of the circle`, right: r`The interior, $|z|<r_{\min}$`, because: r`The formula on the same slide is right.` },
  { where: 'Lecture 6, slide 29', printed: r`$X(z)=Q(z)\dfrac{R(z)}{D(z)}$`, right: r`$X(z)=Q(z)+\dfrac{R(z)}{D(z)}$`, because: r`A plus sign is missing. Lecture 5, slide 19 has it.` },
];

export interface Conflict {
  title: string;
  says: string;
  really: string;
  exam: string;
}

export const CONFLICTS: Conflict[] = [
  {
    title: 'Two different sinc functions',
    says: r`Lecture 3, slide 14 uses $\mathrm{sinc}(x)=\dfrac{\sin\pi x}{\pi x}$. Lecture 4, slide 6 uses $\mathrm{sinc}\,x=\dfrac{\sin x}{x}$.`,
    really: r`Both are standard. The same pulse is $A\tau\,\mathrm{sinc}(\omega\tau/2)$ in one and $A\tau\,\mathrm{sinc}(\omega\tau/2\pi)$ in the other.`,
    exam: r`Write the sine form, $\dfrac{2A\sin(\omega\tau/2)}{\omega}$, or state your definition.`,
  },
  {
    title: r`Is $a_0$ halved in the Fourier series?`,
    says: r`Lecture 3 writes $x(t)=a_0+\sum\dots$ with $a_0=\dfrac1T\displaystyle\int x(t)\,dt$.`,
    really: r`Many books write $\dfrac{a_0}{2}+\sum\dots$ with $a_0=\dfrac2T\displaystyle\int x(t)\,dt$. The DC term is the same, but their $a_0$ is twice as large.`,
    exam: r`In these notes $a_0$ is the average value. Do not halve it again.`,
  },
  {
    title: 'Are all non-periodic signals energy signals?',
    says: 'Lecture 1, slide 23 gives non-periodic signals as examples of energy signals.',
    really: r`Only some are. $u(t)$ is not periodic and is a power signal. $t\,u(t)$ is neither.`,
    exam: r`Calculate $E$. If it is finite, energy signal. If not, calculate $P$.`,
  },
  {
    title: r`Is the ROC $|z|>a$ or $|z|>|a|$?`,
    says: r`Lecture 6, slides 10 and 14 write $|z|>a$ and $|z|<a$.`,
    really: r`The condition is on the magnitude, $|z|>|a|$. For $a=-3$ the two are very different.`,
    exam: r`Always use $|a|$. Slides 9 and 13 do.`,
  },
  {
    title: 'Differential or difference equation?',
    says: r`Lecture 7, slides 19, 25 and 28 say “differential equation” for equations in $y[n]$ and $y[n-1]$.`,
    really: 'They are difference equations. Differential equations describe continuous-time systems.',
    exam: r`If the variable is $n$ or $k$, use delays and $z^{-1}$. If it is $t$, use derivatives and $s$.`,
  },
  {
    title: 'Fundamental frequency or fundamental period?',
    says: r`Lecture 1, slide 14 calls $rT_1=qT_2$ the “fundamental frequency” of the sum.`,
    really: r`It is the fundamental period $T_0$, in seconds. The frequency is $1/T_0$.`,
    exam: r`Check the units that the question asks for: seconds, hertz or rad/s.`,
  },
  {
    title: r`Lecture 6, slide 35: transform or inverse?`,
    says: r`The question asks for the inverse z-transform, but the expressions are sequences such as $\left(\tfrac12\right)^nu[n]+\dots$`,
    really: r`They are $x[n]$, so the task is to find $X(z)$. Part (iii) has no transform, because $|z|>\tfrac12$ and $|z|<\tfrac13$ do not overlap.`,
    exam: r`“No ROC, so no z-transform” is a complete answer.`,
  },
  {
    title: r`Can $\delta(t)$ be drawn with height 1?`,
    says: r`Lecture 2, slide 4 says the unit impulse has a value of one. Slide 5 says its area is one.`,
    really: r`The value of one belongs to the sequence $\delta[n]$. For $\delta(t)$ the 1 is the area, and the height is not defined.`,
    exam: r`$\delta(4t)$ has area $\tfrac14$. $\delta[4n]$ is still 1 at $n=0$.`,
  },
];
