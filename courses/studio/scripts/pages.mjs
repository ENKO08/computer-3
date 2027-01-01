// Writes <code>/index.html for every course page from one table, so titles, colours and icons
// stay in step with the CourseDefs (test/all.test.ts checks the accents match).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const enc = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27');
const icon = (accent, body) => enc(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='#0E1117'/>${body.replaceAll('A', accent)}</svg>`);

export const PAGES = [
  { key: 'coe363', entry: 'coe363', name: 'Data Structures & Algorithms', code: 'COE 363', accent: '#0B6F87',
    icon: "<g fill='none' stroke='A' stroke-width='2.2'><path d='M16 9L10 19M16 9l6 10'/></g><circle cx='16' cy='8' r='3.6' fill='A'/><circle cx='9.5' cy='21' r='3.6' fill='A'/><circle cx='22.5' cy='21' r='3.6' fill='A' opacity='.6'/>",
    desc: 'Interactive data structures and algorithms (COE 363): algorithm analysis and Big-O, arrays, linked lists, stacks, queues, trees and traversals, binary search trees, min and max heaps, hashing, graphs, searching, string matching and sorting, with step-through animations, code and pseudocode, worked exam questions and a practice lab.',
    og: 'Step through binary search trees, heaps, hashing and sorting: interactive lessons and practice for COE 363.' },
  { key: 'stat392', entry: 'stat392', name: 'Probability & Statistics', code: 'STAT 392', accent: '#0B6F87',
    icon: "<g fill='A'><rect x='6' y='17' width='4' height='8' rx='1'/><rect x='11' y='11' width='4' height='14' rx='1'/><rect x='16' y='8' width='4' height='17' rx='1'/><rect x='21' y='14' width='4' height='11' rx='1' opacity='.6'/></g>",
    desc: 'Interactive probability and statistics (STAT 392): total probability and Bayes’ theorem, random variables, probability mass and density functions, cumulative distribution functions, expectation, variance, moments and moment-generating functions, and the special discrete distributions, with live charts, every tutorial and slide question solved step by step, and a practice lab.',
    og: 'Random variables, distributions and Bayes, with live charts and every slide question solved step by step.' },
  { key: 'te385', entry: 'te385', name: 'Signals & Systems', code: 'TE 385', accent: '#0B6F87',
    icon: "<path d='M4 16c3-9 5-9 8 0s5 9 8 0 5-9 8 0' fill='none' stroke='A' stroke-width='2.6' stroke-linecap='round'/>",
    desc: 'Interactive signals and systems (TE 385): classifying signals, periodicity, energy and power, the impulse, step and ramp, time shifting and scaling, system properties, convolution, difference equations and block diagrams, Fourier series and the Fourier transform, and the Laplace and z-transforms with their regions of convergence, with live plots, every lecture example and past-paper question solved step by step, and a practice lab beside the TE 385 trainer.',
    og: 'Periods, convolution, Fourier, Laplace and z, with live plots and every past-paper question solved step by step.' },
  { key: 'coe381', entry: 'coe381', name: 'Microprocessors', code: 'COE 381', accent: '#0B6F87',
    icon: "<rect x='9' y='9' width='14' height='14' rx='2' fill='none' stroke='A' stroke-width='2.2'/><rect x='13' y='13' width='6' height='6' rx='1' fill='A'/><g stroke='A' stroke-width='2' stroke-linecap='round'><path d='M12 5v3M16 5v3M20 5v3M12 24v3M16 24v3M20 24v3M5 12h3M5 16h3M5 20h3M24 12h3M24 16h3M24 20h3'/></g>",
    desc: 'Interactive microprocessors (COE 381): number systems and base conversion, the history and generations of microprocessors, Von Neumann and Harvard architectures, CISC and RISC, CPU performance, the ALU, control unit, registers and buses, the fetch–decode–execute cycle, memory and I/O, full and partial address decoding, memory maps, pipelining, interrupts and serial communication (UART, I2C, SPI), with a step-through teaching CPU, every lecture example and Try Question solved step by step, and a practice lab beside the COE 381 trainer.',
    og: 'Convert bases, step a CPU through every microcycle, decode addresses and send UART, I2C and SPI frames.' },
  { key: 'math351', entry: 'math351', name: 'Numerical Analysis', code: 'MATH 351', accent: '#0B6F87',
    icon: "<path d='M6 25c4-1 6-6 8-11s4-8 12-8' fill='none' stroke='A' stroke-width='2.4' stroke-linecap='round'/><g fill='A'><circle cx='9' cy='23.5' r='2'/><circle cx='15' cy='12.5' r='2'/><circle cx='24' cy='7' r='2'/></g>",
    desc: 'Interactive numerical analysis (MATH 351): Gaussian elimination, round-off and partial pivoting, LU decomposition, inverses, Cholesky and tridiagonal systems, Jacobi, Gauss–Seidel and SOR iteration, fixed-point and Newton’s methods for nonlinear systems, direct, Lagrange and Newton divided-difference interpolation, and the trapezium, Simpson’s 1/3 and 3/8 rules, with step-through visuals, every lecture example solved step by step, and a practice lab beside the MATH 351 practice CBE.',
    og: 'Step through elimination, iteration, nonlinear systems, interpolation and integration, with every lecture example solved.' },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

for (const p of PAGES) {
  const title = `${p.name} · ${p.code} · CALMA`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    <meta name="claude:search" content="${esc(p.desc)}" />
    <meta name="description" content="${esc(p.desc)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(p.og)}" />
    <meta property="og:type" content="website" />
    <meta name="theme-color" content="#F4F8FA" />
    <link rel="icon" href="${icon(p.accent, p.icon)}" />
    <style>:root { --accent: ${rgb(p.accent)}; }</style>
  </head>
  <body>
    <div id="root">
      <div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgb(var(--t-bg));color:rgb(var(--t-ink));font-family:system-ui,sans-serif;text-align:center;padding:24px">
        <div style="font:400 40px Georgia,serif">CALMA</div>
        <div style="color:rgb(var(--t-dim));font-size:15px"><span style="color:rgb(var(--t-deep))">${esc(p.name)}</span> — loading the lessons…</div>
      </div>
    </div>
    <noscript>This interactive course needs JavaScript.</noscript>
    <script type="module" src="../src/entries/${p.entry}.tsx"></script>
  </body>
</html>
`;
  mkdirSync(join(root, p.key), { recursive: true });
  writeFileSync(join(root, p.key, 'index.html'), html);
}
console.log(`wrote ${PAGES.length} pages`);
