import test from 'node:test';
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
import {grade4SelectionPractice} from '../kanken4/grade4-practice-selection.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {grade3PracticeExpansion} from '../kanken3/practice-expansion.mjs';
import {grade3PracticeCoverage} from '../kanken3/practice-coverage.mjs';
import {finishingPracticeSets} from '../kanken4/grade4-practice-finish.mjs';
import {upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {normalized,validateGrade4Questions} from '../kanken4/grade4-validation.mjs';
import {kanjiPracticePool} from '../kanken/shared/kanji-review.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';

const require = createRequire(import.meta.url);
const curriculum = require('../data/curriculum.json');
const allocation = require('../kanken/data/upper-allocation.json');
const scope = upperGradeScope('4',allocation,new Set(Object.keys(curriculum.glyphs)));
const paths = {...require('../kanken4/data/kanjivg-paths.json'),...require('../kanken4/data/kanjivg-practice-expansion.json'),
  ...require('../kanken4/data/kanjivg-practice-batch2.json'),
  ...require('../kanken4/data/kanjivg-practice-batch3.json'),
  ...require('../kanken4/data/kanjivg-practice-coverage.json')};
const extra = process.env.GRADE4_PRACTICE_BATCH === 'first' ? practiceSets4To6 : [...practiceSets4To6,...practiceSets7To10,...practiceSets11To17,...practiceSets18To24,...practiceSets25To30,...practiceSets31To35,...practiceSets36To43,...finishingPracticeSets];
const all = [...grade4Questions,...extra];
const officialNew = new Set(scope.added);
const labels = new Set(require('../assets/labels.json'));

test('4級通常練習を追加セットに分け、配当・解答欄・旧IDを検証する', () => {
  validateGrade4Questions(all,scope.characters,char=>curriculum.glyphs[char]?.paths || paths[char] || []);
  assert.equal(grade4Questions.length,84);
  assert.equal(new Set(all.map(q=>q.id)).size,all.length);
  for (const q of extra) {
    assert.ok(officialNew.has(q.targetChar));
    assert.ok(labels.has(q.targetChar),q.id+' DaKanjiラベル');
    assert.equal(q.type==='reading-choice' ? q.target : q.answer,q.targetChar);
    assert.equal(q.targetReading,q.type==='reading-choice' ? q.answer : q.reading);
    if(q.set>=11) assert.equal(q.id,'k4-x'+q.set+'-'+(q.type==='reading-choice'?'r':'w')+'-'+q.targetChar.codePointAt(0).toString(16));
    assert.ok(!normalized(q.before+q.after).includes(q.targetChar),q.id+' 答えの字が表示される');
    assert.ok(q.before && q.after,q.id+' 文脈');
  }
  const sets = [...new Set(extra.map(q=>q.set))];
  for (const set of sets) {
    const questions = extra.filter(q=>q.set===set);
    const reading = questions.filter(q=>q.type==='reading-choice');
    const writing = questions.filter(q=>q.type==='handwriting');
    if (set<=32 || set>=36) {
      const size = set===64 ? 3 : 10;
      assert.equal(reading.length,size);
      assert.equal(writing.length,size);
      assert.deepEqual(reading.map(q=>q.targetChar),writing.map(q=>q.targetChar));
    } else {
      assert.deepEqual([reading.length,writing.length],set===35 ? [9,5] : [10,10]);
      assert.equal(new Set(writing.map(q=>q.targetChar)).size,writing.length);
    }
    assert.equal(new Set(reading.map(q=>q.targetChar)).size,reading.length);
  }
  assert.ok(sets.every(set=>set>=4));
});

test('字別復習で同じ漢字の別の設問を再出題できる', () => {
  if (!extra.some(q=>q.set===10)) return;
  const repeat = extra.filter(q=>q.set===10);
  for (const q of repeat) {
    const skill = q.type==='reading-choice' ? 'reading' : 'writing';
    const pool = kanjiPracticePool({questions:all},q.targetChar,skill,new Set([q.id]));
    assert.ok(pool.some(item=>item.set===4),q.id+' 別の問題');
  }
  for (const char of ['握','勧','兼','偉','劣','威']) {
    const readings = extra.filter(q=>q.type==='reading-choice' && q.targetChar===char).map(q=>q.answer);
    if (char==='威') assert.equal(new Set(readings).size,1,'別の語で同じ代表読みにする');
    else assert.equal(new Set(readings).size,2,char+'の代表読み');
  }
});

function fullText(q) {
  const cue = q.idiomWord && !q.reading ? q.idiomWord : q.target ||
    (q.type==='handwriting' && q.before ? q.answer+(q.kanaTail || '') : '');
  return normalized([q.before,cue,q.after,q.word,q.text].filter(Boolean).join(''));
}
function near(a,b) {
  const limit = Math.floor(.22*Math.max(a.length,b.length));
  if (Math.min(a.length,b.length)<10 || Math.abs(a.length-b.length)>limit) return false;
  let previous = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const row = [i];
    for (let j=1;j<=b.length;j++) row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
    if (Math.min(...row)>limit) return false;
    previous=row;
  }
  return previous[b.length]<=limit;
}
const parts = q=>q.items || q.pair || [q];
function existingMockAndOtherGradeTexts() {
  const seen=new Map();
  const add = q=>{
    for (const part of parts(q)) {
      const text=fullText(part);
      if (text) seen.set(text,q.id);
    }
    if (q.context) {
      const text=normalized(q.context.map(piece=>typeof piece==='string' ? piece : piece.text || parts(q)[piece.slot]?.answer).join(''));
      if (text) seen.set(text,q.id);
    }
  };
  for (let grade=5;grade<=10;grade++) {
    const dir='../kanken'+grade+'/data/';
    const raw=require(dir+(grade===10?'kanken10-questions.json':'questions.json'));
    const whole=grade>=7 ? require(dir+'whole-practice.json') : [];
    const unit=require(dir+'unit-practice.json');
    const practice=addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    const pools=expandGradePools(expandMockBank(practice,curriculum),curriculum);
    const bank=expandDedicatedSections(expandFinalQuestions(expandWritingPools(pools,curriculum),curriculum),curriculum);
    bank.questions.forEach(add);
  }
  [...grade4Questions,...grade4MockQuestions,...secondGrade4Paper.questions,...thirdGrade4Paper.questions].forEach(add);
  return {seen,add};
}

