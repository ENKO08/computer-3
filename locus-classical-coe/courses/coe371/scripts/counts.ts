/* Prints the course's size as JSON, for the CALMA home page. Run from this folder: npx tsx scripts/counts.ts */
import { LESSONS, PARTS } from '../src/lessons';
import { PROBLEMS } from '../src/lab/problems';

console.log(JSON.stringify({ lessons: LESSONS.length, parts: PARTS.length, problems: PROBLEMS.length, sims: LESSONS.length }));
