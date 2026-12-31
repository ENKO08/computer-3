// @ts-nocheck
// Linear Electronics simulators and lesson content, ported from the original COE371 site.
// Each lesson L[id] = { t, sum, read, body, sim: { intro, P, ctl, html, run, mount? }, ex, quiz, beyond }.
// The simulators draw into plain SVG/HTML inside a container the React app gives them.
// ---------- COE371 core: constants, formatting, plots, controls, routing ----------
const R = String.raw;
const Q = 1.602176634e-19, KB = 1.380649e-23, EPS0 = 8.8541878128e-14; // F/cm
const EPS_SI = 11.7 * EPS0, EPS_OX = 3.9 * EPS0;
const VTH = T => KB * T / Q;
const $ = (s, el = document) => el.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const logs = (a, b, n) => lin(Math.log10(a), Math.log10(b), n).map(v => 10 ** v);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function trimNum(s) { return s.includes('.') && !s.includes('e') ? s.replace(/\.?0+$/, '') : s; }
function si(x, u = '', d = 3) {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0 ' + u;
  const a = Math.abs(x);
  const P = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f'], [1e-18, 'a']];
  for (const [m, p] of P) if (a >= m * 0.99995) return trimNum((x / m).toPrecision(d)) + ' ' + p + u;
  return x.toExponential(2) + ' ' + u;
}
function sci(x, d = 2) {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / 10 ** e;
  if (Math.abs(m) >= 9.995 && d <= 3) return sci(x * 1.0000001, d);
  return `${m.toFixed(d - 1)} × 10<sup>${e}</sup>`;
}
function num(x, d = 3) { return isFinite(x) ? trimNum((+x).toPrecision(d)) : '—'; }
function db(x) { return 20 * Math.log10(Math.abs(x)); }

// ---------- SVG plot ----------
function niceStep(span, n) {
  const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}
function tickLabel(v, log, f) {
  if (f) return f(v);
  if (log) {
    const e = Math.round(Math.log10(v));
    if (e >= -2 && e <= 3) return String(+(10 ** e).toPrecision(3));
    return `10<tspan dy="-6" font-size="9">${e}</tspan>`;
  }
  const a = Math.abs(v);
  if (a !== 0 && (a < 1e-3 || a >= 1e5)) return v.toExponential(0);
  return String(+v.toPrecision(4));
}
function plot(svg, s) {
  svg._s = s;
  if (!svg._ro) { const obs = new ResizeObserver(() => drawPlot(svg)); obs.observe(svg); svg._ro = obs; }
  drawPlot(svg);
}
function drawPlot(svg) {
  const s = svg._s; if (!s) return;
  const W = Math.max(260, svg.clientWidth || svg.parentNode.clientWidth || 600);
  const H = s.h || +svg.getAttribute('height') || 260;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  const m = { l: s.ml ?? 58, r: s.mr ?? 16, t: s.mt ?? 14, b: s.xl ? 44 : 26 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const [x0, x1] = s.xr, [y0, y1] = s.yr;
  const tx = s.xlog ? v => (Math.log10(v) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0)) : v => (v - x0) / (x1 - x0);
  const ty = s.ylog ? v => (Math.log10(v) - Math.log10(y0)) / (Math.log10(y1) - Math.log10(y0)) : v => (v - y0) / (y1 - y0);
  const X = v => m.l + tx(v) * pw, Y = v => m.t + (1 - ty(v)) * ph;
  const ok = (x, y) => isFinite(x) && isFinite(y) && (!s.xlog || x > 0) && (!s.ylog || y > 0);
  let o = '';
  const id = svg.id + '-clip';
  o += `<defs><clipPath id="${id}"><rect x="${m.l}" y="${m.t}" width="${pw}" height="${ph}"/></clipPath></defs>`;
  // ticks
  const ticks = (a, b, log, n) => {
    if (log) { const e0 = Math.ceil(Math.log10(a) - 1e-9), e1 = Math.floor(Math.log10(b) + 1e-9), k = Math.max(1, Math.ceil((e1 - e0 + 1) / (n * 1.6))), r = []; for (let e = e0; e <= e1; e += k) r.push(10 ** e); return r; }
    const st = niceStep(b - a, n), r = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) r.push(Math.abs(v) < st * 1e-9 ? 0 : v); return r;
  };
  const xt = ticks(x0, x1, s.xlog, Math.max(3, Math.round(pw / 90)));
  const yt = ticks(y0, y1, s.ylog, Math.max(3, Math.round(ph / 46)));
  o += `<g stroke="var(--line)" stroke-width="1">`;
  xt.forEach(v => o += `<line x1="${X(v)}" x2="${X(v)}" y1="${m.t}" y2="${m.t + ph}"/>`);
  yt.forEach(v => o += `<line x1="${m.l}" x2="${m.l + pw}" y1="${Y(v)}" y2="${Y(v)}"/>`);
  o += `</g><g fill="var(--mute)" font-size="11" font-family="Inter,sans-serif">`;
  xt.forEach(v => o += `<text x="${X(v)}" y="${m.t + ph + 15}" text-anchor="middle">${tickLabel(v, s.xlog, s.xf)}</text>`);
  yt.forEach(v => o += `<text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${tickLabel(v, s.ylog, s.yf)}</text>`);
  if (s.xl) o += `<text x="${m.l + pw / 2}" y="${H - 6}" text-anchor="middle" fill="var(--ink)" font-size="12">${s.xl}</text>`;
  if (s.yl) o += `<text x="${12}" y="${m.t + ph / 2}" text-anchor="middle" fill="var(--ink)" font-size="12" transform="rotate(-90 12 ${m.t + ph / 2})">${s.yl}</text>`;
  o += `</g><rect x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="none" stroke="var(--line)"/>`;
  o += `<g clip-path="url(#${id})">`;
  if (s.zero && !s.ylog && y0 < 0 && y1 > 0) o += `<line x1="${m.l}" x2="${m.l + pw}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mute)" stroke-width="1"/>`;
  (s.bands || []).forEach(b => o += `<rect x="${X(b.x0)}" y="${m.t}" width="${Math.max(0, X(b.x1) - X(b.x0))}" height="${ph}" fill="${b.c}" opacity="${b.o ?? .12}"/>`);
  (s.series || []).forEach(sr => {
    let d = '', pen = false;
    sr.pts.forEach(([x, y]) => { if (ok(x, y)) { const yy = clamp(Y(y), -2000, 4000); d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ' ' + yy.toFixed(1); pen = true; } else pen = false; });
    if (sr.fill) {
      const base = Y(sr.base ?? (s.ylog ? y0 : 0));
      const pts = sr.pts.filter(([x, y]) => ok(x, y));
      if (pts.length) o += `<path d="M${X(pts[0][0])} ${base}${pts.map(([x, y]) => `L${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('')}L${X(pts.at(-1)[0])} ${base}Z" fill="${sr.c}" opacity="${sr.fo ?? .18}"/>`;
    }
    o += `<path d="${d}" fill="none" stroke="${sr.c}" stroke-width="${sr.w ?? 2}" ${sr.dash ? `stroke-dasharray="${sr.dash}"` : ''} stroke-linejoin="round" opacity="${sr.o ?? 1}"/>`;
  });
  (s.vl || []).forEach(v => { if (v.x >= Math.min(x0, x1) && v.x <= Math.max(x0, x1)) o += `<line x1="${X(v.x)}" x2="${X(v.x)}" y1="${m.t}" y2="${m.t + ph}" stroke="${v.c || 'var(--mute)'}" stroke-dasharray="${v.dash || '4 4'}"/>`; });
  (s.hl || []).forEach(v => { if (v.y >= Math.min(y0, y1) && v.y <= Math.max(y0, y1)) o += `<line x1="${m.l}" x2="${m.l + pw}" y1="${Y(v.y)}" y2="${Y(v.y)}" stroke="${v.c || 'var(--mute)'}" stroke-dasharray="${v.dash || '4 4'}"/>`; });
  (s.pts || []).forEach(p => { if (ok(p.x, p.y)) o += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r || 5}" fill="${p.c || 'var(--poly)'}" stroke="var(--bg)" stroke-width="2"/>`; });
  o += `</g>`;
  // labels drawn outside clip so they stay readable
  const boxes = [];
  const fits = (x, y, t, anchor) => { const w = String(t).replace(/<[^>]+>/g, '').length * 6.6 + 4, x0 = anchor === 'end' ? x - w : x, b = [x0, y - 11, x0 + w, y + 3]; if (boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return false; boxes.push(b); return true; };
  const lab0 = (x, y, t, c, anchor = 'start') => `<text x="${x}" y="${y}" fill="${c}" font-size="11.5" font-weight="600" text-anchor="${anchor}" font-family="Inter,sans-serif" paint-order="stroke" stroke="var(--bg)" stroke-width="3">${t}</text>`;
  const lab = (x, y, t, c, anchor = 'start') => fits(x, y, t, anchor) ? lab0(x, y, t, c, anchor) : '';
  (s.series || []).forEach(sr => {
    if (!sr.label) return;
    const pts = sr.pts.filter(([x, y]) => ok(x, y) && tx(x) >= 0 && tx(x) <= 1 && ty(y) >= 0 && ty(y) <= 1);
    if (!pts.length) return;
    const at = sr.at != null ? pts[Math.min(pts.length - 1, Math.floor(sr.at * (pts.length - 1)))] : pts.at(-1);
    const px = X(at[0]), right = px > m.l + pw - 70;
    o += lab(right ? px - 4 : px + 4, Y(at[1]) - 6, sr.label, sr.c, right ? 'end' : 'start');
  });
  (s.vl || []).forEach(v => { if (v.label && v.x >= Math.min(x0, x1) && v.x <= Math.max(x0, x1)) o += lab(X(v.x) + 4, m.t + 12, v.label, v.c || 'var(--mute)'); });
  (s.hl || []).forEach(v => { if (v.label && v.y >= Math.min(y0, y1) && v.y <= Math.max(y0, y1)) o += lab(m.l + pw - 4, Y(v.y) - 5, v.label, v.c || 'var(--mute)', 'end'); });
  (s.pts || []).forEach(p => { if (p.label && ok(p.x, p.y)) { const px = X(p.x), right = px > m.l + pw - 90; o += lab(right ? px - 9 : px + 9, Y(p.y) - 8, p.label, p.c || 'var(--poly)', right ? 'end' : 'start'); } });
  svg.innerHTML = o;
}

// ---------- controls and readouts ----------
function sliderVal(d, v) { return d.log ? 10 ** (Math.log10(d.min) + v / 1000 * (Math.log10(d.max) - Math.log10(d.min))) : +v; }
function sliderPos(d, x) { return d.log ? Math.round(1000 * (Math.log10(x) - Math.log10(d.min)) / (Math.log10(d.max) - Math.log10(d.min))) : x; }
function showVal(d, x) { return d.f ? d.f(x) : (d.u !== undefined ? si(x, d.u, 3) : num(x, 3)); }
function readouts(el, rows) {
  el.innerHTML = rows.filter(Boolean).map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}

// ---------- course structure (follows Sedra & Smith's chapter order) ----------
const L = {};            // lessons by id, filled by lesson files
const PARTS = [
  { t: 'Part I', n: 'Devices and basic circuits', ch: [
    { t: 'Operational amplifiers', ls: ['opamp-ideal', 'opamp-gain', 'opamp-bw', 'opamp-large', 'opamp-dc'] },
    { t: 'Semiconductors', ls: ['carriers', 'pn-junction'] },
    { t: 'Diodes', ls: ['diode-models'] },
    { t: 'MOS field-effect transistors (MOSFETs)', ls: ['mosfet-iv', 'short-channel'] },
    { t: 'Bipolar junction transistors (BJTs)', ls: ['bjt-iv'] },
    { t: 'Transistor amplifiers', ls: ['small-signal', 'cs-amp'] }]},
  { t: 'Part II', n: 'Integrated-circuit amplifiers', ch: [
    { t: 'Building blocks of integrated-circuit amplifiers', ls: [], plan: 'Current mirrors, cascodes and active loads' },
    { t: 'Differential and multistage amplifiers', ls: [], plan: 'MOS and BJT differential pairs, common-mode rejection, multistage gain' },
    { t: 'Frequency response', ls: ['miller'] },
    { t: 'Feedback', ls: [], plan: 'The four feedback topologies, loop gain and stability' },
    { t: 'Output stages and power amplifiers', ls: [], plan: 'Class A, B and AB stages, efficiency and crossover distortion' },
    { t: 'Operational-amplifier circuits', ls: ['two-stage'] }]},
  { t: 'Part III', n: 'Digital integrated circuits', ch: [
    { t: 'CMOS digital logic circuits', ls: ['cmos-vtc', 'delay-power'] },
    { t: 'Advanced topics in digital IC design', ls: [], plan: 'Pass-transistor and dynamic logic, technology scaling' },
    { t: 'Memory circuits', ls: [], plan: 'SRAM and DRAM cells, sense amplifiers' }]},
  { t: 'Part IV', n: 'Filters and oscillators', ch: [
    { t: 'Filters', ls: [], plan: 'Active filters, biquads and switched-capacitor circuits' },
    { t: 'Oscillators', ls: [], plan: 'The Barkhausen criterion, Wien-bridge, LC and crystal oscillators' }]},
  { t: 'Appendix', n: 'Technology', ch: [
    { t: 'VLSI fabrication technology', ls: ['fabrication'] }]}
];
function order() { const o = []; PARTS.forEach(p => p.ch.forEach(c => c.ls.forEach(id => L[id] && o.push(id)))); return o; }
function chapterOf(id) { for (const p of PARTS) for (const c of p.ch) if (c.ls.includes(id)) return { p, c }; return {}; }

// ======================================================================== views.js (cross-section)
function drawXS(svg, VGS, VDS, Vt, kn, lam) {
  const Vov = VGS - Vt, id = mosId(VGS, VDS, Vt, kn, lam);
  const g = { x0: 210, x1: 430, top: 112 };
  let ch = '';
  if (Vov > 0) {
    const Ve = Math.min(VDS, Vov), pts = [];
    for (let i = 0; i <= 60; i++) {
      const f = i / 60, inner = Vov * Vov - 2 * f * (Vov * Ve - Ve * Ve / 2);
      const V = Vov - Math.sqrt(Math.max(0, inner));
      const th = 3 + 16 * Math.max(0, Vov - V) / 1.3;
      pts.push([g.x0 + f * (g.x1 - g.x0), th]);
    }
    ch = `<path d="M${g.x0} ${g.top}${pts.map(([x, t]) => `L${x.toFixed(1)} ${(g.top + t).toFixed(1)}`).join('')}L${g.x1} ${g.top}Z" fill="#ffd166" opacity=".95"/>`;
  }
  const dep = 14 + 10 * Math.sqrt(0.7), depD = 14 + 12 * Math.sqrt(VDS + 0.7);
  const wI = clamp(2 + id * 1e3 * 3, 2, 16);
  svg.innerHTML = `
  <rect x="20" y="112" width="600" height="128" rx="6" fill="#30455a"/>
  <path d="M58 112 Q58 ${112 + 42 + dep} 130 ${112 + 42 + dep} L${g.x0 + 4} ${112 + 42 + dep} L${g.x0 + 4} ${112 + dep + 4} L${g.x1 - 4} ${112 + depD + 4} L${g.x1 - 4} ${112 + 42 + depD} L510 ${112 + 42 + depD} Q582 ${112 + 42 + depD} 582 112" fill="none" stroke="#9fb6d9" stroke-dasharray="4 4" opacity=".8"/>
  <path d="M70 112 L200 112 Q210 112 210 124 L210 140 Q210 154 196 154 L84 154 Q70 154 70 140Z" fill="#2fa36f"/>
  <path d="M570 112 L440 112 Q430 112 430 124 L430 140 Q430 154 444 154 L556 154 Q570 154 570 140Z" fill="#2fa36f"/>
  ${ch}
  <rect x="${g.x0}" y="102" width="${g.x1 - g.x0}" height="10" fill="#9fb6d9"/>
  <rect x="${g.x0}" y="62" width="${g.x1 - g.x0}" height="40" rx="3" fill="#e5484d"/>
  <rect x="120" y="40" width="40" height="72" fill="var(--metal)"/><rect x="480" y="40" width="40" height="72" fill="var(--metal)"/><rect x="300" y="22" width="40" height="40" fill="var(--metal)"/>
  <g fill="var(--ink)" font-family="Inter,sans-serif" font-size="13" font-weight="600">
  <text x="140" y="32" text-anchor="middle">Source</text><text x="320" y="16" text-anchor="middle">Gate  v<tspan font-size="10" dy="3">GS</tspan><tspan dy="-3"> = ${VGS.toFixed(2)} V</tspan></text><text x="500" y="32" text-anchor="middle">Drain  v<tspan font-size="10" dy="3">DS</tspan><tspan dy="-3"> = ${VDS.toFixed(2)} V</tspan></text>
  <text x="140" y="139" text-anchor="middle" fill="#06221f">n+</text><text x="500" y="139" text-anchor="middle" fill="#06221f">n+</text>
  <text x="320" y="87" text-anchor="middle" fill="#0E1117">n+ polysilicon gate</text>
  <text x="320" y="228" text-anchor="middle" fill="#c4dcd9" font-weight="500">p-type substrate (body)</text>
  ${Vov > 0 ? `<text x="320" y="${170 + (VDS >= Vov ? 0 : 6)}" text-anchor="middle" fill="#ffd166">${VDS >= Vov ? 'channel pinched off at the drain end' : 'inversion-layer channel'}</text>` : `<text x="320" y="170" text-anchor="middle" fill="#c4dcd9" font-weight="500">no channel: v<tspan font-size="10" dy="3">GS</tspan><tspan dy="-3"> below V</tspan><tspan font-size="10" dy="3">t</tspan></text>`}
  </g>
  ${id > 1e-7 ? `<path d="M470 196 L170 196" stroke="#ffd166" stroke-width="${wI}" marker-end="url(#${svg.id}-ar)" opacity=".85"/><defs><marker id="${svg.id}-ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd166"/></marker></defs><text x="320" y="214" text-anchor="middle" fill="#ffd166" font-family="Inter,sans-serif" font-size="12">electron flow, i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> = ${si(id, 'A')}</tspan></text>` : ''}`;
}
function mosId(VGS, VDS, Vt, kn, lam) {
  const Vov = VGS - Vt;
  if (Vov <= 0 || VDS <= 0) return 0;
  if (VDS < Vov) return kn * (Vov * VDS - VDS * VDS / 2) * (1 + lam * VDS);
  return 0.5 * kn * Vov * Vov * (1 + lam * VDS);
}

// ======================================================================== l-amps.js
// ===================== Small-signal models =====================
L['small-signal'] = {
  t: 'Small-signal models: g<sub>m</sub>, r<sub>o</sub>, r<sub>π</sub> and the limits of linearity',
  sum: 'Bias the transistor with DC, then treat the signal as a small wiggle around that point. Here you see the tangent line that defines $g_m$, and how fast distortion grows when the wiggle stops being small.',
  read: 'the small-signal operation and models of the MOSFET and the BJT',
  body: R`
<p>A transistor is non-linear, but amplifiers need linear behaviour. The trick is to set a DC operating point (the bias) and apply a signal small enough that the device's curve looks straight over the signal's range. The slope of that straight line is the <em>transconductance</em> $g_m$.</p>
<h3>MOSFET</h3>
<p>With $v_{GS} = V_{GS} + v_{gs}$ in saturation,</p>
$$i_D = \tfrac12 k_n'\tfrac{W}{L}(V_{OV} + v_{gs})^2 = I_D + \underbrace{k_n'\tfrac{W}{L}V_{OV}}_{g_m} v_{gs} + \tfrac12 k_n'\tfrac{W}{L} v_{gs}^2$$
<p>The middle term is the signal we want; the last is distortion. Three equivalent forms of $g_m$ are worth memorising:</p>
$$g_m = k_n'\frac{W}{L}V_{OV} = \frac{2I_D}{V_{OV}} = \sqrt{2k_n'\frac{W}{L}I_D}$$
<p>The square term is small compared with the linear one when $v_{gs} \ll 2V_{OV}$. For a sine of peak $V_p$, the second harmonic relative to the fundamental is $HD_2 = V_p/(4V_{OV})$.</p>
<h3>BJT</h3>
<p>Expanding $i_C = I_C e^{v_{be}/V_T}$ gives $g_m = I_C/V_T$ and $HD_2 = V_p/(4V_T)$. Because $V_T \approx 26$ mV is much smaller than a typical $V_{OV}$, a BJT gives more $g_m$ per milliamp but tolerates a smaller input signal for the same distortion. The base draws signal current too, so the BJT model adds</p>
$$r_\pi = \frac{\beta}{g_m}, \qquad r_e = \frac{\alpha}{g_m} \approx \frac{1}{g_m}$$
<h3>The hybrid-π model</h3>
<p>Both devices share one small-signal circuit: a controlled current source $g_m v_{gs}$ (or $g_m v_\pi$) from drain to source, in parallel with $r_o$, plus $r_\pi$ between base and emitter for the BJT. The T model, with $1/g_m$ or $r_e$ in the source or emitter lead, gives the same answers and is often quicker when a resistor sits in that lead.</p>
<h3>The analysis recipe</h3>
<ol><li>Find the DC operating point, treating signal sources as zero.</li><li>Compute $g_m$, $r_o$ and $r_\pi$ from the bias.</li><li>Replace each transistor with its small-signal model, short DC voltage sources, open DC current sources, and solve the linear circuit.</li></ol>`,
  sim: {
    intro: 'The red line is the tangent at the bias point, with slope g<sub>m</sub>. The right-hand plot compares the actual signal current with the linear prediction. Raise the amplitude until they visibly part.',
    P: { dev: 'mos', I: 0.5e-3, Vov: 0.2, Vp: 0.02 },
    ctl: [
      { k: 'dev', l: 'Device', opt: [['mos', 'MOSFET (square law, V_t = 0.5 V)'], ['bjt', 'BJT (exponential, β = 100)']] },
      { k: 'I', l: 'Bias current', min: 1e-5, max: 5e-3, log: 1, u: 'A' },
      { k: 'Vov', l: 'MOSFET overdrive V<sub>OV</sub>', min: 0.05, max: 0.6, step: .01, u: 'V' },
      { k: 'Vp', l: 'Signal amplitude (peak)', min: 0.001, max: 0.3, log: 1, u: 'V' }],
    html: `<div class="twin"><svg id="ss-c" height="300" role="img" aria-label="Transfer curve with tangent"></svg><svg id="ss-t" height="300" role="img" aria-label="Actual and linear signal current"></svg></div>`,
    run(P) {
      const mos = P.dev === 'mos', VT = VTH(300);
      let f, V0, gm, hd2, xl;
      if (mos) { const k = 2 * P.I / P.Vov ** 2; V0 = 0.5 + P.Vov; f = v => v > 0.5 ? 0.5 * k * (v - 0.5) ** 2 : 0; gm = 2 * P.I / P.Vov; hd2 = P.Vp / (4 * P.Vov); xl = 'v<tspan font-size="9" dy="3">GS</tspan><tspan dy="-3"> (V)</tspan>'; }
      else { V0 = VT * Math.log(P.I / 1e-15); f = v => P.I * Math.exp((v - V0) / VT); gm = P.I / VT; hd2 = P.Vp / (4 * VT); xl = 'v<tspan font-size="9" dy="3">BE</tspan><tspan dy="-3"> (V)</tspan>'; }
      const w = Math.max(3 * P.Vp, mos ? 0.6 * P.Vov : 2.5 * VT), xs = lin(V0 - w, V0 + w, 200);
      const yt = Math.max(f(V0 + w), P.I * 1.5) * 1e3;
      plot($('#ss-c'), { xr: [V0 - w, V0 + w], yr: [0, yt], xl, yl: 'current (mA)', series: [{ pts: xs.map(v => [v, f(v) * 1e3]), c: 'var(--metal)', w: 2.5, label: mos ? 'square law' : 'exponential', at: .9 }, { pts: xs.map(v => [v, (P.I + gm * (v - V0)) * 1e3]), c: 'var(--poly)', w: 1.6, dash: '6 4', label: 'tangent, slope g<tspan font-size="9" dy="3">m</tspan>', at: .15 }], bands: [{ x0: V0 - P.Vp, x1: V0 + P.Vp, c: 'var(--gold)', o: .18 }], pts: [{ x: V0, y: P.I * 1e3, label: 'bias' }] });
      const ts = lin(0, 2, 300), act = ts.map(t => (f(V0 + P.Vp * Math.sin(2 * Math.PI * t)) - P.I) * 1e3), lnr = ts.map(t => gm * P.Vp * Math.sin(2 * Math.PI * t) * 1e3);
      const ym = Math.max(...act.map(Math.abs), ...lnr.map(Math.abs)) * 1.15;
      plot($('#ss-t'), { xr: [0, 2], yr: [-ym, ym], zero: 1, xl: 'time (periods)', yl: 'signal current (mA)', series: [{ pts: ts.map((t, i) => [t, lnr[i]]), c: 'var(--mute)', w: 1.6, dash: '6 4', label: 'linear g<tspan font-size="9" dy="3">m</tspan><tspan dy="-3">v</tspan>', at: .12 }, { pts: ts.map((t, i) => [t, act[i]]), c: 'var(--diff)', w: 2.5, label: 'actual', at: .4 }] });
      readouts($('#ro'), [['g<sub>m</sub>', si(gm, 'S')], ['g<sub>m</sub>/I', num(gm / P.I, 3) + ' V⁻¹'], mos ? ['r<sub>o</sub> (λ = 0.1 V⁻¹)', si(1 / (0.1 * P.I), 'Ω')] : ['r<sub>π</sub> = β/g<sub>m</sub>', si(100 / gm, 'Ω')], mos ? ['W/L needed (k′<sub>n</sub> = 200 µA/V²)', num(2 * P.I / (200e-6 * P.Vov ** 2), 3)] : ['r<sub>o</sub> (V<sub>A</sub> = 100 V)', si(100 / P.I, 'Ω')], ['Second harmonic HD<sub>2</sub>', num(hd2 * 100, 3) + ' %'], ['Small-signal?', hd2 < 0.01 ? '<span class="good">yes, under 1% distortion</span>' : hd2 < 0.1 ? '<span class="warn">roughly, a few % distortion</span>' : '<span class="bad">no, strongly distorted</span>'], ['Amplitude for 1% HD<sub>2</sub>', si(0.04 * (mos ? P.Vov : VT), 'V')]]);
    }
  },
  ex: R`
<p><b>Problem.</b> Compare a MOSFET biased at $I_D = 0.5$ mA with $V_{OV} = 0.2$ V against a BJT at $I_C = 0.5$ mA ($\beta = 100$). Find $g_m$ for each, $r_\pi$ for the BJT, and the input amplitude each can take for 1% second-harmonic distortion.</p>
<ol class="steps">
<li>MOSFET: $g_m = 2I_D/V_{OV} = 2\times0.5/0.2 = 5$ mA/V.</li>
<li>BJT: $g_m = I_C/V_T = 0.5/0.0259 = 19.3$ mA/V, almost four times more. $r_\pi = 100/0.0193 = 5.2\ \text{k}\Omega$.</li>
<li>Linearity: $HD_2 = 1\%$ needs $V_p = 0.04V_{OV} = 8$ mV for the MOSFET, but only $V_p = 0.04V_T = 1.0$ mV for the BJT.</li>
<li>So the products match closely: $g_m V_p$ is 40 µA for the MOSFET and 20 µA for the BJT. More transconductance per amp comes with less signal range per volt.</li>
</ol>`,
  quiz: [
    { q: 'A MOSFET carries 0.4 mA with $V_{OV} = 0.25$ V. What is $g_m$?', o: ['1.6 mA/V', '3.2 mA/V', '0.8 mA/V', '0.1 mA/V'], a: 1, w: '$g_m = 2I_D/V_{OV} = 0.8/0.25 = 3.2$ mA/V.' },
    { q: 'At the same current, which usually has the larger $g_m$?', o: ['A MOSFET in strong inversion', 'A BJT', 'They are equal', 'Neither has a $g_m$'], a: 1, w: 'BJT $g_m/I = 1/V_T \\approx 39\\ \\text{V}^{-1}$; a MOSFET gives $2/V_{OV}$, which is 10 V⁻¹ at $V_{OV} = 0.2$ V.' },
    { q: 'If you keep $I_D$ fixed and double W/L, what happens to $g_m$?', o: ['Doubles', 'Rises by $\\sqrt{2}$', 'Halves', 'Stays the same'], a: 1, w: '$g_m = \\sqrt{2k_n\'(W/L)I_D}$, so it scales with the square root of W/L.' },
    { q: 'What sets how big a "small" signal can be for a BJT?', o: ['$V_A$', '$V_T \\approx 26$ mV', '$\\beta$', 'The supply voltage'], a: 1, w: 'The exponential\'s curvature is set by $V_T$; keeping $v_{be}$ to a few millivolts keeps distortion low.' },
    { q: 'In small-signal analysis, what do you do with a DC voltage source?', o: ['Leave it as it is', 'Replace it with a short circuit', 'Replace it with an open circuit', 'Double it'], a: 1, w: 'A DC source has no signal component, so its small-signal equivalent is 0 V: a short.' }],
  beyond: R`
<p><b>Why MOSFETs win anyway.</b> BJTs give more $g_m$ per milliamp, but MOSFETs draw no gate current, scale to tiny sizes and cost almost nothing per device. Integrated analog design leans on MOSFETs and gets around their lower $g_m$ with more current, smaller overdrives or cascoded stages.</p>
<p><b>Weak inversion.</b> Bias a MOSFET below threshold and it becomes exponential like a BJT, with $g_m = I_D/(nV_T)$. That gives the best possible $g_m$ per amp from a MOSFET, ideal for micropower circuits such as hearing aids and sensor nodes, at the cost of speed, because the device must be wide to carry any useful current.</p>
<p><b>Distortion cancellation.</b> A differential pair cancels even-order terms such as $HD_2$, because the two halves' square terms are equal and subtract. Its distortion is dominated by the much smaller third harmonic. That's one reason almost every op amp starts with a differential pair.</p>`
};

// ===================== Common-source amplifier =====================
function csSolve(vin, P) {
  const Vt = 0.5, kn = 200e-6 * P.WL; let lo = 0, hi = P.VDD / (P.RD + P.RS + 1e-9);
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; const g = mosId(vin - m * P.RS, P.VDD - m * (P.RD + P.RS), Vt, kn, P.lam) - m; if (g > 0) lo = m; else hi = m; }
  const ID = (lo + hi) / 2; return { ID, VD: P.VDD - ID * P.RD, VS: ID * P.RS };
}
L['cs-amp'] = {
  t: 'The common-source amplifier and the six basic configurations',
  sum: 'Trace the full input–output curve of a resistively loaded common-source stage, find the bias point that gives the most swing, then compare it with the other five single-transistor amplifiers.',
  read: 'basic principles, the transfer characteristic, biasing, and the basic configurations',
  body: R`
<p>Connect a MOSFET's source to ground, its drain through $R_D$ to $V_{DD}$, and drive the gate. As $v_{GS}$ rises, the drain current rises and the drain voltage falls. That's an inverting amplifier.</p>
<h3>The voltage transfer characteristic</h3>
<p>Sweeping $v_{IN}$ from 0 to $V_{DD}$ reveals three segments:</p>
<ul><li><b>Cutoff</b> ($v_{IN} < V_t$): no current, $v_O = V_{DD}$.</li><li><b>Saturation</b>: $v_O = V_{DD} - \tfrac12 k_n'\tfrac{W}{L}(v_{IN} - V_t)^2 R_D$, the steep part where amplification happens.</li><li><b>Triode</b> (once $v_O < v_{IN} - V_t$): the transistor acts like a small resistor and $v_O$ flattens near zero.</li></ul>
<p>Bias at a point on the steep segment, and small signals see the slope there as the gain.</p>
<h3>Small-signal gain and swing</h3>
$$A_v = -g_m (R_D \| r_o), \qquad R_{in} = \infty, \qquad R_{out} = R_D \| r_o$$
<p>Substituting $g_m = 2I_D/V_{OV}$ gives $A_v \approx -2(I_DR_D)/V_{OV}$: the gain is the voltage dropped across $R_D$ divided by half the overdrive. More gain needs more headroom. The output can rise to $V_{DD}$ before the transistor cuts off, and fall to about $V_{OV}$ before it enters triode, so the bias point $V_{DS}$ should sit roughly midway for the largest symmetric swing.</p>
<h3>Source degeneration</h3>
<p>A resistor $R_s$ in the source lead adds local feedback:</p>
$$A_v = -\frac{g_m R_D}{1 + g_m R_s}$$
<p>Gain falls by $(1 + g_mR_s)$, but becomes less sensitive to $g_m$, more linear, and can handle a larger input.</p>
<h3>The six configurations</h3>
<p>Each transistor terminal can be the common one. Ignoring $r_o$, with load $R_L$ and $R_D' = R_D\|R_L$:</p>
<div class="scroll"><table class="stack"><thead><tr><th>Configuration</th><th>Voltage gain</th><th>Input resistance</th><th>Output resistance</th><th>Typical use</th></tr></thead><tbody>
<tr><td>Common source</td><td>$-g_m R_D'$</td><td>$\infty$</td><td>$R_D$</td><td>Main gain stage</td></tr>
<tr><td>Common emitter</td><td>$-g_m R_C'$</td><td>$r_\pi$</td><td>$R_C$</td><td>Main gain stage</td></tr>
<tr><td>Common gate</td><td>$+g_m R_D'$</td><td>$1/g_m$</td><td>$R_D$</td><td>Current buffer, cascode, wideband</td></tr>
<tr><td>Common base</td><td>$+g_m R_C'$</td><td>$r_e \approx 1/g_m$</td><td>$R_C$</td><td>Current buffer, cascode</td></tr>
<tr><td>Common drain (source follower)</td><td>$\dfrac{R_L}{R_L + 1/g_m}$</td><td>$\infty$</td><td>$1/g_m$</td><td>Voltage buffer</td></tr>
<tr><td>Common collector (emitter follower)</td><td>$\dfrac{R_L}{R_L + r_e}$</td><td>$(\beta + 1)(r_e + R_L)$</td><td>$r_e + \dfrac{R_{sig}}{\beta + 1}$</td><td>Voltage buffer</td></tr>
</tbody></table></div>`,
  sim: {
    intro: 'The left plot is the full transfer characteristic, with the bias point and the input swing shaded. The right plot runs a sine through it: when the bias is off-centre or the input too big, the output clips at cutoff or triode. The transistor has k′<sub>n</sub> = 200 µA/V² and V<sub>t</sub> = 0.5 V.',
    P: { VDD: 1.8, RD: 10e3, WL: 10, VGS: 0.75, RS: 0, lam: 0.1, Vp: 0.05 },
    ctl: [
      { k: 'VGS', l: 'Gate bias V<sub>GS</sub>', min: 0.5, max: 1.5, step: .005, u: 'V' },
      { k: 'Vp', l: 'Input signal (peak)', min: 0.002, max: 0.4, log: 1, u: 'V' },
      { k: 'RD', l: 'Drain resistor R<sub>D</sub>', min: 1e3, max: 1e5, log: 1, u: 'Ω' },
      { k: 'WL', l: 'Aspect ratio W/L', min: 1, max: 50, log: 1, f: x => num(x, 3) },
      { k: 'RS', l: 'Source degeneration R<sub>s</sub>', min: 0, max: 5e3, step: 50, u: 'Ω' },
      { k: 'lam', l: 'λ', min: 0, max: 0.2, step: .005, f: x => num(x, 3) + ' V⁻¹' },
      { k: 'VDD', l: 'Supply V<sub>DD</sub>', min: 1, max: 3.3, step: .05, u: 'V' }],
    html: `<div class="twin"><svg id="cs-v" height="310" role="img" aria-label="Voltage transfer characteristic"></svg><svg id="cs-t" height="310" role="img" aria-label="Output waveform"></svg></div>`,
    run(P) {
      const q = csSolve(P.VGS, P), Vov = P.VGS - q.VS - 0.5, sat = Vov > 0 && q.VD - q.VS >= Vov;
      const vin = lin(0, P.VDD, 240), vtc = vin.map(v => [v, csSolve(v, P).VD]);
      const gm = Vov > 0 ? 2 * q.ID / Vov : 0, ro = P.lam > 0 ? 1 / (P.lam * q.ID) : Infinity, Rl = 1 / (1 / P.RD + 1 / ro);
      const Av = -gm * Rl / (1 + gm * P.RS);
      plot($('#cs-v'), { xr: [0, P.VDD], yr: [0, P.VDD * 1.05], xl: 'v<tspan font-size="9" dy="3">IN</tspan><tspan dy="-3"> (V)</tspan>', yl: 'v<tspan font-size="9" dy="3">O</tspan><tspan dy="-3"> (V)</tspan>', series: [{ pts: vtc, c: 'var(--metal)', w: 2.5 }, { pts: [[P.VGS - 0.25, q.VD - 0.25 * Av], [P.VGS + 0.25, q.VD + 0.25 * Av]], c: 'var(--poly)', w: 1.4, dash: '5 4', label: 'slope A<tspan font-size="9" dy="3">v</tspan>', at: 1 }], bands: [{ x0: P.VGS - P.Vp, x1: P.VGS + P.Vp, c: 'var(--gold)', o: .2 }], pts: [{ x: P.VGS, y: q.VD, label: 'bias' }], vl: [{ x: 0.5, label: 'V<tspan font-size="9" dy="3">t</tspan>' }] });
      const ts = lin(0, 2, 300), out = ts.map(t => csSolve(P.VGS + P.Vp * Math.sin(2 * Math.PI * t), P).VD), lnr = ts.map(t => q.VD + Av * P.Vp * Math.sin(2 * Math.PI * t));
      plot($('#cs-t'), { xr: [0, 2], yr: [0, P.VDD * 1.05], xl: 'time (periods)', yl: 'v<tspan font-size="9" dy="3">O</tspan><tspan dy="-3"> (V)</tspan>', series: [{ pts: ts.map((t, i) => [t, lnr[i]]), c: 'var(--mute)', w: 1.5, dash: '6 4', label: 'linear prediction', at: .1 }, { pts: ts.map((t, i) => [t, out[i]]), c: 'var(--poly)', w: 2.5, label: 'actual', at: .35 }], hl: [{ y: P.VDD, label: 'cutoff limit V<tspan font-size="9" dy="3">DD</tspan>' }, { y: Math.max(0, Vov + q.VS), label: 'triode edge' }] });
      const meas = (Math.max(...out) - Math.min(...out)) / (2 * P.Vp);
      readouts($('#ro'), [['Bias current I<sub>D</sub>', si(q.ID, 'A')], ['Overdrive V<sub>OV</sub>', si(Vov, 'V')], ['Bias drain voltage', si(q.VD, 'V')], ['Region at bias', sat ? 'saturation' : Vov <= 0 ? '<span class="bad">cutoff</span>' : '<span class="bad">triode</span>'], ['g<sub>m</sub>', si(gm, 'S')], ['r<sub>o</sub>', isFinite(ro) ? si(ro, 'Ω') : 'infinite'], ['Small-signal gain A<sub>v</sub>', num(Av, 3) + ' V/V'], ['Large-signal gain, peak-to-peak', num(-meas, 3) + ' V/V'], ['Room to swing up / down', `${si(P.VDD - q.VD, 'V')} / ${si(Math.max(0, q.VD - q.VS - Vov), 'V')}`]]);
    }
  },
  ex: R`
<p><b>Problem.</b> A common-source amplifier has $V_{DD} = 1.8$ V, $R_D = 10\ \text{k}\Omega$, $k_n'W/L = 2$ mA/V², $V_t = 0.5$ V and $V_{GS} = 0.75$ V. Ignoring λ, find $I_D$, $V_D$, $g_m$, the gain, and the largest symmetric output swing. Then estimate the gain with $\lambda = 0.1\ \text{V}^{-1}$.</p>
<ol class="steps">
<li>Bias: $V_{OV} = 0.25$ V, so $I_D = \tfrac12 \times 2\times10^{-3}\times0.25^2 = 62.5\ \mu\text{A}$ and $V_D = 1.8 - 0.625 = 1.175$ V. That's above $V_{OV}$, so the device is saturated.</li>
<li>Transconductance: $g_m = 2I_D/V_{OV} = 0.5$ mA/V. Gain: $A_v = -g_mR_D = -5$ V/V.</li>
<li>Swing: the output can rise by $1.8 - 1.175 = 0.625$ V before cutoff, and fall by $1.175 - 0.25 = 0.925$ V before triode. The largest symmetric swing is about 0.6 V peak, which needs an input of 0.12 V peak, too large for the small-signal model to stay accurate. Expect visible distortion.</li>
<li>With $\lambda = 0.1$: $r_o \approx 1/(0.1\times62.5\ \mu\text{A}) = 160\ \text{k}\Omega$, so $A_v = -0.5\ \text{mA/V} \times (10\ \text{k}\|160\ \text{k}) = -4.7$ V/V.</li>
</ol>
<p>Raise $V_{GS}$ to 0.8 V and the bias drops towards the triode edge: the gain rises slightly but the downward swing shrinks quickly.</p>`,
  quiz: [
    { q: 'A CS amplifier has $g_m = 2$ mA/V, $R_D = 5\\ \\text{k}\\Omega$ and $r_o = 50\\ \\text{k}\\Omega$. What is the gain?', o: ['−10 V/V', '−9.1 V/V', '−100 V/V', '+9.1 V/V'], a: 1, w: '$A_v = -g_m(R_D \\| r_o) = -2\\ \\text{mA/V} \\times 4.55\\ \\text{k}\\Omega = -9.1$.' },
    { q: 'Which configuration has a low input resistance of about $1/g_m$?', o: ['Common source', 'Common gate', 'Source follower', 'Common collector'], a: 1, w: 'The signal enters at the source, which looks like $1/g_m$.' },
    { q: 'Why bias the drain roughly midway between $V_{OV}$ and $V_{DD}$?', o: ['To maximise $g_m$', 'To get the largest symmetric output swing before cutoff or triode', 'To minimise power', 'It doesn\'t matter'], a: 1, w: 'The output clips at $V_{DD}$ on one side and near $V_{OV}$ on the other.' },
    { q: 'Adding $R_s$ with $g_m R_s = 4$ to a CS stage does what to its gain?', o: ['Multiplies it by 4', 'Divides it by 5', 'Leaves it unchanged', 'Makes it positive'], a: 1, w: '$A_v = -g_mR_D/(1 + g_mR_s)$, so the gain drops by a factor of 5.' },
    { q: 'What is the source follower mainly used for?', o: ['High voltage gain', 'Buffering: high input resistance and low output resistance', 'Inverting the signal', 'Setting the bias current'], a: 1, w: 'Its gain is just under 1, but it can drive a low-impedance load without loading the source.' }],
  beyond: R`
<p><b>Intrinsic gain.</b> Replace $R_D$ with an ideal current source and the gain becomes $-g_m r_o$, the most a single transistor can give. With $g_m = 2I_D/V_{OV}$ and $r_o = V_A/I_D$, it's $2V_A/V_{OV}$, independent of current. In modern short-channel processes $V_A$ is small and $g_mr_o$ may be only 10 to 30, which is why cascodes, which multiply output resistance by roughly another $g_mr_o$, are everywhere in IC design.</p>
<p><b>Active loads.</b> A resistor big enough for high gain wastes headroom: $R_D = 100\ \text{k}\Omega$ at 100 µA drops 10 V. A PMOS current source has a high small-signal resistance ($r_{op}$) but needs only about 0.2 V across it. The resulting stage has $A_v = -g_m(r_{on}\|r_{op})$, and its bias point must be set by feedback, since the drain voltage is otherwise undefined.</p>
<p><b>Why the BJT follower's output resistance includes the source.</b> In an emitter follower, the source resistance is seen through the base, where it's divided by $(\beta + 1)$. Even a high-impedance source can drive a low-impedance load through a follower, which is how BJT output stages drive speakers.</p>`
};

