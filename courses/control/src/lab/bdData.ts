// Block diagrams for the midsem-style practice, as data: every diagram and every stage of its reduction.
// The renderer is src/widgets/bd.tsx; the walks double as the step-by-step solutions in the Mastery Lab.

export type BDEl =
  | { k: 'sum'; id: string; left?: '+' | '-' }
  | { k: 'block'; tex: string; w?: number; hl?: boolean }
  | { k: 'pick'; id: string; label?: string };

export interface BDLink {
  from: string;
  to: string;
  tex?: string;          // block on the path (none = a plain wire, i.e. unity)
  w?: number;
  level?: number;        // 1 = nearest the main line
  sign?: '+' | '-';      // sign at the summing point (feedback default −, feedforward default +)
  side?: 'above' | 'below';
  hl?: boolean;
}

export interface BDSpec {
  fwd: BDEl[];
  links?: BDLink[];
  ext?: { to: string; tex: string; sign?: '+' | '-' }[];
  inTex?: string;
  outTex?: string;
}

export interface WalkStage { bd: string; title: string; text: string; tex: string }

const S = (id: string, left?: '+' | '-'): BDEl => ({ k: 'sum', id, left });
const B = (tex: string, w?: number, hl?: boolean): BDEl => ({ k: 'block', tex, w, hl });
const P = (id: string, label?: string): BDEl => ({ k: 'pick', id, label });
const L = (from: string, to: string, tex?: string, level = 1, extra: Partial<BDLink> = {}): BDLink => ({ from, to, tex, level, ...extra });
const one = (tex: string, w?: number): BDSpec => ({ fwd: [B(tex, w, true)] });

