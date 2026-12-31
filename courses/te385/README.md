# TE 385 trainer

A system simulator, seven concept labs and a timed exam engine for Signals and Systems, built from the
course slides. React, TypeScript and Tailwind CSS, with KaTeX for the maths.

## Open it

`dist/index.html` is the finished app in one file. Double-click it. It works offline.

To change the code:

```
npm install
npm run dev      # live preview
npm test         # recompute every answer
npm run build    # rebuild dist/index.html
```

## Add questions

1. Open `src/data/questions.ts`. Below `BATCH_1`, write `const BATCH_2: Question[] = [ ... ]`.
   Use new ids: `2-01`, `2-02` and so on. Text between dollar signs is LaTeX.
2. Add it at the bottom: `export const QUESTIONS = [...BATCH_1, ...BATCH_2]`.
3. In `tests/questions.test.ts`, add a check that works out each answer with the helpers in `src/lib`.
4. Run `npm test`, then `npm run build`.

The question count, the timer, the topic totals and the review screen update by themselves.
`src/data/types.ts` lists every field, including what `sim` can load into each lab.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/lib` | All the maths. No interface code. `tones` (periods, power, line spectra), `energy`, `pw` (shift, scale, flip), `seq` (convolution, block diagrams, recursion), `systems` (property tests), `fourier`, `pz` (poles, zeros, ROC, partial fractions) |
| `src/data` | Questions, topics, watch-outs |
| `src/simulator` | Convolution sum, convolution integral, block diagram, recursion |
| `src/labs` | One file per lab. Laplace and z share `PlaneLab.tsx` |
| `src/exam` | Setup, timer, question palette, feedback, results |
| `tests` | The helpers are checked against the worked examples in the slides and against direct integration or summation. Every keyed answer is recomputed |

## Conventions used

- sinc is sin(x)/x in the Fourier transform questions (Lecture 4) and sin(πx)/(πx) in the Fourier series ones (Lecture 3). Each question says which.
- a₀ is the average value, as in Lecture 3.
- Left-sided sequences use u[−n−1], as in Lecture 13.
- Partial fractions handle different real poles only, which is what the lectures cover.

## In CALMA

On the CALMA site this trainer is served at `te385/trainer/`, beside the TE 385 lessons, which are built
from `courses/studio/`. Its header links back to the lessons and to the CALMA home page.
