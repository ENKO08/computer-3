// The STAT 392 widget registry: names used by "@widget name | arg" in lesson text, lesson visuals
// and Mastery Lab problems.
import type { ReactNode } from 'react';
import { BayesLab } from './BayesLab';
import { SampleSpace, RvMap } from './SampleSpace';
import { PmfLab } from './PmfLab';
import { PdfLab } from './PdfLab';
import { CdfLab } from './CdfLab';
import { MeanLab } from './MeanLab';
import { MgfLab } from './MgfLab';
import { BinomLab, UrnLab, MultiLab, WaitLab, PoissonLab } from './DistLabs';
import { VennLab, Chooser } from './Basics';

export const WIDGETS: Record<string, (arg: string) => ReactNode> = {
  venn: () => <VennLab />,
  bayes: (a) => <BayesLab arg={a} />,
  dice: (a) => <SampleSpace arg={a} />,
  rvmap: (a) => <RvMap arg={a} />,
  pmf: (a) => <PmfLab arg={a} />,
  pdf: (a) => <PdfLab arg={a} />,
  cdf: (a) => <CdfLab arg={a} />,
  mean: (a) => <MeanLab arg={a} />,
  mgf: (a) => <MgfLab arg={a} />,
  binom: (a) => <BinomLab arg={a} />,
  urn: (a) => <UrnLab arg={a} />,
  multi: () => <MultiLab />,
  wait: (a) => <WaitLab arg={a} />,
  poisson: (a) => <PoissonLab arg={a} />,
  chooser: () => <Chooser />,
};
