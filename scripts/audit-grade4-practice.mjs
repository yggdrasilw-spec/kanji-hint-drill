import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {grade4MockQuestions} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper} from '../kanken4/grade4-mock-paper3.mjs';
import {practiceSets4To6} from '../kanken4/grade4-practice-sets-4-6.mjs';
import {practiceSets7To10} from '../kanken4/grade4-practice-sets-7-10.mjs';
import {upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {han,normalized} from '../kanken4/grade4-validation.mjs';

const require = createRequire(import.meta.url);
const curriculum = require('../data/curriculum.json');
const allocation = require('../kanken/data/upper-allocation.json');
const elementary = new Set(Object.keys(curriculum.glyphs));
const {added,characters} = upperGradeScope('4',allocation,elementary);
assert.equal(elementary.size,1026);
assert.equal(added.length,313);
assert.equal(characters.size,1339);
const papers = [grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions];
const extra = [...practiceSets4To6,...practiceSets7To10];
const parts = q => q.items || q.pair || [q];
assert.equal(grade4Questions.length,68);
assert.equal(papers.flat().flatMap(parts).length,360);
assert.equal(extra.length,140);

const wholeWordReadings = new Set(['梅雨','土産','太刀']);
function covered(questions) {
  const result = new Map([...characters].map(char=>[char,{reading:0,writing:0,representativeReadings:new Set()}]));
  for (const q of questions) for (const part of parts(q)) {
    if (part.type==='reading-choice' && !wholeWordReadings.has(part.target)) {
      const targets = part.targetChar ? [part.targetChar] : [...new Set(han(part.target))];
      const kanaTail = part.target?.match(/[ぁ-ゖ]+$/u)?.[0];
      const answer = normalized(part.answer);
      const representative = part.targetReading || (targets.length===1 ?
        (kanaTail && answer.endsWith(kanaTail) ? answer.slice(0,-kanaTail.length) : answer) : '');
      for (const char of targets) {
        const entry=result.get(char);
        if (!entry) continue;
        entry.reading++;
        if (representative) entry.representativeReadings.add(representative);
      }
    }
    if (part.type==='handwriting') {
      const answer = q.sectionId==='correction' ? part.answer.slice(1) : part.answer;
      for (const char of new Set(han(answer))) {
        if (result.has(char)) result.get(char).writing++;
      }
    }
  }
  return result;
}

function summarize(counts,scope) {
  const rows = [...scope].map(char=>counts.get(char));
  const report = {};
  const classes = values => ({
    zero:values.filter(x=>x===0).length,
    one:values.filter(x=>x===1).length,
    twoOrMore:values.filter(x=>x>=2).length,
  });
  for (const field of ['reading','writing','representativeReadings']) {
    const values = rows.map(x=>field==='representativeReadings' ? x[field].size : x[field]);
    report[field] = {...classes(values),coveredPercent:((values.filter(x=>x>0).length/scope.size)*100).toFixed(1)};
  }
  return {
    ...report,
    both:rows.filter(x=>x.reading>0 && x.writing>0).length,
    bothAtLeastTwo:rows.filter(x=>x.reading>=2 && x.writing>=2).length,
    neither:rows.filter(x=>!x.reading && !x.writing).length,
  };
}
const newChars = new Set(added);

function report(label,questions) {
  const counts = covered(questions);
  return {
    label,questions:questions.flatMap(parts).length,
    new313:summarize(counts,newChars),
    all1339:summarize(counts,characters),
    ...(process.argv.includes('--per-character') ? {
      perCharacter:Object.fromEntries([...counts].sort(([a],[b])=>a.localeCompare(b,'ja')).map(([char,entry])=>
        [char,{newInGrade4:newChars.has(char),reading:entry.reading,writing:entry.writing,
          representativeReadings:[...entry.representativeReadings].sort()}])),
    } : {}),
  };
}

console.log(JSON.stringify([
  report('通常練習・増補前',grade4Questions),
  report('通常練習・増補後',[...grade4Questions,...extra]),
  report('模試3回',papers.flat()),
],null,2));