// ===================== Miller effect / frequency response =====================
function csHF(P, f) {
  const s = cx(0, 2 * Math.PI * f), RL = P.RL, gm = P.gm;
  const b1 = P.Rsig * (P.Cgs + P.Cgd * (1 + gm * RL)) + RL * (P.CL + P.Cgd);
  const b2 = P.Rsig * RL * (P.Cgs * P.Cgd + P.Cgs * P.CL + P.Cgd * P.CL);
  const num_ = cmul(cx(-gm * RL), cadd(cx(1), cmul(s, cx(-P.Cgd / gm))));
  const den = cadd(cadd(cx(1), cmul(s, cx(b1))), cmul(cmul(s, s), cx(b2)));
  return cdiv(num_, den);
}
L['miller'] = {
  t: 'High-frequency response of the common-source stage and the Miller effect',
  sum: 'A few tens of femtofarads between gate and drain can set the bandwidth of a whole amplifier. See why, and compare three ways of estimating the upper 3 dB frequency.',
  read: 'internal capacitive effects, the high-frequency response of the CS amplifier, the Miller effect and the method of open-circuit time constants',
  body: R`
<p>At high frequencies, the capacitances inside a transistor start to matter: $C_{gs}$ from gate to source and $C_{gd}$ from gate to drain (or $C_\pi$ and $C_\mu$ for a BJT). The device's own speed limit is its <em>transition frequency</em>, where the current gain falls to 1:</p>
$$f_T = \frac{g_m}{2\pi(C_{gs} + C_{gd})}$$
<h3>The Miller effect</h3>
<p>In a common-source stage, $C_{gd}$ connects the input to an output that swings $A = g_mR_L'$ times as far, in the opposite direction. The current through $C_{gd}$ is therefore $(1 + g_mR_L')$ times larger than it would be with the drain held still. Seen from the gate, $C_{gd}$ looks like a capacitance to ground of</p>
$$C_{in} = C_{gs} + C_{gd}(1 + g_m R_L')$$
<p>With a source resistance $R_{sig}$, this gives an input pole at $f_{P1} = 1/(2\pi R_{sig} C_{in})$ that often dominates the bandwidth. A 20 fF $C_{gd}$ in a stage with a gain of 20 behaves like 420 fF.</p>
<h3>The full second-order response</h3>
<p>Solving the small-signal circuit exactly, with load capacitance $C_L$, gives</p>
$$\frac{V_o}{V_{sig}} = \frac{-g_mR_L'\,(1 - sC_{gd}/g_m)}{1 + b_1 s + b_2 s^2}$$
$$b_1 = R_{sig}\left[C_{gs} + C_{gd}(1 + g_mR_L')\right] + R_L'(C_L + C_{gd})$$
$$b_2 = R_{sig}R_L'(C_{gs}C_{gd} + C_{gs}C_L + C_{gd}C_L)$$
<p>The numerator has a right-half-plane zero at $g_m/C_{gd}$, where the current fed forward through $C_{gd}$ cancels $g_mv_{gs}$. It's usually far above the poles.</p>
<h3>Open-circuit time constants</h3>
<p>If one pole dominates, $f_H \approx 1/(2\pi b_1)$. The coefficient $b_1$ is simply the sum, over every capacitor, of the capacitance times the resistance it sees with all other capacitors removed. This <em>method of open-circuit time constants</em> works for any circuit and tells you which capacitor limits the bandwidth.</p>`,
  sim: {
    intro: 'The solid curve is the exact two-pole response. The dashed curve keeps only the Miller input pole. Raise R<sub>sig</sub> and the input pole takes over; raise C<sub>L</sub> and the output pole does.',
    P: { gm: 2e-3, RL: 10e3, Rsig: 10e3, Cgs: 100e-15, Cgd: 20e-15, CL: 200e-15 },
    ctl: [
      { k: 'gm', l: 'Transconductance g<sub>m</sub>', min: 1e-4, max: 2e-2, log: 1, u: 'S' },
      { k: 'RL', l: 'Load resistance R<sub>L</sub>′', min: 1e3, max: 1e5, log: 1, u: 'Ω' },
      { k: 'Rsig', l: 'Source resistance R<sub>sig</sub>', min: 50, max: 1e5, log: 1, u: 'Ω' },
      { k: 'Cgs', l: 'C<sub>gs</sub>', min: 10e-15, max: 1e-12, log: 1, u: 'F' },
      { k: 'Cgd', l: 'C<sub>gd</sub>', min: 1e-15, max: 200e-15, log: 1, u: 'F' },
      { k: 'CL', l: 'Load capacitance C<sub>L</sub>', min: 10e-15, max: 5e-12, log: 1, u: 'F' }],
    html: `<div class="twin"><svg id="mi-m" height="300" role="img" aria-label="Gain magnitude"></svg><svg id="mi-p" height="300" role="img" aria-label="Phase"></svg></div>`,
    run(P) {
      const A = P.gm * P.RL, Cin = P.Cgs + P.Cgd * (1 + A), fin = 1 / (2 * Math.PI * P.Rsig * Cin), fout = 1 / (2 * Math.PI * P.RL * (P.CL + P.Cgd));
      const b1 = P.Rsig * Cin + P.RL * (P.CL + P.Cgd), foct = 1 / (2 * Math.PI * b1), fz = P.gm / (2 * Math.PI * P.Cgd);
      const fs = logs(1e5, 1e12, 360), H = fs.map(f => csHF(P, f));
      let f3 = NaN; fs.forEach((f, i) => { if (isNaN(f3) && cabs(H[i]) < A / Math.SQRT2) f3 = f; });
      let prev = carg(H[0]); if (prev > 0) prev -= 2 * Math.PI;
      const ph = H.map(h => { let a = carg(h); while (a - prev > Math.PI) a -= 2 * Math.PI; while (a - prev < -Math.PI) a += 2 * Math.PI; prev = a; return a * 180 / Math.PI; });
      plot($('#mi-m'), { xr: [1e5, 1e12], yr: [db(A) - 60, db(A) + 10], xlog: 1, xl: 'frequency (Hz)', yl: 'gain (dB)', series: [{ pts: fs.map((f, i) => [f, db(H[i])]), c: 'var(--metal)', w: 2.6, label: 'exact', at: .55 }, { pts: fs.map(f => [f, db(A / Math.hypot(1, f / fin))]), c: 'var(--poly)', w: 1.5, dash: '6 4', label: 'Miller input pole only', at: .75 }], vl: [{ x: f3, label: 'f<tspan font-size="9" dy="3">H</tspan>' }] });
      plot($('#mi-p'), { xr: [1e5, 1e12], yr: [-460, -150], xlog: 1, xl: 'frequency (Hz)', yl: 'phase (degrees)', yf: v => String(v), series: [{ pts: fs.map((f, i) => [f, ph[i]]), c: 'var(--diff)', w: 2.4, label: 'starts at −180°: the stage inverts', at: .08 }] });
      readouts($('#ro'), [['Midband gain', `${num(-A, 3)} V/V (${num(db(A), 3)} dB)`], ['Miller input capacitance', si(Cin, 'F')], ['Input pole (Miller)', si(fin, 'Hz')], ['Output pole', si(fout, 'Hz')], ['Open-circuit time-constant estimate', si(foct, 'Hz')], ['Exact −3 dB frequency', si(f3, 'Hz')], ['Right-half-plane zero', si(fz, 'Hz')], ['Device f<sub>T</sub>', si(P.gm / (2 * Math.PI * (P.Cgs + P.Cgd)), 'Hz')]]);
    }
  },
  ex: R`
<p><b>Problem.</b> A CS stage has $g_m = 2$ mA/V, $R_L' = 10\ \text{k}\Omega$, $C_{gs} = 100$ fF, $C_{gd} = 20$ fF and $C_L = 200$ fF, driven from $R_{sig} = 10\ \text{k}\Omega$. Estimate $f_H$ with the Miller approximation and with open-circuit time constants.</p>
<ol class="steps">
<li>Midband gain: $g_mR_L' = 20$ V/V (26 dB), inverting.</li>
<li>Miller capacitance: $C_{in} = 100 + 20\times21 = 520$ fF. Input time constant: $10\ \text{k}\Omega \times 520\ \text{fF} = 5.2$ ns, so $f_{P1} = 30.6$ MHz.</li>
<li>Output time constant: $R_L'(C_L + C_{gd}) = 10\ \text{k}\Omega \times 220\ \text{fF} = 2.2$ ns, an output pole at 72 MHz.</li>
<li>Open-circuit time constants: $b_1 = 5.2 + 2.2 = 7.4$ ns, so $f_H \approx 1/(2\pi\times7.4\ \text{ns}) = 21.5$ MHz. The Miller-only estimate was 40% too optimistic, because the output pole is not far enough away to ignore.</li>
<li>The zero: $g_m/(2\pi C_{gd}) = 15.9$ GHz, far out of the way.</li>
</ol>`,
  quiz: [
    { q: 'A CS stage has a gain of −30 and $C_{gd} = 10$ fF. What capacitance does $C_{gd}$ add at the input?', o: ['10 fF', '300 fF', '310 fF', '30 fF'], a: 2, w: 'The Miller multiplier is $(1 + 30) = 31$, so 310 fF.' },
    { q: 'Which configuration avoids the Miller effect on its input?', o: ['Common source', 'Common gate', 'Common emitter', 'None'], a: 1, w: 'In the common-gate stage no capacitor connects input to output, so nothing is multiplied. That\'s why the cascode, a CS stage driving a CG stage, has wide bandwidth.' },
    { q: 'What does the method of open-circuit time constants add up?', o: ['All the gains', 'Each capacitance times the resistance it sees with the other capacitors open', 'All the pole frequencies', 'The capacitances only'], a: 1, w: 'The sum of those time constants is $b_1$, and $f_H \\approx 1/(2\\pi b_1)$.' },
    { q: 'Doubling $R_{sig}$ in a stage dominated by its Miller input pole does what to $f_H$?', o: ['Doubles it', 'Roughly halves it', 'Leaves it unchanged', 'Quadruples it'], a: 1, w: 'The input pole is $1/(2\\pi R_{sig}C_{in})$.' },
    { q: 'Where is the zero of the CS stage?', o: ['In the left half-plane at $g_m/C_{gs}$', 'In the right half-plane at $g_m/C_{gd}$', 'At DC', 'There is no zero'], a: 1, w: 'Above $g_m/C_{gd}$, current fed forward through $C_{gd}$ exceeds $g_mv_{gs}$ and the phase keeps falling while the gain flattens.' }],
  beyond: R`
<p><b>Pole splitting.</b> Make $C_{gd}$ deliberately large and something useful happens: the input pole moves down, the output pole moves up, and the two separate. The two-stage op amp uses exactly this with a compensation capacitor $C_c$, turning a stage that would oscillate under feedback into one with a single dominant pole. That's the next lesson.</p>
<p><b>Short-circuit time constants.</b> The low-frequency corner of an amplifier with coupling and bypass capacitors comes from the dual method: each capacitor with the resistance it sees while all others are shorted, summed as reciprocals: $\omega_L \approx \sum 1/(C_iR_{is})$.</p>
<p><b>$f_T$ in modern processes.</b> Because $C_{gs} \propto WLC_{ox}$ and $g_m \propto (W/L)V_{OV}$, $f_T \approx \frac{3\mu_n V_{OV}}{4\pi L^2}$ for long channels. Short-channel transistors reach $f_T$ of several hundred gigahertz, which is why CMOS now builds 5G and radar front ends.</p>`
};

