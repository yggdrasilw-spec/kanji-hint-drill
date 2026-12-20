
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {grade4MockQuestions} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper} from '../kanken4/grade4-mock-paper3.mjs';
import {practiceSets4To6} from '../kanken4/grade4-practice-sets-4-6.mjs';
import {practiceSets7To10} from '../kanken4/grade4-practice-sets-7-10.mjs';
import {practiceSets11To17} from '../kanken4/grade4-practice-sets-11-17.mjs';
import {practiceSets18To24} from '../kanken4/grade4-practice-sets-18-24.mjs';
import {practiceSets25To30} from '../kanken4/grade4-practice-sets-25-30.mjs';
import {practiceSets31To35} from '../kanken4/grade4-practice-sets-31-35.mjs';
import {practiceSets36To43} from '../kanken4/grade4-practice-sets-36-43.mjs';
import {finishingPracticeSets,lastPracticeSet} from '../kanken4/grade4-practice-finish.mjs';
import {upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {han,normalized} from '../kanken4/grade4-validation.mjs';
import {kanjiPracticePool} from '../kanken/shared/kanji-review.mjs';

const require = createRequire(import.meta.url);
const curriculum = require('../data/curriculum.json');
const allocation = require('../kanken/data/upper-allocation.json');
const {added,characters} = upperGradeScope('4',allocation,new Set(Object.keys(curriculum.glyphs)));
assert.equal(added.length,313);
assert.equal(characters.size,1339);

const wordReadingTargets = new Set(['梅雨','土産','太刀']);
const parts = q => q.items || q.pair || [q];
const batch3 = process.argv.includes('--batch3');
const coverage = process.argv.includes('--coverage');
const secondContext = process.argv.includes('--second-context');
const finish = process.argv.includes('--finish');
const firstSet = batch3 ? 18 : 11;
const lastSet = firstSet+6;
const additions = finish ? finishingPracticeSets : secondContext ? practiceSets36To43 : coverage ? [...practiceSets25To30,...practiceSets31To35] :
  batch3 ? practiceSets18To24 : practiceSets11To17;
const prior = [
  ...grade4Questions,...practiceSets4To6,...practiceSets7To10,
  ...(batch3 || coverage || secondContext || finish ? practiceSets11To17 : []),
  ...(coverage || secondContext || finish ? practiceSets18To24 : []),
  ...(secondContext || finish ? [...practiceSets25To30,...practiceSets31To35] : []),
  ...(finish ? practiceSets36To43 : []),
];
const papers = [grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions];
assert.equal(prior.length,finish ? 862 : secondContext ? 702 : coverage ? 488 : batch3 ? 348 : 208);
assert.deepEqual(papers.map(paper=>paper.flatMap(parts).length),[120,120,120]);
const skill = q => q.type==='reading-choice' ? 'reading' : 'writing';

function collect(questions) {
  const result = new Map([...characters].map(char=>[char,{
    reading:new Set(), writing:new Set(), readings:{reading:new Set(),writing:new Set()},
  }]));
  const wordReadings = new Map();
  for (const q of questions) for (const part of parts(q)) {
    if (!['reading-choice','handwriting'].includes(part.type)) continue;
    const reading = part.type==='reading-choice';
    const text = reading ? part.target : q.sectionId==='correction' ? part.answer.slice(1) : part.answer;
    if (reading && wordReadingTargets.has(text)) {
      wordReadings.set(text,[...new Set([part.answer,...(part.acceptedReadings || [])])]);
      continue;
    }
    const targets = part.targetChar ? [part.targetChar] : new Set(han(text));
    const context = normalized([part.before,text,part.after,part.text].filter(Boolean).join(''));
    for (const char of targets) {
      const record = result.get(char);
      if (!record) continue;
      record[skill(part)].add(context || part.id);
      // Older answers have display kana but no verified per-character
      // dictionary reading. Keep their context counts without guessing.
      if (part.officialReading) {
        record.readings[skill(part)].add(part.officialReading);
      }
    }
  }
  return {result,wordReadings};
}

const baseline = collect(prior);
const mocks = collect(papers.flat());
const increased = collect([...prior,...additions]);
const next = collect(additions);
const targets = new Set(additions.map(q=>q.targetChar));
if (finish) {
  const pending=secondContextGaps(baseline);
  assert.equal(pending.size,203);
  assert.ok([...pending.values()].every(row=>row.reading===1 && row.writing===1));
  if (process.argv.includes('--gaps-only')) {
    console.log(JSON.stringify(Object.fromEntries(pending),null,2));
    process.exit(0);
  }
  assert.deepEqual([...targets],[...pending.keys()].slice(0,targets.size));
  for (const char of targets) {
    const before=baseline.result.get(char), extra=next.result.get(char), after=increased.result.get(char);
    for (const form of ['reading','writing']) {
      assert.equal(extra[form].size,pending.get(char)[form],char+' '+form+' の追加数');
      assert.equal(after[form].size,before[form].size+extra[form].size,char+' '+form+' の異文脈');
    }
  }
  if (process.argv.includes('--require-complete')) assert.equal(secondContextGaps(increased).size,0);
} else if (secondContext) {
  const pending=added.filter(char=>{
    const row=baseline.result.get(char);
    return row.reading.size<2 || row.writing.size<2;
  });
  assert.equal(pending.length,283);
  assert.deepEqual([...targets],pending.slice(0,80));
  for (const char of targets) {
    const before=baseline.result.get(char), extra=next.result.get(char), after=increased.result.get(char);
    for (const form of ['reading','writing']) {
      assert.equal(extra[form].size,Math.max(0,2-before[form].size),char+' '+form+' の追加数');
      assert.equal(after[form].size,2,char+' '+form+' の異文脈');
    }
  }
  for (const q of additions) {
    const pool=kanjiPracticePool({questions:additions},q.targetChar,skill(q),new Set());
    assert.ok(pool.some(item=>item.id===q.id),q.id+'の字別復習');
  }
} else if (coverage) {
  const pending = new Map(added.map(char=>[char,new Set(
    ['reading','writing'].filter(form=>!baseline.result.get(char)[form].size),
  )]).filter(([,forms])=>forms.size));
  if (process.argv.includes('--missing-only')) {
    console.log(JSON.stringify(Object.fromEntries([...pending].map(([char,forms])=>[char,[...forms]])),null,2));
    process.exit(0);
  }
  assert.equal(pending.size,132);
  assert.equal([...pending.values()].filter(forms=>forms.has('reading')).length,109);
  assert.equal([...pending.values()].filter(forms=>forms.has('writing')).length,105);
  for (const q of additions) {
    assert.ok(pending.get(q.targetChar)?.delete(skill(q)),q.id+' must fill one previously missing form');
  }
  assert.ok([...pending.values()].every(forms=>!forms.size),'Every reviewed gap must be filled');
} else {
  assert.equal(targets.size,60);
  assert.equal(additions.length,140);
}
for (const char of coverage || secondContext || finish ? [] : targets) {
  assert.ok(added.includes(char),char+'は4級新出字');
  for (const bank of batch3 ? [baseline] : [baseline,mocks]) {
    const previous=bank.result.get(char);
    assert.equal(previous.reading.size+previous.writing.size,0,char+'の既出確認');
  }
}
for (const q of coverage || secondContext || finish ? [] : additions.filter(q=>q.set===lastSet)) {
  const pool=kanjiPracticePool({questions:[...prior,...additions]},q.targetChar,skill(q),new Set([q.id]));
  assert.ok(pool.some(item=>item.set>=firstSet && item.set<lastSet),q.id+'の字別復習');
}

function secondContextGaps(bank) {
  const gaps=new Map();
  for (const char of added) {
    const row=bank.result.get(char);
    const reading=Math.max(0,2-row.reading.size),writing=Math.max(0,2-row.writing.size);
    if (reading || writing) gaps.set(char,{reading,writing});
  }
  return gaps;
}

function summarize(bank,scope) {
  const rows = [...scope].map(char=>bank.result.get(char));
  const classes = values => ({
    zero:values.filter(n=>n===0).length,
    one:values.filter(n=>n===1).length,
    twoOrMore:values.filter(n=>n>=2).length,
  });
  return {
    readingContexts:classes(rows.map(row=>row.reading.size)),
    writingContexts:classes(rows.map(row=>row.writing.size)),
    both:rows.filter(row=>row.reading.size && row.writing.size).length,
    bothAtLeastTwo:rows.filter(row=>row.reading.size>=2 && row.writing.size>=2).length,
  };
}
const canonicalCounts = labels => ({
  unannotated:labels.filter(n=>n===0).length,
  one:labels.filter(n=>n===1).length,
  twoOrMore:labels.filter(n=>n>=2).length,
});
const readings = (row,form) => form ? row.readings[form] : new Set([...row.readings.reading,...row.readings.writing]);
const practiceGap = bank => {
  const rows=added.map(char=>bank.result.get(char));
  return {
    characters:rows.filter(row=>row.reading.size<2 || row.writing.size<2).length,
    reading:rows.reduce((total,row)=>total+Math.max(0,2-row.reading.size),0),
    writing:rows.reduce((total,row)=>total+Math.max(0,2-row.writing.size),0),
  };
};
const summary = bank => ({
  new313:summarize(bank,added),
  all1339:summarize(bank,characters),
  wordReadings:Object.fromEntries(bank.wordReadings),
});
const neither = bank => added.filter(char=>{
  const row=bank.result.get(char);
  return !row.reading.size && !row.writing.size;
});
const mockOverlap = [...targets].filter(char=>{
  const row=mocks.result.get(char);
  return row.reading.size || row.writing.size;
});
function questionCounts(questions) {
  const result = new Map();
  for (const q of questions) {
    if (!q.officialReading) continue;
    const entry = result.get(q.targetChar) || {reading:{},writing:{}};
    const counts = entry[skill(q)];
    counts[q.officialReading] = (counts[q.officialReading] || 0)+1;
    result.set(q.targetChar,entry);
  }
  return result;
}
const questionsPerReading = questionCounts([...prior,...additions]);
console.log(JSON.stringify({
  practiceBefore:{questions:prior.length,...summary(baseline)},
  practiceAfter:{questions:prior.length+additions.length,...summary(increased)},
  mocks:{gradedFields:360,...summary(mocks)},
  additions:{
    questions:additions.length,targetCharacters:targets.size,...summarize(next,targets),
    representativeReadings:Object.fromEntries(['reading','writing','bothForms'].map(form=>[form,
      canonicalCounts([...targets].map(char=>readings(next.result.get(char),form==='bothForms' ? null : form).size)),
    ])),
  },
  canonicalReadingNotes:finish ?
    'Verified canonical counts reflect sets 11–'+lastPracticeSet+' only; earlier practice and mocks do not have verified labels.' : secondContext ?
    'Verified canonical counts reflect sets 11–43 only; earlier practice and mocks do not have verified labels.' : coverage ?
    'Verified canonical counts reflect sets 11–35 only; earlier practice and mocks do not have verified labels.' : batch3 ?
    'Verified canonical counts reflect sets 11–24 only; earlier practice and mocks do not have verified labels.' :
    'Verified canonical counts reflect sets 11–17 only; earlier practice and mocks do not have verified labels.',
  ...(secondContext || finish ? {gapsToTwoContexts:{before:practiceGap(baseline),after:practiceGap(increased)}} : {}),
  ...(batch3 || coverage || secondContext || finish ? {
    newCharactersWithNeitherPracticeForm:{before:neither(baseline).length,after:neither(increased).length},
    newTargetsPreviouslyInMockReadingOrWriting:{count:mockOverlap.length,characters:mockOverlap},
    cumulativeVerifiedRepresentativeReadings:Object.fromEntries(['reading','writing','bothForms'].map(form=>[form,
      canonicalCounts(added.map(char=>readings(increased.result.get(char),form==='bothForms' ? null : form).size)),
    ])),
  } : {}),
  ...(process.argv.includes('--per-character') ? {
    perCharacter:Object.fromEntries([...increased.result].map(([char,row])=>[char,{
      newInGrade4:added.includes(char),
      readingContexts:row.reading.size,writingContexts:row.writing.size,
      ...(batch3 || coverage || secondContext || finish ? {questionsPerReading:questionsPerReading.get(char) || {reading:{},writing:{}}} : {}),
      representativeReadings:{
        reading:[...row.readings.reading].sort(),writing:[...row.readings.writing].sort(),
        bothForms:[...readings(row)].sort(),
      },
    }])),
  } : {}),
},null,2));
