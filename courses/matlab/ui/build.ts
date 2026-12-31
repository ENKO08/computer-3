// The MATLAB code behind the quick-plot boxes, kept free of React so the tests can run it.
import { explicitTimes, fmtNum, niceDt, tidyFunction } from './quick';

export const NAMES = ['x', 'y', 'z'];
export type Plot = 'step' | 'cl' | 'impulse' | 'bode' | 'margin' | 'rlocus' | 'nyquist' | 'pzmap';

export function buildSignalCode(mode: 'ct' | 'dt', fns: string[], lo: number, hi: number): { code: string; notes: string[]; error: string | null; errorAt: number } {
  const v = mode === 'ct' ? 't' : 'n';
  const notes: string[] = [];
  const helpers: string[] = [];
  const exprs: string[] = [];
  for (const [k, f] of fns.entries()) {
    const r = tidyFunction(f, v, mode === 'dt');
    if (r.error) return { code: '', notes: r.notes, error: r.error, errorAt: k };
    if (mode === 'dt' && /\bt\b/.test(r.expr)) return { code: '', notes, error: 'In discrete time the variable is n, as in 0.8.^n.*u(n).', errorAt: k };
    if (mode === 'ct' && /\bn\b/.test(r.expr)) return { code: '', notes, error: 'In continuous time the variable is t, as in exp(-t).*u(t).', errorAt: k };
    for (const h of r.helpers) if (!helpers.includes(h)) helpers.push(h);
    for (const n of r.notes) if (!notes.includes(n)) notes.push(n);
    exprs.push(r.expr);
  }
  if (!(hi > lo)) return { code: '', notes, error: 'The range needs "from" smaller than "to".', errorAt: -1 };
  const lines: string[] = [];
  if (mode === 'ct') {
    const dt = niceDt(hi - lo);
    lines.push(`t = ${fmtNum(lo)}:${fmtNum(dt)}:${fmtNum(hi)};    % time axis, ${Math.round((hi - lo) / dt) + 1} points`);
  } else {
    if (hi - lo > 400) return { code: '', notes, error: 'Keep a discrete range under 400 samples.', errorAt: -1 };
    lines.push(`n = ${Math.ceil(lo)}:${Math.floor(hi)};    % sample numbers`);
  }
  lines.push(...helpers);
  exprs.forEach((e, k) => lines.push(`${NAMES[k]} = ${e};`));
  const label = (k: number) => `${NAMES[k]}${mode === 'ct' ? '(t)' : '[n]'}`;
  if (mode === 'ct') {
    lines.push(`plot(${exprs.map((_, k) => `t, ${NAMES[k]}`).join(', ')}, 'LineWidth', 1.5)`);
  } else {
    exprs.forEach((_, k) => {
      if (k === 1) lines.push('hold on');
      lines.push(`stem(n, ${NAMES[k]}, 'filled')`);
    });
    if (exprs.length > 1) lines.push('hold off');
  }
  lines.push('grid on');
  lines.push(`xlabel('${v}')`);
  const esc = (s: string) => s.replace(/'/g, "''");
  if (exprs.length === 1) {
    lines.push(`ylabel('${label(0)}')`);
    lines.push(`title('${esc(label(0))} = ${esc(fns[0].trim().replace(/^[A-Za-z]\w*\s*[\(\[]\s*[tn]\s*[\)\]]\s*=\s*/, ''))}')`);
  } else {
    lines.push(`legend(${exprs.map((_, k) => `'${label(k)}'`).join(', ')})`);
  }
  return { code: lines.join('\n'), notes, error: null, errorAt: -1 };
}

export function buildControlCode(mode: 'expr' | 'nd', g: string, num: string, den: string, plot: Plot, grid: boolean): { code: string; note: string | null; error: string | null } {
  const lines: string[] = [];
  let note: string | null = null;
  if (mode === 'expr') {
    let e = g.trim().replace(/^G\s*\(\s*s\s*\)\s*=\s*/, '');
    if (!e) return { code: '', note, error: 'Type a transfer function in s, such as 10/(s^2 + 2*s + 10).' };
    const t = explicitTimes(e, ['s']);
    if (t.notes.length) note = 'MATLAB needs * for every product: s*(s + 2), 2*s. The code adds them.';
    e = t.code;
    if (/\bt\b/.test(e)) return { code: '', note, error: 'A transfer function is written in s, not t.' };
    lines.push("s = tf('s');", `G = ${e}`);
  } else {
    const clean = (x: string) => x.trim().replace(/^\[|\]$/g, '').trim();
    if (!clean(num) || !clean(den)) return { code: '', note, error: 'Give both coefficient lists, highest power first, such as [1 2 10].' };
    lines.push(`num = [${clean(num)}];`, `den = [${clean(den)}];`, 'G = tf(num, den)');
  }
  switch (plot) {
    case 'step': lines.push('step(G)', ...(grid ? ['grid on'] : []), 'S = stepinfo(G)'); break;
    case 'cl': lines.push('T = feedback(G, 1)    % unity negative feedback', 'step(T)', ...(grid ? ['grid on'] : []), 'S = stepinfo(T)'); break;
    case 'impulse': lines.push('impulse(G)', ...(grid ? ['grid on'] : [])); break;
    case 'bode': lines.push('bode(G)', ...(grid ? ['grid on'] : [])); break;
    case 'margin': lines.push('margin(G)', ...(grid ? ['grid on'] : []), '[Gm, Pm, Wcg, Wcp] = margin(G)'); break;
    case 'rlocus': lines.push('rlocus(G)', ...(grid ? ['sgrid'] : []), 'p = pole(G)'); break;
    case 'nyquist': lines.push('nyquist(G)', ...(grid ? ['grid on'] : [])); break;
    case 'pzmap': lines.push('pzmap(G)', ...(grid ? ['sgrid'] : []), 'p = pole(G)', 'z = zero(G)'); break;
  }
  return { code: lines.join('\n'), note, error: null };
}