// ===================== Two-stage CMOS op amp =====================
function twoStage(P) {
  const gm1 = P.I / P.Vov1, I6 = P.I * P.k6, gm6 = 2 * I6 / 0.2;
  const R1 = 1 / (P.lam * P.I / 2) / 2, R2 = 1 / (P.lam * I6) / 2, A1 = gm1 * R1, A2 = gm6 * R2, A0 = A1 * A2;
  const C1 = 50e-15, C2 = P.CL, Cc = P.Cc;
  const p1 = 1 / (R1 * gm6 * R2 * Cc), p2 = gm6 * Cc / (C1 * C2 + Cc * (C1 + C2)), z = P.null ? Infinity : gm6 / Cc;
  const A = f => { const s = cx(0, 2 * Math.PI * f); const n = isFinite(z) ? cadd(cx(1), cmul(s, cx(-1 / z))) : cx(1); return cdiv(cmul(cx(A0), n), cmul(cadd(cx(1), cmul(s, cx(1 / p1))), cadd(cx(1), cmul(s, cx(1 / p2))))); };
  let lo = 1, hi = 1e11; for (let i = 0; i < 80; i++) { const m = Math.sqrt(lo * hi); if (cabs(A(m)) > 1) lo = m; else hi = m; }
  const fu = Math.sqrt(lo * hi); let ph = carg(A(fu)) * 180 / Math.PI; if (ph > 0) ph -= 360;
  return { gm1, gm6, I6, R1, R2, A1, A2, A0, p1, p2, z, A, fu, pm: 180 + ph, ft: gm1 / (2 * Math.PI * Cc), SR: Math.min(P.I / Cc, I6 / (P.CL + Cc)) };
}
L['two-stage'] = {
  t: 'Inside the op amp: the two-stage CMOS amplifier and Miller compensation',
  sum: 'Build an op amp\'s gain, bandwidth, slew rate and stability from transistor parameters. Adjust the compensation capacitor and watch pole splitting set the phase margin.',
  read: 'the two-stage CMOS op-amp configuration, frequency compensation and slew rate',
  body: R`
<p>Most CMOS op amps have the same skeleton. A differential pair M1–M2 with tail current $I$ feeds a current-mirror load M3–M4, converting the differential input to a single-ended signal. A common-source stage M6, with current-source load M7, adds a second gain stage. A capacitor $C_c$ connects M6's gate to its drain.</p>
<h3>Gain</h3>
<p>Each stage is a transconductance driving the parallel output resistances at its node:</p>
$$A_1 = g_{m1}(r_{o2}\|r_{o4}), \qquad A_2 = g_{m6}(r_{o6}\|r_{o7}), \qquad A_0 = A_1 A_2$$
<p>With intrinsic gains of 30 to 100 per stage, $A_0$ is typically $10^3$ to $10^4$.</p>
<h3>Miller compensation and pole splitting</h3>
<p>Without $C_c$, the two high-resistance nodes each make a pole at a similar, low frequency. Under unity feedback the phase would reach −180° while the gain is still above 1, and the amplifier would oscillate. $C_c$, multiplied by the Miller effect of the second stage, creates a dominant pole at the first stage's output and, through feedback around M6, pushes the output pole outwards:</p>
$$f_{P1} \approx \frac{1}{2\pi R_1 g_{m6} R_2 C_c}, \qquad f_{P2} \approx \frac{g_{m6}}{2\pi C_2}, \qquad f_t = \frac{g_{m1}}{2\pi C_c}$$
<p>where $C_2$ is the total capacitance at the output, mostly the load. $C_c$ also creates a right-half-plane zero at $g_{m6}/(2\pi C_c)$, which adds phase lag.</p>
<h3>Phase margin</h3>
<p>Under unity-gain feedback, the loop crosses 0 dB near $f_t$, and</p>
$$\text{PM} \approx 90^\circ - \tan^{-1}\frac{f_t}{f_{P2}} - \tan^{-1}\frac{f_t}{f_Z}$$
<p>A common design rule is $g_{m6} \ge 10\,g_{m1}$ to push the zero beyond $10f_t$, then $f_{P2} \ge 2.2f_t$ for about 60°. A resistor $R_z = 1/g_{m6}$ in series with $C_c$ removes the zero altogether.</p>
<h3>Slew rate</h3>
<p>During a large step the input pair switches fully, and all of $I$ charges $C_c$: $SR = I/C_c$. The output stage can limit it too, at $I_6/(C_L + C_c)$.</p>`,
  sim: {
    intro: 'All transistors use λ from the slider. M6 runs at an overdrive of 0.2 V, so g<sub>m6</sub> = 2I<sub>6</sub>/0.2. The Bode plot is the open-loop gain, which is also the loop gain of a unity-gain follower.',
    P: { I: 40e-6, Vov1: 0.2, k6: 4, Cc: 2e-12, CL: 5e-12, lam: 0.1, null: false },
    ctl: [
      { k: 'I', l: 'Tail current I', min: 5e-6, max: 200e-6, log: 1, u: 'A' },
      { k: 'Vov1', l: 'Input-pair overdrive V<sub>OV1</sub>', min: 0.08, max: 0.4, step: .01, u: 'V' },
      { k: 'k6', l: 'Second-stage current I<sub>6</sub>/I', min: 1, max: 12, step: .5, f: x => num(x, 3) + '×' },
      { k: 'Cc', l: 'Compensation capacitor C<sub>c</sub>', min: 0.1e-12, max: 10e-12, log: 1, u: 'F' },
      { k: 'CL', l: 'Load capacitance C<sub>L</sub>', min: 0.5e-12, max: 30e-12, log: 1, u: 'F' },
      { k: 'lam', l: 'λ (all devices)', min: 0.02, max: 0.2, step: .005, f: x => num(x, 3) + ' V⁻¹' },
      { k: 'null', l: 'Add nulling resistor R<sub>z</sub> = 1/g<sub>m6</sub>', check: 1 }],
    html: `<div class="xsbox light"><svg id="ts-s" viewBox="0 0 640 250" role="img" aria-label="Two-stage op-amp schematic"></svg></div><div class="twin"><svg id="ts-m" height="290" role="img" aria-label="Open-loop gain"></svg><svg id="ts-p" height="290" role="img" aria-label="Open-loop phase"></svg></div>`,
    mount() {
      const k = 'stroke="var(--ink)" fill="none"';
      const mos = (cx, cy, s, pm, lab) => { const gb = cx - 7 * s, gl = cx - 30 * s, st = cx + 12 * s;
        return `<g ${k} stroke-width="1.6"><line x1="${cx}" y1="${cy - 18}" x2="${cx}" y2="${cy + 18}" stroke-width="2.6"/><line x1="${gb}" y1="${cy - 14}" x2="${gb}" y2="${cy + 14}" stroke-width="2.2"/>
        ${pm ? `<circle cx="${gb - 4 * s}" cy="${cy}" r="4"/><line x1="${gb - 8 * s}" y1="${cy}" x2="${gl}" y2="${cy}"/>` : `<line x1="${gb}" y1="${cy}" x2="${gl}" y2="${cy}"/>`}
        <path d="M${cx} ${cy - 12}H${st}V${cy - 30}M${cx} ${cy + 12}H${st}V${cy + 30}"/></g><text x="${st + 6 * s}" y="${cy + 4}" font-size="12" fill="var(--mute)" text-anchor="${s > 0 ? 'start' : 'end'}" font-family="Inter,sans-serif">${lab}</text>`; };
      const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="var(--ink)"/>`;
      $('#ts-s').innerHTML = `<g ${k} stroke-width="1.6">
      <line x1="70" y1="20" x2="610" y2="20" stroke-width="2"/><line x1="70" y1="244" x2="610" y2="244" stroke-width="2"/>
      <path d="M148 40V20M312 40V20M472 40V20"/>
      <path d="M190 70H270M230 70V118H148"/><path d="M148 100V135M312 100V135"/>
      <path d="M148 195V205H312V195M230 205V210M230 230V244"/>
      <path d="M312 118H420M420 140V70H430"/><path d="M420 140H436M446 140H472"/>
      <path d="M472 100V155M472 215V244M472 140H600"/></g>
      <g stroke="var(--poly)" stroke-width="3"><line x1="436" y1="128" x2="436" y2="152"/><line x1="446" y1="128" x2="446" y2="152"/></g>
      ${mos(160, 70, -1, 1, 'M3')}${mos(300, 70, 1, 1, 'M4')}${mos(136, 165, 1, 0, 'M1')}${mos(324, 165, -1, 0, 'M2')}${mos(460, 70, 1, 1, 'M6')}${mos(460, 185, 1, 0, 'M7')}
      <circle cx="230" cy="220" r="10" fill="none" stroke="var(--ink)" stroke-width="1.6"/><path d="M230 214V226M226 222L230 226L234 222" stroke="var(--ink)" fill="none" stroke-width="1.4"/>
      ${dot(230, 118)}${dot(148, 118)}${dot(312, 118)}${dot(420, 118)}${dot(472, 140)}${dot(230, 205)}
      <g font-family="Inter,sans-serif" font-size="12.5" fill="var(--ink)">
      <text x="74" y="14">V<tspan font-size="9" dy="3">DD</tspan></text><text x="74" y="238">V<tspan font-size="9" dy="3">SS</tspan></text>
      <text x="102" y="169" text-anchor="end">v<tspan font-size="9" dy="3">+</tspan></text><text x="358" y="169">v<tspan font-size="9" dy="3">−</tspan></text>
      <text x="246" y="224">I (tail)</text><text x="441" y="170" fill="var(--poly)" text-anchor="middle">C<tspan font-size="9" dy="3">c</tspan></text>
      <text x="604" y="144">v<tspan font-size="9" dy="3">O</tspan></text><text x="366" y="112" fill="var(--mute)" text-anchor="middle" font-size="11.5">node X</text>
      <text x="426" y="189" text-anchor="end" font-size="11.5" fill="var(--mute)">bias</text>
      <text x="230" y="62" text-anchor="middle" font-size="11.5" fill="var(--mute)">mirror</text></g>`;
    },
    run(P) {
      const m = twoStage(P), fs = logs(1, 1e10, 400), H = fs.map(m.A);
      let prev = 0; const ph = H.map(h => { let a = carg(h) * 180 / Math.PI; while (a - prev > 180) a -= 360; while (a - prev < -180) a += 360; prev = a; return a; });
      plot($('#ts-m'), { xr: [1, 1e10], yr: [-40, Math.max(100, db(m.A0) + 10)], xlog: 1, zero: 1, xl: 'frequency (Hz)', yl: 'gain (dB)', series: [{ pts: fs.map((f, i) => [f, db(cabs(H[i]))]), c: 'var(--metal)', w: 2.6 }], vl: [{ x: m.p1 / (2 * Math.PI), label: 'f<tspan font-size="9" dy="3">P1</tspan>' }, { x: m.fu, c: 'var(--poly)', label: 'f<tspan font-size="9" dy="3">u</tspan>' }, { x: m.p2 / (2 * Math.PI), c: 'var(--gold)', label: 'f<tspan font-size="9" dy="3">P2</tspan>' }] });
      plot($('#ts-p'), { xr: [1, 1e10], yr: [-270, 0], xlog: 1, xl: 'frequency (Hz)', yl: 'phase (degrees)', yf: v => String(v), series: [{ pts: fs.map((f, i) => [f, ph[i]]), c: 'var(--diff)', w: 2.6 }], hl: [{ y: -180, label: '−180°', c: 'var(--poly)' }], vl: [{ x: m.fu, c: 'var(--poly)', label: `PM ${num(m.pm, 3)}°` }] });
      readouts($('#ro'), [['g<sub>m1</sub>, g<sub>m6</sub>', `${si(m.gm1, 'S')}, ${si(m.gm6, 'S')}`], ['Stage gains A<sub>1</sub>, A<sub>2</sub>', `${num(m.A1, 3)}, ${num(m.A2, 3)} V/V`], ['DC gain A<sub>0</sub>', `${si(m.A0, 'V/V')} (${num(db(m.A0), 3)} dB)`], ['Dominant pole', si(m.p1 / (2 * Math.PI), 'Hz')], ['Unity-gain frequency', si(m.fu, 'Hz') + ` (estimate g<sub>m1</sub>/2πC<sub>c</sub> = ${si(m.ft, 'Hz')})`], ['Second pole', si(m.p2 / (2 * Math.PI), 'Hz')], ['RHP zero', isFinite(m.z) ? si(m.z / (2 * Math.PI), 'Hz') : 'removed by R<sub>z</sub>'], ['Phase margin', `${num(m.pm, 3)}° ` + (m.pm < 45 ? '<span class="bad">too low</span>' : m.pm < 60 ? '<span class="warn">marginal</span>' : '<span class="good">good</span>')], ['Slew rate', num(m.SR / 1e6, 3) + ' V/µs'], ['Power from a 1.8 V supply', si(1.8 * (P.I + m.I6), 'W')]]);
    }
  },
  ex: R`
<p><b>Problem.</b> A two-stage op amp has $I = 40\ \mu\text{A}$, $V_{OV1} = 0.2$ V, $I_6 = 160\ \mu\text{A}$ with $V_{OV6} = 0.2$ V, $\lambda = 0.1\ \text{V}^{-1}$ for all devices, $C_L = 5$ pF and $C_c = 2$ pF. Find $A_0$, $f_t$, the second pole, the zero, the phase margin and the slew rate.</p>
<ol class="steps">
<li>Input stage: each input device carries 20 µA, so $g_{m1} = 2(20\ \mu\text{A})/0.2 = 0.2$ mA/V. $r_{o2} = r_{o4} = 1/(0.1\times20\ \mu\text{A}) = 500\ \text{k}\Omega$, so $R_1 = 250\ \text{k}\Omega$ and $A_1 = 50$.</li>
<li>Second stage: $g_{m6} = 2\times160/0.2 = 1.6$ mA/V, $r_{o6} = r_{o7} = 62.5\ \text{k}\Omega$, $R_2 = 31.3\ \text{k}\Omega$, $A_2 = 50$. So $A_0 = 2500$ (68 dB).</li>
<li>Unity-gain frequency: $f_t = g_{m1}/(2\pi C_c) = 0.2\times10^{-3}/(2\pi\times2\times10^{-12}) = 15.9$ MHz.</li>
<li>Second pole: $f_{P2} \approx g_{m6}/(2\pi C_L) = 50.9$ MHz. Zero: $g_{m6}/(2\pi C_c) = 127$ MHz.</li>
<li>Phase margin: $90 - \tan^{-1}(15.9/50.9) - \tan^{-1}(15.9/127) = 90 - 17.3 - 7.1 \approx 66^\circ$.</li>
<li>Slew rate: $I/C_c = 40\ \mu\text{A}/2\ \text{pF} = 20$ V/µs. The output stage allows $160\ \mu\text{A}/7\ \text{pF} = 23$ V/µs, so the input stage limits it.</li>
</ol>
<p>Halve $C_c$ to 1 pF in the simulator: $f_t$ doubles to about 32 MHz, but the phase margin falls to about 50°.</p>`,
  quiz: [
    { q: 'Doubling $C_c$ does what to the unity-gain frequency?', o: ['Doubles it', 'Halves it', 'Leaves it unchanged', 'Quadruples it'], a: 1, w: '$f_t = g_{m1}/(2\\pi C_c)$.' },
    { q: 'Why is $g_{m6}$ usually made much larger than $g_{m1}$?', o: ['To raise the DC gain only', 'To push the second pole and the RHP zero well above $f_t$', 'To reduce power', 'To set the input offset'], a: 1, w: 'Both $f_{P2} \\approx g_{m6}/2\\pi C_L$ and $f_Z = g_{m6}/2\\pi C_c$ scale with $g_{m6}$.' },
    { q: 'What sets the slew rate of a two-stage op amp, usually?', o: ['$I/C_c$, the tail current charging the compensation capacitor', 'The supply voltage', 'The DC gain', 'The load resistance'], a: 0, w: 'In a large step the input pair steers all of $I$ into $C_c$.' },
    { q: 'What does a nulling resistor $R_z = 1/g_{m6}$ in series with $C_c$ do?', o: ['Raises the DC gain', 'Removes the right-half-plane zero', 'Halves the slew rate', 'Moves the dominant pole up'], a: 1, w: 'It cancels the feedforward current through $C_c$ that creates the zero.' },
    { q: 'A larger load capacitance $C_L$ does what to the phase margin?', o: ['Improves it', 'Reduces it, because the second pole moves down', 'Nothing', 'Makes it exactly 90°'], a: 1, w: '$f_{P2} \\approx g_{m6}/(2\\pi C_L)$ falls towards $f_t$.' }],
  beyond: R`
<p><b>Why not one high-gain stage?</b> A telescopic or folded cascode op amp gets $10^3$–$10^4$ of gain from one stage with only one high-impedance node, so it's naturally stable and fast. The price is output swing: stacked cascode devices each eat an overdrive of headroom. At low supply voltages, the two-stage design wins because its output can swing nearly rail to rail.</p>
<p><b>The systematic offset trap.</b> For the op amp to have zero offset by design, the second stage's current must match what the mirror load sets: $(W/L)_6/(W/L)_4 = 2(W/L)_7/(W/L)_5$. Get the ratio wrong and the first stage's output must shift to fix it, which appears as an input offset of several millivolts.</p>
<p><b>Beyond Miller.</b> Low-power or high-load designs use indirect compensation, feeding $C_c$ back through a cascode node so the current through it doesn't create a zero. For loads of nanofarads, such as a regulator's output, the dominant pole is placed at the output instead and the inner poles pushed far out.</p>`
};

// ======================================================================== l-devices.js
// ---------- silicon models ----------
const EgSi = T => 1.17 - 4.73e-4 * T * T / (T + 636);                        // Varshni fit, eV
const niSi = T => 1e10 * (T / 300) ** 1.5 * Math.exp(EgSi(300) / (2 * VTH(300)) - EgSi(T) / (2 * VTH(T))); // scaled to 1e10 at 300 K
function carriers(ND, NA, T) {
  const ni = niSi(T), N = ND - NA; let n, p;
  if (N >= 0) { n = N / 2 + Math.sqrt(N * N / 4 + ni * ni); p = ni * ni / n; }
  else { p = -N / 2 + Math.sqrt(N * N / 4 + ni * ni); n = ni * ni / p; }
  return { ni, n, p, EF: VTH(T) * Math.log(n / ni), Eg: EgSi(T) };
}
const muN = Nt => 68.5 + 1345.5 / (1 + (Nt / 9.2e16) ** 0.711);
const muP = Nt => 44.9 + 425.6 / (1 + (Nt / 2.23e17) ** 0.719);
const svgSci = x => { const e = Math.floor(Math.log10(x)), m = x / 10 ** e; return `${m.toFixed(1)} × 10<tspan dy="-6" font-size="9">${e}</tspan><tspan dy="6">`; };
const dop = x => x <= 1.02e10 ? 'none' : sci(x) + ' cm<sup>−3</sup>';

// ===================== Carriers and doping =====================
L['carriers'] = {
  t: 'Carriers, energy bands and doping',
  sum: 'Why pure silicon barely conducts, how a few parts per million of phosphorus or boron change that by a factor of a million, and where the Fermi level sits.',
  read: 'intrinsic semiconductors, doped semiconductors, and current flow by drift and diffusion',
  body: R`
<p>In a silicon crystal each atom shares its four valence electrons with four neighbours. At 0 K every electron is locked in a bond. Freeing one costs the <em>bandgap energy</em> $E_g \approx 1.12$ eV at room temperature, and the freed electron leaves behind a <em>hole</em>, a missing bond that behaves like a positive carrier.</p>
<h3>Intrinsic silicon</h3>
<p>Thermal energy breaks a few bonds, creating equal numbers of electrons and holes, $n = p = n_i$. The intrinsic concentration depends steeply on temperature:</p>
$$n_i = B\,T^{3/2} e^{-E_g/2kT}$$
<p>At 300 K, $n_i \approx 1.0\times10^{10}\ \text{cm}^{-3}$, against about $5\times10^{22}$ silicon atoms per cm³. That's why intrinsic silicon is a poor conductor.</p>
<h3>Doping</h3>
<p>Replace a few silicon atoms with phosphorus, which has five valence electrons, and each donor gives up an electron to the crystal. Boron, with three, accepts one and creates a hole. With donor concentration $N_D \gg n_i$ the material is <em>n-type</em>: $n \approx N_D$, and holes become minority carriers. The two populations are tied together by the <em>mass-action law</em>:</p>
$$n\,p = n_i^2$$
<p>So doping with $N_D = 10^{16}\ \text{cm}^{-3}$ doesn't just add electrons: it suppresses holes to $p = n_i^2/N_D = 10^4\ \text{cm}^{-3}$. When both dopants are present, they <em>compensate</em> each other and only the difference $N_D - N_A$ counts.</p>
<h3>The Fermi level</h3>
<p>The Fermi level $E_F$ marks where the probability of a state being occupied is one half. In intrinsic silicon it sits near the middle of the gap, at $E_i$. Doping moves it towards the band holding the majority carriers:</p>
$$E_F - E_i = kT\ln\frac{n}{n_i}$$
<h3>Drift and conductivity</h3>
<p>Under an electric field, carriers drift at a velocity $v = \mu E$. The mobility $\mu$ falls as doping rises, because ionized dopant atoms scatter carriers. Conductivity adds both carrier types:</p>
$$\sigma = q(n\mu_n + p\mu_p), \qquad \rho = 1/\sigma$$
<p>Carriers also move by <em>diffusion</em>, from high to low concentration. The Einstein relation links the two mechanisms: $D/\mu = V_T = kT/q$.</p>`,
  sim: {
    intro: 'Set the doping and the temperature. The band diagram shows where the Fermi level sits; the plot shows how heating the crystal eventually swamps the doping with intrinsic carriers.',
    P: { ND: 1e16, NA: 1.02e10, T: 300 },
    ctl: [
      { k: 'ND', l: 'Donors N<sub>D</sub> (phosphorus)', min: 1e10, max: 1e19, log: 1, f: dop },
      { k: 'NA', l: 'Acceptors N<sub>A</sub> (boron)', min: 1e10, max: 1e19, log: 1, f: dop },
      { k: 'T', l: 'Temperature', min: 200, max: 700, step: 5, f: x => `${x.toFixed(0)} K (${(x - 273.15).toFixed(0)} °C)` }],
    html: `<div class="twin"><svg id="cd-b" viewBox="0 0 520 300" role="img" aria-label="Energy-band diagram"></svg><svg id="cd-t" height="300" role="img" aria-label="Electron and hole concentration against temperature"></svg></div>`,
    run(P) {
      const r = carriers(P.ND, P.NA, P.T), yc = 70, yv = 230, ym = (yc + yv) / 2, Y = E => ym - E / r.Eg * (yv - yc);
      const yF = clamp(Y(r.EF), yc - 12, yv + 12);
      const dots = (cnt, y0, dir, fill, holl) => Array.from({ length: cnt }, (_, i) => `<circle cx="${60 + (i * 37) % 330}" cy="${y0 + dir * (10 + (i * 13) % 34)}" r="5" ${holl ? `fill="none" stroke="${fill}" stroke-width="2"` : `fill="${fill}"`}/>`).join('');
      const ne = Math.round(clamp((Math.log10(r.n) - 2) * 1.4, 0, 22)), nh = Math.round(clamp((Math.log10(r.p) - 2) * 1.4, 0, 22));
      $('#cd-b').innerHTML = `
        <rect x="40" y="10" width="360" height="${yc - 10}" fill="var(--metal)" opacity=".07"/><rect x="40" y="${yv}" width="360" height="${300 - yv - 10}" fill="var(--poly)" opacity=".07"/>
        ${dots(ne, yc, -1, 'var(--metal)')}${dots(nh, yv, 1, 'var(--poly)', 1)}
        <line x1="40" x2="400" y1="${yc}" y2="${yc}" stroke="var(--ink)" stroke-width="2.5"/><line x1="40" x2="400" y1="${yv}" y2="${yv}" stroke="var(--ink)" stroke-width="2.5"/>
        <line x1="40" x2="400" y1="${ym}" y2="${ym}" stroke="var(--mute)" stroke-dasharray="5 5"/>
        <line x1="40" x2="400" y1="${yF}" y2="${yF}" stroke="var(--gold)" stroke-width="2.5"/>
        <g font-family="Inter,sans-serif" font-size="13" fill="var(--ink)">
        <text x="408" y="${yc + 4}">E<tspan font-size="10" dy="3">C</tspan></text><text x="408" y="${yv + 4}">E<tspan font-size="10" dy="3">V</tspan></text>
        <text x="408" y="${ym + 4}" fill="var(--mute)">E<tspan font-size="10" dy="3">i</tspan></text>
        <text x="408" y="${yF + (Math.abs(yF - ym) < 14 ? -8 : 4)}" fill="var(--gold)" font-weight="600">E<tspan font-size="10" dy="3">F</tspan><tspan dy="-3"> ${r.EF >= 0 ? '+' : '−'}${Math.abs(r.EF).toFixed(3)} eV</tspan></text>
        <text x="40" y="26" fill="var(--metal)">electrons ${svgSci(r.n)} cm⁻³</tspan></text>
        <text x="40" y="292" fill="var(--poly)">holes ${svgSci(r.p)} cm⁻³</tspan></text>
        <text x="220" y="${ym - 8}" text-anchor="middle" fill="var(--mute)" font-size="12">bandgap ${r.Eg.toFixed(3)} eV</text></g>`;
      const Ts = lin(200, 700, 120), cs = Ts.map(t => carriers(P.ND, P.NA, t));
      plot($('#cd-t'), { xr: [200, 700], yr: [1e2, 1e20], ylog: 1, xl: 'temperature (K)', yl: 'concentration (cm⁻³)', series: [{ pts: Ts.map((t, i) => [t, cs[i].n]), c: 'var(--metal)', w: 2.5, label: 'n', at: .9 }, { pts: Ts.map((t, i) => [t, cs[i].p]), c: 'var(--poly)', w: 2.5, label: 'p', at: .9 }, { pts: Ts.map((t, i) => [t, cs[i].ni]), c: 'var(--mute)', w: 1.4, dash: '5 5', label: 'n<tspan font-size="9" dy="3">i</tspan>', at: .15 }], vl: [{ x: P.T, label: `${P.T.toFixed(0)} K` }] });
      const Nt = P.ND + P.NA, mn = muN(Nt), mp = muP(Nt), rho = 1 / (Q * (r.n * mn + r.p * mp));
      const type = r.n > 10 * r.p ? 'n-type' : r.p > 10 * r.n ? 'p-type' : 'close to intrinsic';
      readouts($('#ro'), [['n<sub>i</sub>', sci(r.ni) + ' cm<sup>−3</sup>'], ['Electrons n', sci(r.n) + ' cm<sup>−3</sup>'], ['Holes p', sci(r.p) + ' cm<sup>−3</sup>'], ['Type', type], ['E<sub>F</sub> − E<sub>i</sub>', `${r.EF.toFixed(3)} eV`], ['Mobility μ<sub>n</sub>, μ<sub>p</sub>', `${mn.toFixed(0)}, ${mp.toFixed(0)} cm²/V·s`], ['Resistivity ρ', si(rho, 'Ω·cm')], ['Model notes', 'Full ionization assumed; mobility uses room-temperature fits; n<sub>i</sub> is scaled to 1.0 × 10<sup>10</sup> cm<sup>−3</sup> at 300 K.', 'wide']]);
    }
  },
  ex: R`
<p><b>Problem.</b> Silicon at 300 K is doped with $N_D = 10^{16}\ \text{cm}^{-3}$. Find $n$, $p$, the Fermi level relative to $E_i$, and the resistivity, using $\mu_n = 1180\ \text{cm}^2/\text{V}\cdot\text{s}$ at this doping. Then add $N_A = 4\times10^{15}\ \text{cm}^{-3}$.</p>
<ol class="steps">
<li>Majority carriers: $N_D \gg n_i$, so $n \approx N_D = 10^{16}\ \text{cm}^{-3}$.</li>
<li>Minority carriers: $p = n_i^2/n = 10^{20}/10^{16} = 10^4\ \text{cm}^{-3}$.</li>
<li>Fermi level: $E_F - E_i = 0.0259 \ln(10^{16}/10^{10}) = 0.0259 \times 13.8 = 0.357$ eV above midgap.</li>
<li>Resistivity: $\rho \approx 1/(q n \mu_n) = 1/(1.602\times10^{-19} \times 10^{16} \times 1180) = 0.53\ \Omega\cdot\text{cm}$. The holes add nothing measurable.</li>
<li>Compensation: $n \approx N_D - N_A = 6\times10^{15}\ \text{cm}^{-3}$, $p = 1.7\times10^4\ \text{cm}^{-3}$. The resistivity rises by more than $10/6$, because mobility depends on the <em>total</em> dopant count, which went up.</li>
</ol>`,
  quiz: [
    { q: 'n-type silicon has $N_D = 10^{17}\\ \\text{cm}^{-3}$ at 300 K. What is the hole concentration?', o: ['$10^{17}\\ \\text{cm}^{-3}$', '$10^{3}\\ \\text{cm}^{-3}$', '$10^{10}\\ \\text{cm}^{-3}$', '$10^{7}\\ \\text{cm}^{-3}$'], a: 1, w: '$p = n_i^2/N_D = 10^{20}/10^{17} = 10^3\\ \\text{cm}^{-3}$.' },
    { q: 'Why does doped silicon become intrinsic again when it gets hot enough?', o: ['The dopant atoms evaporate', '$n_i$ grows exponentially with temperature until it exceeds the doping', 'Mobility goes to zero', 'The bandgap gets wider'], a: 1, w: 'Once $n_i > |N_D - N_A|$, thermally generated pairs outnumber the dopant carriers. Raise the temperature in the simulator to see it.' },
    { q: 'Doping rises from $10^{16}$ to $10^{18}\\ \\text{cm}^{-3}$. Which way does electron mobility go?', o: ['Up', 'Down', 'It stays the same', 'It becomes negative'], a: 1, w: 'More ionized dopants means more scattering, so mobility falls.' },
    { q: 'Where does the Fermi level sit in heavily doped p-type silicon?', o: ['Near the conduction band', 'At midgap', 'Near the valence band', 'Above the conduction band'], a: 2, w: 'The Fermi level moves towards the band holding the majority carriers; for p-type that is the valence band.' },
    { q: 'What does the Einstein relation $D/\\mu = V_T$ connect?', o: ['Doping and bandgap', 'Diffusion and drift', 'Electrons and holes', 'Temperature and mobility'], a: 1, w: 'It ties a carrier\'s diffusion constant to its mobility, so one measurement gives the other.' }],
  beyond: R`
<p><b>When the simple formulas fail.</b> The relation $n = n_i e^{(E_F - E_i)/kT}$ assumes Boltzmann statistics. Above about $10^{19}\ \text{cm}^{-3}$ the Fermi level approaches or enters a band and the material becomes <em>degenerate</em>: the full Fermi–Dirac integral is needed, and heavy doping also narrows the bandgap slightly. Transistor source and drain regions and polysilicon gates are degenerate.</p>
<p><b>Freeze-out.</b> Below about 100 K, there isn't enough thermal energy to ionize all the dopants, so $n$ falls below $N_D$. Cryogenic CMOS, used to control quantum computers, has to model this explicitly.</p>
<p><b>Mobility and temperature.</b> Lattice vibrations scatter carriers more as temperature rises, roughly as $T^{-1.5}$ to $T^{-2.4}$ in lightly doped silicon. This is one reason MOSFET drive current falls when a chip gets hot. The simulator keeps mobility at its room-temperature value to isolate the carrier effects.</p>`
};

// ===================== pn junction =====================
function pnj(NA, ND, VA) {
  const ni = 1e10, VT = VTH(300), V0 = VT * Math.log(NA * ND / (ni * ni)), Vj = Math.max(0.02, V0 - VA);
  const W = Math.sqrt(2 * EPS_SI * Vj / Q * (NA + ND) / (NA * ND));
  const xn = W * NA / (NA + ND), xp = W * ND / (NA + ND), Em = Q * ND * xn / EPS_SI, Cj = EPS_SI / W;
  return { V0, Vj, W, xn, xp, Em, Cj };
}
L['pn-junction'] = {
  t: 'The pn junction: depletion region, built-in voltage and capacitance',
  sum: 'Join p-type to n-type silicon and a thin region empties of carriers, leaving a fixed charge, a strong electric field and a built-in voltage. This is the structure inside every diode and transistor.',
  read: 'the pn junction with open-circuit terminals, under reverse bias and under forward bias, and its capacitances',
  body: R`
<p>Where p-type and n-type silicon meet, holes diffuse into the n side and electrons into the p side. Each carrier that leaves uncovers a fixed ionized dopant: negative acceptors on the p side, positive donors on the n side. These charges set up an electric field that pushes carriers back. In equilibrium, drift balances diffusion, and a <em>depletion region</em> almost free of mobile carriers separates the two sides.</p>
<h3>Built-in voltage</h3>
<p>The field corresponds to a potential step across the junction:</p>
$$V_0 = V_T \ln\frac{N_A N_D}{n_i^2}$$
<p>It's typically 0.6 V to 0.9 V in silicon. You can't measure it with a voltmeter, because contact potentials at the metal connections cancel it.</p>
<h3>Depletion width</h3>
<p>Charge neutrality requires $q N_A x_p = q N_D x_n$: the depletion region extends further into the more lightly doped side. Solving Poisson's equation for an abrupt junction gives</p>
$$W = x_n + x_p = \sqrt{\frac{2\epsilon_s}{q}\left(\frac{1}{N_A}+\frac{1}{N_D}\right)(V_0 - V_A)}$$
<p>where $V_A$ is the applied forward voltage (negative for reverse bias, $V_A = -V_R$). The field is triangular, peaking at the metallurgical junction, and the potential is made of two parabolas.</p>
<h3>Depletion capacitance</h3>
<p>Reverse bias widens the depletion region and stores more charge on each side, much like a parallel-plate capacitor whose plate spacing changes with voltage:</p>
$$C_j = \frac{\epsilon_s A}{W} = \frac{C_{j0}}{\left(1 + V_R/V_0\right)^m}$$
<p>with $m = 1/2$ for an abrupt junction and $1/3$ for a linearly graded one. Under forward bias a second, often larger, <em>diffusion capacitance</em> appears from the minority-carrier charge stored outside the depletion region.</p>`,
  sim: {
    intro: 'Three views of the same junction share one horizontal axis. Make one side much more heavily doped to see the depletion region move almost entirely into the other side.',
    P: { NA: 1e17, ND: 1e15, VA: 0 },
    ctl: [
      { k: 'NA', l: 'p-side doping N<sub>A</sub>', min: 1e14, max: 1e19, log: 1, f: x => sci(x) + ' cm<sup>−3</sup>' },
      { k: 'ND', l: 'n-side doping N<sub>D</sub>', min: 1e14, max: 1e19, log: 1, f: x => sci(x) + ' cm<sup>−3</sup>' },
      { k: 'VA', l: 'Applied voltage V<sub>A</sub> (negative is reverse)', min: -10, max: 0.6, step: .02, u: 'V' }],
    html: `<svg id="pj-r" height="150" role="img" aria-label="Charge density"></svg><svg id="pj-e" height="150" role="img" aria-label="Electric field"></svg><svg id="pj-v" height="170" role="img" aria-label="Potential"></svg>`,
    run(P) {
      const r = pnj(P.NA, P.ND, P.VA), um = 1e4;
      const xa = -(r.xp * 1.25 + r.W * 0.08) * um, xb = (r.xn * 1.25 + r.W * 0.08) * um;
      const xs = lin(xa, xb, 500).map(x => x / um);
      const rho = x => x < -r.xp || x > r.xn ? 0 : x < 0 ? -P.NA : P.ND;
      const E = x => x < -r.xp || x > r.xn ? 0 : x < 0 ? -Q * P.NA / EPS_SI * (x + r.xp) : -Q * P.ND / EPS_SI * (r.xn - x);
      const V = x => x <= -r.xp ? 0 : x < 0 ? Q * P.NA / (2 * EPS_SI) * (x + r.xp) ** 2 : x < r.xn ? r.Vj - Q * P.ND / (2 * EPS_SI) * (r.xn - x) ** 2 : r.Vj;
      const nm = Math.max(P.NA, P.ND);
      const ex = Math.floor(Math.log10(nm)), sc = 10 ** ex;
      plot($('#pj-r'), { xr: [xa, xb], yr: [-P.NA * 1.2 / sc, P.ND * 1.2 / sc], zero: 1, yl: `ρ/q (10<tspan dy="-5" font-size="9">${ex}</tspan><tspan dy="5"> cm⁻³)</tspan>`, series: [{ pts: xs.map(x => [x * um, rho(x) / sc]), c: 'var(--metal)', w: 2, fill: 1, label: P.NA > 20 * P.ND ? 'negative acceptors (p side); the n side\'s charge is too thin to see' : P.ND > 20 * P.NA ? 'positive donors (n side); the p side\'s charge is too thin to see' : 'fixed charge', at: .5 }], vl: [{ x: -r.xp * um, label: '−x<tspan font-size="9" dy="3">p</tspan>' }, { x: r.xn * um, label: 'x<tspan font-size="9" dy="3">n</tspan>' }] });
      plot($('#pj-e'), { xr: [xa, xb], yr: [-r.Em * 1.15 / 1e3, r.Em * 0.15 / 1e3], zero: 1, yl: 'E (kV/cm)', series: [{ pts: xs.map(x => [x * um, E(x) / 1e3]), c: 'var(--poly)', w: 2.5, fill: 1, label: 'field points from n to p', at: .55 }] });
      plot($('#pj-v'), { xr: [xa, xb], yr: [-0.05 * r.Vj, r.Vj * 1.15], xl: 'position (µm), junction at 0', yl: 'potential (V)', series: [{ pts: xs.map(x => [x * um, V(x)]), c: 'var(--diff)', w: 2.5, label: 'V<tspan font-size="9" dy="3">0</tspan><tspan dy="-3"> − V</tspan><tspan font-size="9" dy="3">A</tspan>', at: .95 }] });
      readouts($('#ro'), [['Built-in voltage V<sub>0</sub>', si(r.V0, 'V')], ['Voltage across the junction', si(r.Vj, 'V')], ['Depletion width W', si(r.W / 100, 'm')], ['x<sub>p</sub> into p side', si(r.xp / 100, 'm')], ['x<sub>n</sub> into n side', si(r.xn / 100, 'm')], ['Peak field', `${num(r.Em / 1e3, 3)} kV/cm`], ['C<sub>j</sub> per area', `${num(r.Cj * 1e9, 3)} nF/cm² (${num(r.Cj * 1e7, 3)} fF/µm²)`], ['C<sub>j</sub> for a 100 µm × 100 µm diode', si(r.Cj * 1e-4, 'F')], P.VA > r.V0 - 0.1 ? ['Note', 'Strong forward bias: the depletion approximation stops being accurate as V<sub>A</sub> nears V<sub>0</sub>.', 'wide'] : null]);
    }
  },
  ex: R`
<p><b>Problem.</b> An abrupt silicon junction has $N_A = 10^{17}\ \text{cm}^{-3}$ and $N_D = 10^{15}\ \text{cm}^{-3}$ at 300 K. Find $V_0$, $W$, how it splits between the sides, the peak field, and the capacitance per unit area at zero bias. Use $\epsilon_s = 1.04\times10^{-12}$ F/cm.</p>
<ol class="steps">
<li>Built-in voltage: $V_0 = 0.0259 \ln\left(\frac{10^{17}\times10^{15}}{10^{20}}\right) = 0.0259 \times 27.6 = 0.715$ V.</li>
<li>Depletion width: $W = \sqrt{\frac{2 \times 1.04\times10^{-12}}{1.602\times10^{-19}} \times \frac{1.01\times10^{17}}{10^{32}} \times 0.715} = 0.97\ \mu\text{m}$.</li>
<li>Split: $x_n = W \frac{N_A}{N_A+N_D} = 0.96\ \mu\text{m}$ and $x_p = 0.0096\ \mu\text{m}$. Almost all of it is on the lightly doped n side; this is a one-sided ($p^+n$) junction.</li>
<li>Peak field: $E_{max} = 2V_0/W = 2 \times 0.715/0.97\times10^{-4} = 14.8$ kV/cm.</li>
<li>Capacitance: $C_j = \epsilon_s/W = 1.04\times10^{-12}/0.97\times10^{-4} = 10.7\ \text{nF/cm}^2$, or 0.107 fF/µm².</li>
</ol>
<p>Reverse-bias it by 8 V and $V_0 + V_R$ rises from 0.715 V to 8.7 V, about 12 times larger, so $W$ grows by $\sqrt{12} \approx 3.5$ and $C_j$ falls by the same factor.</p>`,
  quiz: [
    { q: 'A junction has $N_A = 10^{18}$ and $N_D = 10^{15}\\ \\text{cm}^{-3}$. Where is most of the depletion region?', o: ['On the p side', 'On the n side', 'Split equally', 'Outside the junction'], a: 1, w: 'Charge balance $N_A x_p = N_D x_n$ puts most of the width on the lightly doped side.' },
    { q: 'Reverse bias across an abrupt junction quadruples $(V_0 + V_R)$. What happens to $C_j$?', o: ['It halves', 'It quarters', 'It doubles', 'It stays the same'], a: 0, w: '$W \\propto \\sqrt{V_0 + V_R}$ doubles, and $C_j \\propto 1/W$ halves.' },
    { q: 'Where is the electric field strongest in an abrupt pn junction?', o: ['At the edges of the depletion region', 'At the metallurgical junction', 'Deep in the neutral regions', 'It is uniform'], a: 1, w: 'The field is triangular and peaks where p meets n.' },
    { q: 'Why can\'t you measure $V_0$ with a voltmeter across an unbiased diode?', o: ['It is too small', 'Contact potentials at the metal connections cancel it exactly', 'It changes too fast', 'The diode shorts the meter'], a: 1, w: 'In equilibrium no net current flows anywhere, so the sum of all potential steps around the loop is zero.' },
    { q: 'Doubling both $N_A$ and $N_D$ does what to $V_0$?', o: ['Doubles it', 'Raises it by $2V_T \\ln 2 \\approx 36$ mV', 'Halves it', 'Leaves it unchanged'], a: 1, w: '$V_0 = V_T \\ln(N_AN_D/n_i^2)$, and the product grows by 4, adding $V_T\\ln 4$.' }],
  beyond: R`
<p><b>Breakdown.</b> The peak field rises with reverse bias. At around $3\times10^5$ V/cm in silicon, carriers gain enough energy between collisions to knock new electron–hole pairs loose, and the current avalanches. In very heavily doped junctions the depletion region is thin enough for electrons to tunnel straight through the gap instead (Zener breakdown), which happens below about 5 V and has a negative temperature coefficient, while avalanche breakdown has a positive one. Zener diodes near 5.6 V combine both effects and are nearly temperature-independent.</p>
<p><b>Varactors.</b> Because $C_j$ depends on voltage, a reverse-biased junction makes a voltage-tuned capacitor. Hyperabrupt doping profiles give $m > 1/2$ for a wider tuning range, used in voltage-controlled oscillators.</p>
<p><b>Diffusion capacitance.</b> Under forward bias, minority carriers stored outside the depletion region add a capacitance $C_d = \tau_T I_D / V_T$, proportional to current. It's why a forward-biased diode can't switch off instantly: the stored charge has to be removed first.</p>`
};

// ===================== Diode models =====================
const isT = (IS, T) => IS * (T / 300) ** 3 * Math.exp(1.12 / 8.617e-5 * (1 / 300 - 1 / T));
const vOfI = (I, IS, n, RS, T) => n * VTH(T) * Math.log(I / IS + 1) + I * RS;
L['diode-models'] = {
  t: 'Diode models and the operating point',
  sum: 'The exponential law is accurate but awkward. Engineers use a ladder of simpler models, ideal, constant drop, piecewise-linear and small-signal, and pick the simplest that answers the question.',
  read: 'terminal characteristics of junction diodes, modelling the forward characteristic, and the small-signal model',
  body: R`
<p>A forward-biased junction conducts a current that grows exponentially with voltage:</p>
$$i_D = I_S\left(e^{v_D/nV_T} - 1\right)$$
<p>$I_S$, the <em>saturation current</em>, is tiny (around $10^{-15}$ A for a small diode) and proportional to junction area. The <em>ideality factor</em> $n$ is between 1 and 2. With $n = 1$, every 60 mV of extra voltage multiplies the current by 10, and doubling the current takes only $V_T \ln 2 \approx 18$ mV. That's why a conducting silicon diode always shows "about 0.7 V".</p>
<h3>Finding the operating point</h3>
<p>A diode in series with $R$ across $V_{DD}$ must satisfy two equations at once: the diode law and the <em>load line</em> $i_D = (V_{DD} - v_D)/R$. There's no closed-form solution, so you either iterate or approximate.</p>
<h3>The model ladder</h3>
<ul>
<li><b>Ideal diode:</b> a short when forward-biased, open when reversed. Good for working out which diodes conduct.</li>
<li><b>Constant-voltage drop:</b> a fixed $V_D \approx 0.7$ V when on. Accurate to a few percent when $V_{DD} \gg 0.7$ V.</li>
<li><b>Piecewise-linear:</b> a battery $V_{D0}$ in series with a resistance $r_D$, fitted to the curve over the current range you care about.</li>
<li><b>Exponential:</b> the full law, solved by iteration. Needed when $V_{DD}$ is only a volt or two.</li>
</ul>
<h3>Small-signal resistance</h3>
<p>For small changes around a bias current $I_D$, the curve is nearly a straight line with slope $I_D/nV_T$:</p>
$$r_d = \frac{nV_T}{I_D}$$
<p>At 1 mA, $r_d \approx 26\ \Omega$. Small signals see this resistance, while the DC bias sees roughly 0.7 V. Separating DC analysis from small-signal analysis like this is the method used for every transistor amplifier later in the course.</p>
<h3>Temperature</h3>
<p>$I_S$ roughly doubles every 5 °C, so at constant current the forward voltage falls by about 2 mV/°C. Diodes make simple temperature sensors for this reason.</p>`,
  sim: {
    intro: 'A diode in series with a resistor across a supply. The red dot is the exact operating point; the readouts compare what each simpler model would predict.',
    P: { Vs: 5, R: 1e3, IS: 1e-14, n: 1, RS: 0, T: 300, sc: 'lin' },
    ctl: [
      { k: 'sc', l: 'Current axis', opt: [['lin', 'Linear, with load line'], ['log', 'Logarithmic']] },
      { k: 'Vs', l: 'Supply V<sub>DD</sub>', min: 0.5, max: 10, step: .05, u: 'V' },
      { k: 'R', l: 'Series resistor R', min: 100, max: 1e4, log: 1, u: 'Ω' },
      { k: 'IS', l: 'Saturation current I<sub>S</sub> (at 300 K)', min: 1e-16, max: 1e-9, log: 1, u: 'A' },
      { k: 'n', l: 'Ideality factor n', min: 1, max: 2, step: .01 },
      { k: 'RS', l: 'Internal series resistance', min: 0, max: 20, step: .5, u: 'Ω' },
      { k: 'T', l: 'Temperature', min: 250, max: 400, step: 1, f: x => `${x.toFixed(0)} K (${(x - 273.15).toFixed(0)} °C)` }],
    html: `<svg id="dm-p" height="320" role="img" aria-label="Diode I–V curve and load line"></svg>`,
    run(P) {
      const IS = isT(P.IS, P.T); let lo = 0, hi = P.Vs / P.R;
      for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (vOfI(m, IS, P.n, P.RS, P.T) + m * P.R > P.Vs) hi = m; else lo = m; }
      const ID = (lo + hi) / 2, VD = vOfI(ID, IS, P.n, P.RS, P.T);
      const Is = logs(1e-15, 0.2, 400), curve = Is.map(i => [vOfI(i, IS, P.n, P.RS, P.T), i]);
      if (P.sc === 'lin') {
        const ym = Math.max(P.Vs / P.R * 1.15, 1e-3) * 1e3;
        plot($('#dm-p'), { xr: [0, 1], yr: [0, ym], xl: 'v<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (mA)</tspan>', series: [{ pts: curve.map(([v, i]) => [v, i * 1e3]), c: 'var(--metal)', w: 2.5, label: 'diode', at: .97 }, { pts: [[0, P.Vs / P.R * 1e3], [1, (P.Vs - 1) / P.R * 1e3]], c: 'var(--gold)', w: 2, label: 'load line', at: 0 }], pts: [{ x: VD, y: ID * 1e3, label: 'Q' }], vl: [{ x: 0.7, label: '0.7 V' }] });
      } else {
        plot($('#dm-p'), { xr: [0, 1], yr: [1e-12, 1], ylog: 1, xl: 'v<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (A)</tspan>', series: [{ pts: curve, c: 'var(--metal)', w: 2.5, label: `slope ${num(P.n * VTH(P.T) * Math.LN10 * 1e3, 3)} mV per decade`, at: .45 }], pts: [{ x: VD, y: ID, label: 'Q' }] });
      }
      const m = [['Ideal (0 V)', P.Vs / P.R], ['Constant drop (0.7 V)', Math.max(0, (P.Vs - 0.7) / P.R)], ['Piecewise-linear (0.65 V + 20 Ω)', Math.max(0, (P.Vs - 0.65) / (P.R + 20))]];
      readouts($('#ro'), [['Exact operating point', `${si(VD, 'V')}, ${si(ID, 'A')}`], ...m.map(([k, i]) => [k, `${si(i, 'A')} (${i > 0 ? (i / ID - 1 >= 0 ? '+' : '') + num((i / ID - 1) * 100, 2) + ' %' : '—'})`]), ['Small-signal r<sub>d</sub> = nV<sub>T</sub>/I<sub>D</sub>', si(P.n * VTH(P.T) / ID, 'Ω')], ['I<sub>S</sub> at this temperature', si(IS, 'A')]]);
    }
  },
  ex: R`
<p><b>Problem.</b> A diode with $I_S = 10^{-14}$ A and $n = 1$ is in series with $R = 1\ \text{k}\Omega$ across a 5 V supply at 300 K. Find the operating point by iteration, compare it with the constant-drop model, and find $r_d$.</p>
<ol class="steps">
<li>Start with $V_D = 0.7$ V: $I_D = (5 - 0.7)/1000 = 4.30$ mA.</li>
<li>Update the voltage: $V_D = V_T\ln(I_D/I_S) = 0.02585 \ln(4.30\times10^{-3}/10^{-14}) = 0.6925$ V.</li>
<li>Update the current: $I_D = (5 - 0.6925)/1000 = 4.3075$ mA. One more round changes nothing in the fourth digit: $V_D = 0.693$ V, $I_D = 4.31$ mA.</li>
<li>Constant-drop model: 4.30 mA, only 0.2% low, because the 5 V supply is large compared with the diode's voltage.</li>
<li>Small-signal resistance: $r_d = V_T/I_D = 25.85\ \text{mV}/4.31\ \text{mA} = 6.0\ \Omega$.</li>
</ol>
<p>Drop the supply to 1 V in the simulator and the constant-drop model's error grows past 10%. That's when you need the exponential model.</p>`,
  quiz: [
    { q: 'A diode with $n = 1$ carries 1 mA. Roughly how much more forward voltage do you need for 10 mA?', o: ['0.6 V', '60 mV', '18 mV', '0.7 V'], a: 1, w: 'A decade of current takes $V_T\\ln 10 \\approx 60$ mV when $n = 1$.' },
    { q: 'What is the small-signal resistance of a diode ($n = 1$) biased at 0.5 mA?', o: ['About 52 Ω', 'About 26 Ω', 'About 13 Ω', '1.4 kΩ'], a: 0, w: '$r_d = V_T/I_D = 25.9\\ \\text{mV}/0.5\\ \\text{mA} \\approx 52\\ \\Omega$.' },
    { q: 'When is the constant-voltage-drop model least accurate?', o: ['When the supply is much larger than 0.7 V', 'When the supply is only slightly larger than 0.7 V', 'When the diode is reverse-biased', 'It is always exact'], a: 1, w: 'Small errors in $V_D$ matter a lot when $V_{DD} - V_D$ is small.' },
    { q: 'At constant current, how does a silicon diode\'s forward voltage change with temperature?', o: ['Rises about 2 mV/°C', 'Falls about 2 mV/°C', 'Doesn\'t change', 'Falls about 60 mV/°C'], a: 1, w: '$I_S$ grows rapidly with temperature, so less voltage is needed for the same current.' },
    { q: 'What sets the slope of the I–V curve on a log-current plot?', o: ['The series resistance', '$nV_T\\ln 10$ volts per decade', 'The saturation current', 'The supply voltage'], a: 1, w: 'In the exponential region, $\\log i_D$ is linear in $v_D$ with slope $1/(nV_T\\ln10)$. At high current the series resistance bends the curve over.' }],
  beyond: R`
<p><b>What $n$ is telling you.</b> An ideality factor of 1 means current is carried by diffusion. Values near 2 come from recombination inside the depletion region, which dominates at very low currents. Real diodes show $n \approx 2$ at nanoamps, $n \approx 1$ in the middle, and an apparent rise again at high currents where series resistance and high-level injection take over. Plotting $\log i_D$ against $v_D$, as in the simulator's log view, is how engineers read all three regions from one measurement.</p>
<p><b>Bandgap references.</b> A diode's $-2$ mV/°C drift can be cancelled by adding a voltage that rises with temperature. The difference between two diodes run at different current densities is $V_T \ln N$, which is proportional to absolute temperature. Scale it and add it to $V_D$, and you get a reference of about 1.2 V, close to silicon's bandgap, that barely drifts. Almost every chip contains one.</p>
<p><b>Reverse recovery.</b> A diode switched from forward to reverse conducts briefly in reverse while its stored charge is swept out. In switching power supplies this costs efficiency and causes interference, which is why Schottky diodes, which store almost no minority charge, are preferred there.</p>`
};

// ===================== MOSFET I-V =====================
const MOS = { kp: 200e-6, Vt0: 0.5, gam: 0.4, phi: 0.7 };
const vtBody = VSB => MOS.Vt0 + MOS.gam * (Math.sqrt(MOS.phi + VSB) - Math.sqrt(MOS.phi));
L['mosfet-iv'] = {
  t: 'MOSFET current–voltage characteristics',
  sum: 'How the gate voltage creates a channel, why the current first rises linearly with drain voltage and then saturates, and the two second-order effects every designer uses: channel-length modulation and the body effect.',
  read: 'device structure and physical operation, current–voltage characteristics, channel-length modulation and the body effect',
  body: R`
<p>An n-channel MOSFET is a p-type substrate with two $n^+$ regions, the source and the drain, and a gate electrode separated from the silicon by a thin oxide. With the gate at 0 V, source and drain are two back-to-back diodes and no current flows.</p>
<h3>Creating a channel</h3>
<p>A positive gate voltage repels holes and attracts electrons to the surface. Above the <em>threshold voltage</em> $V_t$ the surface inverts into a thin n-type layer joining source to drain. The charge in that channel is proportional to the <em>overdrive</em>:</p>
$$V_{OV} = v_{GS} - V_t$$
<h3>Triode region ($v_{DS} < V_{OV}$)</h3>
<p>A small $v_{DS}$ makes the channel act as a resistor whose conductance is set by $V_{OV}$. As $v_{DS}$ grows, the channel thins towards the drain end, because the gate-to-channel voltage there is only $v_{GS} - v_{DS}$:</p>
$$i_D = k_n'\frac{W}{L}\left(V_{OV}\,v_{DS} - \tfrac{1}{2}v_{DS}^2\right), \qquad k_n' = \mu_n C_{ox}$$
<h3>Saturation ($v_{DS} \ge V_{OV}$)</h3>
<p>At $v_{DS} = V_{OV}$ the channel is <em>pinched off</em> at the drain end. Raising $v_{DS}$ further barely changes the current, because the extra voltage drops across the short depleted gap near the drain:</p>
$$i_D = \tfrac{1}{2}k_n'\frac{W}{L}V_{OV}^2\,(1 + \lambda v_{DS})$$
<p>This square law is the workhorse of hand analysis. Amplifiers bias the MOSFET in saturation; digital switches swing between cutoff and triode.</p>
<h3>Channel-length modulation</h3>
<p>The pinch-off point creeps towards the source as $v_{DS}$ rises, shortening the effective channel, so the current keeps rising slightly. The factor $(1 + \lambda v_{DS})$ models it and gives a finite output resistance</p>
$$r_o = \frac{1}{\lambda I_D} = \frac{V_A}{I_D}$$
<p>$\lambda$ is roughly inversely proportional to $L$, so longer devices have higher $r_o$.</p>
<h3>The body effect</h3>
<p>If the source sits above the substrate ($V_{SB} > 0$), more depletion charge must be supported before the surface inverts, so the threshold rises:</p>
$$V_t = V_{t0} + \gamma\left(\sqrt{2\phi_f + V_{SB}} - \sqrt{2\phi_f}\right)$$
<p>It matters whenever a transistor's source isn't tied to the substrate, as in the stacked transistors of a NAND gate or a source follower.</p>`,
  sim: {
    intro: 'The device has k′<sub>n</sub> = 200 µA/V², V<sub>t0</sub> = 0.5 V, γ = 0.4 V<sup>1/2</sup> and 2φ<sub>f</sub> = 0.7 V. The simulator applies (1 + λv<sub>DS</sub>) in the triode region too, as SPICE level 1 does, so the curves join smoothly.',
    P: { VGS: 1.0, VDS: 1.5, WL: 10, lam: 0.1, VSB: 0 },
    ctl: [
      { k: 'VGS', l: 'Gate–source v<sub>GS</sub>', min: 0, max: 2, step: .01, u: 'V' },
      { k: 'VDS', l: 'Drain–source v<sub>DS</sub>', min: 0, max: 2, step: .01, u: 'V' },
      { k: 'WL', l: 'Aspect ratio W/L', min: 1, max: 50, log: 1, f: x => num(x, 3) },
      { k: 'lam', l: 'Channel-length modulation λ', min: 0, max: 0.2, step: .005, f: x => num(x, 3) + ' V⁻¹' },
      { k: 'VSB', l: 'Source–body V<sub>SB</sub>', min: 0, max: 2, step: .05, u: 'V' }],
    html: `<div class="xsbox"><svg id="mi-x" viewBox="0 0 640 250" role="img" aria-label="MOSFET cross-section"></svg></div><div class="twin"><svg id="mi-o" height="290" role="img" aria-label="Output characteristics"></svg><svg id="mi-t" height="290" role="img" aria-label="Transfer characteristic"></svg></div>`,
    run(P) {
      const Vt = vtBody(P.VSB), kn = MOS.kp * P.WL, Vov = P.VGS - Vt, I = v => mosId(P.VGS, v, Vt, kn, P.lam);
      drawXS($('#mi-x'), P.VGS, P.VDS, Vt, kn, P.lam);
      const id = I(P.VDS), vgsSet = [0.25, 0.5, 0.75, 1.0, 1.25].map(o => Vt + o).filter(v => v <= 2.6);
      const imax = Math.max(1e-6, mosId(Math.max(P.VGS, vgsSet.at(-1)), 2, Vt, kn, P.lam)) * 1.1e3;
      plot($('#mi-o'), { xr: [0, 2], yr: [0, imax], xl: 'v<tspan font-size="9" dy="3">DS</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (mA)</tspan>', series: [...vgsSet.map(v => ({ pts: lin(0, 2, 100).map(x => [x, mosId(v, x, Vt, kn, P.lam) * 1e3]), c: 'var(--mute)', w: 1.3, label: `V<tspan font-size="9" dy="3">OV</tspan><tspan dy="-3"> ${num(v - Vt, 2)}</tspan>`, at: .55 })), { pts: lin(0, 2, 120).map(x => [x, I(x) * 1e3]), c: 'var(--metal)', w: 2.6 }, { pts: lin(0, 2, 60).map(v => [v, 0.5 * kn * v * v * (1 + P.lam * v) * 1e3]), c: 'var(--poly)', w: 1.2, dash: '4 4', label: 'v<tspan font-size="9" dy="3">DS</tspan><tspan dy="-3"> = V</tspan><tspan font-size="9" dy="3">OV</tspan>', at: .3 }], pts: [{ x: P.VDS, y: id * 1e3, label: 'Q' }] });
      plot($('#mi-t'), { xr: [0, 2], yr: [0, Math.max(mosId(2, P.VDS, Vt, kn, P.lam) * 1.1e3, 1e-3)], xl: 'v<tspan font-size="9" dy="3">GS</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (mA)</tspan>', series: [{ pts: lin(0, 2, 160).map(v => [v, mosId(v, P.VDS, Vt, kn, P.lam) * 1e3]), c: 'var(--metal)', w: 2.5, label: `at v<tspan font-size="9" dy="3">DS</tspan><tspan dy="-3"> = ${num(P.VDS, 3)} V</tspan>`, at: .75 }], vl: [{ x: Vt, label: 'V<tspan font-size="9" dy="3">t</tspan>' }], pts: [{ x: P.VGS, y: id * 1e3 }] });
      const sat = Vov > 0 && P.VDS >= Vov, gm = sat ? 2 * id / Vov : NaN, ro = 1 / (P.lam * id);
      readouts($('#ro'), [['Threshold V<sub>t</sub>', si(Vt, 'V')], ['Overdrive V<sub>OV</sub>', si(Vov, 'V')], ['Region', Vov <= 0 ? 'Cutoff' : sat ? 'Saturation' : 'Triode'], ['Drain current i<sub>D</sub>', si(id, 'A')], ['g<sub>m</sub> = 2I<sub>D</sub>/V<sub>OV</sub>', sat ? si(gm, 'S') : 'only in saturation'], ['r<sub>o</sub> = 1/(λI<sub>D</sub>)', sat && P.lam > 0 ? si(ro, 'Ω') : '—'], ['Intrinsic gain g<sub>m</sub>r<sub>o</sub>', sat && P.lam > 0 ? num(gm * ro, 3) + ' V/V' : '—'], ['Triode resistance at small v<sub>DS</sub>', Vov > 0 ? si(1 / (kn * Vov), 'Ω') : '—']]);
    }
  },
  ex: R`
<p><b>Problem.</b> An NMOS transistor has $k_n' = 200\ \mu\text{A/V}^2$, $W/L = 10$, $V_{t0} = 0.5$ V and $\lambda = 0.1\ \text{V}^{-1}$. It's biased at $V_{GS} = 1.0$ V and $V_{DS} = 1.5$ V with its source tied to the body. Find the region, $I_D$, $g_m$, $r_o$ and the intrinsic gain. Then find $V_t$ if $V_{SB} = 1$ V, with $\gamma = 0.4\ \text{V}^{1/2}$ and $2\phi_f = 0.7$ V.</p>
<ol class="steps">
<li>Overdrive: $V_{OV} = 1.0 - 0.5 = 0.5$ V. Since $V_{DS} = 1.5\ \text{V} > V_{OV}$, the device is in saturation.</li>
<li>Current: $I_D = \frac12 \times 200\times10^{-6} \times 10 \times 0.5^2 \times (1 + 0.1\times1.5) = 0.250\ \text{mA} \times 1.15 = 0.288$ mA.</li>
<li>Transconductance: $g_m = 2I_D/V_{OV} = 2 \times 0.288/0.5 = 1.15$ mA/V.</li>
<li>Output resistance: $r_o = 1/(\lambda I_D) = 1/(0.1 \times 0.288\ \text{mA}) = 34.8\ \text{k}\Omega$. Intrinsic gain: $g_m r_o = 40$ V/V.</li>
<li>Body effect: $V_t = 0.5 + 0.4(\sqrt{1.7} - \sqrt{0.7}) = 0.5 + 0.4(1.304 - 0.837) = 0.687$ V. The overdrive at the same $V_{GS}$ drops to 0.31 V and the current falls by more than half.</li>
</ol>`,
  quiz: [
    { q: 'An NMOS has $V_t = 0.4$ V, $V_{GS} = 0.9$ V and $V_{DS} = 0.3$ V. Which region is it in?', o: ['Cutoff', 'Triode', 'Saturation', 'Breakdown'], a: 1, w: '$V_{OV} = 0.5$ V and $V_{DS} = 0.3\\ \\text{V} < V_{OV}$, so the channel isn\'t pinched off: triode.' },
    { q: 'In saturation, doubling $V_{OV}$ does what to $I_D$ (ignoring λ)?', o: ['Doubles it', 'Quadruples it', 'Halves it', 'Leaves it unchanged'], a: 1, w: 'The square law: $I_D \\propto V_{OV}^2$.' },
    { q: 'For a fixed $I_D$, what happens to $g_m$ if you reduce $V_{OV}$ (by making W/L larger)?', o: ['It falls', 'It rises, since $g_m = 2I_D/V_{OV}$', 'It stays the same', 'It becomes negative'], a: 1, w: 'At fixed current, a smaller overdrive gives more transconductance. Analog designers often bias at $V_{OV}$ of 0.1 V to 0.2 V for this reason.' },
    { q: 'A transistor with $\\lambda = 0.05\\ \\text{V}^{-1}$ carries 0.2 mA. What is $r_o$?', o: ['10 kΩ', '100 kΩ', '1 MΩ', '20 kΩ'], a: 1, w: '$r_o = 1/(\\lambda I_D) = 1/(0.05 \\times 0.2\\ \\text{mA}) = 100\\ \\text{k}\\Omega$.' },
    { q: 'What does the body effect do when $V_{SB}$ increases?', o: ['Lowers $V_t$', 'Raises $V_t$', 'Changes $\\lambda$', 'Changes the oxide thickness'], a: 1, w: 'More depletion charge must be supported before inversion, so the threshold rises.' }],
  beyond: R`
<p><b>Why "saturation" is a confusing word.</b> In a MOSFET, saturation means the <em>current</em> saturates. In a BJT, saturation means the transistor is fully on with both junctions forward-biased, which corresponds to the MOSFET's triode region. Many textbooks call the MOSFET's saturation region the "active" region to avoid the clash.</p>
<p><b>The $g_m/I_D$ method.</b> Instead of choosing $W/L$ first, modern analog designers choose the transconductance efficiency $g_m/I_D = 2/V_{OV}$, which captures the trade-off between gain, speed and headroom in one number, then size the device from measured curves. The square law only predicts $g_m/I_D$ well in strong inversion; below threshold it saturates near $1/(nV_T) \approx 25\ \text{V}^{-1}$.</p>
<p><b>Real thresholds.</b> $V_t$ also depends on oxide charge, the gate material's work function and channel doping. Foundries adjust it with a threshold-adjust implant and offer several flavours (low, regular and high $V_t$) on the same chip, trading speed against leakage. The next lesson looks at what happens when $L$ shrinks to tens of nanometres.</p>`
};

// ===================== Short-channel effects =====================
const MUCOX = 300 * EPS_OX / 2e-7;  // A/V², 2 nm oxide, effective mobility 300 cm²/V·s
function scId(VGS, VDS, P, velsat = true) {
  const vt = VTH(300), n = P.n, Vt = P.Vt0 - P.eta * VDS, beta = MUCOX / P.L;   // W = 1 µm
  const sp = x => x > 40 ? x : Math.log1p(Math.exp(x));
  const IF = sp((VGS - Vt) / (2 * n * vt)) ** 2, IR = sp((VGS - Vt - n * VDS) / (2 * n * vt)) ** 2;
  let I = 2 * n * beta * vt * vt * (IF - IR);
  if (velsat) I /= 1 + Math.min(VDS, Math.max(0, (VGS - Vt) / n)) / (6.67 * P.L);
  return Math.max(I, 1e-18);
}
L['short-channel'] = {
  t: 'Short-channel effects: velocity saturation, DIBL and subthreshold leakage',
  sum: 'Below about 100 nm the square law stops working. Carriers hit a speed limit, the drain starts controlling the channel, and the transistor never fully turns off. This lesson shows each effect with a model used in real device work.',
  read: 'deep-submicron MOSFETs and short-channel effects, in the advanced digital IC design chapter',
  body: R`
<p>The square law assumes carriers drift at $v = \mu E$ however strong the field, and that only the gate controls the channel. Both assumptions fail in short transistors.</p>
<h3>Velocity saturation</h3>
<p>Above a critical field $E_c = 2v_{sat}/\mu$ (a few V/µm in silicon), carrier velocity levels off at $v_{sat} \approx 10^7$ cm/s. When $L$ is short enough that $V_{OV}/L$ approaches $E_c$, the current grows more slowly than $V_{OV}^2$:</p>
$$i_D \approx \frac{\tfrac{1}{2}k_n'\frac{W}{L}V_{OV}^2}{1 + V_{OV}/(E_cL)}$$
<p>In the extreme, $i_D \approx W C_{ox} v_{sat} V_{OV}$: linear in overdrive and independent of $L$. Shrinking $L$ further no longer buys more current.</p>
<h3>Subthreshold conduction</h3>
<p>Below threshold the current doesn't drop to zero. It falls exponentially, like a BJT's:</p>
$$i_D \propto e^{(v_{GS} - V_t)/nV_T}$$
<p>The <em>subthreshold swing</em> $S = nV_T \ln 10$ is the gate voltage needed to change the current tenfold. It can't beat 60 mV per decade at room temperature. With $n \approx 1.3$, a transistor at $v_{GS} = 0$ leaks $10^{V_t/S}$ times less than at threshold, which limits how low $V_t$, and so $V_{DD}$, can go.</p>
<h3>Drain-induced barrier lowering (DIBL)</h3>
<p>In a short device the drain's field reaches back to the source and helps the gate lower the barrier. The threshold falls as $v_{DS}$ rises:</p>
$$V_t = V_{t0} - \eta\,v_{DS}$$
<p>with $\eta$ from tens to over 100 mV/V. On a log plot, the subthreshold curve shifts left at high $v_{DS}$, multiplying leakage at exactly the bias where a logic gate sits when it's off.</p>
<h3>The model used here</h3>
<p>The simulator uses the EKV interpolation, which joins subthreshold and strong inversion in one smooth expression, then divides by the velocity-saturation term. Width is 1 µm, oxide 2 nm, effective mobility 300 cm²/V·s and $E_c = 6.7$ V/µm. The numbers are illustrative of a generic planar process.</p>`,
  sim: {
    intro: 'Left: log current against gate voltage at low and high drain voltage, showing subthreshold slope and DIBL. Right: saturation current against overdrive, with and without velocity saturation.',
    P: { L: 0.1, VDD: 1.2, Vt0: 0.4, eta: 0.08, n: 1.4 },
    ctl: [
      { k: 'L', l: 'Channel length L', min: 0.02, max: 2, log: 1, f: x => x >= 1 ? num(x, 3) + ' µm' : num(x * 1000, 3) + ' nm' },
      { k: 'VDD', l: 'Supply V<sub>DD</sub>', min: 0.6, max: 1.8, step: .05, u: 'V' },
      { k: 'Vt0', l: 'Threshold at low v<sub>DS</sub>', min: 0.2, max: 0.6, step: .01, u: 'V' },
      { k: 'eta', l: 'DIBL coefficient η', min: 0, max: 0.15, step: .005, f: x => num(x * 1000, 3) + ' mV/V' },
      { k: 'n', l: 'Subthreshold factor n', min: 1, max: 1.8, step: .01 }],
    html: `<div class="twin"><svg id="sc-l" height="310" role="img" aria-label="Log drain current against gate voltage"></svg><svg id="sc-s" height="310" role="img" aria-label="Saturation current against overdrive"></svg></div>`,
    run(P) {
      const vg = lin(0, P.VDD, 160);
      plot($('#sc-l'), { xr: [0, P.VDD], yr: [1e-12, 1e-2], ylog: 1, xl: 'v<tspan font-size="9" dy="3">GS</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (A/µm)</tspan>', series: [{ pts: vg.map(v => [v, scId(v, 0.05, P)]), c: 'var(--metal)', w: 2.4, label: 'v<tspan font-size="9" dy="3">DS</tspan><tspan dy="-3"> = 50 mV</tspan>', at: .6 }, { pts: vg.map(v => [v, scId(v, P.VDD, P)]), c: 'var(--poly)', w: 2.4, label: 'v<tspan font-size="9" dy="3">DS</tspan><tspan dy="-3"> = V</tspan><tspan font-size="9" dy="3">DD</tspan>', at: .2 }] });
      const VtH = P.Vt0 - P.eta * P.VDD, ov = lin(0, Math.max(0.05, P.VDD - VtH), 100);
      const long = ov.map(o => [o, scId(VtH + o, P.VDD, P, false) * 1e6]), short = ov.map(o => [o, scId(VtH + o, P.VDD, P) * 1e6]);
      plot($('#sc-s'), { xr: [0, ov.at(-1)], yr: [0, Math.max(...long.map(p => p[1])) * 1.08], xl: 'overdrive v<tspan font-size="9" dy="3">GS</tspan><tspan dy="-3"> − V</tspan><tspan font-size="9" dy="3">t</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">D</tspan><tspan dy="-3"> (µA/µm)</tspan>', series: [{ pts: long, c: 'var(--mute)', w: 2, dash: '5 5', label: 'square-law trend', at: .8 }, { pts: short, c: 'var(--diff)', w: 2.6, label: 'with velocity saturation', at: .9 }] });
      const Ion = scId(P.VDD, P.VDD, P), Ioff = scId(0, P.VDD, P), S = P.n * VTH(300) * Math.LN10 * 1e3, red = Ion / scId(P.VDD, P.VDD, P, false);
      readouts($('#ro'), [['Subthreshold swing S', num(S, 3) + ' mV/decade'], ['V<sub>t</sub> at v<sub>DS</sub> = V<sub>DD</sub>', si(VtH, 'V') + ` (DIBL shift ${num(P.eta * P.VDD * 1e3, 3)} mV)`], ['On current I<sub>on</sub>', num(Ion * 1e6, 3) + ' µA/µm'], ['Off current I<sub>off</sub>', si(Ioff, 'A') + '/µm'], ['I<sub>on</sub>/I<sub>off</sub>', sci(Ion / Ioff)], ['E<sub>c</sub>L', si(6.67 * P.L, 'V')], ['Current kept after velocity saturation', num(red * 100, 3) + ' %']]);
    }
  },
  ex: R`
<p><b>Problem.</b> A transistor has $S = 90$ mV/decade, $V_t = 0.35$ V at low $v_{DS}$, and a DIBL coefficient of 80 mV/V. With $V_{DD} = 1.0$ V, by what factor does DIBL increase the off-state leakage? If the process could reach the ideal 60 mV/decade, how far could $V_t$ drop for the same leakage?</p>
<ol class="steps">
<li>DIBL shift at $v_{DS} = 1.0$ V: $\Delta V_t = 0.080 \times 1.0 = 80$ mV.</li>
<li>Leakage increase: the off current scales as $10^{\Delta V_t/S} = 10^{80/90} = 7.7$ times.</li>
<li>Leakage relative to threshold: at $v_{GS} = 0$ the current is $10^{-V_t/S}$ of its value at threshold. With the effective $V_t = 0.27$ V and $S = 90$ mV, that's $10^{-3}$.</li>
<li>At 60 mV/decade, the same $10^{-3}$ ratio needs only $3 \times 60 = 180$ mV of effective threshold, 90 mV lower, which lets $V_{DD}$ drop and saves dynamic power as $V_{DD}^2$.</li>
</ol>
<p>This trade-off between leakage and speed is why steep-slope transistors are a major research area.</p>`,
  quiz: [
    { q: 'What is the minimum subthreshold swing of a conventional MOSFET at 300 K?', o: ['About 6 mV/decade', 'About 60 mV/decade', 'About 600 mV/decade', 'There is no minimum'], a: 1, w: '$S = nV_T\\ln 10$ with $n \\ge 1$, and $V_T \\ln 10 \\approx 60$ mV at room temperature.' },
    { q: 'In a strongly velocity-saturated transistor, how does $I_D$ depend on overdrive?', o: ['Quadratically', 'Roughly linearly', 'Exponentially', 'It doesn\'t depend on it'], a: 1, w: 'When $V_{OV} \\gg E_cL$, $I_D \\approx WC_{ox}v_{sat}V_{OV}$.' },
    { q: 'What does DIBL do to the subthreshold curve at high $v_{DS}$?', o: ['Makes it steeper', 'Shifts it to lower $v_{GS}$, raising leakage', 'Shifts it to higher $v_{GS}$', 'Removes it'], a: 1, w: 'The drain lowers the source barrier, reducing $V_t$, so the whole curve moves left.' },
    { q: 'Why can\'t $V_t$ simply be lowered to make faster low-voltage logic?', o: ['It would break the oxide', 'Off-state leakage rises by 10× for every $S$ volts of $V_t$ reduction', 'Mobility would fall', 'It would raise $V_{DD}$'], a: 1, w: 'Leakage grows exponentially as $V_t$ falls, so static power explodes.' },
    { q: 'Velocity saturation makes long-channel and short-channel current differ most when…', o: ['$V_{OV}$ is small and $L$ is long', '$V_{OV}$ is large and $L$ is short', 'The device is off', '$v_{DS}$ is zero'], a: 1, w: 'The reduction factor is $1 + V_{OV}/(E_cL)$, which grows with overdrive and with shorter $L$.' }],
  beyond: R`
<p><b>FinFETs and gate-all-around transistors.</b> DIBL and poor subthreshold swing come from the gate losing control of the channel to the drain. Wrapping the gate around a thin fin of silicon (FinFET, from about the 22 nm node) or around stacked nanosheets (gate-all-around) restores control, bringing $S$ back to about 65 mV/decade and DIBL below 30 mV/V.</p>
<p><b>Beating 60 mV/decade.</b> The limit comes from the Boltzmann tail of thermal carriers. Tunnel FETs filter carriers through a band-to-band tunnelling barrier instead, and negative-capacitance FETs add a ferroelectric layer that amplifies the gate voltage internally. Both have shown sub-60 mV/decade swings in research devices.</p>
<p><b>Other short-channel effects.</b> Threshold roll-off (shorter $L$ means lower $V_t$ even at low $v_{DS}$), gate leakage through oxides only a few atoms thick (solved by high-κ dielectrics), hot-carrier degradation and mobility loss from strong vertical fields all appear as devices shrink. Compact models such as BSIM include dozens of parameters to capture them.</p>`
};

// ===================== BJT =====================
function bjt(VBE, VCE, P) {
  const VT = VTH(300), IS = 1e-15, eF = Math.exp(VBE / VT), eR = Math.exp((VBE - VCE) / VT);
  const IC = IS * (eF - eR) * (1 + VCE / P.VA) - IS * (eR - 1);
  const IB = IS / P.bF * (eF - 1) + IS * (eR - 1);
  return { IC, IB };
}
function bjtSolveVBE(IB, VCE, P) { let lo = 0, hi = 1.1; for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (bjt(m, VCE, P).IB > IB) hi = m; else lo = m; } return (lo + hi) / 2; }
function bjtIC(IB, VCE, P) { return bjt(bjtSolveVBE(IB, VCE, P), VCE, P).IC; }
L['bjt-iv'] = {
  t: 'BJT characteristics: active mode, saturation and the Early effect',
  sum: 'An exponential device with a current gain. Follow the operating point along a load line from the active region into saturation, and see where $g_m$, $r_\\pi$ and $r_o$ come from.',
  read: 'device structure and physical operation, current–voltage characteristics, and the Early effect',
  body: R`
<p>An npn transistor is a thin p-type base sandwiched between an n-type emitter and collector. Forward-bias the base–emitter junction and electrons flood from the heavily doped emitter into the base. Because the base is thin, almost all of them diffuse across it and are swept into the collector by the reverse-biased collector–base junction.</p>
<h3>Active mode</h3>
<p>With the base–emitter junction forward-biased and the collector–base junction reverse-biased:</p>
$$i_C = I_S e^{v_{BE}/V_T}, \qquad i_B = \frac{i_C}{\beta}, \qquad i_E = \frac{i_C}{\alpha}, \quad \alpha = \frac{\beta}{\beta+1}$$
<p>The collector current is set by $v_{BE}$ and is nearly independent of $v_{CE}$. The base current is the small price paid: holes injected into the emitter and electrons recombining in the base. $\beta$ is typically 50 to 300.</p>
<h3>Saturation</h3>
<p>If the external circuit won't let $v_{CE}$ stay above about 0.3 V, the collector–base junction becomes forward-biased too. The collector then injects back into the base, the collector current stops rising with base current, and $v_{CE}$ sits at $V_{CE,sat} \approx 0.1$ V to 0.2 V. The ratio $i_C/i_B$, called the <em>forced</em> β, drops below β. Saturated BJTs make good switches but slow ones, because the extra stored charge has to be removed to turn them off.</p>
<h3>The Early effect</h3>
<p>A larger $v_{CB}$ widens the collector–base depletion region and narrows the effective base, which steepens the electron gradient and raises $i_C$. Extend the output curves backwards and they meet near $v_{CE} = -V_A$, the <em>Early voltage</em>:</p>
$$i_C = I_S e^{v_{BE}/V_T}\left(1 + \frac{v_{CE}}{V_A}\right), \qquad r_o = \frac{V_A}{I_C}$$
<h3>Small-signal parameters</h3>
<p>Differentiate around a bias point $I_C$:</p>
$$g_m = \frac{I_C}{V_T}, \qquad r_\pi = \frac{\beta}{g_m}, \qquad r_o = \frac{V_A}{I_C}$$
<p>A BJT at 1 mA has $g_m \approx 40$ mA/V, several times what a MOSFET gives at the same current. That's the bipolar transistor's main advantage.</p>`,
  sim: {
    intro: 'The base is driven with a fixed current. The operating point sits where the curve for that base current crosses the load line set by V<sub>CC</sub> and R<sub>C</sub>. The model is Ebers–Moll with the Early effect, I<sub>S</sub> = 10<sup>−15</sup> A.',
    P: { IB: 20e-6, VCC: 10, RC: 2e3, bF: 100, VA: 100 },
    ctl: [
      { k: 'IB', l: 'Base current I<sub>B</sub>', min: 1e-6, max: 60e-6, step: 5e-7, u: 'A' },
      { k: 'VCC', l: 'Supply V<sub>CC</sub>', min: 2, max: 15, step: .5, u: 'V' },
      { k: 'RC', l: 'Collector resistor R<sub>C</sub>', min: 200, max: 2e4, log: 1, u: 'Ω' },
      { k: 'bF', l: 'Forward β', min: 30, max: 400, step: 5 },
      { k: 'VA', l: 'Early voltage V<sub>A</sub>', min: 10, max: 300, step: 5, u: 'V' }],
    html: `<svg id="bj-o" height="330" role="img" aria-label="BJT output characteristics with load line"></svg>`,
    run(P) {
      let lo = 0, hi = P.VCC;
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m + bjtIC(P.IB, m, P) * P.RC > P.VCC) hi = m; else lo = m; }
      const VCE = (lo + hi) / 2, VBE = bjtSolveVBE(P.IB, VCE, P), IC = bjt(VBE, VCE, P).IC;
      const xs = lin(0.001, P.VCC, 110), steps = [0.2, 0.4, 0.6, 0.8, 1].map(f => f * Math.max(P.IB, 50e-6));
      const ymax = Math.max(P.VCC / P.RC, bjtIC(steps.at(-1), P.VCC, P)) * 1.1e3;
      plot($('#bj-o'), { xr: [0, P.VCC], yr: [0, ymax], xl: 'v<tspan font-size="9" dy="3">CE</tspan><tspan dy="-3"> (V)</tspan>', yl: 'i<tspan font-size="9" dy="3">C</tspan><tspan dy="-3"> (mA)</tspan>', series: [...steps.map(ib => ({ pts: xs.map(v => [v, bjtIC(ib, v, P) * 1e3]), c: 'var(--mute)', w: 1.3, label: si(ib, 'A'), at: .98 })), { pts: xs.map(v => [v, bjtIC(P.IB, v, P) * 1e3]), c: 'var(--metal)', w: 2.6 }, { pts: [[0, P.VCC / P.RC * 1e3], [P.VCC, 0]], c: 'var(--gold)', w: 2, label: 'load line', at: .05 }], pts: [{ x: VCE, y: IC * 1e3, label: 'Q' }], bands: [{ x0: 0, x1: 0.3, c: 'var(--poly)', o: .08 }] });
      const sat = VBE - VCE > 0.4, gm = IC / VTH(300), b = IC / P.IB;
      readouts($('#ro'), [['Region', sat ? '<span class="warn">saturation</span>' : 'active'], ['V<sub>BE</sub>', si(VBE, 'V')], ['V<sub>CE</sub>', si(VCE, 'V')], ['I<sub>C</sub>', si(IC, 'A')], ['I<sub>C</sub>/I<sub>B</sub>', num(b, 4) + (sat ? ' (forced β)' : '')], ['g<sub>m</sub> = I<sub>C</sub>/V<sub>T</sub>', si(gm, 'S')], ['r<sub>π</sub> = β/g<sub>m</sub>', sat ? '—' : si(b / gm, 'Ω')], ['r<sub>o</sub> = V<sub>A</sub>/I<sub>C</sub>', si(P.VA / IC, 'Ω')]]);
    }
  },
  ex: R`
<p><b>Problem.</b> An npn transistor with $\beta = 100$, $V_A = 100$ V and $I_S = 10^{-15}$ A is driven with $I_B = 20\ \mu\text{A}$. Its collector connects through $R_C = 2\ \text{k}\Omega$ to $V_{CC} = 10$ V. Find $I_C$, $V_{CE}$, $V_{BE}$, $g_m$, $r_\pi$ and $r_o$. Then find the largest $R_C$ that keeps it out of saturation.</p>
<ol class="steps">
<li>In active mode, $I_C = \beta I_B (1 + V_{CE}/V_A) = 2\ \text{mA}\times(1 + V_{CE}/100)$, and the load line gives $V_{CE} = 10 - 2000\,I_C$.</li>
<li>Substitute: $V_{CE} = 10 - 4(1 + V_{CE}/100)$, so $1.04\,V_{CE} = 6$ and $V_{CE} = 5.77$ V. Then $I_C = 2.115$ mA.</li>
<li>Base–emitter voltage: $V_{BE} = V_T\ln\frac{I_C}{I_S(1+V_{CE}/V_A)} = 0.02585\ln(2\times10^{12}) = 0.732$ V.</li>
<li>Small-signal: $g_m = 2.115/25.85 = 81.8$ mA/V. The effective $\beta = I_C/I_B = 105.8$, so $r_\pi = 105.8/0.0818 = 1.29\ \text{k}\Omega$, and $r_o = 100/2.115\ \text{mA} = 47.3\ \text{k}\Omega$.</li>
<li>Edge of saturation at $V_{CE} \approx 0.3$ V: $I_C \approx 2\ \text{mA}$, so $R_C < (10 - 0.3)/2\ \text{mA} = 4.85\ \text{k}\Omega$.</li>
</ol>
<p>Raise $R_C$ past 5 kΩ in the simulator and watch the forced β fall below 100.</p>`,
  quiz: [
    { q: 'A BJT is biased at $I_C = 2$ mA. What is $g_m$?', o: ['About 20 mA/V', 'About 77 mA/V', 'About 2 mA/V', 'About 800 mA/V'], a: 1, w: '$g_m = I_C/V_T = 2\\ \\text{mA}/25.9\\ \\text{mV} \\approx 77$ mA/V.' },
    { q: 'With $\\beta = 150$ and $I_C = 1.5$ mA, what is $r_\\pi$?', o: ['About 2.6 kΩ', 'About 100 Ω', 'About 26 kΩ', 'About 150 kΩ'], a: 0, w: '$g_m = 58$ mA/V, so $r_\\pi = 150/0.058 \\approx 2.6\\ \\text{k}\\Omega$.' },
    { q: 'What is the forced β of a saturated transistor compared with β?', o: ['Larger', 'Smaller', 'The same', 'Negative'], a: 1, w: 'In saturation the collector current is limited by the circuit, so $I_C/I_B$ falls below β.' },
    { q: 'How much must $v_{BE}$ rise to multiply $i_C$ by 10?', o: ['About 0.7 V', 'About 60 mV', 'About 18 mV', 'About 6 mV'], a: 1, w: 'The same exponential law as a diode: $V_T \\ln 10 \\approx 60$ mV per decade.' },
    { q: 'A transistor has $V_A = 50$ V and $I_C = 0.5$ mA. What is $r_o$?', o: ['25 kΩ', '100 kΩ', '250 kΩ', '1 MΩ'], a: 1, w: '$r_o = V_A/I_C = 50/0.5\\ \\text{mA} = 100\\ \\text{k}\\Omega$.' }],
  beyond: R`
<p><b>Why β isn't constant.</b> At low currents, recombination in the base–emitter depletion region adds base current with an ideality factor near 2, so β falls. At high currents, high-level injection in the base reduces the collector current's growth. The result is a β that peaks at a medium current, a curve called the Gummel plot when $\log i_C$ and $\log i_B$ are plotted against $v_{BE}$.</p>
<p><b>Heterojunction bipolar transistors.</b> Using silicon-germanium for the base lowers its bandgap, so electrons enter it easily while holes struggle to flow back into the emitter. β rises without heavy base doping, which allows a thin, low-resistance base and transit frequencies above 300 GHz. SiGe HBTs drive many radar and optical-communication chips.</p>
<p><b>Thermal runaway.</b> At constant $v_{BE}$, $i_C$ roughly doubles for every 10 °C rise, and more current means more heating. Power transistors use emitter resistors or bias circuits whose $v_{BE}$ tracks temperature to stop this positive feedback.</p>`
};

