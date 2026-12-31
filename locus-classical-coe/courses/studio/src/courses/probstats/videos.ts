// "Watch" videos for each lesson, from the clearest reputable statistics channels: jbstatistics
// (Jeremy Balka) first, with 3Blue1Brown, StatQuest, Khan Academy, Equitable Equations, Ben Lambert and
// Dr. Dylan Spicker where they explain a topic better. Titles and channels were checked against
// YouTube's oEmbed data (noembed.com) on 29 Dec 2026.
import type { Video } from '../../kit/types';

const J = 'jbstatistics';
export const VIDEOS: Record<string, Video[]> = {
  intro: [
    { id: 'B1v9OeCTlu0', title: 'Basics of Probability: Unions, Intersections, and Complements', channel: J, why: 'Events, the addition rule and mutually exclusive events, with Venn diagrams.' },
    { id: 'bgCMjHzXTXs', title: 'An Introduction to Conditional Probability', channel: J, why: 'What “given” does to the sample space, with simple worked examples.' },
  ],
  bayes: [
    { id: '7t9jyikrG7w', title: 'The Law of Total Probability', channel: J, why: 'The weighted-average idea behind P(D), with two worked examples.' },
    { id: 'HZGCoVF3YvM', title: 'Bayes theorem, the geometry of changing beliefs', channel: '3Blue1Brown', why: 'The area picture of Bayes’ theorem — the same one in this lesson’s visual.' },
    { id: '9wCnvr7Xw4E', title: "Bayes' Theorem, Clearly Explained!!!!", channel: 'StatQuest with Josh Starmer', why: 'Deriving Bayes from the definition of conditional probability, step by step.' },
  ],
  rv: [
    { id: 'dOr0NKyD31Q', title: 'Discrete and continuous random variables', channel: 'Khan Academy', why: 'Telling counts from measurements, with many quick examples.' },
    { id: 'cqK3uRoPtk0', title: 'Constructing a probability distribution for random variable', channel: 'Khan Academy', why: 'Building a distribution by counting equally likely outcomes.' },
  ],
  pmf: [
    { id: 'uXtxKxYl1Iw', title: 'Valid discrete probability distribution examples', channel: 'Khan Academy', why: 'Checking the two conditions on several candidate PMFs.' },
    { id: 'Vyk8HQOckIE', title: 'The Expected Value and Variance of Discrete Random Variables', channel: J, why: 'Working with a PMF table — a bridge to the next part of the course.' },
  ],
  pdf: [
    { id: 'OWSOhpS00_s', title: 'An Introduction to Continuous Probability Distributions', channel: J, why: 'Densities, area as probability, and why P(X = a) = 0.' },
    { id: 'Fvi9A_tEmXQ', title: 'Probability density functions', channel: 'Khan Academy', why: 'From a histogram to a smooth density curve.' },
  ],
  cdf: [
    { id: 'T5UJ8QfsNUA', title: 'The Discrete Cumulative Distribution Function (CDF)', channel: 'Dr. Dylan Spicker', why: 'The staircase CDF and reading probabilities from its jumps.' },
    { id: 'E0-00DKtxo4', title: 'The Continuous Cumulative Distribution Function (CDF)', channel: 'Dr. Dylan Spicker', why: 'F as the area to the left, and f = F′.' },
  ],
  expectation: [
    { id: 'Vyk8HQOckIE', title: 'The Expected Value and Variance of Discrete Random Variables', channel: J, why: 'E(X) as a weighted average, built from a table.' },
    { id: 'Ro7dayHU5DQ', title: 'Deriving the Mean and Variance of a Continuous Probability Distribution', channel: J, why: 'The integral version, worked through in full.' },
  ],
  variance: [
    { id: 'Ro7dayHU5DQ', title: 'Deriving the Mean and Variance of a Continuous Probability Distribution', channel: J, why: 'E(X²) − μ² for a density, with every integral shown.' },
    { id: 'Vyk8HQOckIE', title: 'The Expected Value and Variance of Discrete Random Variables', channel: J, why: 'The discrete variance and standard deviation by the shortcut formula.' },
  ],
  mgf: [
    { id: 'oKENidY4kJA', title: 'Moment-Generating Functions (Discrete Case)', channel: 'Equitable Equations', why: 'Building an MGF and reading the mean and variance off its derivatives.' },
  ],
  bernoulli: [
    { id: '3dxZD_RnGGg', title: 'An introduction to the Bernoulli and binomial distributions', channel: 'Ben Lambert', why: 'The single trial, then many trials — the Bernoulli process in action.' },
    { id: 'UrOXRvG9oYE', title: 'Overview of Some Discrete Probability Distributions (Binomial,Geometric,Hypergeometric,Poisson,NegB)', channel: J, why: 'A map of the distributions that grow out of Bernoulli trials.' },
  ],
  binomial: [{ id: 'qIzC1-9PwQo', title: 'An Introduction to the Binomial Distribution', channel: J, why: 'The four conditions, where the formula comes from, and a worked example.' }],
  sampling: [
    { id: 'L2KMttDm3aY', title: 'An Introduction to the Hypergeometric Distribution', channel: J, why: 'Sampling with versus without replacement, and the counting formula.' },
    { id: 'syVW7DgvUaY', title: 'Introduction to the Multinomial Distribution', channel: J, why: 'More than two outcomes per trial, with a worked example.' },
    { id: '3RMfKrC3bRM', title: 'Discrete Probability Distributions: The Hypergeometric Distribution (STAT I – Full Lecture)', channel: J, why: 'A full lecture comparing the hypergeometric with the binomial.' },
  ],
  geometric: [
    { id: 'zq9Oz82iHf0', title: 'An Introduction to the Geometric Distribution', channel: J, why: 'Trials until the first success: assumptions, formula, mean and variance.' },
    { id: 'BPlmjp2ymxw', title: 'Introduction to the Negative Binomial Distribution', channel: J, why: 'Waiting for the kth success, and how it generalises the geometric.' },
  ],
  poisson: [
    { id: 'jmqZG6roVqU', title: 'An Introduction to the Poisson Distribution', channel: J, why: 'When counts are Poisson, and a worked example.' },
    { id: 'eexQyHj6hEA', title: 'The Relationship Between the Binomial and Poisson Distributions', channel: J, why: 'Why a binomial with large n and small p looks Poisson.' },
  ],
  choosing: [
    { id: 'UrOXRvG9oYE', title: 'Overview of Some Discrete Probability Distributions (Binomial,Geometric,Hypergeometric,Poisson,NegB)', channel: J, why: 'How to tell the named distributions apart.' },
    { id: 'Jm_Ch-iESBg', title: 'Discrete Probability Distributions: Example Problems (Binomial, Poisson, Hypergeometric, Geometric)', channel: J, why: 'Mixed problems: choose the model, then calculate.' },
  ],
};
