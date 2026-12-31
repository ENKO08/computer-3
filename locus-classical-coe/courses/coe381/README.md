# COE 381 trainer

A CPU simulator, eight concept labs and a timed exam engine, built from the course notes.
React, TypeScript and Tailwind CSS.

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
   Use new ids: `2-01`, `2-02` and so on.
2. Add it at the bottom: `export const QUESTIONS = [...BATCH_1, ...BATCH_2]`.
3. In `tests/questions.test.ts`, add a check that works out each answer with the helpers in `src/lib`.
4. Run `npm test`, then `npm run build`.

The question count, the timer, the topic totals and the review screen update by themselves.
`src/data/types.ts` lists every field, including what `sim` can load into each lab.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/lib` | All the arithmetic. No interface code. `alu`, `radix`, `perf`, `decode`, `pipeline`, `serial`, `interrupts`, `signals`, `cpu` |
| `src/data` | Questions, topics, simulator programs, watch-outs |
| `src/simulator` | The CPU view and its datapath drawing |
| `src/labs` | One file per lab |
| `src/exam` | Setup, timer, question palette, feedback, results |
| `tests` | The ALU is checked on all 65,536 pairs of 8-bit values. Every keyed answer is recomputed |

## Conventions used

- P = 1 means an even number of 1s in the result.
- After SUB and CMP, C = 1 means a borrow (8085 and x86). The ALU lab can switch to the raw carry-out.
- One transfer or one register operation is one microcycle. Decoding is shown but not counted.
- The simulator uses 8085-style opcodes with 8-bit addresses, so it is a teaching machine and not an exact 8085.

## In CALMA

On the CALMA site this trainer is served at `coe381/trainer/`, beside the COE 381 lessons, which are built
from `courses/studio/`. Its header links back to the lessons and to the CALMA home page.
