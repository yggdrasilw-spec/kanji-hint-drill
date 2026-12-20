import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {grade3,grade3Scope,mockSections} from '../kanken3/format.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {grade3PracticeExpansion} from '../kanken3/practice-expansion.mjs';
import {around,context,exact,han,near,parts,vocabulary} from './kanken3-paper-audit.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const elementary = read('data/curriculum.json').glyphs;
const firstPaths = read('kanken3/data/kanjivg-paths.json');
const previousPaths = read('kanken3/data/kanjivg-paper2-paths.json');
const thirdPaths = read('kanken3/data/kanjivg-paper3-paths.json');
const labels = new Set(read('assets/labels.json'));
const {added,characters} = grade3Scope(Object.keys(elementary),read('kanken/data/upper-allocation.json')['4'],
  read('kanken3/data/allocation.json'));
const newKanji = new Set(added);
const third = thirdGrade3Paper.questions;
const first = firstGrade3Paper.questions;
const known = new Set(Object.values(elementary).flatMap(glyph=>(glyph.words || []).map(word=>word.word)));

test('第3回は第1回と同じ120小問・200点・60分で、IDは独立', () => {
  assert.equal(grade3.paper.timeLimitMinutes,60);
  assert.equal(thirdGrade3Paper.id,'k3-paper-3');
  assert.equal(third.flatMap(parts).length,120);
  assert.deepEqual(mockSections.map(section=>section.mockCount),[30,15,5,10,10,10,5,10,5,20]);
  const ids = new Set([...first,...secondGrade3Paper.questions,...grade3Practice,...grade3PracticeExpansion].map(q=>q.id));
  for (const item of third) {
    assert.match(item.id,/^k3-m3-/u);
    assert.ok(!ids.has(item.id),item.id);
    ids.add(item.id);
  }
  let offset = 0;
  for (const section of mockSections) {
    const questions = third.filter(q=>q.sectionId===section.id);
    assert.deepEqual(third.slice(offset,offset+questions.length),questions);
    assert.equal(questions.flatMap(parts).length,section.mockCount);
    offset += questions.length;
  }
  const rows = third.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
  const scores = scoreRows(rows,{sections:mockSections});
  assert.deepEqual(scores.map(row=>row.points),[30,30,10,20,10,20,10,20,10,40]);
  assert.equal(scores.reduce((n,row)=>n+row.points,0),200);
});

test('配当・筆順・漢字の新出バランスを検査する', () => {
  const extra = new Set();
  const invalid = [];
  for (const q of third.flatMap(parts)) {
    const radical = q.sectionId==='radical-pair';
    const text = [q.before,q.after,q.word,q.target,q.idiomWord,...(q.words || []),
      ...(radical ? [] : [q.answer,...(q.choices || [])])].join('');
    const outside = han(text).filter(char=>!characters.has(char));
    if (outside.length) invalid.push([q.id,[...new Set(outside)].join(''),text]);
    if (q.type!=='handwriting') continue;
    assert.equal(q.boxes,[...q.answer].length,q.id);
    for (const char of q.answer) {
      if (!labels.has(char)) invalid.push([q.id,'recognizer',char]);
      if (!(elementary[char]?.paths || firstPaths[char] || previousPaths[char] || thirdPaths[char])?.length) invalid.push([q.id,'missing path',char]);
      if (!elementary[char]?.paths && !firstPaths[char] && !previousPaths[char]) extra.add(char);
    }
  }
  assert.deepEqual(invalid,[]);
  assert.deepEqual(new Set(Object.keys(thirdPaths)),extra);
  if (process.env.GRADE3_PAPER3_REPORT) {
    console.log('PAPER_COVERAGE '+JSON.stringify([first,secondGrade3Paper.questions,third].map(paper=>{
      const counts = {};
      const bodyCharacters = new Set();
      const answerCharacters = new Set();
      const unionCharacters = new Set();
      for (const q of paper.flatMap(parts)) {
        const body = [q.before,q.after,q.target,...(q.words || []),
          ...(['structure','radical-pair','correction'].includes(q.sectionId) ? [q.word] : [])].join('');
        const answer = ['structure','radical-pair'].includes(q.sectionId) ? '' :
          q.sectionId==='correction' ? q.answer[1] : q.answer;
        const bodyHits = han(body).filter(char=>newKanji.has(char));
        const answerHits = han(answer).filter(char=>newKanji.has(char));
        const row = counts[q.sectionId] ||= {items:0,body:0,answer:0};
        row.items++;
        row.body += Number(bodyHits.length>0);
        row.answer += Number(answerHits.length>0);
        for (const char of bodyHits) bodyCharacters.add(char);
        for (const char of answerHits) answerCharacters.add(char);
      }
      for (const char of [...bodyCharacters,...answerCharacters]) unionCharacters.add(char);
      return {sections:counts,distinctBody:bodyCharacters.size,distinctAnswer:answerCharacters.size,
        distinctCombined:unionCharacters.size};
    })));
  }
});

