// Prints the size of every studio course that has an entry page, for the CALMA home page.
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const entries = readdirSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'entries')).filter((f) => f.endsWith('.tsx')).map((f) => f.slice(0, -4));
const MODULES: Record<string, () => Promise<any>> = {
  coe363: async () => (await import('../src/courses/dsa')).DSA,
  stat392: async () => (await import('../src/courses/probstats')).PS,
  te385: async () => (await import('../src/courses/signals')).SIG,
  coe381: async () => (await import('../src/courses/micro')).MPU,
  math351: async () => (await import('../src/courses/numerical')).NUM,
};
(async () => {
  const out: Record<string, Record<string, number>> = {};
  for (const e of entries) {
    const c = await MODULES[e]();
    out[e] = { lessons: c.lessons.length, parts: c.parts.length, problems: c.problems.length, visuals: c.lessons.filter((l: any) => l.visual).length, videos: Object.values(c.videos).flat().length };
  }
  console.log(JSON.stringify(out));
})();
