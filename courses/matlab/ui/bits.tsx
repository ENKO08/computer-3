// Small shared pieces: container width, a copy button, and Command Window text in MATLAB's colours.
import { useEffect, useRef, useState } from 'react';
import type { OutChunk } from '../engine/index';

export function useWidth(initial = 560): [React.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(Math.max(260, Math.floor(el.clientWidth)));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // clipboard access can be blocked inside embedded pages; fall back to a hidden text box
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

export function CopyButton({ text, label = 'Copy code' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'fail'>('idle');
  return (
    <button
      onClick={async () => { setState((await copyText(text)) ? 'done' : 'fail'); setTimeout(() => setState('idle'), 1600); }}
      className="rounded-md border border-white/12 px-2.5 py-1 text-[12px] font-medium text-ink-dim transition-colors hover:border-white/25 hover:text-ink"
    >
      {state === 'done' ? 'Copied' : state === 'fail' ? 'Select and copy' : label}
    </button>
  );
}

export type LogKind = OutChunk['kind'] | 'cmd';
export interface LogLine { kind: LogKind; text: string }
const COLOR: Record<LogKind, string> = { out: '#000000', err: '#E02020', warn: '#C35A00', hint: '#5E6B78', cmd: '#000000' };

/** Command Window text: black output, red errors, orange warnings, and the lab's own tips in grey */
export function OutputText({ chunks }: { chunks: LogLine[] }) {
  return (
    <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-[18px]" style={{ fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }}>
      {chunks.map((c, i) => (
        <span key={i} style={{ color: COLOR[c.kind], fontStyle: c.kind === 'hint' ? 'italic' : undefined }}>
          {c.kind === 'cmd' ? <><span className="text-[#6E6E6E]">&gt;&gt; </span>{c.text}{'\n'}</> : c.kind === 'hint' ? `Tip: ${c.text}` : c.text}
        </span>
      ))}
    </pre>
  );
}
