// Stack applications: balanced brackets and postfix evaluation, as traces.
export interface StStep { i: number; stack: string[]; msg: string; ok?: boolean; bad?: boolean }

const PAIR: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

export function balanced(expr: string): StStep[] {
  const st: string[] = [];
  const s: StStep[] = [{ i: -1, stack: [], msg: `Scan "${expr}" left to right. Push every opening bracket; on a closing bracket, pop and check it matches.` }];
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if ('([{'.includes(c)) { st.push(c); s.push({ i, stack: [...st], msg: `'${c}' opens: push it.` }); }
    else if (')]}'.includes(c)) {
      if (!st.length) { s.push({ i, stack: [], bad: true, msg: `'${c}' closes, but the stack is empty — underflow. Not balanced.` }); return s; }
      const top = st.pop()!;
      if (top !== PAIR[c]) { s.push({ i, stack: [...st], bad: true, msg: `'${c}' closes, but the top was '${top}' — they don't match. Not balanced.` }); return s; }
      s.push({ i, stack: [...st], msg: `'${c}' closes and the top '${top}' matches: pop.` });
    }
  }
  if (st.length) s.push({ i: expr.length, stack: [...st], bad: true, msg: `End of input with ${st.join(' ')} still on the stack: something never closed. Not balanced.` });
  else s.push({ i: expr.length, stack: [], ok: true, msg: `End of input and the stack is empty: balanced.` });
  return s;
}

export function postfix(expr: string): StStep[] {
  const toks = expr.trim().split(/\s+/);
  const st: number[] = [];
  const s: StStep[] = [{ i: -1, stack: [], msg: `Evaluate "${expr}": push numbers; an operator pops two values (right one first), applies itself, and pushes the result.` }];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (/^-?\d+(\.\d+)?$/.test(t)) { st.push(Number(t)); s.push({ i, stack: st.map(String), msg: `${t} is a number: push.` }); continue; }
    if (st.length < 2) { s.push({ i, stack: st.map(String), bad: true, msg: `'${t}' needs two values but the stack has ${st.length}: the expression is malformed.` }); return s; }
    const b = st.pop()!, a = st.pop()!;
    const r = t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : t === '/' ? a / b : t === '^' ? a ** b : NaN;
    st.push(r);
    s.push({ i, stack: st.map(String), msg: `'${t}': pop ${b} and ${a}, compute ${a} ${t} ${b} = ${r}, push ${r}.` });
  }
  s.push({ i: toks.length, stack: st.map(String), ok: st.length === 1, bad: st.length !== 1, msg: st.length === 1 ? `Done: the value is ${st[0]}.` : `Done, but ${st.length} values are left — malformed expression.` });
  return s;
}

export function postfixValue(expr: string): number { const s = postfix(expr); const last = s[s.length - 1]; return Number(last.stack[0]); }