test('追加分を4級練習・模試3回・他級の展開済み設問と同文・近似照合する', () => {
  const {seen,add}=existingMockAndOtherGradeTexts();
  const overlaps=[];
  for (const q of extra) {
    const text=fullText(q);
    for (const [older,id] of seen) if (text===older || near(text,older)) overlaps.push([q.id,id,text,older]);
    add(q);
  }
  assert.deepEqual(overlaps,[]);
});

test('選び分け48問の配当・選択肢・ヒント・既出文と既出組を検査する',()=>{
  const selection=grade4SelectionPractice;
  validateGrade4Questions(selection,scope.characters,()=>[]);
  assert.equal(new Set([...all,...selection].map(q=>q.id)).size,all.length+48);
  assert.equal(new Set(selection.map(q=>q.targetChar)).size,48);
  for (const form of ['homophone','kanji-identification']) {
    for (const set of [65,66]) {
      assert.equal(selection.filter(q=>q.sectionId===form && q.set===set).length,12);
    }
  }
  const {seen,add}=existingMockAndOtherGradeTexts();
  [...all,...grade3Practice,...grade3PracticeExpansion,...grade3PracticeCoverage,
    ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions)].forEach(add);
  const key=(words,answer)=>words.map(word=>normalized(word.replace('□',answer))).sort().join('|');
  const triples=new Set([...grade4MockQuestions,...secondGrade4Paper.questions,...thirdGrade4Paper.questions,
    ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions)]
    .flatMap(parts).filter(q=>q.words?.length===3).map(q=>key(q.words,q.answer)));
  const overlaps=[];
  for (const q of selection) {
    assert.ok(officialNew.has(q.answer) && q.targetChar===q.answer,q.id);
    assert.ok(q.practiceOnly && q.choices.length>=2 && q.explanation.includes(q.answer),q.id);
    if (q.sectionId==='homophone') {
      assert.ok(![q.before,q.target,q.after].join('').includes(q.answer),q.id);
      const variants=[fullText(q),normalized(q.before+q.answer+q.after)];
      for (const text of variants) {
        for (const [older,id] of seen) {
          if (text===older || near(text,older)) overlaps.push([q.id,id,text,older]);
        }
      }
      add(q);
      seen.set(variants[1],q.id);
    } else {
      assert.equal(q.words.length,3);
      assert.equal(new Set(q.words).size,3);
      assert.ok(q.words.every(word=>word.split('□').length===2 && !word.includes(q.answer)),q.id);
      const solved=key(q.words,q.answer);
      assert.ok(!triples.has(solved),q.id+' 既出三語組');
      triples.add(solved);
    }
  }
  assert.deepEqual(overlaps,[]);
});

test('最終増補の漢字で表記した複合語を通常練習と重複させない',()=>{
  const partlyWritten = new Map([['k4-x55-w-819a','皮膚炎']]);
  const wordOf = q=>{
    if (partlyWritten.has(q.id)) {
      assert.match(q.before+q.answer+q.after,/皮膚えん/u);
      return partlyWritten.get(q.id);
    }
    if (q.idiomWord) return q.idiomWord;
    const target = q.target || q.answer;
    if (!target || typeof target!=='string' || !/^\p{Unified_Ideograph}+$/u.test(target)) return '';
    return (q.before?.match(/\p{Unified_Ideograph}+$/u)?.[0] || '')+target+
      (q.after?.match(/^\p{Unified_Ideograph}+/u)?.[0] || '');
  };
  if (process.env.GRADE4_PRACTICE_BATCH==='first') return;
  const words = new Set(all.filter(q=>q.set<44 || !q.set).map(wordOf));
  for (const q of finishingPracticeSets) {
    const word = wordOf(q);
    if (word.length<2) continue;
    assert.ok(!words.has(word),q.id+' 既出熟語 '+word);
    words.add(word);
  }
});
