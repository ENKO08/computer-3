# CALMA · MATLAB Lab

A MATLAB-syntax interpreter with MATLAB-style figures, written in TypeScript so it runs in the student's
browser. Two courses use it:

| Course | Page | Examples |
| --- | --- | --- |
| TE 385 Signals and Systems | `te385/#matlab` | `examples/signals.ts` (`SIGNAL_EXAMPLES`) |
| Classical Control Systems | `control/#matlab` | `examples/control.ts` (`CONTROL_EXAMPLES`) |

Real MATLAB cannot run inside a web page, so this is an interpreter for the commands these two courses use.
The code students type is ordinary MATLAB: the page has a **Copy code** button and a link to MATLAB Online,
and the same script runs there unchanged.

## What students see

- **Quick box** at the top of the page. Signals: type `e^(-2t)u(t)` or `x[n] = 0.8^n u[n]` and see the
  waveform, the MATLAB code that draws it, and a note on anything that was changed to make it valid MATLAB
  (`e^` becomes `exp`, `2t` becomes `2*t`, `*` becomes `.*`). Control: type G(s) (or num and den) and pick
  step, closed-loop step, impulse, Bode, margins, root locus, Nyquist or the pole-zero map.
- **Editor, Command Window, figures and workspace**, laid out like the MATLAB desktop. Run with the button,
  Ctrl+Enter or F5. Errors use MATLAB's wording, with the line marked in the gutter.
- **Figures** in MATLAB's default look (grey figure, white axes, the default colour order, TeX labels).
  Pointing at a curve shows a datatip; root-locus datatips give the gain, damping, overshoot and frequency,
  like MATLAB's. Step plots offer the peak, settling time, rise time and steady state markers. Figures can be
  saved as PNG.
- **Examples** for each lesson, chosen from a list on the page. Each lesson that has one shows a
  "Try it in MATLAB" card that opens `#matlab-<example id>`.

## Folders

```
engine/        the interpreter, with no React in it
  lexer.ts, parser.ts, ast.ts    MATLAB syntax: command syntax, matrices, transpose, local functions
  interp.ts                      values, indexing, assignment, errors; def() registers a built-in function
  values.ts, ops.ts, format.ts   arrays, operators with implicit expansion, MATLAB's number display
  linalg.ts                      solve, det, expm, eig, roots
  lti.ts                         tf, zpk and ss models
  sym.ts                         symbolic expressions
  plotting.ts                    figures, axes and line styles
  lib/                           the built-in functions: math, text, plot, control, signal, symlib
ui/            the React parts: MatlabLab (the page), QuickSignals, QuickControl, Editor, FigureView,
               LessonCard (the "Try it in MATLAB" card), reference.ts (the function list on the page)
examples/      the example scripts, grouped by lesson id
test/          engine.test.ts (the checks), run.ts (runs them on their own)
```

## How it is wired into the two apps

This folder has no `package.json`. Each app compiles it with its own React:

- `vite.config.ts`: `resolve.dedupe: ['react', 'react-dom']` and `server.fs.allow: ['..']`
- `tsconfig.json`: a `paths` entry for React and `../matlab/...` in `include`
- `tailwind.config.js`: `../matlab/ui/**/*.{ts,tsx}` in `content`

The page is loaded with `React.lazy`, so its code is a separate file that only downloads when a student
opens the MATLAB Lab.

## Add an example

Add an object to `examples/signals.ts` or `examples/control.ts`:

```ts
{ id: 'sig-echo', lesson: 'convolution', title: 'An echo is a convolution', blurb: 'One line on what it shows.',
  code: String.raw`x = [1 2 3];
h = [1 0 0.5];              % the sound, then a quieter copy two samples later
y = conv(x, h)
stem(0:numel(y)-1, y)` },
```

`id` must be new and start with `sig-` or `ctl-`. `lesson` is the id of the lesson whose card should link to it. The tests run every example and fail if it
raises an error or a warning, and the home page counts the examples when the site is built.

## Add a function

Register it in the right file under `engine/lib/`:

```ts
def('myfun', (args, nargout, ip) => { /* return an array of output values */ });
```

Add its name to a group in `ui/reference.ts` (the tests check that every name listed there exists) and a
check to `test/engine.test.ts`.

## Tests

```
../studio/node_modules/.bin/tsx test/run.ts      # from this folder, after npm run setup at the root
```

The same checks also run as part of `npm test` in `courses/studio`. They compare the display with MATLAB's
output (number formats, models, symbolic results, error messages), check the control and signal functions
against known answers, and run every example and every quick-box preset.

## Where it differs from MATLAB

- It covers the commands the two courses use, not all of MATLAB or its toolboxes. There are no 3-D plots,
  Simulink, apps or file input, and scripts cannot pause for `input`. A script stops after 8 seconds.
- Arrays of models (`[G1 G2]`) and symbolic arrays are not supported.
- `stepinfo` measures the exact response, so it can differ from MATLAB in the fourth significant figure.
  `rand` gives MATLAB's default numbers; `randn` does not.
- Symbolic results print in MATLAB's style; for unusual expressions the form can differ while the value is
  the same.
