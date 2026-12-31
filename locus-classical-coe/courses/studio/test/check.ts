// Shared checks for every studio course: structure, links between lessons, widgets, quizzes, videos,
// problem fields and answers that parse.
import type { CourseDef, Field } from '../src/kit/types';
import { isExprField, isTextField } from '../src/kit/types';
import { parseBlocks, widgetsIn as wIn } from '../src/kit/components/Rich';
import { tryEvaluate } from '../src/kit/math/expr';

export let fails = 0, passes = 0;
export function ok(cond: unknown, msg: string) {
  if (cond) passes++;
  else { fails++; console.log('  ✗', msg); }
}
export function eq(a: unknown, b: unknown, msg: string) {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  ok(A === B, `${msg}: got ${A}, want ${B}`);
}
/** the answer list a seq field expects, as numbers or strings */
export const seqOf = (f: Field) => (isTextField(f) ? (Array.isArray(f.text) ? f.text[0] : f.text).split(/[\s,;]+/).filter(Boolean) : []);

const widgetsIn = (src: string) => wIn(src).map((w) => w.name);
void parseBlocks;

export function structure(C: CourseDef) {
  const ids = C.lessons.map((l) => l.id);
  ok(new Set(ids).size === ids.length, `${C.key}: lesson ids are unique`);
  const tids = C.topics.map((t) => t.id);
  ok(new Set(tids).size === tids.length, `${C.key}: topic ids are unique`);
  const pids = C.problems.map((p) => p.id);
  ok(new Set(pids).size === pids.length, `${C.key}: problem ids are unique (${pids.filter((x, i) => pids.indexOf(x) !== i)})`);
  // MATLAB Lab examples: each one names a real lesson, so its "Try it in MATLAB" card appears
  for (const e of C.matlab?.examples ?? []) ok(ids.includes(e.lesson), `${C.key}: MATLAB example ${e.id} names lesson "${e.lesson}", which exists`);
  if (C.matlab) ok(C.matlab.examples.length > 0, `${C.key}: the MATLAB Lab has examples`);
  for (const l of C.lessons) {
    ok(C.parts.some((p) => p.n === l.part), `${l.id}: part ${l.part} exists`);
    for (const p of l.prereq ?? []) ok(ids.includes(p) && ids.indexOf(p) < ids.indexOf(l.id), `${l.id}: prerequisite ${p} exists and comes earlier`);
    ok(!l.practice || tids.includes(l.practice), `${l.id}: practice topic ${l.practice} exists`);
    ok(!!l.practice, `${l.id}: has a practice topic`);
    ok(l.quiz.length >= 4, `${l.id}: has at least 4 quiz questions`);
    l.quiz.forEach((q, i) => ok(q.a >= 0 && q.a < q.o.length && q.o.length >= 3, `${l.id} quiz ${i + 1}: answer index valid`));
    for (const src of [l.body, l.worked, l.exam ?? '']) {
      for (const w of widgetsIn(src)) ok(!!C.widgets[w], `${l.id}: widget "${w}" exists`);
      ok(!src.includes('${'), `${l.id}: no stray template interpolation`);
      const fences = (src.replace(/\\`/g, '`').match(/^\s*```/gm) ?? []).length;
      ok(fences % 2 === 0, `${l.id}: code fences are closed`);
      const opens = (src.match(/^\s*:::\S/gm) ?? []).length, closes = (src.match(/^\s*:::\s*$/gm) ?? []).length;
      ok(opens === closes, `${l.id}: callouts are closed (${opens} open, ${closes} close)`);
    }
    if (l.visual) ok(!!C.widgets[l.visual.widget], `${l.id}: visual widget ${l.visual.widget} exists`);
    ok(l.plain.length > 60 && l.body.length > 1500 && l.worked.length > 400, `${l.id}: plain, body and worked example are substantial`);
  }
  for (const t of C.topics) for (const l of t.lessons) ok(ids.includes(l), `topic ${t.id}: lesson ${l} exists`);
  for (const t of C.topics) ok(C.problems.some((p) => p.topic === t.id), `topic ${t.id}: has problems`);
  for (const p of C.problems) {
    ok(tids.includes(p.topic), `${p.id}: topic ${p.topic} exists`);
    ok(!p.lesson || ids.includes(p.lesson), `${p.id}: lesson ${p.lesson} exists`);
    if (p.visual) ok(!!C.widgets[p.visual[0]], `${p.id}: visual ${p.visual[0]} exists`);
    if (p.kind === 'mcq') ok(p.options && p.correct !== undefined && p.correct >= 0 && p.correct < p.options.length, `${p.id}: mcq answer valid`);
    else {
      ok((p.fields ?? []).length > 0, `${p.id}: has fields`);
      for (const f of p.fields ?? []) {
        if (isTextField(f)) ok(seqOf(f).length > 0, `${p.id}: text answer non-empty`);
        else if (!isExprField(f)) ok(Number.isFinite(f.answer), `${p.id}: numeric answer finite`);
      }
    }
    for (const src of [p.prompt, p.hint, p.solution, ...(p.steps ?? [])]) for (const w of widgetsIn(src)) ok(!!C.widgets[w], `${p.id}: widget ${w} exists`);
  }
  for (const [k, vs] of Object.entries(C.videos)) {
    ok(ids.includes(k), `videos: lesson ${k} exists`);
    for (const v of vs) ok(/^[\w-]{11}$/.test(v.id) && v.title && v.channel, `videos ${k}: ${v.id} well formed`);
  }
  for (const l of C.lessons) ok((C.videos[l.id] ?? []).length > 0, `${l.id}: has at least one video`);
  ok(/^\d{1,3} \d{1,3} \d{1,3}$/.test(C.accentRgb), `${C.key}: accentRgb is "r g b"`);
  const hex = [1, 3, 5].map((i) => parseInt(C.accent.slice(i, i + 2), 16)).join(' ');
  eq(hex, C.accentRgb, `${C.key}: accent hex and rgb agree`);
  ok(tryEvaluate('5/21') !== null, 'expression evaluator works');
}

export function report(name: string) {
  console.log(`${name}: ${passes} checks passed, ${fails} failed`);
}