export const BD: Record<string, BDSpec> = {
  // ---------------------------------------------------------------- BD1 · one loop
  'bd1-0': { fwd: [S('S1'), B('G_1'), B('G_2'), P('C')], links: [L('C', 'S1', 'H')] },
  'bd1-1': { fwd: [S('S1'), B('G_1G_2', undefined, true), P('C')], links: [L('C', 'S1', 'H')] },
  'bd1-2': one('\\dfrac{G_1G_2}{1+G_1G_2H}'),

  // ---------------------------------------------------------------- BD2 · inner loop first
  'bd2-0': { fwd: [S('S1'), S('S2'), B('G_1'), P('A'), B('G_2'), P('C')], links: [L('A', 'S2', 'H_1', 1), L('C', 'S1', undefined, 2)] },
  'bd2-1': { fwd: [S('S1'), B('\\dfrac{G_1}{1+G_1H_1}', undefined, true), B('G_2'), P('C')], links: [L('C', 'S1')] },
  'bd2-2': { fwd: [S('S1'), B('\\dfrac{G_1G_2}{1+G_1H_1}', undefined, true), P('C')], links: [L('C', 'S1')] },
  'bd2-3': one('\\dfrac{G_1G_2}{1+G_1H_1+G_1G_2}'),

  // ---------------------------------------------------------------- BD3 · three nested loops
  'bd3-0': {
    fwd: [S('S1'), B('G_1'), S('S2'), B('G_2'), S('S3'), B('G_3'), P('C')],
    links: [L('C', 'S3', 'H_3', 1), L('C', 'S2', 'H_2', 2), L('C', 'S1', 'H_1', 3)],
  },
  'bd3-1': {
    fwd: [S('S1'), B('G_1'), S('S2'), B('G_2'), B('\\dfrac{G_3}{1+G_3H_3}', undefined, true), P('C')],
    links: [L('C', 'S2', 'H_2', 1), L('C', 'S1', 'H_1', 2)],
  },
  'bd3-2': {
    fwd: [S('S1'), B('G_1'), S('S2'), B('\\dfrac{G_2G_3}{1+G_3H_3}', undefined, true), P('C')],
    links: [L('C', 'S2', 'H_2', 1), L('C', 'S1', 'H_1', 2)],
  },
  'bd3-3': { fwd: [S('S1'), B('G_1'), B('\\dfrac{G_2G_3}{1+G_3H_3+G_2G_3H_2}', undefined, true), P('C')], links: [L('C', 'S1', 'H_1')] },
  'bd3-4': one('\\dfrac{G_1G_2G_3}{1+G_3H_3+G_2G_3H_2+G_1G_2G_3H_1}'),

  // ---------------------------------------------------------------- BD4 · parallel forward path
  'bd4-0': { fwd: [S('S1'), P('P'), B('G_1'), S('S2'), P('C')], links: [L('P', 'S2', 'G_2', 1, { side: 'above', sign: '+' }), L('C', 'S1', 'H')] },
  'bd4-1': { fwd: [S('S1'), B('G_1+G_2', undefined, true), P('C')], links: [L('C', 'S1', 'H')] },
  'bd4-2': one('\\dfrac{G_1+G_2}{1+(G_1+G_2)H}'),

  // ---------------------------------------------------------------- BD5 · positive feedback inside
  'bd5-0': { fwd: [S('S1'), B('G_1'), S('S2'), B('G_2'), P('C')], links: [L('C', 'S2', 'H_1', 1, { sign: '+' }), L('C', 'S1', undefined, 2)] },
  'bd5-1': { fwd: [S('S1'), B('G_1'), B('\\dfrac{G_2}{1-G_2H_1}', undefined, true), P('C')], links: [L('C', 'S1')] },
  'bd5-2': { fwd: [S('S1'), B('\\dfrac{G_1G_2}{1-G_2H_1}', undefined, true), P('C')], links: [L('C', 'S1')] },
  'bd5-3': one('\\dfrac{G_1G_2}{1-G_2H_1+G_1G_2}'),

  // ---------------------------------------------------------------- BD6 · overlapping loops
  'bd6-0': {
    fwd: [S('S1'), B('G_1'), S('S2'), B('G_2'), P('A', 'A'), B('G_3'), P('C')],
    links: [L('C', 'S2', 'H_1', 1), L('A', 'S1', 'H_2', 1, { side: 'above', sign: '-' })],
  },
  'bd6-1': {
    fwd: [S('S1'), B('G_1'), S('S2'), B('G_2'), B('G_3'), P('C')],
    links: [L('C', 'S2', 'H_1', 1), L('C', 'S1', '\\dfrac{H_2}{G_3}', 1, { side: 'above', sign: '-', hl: true })],
  },
  'bd6-2': {
    fwd: [S('S1'), B('G_1'), B('\\dfrac{G_2G_3}{1+G_2G_3H_1}', undefined, true), P('C')],
    links: [L('C', 'S1', '\\dfrac{H_2}{G_3}', 1, { side: 'above', sign: '-' })],
  },
  'bd6-3': {
    fwd: [S('S1'), B('\\dfrac{G_1G_2G_3}{1+G_2G_3H_1}', undefined, true), P('C')],
    links: [L('C', 'S1', '\\dfrac{H_2}{G_3}', 1, { side: 'above', sign: '-' })],
  },
  'bd6-4': one('\\dfrac{G_1G_2G_3}{1+G_2G_3H_1+G_1G_2H_2}'),

  // ---------------------------------------------------------------- BD7 · feedforward into the middle
  'bd7-0': { fwd: [P('P'), S('S1'), B('G_1'), S('S2'), B('G_2'), P('C')], links: [L('P', 'S2', 'G_3', 1, { side: 'above', sign: '+' }), L('C', 'S1', 'H')] },
  'bd7-1': { fwd: [P('P'), S('S1'), S('S2'), B('G_1'), B('G_2'), P('C')], links: [L('P', 'S2', '\\dfrac{G_3}{G_1}', 1, { side: 'above', sign: '+', hl: true }), L('C', 'S1', 'H')] },
  'bd7-2': { fwd: [P('P'), S('S2'), S('S1'), B('G_1'), B('G_2'), P('C')], links: [L('P', 'S2', '\\dfrac{G_3}{G_1}', 1, { side: 'above', sign: '+', hl: true }), L('C', 'S1', 'H')] },
  'bd7-3': { fwd: [B('1+\\dfrac{G_3}{G_1}', undefined, true), S('S1'), B('G_1'), B('G_2'), P('C')], links: [L('C', 'S1', 'H')] },
  'bd7-4': { fwd: [B('\\dfrac{G_1+G_3}{G_1}'), B('\\dfrac{G_1G_2}{1+G_1G_2H}', undefined, true)] },
  'bd7-5': one('\\dfrac{G_2(G_1+G_3)}{1+G_1G_2H}'),

  // ---------------------------------------------------------------- BD8 · a disturbance input
  'bd8-0': { fwd: [S('S1'), B('G_1'), S('S2'), B('G_2'), P('C')], links: [L('C', 'S1', 'H')], ext: [{ to: 'S2', tex: 'D(s)' }] },
  'bd8-1': { fwd: [S('S1'), B('G_1'), B('G_2'), P('C')], links: [L('C', 'S1', 'H')] },
  'bd8-2': { fwd: [S('S2'), B('G_2'), P('C')], links: [L('C', 'S2', 'G_1H', 1, { hl: true })], inTex: 'D(s)' },
  'bd8-3': one('C=\\dfrac{G_1G_2R+G_2D}{1+G_1G_2H}'),

  // ---------------------------------------------------------------- finding the time
  'ft1-0': { fwd: [S('S1'), B('\\dfrac{25}{s(s+6)}'), P('C')], links: [L('C', 'S1')] },
  'ft1-1': one('\\dfrac{25}{s^2+6s+25}'),
  'ft2-0': { fwd: [S('S1'), B('\\dfrac{4}{s(s+2)}'), P('C')], links: [L('C', 'S1', '0.5')] },
  'ft2-1': one('\\dfrac{4}{s^2+2s+2}'),
  'ft3-0': { fwd: [S('S1'), S('S2'), B('\\dfrac{10}{s(s+1)}'), P('C')], links: [L('C', 'S2', 'K_t s', 1), L('C', 'S1', undefined, 2)] },
  'ft3-1': { fwd: [S('S1'), B('\\dfrac{10}{s(s+1+10K_t)}', undefined, true), P('C')], links: [L('C', 'S1')] },
  'ft3-2': one('\\dfrac{10}{s^2+(1+10K_t)s+10}'),
  'ft4-0': { fwd: [S('S1'), B('4'), B('\\dfrac{1}{s+2}'), P('C')], links: [L('C', 'S1')] },
  'ft4-1': one('\\dfrac{4}{s+6}'),
  'ft5-0': { fwd: [S('S1'), B('\\dfrac{K}{s(s+4)}'), P('C')], links: [L('C', 'S1')] },
  'ft5-1': one('\\dfrac{K}{s^2+4s+K}'),
  'ft7-0': { fwd: [S('S1'), S('S2'), B('\\dfrac{10}{s+1}'), P('A'), B('\\dfrac{1}{s}'), P('C')], links: [L('A', 'S2', '0.4', 1), L('C', 'S1', undefined, 2)] },
  'ft7-1': { fwd: [S('S1'), B('\\dfrac{10}{s+5}', undefined, true), B('\\dfrac{1}{s}'), P('C')], links: [L('C', 'S1')] },
  'ft7-2': { fwd: [S('S1'), B('\\dfrac{10}{s(s+5)}', undefined, true), P('C')], links: [L('C', 'S1')] },
  'ft7-3': one('\\dfrac{10}{s^2+5s+10}'),
  // foundations: open and closed loop in words
  'f-open': { fwd: [B('\\text{controller}'), B('\\text{actuator + plant}')], inTex: '\\text{want}', outTex: '\\text{get}' },
  'f-closed': { fwd: [S('S1'), B('\\text{controller}'), B('\\text{actuator + plant}'), P('C')], links: [L('C', 'S1', '\\text{sensor}')], inTex: '\\text{want}', outTex: '\\text{get}' },
  // generic loops used by the lesson widget
  'gen-unity': { fwd: [S('S1'), B('G(s)'), P('C')], links: [L('C', 'S1')] },
  'gen-h': { fwd: [S('S1'), B('G(s)'), P('C')], links: [L('C', 'S1', 'H(s)')] },
};