test('模試間・練習・第3回内の語句、正規化した文、近似文の重複を検査する', async () => {
  const reference = process.env.GRADE3_PAPER3_REFERENCE;
  const baseline = reference ? await import(pathToFileURL(resolve(reference))) : {firstGrade3Paper,grade3Practice};
  assert.deepEqual(firstGrade3Paper,baseline.firstGrade3Paper);
  assert.deepEqual(grade3Practice,baseline.grade3Practice);
  if (reference) {
    const directory = new URL('.',pathToFileURL(resolve(reference)));
    assert.deepEqual(secondGrade3Paper,(await import(new URL('paper2.mjs',directory))).secondGrade3Paper);
    assert.deepEqual(grade3PracticeExpansion,(await import(new URL('practice-expansion.mjs',directory))).grade3PracticeExpansion);
  }
  const previous = [...baseline.firstGrade3Paper.questions,...secondGrade3Paper.questions,...baseline.grade3Practice,...grade3PracticeExpansion].flatMap(parts);
  const stems = previous.map(q=>({id:q.id,text:context(q)})).filter(row=>row.text);
  const terms = new Map();
  for (const q of previous) {
    for (const word of vocabulary(q).filter(word=>han(word || '').length>=2)) terms.set(han(word).join(''),q.id);
  }
  const issues = [];
  for (const q of third.flatMap(parts)) {
    const stem = context(q);
    if (stem) {
      for (const older of stems) if (stem===older.text || near(stem,older.text)) issues.push([q.id,older.id,stem]);
      stems.push({id:q.id,text:stem});
    }
    for (const word of vocabulary(q).filter(word=>han(word || '').length>=2)) {
      const key = han(word).join('');
      if (terms.has(key)) issues.push([q.id,terms.get(key),word]);
      terms.set(han(word).join(''),q.id);
    }
  }
  assert.deepEqual(issues,[]);
});

test('選択肢の別解候補と複数欄、画面に露出する正答を検査する', () => {
  const all = third.flatMap(parts);
  const referenceWords = new Set([...known,...[...first,...secondGrade3Paper.questions,...grade3Practice,...grade3PracticeExpansion,...third].flatMap(parts).flatMap(vocabulary)]);
  const relations = all.filter(q=>q.sectionId==='relations');
  assert.equal(relations.filter(q=>q.sampleGroup==='対義語').length,5);
  const readingBank = new Set(relations.map(q=>q.reading));
  assert.equal(readingBank.size,10);
  assert.ok(relations.every(q=>q.sharedKanaBank.length===10 && q.sharedKanaBank.every(reading=>readingBank.has(reading))));
  for (const group of third.filter(q=>q.sectionId==='homophone')) {
    assert.equal(group.items.length,3);
    assert.equal(new Set(group.items.map(part=>part.answer)).size,3);
    assert.equal(new Set(group.items.map(part=>part.reading)).size,1);
  }
  for (const q of all) {
    assert.ok(!q.cue && !q.givenKanji,q.id);
    const screen = exact([q.before,q.after,q.target].join(''));
    if (q.type==='handwriting' || q.sectionId==='homophone') assert.ok(!screen.includes(q.answer),q.id);
    if (q.choices) {
      const sizes = {homophone:5,'kanji-identification':10,structure:5,'radical-pair':4};
      assert.equal(q.choices.length,sizes[q.sectionId]);
      assert.equal(new Set(q.choices).size,q.choices.length);
      assert.ok(q.choices.includes(q.answer),q.id);
    }
    if (q.sectionId==='kanji-identification') {
      assert.equal(q.words.length,3);
      assert.ok(q.words.every(pattern=>pattern.split('□').length===2),q.id);
      for (const option of q.choices.filter(c=>c!==q.answer)) {
        assert.ok(!q.words.every(pattern=>referenceWords.has(pattern.replace('□',option))),q.id+' 別解候補 '+option);
      }
    }
    if (q.sectionId==='homophone') {
      const competing = q.choices.filter(c=>c!==q.answer)
        .map(c=>around(q.before,c,q.after)).filter(word=>han(word).length>=2 && referenceWords.has(word));
      assert.deepEqual(competing,[],q.id+' 同音別解候補');
    }
    if (q.sectionId==='correction') {
      assert.deepEqual(q.boxLabels,['誤字','正字']);
      assert.equal(q.word.split(q.answer[0]).length,2,q.id);
      assert.ok(!q.word.includes(q.answer[1]),q.id);
    }
    if (q.sectionId==='four-kanji') {
      assert.equal(q.boxes,2,q.id);
      assert.equal(q.slotIndices.map(i=>q.idiomWord[i]).join(''),q.answer,q.id);
    }
    if (q.sectionId==='okurigana') {
      assert.ok(q.requireWholeAnswer && q.requireHiragana && q.boxes===1 && q.kanaTail,q.id);
    }
  }
  for (const q of all.filter(part=>part.examOnly && part.type==='handwriting' && han(part.answer).length>=2 && !part.boxLabels)) {
    const other = all.filter(part=>part.id!==q.id && [part.before,part.after,part.target,
      ...(['structure','radical-pair','correction'].includes(part.sectionId) ? [part.word] : [])]
      .some(text=>text?.includes(q.answer)));
    assert.deepEqual(other.map(part=>part.id),[],q.id+' 別の設問で解答が露出 '+q.answer);
  }
});
