// Works out how big each course is (lessons, labs, questions), straight from its source files,
// so the numbers on the CALMA home page never go stale when questions are added.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const read = (root, ...p) => readFileSync(join(root, ...p), 'utf8');

/** Entries in `export const NAME ... = [ ... ];`, counted by their `id: '...'` fields. */
function arrayIds(source, name) {
  const start = source.indexOf(`export const ${name}`);
  if (start < 0) throw new Error(`${name} not found`);
  const end = source.indexOf('\n];', start);
  return (source.slice(start, end).match(/\bid: '/g) ?? []).length;
}

/** Trainer questions use ids like '1-01', '2-14' (see each trainer's README). */
const trainerQuestions = (source) => (source.match(/\bid: '\d+-\d+'/g) ?? []).length;

export function counts(root) {
  const c = join(root, 'courses');
  // run tsx through node: the node_modules/.bin/tsx shortcut can't be started directly on Windows
  const tsx = (name) => join(c, name, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const viaTsx = (name) => JSON.parse(execFileSync(process.execPath, [tsx('control'), 'scripts/counts.ts'], { cwd: join(c, name), encoding: 'utf8' }).trim().split('\n').pop());
  const control = viaTsx('control');
  const coe371 = viaTsx('coe371');
  const studio = JSON.parse(execFileSync(process.execPath, [tsx('studio'), 'scripts/counts.ts'], { cwd: join(c, 'studio'), encoding: 'utf8' }).trim().split('\n').pop());

  const math = vm.runInNewContext(read(c, 'math351', 'questions.js') + '\n;({ PAPERS, TOPICS })', {});
  const ids = new Set(math.PAPERS.flatMap((p) => p.qs.map((q) => q.id)));

  const examples = (file, name) => arrayIds(read(c, 'matlab', 'examples', file), name);
  const base = {
    control: { ...control, matlab: examples('control.ts', 'CONTROL_EXAMPLES') },
    te385: {
      matlab: examples('signals.ts', 'SIGNAL_EXAMPLES'),
      questions: trainerQuestions(read(c, 'te385', 'src', 'data', 'questions.ts')),
      labs: arrayIds(read(c, 'te385', 'src', 'labs', 'LabsPage.tsx'), 'LABS'),
    },
    coe381: {
      questions: trainerQuestions(read(c, 'coe381', 'src', 'data', 'questions.ts')),
      labs: arrayIds(read(c, 'coe381', 'src', 'labs', 'LabsPage.tsx'), 'LABS'),
    },
    math351: { papers: math.PAPERS.length, questions: ids.size, lectures: math.TOPICS.length },
    coe371,
  };
  // a course with both a trainer and studio lessons keeps both sets of numbers (different keys)
  for (const [k, v] of Object.entries(studio)) base[k] = { ...(base[k] ?? {}), ...v };
  return base;
}

/** Puts the numbers into every <span data-n="course.key">…</span> of the home page. */
export function fillHub(html, n) {
  const missing = [];
  const out = html.replace(/(<span data-n="([a-z0-9]+)\.([a-z]+)">)[^<]*(<\/span>)/g, (all, open, course, key, close) => {
    const v = n[course]?.[key];
    if (typeof v !== 'number') { missing.push(`${course}.${key}`); return all; }
    return open + v + close;
  });
  if (missing.length) throw new Error(`No count for: ${missing.join(', ')}`);
  return out;
}