export const WALKS: Record<string, WalkStage[]> = {
  bd1: [
    { bd: 'bd1-0', title: 'The diagram', text: 'One forward path ($G_1$ then $G_2$) and one feedback path $H$ from the output back to the first summing point, entering with a minus sign.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd1-1', title: 'Step 1 · blocks in cascade (rule 1a)', text: '$G_1$ and $G_2$ sit one after the other with nothing joining or leaving between them, so they multiply.', tex: 'G_1G_2' },
    { bd: 'bd1-2', title: 'Step 2 · eliminate the loop (rule 6)', text: 'One forward block $G=G_1G_2$ and one feedback block $H$. Negative feedback gives $\\dfrac{G}{1+GH}$.', tex: '\\dfrac{C}{R}=\\dfrac{G_1G_2}{1+G_1G_2H}' },
  ],
  bd2: [
    { bd: 'bd2-0', title: 'The diagram', text: 'Two loops. $H_1$ feeds back around $G_1$ only — the **inner** loop. The unity path runs from the output all the way back to the start — the **outer** loop. The inner loop sits completely inside the outer one, so remove it first.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd2-1', title: 'Step 1 · eliminate the inner loop', text: 'Forward block $G_1$, feedback block $H_1$: replace the inner loop by its closed-loop gain.', tex: '\\dfrac{G_1}{1+G_1H_1}' },
    { bd: 'bd2-2', title: 'Step 2 · cascade with G₂', text: '$G_2$ follows directly, so multiply.', tex: '\\dfrac{G_1G_2}{1+G_1H_1}' },
    { bd: 'bd2-3', title: 'Step 3 · eliminate the outer loop', text: 'Unity feedback means $H=1$, so use $\\dfrac{G}{1+G}$. Then multiply top and bottom by $(1+G_1H_1)$ to clear the fraction inside the fraction.', tex: '\\dfrac{C}{R}=\\dfrac{\\frac{G_1G_2}{1+G_1H_1}}{1+\\frac{G_1G_2}{1+G_1H_1}}=\\dfrac{G_1G_2}{1+G_1H_1+G_1G_2}' },
  ],
  bd3: [
    { bd: 'bd3-0', title: 'The diagram', text: 'Three loops, all starting at the output $C$: $H_3$ around $G_3$, $H_2$ around $G_2G_3$, and $H_1$ around everything. They are nested — each one sits completely inside the next — so work from the inside out.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd3-1', title: 'Step 1 · the innermost loop (H₃)', text: 'Forward $G_3$, feedback $H_3$.', tex: '\\dfrac{G_3}{1+G_3H_3}' },
    { bd: 'bd3-2', title: 'Step 2 · cascade with G₂', text: '$G_2$ is directly in front of the block we just made.', tex: '\\dfrac{G_2G_3}{1+G_3H_3}' },
    { bd: 'bd3-3', title: 'Step 3 · the middle loop (H₂)', text: 'Use $\\dfrac{G}{1+GH}$ with $G=\\dfrac{G_2G_3}{1+G_3H_3}$ and $H=H_2$, then multiply top and bottom by $1+G_3H_3$.', tex: '\\dfrac{G_2G_3}{1+G_3H_3+G_2G_3H_2}' },
    { bd: 'bd3-4', title: 'Step 4 · cascade with G₁, then the outer loop (H₁)', text: 'Same move once more. Notice the pattern: every loop adds its own loop gain — the blocks it goes round times its $H$ — to the $1$ in the denominator.', tex: '\\dfrac{C}{R}=\\dfrac{G_1G_2G_3}{1+G_3H_3+G_2G_3H_2+G_1G_2G_3H_1}' },
  ],
  bd4: [
    { bd: 'bd4-0', title: 'The diagram', text: 'After the first summing point the signal splits: one copy goes through $G_1$, the other through $G_2$ on the path above, and they add again at the second summing point. That is two blocks in parallel, inside a feedback loop.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd4-1', title: 'Step 1 · blocks in parallel (rule 1b)', text: 'Two paths that start at the same point and meet at a summing point with $+$ signs simply add.', tex: 'G_1+G_2' },
    { bd: 'bd4-2', title: 'Step 2 · eliminate the loop', text: 'Forward $G_1+G_2$, feedback $H$. Keep the bracket — the whole parallel combination is multiplied by $H$.', tex: '\\dfrac{C}{R}=\\dfrac{G_1+G_2}{1+(G_1+G_2)H}' },
  ],
  bd5: [
    { bd: 'bd5-0', title: 'The diagram', text: 'Look at the signs. The inner loop around $G_2$ enters its summing point with a **plus** — positive feedback. The outer loop is ordinary negative unity feedback.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd5-1', title: 'Step 1 · eliminate the positive-feedback loop', text: 'Positive feedback flips the sign in the denominator: $\\dfrac{G}{1-GH}$.', tex: '\\dfrac{G_2}{1-G_2H_1}' },
    { bd: 'bd5-2', title: 'Step 2 · cascade with G₁', text: '$G_1$ is directly in front.', tex: '\\dfrac{G_1G_2}{1-G_2H_1}' },
    { bd: 'bd5-3', title: 'Step 3 · eliminate the outer loop', text: 'Unity negative feedback: $\\dfrac{G}{1+G}$, then clear the fraction. The $-G_2H_1$ term survives with its minus sign — the most common place to lose marks.', tex: '\\dfrac{C}{R}=\\dfrac{G_1G_2}{1-G_2H_1+G_1G_2}' },
  ],
  bd6: [
    { bd: 'bd6-0', title: 'The diagram', text: 'Two loops that **overlap**: the $H_1$ loop goes round $G_2G_3$, the $H_2$ loop round $G_1G_2$. They share $G_2$, so neither is inside the other and the loop rule cannot be used yet. The fix is to move pickoff point $A$.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd6-1', title: 'Step 1 · move pickoff A past G₃ (rule 4)', text: 'The $H_2$ path now starts at $C$, which carries $G_3$ times the old signal. Divide by $G_3$ so the signal arriving at the first summing point is unchanged.', tex: 'H_2\\;\\longrightarrow\\;\\dfrac{H_2}{G_3}' },
    { bd: 'bd6-2', title: 'Step 2 · the H₁ loop is now inside', text: 'Between the second summing point and $C$ the forward path is $G_2G_3$ with feedback $H_1$.', tex: '\\dfrac{G_2G_3}{1+G_2G_3H_1}' },
    { bd: 'bd6-3', title: 'Step 3 · cascade with G₁', text: 'Multiply by $G_1$.', tex: '\\dfrac{G_1G_2G_3}{1+G_2G_3H_1}' },
    { bd: 'bd6-4', title: 'Step 4 · eliminate the outer loop', text: 'Feedback is $H_2/G_3$, so the loop gain is $\\dfrac{G_1G_2G_3}{1+G_2G_3H_1}\\cdot\\dfrac{H_2}{G_3}=\\dfrac{G_1G_2H_2}{1+G_2G_3H_1}$. Cross-check with Mason: two touching loops $-G_2G_3H_1$ and $-G_1G_2H_2$, one forward path touching both.', tex: '\\dfrac{C}{R}=\\dfrac{G_1G_2G_3}{1+G_2G_3H_1+G_1G_2H_2}' },
  ],
  bd7: [
    { bd: 'bd7-0', title: 'The diagram', text: 'The input $R$ also travels along the path above, through $G_3$, and joins between $G_1$ and $G_2$. That summing point is inside the feedback loop, which is what makes this one awkward.', tex: '\\text{Goal: }\\dfrac{C(s)}{R(s)}' },
    { bd: 'bd7-1', title: 'Step 1 · move the second summing point ahead of G₁ (rule 3)', text: 'The side input must now pass through $G_1$ to arrive unchanged, so divide it by $G_1$.', tex: 'G_3\\;\\longrightarrow\\;\\dfrac{G_3}{G_1}' },
    { bd: 'bd7-2', title: 'Step 2 · swap the two summing points (rule 7)', text: 'Neighbouring summing points can trade places. Now the feedforward path ends right next to where it started — it no longer crosses the loop.', tex: '(R-HC)+\\tfrac{G_3}{G_1}R=\\left(R+\\tfrac{G_3}{G_1}R\\right)-HC' },
    { bd: 'bd7-3', title: 'Step 3 · parallel paths (rule 1b)', text: '$R$ and $\\tfrac{G_3}{G_1}R$ add, giving one block in front of the loop.', tex: '1+\\dfrac{G_3}{G_1}=\\dfrac{G_1+G_3}{G_1}' },
    { bd: 'bd7-4', title: 'Step 4 · eliminate the loop', text: 'Forward $G_1G_2$, feedback $H$.', tex: '\\dfrac{G_1G_2}{1+G_1G_2H}' },
    { bd: 'bd7-5', title: 'Step 5 · multiply the two blocks', text: 'The $G_1$ cancels.', tex: '\\dfrac{C}{R}=\\dfrac{G_1+G_3}{G_1}\\cdot\\dfrac{G_1G_2}{1+G_1G_2H}=\\dfrac{G_2(G_1+G_3)}{1+G_1G_2H}' },
  ],
  bd8: [
    { bd: 'bd8-0', title: 'The diagram', text: 'Two inputs: the reference $R$ and a disturbance $D$ that enters between $G_1$ and $G_2$. The system is linear, so find the effect of each input with the other set to zero, then add (superposition).', tex: 'C=\\dfrac{C}{R}\\Big|_{D=0}R+\\dfrac{C}{D}\\Big|_{R=0}D' },
    { bd: 'bd8-1', title: 'Step 1 · set D = 0', text: 'With $D$ gone the second summing point does nothing: one loop, forward $G_1G_2$, feedback $H$.', tex: '\\dfrac{C}{R}\\Big|_{D=0}=\\dfrac{G_1G_2}{1+G_1G_2H}' },
    { bd: 'bd8-2', title: 'Step 2 · set R = 0 and redraw with D as the input', text: 'The first summing point now only passes on $-HC$, which then goes through $G_1$. Seen from $D$: forward $G_2$, feedback $G_1H$, still negative.', tex: '\\dfrac{C}{D}\\Big|_{R=0}=\\dfrac{G_2}{1+G_1G_2H}' },
    { bd: 'bd8-3', title: 'Step 3 · add the two effects', text: 'Both have the **same denominator** — the loop does not care where the input enters. Only the numerator (the forward path from that input) changes.', tex: 'C(s)=\\dfrac{G_1G_2\\,R(s)+G_2\\,D(s)}{1+G_1G_2H}' },
  ],
};
