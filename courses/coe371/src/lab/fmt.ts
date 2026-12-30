// Number helpers shared by the problem sets, so the text always shows the same value the checker expects.
export const R = String.raw;
/** Thermal voltage used throughout the problems (300 K). */
export const VT = 0.0259;
/** Round to d significant figures and print without trailing zeros. */
export const sig = (x: number, d = 3) => {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0';
  const s = (+x.toPrecision(d)).toString();
  return s.includes('e') ? x.toPrecision(d) : s;
};
/** Fixed decimals, then trimmed. */
export const fix = (x: number, d = 2) => (+x.toFixed(d)).toString();
export const par = (a: number, b: number) => (a * b) / (a + b);
export const deg = (rad: number) => (rad * 180) / Math.PI;
/** a × 10^e in LaTeX, for carrier concentrations and similar. */
export const sci = (x: number, d = 3) => {
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  const ms = sig(m, d);
  return ms === '1' ? R`10^{${e}}` : R`${ms}\times10^{${e}}`;
};