// ======================================================================== l-digital.js
// ===================== CMOS inverter VTC =====================
const KN = 250e-6, KP = 100e-6, WLN = 2;
function invOut(vin, P) {
  const kn = KN * WLN, kp = KP * WLN * P.r; let lo = 0, hi = P.VDD;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const f = mosId(vin, m, P.Vtn, kn, 0.05) - mosId(P.VDD - vin, P.VDD - m, P.Vtp, kp, 0.05); if (f > 0) hi = m; else lo = m; }
  const vo = (lo + hi) / 2; return { vo, i: mosId(vin, vo, P.Vtn, kn, 0.05) };
}
L['cmos-vtc'] = {
  t: 'The CMOS inverter: transfer characteristic, switching threshold and noise margins',
  sum: 'Two complementary transistors make a gate that draws no static current and swings rail to rail. Size them, move the switching threshold, and measure how much noise the gate can reject.',
  read: 'the CMOS inverter: circuit operation, voltage transfer characteristic and noise margins',
  body: R`
<p>Stack a PMOS on an NMOS, tie their gates together as the input and their drains together as the output. With the input low, the PMOS is on and the NMOS off: the output is pulled to $V_{DD}$. With the input high, the reverse. In either steady state one transistor is off, so no current flows from $V_{DD}$ to ground. That's why CMOS dominates digital design.</p>
<h3>The voltage transfer characteristic</h3>
<p>Between the extremes, both transistors conduct and the same current must flow through each. Solving $i_{Dn} = i_{Dp}$ for every input gives the VTC: flat at $V_{DD}$, a steep transition, then flat at 0. Static CMOS gives $V_{OH} = V_{DD}$ and $V_{OL} = 0$ exactly.</p>
<h3>Switching threshold</h3>
<p>The switching threshold $V_M$ is where $v_O = v_I$, with both devices in saturation. Equating their square-law currents:</p>
$$V_M = \frac{V_{tn} + r\,(V_{DD} - |V_{tp}|)}{1 + r}, \qquad r = \sqrt{\frac{k_p'(W/L)_p}{k_n'(W/L)_n}}$$
<p>Holes are about 2 to 3 times less mobile than electrons, so a "matched" inverter with $V_M = V_{DD}/2$ needs a PMOS 2 to 3 times wider than the NMOS. A wider PMOS pushes $V_M$ up; a wider NMOS pulls it down.</p>
<h3>Noise margins</h3>
<p>The input thresholds $V_{IL}$ and $V_{IH}$ are the points where the VTC's slope is −1: between them the gate amplifies noise rather than rejecting it. The noise margins are how far a valid logic level can be disturbed before the next gate misreads it:</p>
$$NM_L = V_{IL} - V_{OL}, \qquad NM_H = V_{OH} - V_{IH}$$
<p>A symmetric inverter maximises the smaller of the two. With matched devices and $V_{tn} = |V_{tp}| = V_t$, the square-law model gives $V_{IL} = \tfrac18(3V_{DD} + 2V_t)$ and $NM_L = NM_H$.</p>
<h3>Short-circuit current</h3>
<p>During a transition both transistors are briefly on and current flows straight through. It peaks near $V_M$ and is one reason slow input edges waste power.</p>`,
  sim: {
    intro: 'k′<sub>n</sub> = 250 µA/V², k′<sub>p</sub> = 100 µA/V², (W/L)<sub>n</sub> = 2 and λ = 0.05 V⁻¹. Change the PMOS width ratio to move V<sub>M</sub>.',
    P: { VDD: 1.8, Vtn: 0.5, Vtp: 0.5, r: 2.5 },
    ctl: [
      { k: 'VDD', l: 'Supply V<sub>DD</sub>', min: 0.8, max: 3.3, step: .05, u: 'V' },
      { k: 'Vtn', l: 'NMOS threshold V<sub>tn</sub>', min: 0.2, max: 0.8, step: .01, u: 'V' },
      { k: 'Vtp', l: 'PMOS threshold |V<sub>tp</sub>|', min: 0.2, max: 0.8, step: .01, u: 'V' },
      { k: 'r', l: 'Width ratio (W/L)<sub>p</sub>/(W/L)<sub>n</sub>', min: 0.5, max: 6, log: 1, f: x => num(x, 3) }],
    html: `<div class="twin"><svg id="iv-v" height="320" role="img" aria-label="Inverter transfer characteristic"></svg><svg id="iv-i" height="320" role="img" aria-label="Supply current against input"></svg></div>`,
    run(P) {
      const N = 500, vin = lin(0, P.VDD, N), r = vin.map(v => invOut(v, P)), vo = r.map(q => q.vo);
      let VIL = NaN, VIH = NaN, VM = NaN, gM = 0;
      for (let i = 1; i < N; i++) {
        const sl = (vo[i] - vo[i - 1]) / (vin[i] - vin[i - 1]);
        if (sl <= -1 && isNaN(VIL)) VIL = vin[i - 1];
        if (sl <= -1) VIH = vin[i];
        if (isNaN(VM) && vo[i] <= vin[i]) { VM = vin[i]; gM = sl; }
      }
      const rr = Math.sqrt(KP * P.r / KN), VMa = (P.Vtn + rr * (P.VDD - P.Vtp)) / (1 + rr);
      plot($('#iv-v'), { xr: [0, P.VDD], yr: [0, P.VDD * 1.04], xl: 'v<tspan font-size="9" dy="3">I</tspan><tspan dy="-3"> (V)</tspan>', yl: 'v<tspan font-size="9" dy="3">O</tspan><tspan dy="-3"> (V)</tspan>', series: [{ pts: [[0, 0], [P.VDD, P.VDD]], c: 'var(--mute)', w: 1, dash: '4 4', label: 'v<tspan font-size="9" dy="3">O</tspan><tspan dy="-3"> = v</tspan><tspan font-size="9" dy="3">I</tspan>', at: .95 }, { pts: vin.map((v, i) => [v, vo[i]]), c: 'var(--metal)', w: 2.8 }], bands: [{ x0: 0, x1: VIL, c: 'var(--diff)', o: .1 }, { x0: VIH, x1: P.VDD, c: 'var(--diff)', o: .1 }], vl: [{ x: VIL, label: 'V<tspan font-size="9" dy="3">IL</tspan>' }, { x: VIH, label: 'V<tspan font-size="9" dy="3">IH</tspan>' }], pts: [{ x: VM, y: VM, label: 'V<tspan font-size="9" dy="3">M</tspan>' }] });
      const im = Math.max(...r.map(q => q.i));
      plot($('#iv-i'), { xr: [0, P.VDD], yr: [0, im * 1.15e6 || 1], xl: 'v<tspan font-size="9" dy="3">I</tspan><tspan dy="-3"> (V)</tspan>', yl: 'current through the stack (µA)', series: [{ pts: vin.map((v, i) => [v, r[i].i * 1e6]), c: 'var(--poly)', w: 2.6, fill: 1, label: 'short-circuit current', at: .6 }], vl: [{ x: VM, label: 'V<tspan font-size="9" dy="3">M</tspan>' }] });
      readouts($('#ro'), [['Switching threshold V<sub>M</sub>', si(VM, 'V') + ` (formula ${si(VMa, 'V')})`], ['V<sub>IL</sub>, V<sub>IH</sub>', `${si(VIL, 'V')}, ${si(VIH, 'V')}`], ['NM<sub>L</sub>', si(VIL, 'V')], ['NM<sub>H</sub>', si(P.VDD - VIH, 'V')], ['Gain at V<sub>M</sub>', num(gM, 3) + ' V/V'], ['Peak short-circuit current', si(im, 'A')], ['Symmetry', Math.abs(VM - P.VDD / 2) < 0.03 * P.VDD ? '<span class="good">V<sub>M</sub> is near V<sub>DD</sub>/2</span>' : VM > P.VDD / 2 ? 'skewed high: PMOS is relatively stronger' : 'skewed low: NMOS is relatively stronger', 'wide']]);
    }
  },
  ex: R`
<p><b>Problem.</b> An inverter has $V_{DD} = 1.8$ V, $V_{tn} = |V_{tp}| = 0.5$ V, $k_n' = 250\ \mu\text{A/V}^2$ and $k_p' = 100\ \mu\text{A/V}^2$, with $(W/L)_n = 2$. Find $V_M$ for $(W/L)_p = 2$ and for $(W/L)_p = 5$. For the matched case, estimate the noise margins.</p>
<ol class="steps">
<li>Equal widths: $r = \sqrt{100/250} = 0.632$, so $V_M = \frac{0.5 + 0.632(1.8 - 0.5)}{1.632} = \frac{1.322}{1.632} = 0.81$ V, below the 0.9 V midpoint because the NMOS is stronger.</li>
<li>PMOS 2.5 times wider: $r = \sqrt{(100\times5)/(250\times2)} = 1$, so $V_M = (0.5 + 1.3)/2 = 0.90$ V exactly.</li>
<li>Matched noise margins: $V_{IL} = \tfrac18(3\times1.8 + 2\times0.5) = 0.80$ V, so $NM_L = 0.80$ V, and by symmetry $V_{IH} = 1.0$ V and $NM_H = 0.80$ V.</li>
</ol>
<p>The simulator includes λ, so its $V_{IL}$ and $V_{IH}$ differ slightly from the square-law formula.</p>`,
  quiz: [
    { q: 'Why does a static CMOS inverter draw no current in either steady state?', o: ['Its transistors are tiny', 'One of the two transistors is always off', 'The supply is disconnected', 'The output is floating'], a: 1, w: 'With the input at a rail, either the NMOS or the PMOS is cut off, breaking the path from $V_{DD}$ to ground.' },
    { q: 'Making the PMOS wider moves $V_M$…', o: ['Down', 'Up', 'Nowhere', 'To exactly 0'], a: 1, w: 'A stronger pull-up needs a higher input to be overcome, so $V_M$ rises.' },
    { q: 'Why is the PMOS usually made wider than the NMOS?', o: ['Holes have lower mobility than electrons', 'PMOS has a higher threshold', 'It reduces leakage', 'To lower the input capacitance'], a: 0, w: '$k_p\' \\approx k_n\'/2.5$, so the PMOS needs more width for the same current.' },
    { q: 'Where on the VTC are $V_{IL}$ and $V_{IH}$ defined?', o: ['Where $v_O = v_I$', 'Where the slope is −1', 'At the rails', 'Where the current is zero'], a: 1, w: 'Beyond those points the gain exceeds 1 and noise is amplified.' },
    { q: 'When does short-circuit current flow?', o: ['When the input is at $V_{DD}$', 'When both transistors are on during a transition', 'Only in NMOS logic', 'Never in CMOS'], a: 1, w: 'For inputs between $V_{tn}$ and $V_{DD} - |V_{tp}|$, both devices conduct.' }],
  beyond: R`
<p><b>Regeneration.</b> Gain greater than 1 in the transition region is what makes digital logic robust. A noisy level passed through a chain of inverters gets pushed back towards a clean rail at every stage. An analog signal can't do that, which is the basic reason digital systems scale and analog ones need careful design.</p>
<p><b>Beyond the inverter.</b> A static CMOS gate with $n$ inputs uses a pull-down network of NMOS devices and a complementary pull-up of PMOS devices. A NAND puts NMOS in series and PMOS in parallel, so its series NMOS must be wider. This is why NAND gates are preferred over NOR gates in CMOS: NOR stacks the slower PMOS devices in series.</p>
<p><b>Near-threshold operation.</b> Lower $V_{DD}$ towards $V_t$ and the inverter still works, with a VTC that becomes exponential rather than square-law. Gates have been demonstrated below 100 mV. Energy per operation is lowest near threshold, at the cost of speed, which suits sensors and wearables.</p>`
};

