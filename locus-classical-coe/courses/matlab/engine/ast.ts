// Syntax tree for the MATLAB subset.

export type Expr =
  | { t: 'num'; v: number; imag: boolean }
  | { t: 'str'; v: string; dq: boolean }
  | { t: 'id'; name: string; line: number; col: number }
  | { t: 'end' }
  | { t: 'colon' }
  | { t: 'bin'; op: string; a: Expr; b: Expr; line: number; col: number }
  | { t: 'un'; op: string; a: Expr }
  | { t: 'post'; op: string; a: Expr }
  | { t: 'range'; a: Expr; s: Expr | null; b: Expr }
  | { t: 'index'; obj: Expr; kind: '()' | '{}'; args: Expr[]; line: number; col: number }
  | { t: 'field'; obj: Expr; name: string | null; dyn: Expr | null }
  | { t: 'matrix'; rows: Expr[][]; cell: boolean }
  | { t: 'anon'; params: string[]; body: Expr; text: string }
  | { t: 'handle'; name: string }
  | { t: 'paren'; e: Expr };

export type Stmt =
  | { t: 'expr'; e: Expr; print: boolean; line: number }
  | { t: 'assign'; lhs: LValue[]; rhs: Expr; print: boolean; line: number }
  | { t: 'if'; clauses: { cond: Expr; body: Stmt[] }[]; other: Stmt[] | null; line: number }
  | { t: 'for'; v: LValue; iter: Expr; body: Stmt[]; line: number }
  | { t: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { t: 'switch'; e: Expr; cases: { val: Expr; body: Stmt[] }[]; other: Stmt[] | null; line: number }
  | { t: 'try'; body: Stmt[]; id: string | null; handler: Stmt[]; line: number }
  | { t: 'break'; line: number }
  | { t: 'continue'; line: number }
  | { t: 'return'; line: number }
  | { t: 'cmd'; name: string; args: string[]; print: boolean; line: number }
  | { t: 'global'; names: string[]; line: number };

/** one step of an assignment target: x(…), x{…}, x.f */
export type Sel = { kind: '()' | '{}'; args: Expr[] } | { kind: '.'; name: string | null; dyn: Expr | null };

/** an assignment target; name '~' discards an output */
export interface LValue { name: string; sels: Sel[] }

export interface FuncDef {
  name: string;
  params: string[];
  outs: string[];
  body: Stmt[];
  line: number;
}

export interface Program {
  body: Stmt[];
  funcs: Map<string, FuncDef>;
}
