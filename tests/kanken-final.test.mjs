import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {dedicatedPracticePool,expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {examSections,mockQuestions,scoreRows} from '../kanken/shared/kanken-runner.mjs';

import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {drawUnseen,exposureIndex,questionFingerprints} from '../kanken/shared/kanken-unseen.mjs';
import {questionsThrough} from '../kanken/shared/unit-filter.mjs';
import {markReading} from '../kanken/shared/modules/reading-choice.mjs';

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

test('early units gain distinct grade five and ten practice without changing unseen mocks',()=>{
  for(const [grade,units,expected] of [
    [5,['g6-01','g6-02'],{'radical-pair':[22,26],structure:[21,24]}],
    [10,['g1-01','g1-02'],{'sec3-onkun':[16,24],'sec4-kana':[10,11]}],
  ]){
    const dir='kanken'+grade+'/data/';
    const base=read(dir+(grade===10?'kanken10-questions':'questions')+'.json');
    const source=[...base.questions,...read(dir+'unit-practice.json'),...(grade===10?read(dir+'whole-practice.json'):[])];
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((bank,fn)=>fn(bank,curriculum),{...base,questions:source});
    const added=bank.questions.filter(q=>q.id.startsWith('k'+grade+'-practice-early-'));
    assert.equal(added.length,grade===5?29:16);
    assert.equal(new Set(added.map(q=>q.id)).size,added.length);
    for(const q of added){
      assert.ok(q.practiceOnly&&q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=bank.schoolGrade),q.id);
      for(const part of parts(q)){
        assert.equal(part.choices.filter(value=>markReading(part,value).status==='correct').length,1,q.id);
      }
      if(q.sectionId==='sec3-onkun'){
        assert.equal(q.pair[0].target,q.pair[1].target,q.id);
        assert.notEqual(q.pair[0].answer,q.pair[1].answer,q.id);
      }
    }
    for(const [section,counts] of Object.entries(expected)){
      const pool=dedicatedPracticePool(bank.questions.filter(q=>q.sectionId===section&&!q.examOnly&&!q.retired&&!q.examLegacy));
      for(const [i,unit] of units.entries()){
        const available=questionsThrough(pool,curriculum,bank.schoolGrade,unit);
        assert.equal(available.flatMap(parts).length,counts[i],section+'/'+unit);
      }
    }
    const seen=exposureIndex(added.map(q=>[q.id,questionFingerprints(q)]));
    const baseline={...bank,questions:bank.questions.filter(q=>!added.includes(q))};
    for(const q of baseline.questions.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy)){
      assert.ok(!seen.has(q.id,questionFingerprints(q)),q.id);
    }
    for(const seed of [1,7,23,99]){
      assert.deepEqual(mockQuestions(bank,rng(seed)),mockQuestions(baseline,rng(seed)));
      assert.deepEqual(drawUnseen(bank,'current',added.map(q=>[q.id,questionFingerprints(q)]),rng(seed)),
        drawUnseen(baseline,'current',[],rng(seed)));
    }
  }
});
