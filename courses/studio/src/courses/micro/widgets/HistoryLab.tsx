// Lecture 2: fifty years of microprocessors on one chart — transistor count (log scale) against year,
// coloured by word length, with the five generations of the lecture's chart behind them.
import { useMemo, useState } from 'react';
import { Panel } from '../../../kit/components/ui';
import { CHIPS, GENERATIONS } from '../engine/mpu';
import { ACC, AU, CY, PK, PU, INK, MUTE, MONO, Picker, group3, Row } from './common';

const W = 660, H = 334, L = 46, R = 14, T = 36, B = 34;
const Y0 = 1969, Y1 = 2026, E0 = 3, E1 = 11;
const sx = (y: number) => L + ((y - Y0) / (Y1 - Y0)) * (W - L - R);
const sy = (n: number) => H - B - ((Math.log10(n) - E0) / (E1 - E0)) * (H - T - B);
const BITS_COLOUR: Record<number, string> = { 4: CY, 8: AU, 16: PK, 32: PU, 64: ACC };
const EXP_LABEL: Record<number, string> = { 3: '1 K', 4: '10 K', 5: '100 K', 6: '1 M', 7: '10 M', 8: '100 M', 9: '1 B', 10: '10 B', 11: '100 B' };

export function TimelineLab() {
  const [sel, setSel] = useState('Intel 4004');
  const [upTo, setUpTo] = useState(2026);
  const chip = CHIPS.find((c) => c.name === sel) ?? CHIPS[0];
  const visible = CHIPS.filter((c) => c.year <= upTo);
  const moore = useMemo(() => {
    const pts: string[] = [];
    for (let y = 1971; y <= 2023; y += 1) {
      const n = 2300 * Math.pow(2, (y - 1971) / 2);
      if (Math.log10(n) > E1) break;
      pts.push(`${pts.length ? 'L' : 'M'}${sx(y).toFixed(1)},${sy(n).toFixed(1)}`);
    }
    return pts.join('');
  }, []);

  return (
    <Panel
      title="From 2,300 transistors to 20 billion"
      sub="Each dot is a chip. Height is its transistor count on a log scale (each line is ten times the one below); colour is its word length. Click a dot."
      right={<Picker value={sel} onChange={setSel} label="Chip" options={CHIPS.map((c) => ({ v: c.name, label: `${c.year} · ${c.name}` }))} />}
      foot="The shaded bands are the five generations on the lecture's chart. We are still in the 5th: since 1995 progress has come from 64-bit designs, more cores, bigger caches and built-in GPUs and AI units rather than a brand-new architecture. Transistor counts are published figures, rounded."
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full min-w-[540px] max-w-[760px]" role="img" aria-label="Transistor count of microprocessors against year">
          {GENERATIONS.map((g, i) => (
            <g key={g.gen}>
              <rect x={sx(g.from)} y={T} width={sx(Math.min(g.to + 1, Y1)) - sx(g.from)} height={H - T - B} fill={i % 2 ? 'rgb(var(--t-ink) / 0.035)' : 'rgb(var(--t-ink) / 0.015)'} />
              {/* two short lines, so the narrow early bands (three or four years each) do not collide */}
              <text x={(sx(g.from) + sx(Math.min(g.to + 1, Y1))) / 2} y={T - 18} textAnchor="middle" fontSize="10" fill={INK} opacity={0.7}>{['1st', '2nd', '3rd', '4th gen', '5th gen'][i]}</text>
              <text x={(sx(g.from) + sx(Math.min(g.to + 1, Y1))) / 2} y={T - 6} textAnchor="middle" fontSize="9" fill={MUTE}>{g.tech}</text>
            </g>
          ))}
          {Array.from({ length: E1 - E0 + 1 }, (_, k) => E0 + k).map((e) => (
            <g key={e}>
              <line x1={L} x2={W - R} y1={sy(10 ** e)} y2={sy(10 ** e)} stroke="rgb(var(--t-ink) / 0.07)" />
              <text x={L - 6} y={sy(10 ** e) + 3.5} textAnchor="end" fontSize="9.5" fill={MUTE} fontFamily={MONO}>{EXP_LABEL[e]}</text>
            </g>
          ))}
          {[1970, 1980, 1990, 2000, 2010, 2020].map((y) => (
            <text key={y} x={sx(y)} y={H - B + 16} textAnchor="middle" fontSize="10.5" fill={MUTE} fontFamily={MONO}>{y}</text>
          ))}
          <path d={moore} fill="none" stroke="rgb(var(--t-ink) / 0.28)" strokeDasharray="5 5" strokeWidth={1.3} />
          <text className="dark:fill-ink-dim" x={sx(2001)} y={sy(2300 * Math.pow(2, 15)) - 8} fontSize="10" fill="rgb(var(--t-ink) / 0.45)" transform={`rotate(-28 ${sx(2001)} ${sy(2300 * Math.pow(2, 15)) - 8})`}>doubling every 2 years (Moore’s law)</text>
          {CHIPS.map((c) => {
            const on = c.year <= upTo;
            const picked = c.name === chip.name;
            return (
              <g key={c.name} onClick={() => setSel(c.name)} style={{ cursor: 'pointer' }} opacity={on ? 1 : 0.12}>
                {picked && <circle cx={sx(c.year)} cy={sy(c.transistors)} r={11} fill="none" stroke={INK} strokeWidth={1.5} />}
                <circle cx={sx(c.year)} cy={sy(c.transistors)} r={picked ? 7 : 5.5} fill={BITS_COLOUR[c.bits]} stroke="rgb(var(--t-bg))" strokeWidth={1.2}>
                  <title>{`${c.name} (${c.year}): ${c.bits}-bit, ${group3(c.transistors)} transistors`}</title>
                </circle>
                {picked && <text x={sx(c.year) + (c.year > 2010 ? -14 : 14)} y={sy(c.transistors) + 4} textAnchor={c.year > 2010 ? 'end' : 'start'} fontSize="11.5" fill={INK} fontWeight={600} stroke="rgb(var(--t-bg))" strokeWidth={3.5} paintOrder="stroke" strokeLinejoin="round">{c.name}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <Row className="mt-2 justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-mute">
          {[4, 8, 16, 32, 64].map((b) => <span key={b} className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: BITS_COLOUR[b] }} />{b}-bit</span>)}
        </div>
        <label className="flex items-center gap-2 text-[12.5px] text-ink-dim">show up to
          <input type="range" className="range range-ac w-40" min={1971} max={2026} step={1} value={upTo} onChange={(e) => setUpTo(Number(e.target.value))} />
          <span className="w-10 font-mono text-ink">{upTo}</span>
        </label>
      </Row>
      <div className="mt-3 grid gap-3 rounded-xl border border-ink/[0.08] bg-bg/60 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <div className="text-[15px] font-semibold text-ink">{chip.name} <span className="font-normal text-ink-mute">· {chip.year} · {chip.maker}</span></div>
          <div className="mt-1 text-[13.5px] leading-relaxed text-ink-dim">{chip.note}</div>
        </div>
        <div className="flex gap-2 sm:flex-col">
          <span className="rounded-md border border-ink/10 px-2 py-1 font-mono text-[12.5px]" style={{ color: BITS_COLOUR[chip.bits] }}>{chip.bits}-bit</span>
          <span className="rounded-md border border-ink/10 px-2 py-1 font-mono text-[12.5px] text-ink">{group3(chip.transistors)} transistors</span>
          <span className="rounded-md border border-ink/10 px-2 py-1 text-[12.5px] text-ink-mute">generation {chip.gen}</span>
        </div>
      </div>
      <div className="mt-2 text-[12px] text-ink-mute">{visible.length} of {CHIPS.length} chips shown.</div>
    </Panel>
  );
}