// ===================== Delay and power =====================
function gate(P, VDD = P.VDD) {
  const n = 1.4, vt = VTH(300);
  const idn = 0.5 * KN * P.WLn * Math.max(0, VDD - P.Vt) ** 2, idp = 0.5 * KP * P.WLn * P.r * Math.max(0, VDD - P.Vt) ** 2;
  const tHL = 0.69 * 0.75 * VDD / idn * P.CL, tLH = 0.69 * 0.75 * VDD / idp * P.CL;
  const Ioff = KN * P.WLn * 2 * n * vt * vt * Math.exp(-P.Vt / (n * vt));
  return { tHL, tLH, tp: (tHL + tLH) / 2, E: P.CL * VDD * VDD, Pdyn: P.a * P.CL * VDD * VDD * P.f, Pleak: VDD * Ioff, Ioff };
}
L['delay-power'] = {
  t: 'Propagation delay, power and the energy–delay trade-off',
  sum: 'How fast an inverter switches a load, where a chip\'s power goes, and why lowering the supply saves energy until leakage and slowness fight back.',
  read: 'dynamic operation of the CMOS inverter: propagation delay, dynamic power and the power–delay and energy–delay products',
  body: R`
<p>Every gate output drives a capacitance $C_L$: the next gates' inputs, its own drains and the wiring. Switching means charging or discharging it through a transistor.</p>
<h3>Propagation delay</h3>
<p>The propagation delay is the time from the input crossing 50% to the output crossing 50%. Model the switching transistor as an equivalent resistance $R_{eq}$ discharging $C_L$:</p>
$$t_{PHL} = 0.69\,R_{N}C_L, \qquad t_{PLH} = 0.69\,R_{P}C_L, \qquad t_P = \tfrac12(t_{PHL} + t_{PLH})$$
<p>Averaging the transistor's current over the output swing gives a useful estimate $R_{eq} \approx \frac{3}{4}\frac{V_{DD}}{I_{D,sat}}$, with $I_{D,sat}$ the saturation current at $v_{GS} = V_{DD}$. Wider transistors lower $R_{eq}$ but add their own capacitance, which is why sizing chains of gates is an optimisation problem.</p>
<h3>Dynamic power</h3>
<p>Each full charge-and-discharge cycle takes $C_LV_{DD}^2$ from the supply: half is lost in the PMOS while charging, the other half in the NMOS while discharging. With clock frequency $f$ and activity factor $\alpha$ (the fraction of cycles in which the node switches):</p>
$$P_{dyn} = \alpha\,C_L V_{DD}^2 f$$
<p>The quadratic dependence on $V_{DD}$ is why supply voltages have fallen from 5 V to below 1 V.</p>
<h3>Leakage power</h3>
<p>An "off" transistor still conducts its subthreshold current, $I_{off} \propto e^{-V_t/nV_T}$, giving $P_{leak} = V_{DD}I_{off}$ per gate, whether the gate switches or not. Lowering $V_t$ speeds the gate up but raises leakage exponentially.</p>
<h3>The energy–delay product</h3>
<p>Lowering $V_{DD}$ cuts the energy per operation as $V_{DD}^2$ but slows the gate, sharply as $V_{DD}$ approaches $V_t$. The <em>energy–delay product</em> $E \cdot t_P$ has a minimum at a supply a few times $V_t$: the best compromise when you care about both speed and battery life.</p>`,
  sim: {
    intro: 'A single inverter driving C<sub>L</sub>, using square-law drive current and a subthreshold leakage model (n = 1.4). Totals for a million gates show what the numbers mean at chip scale. Device values are illustrative.',
    P: { VDD: 1.2, Vt: 0.4, CL: 10e-15, WLn: 2, r: 2.5, a: 0.1, f: 1e9 },
    ctl: [
      { k: 'VDD', l: 'Supply V<sub>DD</sub>', min: 0.5, max: 2.5, step: .01, u: 'V' },
      { k: 'Vt', l: 'Threshold V<sub>t</sub> (both devices)', min: 0.15, max: 0.6, step: .01, u: 'V' },
      { k: 'CL', l: 'Load capacitance C<sub>L</sub>', min: 1e-15, max: 100e-15, log: 1, u: 'F' },
      { k: 'WLn', l: 'NMOS W/L', min: 1, max: 20, log: 1, f: x => num(x, 3) },
      { k: 'r', l: 'PMOS/NMOS width ratio', min: 1, max: 4, step: .1, f: x => num(x, 3) },
      { k: 'a', l: 'Activity factor α', min: 0.01, max: 0.5, step: .01, f: x => num(x, 3) },
      { k: 'f', l: 'Clock frequency', min: 1e7, max: 5e9, log: 1, u: 'Hz' }],
    html: `<div class="twin"><svg id="dp-t" height="300" role="img" aria-label="Delay against supply voltage"></svg><svg id="dp-e" height="300" role="img" aria-label="Energy-delay product against supply voltage"></svg></div>`,
    run(P) {
      const g = gate(P), vs = lin(P.Vt + 0.08, 2.5, 160).filter(v => v >= 0.3), gs = vs.map(v => gate(P, v));
      plot($('#dp-t'), { xr: [0.3, 2.5], yr: [1, 1e5], ylog: 1, xl: 'V<tspan font-size="9" dy="3">DD</tspan><tspan dy="-3"> (V)</tspan>', yl: 'delay t<tspan font-size="9" dy="3">P</tspan><tspan dy="-3"> (ps)</tspan>', series: [{ pts: vs.map((v, i) => [v, gs[i].tp * 1e12]), c: 'var(--metal)', w: 2.6, label: 't<tspan font-size="9" dy="3">P</tspan>', at: .9 }, { pts: vs.map((v, i) => [v, gs[i].E * 1e15 * 10]), c: 'var(--gold)', w: 2, dash: '6 4', label: 'energy (×10 fJ scale)', at: .75 }], vl: [{ x: P.Vt, label: 'V<tspan font-size="9" dy="3">t</tspan>' }], pts: [{ x: P.VDD, y: g.tp * 1e12 }] });
      const edp = gs.map(q => q.E * q.tp), mn = Math.min(...edp), vmin = vs[edp.indexOf(mn)];
      plot($('#dp-e'), { xr: [0.3, 2.5], yr: [0.8, 100], ylog: 1, xl: 'V<tspan font-size="9" dy="3">DD</tspan><tspan dy="-3"> (V)</tspan>', yl: 'energy × delay (relative)', series: [{ pts: vs.map((v, i) => [v, edp[i] / mn]), c: 'var(--diff)', w: 2.6 }], pts: [{ x: vmin, y: 1, c: 'var(--diff)', label: `minimum at ${num(vmin, 3)} V` }, { x: P.VDD, y: g.E * g.tp / mn }] });
      const M = 1e6;
      readouts($('#ro'), [['t<sub>PHL</sub>, t<sub>PLH</sub>', `${si(g.tHL, 's')}, ${si(g.tLH, 's')}`], ['Average t<sub>P</sub>', si(g.tp, 's')], ['Energy per transition C<sub>L</sub>V<sub>DD</sub>²', si(g.E, 'J')], ['Dynamic power per gate', si(g.Pdyn, 'W')], ['Leakage per gate', si(g.Pleak, 'W')], ['For a million gates', `${si(g.Pdyn * M, 'W')} dynamic + ${si(g.Pleak * M, 'W')} leakage`, 'wide'], ['Leakage share', num(g.Pleak / (g.Pleak + g.Pdyn) * 100, 3) + ' %'], ['Clock period vs delay', `${si(1 / P.f, 's')} period = ${num(1 / P.f / g.tp, 3)} gate delays`]]);
    }
  },
  ex: R`
<p><b>Problem.</b> An inverter has $V_{DD} = 1.2$ V, $V_t = 0.4$ V, $k_n' = 250\ \mu\text{A/V}^2$, $(W/L)_n = 2$ and a PMOS sized for equal currents. It drives $C_L = 10$ fF. Find $t_P$, the energy per transition, and the dynamic power at $f = 1$ GHz with $\alpha = 0.1$. Repeat the delay and energy at $V_{DD} = 0.8$ V.</p>
<ol class="steps">
<li>Drive current: $I_{D,sat} = \tfrac12 \times 250\times10^{-6} \times 2 \times (1.2 - 0.4)^2 = 160\ \mu\text{A}$.</li>
<li>Equivalent resistance: $R_{eq} = \tfrac34 \times 1.2/160\ \mu\text{A} = 5.63\ \text{k}\Omega$, so $t_P = 0.69 \times 5.63\ \text{k}\Omega \times 10\ \text{fF} = 38.8$ ps.</li>
<li>Energy per transition: $C_LV_{DD}^2 = 10\ \text{fF} \times 1.44 = 14.4$ fJ. Dynamic power: $0.1 \times 14.4\ \text{fJ} \times 10^9 = 1.44\ \mu\text{W}$ per gate, or 1.44 W for a million gates.</li>
<li>At 0.8 V: $I_{D,sat} = 40\ \mu\text{A}$, $R_{eq} = 15\ \text{k}\Omega$, $t_P = 104$ ps, 2.7 times slower. Energy falls to 6.4 fJ, 2.25 times less. The energy–delay product got slightly worse, which tells you 1.2 V sits close to this gate's optimum.</li>
</ol>`,
  quiz: [
    { q: 'Halving $V_{DD}$ (ignoring the delay) changes the dynamic power at a fixed frequency by…', o: ['Half', 'A quarter', 'Nothing', 'Double'], a: 1, w: '$P_{dyn} \\propto V_{DD}^2$.' },
    { q: 'How much energy does charging $C_L$ to $V_{DD}$ draw from the supply?', o: ['$\\tfrac12 C_LV_{DD}^2$', '$C_LV_{DD}^2$', '$2C_LV_{DD}^2$', 'None'], a: 1, w: 'The supply delivers $C_LV_{DD}^2$; half is stored on the capacitor and half is dissipated in the PMOS.' },
    { q: 'Why does the delay rise sharply as $V_{DD}$ approaches $V_t$?', o: ['The capacitance grows', 'The drive current, set by $(V_{DD} - V_t)$, collapses', 'Leakage rises', 'The activity factor rises'], a: 1, w: 'With little overdrive the transistor barely conducts, so charging the load takes far longer.' },
    { q: 'What does the activity factor α represent?', o: ['The supply efficiency', 'The fraction of clock cycles in which a node switches', 'The ratio of PMOS to NMOS width', 'The leakage fraction'], a: 1, w: 'Most nodes don\'t switch every cycle; α is typically 0.05 to 0.3 for logic.' },
    { q: 'Lowering $V_t$ by 100 mV with $n = 1.4$ multiplies leakage by about…', o: ['1.5', '3', '16', '1000'], a: 2, w: '$e^{0.1/(1.4\\times0.0259)} = e^{2.76} \\approx 16$.' }],
  beyond: R`
<p><b>Logical effort.</b> When a gate drives a big load through a chain of gates, the fastest design makes every stage carry the same effort, roughly a fan-out of 4 each. This method, called logical effort, sizes whole paths with pencil-and-paper accuracy, and is the basis of how synthesis tools think about delay.</p>
<p><b>Dynamic voltage and frequency scaling.</b> Phones and laptops change $V_{DD}$ and $f$ together hundreds of times a second: full voltage for a burst of work, then down to the lowest voltage that meets the deadline. Because energy scales as $V_{DD}^2$, finishing just in time at low voltage beats racing at high voltage and idling.</p>
<p><b>Power gating.</b> Leakage flows whenever the block is powered, even when idle. Modern chips insert high-$V_t$ "sleep" transistors between blocks and the supply, and switch whole cores off when unused. That makes leakage nearly zero, at the cost of wake-up time and lost state.</p>`
};

