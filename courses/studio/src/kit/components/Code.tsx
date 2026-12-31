// Code blocks with light syntax colouring for Python, C-like code, pseudocode and assembly.
// Widgets pass `active` to light up the line being executed.
import { memo, ReactNode, useState } from 'react';

type Lang = 'python' | 'c' | 'pseudo' | 'asm' | 'text';

const PY_KW = new Set('def return if elif else while for in not and or is None True False class import from as pass break continue lambda yield with try except finally raise global del'.split(' '));
const PY_BI = new Set('print len range int str float list dict set tuple min max ord chr abs sum enumerate zip sorted reversed append pop heapq heappush heappop self'.split(' '));
const C_KW = new Set('int void char float double long short unsigned signed struct return if else while for do break continue switch case default NULL sizeof typedef const static bool true false new delete class public private include define'.split(' '));
const PS_KW = new Set('BEGIN END IF THEN ELSE ELSEIF ENDIF WHILE DO ENDWHILE FOR TO STEP ENDFOR EACH REPEAT UNTIL RETURN SET PRINT READ INPUT OUTPUT CALL FUNCTION PROCEDURE CASE OF OTHERWISE AND OR NOT NULL TRUE FALSE INCREMENT DECREMENT SWAP BREAK DOWNTO INSERT DELETE'.split(' '));
const ASM_REG = new Set('A B C D E H L M SP PC PSW AX BX CX DX AL AH BL BH CL CH DL DH SI DI BP CS DS ES SS IP R0 R1 R2 R3 R4 R5 R6 R7 DPTR ACC'.split(' '));

const COL = { kw: 'rgb(var(--t-ckw))', bi: 'rgb(var(--t-deep))', fn: 'rgb(var(--t-cfn))', str: 'rgb(var(--t-mi))', num: 'rgb(var(--t-cnum))', com: 'rgb(var(--t-mute))', reg: 'rgb(var(--t-creg))', lbl: 'rgb(var(--t-clbl))' };

function span(text: string, color: string | null, key: number, italic = false): ReactNode {
  return color ? <span key={key} style={{ color, fontStyle: italic ? 'italic' : undefined }}>{text}</span> : text;
}

function colourLine(line: string, lang: Lang): ReactNode[] {
  if (lang === 'text') return [line];
  const out: ReactNode[] = [];
  let k = 0;
  // comment start
  const comRe = lang === 'python' ? /#.*/ : lang === 'asm' ? /;.*/ : lang === 'pseudo' ? /(\/\/|#).*/ : /\/\/.*|\/\*.*?\*\/|^\s*#\s*include.*/;
  const cm = comRe.exec(line);
  const code = cm ? line.slice(0, cm.index) : line;
  const re = /("[^"]*"|'[^']*'|\b\d+(?:\.\d+)?[HhBb]?\b|0x[0-9A-Fa-f]+|\b[A-Za-z_][A-Za-z_0-9]*\b|:|[^\sA-Za-z_0-9"']+|\s+)/g;
  let m: RegExpExecArray | null;
  let prevWord = '';
  const toks: string[] = [];
  while ((m = re.exec(code))) toks.push(m[0]);
  toks.forEach((t, i) => {
    const next = toks.slice(i + 1).find((x) => x.trim());
    if (/^["']/.test(t)) out.push(span(t, COL.str, k++));
    else if (/^(\d|0x)/.test(t)) out.push(span(t, COL.num, k++));
    else if (/^[A-Za-z_]/.test(t)) {
      if (lang === 'python') {
        if (PY_KW.has(t)) out.push(span(t, COL.kw, k++));
        else if (prevWord === 'def' || prevWord === 'class') out.push(span(t, COL.fn, k++));
        else if (PY_BI.has(t)) out.push(span(t, COL.bi, k++));
        else if (next === '(') out.push(span(t, COL.fn, k++));
        else out.push(t);
      } else if (lang === 'c') {
        if (C_KW.has(t)) out.push(span(t, COL.kw, k++));
        else if (next === '(') out.push(span(t, COL.fn, k++));
        else out.push(t);
      } else if (lang === 'pseudo') {
        if (PS_KW.has(t)) out.push(span(t, COL.kw, k++));
        else if (next === '(') out.push(span(t, COL.fn, k++));
        else out.push(t);
      } else {
        // asm: a label before ':', the first word is a mnemonic, registers in gold
        if (next === ':' && !prevWord) out.push(span(t, COL.lbl, k++));
        else if (!prevWord || prevWord.endsWith(':')) out.push(span(t, COL.kw, k++));
        else if (ASM_REG.has(t.toUpperCase())) out.push(span(t, COL.reg, k++));
        else out.push(t);
      }
      prevWord = t;
      return;
    } else {
      if (lang === 'asm' && t === ':') prevWord = '';
      out.push(t);
    }
  });
  if (cm) out.push(span(cm[0], COL.com, k++, true));
  return out;
}

const LABEL: Record<Lang, string> = { python: 'Python', c: 'C', pseudo: 'Pseudocode', asm: 'Assembly', text: '' };

export const Code = memo(function Code({ code, lang = 'text', title, active = [], className = '' }: { code: string; lang?: string; title?: string; active?: number[]; className?: string }) {
  const L = (['python', 'c', 'pseudo', 'asm', 'text'].includes(lang) ? lang : lang === 'cpp' || lang === 'java' ? 'c' : 'text') as Lang;
  const lines = code.replace(/\s+$/, '').split('\n');
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const text = code.replace(/\s+$/, '');
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 1200); };
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        if (document.execCommand('copy')) done();
        ta.remove();
      } catch { /* copying is not allowed here */ }
    };
    try { navigator.clipboard ? navigator.clipboard.writeText(text).then(done, fallback) : fallback(); } catch { fallback(); }
  };
  return (
    <div className={`code-block my-4 overflow-hidden rounded-xl border border-ink/[0.09] bg-bg-well ${className}`}>
      <div className="flex items-center gap-2 border-b border-ink/[0.06] px-3 py-1.5 text-[11px]">
        <span className="flex gap-1"><i className="h-2 w-2 rounded-full bg-ink/10" /><i className="h-2 w-2 rounded-full bg-ink/10" /><i className="h-2 w-2 rounded-full bg-ink/10" /></span>
        {LABEL[L] && <span className="font-semibold text-accent">{LABEL[L]}</span>}
        {title && <span className="truncate text-ink-dim">{title}</span>}
        <button onClick={copy} className="ml-auto rounded px-1.5 py-0.5 text-ink-mute hover:bg-ink/5 hover:text-ink">{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre className="overflow-x-auto py-2.5 font-mono text-[12.8px] leading-[1.62]">
        {lines.map((ln, i) => {
          const on = active.includes(i + 1);
          return (
            <div key={i} className={`flex pr-4 ${on ? 'bg-accent/[0.13]' : ''}`} style={on ? { boxShadow: 'inset 3px 0 0 rgb(var(--accent))' } : undefined}>
              <span className="w-9 shrink-0 select-none pr-3 text-right text-[11px] leading-[1.62rem] text-ink-mute" style={{ lineHeight: 'inherit' }}>{i + 1}</span>
              <code className="whitespace-pre text-[rgb(var(--t-code))]">{colourLine(ln, L)}{ln === '' ? ' ' : ''}</code>
            </div>
          );
        })}
      </pre>
    </div>
  );
});
