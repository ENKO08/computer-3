// Types for the ported simulator engine (engine.js is plain JavaScript).
export type Params = Record<string, number | boolean | string>;

export interface Control {
  k: string;
  /** label, may hold <sub>/<sup> */
  l: string;
  min?: number;
  max?: number;
  step?: number;
  log?: number | boolean;
  /** unit, formatted with SI prefixes */
  u?: string;
  /** custom value formatter, returns HTML */
  f?: (x: number) => string;
  /** a select: [value, text] pairs */
  opt?: [string | number, string][];
  /** a checkbox */
  check?: number | boolean;
}

export interface Sim {
  intro?: string;
  P: Params;
  ctl: Control[];
  html: string;
  run: (P: Params, el: HTMLElement) => void;
  mount?: (P: Params, el: HTMLElement, set: (k: string, v: number | boolean | string) => void) => void;
}

export interface QuizItem { q: string; o: string[]; a: number; w: string }

export interface LegacyLesson {
  t: string;
  sum: string;
  read: string;
  body: string;
  sim: Sim;
  ex: string;
  quiz: QuizItem[];
  beyond: string;
}

export interface LegacyChapter { t: string; ls: string[]; plan?: string }
export interface LegacyPart { t: string; n: string; ch: LegacyChapter[] }

export const L: Record<string, LegacyLesson>;
export const PARTS: LegacyPart[];
export function order(): string[];
export function chapterOf(id: string): { p?: LegacyPart; c?: LegacyChapter };

export interface PlotSeries { pts: [number, number][]; c: string; w?: number; dash?: string; label?: string; fill?: boolean; at?: number; o?: number }
export interface PlotSpec {
  xr: [number, number]; yr: [number, number]; xlog?: boolean; ylog?: boolean; xl?: string; yl?: string; h?: number;
  series?: PlotSeries[]; vl?: { x: number; c?: string; label?: string; dash?: string }[]; hl?: { y: number; c?: string; label?: string; dash?: string }[];
  pts?: { x: number; y: number; c?: string; r?: number; label?: string }[]; zero?: boolean; ml?: number; mr?: number; mt?: number;
}
export function plot(svg: SVGSVGElement, spec: PlotSpec): void;
export function readouts(el: HTMLElement, rows: ([string, string] | [string, string, string] | false | null | undefined)[]): void;
export function si(x: number, unit?: string, digits?: number): string;
export function sci(x: number, digits?: number): string;
export function num(x: number, digits?: number): string;
export function db(x: number): number;
export function lin(a: number, b: number, n: number): number[];
export function logs(a: number, b: number, n: number): number[];
export function clamp(x: number, a: number, b: number): number;
export function showVal(d: Control, x: number): string;
export function drawXS(svg: SVGSVGElement, VGS: number, VDS: number, Vt: number, kn: number, lam: number): void;
export function mosId(VGS: number, VDS: number, Vt: number, kn: number, lam: number): number;

// physics used by the tests
export const Q: number, KB: number, EPS0: number, EPS_SI: number, EPS_OX: number;
export function VTH(T: number): number;
export const MOS: { kp: number; Vt0: number; gam: number; phi: number };
export function vtBody(VSB: number): number;
export function carriers(ND: number, NA: number, T: number): { ni: number; n: number; p: number; EF: number; Eg: number };
export function niSi(T: number): number;
export function muN(N: number): number;
export function muP(N: number): number;
export function pnj(NA: number, ND: number, VA: number): Record<string, number>;
export function isT(IS: number, T: number): number;
export function vOfI(I: number, IS: number, n: number, RS: number, T: number): number;
export function scId(VGS: number, VDS: number, P: Params, velsat?: boolean): number;
export const MUCOX: number;
export function bjt(VBE: number, VCE: number, P: Params): { IC: number; IB: number; [k: string]: number };
export function bjtIC(IB: number, VCE: number, P: Params): number;
export function bjtSolveVBE(IB: number, VCE: number, P: Params): number;
export function csSolve(vin: number, P: Params): Record<string, number>;
export function csHF(P: Params, f: number): Record<string, number>;
export function twoStage(P: Params): Record<string, number>;
export function invOut(vin: number, P: Params): number;
export function gate(P: Params, VDD?: number): Record<string, number>;
export const KN: number, KP: number, WLN: number;
export const FAB: [string, string][];
export function opampDC(P: Params): Record<string, number>;
export function bwModel(P: Params): Record<string, number>;