// ===================== VLSI fabrication =====================
const FAB = [
  ['Start with a p-type wafer', 'A lightly doped p-type silicon wafer, about 10<sup>15</sup> boron atoms per cm³, polished flat. Its surface will become the body of every NMOS transistor.'],
  ['Form the n-well', 'Photoresist is spun on, exposed through the first mask and developed, leaving an opening over the area that will hold the PMOS. Phosphorus is implanted through the opening, then driven deeper at high temperature, forming a lightly doped n-type well: the PMOS body.'],
  ['Shallow trench isolation', 'Trenches are etched between the future transistors, filled with deposited oxide and polished flat by chemical-mechanical polishing. The silicon left exposed is the <i>active</i> area, where transistors will sit.'],
  ['Grow the gate oxide', 'A thin, very clean oxide is grown on the active areas, about 1 nm to 3 nm thick in modern processes (or a high-κ stack). Its thickness sets C<sub>ox</sub>, and so the transistors\' drive.'],
  ['Deposit and pattern the polysilicon gates', 'Polysilicon is deposited over the whole wafer and etched through the gate mask. The gate\'s width on the wafer is the channel length L, the smallest feature on the chip.'],
  ['n+ source and drain implant', 'A mask exposes the NMOS area and the well contact for an arsenic implant. The gate blocks the implant from the channel, so source and drain line up with the gate edges automatically. This self-alignment is what makes short channels manufacturable.'],
  ['p+ source and drain implant', 'The complementary mask exposes the PMOS and the substrate contact for a boron implant. An anneal activates both implants, and a thin silicide is formed on top to lower contact resistance.'],
  ['Contacts and metal 1', 'A thick dielectric is deposited, contact holes are etched down to the silicon and filled with tungsten, and the first metal layer is patterned. Metal 1 connects the NMOS source to ground through the substrate contact, and the PMOS source to V<sub>DD</sub> through the well contact.'],
  ['Via and metal 2', 'A second dielectric, a via and a metal 2 line join the two drains. The CMOS inverter is complete: the two gates are the input, the joined drains the output. Real chips stack ten or more metal layers above this.']];
L['fabrication'] = {
  t: 'How a CMOS chip is made: from bare wafer to a working inverter',
  sum: 'Step through the process that builds an inverter, layer by layer, and see how each mask in the layout becomes a physical structure in the silicon.',
  read: 'IC fabrication steps, the CMOS process flow and integrated devices',
  body: R`
<p>An integrated circuit is built in two halves. The <em>front end</em> makes the transistors in the silicon; the <em>back end</em> builds the wiring above them. Almost every step repeats one pattern, called photolithography:</p>
<ol><li>Coat the wafer with light-sensitive photoresist.</li><li>Expose it through a mask carrying one layer of the layout.</li><li>Develop it, leaving resist where the pattern should be protected.</li><li>Etch, implant or deposit through the openings.</li><li>Strip the resist.</li></ol>
<h3>The basic tools</h3>
<ul>
<li><b>Oxidation</b> grows silicon dioxide by heating the wafer in oxygen or steam. The gate oxide is the most critical oxide on the chip.</li>
<li><b>Ion implantation</b> fires dopant ions into the silicon at a controlled energy and dose, then an anneal repairs the crystal and activates them.</li>
<li><b>Deposition</b> lays down films such as polysilicon, dielectrics and metals, by chemical vapour deposition (CVD) or sputtering.</li>
<li><b>Etching</b> removes material. Plasma (dry) etching cuts the near-vertical walls that small features need.</li>
<li><b>Chemical-mechanical polishing</b> (CMP) planarises each layer so the next can be patterned accurately.</li>
</ul>
<h3>Layout and masks</h3>
<p>A designer draws the circuit as overlapping polygons on layers: well, active, poly, n+ select, p+ select, contact, metal and via. Each layer becomes a mask. A transistor exists wherever poly crosses active; its $W$ is the width of active under the gate and its $L$ is the width of the poly line. <em>Design rules</em> set minimum widths, spacings and overlaps, often in units of λ, half the minimum feature size, so a layout can move between processes.</p>
<h3>Why self-alignment matters</h3>
<p>The source and drain are implanted <em>after</em> the gate is patterned, using the gate itself as the mask. However the masks are misaligned, the source and drain always stop exactly at the gate's edges. Without this, the overlap capacitance and the effective channel length would vary from chip to chip.</p>`,
  sim: {
    intro: 'Move through the process one step at a time. The top view is the layout the designer draws; the cross-section is what that layout becomes in silicon, cut along the dashed line. The newest layer is outlined.',
    P: { st: 0 },
    ctl: [{ k: 'st', l: 'Process step', min: 0, max: 8, step: 1, f: x => `${Math.round(x) + 1} of 9: ${FAB[Math.round(x)][0]}` }],
    html: `<div class="fabnav"><button class="btn" id="fab-prev">Previous step</button><button class="btn" id="fab-next">Next step</button></div><svg id="fb-t" viewBox="0 0 800 210" role="img" aria-label="Layout top view"></svg><svg id="fb-x" viewBox="0 0 800 330" role="img" aria-label="Process cross-section"></svg>`,
    mount(P, el, set) {
      const go = d => set('st', clamp(Math.round(P.st) + d, 0, 8));
      $('#fab-prev', el).addEventListener('click', () => go(-1));
      $('#fab-next', el).addEventListener('click', () => go(1));
    },
    run(P) {
      const st = Math.round(P.st), col = { sub: '#c9b8dd', well: '#9fd3b3', ox: '#b9d3ee', gox: '#6f9fd8', poly: '#e5484d', np: '#2f9e6b', pp: '#d9a13b', ild: '#b9d3ee', w: '#8a8f98', m1: '#4f7fe0', m2: '#9b6bd6' };
      const hi = s => s === st ? ' stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 3"' : '';
      const R2 = (x0, x1, y0, y1, c, s, extra = '') => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${c}"${hi(s)} ${extra}/>`;
      const sti = [[20, 55], [315, 335], [375, 425], [685, 705], [745, 780]];
      const nS = [60, 160], nD = [220, 310], pS = [430, 530], pD = [590, 680], ptap = [335, 375], ntap = [705, 745], gN = [160, 220], gP = [530, 590];
      const cts = [110, 265, 355, 480, 635, 725];
      let x = R2(20, 780, 150, 320, col.sub, 0);
      if (st >= 1) x += `<path d="M400 150V245Q400 260 415 260H780V150Z" fill="${col.well}"${hi(1)}/>`;
      if (st >= 2) sti.forEach(([a, b]) => x += R2(a, b, 150, 186, col.ox, 2));
      if (st >= 3) [gN, gP].forEach(([a, b]) => x += R2(a, b, 145, 150, col.gox, 3));
      if (st >= 4) [gN, gP].forEach(([a, b]) => x += R2(a, b, 116, 145, col.poly, 4));
      if (st >= 5) [nS, nD, ntap].forEach(([a, b]) => x += `<path d="M${a} 150V166Q${a} 174 ${a + 8} 174H${b - 8}Q${b} 174 ${b} 166V150Z" fill="${col.np}"${hi(5)}/>`);
      if (st >= 6) [pS, pD, ptap].forEach(([a, b]) => x += `<path d="M${a} 150V166Q${a} 174 ${a + 8} 174H${b - 8}Q${b} 174 ${b} 166V150Z" fill="${col.pp}"${hi(6)}/>`);
      if (st >= 7) { x += R2(20, 780, 74, 116, col.ild, 7, 'opacity=".45"') + R2(20, 160, 116, 150, col.ild, 7, 'opacity=".45"') + R2(220, 530, 116, 150, col.ild, 7, 'opacity=".45"') + R2(590, 780, 116, 150, col.ild, 7, 'opacity=".45"'); cts.forEach(c => x += R2(c - 7, c + 7, 74, 150, col.w, 7) + R2(c - 22, c + 22, 56, 74, col.m1, 7)); }
      if (st >= 8) { x += R2(20, 780, 30, 56, col.ild, 8, 'opacity=".35"') + [265, 635].map(c => R2(c - 7, c + 7, 36, 56, col.w, 8)).join('') + R2(250, 650, 18, 36, col.m2, 8); }
      const lab = [[140, 300, 'p-type substrate'], st >= 1 ? [620, 238, 'n-well'] : null, st >= 4 ? [190, 110, 'NMOS gate'] : null, st >= 4 ? [560, 110, 'PMOS gate'] : null, st >= 5 ? [110, 196, 'n+'] : null, st >= 5 ? [265, 196, 'n+'] : null, st >= 6 ? [480, 196, 'p+'] : null, st >= 6 ? [635, 196, 'p+'] : null, st >= 2 && st < 7 ? [400, 205, 'trench oxide'] : null, st >= 7 ? [110, 50, 'GND'] : null, st >= 7 ? [355, 50, 'GND'] : null, st >= 7 ? [480, 50, 'V<tspan font-size="9" dy="3">DD</tspan>'] : null, st >= 7 ? [725, 50, 'V<tspan font-size="9" dy="3">DD</tspan>'] : null, st >= 8 ? [450, 14, 'output (metal 2)'] : null].filter(Boolean);
      $('#fb-x').innerHTML = x + `<g font-family="Inter,sans-serif" font-size="12.5" fill="var(--on-chip, var(--ink))" text-anchor="middle" paint-order="stroke" stroke="var(--chip-halo, var(--bg))" stroke-width="3">${lab.map(([a, b, t]) => `<text x="${a}" y="${b}">${t}</text>`).join('')}</g>`;
      // top view (layout)
      let t = `<rect x="20" y="10" width="760" height="190" fill="var(--panel)"/>`;
      if (st >= 1) t += `<rect x="400" y="18" width="372" height="174" fill="${col.well}" opacity=".45"${hi(1)}/>`;
      if (st >= 2) [[55, 315], [335, 375], [425, 685], [705, 745]].forEach(([a, b]) => t += `<rect x="${a}" y="${a === 335 || a === 705 ? 92 : 62}" width="${b - a}" height="${a === 335 || a === 705 ? 46 : 106}" fill="${col.np}" opacity=".25" stroke="${col.np}"${hi(2)}/>`);
      if (st >= 4) t += [gN, gP].map(([a, b]) => `<rect x="${a + 15}" y="38" width="${b - a - 30}" height="140" fill="${col.poly}" opacity=".85"${hi(4)}/>`).join('') + `<rect x="175" y="170" width="400" height="16" fill="${col.poly}" opacity=".85"${hi(4)}/>`;
      if (st >= 5) t += `<rect x="48" y="54" width="274" height="122" fill="none" stroke="${col.np}" stroke-width="2" stroke-dasharray="6 3"/><rect x="698" y="84" width="54" height="62" fill="none" stroke="${col.np}" stroke-width="2" stroke-dasharray="6 3"/>`;
      if (st >= 6) t += `<rect x="418" y="54" width="274" height="122" fill="none" stroke="${col.pp}" stroke-width="2.4" stroke-dasharray="6 3"/><rect x="328" y="84" width="54" height="62" fill="none" stroke="${col.pp}" stroke-width="2.4" stroke-dasharray="6 3"/>`;
      if (st >= 7) t += cts.map(c => `<rect x="${c - 7}" y="108" width="14" height="14" fill="${col.w}"${hi(7)}/>`).join('') + `<rect x="88" y="100" width="290" height="30" fill="${col.m1}" opacity=".35"${hi(7)}/><rect x="458" y="100" width="290" height="30" fill="${col.m1}" opacity=".35"${hi(7)}/>`;
      if (st >= 8) t += `<rect x="250" y="140" width="400" height="18" fill="${col.m2}" opacity=".7"${hi(8)}/><rect x="258" y="112" width="14" height="40" fill="${col.m2}" opacity=".7"/><rect x="628" y="112" width="14" height="40" fill="${col.m2}" opacity=".7"/>`;
      t += `<line x1="20" y1="115" x2="780" y2="115" stroke="var(--ink)" stroke-dasharray="3 4" opacity=".5"/><g font-family="Inter,sans-serif" font-size="12" fill="var(--ink)">${st >= 4 ? '<text x="380" y="200" text-anchor="middle">poly joins both gates: the input</text>' : '<text x="400" y="200" text-anchor="middle" fill="var(--mute)">layout (top view)</text>'}</g>`;
      $('#fb-t').innerHTML = t;
      const masks = [0, 1, 2, 2, 3, 4, 5, 7, 9][st];
      readouts($('#ro'), [['Step', `${st + 1} of 9`], ['Masks used so far', String(masks)], ['What happens', FAB[st][1], 'wide']]);
    }
  },
  ex: R`
<p><b>Problem.</b> A layout has an NMOS whose active area is 0.6 µm wide, crossed by a polysilicon line 0.13 µm wide. The process has an oxide thickness of 2.5 nm and $\mu_n = 350\ \text{cm}^2/\text{V}\cdot\text{s}$. Find $W$, $L$, $C_{ox}$, the total gate capacitance and $k_n'(W/L)$. If the poly is misaligned 20 nm to the right, what changes?</p>
<ol class="steps">
<li>Dimensions: $W = 0.6\ \mu\text{m}$ (active width under the gate), $L = 0.13\ \mu\text{m}$ (poly width).</li>
<li>Oxide capacitance: $C_{ox} = \epsilon_{ox}/t_{ox} = 3.45\times10^{-13}/2.5\times10^{-7} = 1.38\ \mu\text{F/cm}^2 = 13.8\ \text{fF}/\mu\text{m}^2$.</li>
<li>Gate capacitance: $WLC_{ox} = 0.6 \times 0.13 \times 13.8 = 1.08$ fF.</li>
<li>Process parameter: $k_n' = 350 \times 1.38\times10^{-6} = 483\ \mu\text{A/V}^2$, so $k_n'W/L = 483 \times 4.6 = 2.2$ mA/V².</li>
<li>Misalignment: nothing changes. The source and drain are implanted after the gate, using it as the mask, so they move with it. This is self-alignment at work.</li>
</ol>`,
  quiz: [
    { q: 'On a layout, what defines a MOSFET\'s channel length $L$?', o: ['The width of the active area', 'The width of the polysilicon line where it crosses active', 'The metal width', 'The well depth'], a: 1, w: 'The gate is the poly crossing active, and $L$ is the poly\'s width.' },
    { q: 'Why are source and drain implanted after the gate is formed?', o: ['To save a mask', 'So the gate masks the channel and the junctions self-align to its edges', 'Because implants damage metal', 'To make the oxide thicker'], a: 1, w: 'Self-alignment removes the effect of mask misalignment on the channel.' },
    { q: 'In an n-well process, where does the PMOS sit?', o: ['In the p-type substrate', 'Inside the n-well', 'On top of the metal', 'In the trench oxide'], a: 1, w: 'The PMOS needs an n-type body, which the n-well provides.' },
    { q: 'What is shallow trench isolation for?', o: ['Connecting transistors', 'Electrically separating neighbouring transistors', 'Forming the gate', 'Doping the channel'], a: 1, w: 'Oxide-filled trenches stop current leaking between adjacent devices.' },
    { q: 'Why do the substrate and well need contacts tied to GND and VDD?', o: ['For decoration', 'To fix the body voltages and prevent latch-up', 'To lower $C_{ox}$', 'To set $V_t$ to zero'], a: 1, w: 'Floating bodies would let parasitic BJTs turn on; solid taps keep them off.' }],
  beyond: R`
<p><b>Latch-up.</b> The n+ and p+ regions, the well and the substrate together form a parasitic pnpn thyristor between $V_{DD}$ and ground. If a current spike turns it on, it latches and can destroy the chip. Frequent well and substrate taps, guard rings and trench isolation keep its two parasitic BJTs from switching on, which is why design rules limit how far any transistor can be from a tap.</p>
<p><b>Lithography's limits.</b> The smallest printable feature is about $k_1\lambda/NA$, where λ is the light's wavelength and NA the lens's numerical aperture. Deep-ultraviolet scanners at 193 nm, immersed in water, reach about 40 nm half-pitch; smaller features need several exposures per layer, or extreme-ultraviolet light at 13.5 nm, which is absorbed by air and glass and so uses mirrors in a vacuum.</p>
<p><b>Modern front ends.</b> FinFET and gate-all-around processes replace the planar channel with vertical fins or stacked nanosheets, use metal gates on high-κ dielectrics instead of polysilicon on SiO₂, and often form the gate last, replacing a dummy poly gate after the high-temperature steps. The basic logic of masks, implants and self-alignment remains the same.</p>`
};

