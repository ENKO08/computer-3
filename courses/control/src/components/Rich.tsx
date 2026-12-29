/**
 * A tiny Markdown dialect for lesson and problem text.
 *   ## / ### headings, paragraphs, - bullets, 1. numbered steps, | tables |, ---
 *   $inline math$, $$display math$$ (may span lines), **bold**, *italic*, `code`, [link](#hash)
 *   :cy[...] :au[...] :co[...] :mi[...] :pu[...]   semantic colours (input, output, pole, zero, error)
 *   :::note|key|example|worked|derive|warn|try Title ... :::   callout boxes
 *   @sim preset-id | Button label | what to try        "Load in Simulator"
 *   @widget name | argument                             interactive widget from the registry
 */
import { createContext, ReactNode, useContext, Fragment } from 'react';
import { Tex } from './Tex';

export interface RichCtx {
  widget?: (name: string, arg: string, key: string) => ReactNode;
  sim?: (id: string, label: string, hint: string, key: string) => ReactNode;
}
export const RichContext = createContext<RichCtx>({});

type Block =
  | { t: 'h2' | 'h3'; text: string }
  | { t: 'math'; tex: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'callout'; kind: string; title: string; body: Block[] }
  | { t: 'sim'; id: string; label: string; hint: string }
  | { t: 'widget'; name: string; arg: string }
  | { t: 'table'; rows: string[][] }
  | { t: 'hr' }
  | { t: 'p'; text: string };

const isBlockStart = (l: string) =>
  /^(#{2,3} |\$\$|- |\d+\. |:::|@sim |@widget |\|)/.test(l) || l.trim() === '---';

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r/g, '').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const tl = line.trim();
    if (!tl) { i++; continue; }
    if (tl.startsWith(':::') && tl.length > 3) {
      const head = tl.slice(3).trim();
      const sp = head.indexOf(' ');
      const kind = sp < 0 ? head : head.slice(0, sp);
      const title = sp < 0 ? '' : head.slice(sp + 1);
      const body: string[] = [];
      i++;
      let depth = 0;
      while (i < lines.length) {
        const t = lines[i].trim();
        if (t.startsWith(':::') && t.length > 3) depth++;
        else if (t === ':::') { if (depth === 0) break; depth--; }
        body.push(lines[i]);
        i++;
      }
      i++;
      out.push({ t: 'callout', kind, title, body: parseBlocks(body.join('\n')) });
      continue;
    }
    if (tl.startsWith('$$')) {
      const rest = tl.slice(2);
      if (rest.endsWith('$$') && rest.length >= 2) {
        out.push({ t: 'math', tex: rest.slice(0, -2) });
        i++;
        continue;
      }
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
    if (tl.startsWith('@sim ')) {
      const [id, label = 'Load in Simulator', hint = ''] = tl.slice(5).split('|').map((x) => x.trim());
      out.push({ t: 'sim', id, label, hint });
      i++;
      continue;
    }
    if (tl.startsWith('@widget ')) {
      const parts = tl.slice(8).split('|').map((x) => x.trim());
      out.push({ t: 'widget', name: parts[0], arg: parts.slice(1).join('|') });
      i++;
      continue;
    }
    if (tl.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const r = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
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

// ------------------------------------------------------------------------------------------------
const COLOR: Record<string, string> = { cy: 'text-cy', au: 'text-au', co: 'text-co', mi: 'text-mi', pu: 'text-pu' };

export function Inline({ text, big = false }: { text: string; big?: boolean }) {
  // math first, so * and _ inside formulas are untouched; display-size fractions only where asked
  const parts = text.split(/(\$[^$]+\$)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('$') && p.endsWith('$') && p.length > 2
          ? <Tex key={i}>{big ? p.slice(1, -1) : p.slice(1, -1).replace(/\\dfrac/g, '\\frac')}</Tex>
          : <Fragment key={i}>{fmtText(p)}</Fragment>,
      )}
    </>
  );
}

