// A small code editor in MATLAB's colours: blue keywords, purple strings, green comments, line
// numbers, Tab indents, Ctrl+Enter runs, Ctrl+/ comments a line, and the error line is marked.
import { useEffect, useRef } from 'react';

const KW = new Set(['if', 'elseif', 'else', 'end', 'for', 'parfor', 'while', 'switch', 'case', 'otherwise', 'break', 'continue', 'return', 'function', 'try', 'catch', 'global', 'persistent']);
const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
// code must show >= and ~= as typed, not as ligatures
const NOLIG = { fontVariantLigatures: 'none' as const, fontFeatureSettings: '"liga" 0, "calt" 0' };

/** highlight one line of MATLAB as HTML */
function hl(line: string, inBlock: boolean): { html: string; block: boolean } {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const trimmed = line.trim();
  if (inBlock || trimmed === '%{') {
    return { html: `<span style="color:#028009">${esc(line)}</span>`, block: trimmed === '%}' ? false : true };
  }
  let out = '';
  let i = 0;
  let prevValue = false;
  let bracket = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === '%' || (c === '.' && line.startsWith('...', i))) {
      out += `<span style="color:#028009">${esc(line.slice(i))}</span>`;
      break;
    }
    if (c === '"' || (c === "'" && !(prevValue && !(bracket > 0 && /\s/.test(line[i - 1] ?? ''))))) {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === c) { if (line[j + 1] === c) { j += 2; continue; } break; }
        j++;
      }
      const done = j < line.length;
      out += `<span style="color:${done ? '#A709F5' : '#B20000'}">${esc(line.slice(i, j + 1))}</span>`;
      i = j + 1;
      prevValue = true;
      continue;
    }
    if (/[A-Za-z]/.test(c)) {
      let j = i;
      while (j < line.length && /\w/.test(line[j])) j++;
      const w = line.slice(i, j);
      if (KW.has(w) && !(w === 'end' && bracket > 0)) out += `<span style="color:#0E00FF">${w}</span>`;
      else out += esc(w);
      prevValue = !KW.has(w) || w === 'end';
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < line.length && /[0-9.eEij]/.test(line[j])) j++;
      out += esc(line.slice(i, j));
      i = j;
      prevValue = true;
      continue;
    }
    if (c === '(' || c === '[' || c === '{') bracket++;
    if (c === ')' || c === ']' || c === '}') bracket = Math.max(0, bracket - 1);
    prevValue = c === ')' || c === ']' || c === '}' || (c === "'" && prevValue);
    out += esc(c);
    i++;
  }
  return { html: out, block: false };
}

export function highlight(code: string): string[] {
  let block = false;
  return code.split('\n').map((l) => {
    const r = hl(l, block);
    block = r.block;
    return r.html || ' ';
  });
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  errorLine?: number | null;
  minRows?: number;
  label?: string;
}

export function Editor({ value, onChange, onRun, errorLine, minRows = 14, label = 'MATLAB code' }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const pre = useRef<HTMLDivElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const lines = highlight(value);
  const rows = Math.max(minRows, lines.length + 1);
  const LH = 20;

  const sync = () => {
    const t = ta.current;
    if (!t) return;
    if (pre.current) pre.current.style.transform = `translate(${-t.scrollLeft}px, ${-t.scrollTop}px)`;
    if (gutter.current) gutter.current.style.transform = `translateY(${-t.scrollTop}px)`;
  };
  useEffect(sync, [value]);

  const edit = (next: string, selStart: number, selEnd = selStart) => {
    onChange(next);
    requestAnimationFrame(() => {
      const t = ta.current;
      if (t) { t.selectionStart = selStart; t.selectionEnd = selEnd; }
    });
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const t = e.currentTarget;
    const { selectionStart: a, selectionEnd: b, value: v } = t;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun(); return; }
    if (e.key === 'F5') { e.preventDefault(); onRun(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', a - 1) + 1;
      if (a === b && !e.shiftKey) { edit(v.slice(0, a) + '    ' + v.slice(b), a + 4); return; }
      const le = v.indexOf('\n', b - 1) === -1 ? v.length : v.indexOf('\n', b - (b > a && v[b - 1] === '\n' ? 1 : 0));
      const block = v.slice(ls, le);
      const nb = e.shiftKey ? block.replace(/^ {1,4}/gm, '') : block.replace(/^/gm, '    ');
      edit(v.slice(0, ls) + nb + v.slice(le), ls, ls + nb.length);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.key === 'r' || e.key === 't')) {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', a - 1) + 1;
      const le = v.indexOf('\n', b) === -1 ? v.length : v.indexOf('\n', b);
      const block = v.slice(ls, le);
      const all = block.split('\n').every((l) => /^\s*%/.test(l) || !l.trim());
      const uncomment = e.key === 't' || (e.key === '/' && all);
      const nb = uncomment ? block.replace(/^(\s*)% ?/gm, '$1') : block.replace(/^/gm, '% ');
      edit(v.slice(0, ls) + nb + v.slice(le), ls, ls + nb.length);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', a - 1) + 1;
      const cur = v.slice(ls, a);
      let indent = (/^\s*/.exec(cur) ?? [''])[0];
      if (/^\s*(if|for|while|switch|function|try|else|elseif|case|otherwise|catch|parfor)\b/.test(cur) && !/\bend\s*;?\s*$/.test(cur)) indent += '    ';
      edit(v.slice(0, a) + '\n' + indent + v.slice(b), a + 1 + indent.length);
      return;
    }
  };

  return (
    <div className="relative overflow-hidden rounded-md border border-[#C8C8C8] bg-white" style={{ fontFamily: MONO, fontSize: 13, ...NOLIG }}>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 overflow-hidden border-r border-[#E4E4E4] bg-[#F7F7F7] text-right text-[11.5px] text-[#9A9A9A]">
        <div ref={gutter} className="pt-2" style={{ lineHeight: `${LH}px` }}>
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="pr-2" style={{ background: errorLine === i + 1 ? '#FBD9D9' : undefined, color: errorLine === i + 1 ? '#B20000' : undefined }}>{i + 1}</div>
          ))}
        </div>
      </div>
      <div className="relative ml-10 overflow-hidden" style={{ height: rows * LH + 16 }}>
        <div ref={pre} aria-hidden className="pointer-events-none absolute left-0 top-0 whitespace-pre px-3 pt-2 text-[#000]" style={{ lineHeight: `${LH}px`, tabSize: 4, ...NOLIG }}>
          {lines.map((h, i) => (
            <div key={i} style={{ background: errorLine === i + 1 ? '#FDECEC' : undefined, minWidth: '100%' }} dangerouslySetInnerHTML={{ __html: h }} />
          ))}
        </div>
        <textarea
          ref={ta}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={sync}
          onKeyDown={onKey}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={label}
          wrap="off"
          className="absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent px-3 pt-2 text-transparent caret-black outline-none selection:bg-[#B5D5FF]"
          style={{ lineHeight: `${LH}px`, tabSize: 4, fontFamily: MONO, fontSize: 13, ...NOLIG }}
        />
      </div>
    </div>
  );
}

/** read-only code with MATLAB colours */
export function CodeBlock({ code }: { code: string }) {
  const lines = highlight(code);
  return (
    <pre className="overflow-x-auto rounded-md border border-[#D6D6D6] bg-white px-3 py-2.5 text-[12.5px] leading-[19px] text-black" style={{ fontFamily: MONO, ...NOLIG }}>
      {lines.map((h, i) => <div key={i} dangerouslySetInnerHTML={{ __html: h }} />)}
    </pre>
  );
}
