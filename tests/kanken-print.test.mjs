import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gradeInfo, grades, loadQuestions, worksheet} from '../kanken/print-questions.mjs';

const normalized = text => text.normalize('NFKC').replace(/\s+/g, '').replace(/[ァ-ヶ]/g, kana => String.fromCharCode(kana.charCodeAt(0) - 96));
const fromFile = async url => JSON.parse(readFileSync(url, 'utf8'));
for (const grade of grades) test(gradeInfo(grade).title + ' has 2 distinct, answer-safe B4 sets', async () => {
  const questions = await loadQuestions(grade, fromFile);
  const seen = new Set();
  const terms = new Set();
  const contexts = new Set();
  const {schoolGrade, folder} = gradeInfo(grade);
  for (const set of [1, 2]) {
    const {reading, writing} = worksheet(grade, questions, set);
    assert.equal(reading.length, 8);
    assert.equal(writing.length, 8);
    const all = [...reading, ...writing];
    const pupilText = all.map(q => normalized((q.before ?? '') + (q.type === 'reading-choice' ? q.target : q.reading) + (q.after ?? '')));
    for (const q of all) {
      assert.ok(!seen.has(q.id), q.id);
      seen.add(q.id);
      const term = q.type === 'reading-choice' ? q.target : q.answer;
      const context = normalized(q.before + '〇' + q.after);
      assert.ok(!terms.has(term), q.id);
      assert.ok(!contexts.has(context), q.id + ': repeated context');
      terms.add(term);
      contexts.add(context);
      if (schoolGrade) assert.equal(grade === '10' ? q.grade : q.focusGrade, schoolGrade);
    }
    for (const q of writing) {
      assert.ok(q.boxes >= 1 && q.boxes <= 4, q.id);
      assert.equal(q.boxes, [...q.answer].length);
      assert.ok(!pupilText.some(line => line.includes(normalized(q.answer))), q.id + ': leaked writing answer');
    }
    for (const q of reading) {
      assert.ok(!normalized((q.before ?? '') + (q.after ?? '')).includes(normalized(q.answer)), q.id + ': leaked reading answer');
    }
    if (grade === 'pre1') {
      assert.equal(reading.filter(q=>q.sectionId==='outside').length, 2);
      assert.equal(reading.filter(q=>q.sectionId==='jukujikun').length, 2);
    }
  }
  const index = readFileSync(new URL('../' + folder + '/index.html', import.meta.url), 'utf8');
  assert.ok(index.includes('href="../kanken/print.html?grade=' + grade + '"'));
  assert.throws(() => worksheet(grade, questions, 3));
});
