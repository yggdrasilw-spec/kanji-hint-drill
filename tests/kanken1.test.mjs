import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sections} from '../kanken1/build.mjs';
import {questions as practice} from '../kanken1/practice-bank.mjs';
import {questions as mock} from '../kanken1/mock-bank.mjs';
import {formatPractice} from '../kanken1/format-practice.mjs';
import {nextFormatQuestion} from '../kanken1/practice-review.mjs';
import {confirmWriting} from '../kanken-pre1/writing-policy.mjs';

const parts = question=>question.items || [question];
const questionContent = question=>parts(question).map(part=>part.before || part.target || part.after ?
  [part.before,part.target,part.after].join('') : part.word).join(' ');
const normalized = text=>text.normalize('NFKC').replace(/[\p{P}\s]/gu,'');

test('1級試作は専用IDと独立した語・文脈を持つ',()=>{
  const all = [...practice,...mock];
  assert.equal(new Set(all.map(question=>question.id)).size,all.length);
  assert.equal(new Set(all.map(question=>question.passageId ? question.sectionId+'/'+question.passageId+'/'+question.before.length : normalized(questionContent(question)))).size,all.length);
  const key = q=>q.idiomWord || (q.type==='handwriting' ? q.answer : q.target);
  const practiceWords = new Set(practice.flatMap(q=>parts(q).map(key)));
  for (const question of mock) assert(!practiceWords.has(key(question)),question.id);
  assert(practice.every(q=>q.gradeId==='1' && q.id.startsWith('k1-practice-')));
  assert(mock.every(q=>q.gradeId==='1' && q.id.startsWith('k1-mock1-')));
});

test('短縮模試の構成と独自配点を保持する',()=>{
  assert.deepEqual([...new Set(mock.map(q=>q.sectionId))].map(id=>mock.filter(q=>q.sectionId===id).length),[8,6,4,4,2]);
  const points = new Map(sections.map(s=>[s.id,s.pointsPerQuestion]));
  assert.equal(mock.reduce((sum,q)=>sum+points.get(q.sectionId),0),36);
  for (const question of [...practice,...mock]) {
    assert(points.has(question.sectionId));
    assert.equal(question.set,1);
    assert(question.explanation);
    for (const part of parts(question)) {
      if (part.type==='reading-choice') {
        assert(part.requireHiragana);
        assert.match(part.answer,/^[ぁ-ゖ]+$/u);
      } else {
        assert.equal(part.type,'handwriting');
        assert.equal([...part.answer].length,part.boxes);
        assert(!questionContent(part).includes(part.answer),question.id);
      }
    }
  }
});

test('試作の書字は自動正解にせず、各ページを試作と表示する',async ()=>{
  assert.equal(confirmWriting('矜',[]).status,'blank');
  assert.equal(confirmWriting('矜',[[{x:1,y:1},{x:2,y:2}]]).status,'unavailable');
  for (const file of ['index.html','mock/index.html']) {
    const html = await readFile(new URL('../kanken1/'+file,import.meta.url),'utf8');
    assert.match(html,/<title>漢検1級 試作/);
    assert.match(html,/<meta name="robots" content="noindex">/);
  }
});

test('新しい練習の採点欄数は公開例の各分野にそろい、短縮模試には入らない',()=>{
  assert.equal(sections.reduce((sum,s)=>sum+s.officialCount,0),130);
  assert.equal(sections.reduce((sum,s)=>sum+s.officialCount*s.pointsPerQuestion,0),200);
  const formats = ['word-choice','onkun','idiom-meaning','relations','article-write','article-read'];
  for (const id of formats) {
    const questions = formatPractice.filter(q=>q.sectionId===id);
    assert.equal(questions.reduce((sum,q)=>sum+parts(q).length,0),sections.find(s=>s.id===id).officialCount);
    assert(!mock.some(q=>q.sectionId===id));
    for (const q of questions) {
      const followup = nextFormatQuestion(q,formatPractice);
      assert(followup, q.id);
      assert.notEqual(followup.id,q.id);
      assert.equal(followup.sectionId,q.sectionId);
      assert.equal(followup.reviewKind,q.reviewKind);
      if (q.passageId) assert.notEqual(followup.passageId,q.passageId);
      if (q.kanaBank) {
        assert.equal(q.kanaBank.length,new Set(q.kanaBank).size);
        if (q.type==='handwriting') assert(q.kanaBank.every(reading=>/^[ぁ-ゖ]+$/u.test(reading)));
      }
    }
  }
  assert.equal(nextFormatQuestion(formatPractice[0],[formatPractice[0]]),undefined);
});
