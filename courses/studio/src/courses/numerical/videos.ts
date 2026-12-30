// "Watch" videos for each lesson. SkanCity Academy first, as asked: its numerical-methods series
// follows the same order and examples as these notes. Where SkanCity has no video on exactly the
// lesson's topic, the next choice is the Holistic Numerical Methods series (numericalmethodsguy, and
// civilengineeringprof for Simpson's 3/8 rule), the source many of the notes' examples are adapted
// from, then other clear, directly relevant teachers. Titles and channels were checked against
// YouTube's oEmbed data (noembed.com) on 29–30 Dec 2026.
import type { Video } from '../../kit/types';

const S = 'SkanCity Academy';
const K = 'numericalmethodsguy';
export const VIDEOS: Record<string, Video[]> = {
  naive: [
    { id: '49IYGHM8FrI', title: '🟢01a - Intro to Naive Gaussian Elimination - Example 1', channel: S, why: 'Forward elimination and back substitution on a first example, step by step.' },
    { id: 'nhOPM0uwDzg', title: '🟢01c - Systems of Linear Equations using Naive Gaussian Elimination - Example 3', channel: S, why: 'A second worked system, with every multiplier written out.' },
    { id: '3KnMUy0AXVE', title: 'Chapter 04.06: Lesson: Naive Gaussian elimination: Theory: Part 1 of 2', channel: K, why: 'The general algorithm behind the rocket example in the notes.' },
  ],
  roundoff: [
    { id: 'qqAThAjrLQg', title: 'Chapter 04.06: Lesson: Pitfalls of Naive Gaussian Elimination', channel: K, why: 'Division by zero and round-off: the two pitfalls of this lesson.' },
    { id: 'p-Crxhlx4Wc', title: 'Chapter 04.06: Lesson: Naive Gaussian Elimination Example: Round Off Error Issues Part 1 of 3', channel: K, why: 'The same system as Examples 2 and 3, worked with a fixed number of digits.' },
  ],
  pivoting: [
    { id: 'Pi7rbe3o0Ek', title: '🟢02a - Gaussian Elimination with Partial Pivoting : Example 1', channel: S, why: 'Choosing the pivot row, switching and eliminating, on a full example.' },
    { id: 'DAMKhFwSaw8', title: 'Chapter 04.06: Lesson: Gaussian Elimination with Partial Pivoting: Theory', channel: K, why: 'Why the largest entry in the column makes the best pivot.' },
    { id: 'Q_F9TlQnjV0', title: 'Chapter 04.06: Lesson: Gauss Elimination with Partial Pivoting: Round Off Issues: Example: Pt 2/3', channel: K, why: 'The round-off example again, now with partial pivoting.' },
    { id: 'UV7WJMoeauw', title: 'Chapter 04.06: Lesson: Determinant of a Matrix Using Forward Elimination: Background', channel: K, why: 'The theorems behind reading a determinant off forward elimination.' },
  ],
  lu: [
    { id: 'Bnvf1WO7vlo', title: '🟢03a - LU Decomposition : Example 1', channel: S, why: 'Building L from the multipliers and U from the elimination, then the two solves.' },
    { id: 'wf7e8tV2kbs', title: 'Chapter 04.07: Lesson: Why use LU Decomposition?', channel: K, why: 'The operation counts that make LU worth it for many right-hand sides.' },
  ],
  inverse: [
    { id: 'Ll2DLHZYHVY', title: 'Chapter 04.07: Lesson: LU Decomposition Method: Finding Inverse of a Matrix : Background', channel: K, why: 'Why each column of the inverse is one more pair of triangular solves.' },
    { id: 'dza5JTvMpzk', title: 'Chapter 04.07: Lesson: LU Decomposition Method: Finding Inverse of a Matrix: Example', channel: K, why: 'The inverse of the rocket matrix, as in Example 3 of the notes.' },
    { id: 'AUrEgcuov2Y', title: 'GAUSSIAN ELIMINATION USING COMPLETE PIVOTING: EXAMPLE 1', channel: 'PLAIN AND CIVIL - MATHEMATICS', why: 'Row and column switches together, and how the unknowns are reordered.' },
  ],
  cholesky: [
    { id: 'CBkdQSu7NnY', title: '🟢04 - Cholesky Decomposition Method (Algorithm)', channel: S, why: 'The row-by-row algorithm for H and the two triangular solves.' },
    { id: 'CzuWrFVZelY', title: 'Numerical Solutions of Linear Systems - Cholesky Decomposition/Factorisation', channel: 'The Math Guy', why: 'A second worked factorisation, checking HHᵀ = A at the end.' },
  ],
  tridiagonal: [
    { id: 'vzqwV-REmkw', title: '🟢05 - Thomas Algorithm for Solving Tri-diagonal Matrix Systems', channel: S, why: 'The two recurrences and the bidiagonal solves, by hand.' },
    { id: 'UBYQccUdrOM', title: 'Thomas Algorithm method for factorizing tridiagonal systems', channel: 'Reindolf Boadu', why: 'The factorisation itself, written as L and U, as in the notes.' },
  ],
  jacobi: [
    { id: 'RiT4eWGKJpQ', title: '🟢06a - Jacobi Iteration Method: Example 1', channel: S, why: 'Rearranging each equation and sweeping with the old values.' },
    { id: 'rmoy7Mp67Ag', title: '🟢06c - Jacobi Iteration Method in Matrix Form: Example 1', channel: S, why: 'T_J = −D⁻¹(L + U) and c_J = D⁻¹b, then the iteration.' },
  ],
  gaussseidel: [
    { id: 'ajJD0Df5CsY', title: 'Chapter 04.08: Lesson: Gauss-Seidel Method of Solving Simultaneous Linear Equations: Example: Part 1', channel: K, why: 'A Gauss–Seidel example worked iteration by iteration, with the relative errors. SkanCity has no Gauss–Seidel video.' },
    { id: 'V8m5pEREhzw', title: 'Chapter 04.08: Lesson: Gauss-Seidel Meth of Solving Simul Linear Eqns: Pitfalls Advantages: Part 2/2', channel: K, why: 'Diagonal dominance, divergence, and when reordering helps.' },
  ],
  sor: [
    { id: 'RoyUP2dVCD4', title: '🟢08 - Successive Over - Relaxation Method 1: Example 1', channel: S, why: 'The relaxation step with ω on a worked example.' },
    { id: 'Rd5Fevrk5MY', title: 'Successive Over Relaxation (SOR) Example', channel: 'Reindolf Boadu', why: 'Another worked SOR example, with the iteration table.' },
    { id: 'D3S185K4WWc', title: 'Numerical Methods for Linear Systems - SOR', channel: 'The Math Guy', why: 'The SOR formula and how ω changes the speed of convergence.' },
  ],
  fixedpoint: [
    { id: 'I-B9MGK3gwU', title: '🟢09a - Fixed Point Iteration Method (Intro): Example 1', channel: S, why: 'Fixed-point iteration in one variable: the idea behind x = G(x).' },
    { id: 'awEDCCFZhxY', title: '🟢10a - Fixed Point Iteration Method for Multivariable Functions (Jacobi and Gauss-Seidel Method) Ex1', channel: S, why: 'Systems: functional iteration and its Gauss–Seidel variant, as in Exercise 1.' },
    { id: 'GFi8NO56m4I', title: '🟢10b - Fixed Point Iteration Method for Multivariable Functions (Jacobi and Gauss-Seidel Method) Ex2', channel: S, why: 'A second system, comparing the two variants.' },
  ],
  newton: [
    { id: 'AxqIrsDkro4', title: "🟢11a - Newton - Raphson Method for Functions of Several Variables (Non-Linear Systems of Equ's) 1", channel: S, why: 'The Jacobian, the linear solve for h and the update, by hand.' },
    { id: 'p0SBubUfwiI', title: "Newton's Method for Systems of Nonlinear Equations", channel: 'Oscar Veliz', why: 'A clear picture of why the method converges so fast near a root.' },
  ],
  direct: [
    { id: 'MMEorjd2WCU', title: '🟢12a - Direct Method of Interpolation: Linear Interpolation', channel: S, why: 'Choosing the bracketing points and solving for a₀ and a₁.' },
    { id: 'CMzyQjp8cdk', title: '🟢12b - Direct Method of Interpolation: Quadratic Interpolation', channel: S, why: 'The 3 × 3 system for the quadratic, as in Example 2.' },
  ],
  lagrange: [
    { id: 'Ol1rijwHxFo', title: '🟢13b - Lagrange Method of Interpolation: Quadratic Interpolation', channel: S, why: 'The weights Lᵢ(t) worked out at a point.' },
    { id: 'lVSui5rqxUc', title: 'Chapter 05.04: Lesson: Lagrangian Interpolation: Cubic Interpolation: Example: Part 2 of 2', channel: K, why: 'The cubic rocket example of the notes, worked with four Lagrange weights.' },
  ],
  divided: [
    { id: 'D7H4zR4ELJ0', title: "🟢14 - Newton's Divided Difference Polynomial Method: Linear and Quadratic Interpolation", channel: S, why: 'b₀, b₁ and b₂ from divided differences.' },
    { id: 'cWbX8sLXDWo', title: "Chapter 05.03: Lesson: Newton's Divided Diff Poly Interpolation: Quadratic: Example: Part 2 of 2", channel: K, why: 'The rocket example by Newton’s method, as in Example 2.' },
  ],
  trapezium: [
    { id: '77ygPl4NQ5I', title: 'Chapter 07.02: Lesson: Single Application Trapezoidal Rule: Example', channel: K, why: 'Example 1 of the notes: the rocket distance with one trapezium.' },
    { id: 'Dx7fDb6boRA', title: 'Chapter 07.02: Lesson: Composite Trapezoidal Rule: Example', channel: K, why: 'The multiple-segment rule on the same integral.' },
    { id: 'wjuY1erZrgs', title: 'Chapter 07.02: Lesson: Composite (Multiple Segment) Trapezoidal Rule Error: Example', channel: K, why: 'Using the error formula, as in the last part of the lesson.' },
  ],
  simpson13: [
    { id: 'qAVk2P5-Nvc', title: "Chapter 07.03: Lesson: Simpson's One Third Rule: Derivation", channel: K, why: 'Where the weights 1, 4, 1 and the factor h/3 come from.' },
    { id: 'RcstptRFexU', title: 'Chapter 07.03: Lesson: Composite (Multiple) Segment Simpsons One Third Rule: Example: Part 1 of 2', channel: K, why: 'The multiple-segment rule on the rocket integral, as in Example 2.' },
  ],
  simpson38: [
    { id: 'cZJKXVKI2X4', title: 'Lecture 07.08 Simpsons 3/8 Rule for Integration Part 1of 7', channel: 'civilengineeringprof', why: 'Deriving the 3/8 rule from a cubic through four points.' },
    { id: 'nu-pcmwnMqw', title: 'Lecture 07.08 Simpsons 3/8 Rule for Integration Part 3 of 7', channel: 'civilengineeringprof', why: 'A single application checked against the exact answer, then multiple segments.' },
    { id: '1R858krMW4Q', title: 'Lecture 07.08 Simpsons 3/8 Rule for Integration Part 6 of 7', channel: 'civilengineeringprof', why: 'A later part of the same seven-part lecture that the notes’ 3/8 examples follow; watch it after Part 3.' },
  ],
};
