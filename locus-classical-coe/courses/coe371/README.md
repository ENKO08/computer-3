# CALMA · Linear Electronics (COE 371)

Interactive lessons that follow the topics and notation of Sedra & Smith's *Microelectronic Circuits*:
op amps, semiconductors and pn junctions, diodes, MOSFETs and short-channel effects, BJTs, small-signal
models, the common-source amplifier, the Miller effect, the two-stage CMOS op amp, the CMOS inverter,
delay and power, and IC fabrication.

Every lesson has an "In plain words" box, the key ideas, a live simulator, a worked example, five quick
questions, a "Beyond the course" section and videos to watch next. The Mastery Lab has five practice
problems per lesson with hints and step-by-step solutions.

It uses the same framework and look as the Classical Control Systems course (Vite 5, React 18, Tailwind 3, KaTeX).

## Run it

```
npm ci
npm run dev        # http://localhost:5173
npm test           # content checks and every practice answer recomputed
npm run build      # into dist/, linking back to the CALMA home page
VITE_STANDALONE=1 npm run build   # the separate COE371 site, without CALMA links
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/legacy/engine.js` | The lesson text (HTML) and the 18 simulators: device models, SVG plots and cross-sections |
| `src/lessons/meta.ts` | Course order, parts, short titles, simulator titles and the practice topic of each lesson |
| `src/lessons/plain.ts` | "In plain words" text and the "Know this first" links |
| `src/lessons/videos.ts` | Videos after each lesson (Neso Academy first) |
| `src/lab/set-*.ts` | Mastery Lab problems; answers are computed from the givens in code |
| `test/micro.test.ts` | Checks lessons, links and videos, and recomputes the answers with the simulators' own models |

Progress is saved in the browser under `calm-coe371-progress-v1`. The standalone site also reads the
original COE371 site's `coe371-progress` key the first time, so finished quizzes carry over.

## Add a practice problem

Add it to the right `src/lab/set-*.ts` file and to the list at the bottom of that file. Compute every
answer from the numbers in the prompt (see the existing problems), give it steps, and run `npm test`:
the tests check that each answer appears in its own working and is accepted when typed to three figures.
