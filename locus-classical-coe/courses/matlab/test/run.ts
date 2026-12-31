// Runs the engine checks on their own: ../studio/node_modules/.bin/tsx test/run.ts
import { matlabTests } from './engine.test';

let passes = 0, fails = 0;
matlabTests((cond, msg) => {
  if (cond) passes++;
  else { fails++; console.log('  ✗', msg); }
});
console.log(`\nMATLAB engine: ${passes} passed, ${fails} failed`);
if (fails) process.exit(1);
