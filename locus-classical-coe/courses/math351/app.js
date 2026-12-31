// Exam page logic. Needs questions.js and KaTeX loaded first.
{
const $ = i => document.getElementById(i), KEY = 'math351-cbe-v1', L = 'ABCDE';
const ALL = Object.fromEntries(PAPERS.flatMap(p => p.qs).map(q => [q.id, q]));
const TN = Object.fromEntries(TOPICS.map(t => [t[0], t[1]]));
const SLIPS = [
  ['2.1, p. 5', 'Jacobi Example 2 gives $x_1^{(2)}=14.677$.', 'The division by 12 was missed. It is $1.2231$, so its error is $59.1\\%$, not $96.59\\%$.'],
  ['2.1, pp. 5 and 11', 'The error for $1.0\\to0.5$ is printed as $67.662\\%$.', '$|(0.5-1)/0.5|\\times100=100\\%$.'],
  ['2.1, p. 4', 'The maximum error after iteration 1 is printed as $108.53\\%$.', 'The three errors listed are $72.76\\%$, $85.21\\%$ and $95.50\\%$, so the maximum is $95.50\\%$.'],
  ['2.2, p. 11', 'Newton Exercise 5 uses $-1.70312$ in the second iteration and gets $(2.10773,\\,0.68232)$.', 'The second entry of $F$ is $0.02441$, which gives $(1.9007,\\,0.3112)$.'],
  ['4.3, p. 6', 'The six-segment 3/8 rule gives $11{,}601.47$.', 'Two digits are swapped. It is $11{,}061.47$.'],
  ['4.3, p. 7', 'The working for $I_2$ uses $f(x_0)$ to $f(x_3)$.', 'It should use $f(x_4)$ to $f(x_7)$. The printed result, $6697.27$, is right.'],
  ['1.3, p. 14', 'The final $A^{-1}$ shows $0.4762$, $0.08333$ and $-5.050$.', 'From the columns above it, these are $0.04762$, $-0.08333$ and $-5.000$.'],
  ['1.4, p. 8', 'Cholesky example: $h_{32}=\\tfrac12(5-1)=\\sqrt9$.', '$h_{32}=2$. The $\\sqrt9=3$ belongs to $h_{33}$.'],
  ['1.4, p. 10', 'The last diagonal entry of $L$ is $0.1$.', 'It is $1$, because $L$ is unit lower triangular.']];
let S = { att: null, best: {}, timed: true }, last = 0;

const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tex = (s, d) => { if (!window.katex) return esc(s); try { return katex.renderToString(s, { displayMode: d, throwOnError: false, strict: false }); } catch { return esc(s); } };
const T = s => s.replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$([.,;:]?)/g, (_, d, i, e) => d ? tex(d, true) : /bmatrix/.test(i) ? `<span class="mx">${tex(i)}</span>${e}` : i.length < 22 ? `<span class="nb">${tex(i)}${e}</span>` : tex(i) + e);
const num = v => { const t = String(v ?? '').trim().replace(/[−–]/g, '-').replace(/\s|%/g, '').replace(',', '.'); const f = t.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/); return f ? f[1] / f[2] : /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? +t : NaN; };
const show = p => p.d ?? String(p.a).replace('-', '−');
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const optsOf = q => q.tf !== undefined ? ['True', 'False'] : q.o, rightOf = q => q.tf !== undefined ? (q.tf ? 0 : 1) : (q.a ?? 0);
const seq = n => [...Array(n).keys()];
const perm = (q, i) => S.att?.perm[q.id]?.[i] ?? seq(5);
const blank = v => v === undefined || v === null || v === '';
const isDone = (q, a) => q.p ? q.p.every((_, i) => !blank(a?.[i])) : !blank(a);
const partOk = (p, v) => p.o ? v === 0 : Math.abs(num(v) - p.a) <= p.e + 1e-9;
const mark = (q, a) => q.p ? Math.round(q.k * q.p.filter((p, i) => !blank(a?.[i]) && partOk(p, a[i])).length / q.p.length * 100) / 100 : a === rightOf(q) ? q.k : 0;
const total = ids => ids.reduce((s, i) => s + ALL[i].k, 0);
const fmt = n => String(Math.round(n * 100) / 100);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const start = (kind, id) => {
  const P = PAPERS.find(p => p.id === id), qs = kind === 'drill' ? Object.values(ALL).filter(q => q.t === id) : P.qs, perms = {};
  for (const q of qs) perms[q.id] = q.p ? q.p.map(p => p.o ? shuffle(seq(p.o.length)) : null) : [q.tf !== undefined ? [0, 1] : q.keep ? seq(q.o.length) : shuffle(seq(q.o.length))];
  S.att = { kind, id, name: P ? P.name : id + ' ' + TN[id], ids: qs.map(q => q.id), perm: perms, ans: {}, flag: {}, seen: {}, cur: 0, left: P && S.timed ? P.min * 60 : null, done: false };
  save(); go('exam');
};
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
const route = () => {
  let v = location.hash.slice(1); if (v === 'midsem-solutions') v = 'solutions';
  if (v === 'exam' && (!S.att || S.att.done) || v === 'results' && !S.att?.done || !['exam', 'results', 'solutions'].includes(v)) v = 'home';
  for (const m of ['home', 'exam', 'results', 'solutions']) $(m).hidden = m !== v;
  if ($('ask').open) $('ask').close();
  last = Date.now(); ({ home, exam, results, solutions })[v](); scrollTo(0, 0);
};

