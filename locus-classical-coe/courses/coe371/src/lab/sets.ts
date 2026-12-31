import type { Problem } from './problems';
import { OPAMP_PROBLEMS } from './set-opamps';
import { DEVICE_PROBLEMS } from './set-devices';
import { AMP_PROBLEMS } from './set-amps';
import { DIGITAL_PROBLEMS } from './set-digital';

export const PROBLEMS_ALL: Problem[] = [...OPAMP_PROBLEMS, ...DEVICE_PROBLEMS, ...AMP_PROBLEMS, ...DIGITAL_PROBLEMS];
