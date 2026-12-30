import { approx } from './frac';

/** Reads what a student would type: 3, -0.5, 1/3, 2pi, 3π/4. Returns null when it is not a number. */
export function parseNum(text: string): number | null {
  const s = text.trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/π|pi/gi, 'p');
  const m = /^([+-]?)(\d*\.?\d*)(p?)(?:\/(\d+\.?\d*))?$/.exec(s);
  if (!m || (!m[2] && !m[3]) || m[2] === '.') return null;
  const v = (m[1] === '-' ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * (m[3] ? Math.PI : 1) * (m[4] ? 1 / Number(m[4]) : 1);
  return Number.isFinite(v) ? v + 0 : null;
}

/** The reverse: a decimal when it is short, otherwise a fraction or a multiple of pi. */
export function toText(v: number): string {
  const short = Number(v.toFixed(3));
  if (short === v) return String(v);
  const f = approx(v, 24);
  if (f) return `${f.n}/${f.d}`;
  const p = approx(v / Math.PI, 24);
  if (p) return `${p.n === 1 ? '' : p.n === -1 ? '-' : p.n}π${p.d === 1 ? '' : `/${p.d}`}`;
  return String(Number(v.toPrecision(5)));
}