function home() {
  $('timed').checked = S.timed;
  const a = S.att, open = a && !a.done;
  $('resume').hidden = !open;
  if (open) $('resume').innerHTML = `<p>You have an unfinished attempt: <b>${esc(a.name)}</b>, ${a.ids.filter(i => isDone(ALL[i], a.ans[i])).length} of ${a.ids.length} answered.</p><button class="main" data-go="exam">Resume</button>`;
  const cell = (p, t) => { const n = p.qs.filter(q => q.t === t).length; return `<td aria-label="${n} questions"><span class="dots">${n ? '<i></i>'.repeat(n) : '<i class="o"></i>'}</span></td>`; };
  $('sheet').innerHTML = `<thead><tr><th scope="col">Questions per lecture</th>${PAPERS.map(p => `<th scope="col">${p.name}</th>`).join('')}</tr></thead><tbody>` +
    [1, 2, 3, 4].map(u => `<tr class="unit"><th colspan="5" scope="colgroup">Unit ${u}: ${UNITS[u]}</th></tr>` + TOPICS.filter(t => t[2] === u).map(t => `<tr class="row"><th scope="row"><button data-drill="${t[0]}"><b>${t[0]}</b>${t[1]}</button></th>${PAPERS.map(p => cell(p, t[0])).join('')}</tr>`).join('')).join('') +
    `</tbody><tfoot><tr><th scope="row">Take a paper</th>${PAPERS.map(p => `<td><button class="${p.id === 'mid' ? '' : 'main'}" data-paper="${p.id}" aria-label="Start ${p.name}">Start</button></td>`).join('')}</tr>` +
    [['Questions', p => p.qs.length], ['Marks', p => total(p.qs.map(q => q.id))], ['Suggested minutes', p => p.min], ['Your best score', p => S.best[p.id] === undefined ? '–' : S.best[p.id] + '%']].map(([n, f]) => `<tr><th scope="row">${n}</th>${PAPERS.map(p => `<td>${f(p)}</td>`).join('')}</tr>`).join('') + '</tfoot>';
  $('slips').innerHTML = SLIPS.map(s => `<li><b>Notes ${s[0]}</b><span>${T(s[1])}</span><span>${T(s[2])}</span></li>`).join('');
}

const choices = (q, list, part, val, off) => `<fieldset class="choices" ${off ? 'disabled' : ''}><legend class="scroll" style="position:absolute;width:1px;height:1px;overflow:hidden">Options</legend>${perm(q, part).map((o, i) => `<label class="opt" for="${q.id}-${part}-${o}"><input type="radio" id="${q.id}-${part}-${o}" name="${q.id}-${part}" data-part="${part}" value="${o}" ${val === o ? 'checked' : ''}><span class="bub">${L[i]}</span><span>${T(list[o])}</span></label>`).join('')}</fieldset>`;

