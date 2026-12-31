# CALMA studio courses

One Vite project that builds five CALMA courses from a shared kit:

| Page | Course | Source | Accent |
| --- | --- | --- | --- |
| `coe363/` | COE 363 Data Structures and Algorithms | `src/courses/dsa/` | `#FF9B4A` |
| `stat392/` | STAT 392 Probability and Statistics | `src/courses/probstats/` | `#EBD14E` |
| `te385/` | TE 385 Signals and Systems (lessons) | `src/courses/signals/` | `#6E8BFF` |
| `coe381/` | COE 381 Microprocessors (lessons) | `src/courses/micro/` | `#3FB950` |
| `math351/` | MATH 351 Numerical Analysis (lessons) | `src/courses/numerical/` | `#FF7EB6` |

Every course gets the same pages: a home page with the study roadmap (stages, "next up" lesson,
practice checkpoints, exam readiness), lesson pages, a page of every visual, and the Mastery Lab.

```
npm install        # or npm ci
npm run dev        # http://localhost:5173/coe363/ and the other pages
npm run build      # type-checks, then builds dist/ (shared code and fonts in dist/shared/)
npm test           # recomputes every Mastery Lab answer and checks every course's structure
```

`npx tsx test/all.test.ts num` runs one course's tests (`dsa`, `ps`, `sig`, `mpu` or `num`), and
`npx tsx test/all.test.ts matlab` runs the MATLAB Lab's checks.

## MATLAB Lab

TE 385 also has a MATLAB Lab (`te385/#matlab`). Its code is in `../matlab/` (see that README); a course turns
it on with the `matlab` field of its `CourseDef`, as `src/courses/signals/index.ts` does:

```ts
matlab: { kind: 'signals', examples: SIGNAL_EXAMPLES },
```

That adds "MATLAB" to the course's menu and a "Try it in MATLAB" card to each lesson that has an example. The
page is loaded only when it is opened, so the other courses do not download it.

## Where things are

```
src/kit/                    the shared framework: App, views (Home, LessonView, VisualsView, LabView),
                            components (Rich text with maths and callouts, Plot, Stepper, Quiz, WatchNext), types
src/courses/<course>/
  index.ts                  the CourseDef: code, name, accent, parts, intro, features, exam note, extra link
  lessons/part1.ts …        the lessons, one file per part
  lab/                      Mastery Lab topics and problems (index.ts lists TOPICS, PROBLEMS and SOURCES)
  videos.ts                 the "Watch" videos for each lesson
  widgets/                  the interactive visuals, registered by name in widgets/index.tsx
  engine/                   the maths the widgets and the tests share
src/entries/<code>.tsx      mounts one course
<code>/index.html           the page for one course, written by scripts/pages.mjs
test/                       one test file per course, plus check.ts (structure checks every course must pass)
```

## Add a lesson

Lessons are objects of type `Lesson` (see `src/kit/types.ts`). The text fields use a small dialect:
`$…$` and `$$…$$` for maths, `##` headings, tables, callouts (`:::note`, `:::key`, `:::example`,
`:::warn`, `:::worked` then `:::solution`), and `@widget name | arg` to place a visual. Write lesson text in
``String.raw`…` `` and never type `${` inside it. Give each lesson a practice topic, at least four quiz
questions, and at least one video in `videos.ts`; `npm test` checks all of this.

## Add a problem

Problems live in `lab/problems*.ts`. A numeric field is `{ label, answer, abs }` (accepted within ± abs) or
`{ label, answer, tol }` (relative). Add the problem's recomputation to the course's test file, so the typed
answer is checked against the engine.

## Add a course

1. Make `src/courses/<name>/` with the files above and export its `CourseDef`.
2. Add `src/entries/<code>.tsx`, add the code to `PAGES` in `vite.config.ts` and to the table in
   `scripts/pages.mjs`, then run `node scripts/pages.mjs` to write `<code>/index.html`.
3. Add it to `scripts/counts.ts`, and a test file to `test/all.test.ts`.
4. In the CALMA root, add its card to `hub/index.html`. The build picks the page up from `PAGES`.
