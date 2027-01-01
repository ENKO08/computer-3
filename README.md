# CALMA

Study tools for seven courses in one site. Each course has lessons that follow its notes, interactive
visuals or simulators, exam-style questions with worked solutions, and a study roadmap. Progress is saved
in the student's browser.

| Course | Where the code is | Built with |
| --- | --- | --- |
| Classical Control Systems | `courses/control/` | Vite 5, React 18, Tailwind 3 |
| TE 385 Signals and Systems | lessons in `courses/studio/`, trainer in `courses/te385/` | studio kit; trainer: Vite 8, React 19, Tailwind 4 |
| COE 381 Microprocessors | lessons in `courses/studio/`, trainer in `courses/coe381/` | studio kit; trainer: Vite 8, React 19, Tailwind 4 |
| MATH 351 Numerical Analysis | lessons in `courses/studio/`, practice CBE in `courses/math351/` | studio kit; CBE: plain HTML and JavaScript |
| COE 363 Data Structures and Algorithms | `courses/studio/` | studio kit |
| STAT 392 Probability and Statistics | `courses/studio/` | studio kit |
| COE 371 Linear Electronics | `courses/coe371/` | Vite 5, React 18, Tailwind 3 |

The home page is `hub/index.html` (plain HTML). Light and dark colours live in `theme/theme.css`, and the theme button in `theme/theme.js`; the build puts both into every page. The phone layout (screens up to 860px: bottom tab bar, tiles, pills) lives in `theme/phone.css`.

## Colours

Every page uses the colours of the CALMA logo: cyan `#58C4DD` for banners, buttons and the selected page, gold `#F0C674`
for highlights and near-black `#0E1117` for text. Cyan is too light to read as text on white, so text and thin lines use
a darker cyan, `#0B6F87`, and a darker gold, `#946200`. Inside diagrams, red, green, blue and purple keep their meanings.
The tokens are in each app’s `tailwind.config.js` (`brand`, `gold`), or `src/index.css` for the two trainers.

Signals and Systems and Classical Control Systems also have a **MATLAB Lab** (`#matlab` in each course): students
type a function or a MATLAB script and see the figure as MATLAB draws it. It is a MATLAB-syntax interpreter that
runs in the browser, shared by both courses from `courses/matlab/` (see its README).

## Run it on your computer

You need Node.js 22.12 or newer (`node -v` to check).

```
npm run setup     # installs each app's packages
npm run build     # builds everything into dist/
npm run preview   # opens the built site at http://localhost:4173
npm test          # runs every app's tests
```

To work on one app, go into its folder and use its own scripts, for example
`cd courses/studio && npm run dev`. Each app's README says how to add lessons or questions.

## How the pieces fit

- The apps use different versions of Vite, React and Tailwind, so each one installs and builds on its own.
- `courses/studio/` is one Vite project that builds five courses from a shared kit (lesson pages, study
  roadmap, visuals page, Mastery Lab). See its README.
- `courses/matlab/` has no build of its own: `courses/studio/` (for TE 385) and `courses/control/` both compile it
  with their own React, and its tests run inside `courses/studio`'s `npm test`.
- `scripts/build.mjs` builds everything and lays it out like this:

  ```
  dist/index.html            CALMA home page
  dist/control/              Classical Control Systems
  dist/te385/                TE 385 lessons;  dist/te385/trainer/   the TE 385 trainer
  dist/coe381/               COE 381 lessons; dist/coe381/trainer/  the COE 381 trainer
  dist/math351/              MATH 351 lessons; dist/math351/cbe/    the practice CBE
  dist/coe363/               COE 363 Data Structures and Algorithms
  dist/stat392/              STAT 392 Probability and Statistics
  dist/coe371/               COE 371 Linear Electronics
  dist/shared/               code and fonts shared by the studio courses
  ```

- The numbers on the home page cards are counted from each course's source when you build
  (`scripts/counts.mjs`), so they stay right when you add lessons or questions.
- Every course links back to the home page with `../index.html`; the trainers and the CBE link to
  `../../index.html` and back to their course's lessons.
- Each course saves progress under its own key in the browser's local storage:
  `locus-control-progress-v1`, `calm-te385-progress-v1`, `calm-coe381-progress-v1`, `calm-math351-progress-v1`,
  `calm-coe363-progress-v1`, `calm-stat392-progress-v1`, `calm-coe371-progress-v1`, and for the older tools
  `te385:v1:…`, `coe381:v1:…` and `math351-cbe-v1`. The home page reads them to show progress on each card.
  Keep these keys as they are, or students lose their progress. The control key still says "locus" on purpose.

## The standalone COE371 site

The Linear Electronics course can also be built on its own, without the CALMA links, as the separate COE371 site:

```
cd courses/coe371
VITE_STANDALONE=1 npm run build    # the site is in courses/coe371/dist
```

## Deploy on Vercel

`vercel.json` already sets the install command (`npm run setup`), the build command (`npm run build`) and the
output folder (`dist`). Import the GitHub repository in Vercel and deploy; there is nothing else to set.
`package.json` asks Vercel for Node 22.

## Add another course

The quickest way is the studio kit: write the lessons, problems, videos and widgets as a new course in
`courses/studio/src/courses/<name>/`, add an entry file and a page, and the build picks it up (see
`courses/studio/README.md`). Then add its card to `hub/index.html` and its numbers to `scripts/counts.mjs`.

A course with its own build instead goes in `courses/<name>/`: add its name to `BUILT` in `scripts/build.mjs`
and to the `setup` and `test` scripts in `package.json` (or to `COPIED` if it is plain HTML), give it a link back
to `../index.html`, and add its card to the home page.

## Credits

The home page uses Inter (SIL Open Font License 1.1); KaTeX's Main font (MIT) is also in the folder. Their licences are in `hub/fonts/`.
Videos linked from the lessons belong to their creators and open on YouTube.
