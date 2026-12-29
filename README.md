# CALM

Study tools for four courses in one site. Each course has its own explanations, things to try and
exam-style questions with worked solutions. Progress is saved in the student's browser.

| Folder | Course | What it is | Built with |
| --- | --- | --- | --- |
| `hub/` | CALM home page | Links to every course and shows each student's progress | Plain HTML |
| `courses/control/` | Classical Control Systems | Lessons, pole–zero simulator, Mastery Lab, videos | Vite 5, React 18, Tailwind 3 |
| `courses/te385/` | TE 385 Signals and Systems | Convolution and recursion simulator, labs, timed exams | Vite 8, React 19, Tailwind 4 |
| `courses/coe381/` | COE 381 Microprocessors | 8085-style CPU simulator, labs, timed exams | Vite 8, React 19, Tailwind 4 |
| `courses/math351/` | MATH 351 Numerical Analysis | Practice CBE: mock papers and lecture drills | Plain HTML and JavaScript |

## Run it on your computer

You need Node.js 22.12 or newer (`node -v` to check).

```
npm run setup     # installs each course's packages
npm run build     # builds everything into dist/
npm run preview   # opens the built site at http://localhost:4173
npm test          # runs every course's tests
```

To work on one course, go into its folder and use its own scripts, for example
`cd courses/te385 && npm run dev`. Each course's README says how to add questions or lessons.

## How the pieces fit

- The courses use different versions of Vite, React and Tailwind, so each one installs and builds on its own.
- `scripts/build.mjs` builds the three React courses, copies MATH 351 as it is, and puts the home page at `dist/index.html`:

  ```
  dist/index.html      CALM home page
  dist/control/        Classical Control Systems
  dist/te385/          TE 385
  dist/coe381/         COE 381
  dist/math351/        MATH 351
  ```

- The numbers on the home page cards (lessons, labs, questions, papers) are counted from each course's
  source when you build (`scripts/counts.mjs`), so they stay right when you add questions.
- Every course links back to the home page with `../index.html`.
- Each course saves progress under its own key in the browser's local storage: `locus-control-progress-v1`,
  `te385:v1:…`, `coe381:v1:…` and `math351-cbe-v1`. The home page reads them to show progress on each card.
  Keep these keys as they are, or students lose their progress. The control key still says "locus" on purpose.

## Deploy on Vercel

`vercel.json` already sets the install command (`npm run setup`), the build command (`npm run build`) and the
output folder (`dist`). Import the GitHub repository in Vercel and deploy; there is nothing else to set.
`package.json` asks Vercel for Node 22.

## Add another course

1. Put it in `courses/<name>/`.
2. If it needs a build, add its name to `BUILT` in `scripts/build.mjs` and to the `setup` and `test` scripts in
   `package.json`. If it is plain HTML, add it to `COPIED` instead.
3. Give it a link back to `../index.html`.
4. Add its card to `hub/index.html`, and if you want its numbers counted, add them to `scripts/counts.mjs`.

## Credits

The home page uses Inter (SIL Open Font License 1.1) and KaTeX's Main font (MIT). Their licences are in `hub/fonts/`.
