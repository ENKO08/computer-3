/**
 * The lesson Markdown dialect (shared by every studio course).
 *   ## / ### headings, paragraphs, - bullets, 1. numbered steps, | tables |, ---
 *   $inline math$, $$display math$$ (may span lines), **bold**, *italic*, `code`, [link](#hash)
 *   ```python | c | pseudo | asm | text  optional title …```   code blocks with line numbers
 *   :cy[...] :au[...] :co[...] :mi[...] :pu[...] :ac[...]   colours (:ac = the course accent)
 *   :::note|key|example|worked|derive|warn|try|tip Title ... :::   callout boxes
 *   :::solution Title ... :::   a worked solution that opens on click (try first!)
 *   :::pair ... :::   its blocks side by side on wide screens (pseudocode beside Python)
 *   @widget name | argument   an interactive widget from the course's registry
 */
import { createContext, ReactNode, useContext, Fragment, useState } from 'react';
import { Tex } from './Tex';
import { Code } from './Code';

export interface RichCtx { widget?: (name: string, arg: string, key: string) => ReactNode }
export const RichContext = createContext<RichCtx>({});

type Block =
  | { t: 'h2' | 'h3'; text: string }
  | { t: 'math'; tex: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'callout'; kind: string; title: string; body: Block[] }
  | { t: 'widget'; name: string; arg: string }
  | { t: 'code'; lang: string; title: string; code: string }
  | { t: 'table'; rows: string[][] }
  | { t: 'hr' }
  | { t: 'p'; text: string };

const isBlockStart = (l: string) => /^(#{2,3} |\$\$|- |\d+\. |:::|@widget |\||```)/.test(l) || l.trim() === '---';

export function parseBlocks(src: string): Block[] {
  // lesson text is written in String.raw templates, where a backtick has to be typed as \`
  const lines = src.replace(/\r/g, '').replace(/\\`/g, '`').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const tl = line.trim();
    if (!tl) { i++; continue; }
    if (tl.startsWith('```')) {
      const info = tl.slice(3).trim();
      const sp = info.indexOf(' ');
      const lang = (sp < 0 ? info : info.slice(0, sp)) || 'text';
      const title = sp < 0 ? '' : info.slice(sp + 1).trim();
      const indent = line.length - line.trimStart().length;
      const buf: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '```') { buf.push(lines[i].slice(Math.min(indent, lines[i].length - lines[i].trimStart().length))); i++; }
      i++;
      out.push({ t: 'code', lang, title, code: buf.join('\n') });
      continue;
    }
    if (tl.startsWith(':::') && tl.length > 3) {
      const head = tl.slice(3).trim();
      const sp = head.indexOf(' ');
      const kind = sp < 0 ? head : head.slice(0, sp);
      const title = sp < 0 ? '' : head.slice(sp + 1);
      const body: string[] = [];
      i++;
      let depth = 0, inCode = false;
      while (i < lines.length) {
        const t = lines[i].trim();
        if (t.startsWith('```')) inCode = !inCode;
        if (!inCode) {
          if (t.startsWith(':::') && t.length > 3) depth++;
          else if (t === ':::') { if (depth === 0) break; depth--; }
        }
        body.push(lines[i]);
        i++;
      }
      i++;
      out.push({ t: 'callout', kind, title, body: parseBlocks(body.join('\n')) });
      continue;
    }
    if (tl.startsWith('$$')) {
      const rest = tl.slice(2);
      if (rest.endsWith('$$') && rest.length >= 2) { out.push({ t: 'math', tex: rest.slice(0, -2) }); i++; continue; }
      const buf = [rest];
      i++;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) { buf.push(lines[i]); i++; }
      if (i < lines.length) buf.push(lines[i].trim().slice(0, -2));
      i++;
      out.push({ t: 'math', tex: buf.join('\n') });
      continue;
    }
    if (tl.startsWith('### ')) { out.push({ t: 'h3', text: tl.slice(4) }); i++; continue; }
    if (tl.startsWith('## ')) { out.push({ t: 'h2', text: tl.slice(3) }); i++; continue; }
    if (tl === '---') { out.push({ t: 'hr' }); i++; continue; }
    if (tl.startsWith('@widget ')) {
      const parts = tl.slice(8).split('|').map((x) => x.trim());
      out.push({ t: 'widget', name: parts[0], arg: parts.slice(1).join('|') });
      i++;
      continue;
    }
    if (tl.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const r = splitRow(lines[i].trim());
        if (!r.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(r);
        i++;
      }
      out.push({ t: 'table', rows });
      continue;
    }
    const ul = /^- /.test(tl), ol = /^\d+\. /.test(tl);
    if (ul || ol) {
      const items: string[] = [];
      while (i < lines.length) {
        const t = lines[i];
        const tt = t.trim();
        if (ul ? /^- /.test(tt) : /^\d+\. /.test(tt)) items.push(tt.replace(ul ? /^- / : /^\d+\. /, ''));
        else if (tt && /^\s{2,}/.test(t) && items.length) items[items.length - 1] += ' ' + tt;
        else break;
        i++;
      }
      out.push({ t: ul ? 'ul' : 'ol', items });
      continue;
    }
    const buf = [tl];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i].trim())) { buf.push(lines[i].trim()); i++; }
    out.push({ t: 'p', text: buf.join(' ') });
  }
  return out;
}

