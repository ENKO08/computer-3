import type { Lesson } from '../../../kit/types';

export const PART1: Lesson[] = [
  {
    id: 'intro',
    part: 1,
    nav: 'Probability: events and conditioning',
    title: 'Probability: sample spaces, events and conditional probability',
    short: 'The language under every STAT 392 question: outcomes, events, the three axioms, counting, conditioning and independence.',
    source: 'Foundations assumed by the slides and Tutorial Set 2',
    minutes: 20,
    plain: 'Probability puts a number between 0 and 1 on how likely something is. You list everything that could happen (the **sample space**), pick out the outcomes you care about (an **event**), and add up their probabilities. **Conditional** probability is the same question asked again after you have learnt something: you throw away the outcomes that can no longer happen and re-measure what is left.',
    body: String.raw`
## Outcomes, sample spaces and events

An **experiment** is anything with an uncertain result: tossing a coin, testing a transistor, counting the cars at the Tech Junction lights in one minute. Each possible result is an **outcome**, and the set of all outcomes is the **sample space** $S$.

| experiment | sample space $S$ |
|---|---|
| toss a coin twice | $\{HH, HT, TH, TT\}$ |
| roll two dice | the 36 ordered pairs $(1,1), (1,2), \dots, (6,6)$ |
| count defective items in a box of 3 | $\{0, 1, 2, 3\}$ |
| measure tomorrow's rainfall in inches | every number $\ge 0$ |

An **event** is a set of outcomes — a question you can answer yes or no once the experiment is over. "At least one head" is the event $A = \{HH, HT, TH\}$. We say $A$ *happens* if the outcome is one of its members.

### Combining events

| words | symbol | it happens when … |
|---|---|---|
| $A$ or $B$ (or both) | $A \cup B$ | the outcome is in at least one of them |
| $A$ and $B$ | $A \cap B$ | the outcome is in both |
| not $A$ | $A'$ (or $A^c$) | the outcome is outside $A$ |
| $A$ and $B$ can't both happen | $A \cap B = \varnothing$ | they are **mutually exclusive** |

## The three axioms

Every probability rule you will use follows from three requirements:

1. $P(A) \ge 0$ for every event $A$;
2. $P(S) = 1$ — something in the sample space must happen;
3. if $A$ and $B$ are mutually exclusive, $P(A \cup B) = P(A) + P(B)$ (and the same for any list of disjoint events).

From these come the rules you use daily:

$$P(A') = 1 - P(A), \qquad P(A \cup B) = P(A) + P(B) - P(A \cap B).$$

The subtraction in the second rule stops the overlap $A \cap B$ being counted twice. Look out for the first one in the distribution lessons: "at least one" is almost always quickest as $1 - P(\text{none})$.

:::key Equally likely outcomes
When all $N$ outcomes in $S$ are equally likely, $P(A) = \dfrac{\text{number of outcomes in } A}{N}$. Two fair dice give 36 equally likely pairs, so $P(\text{sum} = 7) = 6/36$ because six pairs — $(1,6), (2,5), \dots, (6,1)$ — add to 7.
:::

## Counting without listing

Many questions need the *number* of outcomes, not the outcomes themselves.

- **Multiplication principle.** A job done in $k$ stages with $n_1, n_2, \dots, n_k$ choices has $n_1 n_2 \cdots n_k$ results. Two dice: $6 \times 6 = 36$.
- **Combinations.** The number of ways to choose $r$ items from $n$ when order does not matter is
$$\binom{n}{r} = \frac{n!}{r!\,(n-r)!}.$$
Choosing 2 of 4 coins to be the heads: $\binom42 = 6$ ways. This number is the heart of the binomial and hypergeometric distributions later in the course.

## Conditional probability

Suppose you learn that $B$ has happened. Every outcome outside $B$ is now impossible, so $B$ becomes the new sample space, and the chance of $A$ is the share of $B$ that also lies in $A$:

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad P(B) > 0.$$

Read $P(A \mid B)$ as "the probability of $A$ **given** $B$". Turned around, it gives the **multiplication rule** — the rule you use on every branch of a tree diagram:

$$P(A \cap B) = P(B)\,P(A \mid B) = P(A)\,P(B \mid A).$$

@widget venn

:::example Two dice
Roll two fair dice and let $B$ = "the sum is at least 10" — the 6 pairs $(4,6), (5,5), (6,4), (5,6), (6,5), (6,6)$. Given $B$, what is the chance of a double? Two of those six pairs, $(5,5)$ and $(6,6)$, are doubles, so $P(\text{double} \mid B) = 2/6 = 1/3$. Without the information it was $6/36 = 1/6$: learning $B$ doubled it.
:::

## Independence

$A$ and $B$ are **independent** if knowing one happened does not change the chance of the other: $P(A \mid B) = P(A)$. Substituting into the multiplication rule gives the usual test:

$$A, B \text{ independent} \iff P(A \cap B) = P(A)\,P(B).$$

Separate coin tosses, separate dice and separately manufactured items are modelled as independent, and that assumption is what lets us multiply probabilities along a sequence of trials — the binomial, geometric and negative binomial distributions all rest on it.

:::warn Exclusive is not independent
If $A$ and $B$ are mutually exclusive and both possible, they are strongly *dependent*: once $A$ happens, $B$ is impossible, so $P(B \mid A) = 0 \ne P(B)$. Don't mix up "can't happen together" with "don't affect each other".
:::

## Probability as long-run frequency

What does $P(\text{sum} = 7) = 1/6$ *mean*? Roll two dice many times and the fraction of sevens settles closer and closer to $1/6$. Try it — the bars are the observed shares, the dots the exact probabilities:

@widget dice | sum
`,
    visual: { widget: 'venn', title: 'Events as regions', blurb: 'Areas are probabilities. Shade unions, intersections and complements, condition on B, and test for independence with live sliders.' },
    worked: String.raw`
:::example Exam-style question
A factory's items are inspected for two faults. 8% have a scratch ($S$), 5% have a dent ($D$) and 2% have both.

**(a)** What fraction have at least one fault?
**(b)** What fraction have no fault?
**(c)** An item has a dent. What is the probability it is also scratched?
**(d)** Are the two faults independent?
**(e)** Three items are chosen independently. What is the probability that at least one of them is scratched?
:::

:::solution (a) At least one fault
"At least one" is the union: $P(S \cup D) = P(S) + P(D) - P(S \cap D) = 0.08 + 0.05 - 0.02 = 0.11$.
:::

:::solution (b) No fault
"No fault" is the complement of (a): $1 - 0.11 = 0.89$.
:::

:::solution (c) Scratched, given a dent
$P(S \mid D) = \dfrac{P(S \cap D)}{P(D)} = \dfrac{0.02}{0.05} = 0.4$. Among dented items, 40% are also scratched — far more than the 8% overall.
:::

:::solution (d) Independence
$P(S)P(D) = 0.08 \times 0.05 = 0.004$, but $P(S \cap D) = 0.02$. They are not equal, so the faults are **dependent** (as (c) already showed: knowing $D$ changed the chance of $S$ from 0.08 to 0.4).
:::

:::solution (e) At least one of three scratched
Use the complement. Each item is unscratched with probability $0.92$, independently, so
$$P(\text{none scratched}) = 0.92^3 = 0.778688, \qquad P(\text{at least one}) = 1 - 0.778688 = 0.2213.$$
:::
`,
    quiz: [
      { q: 'Two fair coins are tossed. How many outcomes are in the sample space?', o: ['2', '3', '4', '8'], a: 2, w: 'Order matters for the outcomes: HH, HT, TH, TT — four. (The *number of heads* has three values, but that is a random variable, not the sample space.)' },
      { q: 'If $P(A) = 0.5$, $P(B) = 0.4$ and $P(A \cap B) = 0.1$, what is $P(A \cup B)$?', o: ['0.9', '0.8', '0.6', '1.0'], a: 1, w: '$0.5 + 0.4 - 0.1 = 0.8$: subtract the overlap once so it is not counted twice.' },
      { q: 'With the same numbers, what is $P(A \mid B)$?', o: ['0.2', '0.25', '0.4', '0.1'], a: 1, w: '$P(A \cap B)/P(B) = 0.1/0.4 = 0.25$.' },
      { q: 'Events $A$ and $B$ are independent with $P(A) = 0.3$, $P(B) = 0.6$. What is $P(A \cap B)$?', o: ['0.9', '0.18', '0.3', 'It cannot be found'], a: 1, w: 'For independent events $P(A \cap B) = P(A)P(B) = 0.18$.' },
      { q: 'How many ways can 2 items be chosen from 5 when order does not matter?', o: ['10', '20', '25', '5'], a: 0, w: '$\\binom52 = \\frac{5 \\cdot 4}{2} = 10$.' },
    ],
    exam: String.raw`
- **Translate the words first.** "or" → $\cup$, "and"/"both" → $\cap$, "not"/"none" → complement, "given"/"if it is known that" → conditional.
- **"At least one"** → $1 - P(\text{none})$. It is shorter and far less error-prone than adding cases.
- **Conditional probability divides by the condition**, not by the event: $P(A \mid B)$ has $P(B)$ underneath.
- Show the formula, then the numbers, then the answer. Marks are usually given for the method line.
`,
    practice: 'bayes',
  },
  {
    id: 'bayes',
    part: 1,
    nav: 'Total probability and Bayes’ theorem',
    title: 'The law of total probability and Bayes’ theorem',
    short: 'Split by source, multiply along the branches, add — then divide to reason backwards from an effect to its cause.',
    source: 'Tutorial Set 2 · Total Probability and Bayes’ Theorem (Q1–Q5)',
    minutes: 22,
    prereq: ['intro'],
    plain: 'If an item can come from several sources, the overall chance it is faulty is a **weighted average** of the sources’ fault rates, weighted by how much each source produces. **Bayes’ theorem** runs the story backwards: given that the item *is* faulty, it asks what share of all faulty items each source made. Big producers with high fault rates take the biggest share.',
    body: String.raw`
## Partitions: splitting the world by source

Every question in Tutorial Set 2's first section has the same shape. A product comes from exactly one of several sources $B_1, B_2, \dots, B_k$ — machines, operators, hotels, suppliers — and each source has its own rate of some event $E$ (defective, in error, faulty plumbing).

The sources form a **partition** of the sample space: they don't overlap, and together they cover everything, so

$$P(B_1) + P(B_2) + \dots + P(B_k) = 1.$$

The numbers the question gives you are of two kinds:

| given | name | in Tutorial 2 Q1 |
|---|---|---|
| $P(B_i)$ — how much each source contributes | **prior** | George 45%, Andrew 30%, Eric 25% of the work |
| $P(E \mid B_i)$ — the event's rate *within* each source | **likelihood** | 2%, 4%, 6% defective |

## The law of total probability

The event $E$ can happen in $k$ separate ways: from $B_1$ *and* $E$, or from $B_2$ *and* $E$, and so on. These pieces don't overlap, so their probabilities add, and each piece comes from the multiplication rule:

$$P(E) = P(B_1)P(E \mid B_1) + P(B_2)P(E \mid B_2) + \dots + P(B_k)P(E \mid B_k) = \sum_{i=1}^{k} P(B_i)\,P(E \mid B_i).$$

It is a **weighted average** of the rates $P(E \mid B_i)$, with the shares $P(B_i)$ as weights — so the answer must lie between the smallest and the largest rate. For Tutorial 2 Q1:

$$P(D) = 0.45(0.02) + 0.30(0.04) + 0.25(0.06) = 0.009 + 0.012 + 0.015 = 0.036.$$

That is 3.6% — between 2% and 6%, as it must be.

## Bayes’ theorem: from the effect back to the cause

Now turn the question round: an item **is** defective — who made it? By the definition of conditional probability,

$$P(B_k \mid E) = \frac{P(B_k \cap E)}{P(E)} = \frac{P(B_k)\,P(E \mid B_k)}{\sum_i P(B_i)\,P(E \mid B_i)}.$$

The top is one branch of the tree; the bottom is the sum of all the $E$-branches (the law of total probability). So Bayes is simply **one branch divided by the total**. For Andrew in Q1:

$$P(\text{Andrew} \mid D) = \frac{0.012}{0.036} = \frac13 \approx 0.3333.$$

Andrew does only 30% of the work, but makes a third of the defectives — because his rate is higher than George's. Eric's share is $0.015/0.036 = 0.4167$ and George's $0.009/0.036 = 0.25$: George does the most work but, with the lowest rate, makes the fewest defectives.

:::key Three moves, every time
1. **Multiply** along each branch: $P(B_i)\,P(E \mid B_i)$.
2. **Add** the branches that end in $E$: that is $P(E)$.
3. **Divide** the branch you're asked about by that total: that is $P(B_k \mid E)$.
:::

Step through it, or switch to the area picture, where each source is a strip whose width is its share and whose shaded height is its rate:

@widget bayes | george

:::derive Why the posteriors add to 1
$\sum_k P(B_k \mid E) = \sum_k P(B_k)P(E\mid B_k) / P(E) = P(E)/P(E) = 1$. Given $E$, the item still came from *some* source — the posterior is a new set of shares, updated by the evidence.
:::

## Tiny percentages: read them carefully

Tutorial 2 Q4 and Q5 give rates such as 0.01% and 0.003%. Convert **percent to probability** first by dividing by 100: $0.01\% = 0.0001$, $0.005\% = 0.00005$, $0.003\% = 0.00003$. The final posterior is a ratio, so the tiny sizes cancel and the answer is an ordinary number — but slip a factor of 100 in one rate and the answer is wrong.

:::warn Prior ≠ posterior
"Mrs Joyce prepares 45% of the statements" is $P(\text{Joyce})$. It is **not** the probability that an erroneous statement is hers. Reading a prior as a posterior is the most common Bayes mistake.
:::

## Setting out the answer

A table is the clearest way to present a Bayes question in an exam, and it shows every step for the method marks:

| source | prior $P(B_i)$ | likelihood $P(D\mid B_i)$ | product | posterior $P(B_i \mid D)$ |
|---|---|---|---|---|
| George | 0.45 | 0.02 | 0.009 | 0.009/0.036 = 0.2500 |
| Andrew | 0.30 | 0.04 | 0.012 | 0.012/0.036 = 0.3333 |
| Eric | 0.25 | 0.06 | 0.015 | 0.015/0.036 = 0.4167 |
| **total** | 1 | | **0.036** | 1 |
`,
    visual: { widget: 'bayes', arg: 'george', title: 'Bayes, step by step', blurb: 'All five Tutorial Set 2 Bayes questions as a probability tree and an area picture: multiply, add, divide — and drag the numbers to see the posterior move.' },
    worked: String.raw`
:::example Tutorial Set 2, Q2
In an assembly plant, machines $B_1$, $B_2$ and $B_3$ make 30%, 45% and 25% of the products, and 2%, 3% and 2% of their products respectively are defective.

**(a)** A finished product is picked at random. What is the probability it is defective?
**(b)** A product is found to be defective. What is the probability it was made by $B_2$?
:::

:::solution (a) Total probability
Let $D$ = defective. Multiply along each branch and add:
$$P(D) = 0.30(0.02) + 0.45(0.03) + 0.25(0.02) = 0.006 + 0.0135 + 0.005 = 0.0245.$$
About 2.45% of all products are defective.
:::

:::solution (b) Bayes
$$P(B_2 \mid D) = \frac{P(B_2)P(D \mid B_2)}{P(D)} = \frac{0.0135}{0.0245} = \frac{27}{49} \approx 0.5510.$$
$B_2$ makes 45% of the products but 55% of the defectives, because its rate (3%) is the highest.
:::

:::example Tutorial Set 2, Q4 — tiny rates
Mr George, Mr Charles and Mrs Joyce prepare 30%, 25% and 45% of an office's statements, and 0.01%, 0.005% and 0.003% of their statements are in error. A statement is in error. What is the probability that Mr George prepared it?
:::

:::solution Solution
Convert the percentages: $0.0001$, $0.00005$, $0.00003$. Then
$$P(E) = 0.30(0.0001) + 0.25(0.00005) + 0.45(0.00003) = 0.00003 + 0.0000125 + 0.0000135 = 0.000056,$$
$$P(\text{George} \mid E) = \frac{0.00003}{0.000056} = \frac{15}{28} \approx 0.5357.$$
Mrs Joyce prepares the most statements, yet Mr George — whose error rate is more than three times hers — is behind more than half the errors.
:::
`,
    quiz: [
      { q: 'Two machines make 60% and 40% of the output, with defect rates 1% and 5%. What is $P(\\text{defective})$?', o: ['0.03', '0.026', '0.06', '0.024'], a: 1, w: '$0.6(0.01) + 0.4(0.05) = 0.006 + 0.020 = 0.026$.' },
      { q: 'With the same numbers, a defective is found. What is the probability the second machine made it?', o: ['0.40', '0.77', '0.05', '0.23'], a: 1, w: '$0.020 / 0.026 \\approx 0.769$. The second machine makes most of the defectives despite making less of the output.' },
      { q: 'In Bayes’ theorem, the denominator $\\sum_i P(B_i)P(E \\mid B_i)$ is …', o: ['the prior of the source asked about', 'the total probability of the evidence $E$', 'always equal to 1', 'the largest likelihood'], a: 1, w: 'The bottom is $P(E)$, found by the law of total probability.' },
      { q: 'A rate of 0.005% written as a probability is …', o: ['0.005', '0.0005', '0.00005', '0.5'], a: 2, w: 'Divide a percentage by 100: $0.005/100 = 0.00005$.' },
      { q: 'The overall defect rate from several sources must lie …', o: ['above every source’s rate', 'between the smallest and largest source rates', 'below every source’s rate', 'anywhere between 0 and 1'], a: 1, w: 'It is a weighted average of the source rates.' },
    ],
    exam: String.raw`
- **Name your events** at the start: "Let $D$ = the item is defective, $G$ = made by George …". Examiners reward it and it stops you mixing $P(D\mid G)$ with $P(G\mid D)$.
- **Draw the tree or the table**, even when not asked — most marks are for the multiply-add-divide working.
- **Check:** $P(E)$ lies between the smallest and largest rates, and the posteriors add to 1.
- Keep **4 significant figures** until the final line; rounding $0.0245$ to $0.02$ early wrecks part (b).
`,
    practice: 'bayes',
  },
];
