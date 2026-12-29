/**
 * Root locus of 1 + K·N(s)/D(s) = 0 for K ≥ 0, plus every sketching rule from the notes:
 * real-axis segments (Rule 4), asymptotes (Rule 5), break points (Rule 6),
 * departure/arrival angles (Rule 7) and jω-axis crossings (Rule 8).
 */
import { C, cx, abs, arg, sub, div } from './complex';
import { Poly, trim, roots, padd, pscale, pmul, pderiv, psub, peval, degree, groupRoots, pevalReal } from './poly';

export interface Locus {
  branches: C[][];      // one polyline per closed-loop pole, K increasing
  ks: number[];         // K at each sample
  poles: C[];           // open-loop poles
  zeros: C[];           // open-loop zeros
  centroid: number | null;
  angles: number[];     // asymptote angles (rad)
  breaks: { s: C; K: number }[];
  crossings: { w: number; K: number }[];
  departures: { at: C; deg: number }[];
  arrivals: { at: C; deg: number }[];
  segments: [number, number][]; // real-axis intervals on the locus (may include ±Infinity)
}

export const charPoly = (N: Poly, D: Poly, K: number) => padd(D, pscale(N, K));

/** Closed-loop poles at a given K, sorted for stable display. */
export function closedLoopPoles(N: Poly, D: Poly, K: number): C[] {
  return roots(charPoly(N, D, K));
}

/** K that places a closed-loop pole at s (magnitude criterion), or NaN if s is not on the locus. */
export function gainAt(N: Poly, D: Poly, s: C): number {
  const k = div(peval(D, s), peval(N, s));
  // K = -D/N must be real and positive
  const K = -k.re;
  if (Math.abs(k.im) > 1e-6 * Math.max(1, Math.abs(K))) return NaN;
  return K;
}

function match(prev: C[], next: C[]): C[] {
  // Greedy minimum-distance assignment (n is small).
  const n = prev.length;
  const out: (C | null)[] = new Array(n).fill(null);
  const pairs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < next.length; j++) pairs.push([abs(sub(prev[i], next[j])), i, j]);
  pairs.sort((a, b) => a[0] - b[0]);
  const usedI = new Set<number>(), usedJ = new Set<number>();
  for (const [, i, j] of pairs) {
    if (usedI.has(i) || usedJ.has(j)) continue;
    out[i] = next[j];
    usedI.add(i); usedJ.add(j);
  }
  return out.map((c, i) => c ?? prev[i]);
}

export function realSegments(poles: C[], zeros: C[]): [number, number][] {
  const pts = [...poles, ...zeros].filter((p) => Math.abs(p.im) < 1e-9).map((p) => p.re).sort((a, b) => b - a);
  const segs: [number, number][] = [];
  // Between pts[i] and pts[i+1] the count to the right is i+1.
  for (let i = 0; i < pts.length; i++) {
    const right = pts[i];
    const left = i + 1 < pts.length ? pts[i + 1] : -Infinity;
    if ((i + 1) % 2 === 1 && right > left) segs.push([left, right]);
  }
  return segs;
}

function wrapDeg(d: number) {
  let x = ((d + 180) % 360 + 360) % 360 - 180;
  if (x <= -180) x += 360;
  return x;
}

