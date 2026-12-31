export interface IrqSource {
  name: string;
  /** 1 is the most urgent. */
  priority: number;
  arrival: number;
  duration: number;
  masked: boolean;
}

export interface IrqOptions {
  /** A higher-priority request may interrupt a running ISR. */
  nesting: boolean;
  /** Main program masks everything from start (inclusive) to end (exclusive). */
  criticalStart: number;
  criticalEnd: number;
}

export interface Segment {
  lane: number; // -1 is the main program
  from: number;
  to: number;
}

export interface IrqOutcome {
  segments: Segment[];
  end: number;
  results: { start: number | null; finish: number | null; latency: number | null }[];
  maxDepth: number;
  /** Stack contents after every push or pop: names of what was interrupted. */
  stackLog: { time: number; action: string; stack: string[] }[];
}

/** One time unit per step. Requests that cannot be served yet stay latched in the controller. */
export function runInterrupts(sources: IrqSource[], opt: IrqOptions): IrqOutcome {
  const results = sources.map(() => ({ start: null as number | null, finish: null as number | null, latency: null as number | null }));
  const left = sources.map((s) => s.duration);
  const pending = new Set<number>();
  const running: number[] = []; // innermost last
  const ticks: number[] = [];
  const stackLog: IrqOutcome['stackLog'] = [];
  const nameOf = (lane: number) => (lane < 0 ? 'Main' : sources[lane].name);
  const stackNow = () => [-1, ...running].slice(0, -1).map(nameOf);
  let maxDepth = 0;
  const horizon = Math.max(opt.criticalEnd, ...sources.map((s) => s.arrival)) + sources.reduce((a, s) => a + s.duration, 0) + 4;

  for (let t = 0; t < horizon; t++) {
    while (running.length && left[running[running.length - 1]] === 0) {
      const done = running.pop()!;
      results[done].finish = t;
      stackLog.push({ time: t, action: `${sources[done].name} ISR returns, state restored`, stack: stackNow() });
    }
    sources.forEach((s, i) => s.arrival === t && pending.add(i));
    const allMasked = t >= opt.criticalStart && t < opt.criticalEnd;
    const next = [...pending].filter((i) => !sources[i].masked).sort((a, b) => sources[a].priority - sources[b].priority || sources[a].arrival - sources[b].arrival)[0];
    const top = running[running.length - 1];
    const mayStart = next !== undefined && !allMasked && (top === undefined || (opt.nesting && sources[next].priority < sources[top].priority));
    if (mayStart) {
      pending.delete(next);
      running.push(next);
      results[next].start = t;
      results[next].latency = t - sources[next].arrival;
      maxDepth = Math.max(maxDepth, running.length);
      stackLog.push({ time: t, action: `${nameOf(top ?? -1)} state saved, ${sources[next].name} ISR starts`, stack: stackNow() });
    }
    const lane = running.length ? running[running.length - 1] : -1;
    ticks.push(lane);
    if (lane >= 0) left[lane]--;
  }

  const segments: Segment[] = [];
  ticks.forEach((lane, t) => {
    const last = segments[segments.length - 1];
    if (last && last.lane === lane) last.to = t + 1;
    else segments.push({ lane, from: t, to: t + 1 });
  });
  return { segments, end: horizon, results, maxDepth, stackLog };
}
