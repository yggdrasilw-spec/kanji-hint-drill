import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {paper3} from '../kanken-pre2/paper-3.mjs';
import {papers} from '../kanken-pre2/papers.mjs';
import {practiceItems} from '../kanken-pre2/practice.mjs';
import {gradePre2,mockSections} from '../kanken-pre2/format.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';
import {around,han,parts,vocabulary} from './kanken3-paper-audit.mjs';

const third = papers[2].questions;
const all = third.flatMap(parts);
function terms(q) {
  if (q.lessonWord || q.idiomWord) return [q.lessonWord || q.idiomWord];
  if (q.sectionId==='relations') return [q.word,q.answer];
  if (q.type==='reading-choice' && q.target) return [q.target];
  return vocabulary(q);
}

test('準2級第3回は9大問、独立した120欄、60分、200点',()=>{
  assert.equal(papers[2].id,'kp2-paper-3');
  assert.equal(gradePre2.paper.timeLimitMinutes,60);
  assert.deepEqual(mockSections.map(s=>all.filter(q=>q.sectionId===s.id).length),[30,10,10,15,10,10,5,5,25]);
  const full = third.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
  assert.deepEqual(scoreRows(full,{sections:mockSections}).map(row=>row.points),[30,10,20,30,20,20,10,10,50]);
  const ids = new Set([...practiceItems,...papers.slice(0,2).flatMap(p=>p.questions)].map(q=>q.id));
  for (const q of third) {
    assert.match(q.id,/-m3-/u);
    assert.ok(!ids.has(q.id),q.id);
    ids.add(q.id);
  }
});

test('第3回の語句を既存準2級の練習と模試に照合し、設問間の露出を確認',()=>{
  const previous = [...practiceItems,...papers.slice(0,2).flatMap(p=>p.questions)].flatMap(parts);
  const known = new Set(previous.flatMap(terms).filter(word=>word && han(word).length>=2));
  const visible=q=>[q.before,q.after,q.target,q.word].filter(Boolean).join(' ');
  for (const q of all) {
    for (const word of terms(q).filter(word=>word && han(word).length>=2)) assert.ok(!known.has(word),q.id+' '+word);
    const solution = q.sectionId==='correction' ? terms(q)[0] :
      q.sectionId==='homophone' ? around(q.before,q.answer,q.after) : q.answer;
    if (q.type==='handwriting' && han(solution).length>=2) {
      assert.ok(!all.some(other=>q.id!==other.id && visible(other).includes(solution)),q.id+' '+solution);
    }
  }
});

test('四字熟語の意味は補充と別採点、誤字と正字は一小問',()=>{
  const meaning = third.filter(q=>q.subtype==='meaning');
  const completions = third.filter(q=>q.subtype==='completion');
  assert.equal(meaning.length,5);
  assert.equal(completions.length,10);
  for (const q of meaning) {
    const match = completions.find(c=>c.idiomWord===q.idiomWord);
    assert.ok(match && q.answer===match.before+'□'+match.after,q.id);
    assert.equal(q.choices.length,10);
    assert.ok(q.choices.every(c=>c.includes('□')) && q.explanation && !q.explanation.endsWith('undefined'),q.id);
  }
  for (const q of third.filter(q=>q.sectionId==='correction')) {
    assert.deepEqual(q.boxLabels,['誤字','正字']);
    assert.equal(q.word.split(q.answer[0]).length,2,q.id);
    assert.ok(!q.word.includes(q.answer[1]),q.id);
  }
  assert.equal(third.filter(q=>q.explanation && ['reading','sentence-writing'].includes(q.sectionId)).length,Object.keys(paper3.notes).length);
});

test('文化庁の索引で音訓・同音異字・送り仮名・誤字訂正の読みを確認', {skip:!process.env.PRE2_JOYO_HTML},()=>{
  const raw = readFileSync(process.env.PRE2_JOYO_HTML);
  const utf = raw.toString('utf8');
  const html = utf.includes('\uFFFD') ? new TextDecoder('shift_jis').decode(raw) : utf;
  const entries = [...html.matchAll(/<tr><td><font size="7">([^<])<\/font>.*?<\/td>\s*<td>(.*?)<\/td>/gsu)];
  const index = new Map(entries.map(([,c,cell])=>[c,cell.replace(/<[^>]+>/gu,' ').match(/[ぁ-ゖァ-ヺー]+/gu)||[]]));
  assert.ok(index.size>=2100);
  const toKata = s=>s.replace(/[ぁ-ゖ]/gu,c=>String.fromCharCode(c.charCodeAt(0)+96));
  const unvoice = s=>s.normalize('NFD').replace(/[\u3099\u309a]/gu,'');
  const isOn = s=>/^[ァ-ヺ]/u.test(s);
  for (const [char,word,on,kun,tail] of paper3.onkun) {
    assert.ok(index.get(char).some(r=>isOn(r) && unvoice(toKata(on)).includes(unvoice(r))),word);
    assert.ok(index.get(char).includes(kun+tail),char+' '+kun+tail);
  }
  for (const [char,reading] of paper3.homophones.flat()) {
    assert.ok(index.get(char).includes(toKata(reading)) ||
      index.get(char).some(r=>!isOn(r)&&r.startsWith(reading)),char+' '+reading);
  }
  for (const [char,stem,suffix] of paper3.okurigana) {
    assert.ok(index.get(char).some(r=>!isOn(r)&&r.startsWith(stem)),char+' '+stem+suffix);
  }
  for (const [,wrong,correct] of paper3.correction) {
    assert.ok(index.get(wrong).some(r=>isOn(r)&&index.get(correct).includes(r)),wrong+' '+correct);
  }
  for (const [char,kana] of [...paper3.reading,...paper3.writing].filter(([word])=>word.length===1)) {
    assert.ok(index.get(char).some(r=>r===toKata(kana)||(!isOn(r)&&r.startsWith(kana))),char+' '+kana);
  }
});
