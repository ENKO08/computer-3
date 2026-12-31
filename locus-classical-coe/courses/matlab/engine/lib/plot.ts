// Plotting commands. They fill the figure model in ../plotting.ts, which the page draws.
import { def, type Interp } from '../interp';
import { type Mat, type Value, MError, cell, err, isChar, mat, num, row, scalarOf, toMat, toStr } from '../values';
import { type Axes, type LineSpec, type Series, type SeriesType, colorOf, parseLineSpec, resetAxes } from '../plotting';
import { defaultVar, evalOnGrid, symText } from '../sym';
import { parseExpression } from '../parser';

interface Group { x: number[] | null; y: number[]; spec: LineSpec | null }
const PROPS = new Set(['linewidth', 'color', 'linestyle', 'marker', 'markersize', 'markerfacecolor', 'markeredgecolor', 'displayname', 'basevalue', 'visible', 'linejoin', 'meshdensity', 'tag', 'clipping', 'facecolor', 'edgecolor', 'barwidth', 'facealpha']);

function vec(m: Mat): number[] { return Array.from(m.re); }

/** split plot-style arguments into data groups and trailing name/value properties */
function parseArgs(args: Value[], fn: string): { groups: Group[]; props: [string, Value][]; flags: string[] } {
  const groups: Group[] = [];
  const props: [string, Value][] = [];
  const flags: string[] = [];
  let i = 0;
  const data = (v: Value): Mat => {
    if (v.k === 'sym') {
      const e = new MError('Data inputs must be numeric. A symbolic expression cannot be plotted with ' + fn + '.');
      e.hint = `Use fplot(f, [a b]) to plot a symbolic expression, or substitute numbers first: plot(tt, double(subs(f, t, tt))).`;
      throw e;
    }
    if (v.k === 'fn') {
      const e = new MError(`Data inputs must be numeric, not a function handle.`);
      e.hint = `Call the function to get numbers, ${fn}(t, f(t)), or use fplot(f, [a b]).`;
      throw e;
    }
    if (v.k === 'lti') {
      const e = new MError(`Data inputs must be numeric, not a model.`);
      e.hint = `To plot a model's response, use step(G), impulse(G), bode(G), rlocus(G) or pzmap(G).`;
      throw e;
    }
    return toMat(v, fn, 'data');
  };
  while (i < args.length) {
    const a = args[i];
    if (isChar(a)) {
      const s = toStr(a);
      const spec = parseLineSpec(s);
      if (spec && groups.length && !groups[groups.length - 1].spec && !PROPS.has(s.toLowerCase())) {
        groups[groups.length - 1].spec = spec;
        i++;
        continue;
      }
      if (s.toLowerCase() === 'filled') { flags.push('filled'); i++; continue; }
      break;
    }
    if (a.k === 'cell') break;
    const x = data(a);
    const next = args[i + 1];
    if (next && !isChar(next) && next.k !== 'cell') {
      const y = data(next);
      for (const g of splitXY(x, y, fn)) groups.push(g);
      i += 2;
    } else {
      // plot(y), or plot(z) for complex z: real against imaginary part
      if (x.im) groups.push({ x: vec(x), y: Array.from(x.im), spec: null });
      else for (const g of splitXY(null, x, fn)) groups.push(g);
      i += 1;
    }
  }
  while (i < args.length) {
    const nm = args[i];
    if (!isChar(nm)) err(`Invalid parameter/value pair arguments for ${fn}.`, fn);
    const key = toStr(nm).toLowerCase();
    if (key === 'filled') { flags.push('filled'); i++; continue; }
    if (i + 1 >= args.length) err(`Invalid parameter/value pair arguments: '${toStr(nm)}' needs a value.`, fn);
    props.push([key, args[i + 1]]);
    i += 2;
  }
  return { groups, props, flags };
}

