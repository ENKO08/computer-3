// The COE 381 widget registry: every name a lesson's @widget line or a problem's visual can use.
import type { ReactNode } from 'react';
import { SystemLab } from './Basics';
import { RadixLab, DivideLab, GroupLab } from './NumberLabs';
import { TimelineLab } from './HistoryLab';
import { BusLab, CiscLab, PerfLab } from './ArchLabs';
import { DatapathLab, TriStateLab, FdeLab } from './CpuLabs';
import { UnitsLab, IoMapLab, DecodeLab, MemMapLab } from './MemLabs';
import { PipelineLab, IrqLab, SerialLab } from './ExecLabs';

export const WIDGETS: Record<string, (arg: string) => ReactNode> = {
  system: () => <SystemLab />,
  radix: (a) => <RadixLab arg={a} />,
  divide: (a) => <DivideLab arg={a} />,
  group: (a) => <GroupLab arg={a} />,
  timeline: () => <TimelineLab />,
  vonharvard: (a) => <BusLab arg={a} />,
  isa: (a) => <CiscLab arg={a} />,
  perf: () => <PerfLab />,
  datapath: () => <DatapathLab />,
  tristate: (a) => <TriStateLab arg={a} />,
  fde: (a) => <FdeLab arg={a} />,
  units: (a) => <UnitsLab arg={a} />,
  iomap: (a) => <IoMapLab arg={a} />,
  decode: (a) => <DecodeLab arg={a} />,
  memmap: (a) => <MemMapLab arg={a} />,
  pipeline: (a) => <PipelineLab arg={a} />,
  irq: (a) => <IrqLab arg={a} />,
  serial: (a) => <SerialLab arg={a} />,
};
