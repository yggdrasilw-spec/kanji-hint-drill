import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inventory} from '../kanken3/practice-coverage-inventory.mjs';

const local = new URL('../kanken3/',import.meta.url);
const canonical = process.env.GRADE3_PRACTICE_REFERENCE_DIR;
const reference = canonical ? pathToFileURL(resolve(canonical)+sep) : local;
const {grade3Practice} = await import(new URL('questions.mjs',reference));
const {grade3PracticeExpansion} = await import(new URL('practice-expansion.mjs',reference));
const characters = JSON.parse(readFileSync(new URL('data/allocation.json',local)));
const baseline = [...grade3Practice,...grade3PracticeExpansion];
const incremental = process.argv.includes('--baseline') ? [] :
  (await import('../kanken3/practice-coverage.mjs')).grade3PracticeCoverage;
const before = inventory(characters,baseline);
const after = inventory(characters,[...baseline,...incremental]);
const summary = items => ({
  reading:items.filter(row=>row.reading.length).length,writing:items.filter(row=>row.writing.length).length,
  both:items.filter(row=>!row.missing.length).length,
  missingReading:items.filter(row=>row.missing.includes('reading')).length,
  missingWriting:items.filter(row=>row.missing.includes('writing')).length,
});
const missing = items => items.flatMap(row=>row.missing.map(form=>({char:row.char,form})));
console.log(JSON.stringify({baseline:canonical || 'Cloud 1e035a4',summary:{before:summary(before),after:summary(after)},
  baselineMissing:missing(before),remaining:missing(after),characters:after},null,2));