function exam() {
  const a = S.att, q = ALL[a.ids[a.cur]], v = a.ans[q.id], n = a.ids.length, seen = a.seen[q.id], drill = a.kind === 'drill';
  $('pname').textContent = a.name; $('finish').textContent = 'Finish';
  $('qbox').innerHTML = `<div class="meta"><h2>Question ${a.cur + 1}${drill ? ` of ${n}` : ''}</h2><span>${q.k} mark${q.k > 1 ? 's' : ''}</span></div><div class="stem">${T(q.q)}</div>` +
    (q.p ? `<div class="parts">${q.p.map((p, i) => (p.h ? `<h3>${T(p.h)}</h3>` : '') + `<div class="part">${p.o ? `<span>${tex(p.l)} =</span>` + choices(q, p.o, i, v?.[i], seen) : `<label for="${q.id}-${i}">${tex(p.l)} =</label><input type="text" id="${q.id}-${i}" data-part="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(v?.[i] ?? '')}" ${seen ? 'disabled' : ''}>`}</div>`).join('')}</div>` : choices(q, optsOf(q), 0, v, seen)) +
    (seen ? `<div aria-live="polite">${verdict(q, v)}${q.p ? ptable(q, v) : `<p style="margin-top:8px">Right answer: <b>${L[perm(q, 0).indexOf(rightOf(q))]}</b></p>`}${working(q)}</div>` : '') +
    `<div class="nav"><div><button data-step="-1" ${a.cur ? '' : 'hidden'}>Previous</button><button data-flag>${a.flag[q.id] ? 'Remove flag' : 'Flag'}</button></div><div>${drill && !seen ? '<button class="main" data-check>Check answer</button>' : ''}<button class="${drill && !seen ? '' : 'main'}" data-step="1">${a.cur < n - 1 ? 'Next' : 'Finish'}</button></div></div>`;
  cells(); clock();
}
const cells = () => { const a = S.att; $('cells').innerHTML = a.ids.map((i, k) => `<button data-q="${k}" class="${isDone(ALL[i], a.ans[i]) ? 'done' : ''} ${k === a.cur ? 'now' : ''} ${a.flag[i] ? 'flag' : ''}" aria-label="Question ${k + 1}${isDone(ALL[i], a.ans[i]) ? ', answered' : ''}${a.flag[i] ? ', flagged' : ''}">${k + 1}</button>`).join(''); };
const clock = () => { const l = S.att.left; $('clock').textContent = l === null ? 'Untimed' : `${Math.floor(l / 60)}:${String(Math.floor(l % 60)).padStart(2, '0')} left`; };

const verdict = (q, v) => { const g = mark(q, v), none = q.p ? !v || q.p.every((_, i) => blank(v[i])) : blank(v); return `<p class="tag ${g === q.k ? 'ok' : 'no'}" style="margin-top:20px">${none ? 'Not answered' : g === q.k ? 'Correct' : g ? 'Partly correct' : 'Not correct'}, ${fmt(g)} of ${q.k}</p>`; };
const working = q => `<div class="sol"><h3>Working</h3><ol>${q.s.map(x => `<li>${T(x)}</li>`).join('')}</ol>${q.w ? `<p><b>Watch out.</b> ${T(q.w)}</p>` : ''}<p class="src">${q.n}</p></div>`;
const ptable = (q, v) => `<div class="scroll"><table class="ptab"><tr><th>Part</th>${v !== null ? '<th>You</th>' : ''}<th>Answer</th></tr>${q.p.map((p, i) => { const val = v?.[i], ok = !blank(val) && partOk(p, val); return `<tr><td>${p.h ? T(p.h) + '<br>' : ''}${tex(p.l)}</td>${v !== null ? `<td class="${ok ? 'good' : 'bad'}">${blank(val) ? 'Blank' : p.o ? T(p.o[val]) : esc(val)} ${ok ? '✓' : '✗'}</td>` : ''}<td>${p.o ? T(p.o[0]) : show(p)}</td></tr>`; }).join('')}</table></div>`;
const review = (q, no, v, solo) => `<article class="rev"><div class="meta"><h2>Question ${no}</h2><span>${q.t} ${TN[q.t]}, ${q.k} mark${q.k > 1 ? 's' : ''}</span></div><div class="stem">${T(q.q)}</div>` +
  (q.p ? ptable(q, solo ? null : v) : `<ol class="o">${(solo ? seq(optsOf(q).length) : perm(q, 0)).map((o, i) => { const r = o === rightOf(q), mine = !solo && v === o; return `<li class="${r ? 'right' : mine ? 'mine' : ''}"><span class="bub">${L[i]}</span><span>${T(optsOf(q)[o])}${r ? `<small class="good">${mine ? 'Your answer, correct' : 'Right answer'}</small>` : mine ? '<small class="bad">Your answer</small>' : ''}</span></li>`; }).join('')}</ol>`) +
  (solo ? '' : verdict(q, v)) + working(q) + '</article>';

