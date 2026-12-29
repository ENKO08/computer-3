// Builds the whole CALM site into dist/:
//   dist/index.html      the CALM home page (from hub/)
//   dist/control/        Classical Control Systems (Vite + React 18)
//   dist/te385/          TE 385 Signals and Systems (Vite + React 19, one file)
//   dist/coe381/         COE 381 Microprocessors (Vite + React 19, one file)
//   dist/math351/        MATH 351 practice CBE (plain HTML, copied as it is)
// Each course keeps its own tools and node_modules, because their versions differ.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { counts, fillHub } from './counts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const run = (cmd, cwd) => {
  console.log(`\n> ${cmd}   [${cwd.slice(root.length + 1) || '.'}]`);
  execSync(cmd, { cwd, stdio: 'inherit' });
};

const BUILT = ['control', 'te385', 'coe381'];
const COPIED = { math351: ['README.md', 'questions.json'] }; // files not needed on the site

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const name of BUILT) {
  const dir = join(root, 'courses', name);
  if (!existsSync(join(dir, 'node_modules'))) run('npm ci --no-audit --no-fund', dir);
  run('npm run build', dir);
  cpSync(join(dir, 'dist'), join(out, name), { recursive: true });
}

for (const [name, skip] of Object.entries(COPIED)) {
  const dir = join(root, 'courses', name);
  cpSync(dir, join(out, name), { recursive: true, filter: (src) => !(dirname(src) === dir && skip.includes(basename(src))) });
}

const n = counts(root);
console.log('\nCourse sizes:', JSON.stringify(n));
cpSync(join(root, 'hub'), out, { recursive: true });
writeFileSync(join(out, 'index.html'), fillHub(readFileSync(join(root, 'hub', 'index.html'), 'utf8'), n));

console.log(`\nCALM is ready in ${out}`);
