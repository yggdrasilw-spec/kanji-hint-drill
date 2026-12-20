import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {upperGradeFormats,upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {han,normalized,validateGrade4Questions} from '../kanken4/grade4-validation.mjs';
import {assessGrade4Writing} from '../kanken4/grade4-writing.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const curriculum = read('data/curriculum.json');
const allocation = read('kanken/data/upper-allocation.json');
const references = Object.assign({},...['paths','practice-expansion','practice-batch2','practice-batch3','practice-coverage'].map(name=>read('kanken4/data/kanjivg-'+name+'.json')));
const elementary = new Set(Object.keys(curriculum.glyphs));
const grade4 = upperGradeScope('4',allocation,elementary);

test('配当の実集合を区別し、4級の全字が既存モデルのラベルにある', () => {
  const labels = read('assets/labels.json');
  const known = new Set(labels);
  assert.equal(known.size,6507);
  assert.equal(labels.length,known.size);
  assert.equal(elementary.size,1026);
  assert.equal(grade4.added.length,313);
  assert.equal(grade4.characters.size,1339);
  assert.deepEqual([...grade4.characters].filter(char => !known.has(char)),[]);
  assert.deepEqual(Object.keys(allocation),['4']);
  for (const grade of Object.values(upperGradeFormats)) {
    assert.equal(grade.paper.timeLimitMinutes,60);
    assert.equal(grade.paper.sections.reduce((total,s) => total+s.count*s.points+(s.meaning?.count*s.meaning?.points || 0),0),200);
  }
  assert.deepEqual(Object.values(upperGradeFormats).map(grade => grade.paper.sections.find(s => s.id === 'four-kanji').slots),[1]);
});

test('範囲と選択肢を確認し、読み・書き取りには互いに重ならない10問セットが三つある', () => {
  const paths = char => curriculum.glyphs[char]?.paths || references[char] || [];
  validateGrade4Questions(grade4Questions,grade4.characters,paths);
  const readWrite = grade4Questions.filter(q => ['reading','sentence-writing'].includes(q.sectionId));
  assert.equal(readWrite.length,60);
  for (const section of ['reading','sentence-writing']) {
    for (const set of [1,2,3]) {
      const rows = readWrite.filter(q => q.sectionId===section && q.set===set);
      assert.equal(rows.length,10);
      const newTargets = rows.filter(q => han(q.target || q.answer).some(char => !elementary.has(char))).length;
      assert.ok(newTargets >= 5 && newTargets < rows.length,`${section}/${set} new targets: ${newTargets}`);
    }
  }
  const suffix = grade4Questions.find(q => q.acceptedKanaTails);
  assert.deepEqual([suffix.answer,suffix.kanaTail,...suffix.acceptedKanaTails],['行','う','なう']);
  const idioms = grade4Questions.filter(q => q.sectionId==='four-kanji');
  assert.equal(idioms.filter(q => q.type==='handwriting').length,20);
  assert.equal(idioms.filter(q => q.type==='choice-generic').length,4);
});

function sentence(q) {
  const target = q.idiomWord || q.target || (q.type === 'handwriting' ? q.answer+(q.kanaTail || '') : q.reading);
  return normalized([q.before,target,q.after,q.word].filter(Boolean).join(''));
}

function distanceWithin(a,b,limit) {
  let row = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const next = [i];
    for (let j=1;j<=b.length;j++) {
      next[j] = Math.min(row[j]+1,next[j-1]+1,row[j-1]+Number(a[i-1]!==b[j-1]));
    }
    if (Math.min(...next)>limit) return false;
    row = next;
  }
  return row[b.length]<=limit;
}

test('4級の文面に正規化一致または近似する既存級の設問がない', () => {
  const prior = new Map();
  for (const grade of [10,9,8,7,6,5]) {
    const directory = 'kanken'+grade+'/data/';
    const raw = read(directory+(grade===10 ? 'kanken10-questions.json' : 'questions.json'));
    const extra = [10,9,8,7].includes(grade) ? read(directory+'whole-practice.json') : [];
    const unit = [10,9,8,7,6,5].includes(grade) ? read(directory+'unit-practice.json') : [];
    const practice = addPracticeContent({...raw,questions:[...raw.questions,...extra,...unit]},curriculum);
    const gradePools = expandGradePools(expandMockBank(practice,curriculum),curriculum);
    const final = expandFinalQuestions(expandWritingPools(gradePools,curriculum),curriculum);
    for (const q of expandDedicatedSections(final,curriculum).questions) {
      const parts = q.items || q.pair || [q];
      for (const part of parts) {
        const key = sentence(part);
        if (key) prior.set(key,q.id);
      }
      const context = Array.isArray(q.context) ? normalized(q.context.map(part =>
        typeof part === 'string' ? part : part.text || parts[part.slot]?.answer).join('')) : null;
      if (context) prior.set(context,q.id);
    }
  }
  const matches = [];
  for (const q of grade4Questions) {
    const key = sentence(q);
    if (prior.has(key)) matches.push([q.id,prior.get(key),'一致']);
    for (const [other,id] of prior) {
      if (key === other || Math.min(key.length,other.length)<10) continue;
      const limit = Math.floor(.22 * Math.max(key.length,other.length));
      if (Math.abs(key.length-other.length)<=limit && distanceWithin(key,other,limit)) matches.push([q.id,id,'近似']);
    }
    prior.set(key,q.id);
  }
  assert.deepEqual(matches,[]);
});

test('筆跡の判定を自動正解・誤答・要確認に分け、旧字体の包括変換を行わない', () => {
  const good = {available:true,mean:1,missing:[],extras:[]};
  const partial = {...good,missing:[0]};
  const model = (char,confidence) => [{char,confidence},{char:'林',confidence:1-confidence}];
  assert.equal(assessGrade4Writing('闘',model('闘',.98),good).status,'correct');
  assert.equal(assessGrade4Writing('闘',model('闘',.98),partial).status,'review');
  assert.equal(assessGrade4Writing('闘',model('闘',.55),good).status,'review');
  assert.equal(assessGrade4Writing('闘',model('鬪',.99),partial).status,'wrong');
  assert.equal(assessGrade4Writing('闘',model('鬪',.99),good).status,'review');
  assert.equal(assessGrade4Writing('二',model('ニ',.99),good).status,'review');
});