export function computeLocus(Nin: Poly, Din: Poly, viewRadius: number, moveFrac = 0.012): Locus {
  const N = trim(Nin), D = trim(Din);
  const poles = roots(D), zeros = roots(N);
  const np = poles.length, nz = zeros.length;
  const R = Math.max(1, viewRadius);

  // --- Rule 5: asymptotes
  let centroid: number | null = null;
  const angles: number[] = [];
  if (np > nz) {
    const sp = poles.reduce((s, p) => s + p.re, 0);
    const sz = zeros.reduce((s, z) => s + z.re, 0);
    centroid = (sp - sz) / (np - nz);
    for (let k = 0; k < np - nz; k++) angles.push(((2 * k + 1) * Math.PI) / (np - nz));
  }

  // --- Rule 6: break-away / break-in points: N D' − D N' = 0 with K = −D/N real positive
  const breaks: { s: C; K: number }[] = [];
  if (np > 0) {
    const eq = psub(pmul(N, pderiv(D)), pmul(D, pderiv(N)));
    if (degree(eq) >= 1) {
      for (const g of groupRoots(roots(eq), 1e-6)) {
        const s = g.r;
        const nv = peval(N, s);
        if (abs(nv) < 1e-12) continue;
        const K = gainAt(N, D, s);
        if (Number.isFinite(K) && K > 1e-9 && abs(s) < 50 * R) breaks.push({ s, K });
      }
    }
  }

  // --- Rule 8: jω-axis crossings. D(jω)+K N(jω)=0 → Dr Ni − Di Nr = 0.
  const crossings: { w: number; K: number }[] = [];
  const [Dr, Di] = splitJw(D), [Nr, Ni] = splitJw(N);
  const crossEq = psub(pmul(Dr, Ni), pmul(Di, Nr));
  const cands: number[] = [];
  if (degree(crossEq) >= 1) {
    for (const r of roots(crossEq)) if (Math.abs(r.im) < 1e-6 * Math.max(1, abs(r)) && r.re >= -1e-9) cands.push(Math.max(0, r.re));
  }
  cands.push(0);
  const seen: number[] = [];
  for (const w of cands) {
    if (seen.some((x) => Math.abs(x - w) < 1e-6 * Math.max(1, w))) continue;
    const nr = pevalReal(Nr, w), ni = pevalReal(Ni, w), dr = pevalReal(Dr, w), di = pevalReal(Di, w);
    let K = NaN;
    if (Math.abs(nr) > 1e-12 * Math.max(1, Math.abs(dr))) K = -dr / nr;
    else if (Math.abs(ni) > 1e-12) K = -di / ni;
    if (!Number.isFinite(K) || K <= 1e-9) continue;
    // verify both parts vanish
    const res = Math.hypot(dr + K * nr, di + K * ni);
    const scaleRes = Math.max(1, Math.hypot(dr, di));
    if (res > 1e-6 * scaleRes) continue;
    seen.push(w);
    crossings.push({ w, K });
  }
  crossings.sort((a, b) => a.K - b.K);

  // --- Rule 7: departure (poles) and arrival (zeros) angles for complex, simple roots
  const departures: { at: C; deg: number }[] = [];
  const arrivals: { at: C; deg: number }[] = [];
  const pg = groupRoots(poles, 1e-6), zg = groupRoots(zeros, 1e-6);
  for (const { r: p, m } of pg) {
    if (Math.abs(p.im) < 1e-9 || m > 1) continue;
    let s = 180;
    for (const q of poles) if (abs(sub(q, p)) > 1e-9) s -= deg(arg(sub(p, q)));
    for (const z of zeros) s += deg(arg(sub(p, z)));
    departures.push({ at: p, deg: wrapDeg(s) });
  }
  for (const { r: z, m } of zg) {
    if (Math.abs(z.im) < 1e-9 || m > 1) continue;
    let s = 180;
    for (const q of zeros) if (abs(sub(q, z)) > 1e-9) s -= deg(arg(sub(z, q)));
    for (const p of poles) s += deg(arg(sub(z, p)));
    arrivals.push({ at: z, deg: wrapDeg(s) });
  }

  // --- Branch tracing with adaptive gain steps
  const branches: C[][] = poles.map((p) => [p]);
  const ks: number[] = [0];
  if (np > 0) {
    // typical gain scale: |D|/|N| on a circle of radius R
    const probe = cx(-R * 0.5, R * 0.5);
    const kScale = Math.max(1e-12, abs(peval(D, probe)) / Math.max(1e-300, abs(peval(N, probe))));
    let K = 0;
    let prev = poles;
    let step = kScale * 1e-4;
    const maxMove = R * moveFrac;
    let guard = 0;
    const kEnd = kScale * Math.pow(10, Math.max(4, 2 * (np - nz) + 2));
    while (K < kEnd && guard++ < 4000) {
      let Kn = K + step;
      let next = match(prev, roots(charPoly(N, D, Kn)));
      let mv = Math.max(...next.map((c, i) => abs(sub(c, prev[i]))));
      let tries = 0;
      while (mv > maxMove && tries++ < 25) {
        step *= 0.5;
        Kn = K + step;
        next = match(prev, roots(charPoly(N, D, Kn)));
        mv = Math.max(...next.map((c, i) => abs(sub(c, prev[i]))));
      }
      K = Kn;
      next.forEach((c, i) => branches[i].push(c));
      ks.push(K);
      prev = next;
      if (mv < maxMove * 0.3) step *= 1.6;
      // stop when every branch is either beyond the view or parked at a finite zero
      const done = prev.every((c) => abs(c) > 3.2 * R || zeros.some((z) => abs(sub(c, z)) < R * 0.004));
      if (done && K > kScale) break;
    }
  }

  return {
    branches, ks, poles, zeros, centroid, angles, breaks, crossings, departures, arrivals,
    segments: realSegments(poles, zeros),
  };
}

const deg = (r: number) => (r * 180) / Math.PI;

/** Split P(jω) into real and imaginary polynomials in ω. */
export function splitJw(P: Poly): [Poly, Poly] {
  const n = P.length - 1;
  const re = new Array(n + 1).fill(0);
  const im = new Array(n + 1).fill(0);
  for (let i = 0; i <= n; i++) {
    const k = n - i; // power
    const c = P[i];
    switch (k % 4) {
      case 0: re[i] = c; break;
      case 1: im[i] = c; break;
      case 2: re[i] = -c; break;
      case 3: im[i] = -c; break;
    }
  }
  return [trim(re), trim(im)];
}
