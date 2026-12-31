# CALMA · Classical Control Systems

An interactive companion to the Classical Control Systems lecture notes (Lectures 2–7, Unit 3 Stability,
Root Locus Method, Introduction to Compensation). React + TypeScript + Tailwind CSS, with HTML5 Canvas
and SVG for every plot. Nothing is pre-drawn: every curve comes from the math engine.

## What is inside

- **Simulator** (`#sim`): drag poles and zeros on the s-plane (ζ rays, ωn circles, settling-time lines,
  live σ/ωd/θ geometry). The step, impulse, ramp or ½t² response updates as you drag, with tr, tp, %OS,
  ts (2 % and 5 %) and e(∞) measured from the simulated curve and compared with the second-order
  formulas. A mass–spring–damper moves in sync with y(t). Root-locus mode sweeps K and draws every
  sketching rule live (real-axis segments, asymptotes, break points, departure/arrival angles,
  jω crossings with their gain). Right-half-plane poles flash UNSTABLE and the plot clamps;
  jω-axis poles show sustained oscillation.
- **28 lessons in 7 parts** (`#l-<id>`) that follow the notes in order, each opening with an
  "In plain words" summary and links to what to read first, then derivations, the notes' worked
  examples, embedded widgets and "Load in Simulator" buttons, and ending with a "Watch next" list of
  YouTube videos (Neso Academy first; Brian Douglas, 3Blue1Brown, Christopher Lum, MIT OCW and Welch Labs
  where Neso's series stops). Part 0, Foundations, covers what the notes take for granted: open and
  closed loop, complex numbers, roots and completing the square, exponentials and differential equations.
- **Midsem prep**: three lessons — RLC circuits with impedances, reducing feedback diagrams step by step
  (eight walk-throughs), and finding rise/peak/settling time and c(t) from a block diagram — each with a
  practice set in the Mastery Lab.
- **Mastery Lab** (`#lab`, `#challenges`): 105 problems. Answers can be numbers or whole expressions
  (for example `G1G2/(1+G1H1+G1G2)` or `1 - e^(-3t)(cos(4t) + 0.75 sin(4t))`), checked by evaluating both
  sides at random values; many have step-by-step solutions that open one step at a time. Plus 9 sandbox
  challenges validated live against the simulated response.
- **MATLAB Lab** (`#matlab`, `#matlab-<example id>`): type G(s) and see its step response, root locus, Bode plot
  or Nyquist plot drawn the way MATLAB draws them, or write a MATLAB script in the editor and run it. 26 examples
  follow the lessons, and lessons with an example show a "Try it in MATLAB" card. The interpreter is shared with
  Signals and Systems and lives in `../matlab/` (see its README).

## Code map

| Path | What it does |
|---|---|
| `src/math/controlMath.ts` | Transfer functions, poles/zeros, DC gain, stability, step/impulse/ramp responses (closed form for 1st/2nd order, RK4 otherwise), measured specs, second-order formulas, error constants |
| `src/math/rootLocus.ts` | Branch tracing and Rules 4–8 |
| `src/math/routh.ts` | Routh table with ε, row-of-zeros/auxiliary polynomial, K-range search |
| `src/math/mason.ts` | Mason's gain formula with symbolic gains |
| `src/math/partialFractions.ts` | Expansion with repeated/complex poles and improper fractions |
| `src/math/poly.ts`, `complex.ts`, `format.ts`, `expr.ts` | Polynomials and roots, complex numbers, LaTeX output, safe answer parser |
| `src/store/sim.ts` | Simulator state, presets, animated transitions |
| `src/components/` | s-plane, response plot, mass–spring–damper, readouts, simulator layout |
| `src/widgets/` | Lesson widgets (Mason lab, Routh lab, block-diagram renderer `bd.tsx`, circuits and the RLC workbench, the find-the-time calculator, foundations widgets, …) |
| `src/lessons/` | Lesson text (a small Markdown dialect with `$math$`, `@sim` and `@widget`), `plain.ts` (plain-words summaries), `videos.ts` (video links) |
| `src/lab/` | Practice problems (`problems.ts`, `midsem.ts`), block-diagram data and reduction walks (`bdData.ts`), sandbox challenges |
| `src/presets.ts` | Every simulator example taken from the notes |

## Run it

```bash
npm install
npm run dev        # local development server
npm test           # 140 checks: the math engine against the notes' worked examples, every midsem answer
                   # against Mason's formula or the formulas, and every content link
npm run build      # static site in dist/
```

`dist/` uses relative paths, so it can be hosted anywhere: drag the folder onto Netlify Drop, or push it
to a GitHub repository and turn on GitHub Pages for that folder.

## Notes

- The lessons and the simulator leave out Bode plots, because the lecture notes do not cover frequency
  response. The MATLAB Lab can still draw them (`bode`, `margin`, `nyquist`).
- Progress is stored in the browser's localStorage only.
- Videos open on YouTube. When the site is hosted on its own (not inside the Claude viewer) they show
  thumbnails and can also play inline.
