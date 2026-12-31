// The TE 385 widget registry: every name a lesson's @widget line or a problem's visual can use.
import type { ReactNode } from 'react';
import { PeriodLab, EvenOddLab, EnergyLab } from './SignalLabs';
import { ImpulseLab, BuildLab } from './Basics';
import { OpsLab } from './OpsLab';
import { SystemLab, DConvLab, CConvLab, RecurLab } from './SystemLabs';
import { FourierLab, SpectrumLab, FtLab } from './FourierLabs';
import { RocLab, PfeLab } from './TransformLabs';

export const WIDGETS: Record<string, (arg: string) => ReactNode> = {
  period: (a) => <PeriodLab arg={a} />,
  evenodd: (a) => <EvenOddLab arg={a} />,
  energy: (a) => <EnergyLab arg={a} />,
  impulse: (a) => <ImpulseLab arg={a} />,
  build: (a) => <BuildLab arg={a} />,
  ops: (a) => <OpsLab arg={a} />,
  props: (a) => <SystemLab arg={a} />,
  dconv: (a) => <DConvLab arg={a} />,
  cconv: (a) => <CConvLab arg={a} />,
  recur: (a) => <RecurLab arg={a} />,
  fourier: (a) => <FourierLab arg={a} />,
  spectrum: (a) => <SpectrumLab arg={a} />,
  ft: (a) => <FtLab arg={a} />,
  splane: (a) => <RocLab plane="s" arg={a} />,
  zplane: (a) => <RocLab plane="z" arg={a} />,
  spfe: (a) => <PfeLab plane="s" arg={a} />,
  zpfe: (a) => <PfeLab plane="z" arg={a} />,
};
