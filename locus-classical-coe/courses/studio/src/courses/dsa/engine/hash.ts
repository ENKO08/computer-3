// Hash functions and collision resolution, as traces.
export type HashFn = 'mod' | 'fold' | 'fold-rev';
export type Resolve = 'chain' | 'linear' | 'quadratic' | 'double';

/** Split the digits of a key into 2-digit pieces (left to right): 0241222334 → 02 41 22 23 34. */
export function pieces(key: string, size = 2): string[] {
  const d = key.replace(/\D/g, '');
  const out: string[] = [];
  for (let i = 0; i < d.length; i += size) out.push(d.slice(i, i + size));
  return out;
}

export function hashOf(key: string, m: number, fn: HashFn): { h: number; work: string } {
  if (fn === 'mod') {
    const k = Number(key.replace(/\D/g, ''));
    return { h: k % m, work: `${k} mod ${m} = ${k % m}` };
  }
  const ps = pieces(key);
  const vals = ps.map((p, i) => (fn === 'fold-rev' && i % 2 === 1 ? p.split('').reverse().join('') : p));
  const sum = vals.reduce((a, p) => a + Number(p), 0);
  return { h: sum % m, work: `${vals.join(' + ')} = ${sum}; ${sum} mod ${m} = ${sum % m}` };
}

/** second hash for double hashing: R − (k mod R), R a prime below m */
export const h2 = (k: number, R: number) => R - (k % R);

export interface HEntry { key: string; label?: string }
export interface HStep { table: (HEntry | null)[]; chains: HEntry[][]; probe?: number[]; at?: number; msg: string; collided?: boolean; placed?: number }

/** Insert entries one by one; returns a step per probe so collisions are visible. */
export function traceInserts(entries: HEntry[], m: number, fn: HashFn, how: Resolve, R = 7): { steps: HStep[]; table: (HEntry | null)[]; chains: HEntry[][]; collisions: number } {
  const table: (HEntry | null)[] = Array(m).fill(null);
  const chains: HEntry[][] = Array.from({ length: m }, () => []);
  const steps: HStep[] = [{ table: [...table], chains: chains.map((c) => [...c]), msg: `An empty table with ${m} slots (0 to ${m - 1}).` }];
  let collisions = 0;
  for (const e of entries) {
    const { h, work } = hashOf(e.key, m, fn);
    const name = e.label ? `${e.label} (${e.key})` : e.key;
    if (how === 'chain') {
      const col = chains[h].length > 0;
      if (col) collisions++;
      chains[h].push(e);
      steps.push({ table: [...table], chains: chains.map((c) => [...c]), at: h, placed: h, collided: col, msg: `${name}: ${work}. ${col ? `Slot ${h} is taken — a collision. Chain it on the end of slot ${h}'s list.` : `Slot ${h} is free: store it there.`}` });
      continue;
    }
    const k = Number(e.key.replace(/\D/g, ''));
    const probe: number[] = [];
    let placed = -1;
    for (let i = 0; i < m; i++) {
      const idx = how === 'linear' ? (h + i) % m : how === 'quadratic' ? (h + i * i) % m : (h + i * h2(k, R)) % m;
      probe.push(idx);
      if (table[idx] === null) { placed = idx; break; }
      collisions++;
      const rule = how === 'linear' ? `try (h + ${i + 1}) mod ${m}` : how === 'quadratic' ? `try (h + ${(i + 1) ** 2}) mod ${m}` : `step by h₂ = ${R} − (${k} mod ${R}) = ${h2(k, R)}`;
      steps.push({ table: [...table], chains: chains.map((c) => [...c]), probe: [...probe], at: idx, collided: true, msg: `${name}: ${i === 0 ? `${work}. ` : ''}Slot ${idx} is taken by ${table[idx]!.label ?? table[idx]!.key} — collision; ${rule}.` });
    }
    if (placed < 0) { steps.push({ table: [...table], chains: chains.map((c) => [...c]), probe, msg: `${name}: every probe hit a full slot — the table is full (or the probe sequence cycles). Rehash into a bigger table.` }); continue; }
    table[placed] = e;
    steps.push({ table: [...table], chains: chains.map((c) => [...c]), probe, at: placed, placed, msg: `${name}: ${probe.length === 1 ? `${work}. Slot ${placed} is free: store it.` : `slot ${placed} is free after ${probe.length} probes: store it.`}` });
  }
  return { steps, table, chains, collisions };
}

/** The notes' phone-book example: folding the 10-digit numbers in pairs, mod 7. */
export const PHONEBOOK: HEntry[] = [
  { label: 'Kofi Manu', key: '0241222334' },
  { label: 'Adwoa Asam', key: '0563378812' },
  { label: 'Gifty Doe', key: '0278891173' },
  { label: 'Kwame Andoh', key: '0556112894' },
  { label: 'Joe Boye', key: '0268798227' },
  { label: 'Isa Musah', key: '0244132412' },
  { label: 'Alima Abdul', key: '0509962278' },
  { label: 'Yaw Barima', key: '0271798120' },
  { label: 'Maku Gyimah', key: '0206387794' },
];