function splitXY(x: Mat | null, y: Mat, fn: string): Group[] {
  const isVec = (m: Mat) => m.r === 1 || m.c === 1;
  if (!x) {
    if (isVec(y)) return [{ x: null, y: vec(y), spec: null }];
    const out: Group[] = [];
    for (let j = 0; j < y.c; j++) out.push({ x: null, y: Array.from(y.re.slice(j * y.r, (j + 1) * y.r)), spec: null });
    return out;
  }
  if (x.im || y.im) { /* MATLAB ignores imaginary parts here, with a warning */ }
  const nx = x.r * x.c;
  if (isVec(x) && isVec(y)) {
    if (nx !== y.r * y.c) {
      const e = new MError('Vectors must be the same length.', fn);
      e.hint = `x has ${nx} elements and y has ${y.r * y.c}. Compute y from the same vector, for example t = 0:0.01:5; y = exp(-t); ${fn}(t, y).`;
      throw e;
    }
    return [{ x: vec(x), y: vec(y), spec: null }];
  }
  if (isVec(x)) {
    const out: Group[] = [];
    if (y.r === nx) for (let j = 0; j < y.c; j++) out.push({ x: vec(x), y: Array.from(y.re.slice(j * y.r, (j + 1) * y.r)), spec: null });
    else if (y.c === nx) for (let i = 0; i < y.r; i++) out.push({ x: vec(x), y: Array.from({ length: y.c }, (_, j) => y.re[i + j * y.r]), spec: null });
    else err('Vectors must be the same length.', fn);
    return out;
  }
  if (x.r === y.r && x.c === y.c) {
    const out: Group[] = [];
    for (let j = 0; j < y.c; j++) out.push({ x: Array.from(x.re.slice(j * x.r, (j + 1) * x.r)), y: Array.from(y.re.slice(j * y.r, (j + 1) * y.r)), spec: null });
    return out;
  }
  return err('Vectors must be the same length.', fn);
}

function applyProps(s: Series, props: [string, Value][], fn: string) {
  for (const [k, v] of props) {
    switch (k) {
      case 'linewidth': s.lineWidth = scalarOf(v, fn); break;
      case 'color': case 'edgecolor': s.color = colorOf(v); break;
      case 'linestyle': s.lineStyle = toStr(v); break;
      case 'marker': { const m = toStr(v); s.marker = parseLineSpec(m)?.marker ?? (m === 'none' ? 'none' : m); break; }
      case 'markersize': s.markerSize = scalarOf(v, fn); break;
      case 'markerfacecolor': case 'facecolor': { const t = isChar(v) ? toStr(v) : ''; s.markerFace = t === 'none' ? 'none' : t === 'auto' ? s.color : colorOf(v); break; }
      case 'markeredgecolor': break;
      case 'displayname': s.name = toStr(v); break;
      case 'basevalue': s.base = scalarOf(v, fn); break;
      case 'barwidth': s.barWidth = scalarOf(v, fn); break;
      case 'visible': if (toStr(v) === 'off') s.y = s.y.map(() => NaN); break;
      default:
        if (!PROPS.has(k)) err(`Unrecognized property '${k}' for ${fn}.`, fn);
    }
  }
}

function addGroups(ip: Interp, ax: Axes, type: SeriesType, parsed: ReturnType<typeof parseArgs>, fn: string, defaults: Partial<Series> = {}): Value[] {
  const ids: number[] = [];
  for (const g of parsed.groups) {
    const x = g.x ?? g.y.map((_, k) => k + 1);
    const color = g.spec?.color ?? ip.plot.nextColor(ax);
    const marker = g.spec?.marker ?? defaults.marker ?? 'none';
    const lineStyle = g.spec?.lineStyle ?? (g.spec?.marker && type === 'line' ? 'none' : defaults.lineStyle ?? '-');
    const s = ip.plot.add(ax, {
      type, x, y: g.y, color, lineStyle, lineWidth: defaults.lineWidth ?? 0.5, marker, markerSize: defaults.markerSize ?? (marker === '.' ? 6 : 6),
      markerFace: parsed.flags.includes('filled') ? color : defaults.markerFace ?? 'none', base: defaults.base, legend: true,
    });
    applyProps(s, parsed.props, fn);
    ids.push(s.id);
  }
  return ids.map((id) => ip.plot.handle('line', id));
}