/** Split a table row on | but not inside $…$ maths (so |x| and conditional bars survive). */
function splitRow(row: string): string[] {
  const s = row.replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cur = '', inMath = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '$') inMath = !inMath;
    if (ch === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if (ch === '|' && !inMath) { cells.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

/** Every @widget line in a piece of lesson text, callouts included. */
export function widgetsIn(src: string): { name: string; arg: string }[] {
  const out: { name: string; arg: string }[] = [];
  const walk = (bs: Block[]) => bs.forEach((b) => { if (b.t === 'widget') out.push({ name: b.name, arg: b.arg }); if (b.t === 'callout') walk(b.body); });
  walk(parseBlocks(src));
  return out;
}

// ------------------------------------------------------------------------------------------------
const COLOR: Record<string, string> = { cy: 'text-cy', au: 'text-au', co: 'text-co', mi: 'text-mi', pu: 'text-[#C9A6DA]', ac: 'text-accent' };

export function Inline({ text, big = false }: { text: string; big?: boolean }) {
  // Maths is cut out first (so * and _ inside formulas are untouched) and replaced by placeholders;
  // bold, italic, colour and link spans are then found on the masked text, so they may contain maths.
  const maths: string[] = [];
  const masked = text.replace(/\$[^$]+\$/g, (m) => `\u0000${maths.push(m.slice(1, -1)) - 1}\u0000`);
  return <>{fmtText(masked, maths, big)}</>;
}

/** Plain text with maths placeholders put back as formulas (display-size fractions only where asked). */
function restore(s: string, maths: string[], big: boolean, key: string): ReactNode[] {
  return s.split(/\u0000(\d+)\u0000/g).map((p, i) =>
    i % 2 === 1 ? <Tex key={`${key}m${i}`}>{big ? maths[+p] : maths[+p].replace(/\\dfrac/g, '\\frac')}</Tex> : p ? <Fragment key={`${key}t${i}`}>{p}</Fragment> : null,
  );
}
/** The original source of a masked piece, for places where maths must stay literal (code). */
const unmask = (s: string, maths: string[]) => s.replace(/\u0000(\d+)\u0000/g, (_, d) => `$${maths[+d]}$`);

function fmtText(s: string, maths: string[] = [], big = false): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|:(cy|au|co|mi|pu|ac)\[[^\]]*\])/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(...restore(s.slice(last, m.index), maths, big, `p${k++}`));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={k++} className="font-semibold text-ink">{fmtText(tok.slice(2, -2), maths, big)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={k++} className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[0.86em] text-ink">{unmask(tok.slice(1, -1), maths)}</code>);
    else if (tok.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok)!;
      const ext = /^https?:/.test(mm[2]);
      out.push(<a key={k++} href={unmask(mm[2], maths)} className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" {...(ext ? { target: '_blank', rel: 'noreferrer' } : {})}>{fmtText(mm[1], maths, big)}</a>);
    } else if (tok.startsWith(':')) {
      const c = tok.slice(1, 3);
      out.push(<span key={k++} className={`${COLOR[c]} font-medium`}>{fmtText(tok.slice(4, -1), maths, big)}</span>);
    } else out.push(<em key={k++} className="italic text-ink">{fmtText(tok.slice(1, -1), maths, big)}</em>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(...restore(s.slice(last), maths, big, `p${k++}`));
  return out;
}

// ------------------------------------------------------------------------------------------------
const CALLOUT: Record<string, { label: string; cls: string; dot: string }> = {
  note: { label: 'Note', cls: 'border-white/10 bg-white/[0.025]', dot: 'bg-ink-mute' },
  key: { label: 'Key idea', cls: 'border-au/30 bg-au/[0.05]', dot: 'bg-au' },
  example: { label: 'From your notes', cls: 'border-accent/30 bg-accent/[0.05]', dot: 'bg-accent' },
  worked: { label: 'Worked example', cls: 'border-accent/30 bg-accent/[0.05]', dot: 'bg-accent' },
  derive: { label: 'Why it works', cls: 'border-pu/35 bg-pu/[0.06]', dot: 'bg-pu' },
  warn: { label: 'Watch out', cls: 'border-co/35 bg-co/[0.05]', dot: 'bg-co' },
  try: { label: 'Try it', cls: 'border-mi/35 bg-mi/[0.05]', dot: 'bg-mi' },
  tip: { label: 'Exam tip', cls: 'border-cy/30 bg-cy/[0.045]', dot: 'bg-cy' },
};

export function Rich({ src, className = '', big = false }: { src: string; className?: string; big?: boolean }) {
  const blocks = parseBlocks(src);
  return <div className={`rich ${className}`}><Blocks blocks={blocks} prefix="b" big={big} /></div>;
}

function Solution({ title, body, prefix, big }: { title: string; body: Block[]; prefix: string; big: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`my-4 rounded-xl border transition-colors ${open ? 'border-mi/35 bg-mi/[0.045]' : 'border-white/10 bg-white/[0.02]'}`}>
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left">
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] transition-transform ${open ? 'rotate-90 border-mi/60 text-mi' : 'border-white/20 text-ink-dim'}`}>›</span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mi">{open ? 'Solution' : 'Try it first, then open the solution'}</span>
        {title && <span className="text-[13px] font-semibold text-ink">· <Inline text={title} /></span>}
      </button>
      {open && <div className="callout-body reveal border-t border-white/[0.06] px-4 pb-3.5 pt-2"><Blocks blocks={body} prefix={prefix} big={big} /></div>}
    </div>
  );
}

function Blocks({ blocks, prefix, big = false }: { blocks: Block[]; prefix: string; big?: boolean }) {
  const ctx = useContext(RichContext);
  return (
    <>
      {blocks.map((b, i) => {
        const key = `${prefix}-${i}`;
        const delay = { animationDelay: `${Math.min(i, 12) * 45}ms` };
        switch (b.t) {
          case 'h2': return <h2 key={key} style={delay} className="reveal mb-3 mt-10 font-serif text-[1.55rem] leading-tight text-ink"><Inline text={b.text} /></h2>;
          case 'h3': return <h3 key={key} style={delay} className="reveal mb-2 mt-7 text-[1.02rem] font-semibold tracking-tight text-ink"><Inline text={b.text} /></h3>;
          case 'math': return <div key={key} style={delay} className="reveal math-block"><Tex display>{b.tex}</Tex></div>;
          case 'hr': return <hr key={key} className="my-8 border-white/10" />;
          case 'code': return <div key={key} style={delay} className="reveal"><Code code={b.code} lang={b.lang} title={b.title} /></div>;
          case 'ul':
            return (
              <ul key={key} style={delay} className="reveal my-3 space-y-1.5 pl-1">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-2.5 leading-relaxed"><span className="mt-[0.62em] h-1 w-1 shrink-0 rounded-full bg-accent/70" /><span className="min-w-0"><Inline text={it} /></span></li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={key} style={delay} className="reveal my-4 space-y-2.5">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-3 leading-relaxed">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-accent/50 font-mono text-[10px] text-accent">{j + 1}</span>
                    <span className="min-w-0 flex-1"><Inline text={it} big /></span>
                  </li>
                ))}
              </ol>
            );
          case 'table':
            return (
              <div key={key} style={delay} className="reveal my-4 overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-sm">
                  <thead><tr>{b.rows[0].map((c, j) => <th key={j} className="whitespace-nowrap bg-white/[0.04] px-3 py-2 text-left font-semibold text-ink-dim"><Inline text={c} big /></th>)}</tr></thead>
                  <tbody>{b.rows.slice(1).map((r, j) => <tr key={j} className="border-t border-white/5">{r.map((c, k) => <td key={k} className="px-3 py-2 align-top"><Inline text={c} big /></td>)}</tr>)}</tbody>
                </table>
              </div>
            );
          case 'callout': {
            if (b.kind === 'solution') return <Solution key={key} title={b.title} body={b.body} prefix={key} big={big} />;
            if (b.kind === 'pair') {
              return (
                <div key={key} style={delay} className="reveal my-2 grid items-start gap-x-4 md:grid-cols-2 [&_.code-block]:my-2">
                  <Blocks blocks={b.body} prefix={key} big={big} />
                </div>
              );
            }
            const c = CALLOUT[b.kind] ?? CALLOUT.note;
            return (
              <div key={key} style={delay} className={`reveal my-5 rounded-xl border px-4 py-3.5 ${c.cls}`}>
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-dim">
                  <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />{c.label}{b.title && <span className="text-[13px] font-semibold normal-case tracking-normal text-ink">· <Inline text={b.title} /></span>}
                </div>
                <div className="callout-body"><Blocks blocks={b.body} prefix={key} big={big} /></div>
              </div>
            );
          }
          case 'widget': return <div key={key} style={delay} className="reveal my-5">{ctx.widget?.(b.name, b.arg, key)}</div>;
          default: return <p key={key} style={delay} className="reveal my-3 leading-[1.72] text-ink/90"><Inline text={b.text} big={big} /></p>;
        }
      })}
    </>
  );
}
