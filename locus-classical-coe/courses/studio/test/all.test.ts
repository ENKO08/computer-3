// Runs every studio course's checks. Pass a course name (dsa, ps, sig, mpu, num) to run just one.
import { dsaTests } from './dsa.test';
import { psTests } from './ps.test';
import { sigTests } from './sig.test';
import { mpuTests } from './mpu.test';
import { numTests } from './num.test';
import { matlabTests } from '../../matlab/test/engine.test';
import { report, fails, ok } from './check';

const only = process.argv[2];
if (!only || only === 'dsa') dsaTests();
if (!only || only === 'ps') psTests();
if (!only || only === 'sig') sigTests();
if (!only || only === 'mpu') mpuTests();
if (!only || only === 'num') numTests();
if (!only || only === 'matlab') matlabTests(ok);
report(only ?? 'all studio courses');
if (fails) process.exit(1);