function plotLike(name: string, type: SeriesType, scale?: { x?: 'log'; y?: 'log' }, defaults: Partial<Series> = {}) {
  def(name, (args, nargout, ip) => {
    if (!args.length) err('Not enough input arguments.', name);
    const parsed = parseArgs(args, name);
    if (!parsed.groups.length) err('Not enough input arguments.', name);
    const ax = ip.plot.prepare();
    if (scale?.x) ax.xscale = 'log';
    if (scale?.y) ax.yscale = 'log';
    const hs = addGroups(ip, ax, type, parsed, name, defaults);
    if (scale?.x || scale?.y) {
      for (const g of parsed.groups) {
        if (scale.x && (g.x ?? []).some((v) => v <= 0)) ip.warn('Negative data ignored');
        if (scale.y && g.y.some((v) => v <= 0)) ip.warn('Negative data ignored');
      }
    }
    return nargout ? [hs[0]] : [];
  });
}
plotLike('plot', 'line');
plotLike('semilogx', 'line', { x: 'log' });
plotLike('semilogy', 'line', { y: 'log' });
plotLike('loglog', 'line', { x: 'log', y: 'log' });
plotLike('stem', 'stem', undefined, { marker: 'o', base: 0 });
plotLike('stairs', 'stairs');
plotLike('area', 'area', undefined, { base: 0 });
def('bar', (args, nargout, ip) => {
  const parsed = parseArgs(args.filter((a) => !(a.k === 'mat' && a.cls !== 'char' && a.r * a.c === 1 && args.length >= 3 && a === args[2])), 'bar');
  const width = args.length >= 3 && args[2].k === 'mat' && args[2].cls !== 'char' && args[2].r * args[2].c === 1 ? scalarOf(args[2], 'bar') : 0.8;
  const ax = ip.plot.prepare();
  const hs = addGroups(ip, ax, 'bar', parsed, 'bar', { base: 0 });
  for (const s of ax.series) if (s.type === 'bar') s.barWidth = s.barWidth ?? width;
  return nargout ? [hs[0]] : [];
});
def('scatter', (args, nargout, ip) => {
  const x = toMat(args[0], 'scatter'), y = toMat(args[1], 'scatter');
  const ax = ip.plot.prepare();
  let size = 36, color: string | null = null, filled = false;
  for (const a of args.slice(2)) {
    if (isChar(a)) { const s = toStr(a); if (s === 'filled') filled = true; else { const sp = parseLineSpec(s); if (sp?.color) color = sp.color; } }
    else if (a.k === 'mat' && a.r * a.c === 1) size = a.re[0];
    else if (a.k === 'mat' && a.r * a.c === 3) color = colorOf(a);
  }
  const c = color ?? ip.plot.nextColor(ax);
  const s = ip.plot.add(ax, { type: 'scatter', x: vec(x), y: vec(y), color: c, lineStyle: 'none', lineWidth: 0.5, marker: 'o', markerSize: Math.sqrt(size), markerFace: filled ? c : 'none', legend: true });
  return nargout ? [ip.plot.handle('line', s.id)] : [];
});
def(['histogram', 'hist'], (args, nargout, ip) => {
  const x = vec(toMat(args[0], 'histogram')).filter(Number.isFinite);
  const nb = args.length > 1 ? Math.max(1, Math.round(scalarOf(args[1], 'histogram'))) : Math.max(1, Math.min(50, Math.ceil(Math.sqrt(x.length))));
  const lo = Math.min(...x), hi = Math.max(...x);
  const w = (hi - lo || 1) / nb;
  const counts = new Array(nb).fill(0);
  for (const v of x) counts[Math.min(nb - 1, Math.floor((v - lo) / w))]++;
  const centers = counts.map((_, k) => lo + (k + 0.5) * w);
  if (nargout) return [row(counts), row(centers)];
  const ax = ip.plot.prepare();
  ip.plot.add(ax, { type: 'bar', x: centers, y: counts, color: '#0072BD', lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', base: 0, barWidth: 1, legend: true });
  return [];
});

// ---- fplot: functions of one variable, sampled finely, with extra points at jumps ----
export function sampleFunction(ip: Interp, f: Value, a: number, b: number, n = 800): { x: number[]; y: number[]; warned: boolean } {
  const xs: number[] = [];
  for (let k = 0; k < n; k++) xs.push(a + ((b - a) * k) / (n - 1));
  let warned = false;
  const evalMany = (pts: number[]): number[] => {
    if (f.k === 'sym') return Array.from(evalOnGrid(f.e, defaultVar(f.e), pts));
    const arg = row(pts);
    try {
      const v = ip.apply(f, [arg]);
      const m = toMat(v, 'fplot');
      if (m.r * m.c === pts.length) return Array.from(m.re, (x, k) => (m.im && Math.abs(m.im[k]) > 1e-9 * Math.max(1, Math.abs(x)) ? NaN : x));
      if (m.r * m.c === 1 && pts.length > 1) return pts.map(() => m.re[0]);
    } catch (e) {
      if (!(e instanceof MError)) throw e;
      if (/^Execution stopped/.test(e.message)) throw e;
    }
    // not vectorized: evaluate point by point, as MATLAB does after warning
    if (!warned) {
      warned = true;
      ip.warn('Function behaves unexpectedly on array inputs. To improve performance, properly vectorize your function to return an output with the same size and shape as the input arguments.');
    }
    return pts.map((p) => {
      try { const m = toMat(ip.apply(f, [num(p)]), 'fplot'); return m.r * m.c >= 1 ? m.re[0] : NaN; } catch (e) {
        if (e instanceof MError && /^Execution stopped/.test(e.message)) throw e;
        if (e instanceof MError && (/Unrecognized/.test(e.message) || /Too many input/.test(e.message) || /Not enough input/.test(e.message))) throw e;
        return NaN;
      }
    });
  };
  let ys = evalMany(xs);
  // refine where the curve jumps, so steps look sharp
  for (let pass = 0; pass < 3; pass++) {
    const finite = ys.filter(Number.isFinite);
    if (!finite.length) break;
    const span = Math.max(...finite) - Math.min(...finite) || 1;
    const extraX: number[] = [];
    for (let k = 1; k < xs.length && extraX.length < 600; k++) {
      if (Number.isFinite(ys[k]) && Number.isFinite(ys[k - 1]) && Math.abs(ys[k] - ys[k - 1]) > span * 0.08) {
        const h = (xs[k] - xs[k - 1]) / 8;
        for (let q = 1; q < 8; q++) extraX.push(xs[k - 1] + q * h);
      }
    }
    if (!extraX.length) break;
    const extraY = evalMany(extraX);
    const merged = xs.map((x, k) => [x, ys[k]]).concat(extraX.map((x, k) => [x, extraY[k]])).sort((p, q) => p[0] - q[0]);
    xs.length = 0;
    ys = [];
    for (const [x, y] of merged) { xs.push(x); ys.push(y); }
  }
  return { x: xs, y: ys, warned };
}

function fplotImpl(name: string, labels: boolean) {
  def(name, (args, nargout, ip) => {
    if (!args.length) err('Not enough input arguments.', name);
    const fns: Value[] = [];
    let i = 0;
    while (i < args.length) {
      const f = args[i];
      if (f.k === 'fn' || f.k === 'sym') { fns.push(f); i++; continue; }
      if (i === 0 && isChar(f) && !parseLineSpec(toStr(f))) {
        // the old string form, fplot('sin(x)', [0 2*pi])
        fns.push(ip.evalSingle({ t: 'anon', params: ['x'], body: parseExpression(toStr(f)), text: '@(x)' + toStr(f) }));
        i++;
        continue;
      }
      break;
    }
    if (!fns.length && args[0].k === 'cell') { for (const v of args[0].v) fns.push(v); i = 1; }
    if (!fns.length) {
      const e = new MError(`${name} needs a function handle or a symbolic expression, for example ${name}(@(t) exp(-t).*cos(2*pi*t), [0 5]).`);
      e.hint = 'To plot numbers you already have, use plot(t, y).';
      throw e;
    }
    let a = labels ? -2 * Math.PI : -5, b = labels ? 2 * Math.PI : 5;
    if (args[i] && args[i].k === 'mat' && !isChar(args[i])) {
      const lim = toMat(args[i], name);
      if (lim.r * lim.c < 2) err('Interval must be a vector of two numbers, such as [0 5].', name);
      a = lim.re[0]; b = lim.re[1];
      if (!(b > a)) err('The interval must be increasing, such as [0 5].', name);
      if (!Number.isFinite(a) || !Number.isFinite(b)) err('The interval must be finite in this lab, such as [0 10].', name);
      i++;
    }
    const parsed = parseArgs([row([0]), row([0]), ...args.slice(i)], name);
    const spec = parsed.groups[0].spec;
    const ax = ip.plot.prepare();
    const hs: Value[] = [];
    for (const f of fns) {
      const { x, y } = sampleFunction(ip, f, a, b);
      const color = spec?.color ?? ip.plot.nextColor(ax);
      const s = ip.plot.add(ax, { type: 'line', x, y, color, lineStyle: spec?.lineStyle ?? (spec?.marker ? 'none' : '-'), lineWidth: 0.5, marker: spec?.marker ?? 'none', markerSize: 6, markerFace: 'none', legend: true });
      applyProps(s, parsed.props, name);
      hs.push(ip.plot.handle('line', s.id));
    }
    if (!ax.xlim) ax.xlim = [a, b];
    if (labels) {
      const f = fns[0];
      ax.title = [f.k === 'sym' ? symText(f.e) : f.k === 'fn' ? (f.text.replace(/^@\([^)]*\)/, '')) : ''];
      ax.xlabel = f.k === 'sym' ? defaultVar(f.e) ?? 'x' : f.k === 'fn' && f.params ? f.params[0] ?? 'x' : 'x';
    }
    return nargout ? [hs[0]] : [];
  });
}
fplotImpl('fplot', false);
fplotImpl('ezplot', true);

// ---- figures, axes and decorations ----
def('figure', (args, nargout, ip) => {
  let id: number | undefined;
  let name: string | undefined;
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (isChar(a)) {
      const key = toStr(a).toLowerCase();
      if (/^\d+$/.test(key)) id = parseInt(key);
      else if (key === 'name' && args[k + 1]) { name = toStr(args[k + 1]); k++; }
      else if (args[k + 1]) k++;
    } else if (a.k === 'gfx') id = a.id;
    else id = scalarOf(a, 'figure');
  }
  const f = ip.plot.figure(id);
  if (name) f.name = name;
  return nargout ? [ip.plot.handle('figure', f.id)] : [];
});
def('clf', (_a, _n, ip) => { ip.plot.clf(); return []; });
def('close', (args, _n, ip) => {
  if (!args.length) ip.plot.close(null);
  else if (isChar(args[0])) ip.plot.close(toStr(args[0]) === 'all' ? 'all' : parseInt(toStr(args[0])) || null);
  else ip.plot.close(args[0].k === 'gfx' ? args[0].id : scalarOf(args[0], 'close'));
  return [];
});
def('gcf', (_a, _n, ip) => [ip.plot.handle('figure', ip.plot.gcf().id)]);
def('gca', (_a, _n, ip) => [ip.plot.handle('axes', ip.plot.gca().id)]);
const onOff = (args: Value[], cur: boolean, fn: string): boolean => {
  if (!args.length) return !cur;
  const a = args[args.length - 1];
  if (a.k === 'gfx') return !cur;
  const s = toStr(a, fn).toLowerCase();
  if (s === 'on' || s === 'all') return true;
  if (s === 'off') return false;
  return err(`Unknown command option '${s}'. Use on or off.`, fn);
};
def('hold', (args, _n, ip) => {
  const ax = ip.plot.gca();
  ax.hold = onOff(args, ax.hold, 'hold');
  return [];
});
def('ishold', (_a, _n, ip) => [{ k: 'mat', r: 1, c: 1, re: Float64Array.of(ip.plot.gca().hold ? 1 : 0), im: null, cls: 'logical' }]);
def('grid', (args, _n, ip) => {
  const ax = ip.plot.gca();
  const last = args.length ? args[args.length - 1] : null;
  if (last && isChar(last) && toStr(last).toLowerCase() === 'minor') { ax.minorGrid = !ax.minorGrid; if (ax.minorGrid) ax.gridOn = true; return []; }
  ax.gridOn = onOff(args, ax.gridOn, 'grid');
  if (!ax.gridOn) ax.minorGrid = false;
  for (const other of linked(ip, ax)) { other.gridOn = ax.gridOn; other.minorGrid = ax.minorGrid; }
  return [];
});
/** bode and margin draw two axes that act as one plot for grid on */
function linked(ip: Interp, ax: Axes): Axes[] {
  if (!['bode-mag', 'bode-phase', 'freqz-mag', 'freqz-phase'].includes(ax.kind)) return [];
  return ip.plot.gcf().axes.filter((a) => a !== ax && ['bode-mag', 'bode-phase', 'freqz-mag', 'freqz-phase'].includes(a.kind));
}
def('box', (args, _n, ip) => { const ax = ip.plot.gca(); ax.box = onOff(args, ax.box, 'box'); return []; });
const labelText = (args: Value[], fn: string): string[] => {
  if (!args.length) return [];
  const a = args[0];
  if (a.k === 'cell') return a.v.map((v) => toStr(v, fn));
  if (a.k === 'sym') return [symText(a.e)];
  if (a.k === 'mat' && a.cls !== 'char') return [Array.from(a.re).join(' ')];
  const m = a as Mat;
  if (m.r > 1) { const rows: string[] = []; for (let i = 0; i < m.r; i++) { let s = ''; for (let j = 0; j < m.c; j++) s += String.fromCharCode(m.re[i + j * m.r]); rows.push(s.trimEnd()); } return rows; }
  return toStr(a, fn).split('\n');
};
def('title', (args, _n, ip) => { const ax = ip.plot.gca(); ax.title = labelText(args, 'title').filter((s, k, arr) => s || arr.length > 1); return []; });
def('subtitle', (args, _n, ip) => { const ax = ip.plot.gca(); ax.title = [...(ax.title.length ? [ax.title[0]] : ['']), ...labelText(args, 'subtitle')]; return []; });
def('xlabel', (args, _n, ip) => { const ax = ip.plot.gca(); ax.xlabel = labelText(args, 'xlabel').join(' '); return []; });
def('ylabel', (args, _n, ip) => { const ax = ip.plot.gca(); ax.ylabel = labelText(args, 'ylabel').join(' '); return []; });
def('sgtitle', (args, _n, ip) => { ip.plot.gcf().sgtitle = labelText(args, 'sgtitle').join(' '); return []; });
def('legend', (args, nargout, ip) => {
  const ax = ip.plot.gca();
  const names: string[] = [];
  let k = 0;
  for (; k < args.length; k++) {
    const a = args[k];
    if (a.k === 'cell') { names.push(...a.v.map((v) => toStr(v, 'legend'))); continue; }
    if (!isChar(a)) continue;
    const s = toStr(a);
    const low = s.toLowerCase();
    if (low === 'location' || low === 'orientation' || low === 'fontsize' || low === 'interpreter' || low === 'box' || low === 'autoupdate' || low === 'numcolumns' || low === 'textcolor') {
      if (low === 'location' && args[k + 1]) ax.legend.loc = toStr(args[k + 1]).toLowerCase();
      if (low === 'box' && args[k + 1]) (ax.legend as { box?: boolean }).box = toStr(args[k + 1]) !== 'off';
      k++;
      continue;
    }
    if (args.length === 1 || names.length === 0) {
      if (low === 'off') { ax.legend.on = false; return []; }
      if (low === 'show') { ax.legend.on = true; return []; }
      if (low === 'hide') { ax.legend.on = false; return []; }
      if (low === 'toggle') { ax.legend.on = !ax.legend.on; return []; }
      if (low === 'boxoff') { (ax.legend as { box?: boolean }).box = false; return []; }
      if (low === 'boxon') { (ax.legend as { box?: boolean }).box = true; return []; }
    }
    names.push(s);
  }
  ax.legend.on = true;
  ax.legend.labels = names.length ? names : null;
  return nargout ? [ip.plot.handle('axes', ax.id)] : [];
});
def('axis', (args, nargout, ip) => {
  const ax = ip.plot.gca();
  if (!args.length) return [row(limitsOf(ax))];
  for (const a of args) {
    if (isChar(a)) {
      const s = toStr(a).toLowerCase();
      if (s === 'tight') { ax.tight = true; ax.xlim = null; ax.ylim = null; }
      else if (s === 'equal' || s === 'image') ax.equal = true;
      else if (s === 'square') ax.equal = false;
      else if (s === 'normal' || s === 'fill') ax.equal = false;
      else if (s === 'auto') { ax.xlim = null; ax.ylim = null; ax.tight = false; }
      else if (s === 'off') ax.off = true;
      else if (s === 'on') ax.off = false;
      else if (s === 'xy' || s === 'ij' || s === 'manual' || s === 'padded' || s === 'tickaligned') { /* accepted */ }
      else err(`Unknown command option '${s}'.`, 'axis');
    } else {
      const m = toMat(a, 'axis');
      if (m.r * m.c < 4) err('Limits must be a 4-element vector: axis([xmin xmax ymin ymax]).', 'axis');
      if (!(m.re[1] > m.re[0]) || !(m.re[3] > m.re[2])) err('Limits must be increasing: axis([xmin xmax ymin ymax]) with xmin < xmax and ymin < ymax.', 'axis');
      ax.xlim = [m.re[0], m.re[1]];
      ax.ylim = [m.re[2], m.re[3]];
    }
  }
  void nargout;
  return [];
});
function limitsOf(ax: Axes): number[] {
  const xs = ax.series.flatMap((s) => s.x).filter(Number.isFinite), ys = ax.series.flatMap((s) => s.y).filter(Number.isFinite);
  return [...(ax.xlim ?? [Math.min(0, ...xs), Math.max(1, ...xs)]), ...(ax.ylim ?? [Math.min(0, ...ys), Math.max(1, ...ys)])];
}
const limFn = (name: 'xlim' | 'ylim') => def(name, (args, _n, ip) => {
  const ax = ip.plot.gca();
  if (!args.length) return [row(ax[name] ?? (name === 'xlim' ? limitsOf(ax).slice(0, 2) : limitsOf(ax).slice(2)))];
  const a = args[args.length - 1];
  if (isChar(a)) { if (toStr(a) === 'auto') ax[name] = null; return []; }
  const m = toMat(a, name);
  if (m.r * m.c !== 2) err(`Limits must be a 2-element vector of increasing numeric values: ${name}([a b]).`, name);
  let [lo, hi] = [m.re[0], m.re[1]];
  if (lo === -Infinity || hi === Infinity) {
    const auto = name === 'xlim' ? limitsOf(ax).slice(0, 2) : limitsOf(ax).slice(2);
    if (lo === -Infinity) lo = auto[0];
    if (hi === Infinity) hi = auto[1];
  }
  if (!(hi > lo)) err(`Limits must be a 2-element vector of increasing numeric values: ${name}([a b]) with a < b.`, name);
  ax[name] = [lo, hi];
  for (const other of linked(ip, ax)) if (name === 'xlim') other.xlim = [lo, hi];
  return [];
});
limFn('xlim');
limFn('ylim');
const tickFn = (name: 'xticks' | 'yticks') => def(name, (args, _n, ip) => {
  const ax = ip.plot.gca();
  if (!args.length) return [row(ax[name] ?? [])];
  ax[name] = Array.from(toMat(args[0], name).re);
  return [];
});
tickFn('xticks');
tickFn('yticks');
def('subplot', (args, nargout, ip) => {
  let m: number, n: number, cells: number[];
  if (args.length === 1) {
    const v = scalarOf(args[0], 'subplot');
    m = Math.floor(v / 100); n = Math.floor((v % 100) / 10); cells = [v % 10];
  } else {
    m = scalarOf(args[0], 'subplot'); n = scalarOf(args[1], 'subplot');
    cells = Array.from(toMat(args[2], 'subplot').re);
  }
  const ax = ip.plot.subplot(m, n, cells);
  return nargout ? [ip.plot.handle('axes', ax.id)] : [];
});
def('text', (args, nargout, ip) => {
  const ax = ip.plot.gca();
  const x = toMat(args[0], 'text'), y = toMat(args[1], 'text');
  const s = args[2] && args[2].k === 'cell' ? args[2].v.map((v) => toStr(v)).join(' ') : args[2] ? (args[2].k === 'sym' ? symText(args[2].e) : toStr(args[2], 'text')) : '';
  let color: string | undefined, size: number | undefined, halign: 'left' | 'center' | 'right' | undefined;
  for (let k = 3; k + 1 < args.length; k += 2) {
    const key = toStr(args[k]).toLowerCase();
    if (key === 'color') color = colorOf(args[k + 1]);
    else if (key === 'fontsize') size = scalarOf(args[k + 1], 'text');
    else if (key === 'horizontalalignment') halign = toStr(args[k + 1]).toLowerCase() as 'left';
  }
  for (let k = 0; k < x.r * x.c; k++) ax.texts.push({ x: x.re[k], y: y.re[Math.min(k, y.re.length - 1)], s, color, size, halign });
  return nargout ? [ip.plot.handle('axes', ax.id)] : [];
});
def('line', (args, nargout, ip) => {
  const ax = ip.plot.gca();
  const x = toMat(args[0], 'line'), y = toMat(args[1], 'line');
  const s = ip.plot.add(ax, { type: 'line', x: vec(x), y: vec(y), color: ip.plot.nextColor(ax), lineStyle: '-', lineWidth: 0.5, marker: 'none', markerSize: 6, markerFace: 'none', legend: true });
  const props: [string, Value][] = [];
  for (let k = 2; k + 1 < args.length; k += 2) props.push([toStr(args[k]).toLowerCase(), args[k + 1]]);
  applyProps(s, props, 'line');
  return nargout ? [ip.plot.handle('line', s.id)] : [];
});
const refLine = (name: 'xline' | 'yline') => def(name, (args, _n, ip) => {
  const ax = ip.plot.gca();
  const vs = toMat(args[0], name);
  let color = '#262626', style = '-', width = 0.5, label: string | undefined;
  let k = 1;
  if (args[k] && isChar(args[k])) {
    const sp = parseLineSpec(toStr(args[k]));
    if (sp) { if (sp.color) color = sp.color; if (sp.lineStyle) style = sp.lineStyle; k++; }
  }
  if (args[k] && (isChar(args[k]) || args[k].k === 'cell') && !['color', 'linewidth', 'linestyle', 'label', 'labelverticalalignment', 'labelhorizontalalignment'].includes(isChar(args[k]) ? toStr(args[k]).toLowerCase() : '')) {
    label = args[k].k === 'cell' ? toStr((args[k] as { v: Value[] }).v[0]) : toStr(args[k]);
    k++;
  }
  for (; k + 1 < args.length; k += 2) {
    const key = toStr(args[k]).toLowerCase();
    if (key === 'color') color = colorOf(args[k + 1]);
    else if (key === 'linewidth') width = scalarOf(args[k + 1], name);
    else if (key === 'linestyle') style = toStr(args[k + 1]);
    else if (key === 'label') label = toStr(args[k + 1]);
  }
  for (const v of vs.re) ax.refs.push({ kind: name === 'xline' ? 'x' : 'y', v, color, style, width, label });
  return [];
});
refLine('xline');
refLine('yline');
def('set', (args, _n, ip) => {
  const h = args[0];
  if (h.k !== 'gfx') err('Invalid or deleted object.', 'set');
  for (let k = 1; k + 1 < args.length; k += 2) {
    if (h.k === 'gfx') ip.plot.setProp(h, toStr(args[k], 'set'), args[k + 1]);
  }
  return [];
});
def('get', (args, _n, ip) => {
  const h = args[0];
  if (h.k !== 'gfx') err('Invalid or deleted object.', 'get');
  if (args.length < 2) return [cell(0, 0, [])];
  return [ip.plot.getProp(h as never, toStr(args[1], 'get'))];
});
def(['colormap', 'colorbar', 'view', 'rotate3d', 'zoom', 'pan', 'datacursormode', 'movegui', 'colororder'], () => []);
def('ishandle', (args) => [{ k: 'mat', r: 1, c: 1, re: Float64Array.of(args[0].k === 'gfx' ? 1 : 0), im: null, cls: 'logical' }]);
def('isgraphics', (args) => [{ k: 'mat', r: 1, c: 1, re: Float64Array.of(args[0].k === 'gfx' ? 1 : 0), im: null, cls: 'logical' }]);
def('delete', (args, _n, ip) => {
  const h = args[0];
  if (h.k === 'gfx' && h.kind === 'line') {
    for (const f of ip.plot.figures) for (const a of f.axes) a.series = a.series.filter((s) => s.id !== h.id);
  }
  return [];
});
export { resetAxes, mat };
