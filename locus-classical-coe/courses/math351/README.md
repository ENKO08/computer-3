# MATH351 practice CBE

69 questions: the 2022 midsem (14 of its 15 questions) and three new papers (15, 20 and 20). Every question has worked steps.

## Run it

Open `index.html` in a browser. There is nothing to install or build, and it works offline.

## Add it to a website or app

**As a page of its own.** Copy the whole folder into the folder your site serves files from, then link to `math351-cbe/index.html`. Keep the files together, because the page loads the others by relative path.

**Inside an existing page.** Use a frame:

    <iframe src="/math351-cbe/index.html" title="MATH351 practice CBE"
            style="width:100%;height:90vh;border:0"></iframe>

**With your own quiz screens.** Import `questions.json` and leave the rest.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page and its styles |
| `app.js` | Timer, marking, review and saved progress |
| `questions.js` | The questions as the page reads them. Edit this one to change the page |
| `questions.json` | The same questions as plain data, for import into another app. The page does not read it |
| `vendor/` | KaTeX 0.16.9 (maths) and the Archivo font, each with its licence |

## Using questions.json

- **Shuffle the options.** In Papers 1 to 3 the right option is always first (`correctIndex` is 0). Shuffle before you show them, unless `keepOrder` is true.
- **Maths is LaTeX.** `$...$` is inline and `$$...$$` is on its own line. Render it with KaTeX or MathJax.
- **Some text has simple HTML**, such as `<b>`, `<em>` and data tables. Insert it as HTML, not plain text.
- **Question types:** `mcq`, `truefalse` and `parts`. Each part is a `number` or an `mcq`.
- **Typed numbers** are right when they are within `tolerance` of `answer`. The page also accepts fractions such as `-1/4`.
- **Part marks:** the page gives an equal share of the marks for each correct part.

## Good to know

- Progress and best scores are saved in each person's own browser, under the `localStorage` key `math351-cbe-v1`. Nothing is sent to a server, so scores do not follow a person to another device.
- The page follows the device's light or dark setting. To fix it to light, change the first tag in `index.html` to `<html lang="en" data-theme="light">`.
- The answers are in the files, so anyone who opens the page can find them. Use it for practice, not for a graded exam.
- The notes that used to mention "your screenshots" now refer to "the copy of the 2022 paper", so the page reads right for every student.

## In CALMA

On the CALMA site this practice CBE is served at `math351/cbe/`, beside the MATH 351 lessons, which are
built from `courses/studio/`. Its header links back to the lessons and to the CALMA home page.
