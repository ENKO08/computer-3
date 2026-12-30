// Marking typed answers: numbers within a tolerance, expressions by sampling, and text answers
// (sequences, sets and words) with forgiving separators. Pure, so the tests can use it too.
import type { Field, TextField } from './types';
import { isExprField, isTextField } from './types';
import { tryEvaluate, exprEquivalent } from './math/expr';
import { radixValue, sameValue } from './math/radix';

const tokens = (s: string) => s.replace(/->|=>|→|⟶/g, ',').split(/[\s,;|]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]+/g, '');

export function checkText(f: TextField, typed: string): boolean | null {
  if (!typed.trim()) return null;
  const accepted = Array.isArray(f.text) ? f.text : [f.text];
  if (f.mode === 'word') return accepted.some((a) => squash(a) === squash(typed));
  if (f.mode === 'radix') {
    const got = radixValue(typed, f.base ?? 16);
    if (!got) return null;
    return accepted.some((a) => { const want = radixValue(a, f.base ?? 16); return !!want && sameValue(want, got); });
  }
  const got = tokens(typed);
  return accepted.some((a) => {
    const want = tokens(a);
    if (want.length !== got.length) return false;
    if (f.mode === 'set') { const x = [...want].sort(), y = [...got].sort(); return x.every((v, i) => v === y[i]); }
    return want.every((v, i) => v === got[i]);
  });
}

export function checkField(f: Field, typed: string): boolean | null {
  if (isTextField(f)) return checkText(f, typed);
  if (isExprField(f)) return exprEquivalent(typed, f.expr, f.vars, { tol: f.tol, ranges: f.ranges }).ok;
  const v = tryEvaluate(typed);
  if (v === null) return null;
  if (!Number.isFinite(f.answer)) return v === f.answer;
  const tol = f.abs !== undefined ? f.abs : (f.tol ?? 0.02) * Math.abs(f.answer);
  return Math.abs(v - f.answer) <= tol + 1e-9;
}

