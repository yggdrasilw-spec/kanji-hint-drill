import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {worksheet} from '../kanken5/print-questions.mjs';

const bank = JSON.parse(readFileSync(new URL('../kanken5/data/questions.json', import.meta.url), 'utf8'));
const normalized = text => text.normalize('NFKC').replace(/\s+/g, '').replace(/[ァ-ヶ]/g, kana => String.fromCharCode(kana.charCodeAt(0) - 96));

test('each B4 worksheet has 16 original, distinct grade-six practice items with no printed answers', () => {
  const seen = new Set();
  for (const set of [1, 2]) {
    const {reading, writing} = worksheet(bank, set);
    assert.equal(reading.length, 8);
    assert.equal(writing.length, 8);
    const all = [...reading, ...writing];
    const pupilText = all.map(q => normalized((q.before ?? '') + (q.target ?? q.reading) + (q.after ?? '')));
    for (const q of all) {
      assert.ok(!seen.has(q.id), q.id);
      seen.add(q.id);
      assert.equal(q.focusGrade, 6);
    }
    for (const q of writing) {
      assert.equal(q.boxes, 2);
      assert.ok(!pupilText.some(line => line.includes(normalized(q.answer))), q.id);
    }
    for (const q of reading) {
      // Other lines may contain the same sound by coincidence; the item's own context must not give it away.
      assert.ok(!normalized((q.before ?? '') + (q.after ?? '')).includes(normalized(q.answer)), q.id);
    }
  }
});