const submit = () => {
  const a = S.att; a.done = true; a.score = a.ids.reduce((s, i) => s + mark(ALL[i], a.ans[i]), 0);
  if (a.kind === 'paper') { const pc = Math.round(a.score / total(a.ids) * 100); S.best[a.id] = Math.max(S.best[a.id] ?? 0, pc); }
  save(); go('results');
};
function results() {
  const a = S.att, tot = total(a.ids), by = {};
  for (const i of a.ids) { const q = ALL[i], b = by[q.t] ??= [0, 0]; b[0] += mark(q, a.ans[i]); b[1] += q.k; }
  $('scorebox').innerHTML = `<div class="score"><div><h1 style="font-size:24px;letter-spacing:0;margin-bottom:12px">${esc(a.name)}</h1><strong>${Math.round(a.score / tot * 100)}%</strong><p style="margin-top:10px">${fmt(a.score)} of ${tot} marks</p></div><div class="bars">${Object.entries(by).sort().map(([t, b]) => `<div><span>${t} ${TN[t]}</span><u><i style="width:${b[0] / b[1] * 100}%"></i></u><span>${fmt(b[0])}/${b[1]}</span></div>`).join('')}</div></div>`;
  $('tools').innerHTML = `<button class="main" data-again>Try it again</button><button class="gohome">Back to the papers</button><label for="lost" style="display:flex;gap:9px;align-items:center;min-height:44px"><input type="checkbox" id="lost">Only questions where I lost marks</label>`;
  const draw = () => { const l = $('lost').checked; $('review').innerHTML = a.ids.map((i, k) => l && mark(ALL[i], a.ans[i]) === ALL[i].k ? '' : review(ALL[i], k + 1, a.ans[i])).join('') || '<p>You lost no marks on this one.</p>'; };
  $('lost').onchange = draw; draw();
}
function solutions() { if (!$('midsol').innerHTML) $('midsol').innerHTML = MIDSEM.map(q => review(q, q.no, undefined, true)).join(''); }

const ask = () => { const a = S.att, left = a.ids.filter(i => !isDone(ALL[i], a.ans[i])).length; $('askp').textContent = left ? `${left} question${left > 1 ? 's are' : ' is'} not fully answered.` : 'Every question is answered.'; $('ask').showModal(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, a = S.att;
  if (d.paper) start('paper', d.paper); else if (d.drill) start('drill', d.drill); else if (d.go) go(d.go);
  else if (b.classList.contains('gohome')) go('home');
  else if ('again' in d) start(a.kind, a.id);
  else if (d.q) { a.cur = +d.q; save(); exam(); }
  else if (d.step) { const n = a.cur + +d.step; if (n >= a.ids.length) ask(); else { a.cur = n; save(); exam(); scrollTo(0, 0); } }
  else if ('flag' in d) { const i = a.ids[a.cur]; a.flag[i] = !a.flag[i]; b.textContent = a.flag[i] ? 'Remove flag' : 'Flag'; save(); cells(); }
  else if ('check' in d) { a.seen[a.ids[a.cur]] = true; save(); exam(); }
});
$('qbox').addEventListener('input', e => {
  const t = e.target, a = S.att, q = ALL[a.ids[a.cur]]; if (t.dataset.part === undefined) return;
  const v = t.type === 'radio' ? +t.value : t.value;
  if (q.p) { const r = a.ans[q.id] ??= q.p.map(() => null); r[+t.dataset.part] = v; } else a.ans[q.id] = v;
  save(); cells();
});
$('timed').onchange = e => { S.timed = e.target.checked; save(); };
$('tosol').onclick = () => go('midsem-solutions'); $('trymid').onclick = () => start('paper', 'mid');
$('finish').onclick = ask; $('askno').onclick = () => $('ask').close(); $('askyes').onclick = () => { $('ask').close(); submit(); };
setInterval(() => {
  const a = S.att, now = Date.now(), dt = (now - last) / 1000; last = now;
  if ($('exam').hidden || !a || a.done || a.left === null) return;
  a.left = Math.max(0, a.left - dt); clock(); save(); if (!a.left) submit();
}, 1000);
const boot = d => {
  try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
  if (d?.att) S = { ...S, ...d };
  if (S.att && !S.att.ids?.every(i => ALL[i])) S.att = null;
  addEventListener('hashchange', route); route();
};
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