// ======================================================================== l-opamps.js
// ---------- complex helpers ----------
const cx = (re, im = 0) => ({ re, im });
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const cabs = a => Math.hypot(a.re, a.im);
const carg = a => Math.atan2(a.im, a.re);

// ===================== Ideal op amp =====================
L['opamp-ideal'] = {
  t: 'The ideal op amp and its basic circuits',
  sum: 'Infinite gain, infinite input resistance and zero output resistance turn op-amp analysis into two quick rules. This lesson applies them to the five circuits every later chapter reuses.',
  read: 'the ideal op amp, the inverting and noninverting configurations, the difference amplifier and the integrator',
  body: R`
<p>An op amp amplifies the <em>difference</em> between its two inputs: $v_O = A(v_+ - v_-)$. The ideal op amp has an open-loop gain $A \to \infty$, draws no input current, has zero output resistance and works at every frequency. No real op amp is ideal, but with negative feedback the circuit's behaviour depends almost entirely on the resistors around it. That's the whole reason op amps are useful.</p>
<h3>The two rules</h3>
<p>With negative feedback and a finite output voltage, $v_+ - v_- = v_O / A \to 0$. So:</p>
<ol><li><b>Virtual short.</b> The two inputs sit at the same voltage. If $v_+$ is grounded, $v_-$ is a <em>virtual ground</em>.</li><li><b>No input current.</b> Current arriving at an input node must leave through the external components.</li></ol>
<p>The virtual short is not a real connection. It only holds while feedback is working, which means the output must not be saturated against a supply rail.</p>
<h3>Inverting amplifier</h3>
<p>The input drives $R_1$ into the virtual ground, so $i = v_I/R_1$. That current has nowhere to go but through $R_2$:</p>
$$G = \frac{v_O}{v_I} = -\frac{R_2}{R_1}, \qquad R_{in} = R_1$$
<h3>Noninverting amplifier</h3>
<p>Now the input drives $v_+$ directly, and $R_1$, $R_2$ divide the output back to $v_-$:</p>
$$G = 1 + \frac{R_2}{R_1}, \qquad R_{in} \to \infty$$
<p>With $R_2 = 0$ and $R_1$ removed it becomes the voltage follower, $G = 1$: a buffer that copies a voltage without loading the source.</p>
<h3>Weighted summer</h3>
<p>Several inputs feed the same virtual ground through their own resistors, and their currents add in $R_f$:</p>
$$v_O = -R_f\left(\frac{v_1}{R_1} + \frac{v_2}{R_2} + \cdots\right)$$
<h3>Difference amplifier</h3>
<p>One op amp with four resistors gives $v_O = \frac{R_2}{R_1}(v_2 - v_1)$, but only when $R_4/R_3 = R_2/R_1$. Any mismatch lets the common-mode voltage leak to the output. The common-mode rejection ratio (CMRR) measures how well the circuit ignores it.</p>
<h3>Integrator</h3>
<p>Replace $R_2$ with a capacitor $C$. The current $v_I/R$ charges $C$, so</p>
$$v_O(t) = -\frac{1}{RC}\int_0^t v_I\,dt + v_O(0)$$
<p>A square wave in gives a triangle out. At DC the capacitor is an open circuit and the gain is unlimited, so any input offset drives the output into a rail. Real integrators put a large resistor across $C$ to cap the DC gain.</p>`,
  sim: {
    intro: 'Pick a circuit, then change the resistors, the input and the supply. The plot shows two periods of a 1 kHz input. The output stops 1 V short of each supply rail, as many real op amps do.',
    P: { cfg: 'inv', R1: 10e3, R2: 47e3, A: 0.5, VCC: 12, C: 10e-9, vcm: 2, mm: 0 },
    ctl: [
      { k: 'cfg', l: 'Circuit', opt: [['inv', 'Inverting amplifier'], ['non', 'Noninverting amplifier'], ['sum', 'Weighted summer (two inputs)'], ['diff', 'Difference amplifier'], ['int', 'Integrator (square-wave input)']] },
      { k: 'R1', l: 'R<sub>1</sub>', min: 1e3, max: 100e3, log: 1, u: 'Ω' },
      { k: 'R2', l: 'R<sub>2</sub> (or R<sub>f</sub>)', min: 1e3, max: 1e6, log: 1, u: 'Ω' },
      { k: 'A', l: 'Input amplitude (peak)', min: 0.02, max: 3, step: .01, u: 'V' },
      { k: 'VCC', l: 'Supplies ±V<sub>CC</sub>', min: 3, max: 15, step: .5, u: 'V' },
      { k: 'C', l: 'Integrator C', min: 1e-9, max: 1e-6, log: 1, u: 'F' },
      { k: 'vcm', l: 'Difference amp: common-mode input', min: 0, max: 5, step: .1, u: 'V' },
      { k: 'mm', l: 'Difference amp: resistor mismatch', min: 0, max: 5, step: .1, f: x => x.toFixed(1) + ' %' }],
    html: `<svg id="oi-t" height="300" role="img" aria-label="Input and output waveforms"></svg>`,
    run(P) {
      const f = 1e3, T = 1 / f, ts = lin(0, 2 * T, 400), Vs = P.VCC - 1, w = 2 * Math.PI * f;
      const k = P.R2 / P.R1, sat = v => clamp(v, -Vs, Vs);
      let vin = [], vin2 = null, vo = [], G = 0, Rin = '', note = '';
      if (P.cfg === 'inv') { G = -k; Rin = si(P.R1, 'Ω'); vin = ts.map(t => P.A * Math.sin(w * t)); vo = vin.map(v => sat(G * v)); }
      if (P.cfg === 'non') { G = 1 + k; Rin = 'infinite (ideal)'; vin = ts.map(t => P.A * Math.sin(w * t)); vo = vin.map(v => sat(G * v)); }
      if (P.cfg === 'sum') {
        G = -k; Rin = si(P.R1, 'Ω') + ' per input'; vin = ts.map(t => P.A * Math.sin(w * t)); vin2 = ts.map(t => P.A / 3 * Math.sin(3 * w * t));
        vo = ts.map((t, i) => sat(-k * (vin[i] + vin2[i]))); note = 'Input 2 is a third harmonic at one third the amplitude: the sum starts to look square.';
      }
      if (P.cfg === 'diff') {
        const R3 = P.R1, R4 = P.R2 * (1 + P.mm / 100), a = R4 / (R3 + R4) * (1 + k);
        const Ad = 0.5 * (a + k), Acm = a - k;
        G = Ad; vin = ts.map(t => P.A * Math.sin(w * t));
        const v2 = vin.map(v => P.vcm + v / 2), v1 = vin.map(v => P.vcm - v / 2);
        vo = ts.map((t, i) => sat(a * v2[i] - k * v1[i]));
        Rin = si(2 * P.R1, 'Ω') + ' differential';
        note = `Common-mode gain ${num(Acm, 3)} V/V · CMRR ${Math.abs(Acm) < 1e-12 ? 'infinite' : num(db(Ad / Acm), 3) + ' dB'}`;
      }
      if (P.cfg === 'int') {
        const RC = P.R1 * P.C; vin = ts.map(t => (t % T) < T / 2 ? P.A : -P.A);
        let y = P.A * T / (4 * RC); vo = [];
        ts.forEach((t, i) => { if (i) y -= vin[i - 1] / RC * (ts[i] - ts[i - 1]); vo.push(sat(y)); y = sat(y); });
        G = NaN; Rin = si(P.R1, 'Ω'); note = `Ideal triangle peak ${si(P.A * T / (4 * RC), 'V')} · time constant RC = ${si(RC, 's')}`;
      }
      const clip = vo.some(v => Math.abs(v) >= Vs - 1e-9);
      const ser = [{ pts: ts.map((t, i) => [t * 1e3, vin[i]]), c: 'var(--metal)', label: P.cfg === 'diff' ? 'v<tspan font-size="9" dy="3">d</tspan>' : 'v<tspan font-size="9" dy="3">I</tspan>', at: .12 }];
      if (vin2) ser.push({ pts: ts.map((t, i) => [t * 1e3, vin2[i]]), c: 'var(--gold)', w: 1.5, label: 'v<tspan font-size="9" dy="3">2</tspan>', at: .3 });
      ser.push({ pts: ts.map((t, i) => [t * 1e3, vo[i]]), c: 'var(--poly)', w: 2.5, label: 'v<tspan font-size="9" dy="3">O</tspan>', at: .2 });
      const ym = Math.max(P.VCC, 1);
      plot($('#oi-t'), { xr: [0, 2], yr: [-ym, ym], zero: 1, xl: 'time (ms)', yl: 'voltage (V)', series: ser, hl: [{ y: Vs, label: 'output limit', c: 'var(--mute)' }, { y: -Vs }] });
      readouts($('#ro'), [
        ['Closed-loop gain', isNaN(G) ? '−1/(sRC)' : `${num(G, 4)} V/V`],
        ['In decibels', isNaN(G) ? '—' : `${num(db(G), 3)} dB`],
        ['Input resistance', Rin],
        ['Output peak', si(Math.max(...vo.map(Math.abs)), 'V')],
        ['Status', clip ? '<span class="bad">clipping at the rail</span>' : '<span class="good">linear</span>'],
        note ? ['Note', note, 'wide'] : null]);
    }
  },
  ex: R`
<p><b>Problem.</b> An inverting amplifier uses $R_1 = 10\ \text{k}\Omega$ and $R_2 = 47\ \text{k}\Omega$, with $\pm 12$ V supplies. The output can swing to within 1 V of each rail. Find the gain, the output for a 0.2 V peak input, the largest input before clipping, and what changes in the noninverting version.</p>
<ol class="steps">
<li>Gain: $G = -R_2/R_1 = -47/10 = -4.7$ V/V, or $20\log_{10}4.7 = 13.4$ dB.</li>
<li>Output: $0.2 \times 4.7 = 0.94$ V peak, inverted.</li>
<li>Clipping: the output can reach $\pm 11$ V, so the input must stay below $11/4.7 = 2.34$ V peak.</li>
<li>Input resistance: the source sees $R_1 = 10\ \text{k}\Omega$, because the other end of $R_1$ sits at virtual ground.</li>
<li>Noninverting version: $G = 1 + 4.7 = 5.7$ V/V with no inversion, the input resistance is essentially infinite, and clipping starts at $11/5.7 = 1.93$ V peak.</li>
</ol>
<p>Set the simulator to these values to check each number.</p>`,
  quiz: [
    { q: 'Why can you assume $v_+ = v_-$ when analysing an op-amp circuit?', o: ['The inputs are wired together inside the op amp', 'Negative feedback holds $v_+ - v_- = v_O/A$, which goes to zero as $A \\to \\infty$', 'The input resistance is zero', 'It only holds for the inverting configuration'], a: 1, w: 'The virtual short comes from feedback plus a huge gain. It stops holding the moment the output saturates.' },
    { q: 'An inverting amplifier has $R_1 = 2.2\\ \\text{k}\\Omega$ and $R_2 = 22\\ \\text{k}\\Omega$. What input resistance does the source see?', o: ['22 kΩ', '2.2 kΩ', 'Infinite', '24.2 kΩ'], a: 1, w: 'The far end of $R_1$ is at virtual ground, so the source sees just $R_1$.' },
    { q: 'A noninverting amplifier has $R_2 = 3R_1$. What is its gain?', o: ['3 V/V', '−3 V/V', '4 V/V', '0.25 V/V'], a: 2, w: '$G = 1 + R_2/R_1 = 1 + 3 = 4$.' },
    { q: 'A difference amplifier\'s resistor ratios differ by 1%. What mainly gets worse?', o: ['Its differential gain', 'Its input resistance', 'Its common-mode rejection', 'Its bandwidth'], a: 2, w: 'A mismatch between $R_4/R_3$ and $R_2/R_1$ creates a common-mode gain, so CMRR drops. Try the mismatch slider.' },
    { q: 'Why does a practical integrator need a large resistor across its capacitor?', o: ['To raise the AC gain', 'To limit the DC gain, so small input offsets don\'t drive the output into a rail', 'To make the output a sine wave', 'To lower the input resistance'], a: 1, w: 'At DC the capacitor is open, so the ideal integrator has infinite gain. The parallel resistor sets a finite DC gain.' }],
  beyond: R`
<p><b>Positive feedback breaks the rules.</b> Feed the output back to $v_+$ instead of $v_-$ and the virtual short no longer holds: any difference grows until the output slams into a rail. That's how comparators and Schmitt triggers work, and why you must check the sign of the feedback before applying the two rules.</p>
<p><b>The instrumentation amplifier.</b> A single difference amplifier has two weaknesses: its input resistance is set by the resistors, and its CMRR depends on matching four of them. The three-op-amp instrumentation amplifier puts two noninverting buffers in front, with one resistor $R_G$ between them, giving a gain of $(1 + 2R/R_G)$ for differential signals and unity gain for common-mode signals. The difference stage then sees an already-amplified differential signal, so the same resistor mismatch costs far less CMRR.</p>
<p><b>When "ideal" stops being good enough.</b> Every rule in this lesson assumed infinite gain, infinite bandwidth and perfect DC behaviour. The next four lessons remove those assumptions one at a time.</p>`
};

// ===================== Finite open-loop gain =====================
function opampDC(P) {
  const A = 10 ** (P.AdB / 20), Rid = P.Rid, Ro = P.Ro, RL = P.RL, vI = 1;
  let R1, R2;
  if (P.cfg === 'non') { if (P.G <= 1.0001) { R1 = 1e15; R2 = 1e-3; } else { R1 = 10e3; R2 = (P.G - 1) * 10e3; } }
  else { R1 = 10e3; R2 = P.G * 10e3; }
  // nodal analysis: unknowns vn (inverting input) and vo
  let a11, a12, b1, a21, a22, b2;
  if (P.cfg === 'non') {
    a11 = 1 / Rid + 1 / R1 + 1 / R2; a12 = -1 / R2; b1 = vI / Rid;
    a21 = -1 / R2 + A / Ro; a22 = 1 / Ro + 1 / RL + 1 / R2; b2 = A * vI / Ro;
  } else {
    a11 = 1 / R1 + 1 / Rid + 1 / R2; a12 = -1 / R2; b1 = vI / R1;
    a21 = -1 / R2 + A / Ro; a22 = 1 / Ro + 1 / RL + 1 / R2; b2 = 0;
  }
  const det = a11 * a22 - a12 * a21, vn = (b1 * a22 - a12 * b2) / det, vo = (a11 * b2 - a21 * b1) / det;
  const iin = P.cfg === 'non' ? (vI - vn) / Rid : (vI - vn) / R1;
  // output resistance with the input source zeroed
  const vt = 1, vnt = (vt / R2) / (1 / Rid + 1 / R1 + 1 / R2), it = (vt + A * vnt) / Ro + (vt - vnt) / R2;
  const beta = R1 / (R1 + R2);
  return { G: vo / vI, Rin: vI / iin, Rout: vt / it, beta, A, R1, R2, ideal: P.cfg === 'non' ? 1 + R2 / R1 : -R2 / R1 };
}
L['opamp-gain'] = {
  t: 'Finite open-loop gain and the full DC model',
  sum: 'Real op amps have a gain of 10⁴ to 10⁶, not infinity. Here you see exactly how much accuracy that costs, and how feedback also multiplies input resistance and divides output resistance.',
  read: 'the effect of finite open-loop gain on the inverting and noninverting configurations',
  body: R`
<p>Keep $v_O = A(v_+ - v_-)$ but let $A$ be finite. The inputs no longer sit at exactly the same voltage: they differ by $v_O/A$. Solving the noninverting circuit again with this one change gives</p>
$$G = \frac{A}{1 + A\beta}, \qquad \beta = \frac{R_1}{R_1 + R_2}$$
<p>$\beta$ is the <em>feedback factor</em>, the fraction of the output fed back to the input, and $A\beta$ is the <em>loop gain</em>. When $A\beta \gg 1$, $G \to 1/\beta = 1 + R_2/R_1$, the ideal result. The fractional error is about</p>
$$\frac{G_{ideal} - G}{G_{ideal}} \approx \frac{1}{A\beta}$$
<p>So a gain-of-100 amplifier ($\beta = 0.01$) built with $A = 10^4$ has a loop gain of 100 and is about 1% low. The inverting amplifier follows the same pattern, with $1 + R_2/R_1$ (its <em>noise gain</em>) playing the role of $1/\beta$:</p>
$$G = \frac{-R_2/R_1}{1 + (1 + R_2/R_1)/A}$$
<h3>The full DC model</h3>
<p>A complete DC model adds a finite differential input resistance $R_{id}$ and a nonzero output resistance $R_o$. Feedback improves both by the same factor that improves gain accuracy. For the noninverting amplifier:</p>
$$R_{in} \approx R_{id}(1 + A\beta), \qquad R_{out} \approx \frac{R_o}{1 + A\beta}$$
<p>This is the first glimpse of a theme the feedback chapter develops in full: loop gain is a resource you spend to buy accuracy, input resistance and output resistance.</p>
<h3>Desensitivity</h3>
<p>Differentiate $G = A/(1+A\beta)$ and you get</p>
$$\frac{dG}{G} = \frac{1}{1 + A\beta}\,\frac{dA}{A}$$
<p>A 50% change in $A$ from one chip to the next, or with temperature, changes $G$ by only $50\%/(1+A\beta)$.</p>`,
  sim: {
    intro: 'This simulator solves the full circuit by nodal analysis, including R<sub>id</sub>, R<sub>o</sub> and the load. The plot shows how the gain error falls as the open-loop gain rises.',
    P: { cfg: 'non', G: 100, AdB: 80, Rid: 2e6, Ro: 75, RL: 2e3 },
    ctl: [
      { k: 'cfg', l: 'Configuration', opt: [['non', 'Noninverting'], ['inv', 'Inverting']] },
      { k: 'G', l: 'Ideal gain magnitude', min: 1, max: 1000, log: 1, f: x => num(x, 3) + ' V/V' },
      { k: 'AdB', l: 'Open-loop gain A<sub>0</sub>', min: 40, max: 140, step: 1, f: x => `${x.toFixed(0)} dB (${si(10 ** (x / 20), 'V/V')})` },
      { k: 'Rid', l: 'Input resistance R<sub>id</sub>', min: 1e5, max: 1e12, log: 1, u: 'Ω' },
      { k: 'Ro', l: 'Output resistance R<sub>o</sub>', min: 1, max: 1000, log: 1, u: 'Ω' },
      { k: 'RL', l: 'Load R<sub>L</sub>', min: 100, max: 1e5, log: 1, u: 'Ω' }],
    html: `<svg id="og-p" height="290" role="img" aria-label="Gain error against open-loop gain"></svg>`,
    run(P) {
      const r = opampDC(P), err = (r.ideal - r.G) / r.ideal * 100;
      const As = logs(10, 1e7, 120);
      const curve = As.map(a => { const q = opampDC({ ...P, AdB: db(a) }); return [a, Math.max(1e-6, (q.ideal - q.G) / q.ideal * 100)]; });
      const simple = As.map(a => [a, 100 / (a * r.beta)]);
      plot($('#og-p'), { xr: [10, 1e7], yr: [1e-5, 100], xlog: 1, ylog: 1, xl: 'open-loop gain A (V/V)', yl: 'gain error (%)', series: [{ pts: simple, c: 'var(--mute)', dash: '5 5', w: 1.5, label: 'estimate 1/(Aβ)', at: .2 }, { pts: curve, c: 'var(--metal)', w: 2.5, label: 'full model', at: .7 }], pts: [{ x: r.A, y: Math.max(1e-5, err), label: `${num(err, 3)} %` }] });
      readouts($('#ro'), [['Ideal gain', `${num(r.ideal, 4)} V/V`], ['Actual gain', `${num(r.G, 5)} V/V`], ['Gain error', `${num(err, 3)} %`], ['Loop gain Aβ', `${si(r.A * r.beta, '')} (${num(db(r.A * r.beta), 3)} dB)`], ['Input resistance', si(r.Rin, 'Ω')], ['Output resistance', si(r.Rout, 'Ω')], ['Resistors', `R<sub>1</sub> = ${r.R1 > 1e14 ? 'open' : si(r.R1, 'Ω')}, R<sub>2</sub> = ${si(r.R2, 'Ω')}`, 'wide']]);
    }
  },
  ex: R`
<p><b>Problem.</b> A noninverting amplifier with an ideal gain of 100 ($R_1 = 1\ \text{k}\Omega$, $R_2 = 99\ \text{k}\Omega$) uses an op amp with $A = 10^4$, $R_{id} = 2\ \text{M}\Omega$ and $R_o = 75\ \Omega$. Find the actual gain, the gain error, and the closed-loop input and output resistance. Repeat for $A = 10^5$.</p>
<ol class="steps">
<li>Feedback factor: $\beta = 1/(1 + 99) = 0.01$, so the loop gain is $A\beta = 100$.</li>
<li>Gain: $G = 10^4/(1 + 100) = 99.0$ V/V, about 1% below 100.</li>
<li>Input resistance: $R_{in} \approx 2\ \text{M}\Omega \times 101 = 202\ \text{M}\Omega$.</li>
<li>Output resistance: $R_{out} \approx 75/101 = 0.74\ \Omega$.</li>
<li>With $A = 10^5$: loop gain 1000, $G = 10^5/1001 = 99.90$ V/V (0.1% error), $R_{in} \approx 2\ \text{G}\Omega$, $R_{out} \approx 0.075\ \Omega$.</li>
</ol>
<p>Ten times more open-loop gain gives ten times less error. The simulator's full model includes the load and $R_{id}$, so its numbers differ from these estimates in the last digit.</p>`,
  quiz: [
    { q: 'A noninverting amplifier has $\\beta = 0.1$ and uses an op amp with $A = 10^3$. What is the closed-loop gain?', o: ['10.0 V/V', '9.90 V/V', '9.09 V/V', '100 V/V'], a: 1, w: '$G = A/(1 + A\\beta) = 1000/101 = 9.90$ V/V.' },
    { q: 'Roughly what gain error does a loop gain of 1000 give?', o: ['1%', '0.1%', '0.01%', '10%'], a: 1, w: 'The error is about $1/(A\\beta) = 1/1000 = 0.1\\%$.' },
    { q: 'Raising the ideal gain of a noninverting amplifier from 10 to 100, with the same op amp, does what to the error?', o: ['Nothing', 'Makes it about 10 times larger', 'Makes it about 10 times smaller', 'Removes it'], a: 1, w: 'Higher gain means smaller $\\beta$, so the loop gain $A\\beta$ falls tenfold and the error rises tenfold.' },
    { q: 'How does negative feedback change the output resistance of a noninverting amplifier?', o: ['Multiplies it by $(1 + A\\beta)$', 'Divides it by $(1 + A\\beta)$', 'Leaves it unchanged', 'Makes it equal to $R_2$'], a: 1, w: 'Feedback senses the output voltage and corrects it, so $R_{out} \\approx R_o/(1 + A\\beta)$.' },
    { q: 'For the inverting amplifier, what plays the role of $1/\\beta$ in the error formula?', o: ['$R_2/R_1$', '$1 + R_2/R_1$, the noise gain', '$R_1/R_2$', '$A$'], a: 1, w: 'The error is $(1 + R_2/R_1)/A$, so an inverting gain of −1 has the same loop gain as a noninverting gain of 2.' }],
  beyond: R`
<p><b>Gain error changes with frequency.</b> $A$ in this lesson is the DC gain. In an internally compensated op amp, $A$ starts falling at a few hertz, so the loop gain at 10 kHz can be a hundred times smaller than at DC. An amplifier that is accurate to 0.1% at DC may be only 10% accurate at audio frequencies. The next lesson makes this precise.</p>
<p><b>Spending loop gain.</b> Precision instruments budget loop gain the way designers budget power. A 16-bit data converter needs errors below $2^{-16} \approx 15$ ppm, which means a loop gain of about $10^5$ at the highest signal frequency. That's why converter drivers use op amps with very high gain-bandwidth even when the signals are slow.</p>
<p><b>Where $A$ comes from.</b> Inside a two-stage CMOS op amp, $A_0 = g_{m1}(r_{o2}\|r_{o4}) \cdot g_{m6}(r_{o6}\|r_{o7})$, two intrinsic-gain stages in series. The lesson on the two-stage op amp builds that number from transistor parameters.</p>`
};

