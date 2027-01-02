import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sections} from '../kanken1/build.mjs';
import {questions as practice} from '../kanken1/practice-bank.mjs';
import {questions as mock} from '../kanken1/mock-bank.mjs';
import {confirmWriting} from '../kanken-pre1/writing-policy.mjs';

const questionContent = question=>[question.before,question.target,question.after].join('');
const normalized = text=>text.normalize('NFKC').replace(/[\p{P}\s]/gu,'');

test('1級試作は専用IDと独立した語・文脈を持つ',()=>{
  const all = [...practice,...mock];
  assert.equal(new Set(all.map(question=>question.id)).size,all.length);
  assert.equal(new Set(all.map(question=>normalized(questionContent(question)))).size,all.length);
  const key = q=>q.idiomWord || (q.type==='handwriting' ? q.answer : q.target);
  const practiceWords = new Set(practice.map(key));
  for (const question of mock) assert(!practiceWords.has(key(question)),question.id);
  assert(practice.every(q=>q.gradeId==='1' && q.id.startsWith('k1-practice-')));
  assert(mock.every(q=>q.gradeId==='1' && q.id.startsWith('k1-mock1-')));
});

test('短縮模試の構成と独自配点を保持する',()=>{
  assert.deepEqual(sections.map(s=>mock.filter(q=>q.sectionId===s.id).length),[8,6,4,4,2]);
  const points = new Map(sections.map(s=>[s.id,s.pointsPerQuestion]));
  assert.equal(mock.reduce((sum,q)=>sum+points.get(q.sectionId),0),36);
  for (const question of [...practice,...mock]) {
    assert(points.has(question.sectionId));
    assert.equal(question.set,1);
    assert(question.explanation);
    if (question.type==='reading-choice') {
      assert(question.requireHiragana);
      assert.match(question.answer,/^[ぁ-ゖ]+$/u);
    } else {
      assert.equal(question.type,'handwriting');
      assert.equal([...question.answer].length,question.boxes);
      assert(!questionContent(question).includes(question.answer),question.id);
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