function fmtText(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|:(cy|au|co|mi|pu)\[[^\]]*\])/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={k++} className="font-semibold text-ink">{fmtText(tok.slice(2, -2))}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={k++} className="font-mono text-[0.86em] px-1 py-0.5 rounded bg-white/5 text-ink-dim">{tok.slice(1, -1)}</code>);
    else if (tok.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok)!;
      const ext = /^https?:/.test(mm[2]);
      out.push(<a key={k++} href={mm[2]} className="text-cy underline decoration-cy/40 underline-offset-2 hover:decoration-cy" {...(ext ? { target: '_blank', rel: 'noreferrer' } : {})}>{mm[1]}</a>);
    } else if (tok.startsWith(':')) {
      const c = tok.slice(1, 3);
      out.push(<span key={k++} className={`${COLOR[c]} font-medium`}><Inline text={tok.slice(4, -1)} /></span>);
    } else out.push(<em key={k++} className="italic text-ink">{fmtText(tok.slice(1, -1))}</em>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

// ------------------------------------------------------------------------------------------------
const CALLOUT: Record<string, { label: string; cls: string; dot: string }> = {
  note: { label: 'Note', cls: 'border-white/10 bg-white/[0.025]', dot: 'bg-ink-mute' },
  key: { label: 'Key idea', cls: 'border-au/30 bg-au/[0.05]', dot: 'bg-au' },
  example: { label: 'From your notes', cls: 'border-cy/30 bg-cy/[0.045]', dot: 'bg-cy' },
  worked: { label: 'Worked example', cls: 'border-cy/30 bg-cy/[0.045]', dot: 'bg-cy' },
  derive: { label: 'Derivation', cls: 'border-pu/35 bg-pu/[0.06]', dot: 'bg-pu' },
  warn: { label: 'Watch out', cls: 'border-co/35 bg-co/[0.05]', dot: 'bg-co' },
  try: { label: 'Try it', cls: 'border-mi/35 bg-mi/[0.05]', dot: 'bg-mi' },
};

export function Rich({ src, className = '', big = false }: { src: string; className?: string; big?: boolean }) {
  const blocks = parseBlocks(src);
  return <div className={`rich ${className}`}><Blocks blocks={blocks} prefix="b" big={big} /></div>;
}

function Blocks({ blocks, prefix, big = false }: { blocks: Block[]; prefix: string; big?: boolean }) {
  const ctx = useContext(RichContext);
  return (
    <>
      {blocks.map((b, i) => {
        const key = `${prefix}-${i}`;
        const delay = { animationDelay: `${Math.min(i, 12) * 45}ms` };
        switch (b.t) {
          case 'h2': return <h2 key={key} style={delay} className="reveal font-serif text-[1.55rem] leading-tight text-ink mt-10 mb-3"><Inline text={b.text} /></h2>;
          case 'h3': return <h3 key={key} style={delay} className="reveal font-semibold text-[1.02rem] text-ink mt-7 mb-2 tracking-tight"><Inline text={b.text} /></h3>;
          case 'math': return <div key={key} style={delay} className="reveal math-block"><Tex display>{b.tex}</Tex></div>;
          case 'hr': return <hr key={key} className="my-8 border-white/10" />;
          case 'ul':
            return (
              <ul key={key} style={delay} className="reveal my-3 space-y-1.5 pl-1">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-2.5 leading-relaxed"><span className="mt-[0.62em] h-1 w-1 shrink-0 rounded-full bg-ink-mute" /><span><Inline text={it} /></span></li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={key} style={delay} className="reveal my-4 space-y-2.5">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-3 leading-relaxed">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-pu/50 font-mono text-[10px] text-pu">{j + 1}</span>
                    <span className="min-w-0 flex-1"><Inline text={it} big /></span>
                  </li>
                ))}
              </ol>
            );
          case 'table':
            return (
              <div key={key} style={delay} className="reveal my-4 overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-sm">
                  <thead><tr>{b.rows[0].map((c, j) => <th key={j} className="bg-white/[0.04] px-3 py-2 text-left font-semibold text-ink-dim"><Inline text={c} big /></th>)}</tr></thead>
                  <tbody>{b.rows.slice(1).map((r, j) => <tr key={j} className="border-t border-white/5">{r.map((c, k) => <td key={k} className="px-3 py-2 align-top"><Inline text={c} big /></td>)}</tr>)}</tbody>
                </table>
              </div>
            );
          case 'callout': {
            const c = CALLOUT[b.kind] ?? CALLOUT.note;
            return (
              <div key={key} style={delay} className={`reveal my-5 rounded-xl border px-4 py-3.5 ${c.cls}`}>
                <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-dim">
                  <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />{c.label}{b.title && <span className="normal-case tracking-normal text-ink font-semibold text-[13px]">· <Inline text={b.title} /></span>}
                </div>
                <div className="callout-body"><Blocks blocks={b.body} prefix={key} big={big} /></div>
              </div>
            );
          }
          case 'sim': return <div key={key} style={delay} className="reveal">{ctx.sim?.(b.id, b.label, b.hint, key)}</div>;
          case 'widget': return <div key={key} style={delay} className="reveal">{ctx.widget?.(b.name, b.arg, key)}</div>;
          default: return <p key={key} style={delay} className="reveal my-3 leading-[1.72] text-ink/90"><Inline text={b.text} big={big} /></p>;
        }
      })}
    </>
  );
}
