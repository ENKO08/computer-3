// Builds the whole CALMA site into dist/:
//   dist/index.html      the CALMA home page (from hub/)
//   dist/control/        Classical Control Systems (Vite + React 18)
//   dist/te385/          TE 385 Signals and Systems (Vite + React 19, one file)
//   dist/coe381/         COE 381 Microprocessors (Vite + React 19, one file)
//   dist/math351/        MATH 351 practice CBE (plain HTML, copied as it is)
//   dist/coe371/         Linear Electronics (Vite + React 18, same framework as control)
//   dist/coe363/ …       the studio courses (one multi-page Vite build, see courses/studio):
//                        coe363 DSA, stat392 P&S, and the lessons for te385, coe381 and math351,
//                        with their shared code and fonts in dist/shared/
// Once a course has studio lessons, its older practice tool moves one folder down:
//   te385/trainer/, coe381/trainer/, math351/cbe/.
// Each course keeps its own tools and node_modules, because their versions differ.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { counts, fillHub } from './counts.mjs';
import { addTheme } from '../theme/inline.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const run = (cmd, cwd) => {
  console.log(`\n> ${cmd}   [${cwd.slice(root.length + 1) || '.'}]`);
  execSync(cmd, { cwd, stdio: 'inherit' });
};

const BUILT = ['control', 'te385', 'coe381', 'coe371'];
const COPIED = { math351: ['README.md', 'questions.json'] }; // files not needed on the site
const STUDIO = join(root, 'courses', 'studio');
const PAGES = readdirSync(join(STUDIO, 'src', 'entries')).filter((f) => f.endsWith('.tsx')).map((f) => f.slice(0, -4)).sort();
const MOVED = { te385: 'trainer', coe381: 'trainer', math351: 'cbe' }; // where a practice tool goes once lessons exist
const home = (name) => (PAGES.includes(name) && MOVED[name] ? join(out, name, MOVED[name]) : join(out, name));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const name of BUILT) {
  const dir = join(root, 'courses', name);
  if (!existsSync(join(dir, 'node_modules'))) run('npm ci --no-audit --no-fund', dir);
  run('npm run build', dir);
  cpSync(join(dir, 'dist'), home(name), { recursive: true });
}

for (const [name, skip] of Object.entries(COPIED)) {
  const dir = join(root, 'courses', name);
  cpSync(dir, home(name), { recursive: true, filter: (src) => !(dirname(src) === dir && skip.includes(basename(src))) });
  const page = join(home(name), 'index.html');
  writeFileSync(page, addTheme(readFileSync(page, 'utf8')));
}

if (!existsSync(join(STUDIO, 'node_modules'))) run('npm ci --no-audit --no-fund', STUDIO);
console.log(`\nStudio pages: ${PAGES.join(', ')}`);
execSync('npm run build', { cwd: STUDIO, stdio: 'inherit', env: { ...process.env, PAGES: PAGES.join(',') } });
cpSync(join(STUDIO, 'dist', 'shared'), join(out, 'shared'), { recursive: true });
for (const p of PAGES) cpSync(join(STUDIO, 'dist', p), join(out, p), { recursive: true });

const n = counts(root);
console.log('\nCourse sizes:', JSON.stringify(n));
cpSync(join(root, 'hub'), out, { recursive: true });
writeFileSync(join(out, 'index.html'), addTheme(fillHub(readFileSync(join(root, 'hub', 'index.html'), 'utf8'), n)));

console.log(`\nCALMA is ready in ${out}`);