// ===================== Finite bandwidth =====================
function bwModel(P) {
  const A0 = 10 ** (P.AdB / 20), ft = P.ft, fb = ft / A0, beta = 1 / P.NG, f2 = P.p2 ? P.f2 : Infinity;
  const Af = f => { let d = cmul(cx(1, f / fb), cx(1, isFinite(f2) ? f / f2 : 0)); return cdiv(cx(A0), d); };
  const Gf = f => { const a = Af(f); return cdiv(a, cadd(cx(1), cmul(a, cx(beta)))); };
  // loop-gain crossover and phase margin
  let lo = 1, hi = 1e11;
  for (let i = 0; i < 80; i++) { const m = Math.sqrt(lo * hi); if (cabs(Af(m)) * beta > 1) lo = m; else hi = m; }
  const fc = Math.sqrt(lo * hi), pm = 180 + carg(Af(fc)) * 180 / Math.PI;
  const G0 = cabs(Gf(1e-3));
  let f3 = NaN, peak = 0;
  const fs = logs(1, 1e10, 900);
  fs.forEach(f => { const g = cabs(Gf(f)) / G0; peak = Math.max(peak, g); if (isNaN(f3) && g < Math.SQRT1_2) f3 = f; });
  // step response of the closed loop (first or second order)
  const w1 = 2 * Math.PI * fb, w2 = 2 * Math.PI * f2;
  let step, tEnd;
  if (!isFinite(f2)) { const tau = 1 / (w1 * (1 + beta * A0)); tEnd = 6 * tau; step = t => 1 - Math.exp(-t / tau); }
  else {
    const wn = Math.sqrt(w1 * w2 * (1 + beta * A0)), z = (w1 + w2) / (2 * wn);
    tEnd = Math.min(12 / (z * wn), 30 * 2 * Math.PI / wn);
    if (z < 1) { const wd = wn * Math.sqrt(1 - z * z); step = t => 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + z / Math.sqrt(1 - z * z) * Math.sin(wd * t)); }
    else if (Math.abs(z - 1) < 1e-9) step = t => 1 - Math.exp(-wn * t) * (1 + wn * t);
    else { const s1 = -wn * (z - Math.sqrt(z * z - 1)), s2 = -wn * (z + Math.sqrt(z * z - 1)); step = t => 1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2); tEnd = Math.min(tEnd, 8 / -s1); }
  }
  return { A0, fb, fc, pm, f3, peak, Af, Gf, G0, step, tEnd, f2, beta };
}
L['opamp-bw'] = {
  t: 'Finite bandwidth: gain-bandwidth, closed-loop bandwidth and stability',
  sum: 'An op amp\'s gain falls with frequency. With one pole, gain times bandwidth is constant. Add a second pole and you meet phase margin, peaking and ringing.',
  read: 'frequency dependence of the open-loop gain and frequency response of closed-loop amplifiers',
  body: R`
<p>Most general-purpose op amps are <em>internally compensated</em>: a capacitor inside forces a single dominant pole at a low frequency $f_b$, often a few hertz. Above it the gain falls at 20 dB per decade:</p>
$$A(s) = \frac{A_0}{1 + s/\omega_b} \;\approx\; \frac{\omega_t}{s} \quad (\omega \gg \omega_b)$$
<p>The gain reaches 1 at the <em>unity-gain frequency</em> $f_t = A_0 f_b$. Because the slope is exactly one decade per decade, gain × frequency is the same anywhere on it, which is why $f_t$ is also called the <em>gain-bandwidth product</em> (GBW).</p>
<h3>Closed-loop bandwidth</h3>
<p>Put the single-pole model into $G = A/(1 + A\beta)$. The noninverting amplifier becomes a single-pole system with</p>
$$f_{3\text{dB}} = \beta f_t = \frac{f_t}{1 + R_2/R_1}$$
<p>Gain and bandwidth trade one for one: a 1 MHz op amp gives 100 kHz at a gain of 10 and 10 kHz at a gain of 100. The inverting amplifier has the same bandwidth for the same <em>noise gain</em> $1 + R_2/R_1$, so an inverting gain of −1 has half the bandwidth of a follower.</p>
<p>On a Bode plot, the closed-loop gain follows $1/\beta$ until it meets the open-loop curve, then follows the open-loop curve down. The vertical gap between the two curves is the loop gain, in decibels.</p>
<h3>A second pole, and stability</h3>
<p>Real op amps have more poles. Each adds up to 90° of phase lag. The <em>phase margin</em> is how far the loop gain's phase is from −180° at the frequency where $|A\beta| = 1$:</p>
$$\text{PM} = 180^\circ + \angle A(j\omega_c)\beta$$
<p>With PM near 90° the step response is a clean exponential. Around 60° it overshoots slightly. Below 45° the frequency response peaks and the step response rings. At 0° the amplifier oscillates. More feedback (smaller noise gain) pushes the crossover towards the second pole, which is why a follower is the hardest case to keep stable.</p>`,
  sim: {
    intro: 'Bode magnitude on the left, closed-loop step response on the right. Turn on the second pole and lower the noise gain to watch the phase margin shrink.',
    P: { NG: 10, ft: 1e6, AdB: 100, p2: true, f2: 5e6 },
    ctl: [
      { k: 'NG', l: 'Noise gain 1/β = 1 + R<sub>2</sub>/R<sub>1</sub>', min: 1, max: 1000, log: 1, f: x => num(x, 3) + ' V/V' },
      { k: 'ft', l: 'Unity-gain frequency f<sub>t</sub> (GBW)', min: 1e5, max: 1e8, log: 1, u: 'Hz' },
      { k: 'AdB', l: 'DC open-loop gain A<sub>0</sub>', min: 60, max: 130, step: 1, f: x => x.toFixed(0) + ' dB' },
      { k: 'p2', l: 'Include a second pole', check: 1 },
      { k: 'f2', l: 'Second pole f<sub>2</sub>', min: 1e5, max: 1e9, log: 1, u: 'Hz' }],
    html: `<div class="twin"><svg id="ob-b" height="300" role="img" aria-label="Bode magnitude plot"></svg><svg id="ob-s" height="300" role="img" aria-label="Step response"></svg></div>`,
    run(P) {
      const m = bwModel(P), fs = logs(1, 1e10, 400);
      plot($('#ob-b'), { xr: [1, 1e10], yr: [-40, 140], xlog: 1, xl: 'frequency (Hz)', yl: 'gain (dB)', zero: 1,
        series: [{ pts: fs.map(f => [f, db(cabs(m.Af(f)))]), c: 'var(--mute)', w: 2, label: 'open loop |A|', at: .45 },
          { pts: fs.map(f => [f, db(1 / m.beta)]), c: 'var(--gold)', w: 1.3, dash: '5 5', label: '1/β', at: .05 },
          { pts: fs.map(f => [f, db(cabs(m.Gf(f)))]), c: 'var(--poly)', w: 2.5, label: 'closed loop', at: .62 }],
        vl: [{ x: m.f3, c: 'var(--poly)', label: 'f<tspan font-size="9" dy="3">3dB</tspan>' }] });
      const ts = lin(0, m.tEnd, 300);
      const scale = m.tEnd < 2e-6 ? [1e9, 'ns'] : m.tEnd < 2e-3 ? [1e6, 'µs'] : [1e3, 'ms'];
      plot($('#ob-s'), { xr: [0, m.tEnd * scale[0]], yr: [0, Math.max(1.2, 1.05 * Math.max(...ts.map(m.step)))], xl: `time (${scale[1]})`, yl: 'output / final value', series: [{ pts: ts.map(t => [t * scale[0], m.step(t)]), c: 'var(--metal)', w: 2.5 }], hl: [{ y: 1, label: 'final value' }] });
      const os = Math.max(0, Math.max(...ts.map(m.step)) - 1) * 100;
      readouts($('#ro'), [['Closed-loop gain', `${num(m.G0, 4)} V/V`], ['−3 dB bandwidth', si(m.f3, 'Hz')], ['Estimate βf<sub>t</sub>', si(m.beta * P.ft, 'Hz')], ['Dominant pole f<sub>b</sub>', si(m.fb, 'Hz')], ['Phase margin', `${num(m.pm, 3)}°`], ['Peaking', `${num(db(m.peak), 2)} dB`], ['Step overshoot', `${num(os, 2)} %`], ['Verdict', m.pm < 30 ? '<span class="bad">badly underdamped</span>' : m.pm < 55 ? '<span class="warn">rings noticeably</span>' : '<span class="good">well damped</span>']]);
    }
  },
  ex: R`
<p><b>Problem.</b> An op amp has $A_0 = 10^5$ and $f_t = 1$ MHz, with a single pole. Find its dominant-pole frequency, then the bandwidth and 10–90% rise time of a noninverting amplifier with a gain of 10. What is the bandwidth of an inverting amplifier with a gain of −10?</p>
<ol class="steps">
<li>Dominant pole: $f_b = f_t/A_0 = 10^6/10^5 = 10$ Hz.</li>
<li>Noninverting, $G = 10$: $\beta = 0.1$, so $f_{3\text{dB}} = 0.1 \times 1\ \text{MHz} = 100$ kHz.</li>
<li>Rise time of a single-pole response: $t_r = 2.2\tau = 2.2/(2\pi f_{3\text{dB}}) = 2.2/(2\pi \times 10^5) = 3.5\ \mu\text{s}$.</li>
<li>Inverting, $G = -10$: the noise gain is $1 + 10 = 11$, so $f_{3\text{dB}} = 1\ \text{MHz}/11 = 90.9$ kHz, a little lower than the noninverting case.</li>
</ol>
<p>In the simulator, turn off the second pole, set $f_t$ = 1 MHz and the noise gain to 10, and read the bandwidth.</p>`,
  quiz: [
    { q: 'An op amp has $f_t = 10$ MHz. What bandwidth does a noninverting amplifier with a gain of 50 have, assuming one pole?', o: ['10 MHz', '500 kHz', '200 kHz', '50 MHz'], a: 2, w: '$f_{3\\text{dB}} = f_t/G = 10\\ \\text{MHz}/50 = 200$ kHz.' },
    { q: 'What is the open-loop gain of a 1 MHz GBW op amp at 10 kHz?', o: ['100 V/V', '10 V/V', '1000 V/V', '$10^5$ V/V'], a: 0, w: 'On the −20 dB/decade slope, $|A| \\approx f_t/f = 10^6/10^4 = 100$.' },
    { q: 'Which configuration is hardest to keep stable when the op amp has a second pole?', o: ['A noninverting amplifier with a gain of 100', 'The unity-gain follower', 'An inverting amplifier with a gain of −100', 'They are all the same'], a: 1, w: 'The follower has $\\beta = 1$, the most feedback, so the loop gain crosses 0 dB at the highest frequency, closest to the second pole.' },
    { q: 'A loop has a phase margin of 30°. What do you expect to see?', o: ['A clean exponential step response', 'Peaking in the frequency response and ringing in the step response', 'No change from 90°', 'A lower DC gain'], a: 1, w: 'Low phase margin gives a lightly damped closed loop: peaking in frequency and overshoot and ringing in time.' },
    { q: 'An inverting amplifier with a gain of −1 is built from a 2 MHz GBW op amp. What is its bandwidth?', o: ['2 MHz', '1 MHz', '4 MHz', '500 kHz'], a: 1, w: 'The noise gain is $1 + 1 = 2$, so the bandwidth is 2 MHz/2 = 1 MHz.' }],
  beyond: R`
<p><b>Phase margin and damping.</b> For a two-pole loop, phase margin maps neatly onto the damping of the closed loop: about 76° gives critical damping, 65° gives roughly 5% overshoot, and 45° gives about 23% overshoot and 2–3 dB of peaking. Designers usually aim for 60° to 70°.</p>
<p><b>Decompensated op amps.</b> Some op amps are deliberately compensated less, so their second pole sits close to $f_t$. They're unstable as followers but offer more bandwidth when used at gains of 5 or 10, where the loop gain crosses over at a lower frequency.</p>
<p><b>Current-feedback op amps.</b> A different architecture senses a current at the inverting input. Its bandwidth is set mainly by the feedback resistor $R_2$, not by the gain, so it breaks the constant gain-bandwidth trade-off. The price is poorer DC precision and a need for specific resistor values.</p>
<p><b>Where the dominant pole comes from.</b> In the two-stage op amp, a Miller capacitor $C_c$ across the second stage creates the dominant pole and pushes the second pole outwards (pole splitting), giving $f_t = g_{m1}/(2\pi C_c)$. That lesson lets you tune it.</p>`
};

// ===================== Large-signal limits =====================
L['opamp-large'] = {
  t: 'Large-signal limits: output saturation, slew rate and full-power bandwidth',
  sum: 'Small signals see a linear amplifier. Big, fast signals hit two non-linear limits: the supply rails and the maximum rate at which the output can change.',
  read: 'large-signal operation of op amps: output saturation, output current limits and slew rate',
  body: R`
<p>The models so far are linear: double the input and the output doubles. Real op amps have two large-signal limits that no linear model captures.</p>
<h3>Output saturation</h3>
<p>The output can't go past its saturation limits, typically 0.1 V to 2 V inside each supply rail. Beyond that it clips. There's also a maximum output current, so a heavy load can clip the output before the voltage limit is reached.</p>
<h3>Slew rate</h3>
<p>The <em>slew rate</em> is the fastest the output can change:</p>
$$SR = \left.\frac{dv_O}{dt}\right|_{\max}$$
<p>It comes from inside the op amp: a fixed current charges a fixed compensation capacitor, so $SR = I/C_c$. A sine wave $v_O = V_p \sin\omega t$ has a maximum slope of $\omega V_p$ at its zero crossings. If $\omega V_p > SR$, the output can't keep up and the sine turns into a triangle.</p>
<h3>Full-power bandwidth</h3>
<p>Setting $\omega V_p = SR$ at the largest possible output swing $V_{O,\max}$ gives the <em>full-power bandwidth</em>:</p>
$$f_M = \frac{SR}{2\pi V_{O,\max}}$$
<p>Above $f_M$ you must reduce the amplitude to avoid slewing. The maximum undistorted amplitude falls as $SR/(2\pi f)$.</p>
<h3>Slewing versus bandwidth</h3>
<p>Both limits slow the output, but they look different. A bandwidth limit rounds a square wave's edges exponentially, and the edge time doesn't depend on amplitude. Slew limiting produces straight-line ramps whose duration grows with the step size. A small step may be bandwidth-limited while a large step of the same shape slews.</p>`,
  sim: {
    intro: 'The dashed line is what an ideal amplifier would produce. The solid line is the real output, limited by the slew rate and the supply rails (small-signal bandwidth is treated as unlimited here).',
    P: { SR: 0.5, f: 20e3, Vin: 1, G: 10, VCC: 12, wave: 'sine' },
    ctl: [
      { k: 'wave', l: 'Input waveform', opt: [['sine', 'Sine'], ['square', 'Square']] },
      { k: 'SR', l: 'Slew rate', min: 0.1, max: 50, log: 1, f: x => num(x, 3) + ' V/µs' },
      { k: 'f', l: 'Frequency', min: 1e3, max: 2e6, log: 1, u: 'Hz' },
      { k: 'Vin', l: 'Input amplitude (peak)', min: 0.01, max: 2, step: .01, u: 'V' },
      { k: 'G', l: 'Closed-loop gain', min: 1, max: 20, step: .5, f: x => num(x, 3) + ' V/V' },
      { k: 'VCC', l: 'Supplies ±V<sub>CC</sub>', min: 3, max: 15, step: .5, u: 'V' }],
    html: `<svg id="ol-t" height="300" role="img" aria-label="Ideal and slew-limited output"></svg>`,
    run(P) {
      const T = 1 / P.f, N = 1500, ts = lin(0, 3 * T, N), Vs = P.VCC - 1, sr = P.SR * 1e6, w = 2 * Math.PI * P.f;
      const tgt = ts.map(t => P.wave === 'sine' ? P.G * P.Vin * Math.sin(w * t) : ((t % T) < T / 2 ? 1 : -1) * P.G * P.Vin);
      let y = P.wave === 'sine' ? 0 : -clamp(P.G * P.Vin, -Vs, Vs); const out = [];
      ts.forEach((t, i) => { const dt = i ? ts[i] - ts[i - 1] : 0; const goal = clamp(tgt[i], -Vs, Vs); y += clamp(goal - y, -sr * dt, sr * dt); out.push(y); });
      const sc = T < 2e-5 ? [1e6, 'µs'] : [1e3, 'ms'];
      const ym = Math.max(P.VCC, 1);
      plot($('#ol-t'), { xr: [0, 3 * T * sc[0]], yr: [-ym, ym], zero: 1, xl: `time (${sc[1]})`, yl: 'output (V)', series: [{ pts: ts.map((t, i) => [t * sc[0], tgt[i]]), c: 'var(--mute)', dash: '5 5', w: 1.5, label: 'ideal', at: .1 }, { pts: ts.map((t, i) => [t * sc[0], out[i]]), c: 'var(--poly)', w: 2.5, label: 'actual', at: .4 }], hl: [{ y: Vs, label: 'saturation' }, { y: -Vs }] });
      const Vp = P.G * P.Vin, need = w * Math.min(Vp, Vs), fm = sr / (2 * Math.PI * Vs), fmNow = sr / (2 * Math.PI * Math.min(Vp, Vs));
      const slewing = P.wave === 'sine' ? need > sr : true, clip = Vp > Vs;
      readouts($('#ro'), [['Wanted output peak', si(Vp, 'V')], ['Peak slope needed', P.wave === 'sine' ? num(need / 1e6, 3) + ' V/µs' : 'infinite (step)'], ['Slew rate', num(P.SR, 3) + ' V/µs'], ['Full-power bandwidth f<sub>M</sub>', si(fm, 'Hz')], ['Largest undistorted sine at this frequency', si(Math.min(Vs, sr / w), 'V') + ' peak'], ['Slew-free up to', si(fmNow, 'Hz') + ' at this amplitude'], ['Status', clip && slewing && P.wave === 'sine' ? '<span class="bad">clipping and slewing</span>' : clip ? '<span class="bad">clipping</span>' : slewing ? '<span class="warn">slew-rate limited</span>' : '<span class="good">clean</span>', 'wide']]);
    }
  },
  ex: R`
<p><b>Problem.</b> An op amp has $SR = 0.5\ \text{V}/\mu\text{s}$, $f_t = 1$ MHz and an output that saturates at $\pm 10$ V. It's used as a noninverting amplifier with a gain of 10. Find the full-power bandwidth, the highest frequency for a 1 V peak output without slewing, and the small-signal bandwidth. Which limit applies first?</p>
<ol class="steps">
<li>Full-power bandwidth: $f_M = SR/(2\pi V_{O,\max}) = 0.5\times10^6/(2\pi\times10) = 7.96$ kHz.</li>
<li>At 1 V peak the slope limit is reached at $f = 0.5\times10^6/(2\pi\times1) = 79.6$ kHz.</li>
<li>Small-signal bandwidth: $f_t/G = 1\ \text{MHz}/10 = 100$ kHz.</li>
<li>For a 1 V peak output, slewing starts at 79.6 kHz, before the 100 kHz bandwidth limit. For outputs smaller than $SR/(2\pi \times 100\ \text{kHz}) = 0.8$ V peak, bandwidth limits first.</li>
</ol>`,
  quiz: [
    { q: 'An op amp with $SR = 1\\ \\text{V}/\\mu\\text{s}$ drives a 5 V peak sine. Above roughly what frequency does it slew?', o: ['31.8 kHz', '200 kHz', '1 MHz', '159 kHz'], a: 0, w: '$f = SR/(2\\pi V_p) = 10^6/(2\\pi \\times 5) = 31.8$ kHz.' },
    { q: 'What happens to a sine wave when an op amp slews?', o: ['It clips flat at the top', 'It becomes a triangle-like wave, with a reduced amplitude and a phase lag', 'Its frequency doubles', 'Nothing visible'], a: 1, w: 'The output ramps at the slew rate and can\'t follow the peaks, so it becomes triangular and smaller.' },
    { q: 'You double the amplitude of a large square-wave step. How does the output edge change if the op amp is slew-rate limited?', o: ['The edge time stays the same', 'The edge time doubles', 'The edge time halves', 'The edge becomes exponential'], a: 1, w: 'A slewing edge is a straight ramp at $SR$, so twice the voltage takes twice the time. A bandwidth-limited edge would keep the same time.' },
    { q: 'Inside an internally compensated op amp, what sets the slew rate?', o: ['The load resistance', 'The maximum current available to charge the compensation capacitor, $I/C_c$', 'The feedback resistors', 'The supply voltage only'], a: 1, w: 'During a large step the input stage switches fully, and its tail current charges $C_c$ at a fixed rate.' },
    { q: 'The full-power bandwidth is defined using which output amplitude?', o: ['1 V peak', 'The largest output before saturation', 'The amplitude at the −3 dB frequency', 'The input amplitude'], a: 1, w: '$f_M = SR/(2\\pi V_{O,\\max})$ uses the rated maximum output swing.' }],
  beyond: R`
<p><b>Slew rate and $f_t$ are linked.</b> In a MOS op amp whose input pair has tail current $I$, the input transconductance is $g_{m1} = I/V_{OV}$ and $f_t = g_{m1}/(2\pi C_c)$, while $SR = I/C_c$. Eliminating $C_c$ gives</p>
$$SR = 2\pi f_t\,V_{OV}$$
<p>For a BJT input pair, $g_{m1} = (I/2)/V_T$, so $SR = 2\pi f_t \cdot 2V_T \approx 2\pi f_t \times 52\ \text{mV}$. MOS inputs, with overdrives of 0.1 V to 0.3 V, slew several times faster for the same $f_t$. Bipolar designs widen the effective overdrive with emitter-degeneration resistors for the same reason.</p>
<p><b>Settling time.</b> A converter driver must settle to within, say, 0.01% after a step. The total time is the slewing phase, then the small-signal exponential settling, which takes $\ln(10^4) \approx 9.2$ time constants. Both terms matter, and they trade against each other when you choose the compensation.</p>`
};

// ===================== DC imperfections =====================
L['opamp-dc'] = {
  t: 'DC imperfections: offset voltage, bias currents and common-mode rejection',
  sum: 'With the input grounded, a real amplifier still has a few millivolts at its output. This lesson finds where they come from, how to estimate them, and the classic trick that cancels bias current.',
  read: 'DC imperfections: offset voltage, input bias and offset currents',
  body: R`
<p>Ground the input of a real op-amp amplifier and the output isn't zero. The error comes from three main sources, each modelled as an ideal op amp plus an extra source.</p>
<h3>Input offset voltage $V_{OS}$</h3>
<p>Mismatches in the input transistors behave like a small voltage source, typically 0.1 mV to 5 mV, in series with one input. It's amplified by the noise gain, whether the circuit is inverting or noninverting:</p>
$$V_O = V_{OS}\left(1 + \frac{R_2}{R_1}\right)$$
<p>It also drifts with temperature, typically a few µV/°C.</p>
<h3>Input bias currents</h3>
<p>BJT input stages need base current; CMOS inputs leak a little. The two input currents are $I_{B1}$ and $I_{B2}$. Their average is the <em>bias current</em> $I_B$, and the magnitude of their difference is the <em>offset current</em> $I_{OS}$. With the noninverting input grounded, $I_{B1}$ flows through $R_2$:</p>
$$V_O = I_{B1} R_2 \approx I_B R_2$$
<h3>Bias-current compensation</h3>
<p>Add a resistor $R_3$ in series with the noninverting input. $I_{B2}$ makes a voltage across it that the circuit amplifies with the opposite sign. With $R_3 = R_1 \| R_2$ the two terms cancel, leaving only the mismatch:</p>
$$V_O = I_{OS} R_2$$
<p>Because $I_{OS}$ is usually about a tenth of $I_B$, this cuts the bias error about tenfold. Every op-amp input also needs a DC path to ground, or the bias current has nowhere to go and charges the input until the output saturates.</p>
<h3>Common-mode rejection</h3>
<p>A common-mode input $v_{CM}$ produces an output as if a differential input of $v_{CM}/\text{CMRR}$ were present. With 80 dB of CMRR, a 5 V common-mode signal acts like 0.5 mV of offset.</p>`,
  sim: {
    intro: 'Each bar is one error source at the output of an amplifier with its input grounded. The total assumes the worst case, where every error adds with the same sign.',
    P: { R1: 10e3, R2: 1e6, Vos: 2e-3, IB: 100e-9, IOSp: 10, comp: false, cmrr: 90, vcm: 0, drift: 5, dT: 0 },
    ctl: [
      { k: 'R1', l: 'R<sub>1</sub>', min: 1e3, max: 1e6, log: 1, u: 'Ω' },
      { k: 'R2', l: 'R<sub>2</sub>', min: 1e3, max: 1e7, log: 1, u: 'Ω' },
      { k: 'Vos', l: 'Offset voltage V<sub>OS</sub>', min: 0, max: 5e-3, step: 5e-5, u: 'V' },
      { k: 'IB', l: 'Bias current I<sub>B</sub>', min: 1e-12, max: 1e-6, log: 1, u: 'A' },
      { k: 'IOSp', l: 'Offset current I<sub>OS</sub> as a share of I<sub>B</sub>', min: 0, max: 100, step: 1, f: x => x.toFixed(0) + ' %' },
      { k: 'comp', l: 'Add compensation resistor R<sub>3</sub> = R<sub>1</sub> ∥ R<sub>2</sub>', check: 1 },
      { k: 'cmrr', l: 'CMRR', min: 50, max: 130, step: 1, f: x => x.toFixed(0) + ' dB' },
      { k: 'vcm', l: 'Common-mode input', min: 0, max: 10, step: .1, u: 'V' },
      { k: 'drift', l: 'Offset drift', min: 0, max: 20, step: .5, f: x => num(x, 3) + ' µV/°C' },
      { k: 'dT', l: 'Temperature change', min: 0, max: 100, step: 1, f: x => x.toFixed(0) + ' °C' }],
    html: `<div id="od-bars" class="bars" role="img" aria-label="Output error from each source"></div>`,
    run(P) {
      const NG = 1 + P.R2 / P.R1, IOS = P.IB * P.IOSp / 100, IB1 = P.IB + IOS / 2, IB2 = P.IB - IOS / 2;
      const R3 = P.comp ? P.R1 * P.R2 / (P.R1 + P.R2) : 0;
      const rows = [['Offset voltage × noise gain', P.Vos * NG], ['Bias currents', IB1 * P.R2 - IB2 * R3 * NG], ['Common-mode (v<sub>CM</sub>/CMRR) × noise gain', P.vcm / 10 ** (P.cmrr / 20) * NG], ['Offset drift × ΔT × noise gain', P.drift * 1e-6 * P.dT * NG]];
      const tot = rows.reduce((s, r) => s + Math.abs(r[1]), 0), mx = Math.max(...rows.map(r => Math.abs(r[1])), 1e-12);
      $('#od-bars').innerHTML = rows.map(([k, v]) => `<div class="bar"><span>${k}</span><div class="track"><i style="width:${Math.abs(v) / mx * 100}%"></i></div><b class="mono">${si(Math.abs(v), 'V')}</b></div>`).join('') + `<div class="bar total"><span>Worst-case total</span><div class="track"></div><b class="mono">${si(tot, 'V')}</b></div>`;
      const big = rows.reduce((a, b) => Math.abs(b[1]) > Math.abs(a[1]) ? b : a);
      readouts($('#ro'), [['Noise gain 1 + R<sub>2</sub>/R<sub>1</sub>', num(NG, 4) + ' V/V'], ['I<sub>B1</sub>, I<sub>B2</sub>', `${si(IB1, 'A')}, ${si(IB2, 'A')}`], ['R<sub>3</sub>', P.comp ? si(R3, 'Ω') : 'none'], ['Total, referred to the input', si(tot / NG, 'V')], ['Largest source', big[0], 'wide']]);
    }
  },
  ex: R`
<p><b>Problem.</b> An inverting amplifier has $R_1 = 10\ \text{k}\Omega$ and $R_2 = 1\ \text{M}\Omega$ (gain −100). The op amp has $V_{OS} = 2$ mV, $I_B = 100$ nA and $I_{OS} = 10$ nA. Find the worst-case output offset with and without bias-current compensation.</p>
<ol class="steps">
<li>Noise gain: $1 + R_2/R_1 = 101$.</li>
<li>Offset voltage: $2\ \text{mV} \times 101 = 202$ mV.</li>
<li>Bias current, no compensation: $I_B R_2 = 100\ \text{nA} \times 1\ \text{M}\Omega = 100$ mV. Worst-case total: $202 + 100 = 302$ mV.</li>
<li>With compensation: $R_3 = R_1\|R_2 = 9.9\ \text{k}\Omega$, and the bias error falls to $I_{OS}R_2 = 10$ mV. Total: $202 + 10 = 212$ mV.</li>
</ol>
<p>Now $V_{OS}$ dominates. The fix for that is a lower-offset op amp, trimming, or AC coupling if the signal has no DC content.</p>`,
  quiz: [
    { q: 'An op amp with $V_{OS} = 1$ mV is used in an inverting amplifier with a gain of −9. What output offset does $V_{OS}$ cause?', o: ['9 mV', '10 mV', '1 mV', '8 mV'], a: 1, w: '$V_{OS}$ is multiplied by the noise gain, $1 + R_2/R_1 = 1 + 9 = 10$.' },
    { q: 'What value of $R_3$ cancels the bias-current error, leaving only the offset current?', o: ['$R_1 + R_2$', '$R_1 \\| R_2$', '$R_2$', '$R_1$'], a: 1, w: 'With $R_3 = R_1 \\| R_2$, the two bias-current terms cancel and the residual is $I_{OS}R_2$.' },
    { q: 'Why does an op-amp input need a DC path to ground?', o: ['To set the gain', 'So the bias current has somewhere to flow; otherwise the input charges up and the output saturates', 'To reduce noise', 'It doesn\'t need one'], a: 1, w: 'A capacitor-coupled input with no resistor to ground has no path for $I_B$.' },
    { q: 'An op amp has 100 dB of CMRR. A 10 V common-mode signal looks like what differential input?', o: ['1 mV', '0.1 mV', '10 µV', '100 µV'], a: 3, w: '100 dB is $10^5$, so $10\\ \\text{V}/10^5 = 100\\ \\mu\\text{V}$.' },
    { q: 'Which input stage usually has the lowest bias current?', o: ['BJT', 'CMOS', 'They are identical', 'It depends only on the feedback resistors'], a: 1, w: 'MOSFET gates draw almost no current; CMOS input bias is mostly picoamp-level leakage from protection diodes.' }],
  beyond: R`
<p><b>Chopper and auto-zero amplifiers.</b> Some op amps remove their own offset. An auto-zero amplifier periodically measures its offset on a capacitor and subtracts it. A chopper amplifier modulates the input up to a high frequency, amplifies it there, and demodulates it back, so the offset and $1/f$ noise end up at the chopping frequency where a filter removes them. Offsets of a few microvolts with drifts below 0.05 µV/°C are routine.</p>
<p><b>Why offset is random.</b> $V_{OS}$ in a CMOS input pair comes mostly from threshold-voltage mismatch, which follows Pelgrom's law: the standard deviation falls as $1/\sqrt{WL}$. Quadruple the gate area and the expected offset halves. Precision op amps use large input devices and common-centroid layouts so that process gradients cancel.</p>
<p><b>Bias current versus temperature.</b> CMOS input leakage roughly doubles every 10 °C, so a CMOS op amp that draws 1 pA at room temperature can draw a nanoamp at 125 °C. A BJT input moves the other way, because β rises with temperature.</p>`
};

// ======================================================================== exports
export { L, PARTS, order, chapterOf, plot, readouts, si, sci, num, db, lin, logs, clamp, showVal, drawXS, mosId,
  Q, KB, EPS0, EPS_SI, EPS_OX, VTH, MOS, vtBody, carriers, niSi, muN, muP, pnj, isT, vOfI, scId, MUCOX, bjt, bjtIC, bjtSolveVBE,
  csSolve, csHF, twoStage, invOut, gate, KN, KP, WLN, FAB, opampDC, bwModel };
