import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {examSections,mockQuestions,scoreRows} from '../kanken/shared/kanken-runner.mjs';

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const curriculum = read('data/curriculum.json');
const parts = q => q.items || q.pair || [q];
const rng = seed => ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
const affected = {
  5:['sound-pair','relations'],
  6:['relations'],
  8:['homophone'],
  9:['kana-fill','kanji-choice','stroke-ending'],
  10:['sec5-fill']
};

function questionKey(q) {
  const word = [q.before,q.answer,q.after].join('');
  if (q.sectionId === 'sound-pair') return q.word.split('（')[0];
  if (q.sectionId === 'relations') return [q.cue,word].join('→');
  if (q.contextKind === 'kana') return q.word;
  if (q.sectionId === 'stroke-ending') return q.char+'-'+q.stroke;
  if (q.sectionId === 'kanji-choice') return word;
  return parts(q).map(p=>[p.before,p.answer,p.after].join('')).sort().join('/');
}

test('追加対象の模試は形式ごとに設問を再使用せず3回作れる',()=>{
  for (const [gradeText,affectedSections] of Object.entries(affected)) {
    const grade = Number(gradeText);
    const raw = read(grade === 10 ? 'kanken10/data/kanken10-questions.json' : 'kanken'+grade+'/data/questions.json');
    const prior = expandWritingPools(expandGradePools(expandMockBank(addPracticeContent(raw,curriculum),curriculum),curriculum),curriculum);
    const bank = expandFinalQuestions(prior,curriculum);
    const byId = new Map(bank.questions.map(q=>[q.id,q]));
    assert.equal(byId.size,bank.questions.length);
    for (const old of prior.questions) {
      const {practiceOnly,...copy} = byId.get(old.id);
      const {practiceOnly:original,...originalQuestion} = old;
      assert.deepEqual(copy,originalQuestion,old.id);
      if (original) assert.ok(practiceOnly,old.id);
    }
    for (const format of grade === 9 ? ['current','stroke-ending'] : ['current']) {
      const sections = examSections(bank,format);
      let available = bank;
      const used = new Map(affectedSections.map(id=>[id,new Set()]));
      for (const seed of [37,38,39]) {
        const paper = mockQuestions(available,rng(seed),format);
        for (const section of sections) {
          const selected = paper.filter(q=>q.sectionId===section.id);
          assert.equal(selected.flatMap(parts).length,section.mockCount*section.parts);
          const keys = used.get(section.id);
          if (!keys) continue;
          for (const q of selected) {
            const key = questionKey(q);
            assert.ok(!keys.has(key),q.id);
            keys.add(key);
          }
        }
        const rows = paper.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
        assert.equal(scoreRows(rows,bank).reduce((sum,row)=>sum+row.points,0),bank.maxScore);
        available = {...available,questions:available.questions.filter(q=>!used.get(q.sectionId)?.has(questionKey(q)))};
      }
    }
  }
});
