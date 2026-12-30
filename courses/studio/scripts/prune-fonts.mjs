// Keep only woff2 font files: every browser that runs this app supports them.
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
const dir = 'dist/shared';
const files = readdirSync(dir);
for (const f of files.filter((f) => f.endsWith('.css'))) {
  const p = join(dir, f);
  const css = readFileSync(p, 'utf8')
    .replace(/,\s*url\([^)]+\.woff\)\s*format\(["']woff["']\)/g, '')
    .replace(/,\s*url\([^)]+\.ttf\)\s*format\(["']truetype["']\)/g, '');
  writeFileSync(p, css);
}
const used = files.filter((f) => f.endsWith('.css') || f.endsWith('.js')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
let removed = 0;
for (const f of files) {
  if (/\.(woff|ttf)$/.test(f) && !used.includes(f)) { unlinkSync(join(dir, f)); removed++; }
}
console.log(`pruned ${removed} unused font files; ${readdirSync(dir).length} assets remain`);
