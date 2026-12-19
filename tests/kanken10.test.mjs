import {createStorage} from '../kanken/shared/kanken-storage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mockQuestions,scoreRows,secondsLeft} from '../kanken/shared/kanken-runner.mjs';
import {questionsThrough,unitsFor} from '../kanken/shared/unit-filter.mjs';
import {planVerticalKana,decodeVerticalKana} from '../kanken/shared/modules/vertical-kana.mjs';
const json = relative => JSON.parse(readFileSync(new URL(relative,import.meta.url),'utf8'));
const bank = json('../kanken10/data/kanken10-questions.json');
const curriculum = json('../data/curriculum.json');
const chars = Object.keys(curriculum.glyphs).filter(c => curriculum.glyphs[c].grade === 1);
const scope = new Set(chars);
const sections = new Map(bank.sections.map(section => [section.id,section]));
const keys = ['before','after','target','word','cue','readingBefore','readingAfter','explanation','answer','reading','char'];

test('全7大問、81問、150点、40分、合格目安120点',() => {
  assert.equal(bank.sections.length,7);
  assert.equal(bank.sections.reduce((sum,s) => sum + s.mockCount * s.parts,0),81);
  assert.equal(bank.sections.reduce((sum,s) => sum + s.mockCount * s.parts * s.pointsPerQuestion,0),150);
  assert.equal(bank.maxScore,150);
  assert.equal(bank.timeLimitMinutes,40);
  assert.equal(bank.passScore,120);
});

test('必須項目、選択肢、配当80字、問題バンク数と筆順データ',() => {
  assert.equal(chars.length,80);
  assert.equal(new Set(bank.questions.map(q => q.id)).size,bank.questions.length);
  const coverage = bank.sections.map(() => new Set());
  const numbers = bank.sections.map(() => 0);
  for (const q of bank.questions) {
    const s = sections.get(q.sectionId);
    assert.ok(s && q.grade === 1 && (q.examOnly || s.module === q.type && q.subtype) && q.targetChars.length,q.id);
    numbers[s.sectionNo - 1]++;
    for (const char of q.targetChars) assert.ok(scope.has(char),q.id + ' ' + char);
    const parts = q.items || q.pair || [q];
    assert.ok(q.examOnly ? s.examSizes.includes(parts.length) : parts.length === s.parts);
    for (const part of parts) {
      for (const key of keys) {
        if (typeof part[key] !== 'string') continue;
        for (const char of part[key].match(/\p{Unified_Ideograph}/gu) || []) {
          assert.ok(scope.has(char) && q.targetChars.includes(char),q.id + ' ' + key + ' ' + char);
        }
      }
      if (part.choices) {
        assert.equal(part.choices.length,part.subtype === 'kana-spelling-2choice' ? 2 : 4,q.id);
        assert.equal(new Set(part.choices).size,part.choices.length,q.id);
        assert.ok(part.choices.includes(part.answer),q.id);
        assert.ok(part.choices.every(c => /^[ぁ-ゖー]+$/.test(c)),q.id);
      }
      if (q.subtype === 'one-kana-fill') assert.ok(part.choices.every(c => [...c].length === 1),q.id);
    }
    if (q.type === 'stroke-order') {
      assert.equal(q.totalStrokes,curriculum.glyphs[q.char].paths.length);
      assert.ok(q.answer >= 1 && q.answer <= q.totalStrokes);
      assert.equal(q.answer,q.highlightStroke ?? q.totalStrokes);
      coverage[1].add(q.char);
    }
    if (q.subtype === 'sentence-reading') coverage[0].add(q.target);
    if (q.type === 'handwriting') {
      assert.equal(q.boxes,[...q.answer].length);
      coverage[s.sectionNo - 1].add(q.answer);
    }
  }
  assert.deepEqual([coverage[0].size,coverage[1].size,coverage[6].size],[80,80,80]);
  for (const [i,min] of [60,80,16,25,30,40,60].entries()) assert.ok(numbers[i] >= min);
});

test('模試を繰り返し生成しても配点と書き取りの重複条件を満たす',() => {
  const signatures = new Set();
  for (let n = 0; n < 150; n++) {
    const sample = mockQuestions(bank);
    signatures.add(sample.map(q => q.id).join());
    const write = sample.flatMap(q => q.items || [q]).filter(q => q.type === 'handwriting');
    assert.equal(new Set(write.map(q => q.answer)).size,30);
    assert.equal(new Set(sample.filter(q => q.type === 'stroke-order').map(q => q.char)).size,12);
    const rows = sample.map(q => ({sectionId:q.sectionId,marks:(q.items || q.pair || [q]).map(() => ({status:'correct'}))}));
    assert.equal(rows.flatMap(row => row.marks).length,81);
    assert.equal(scoreRows(rows,bank).reduce((sum,row) => sum + row.points,0),150);
  }
  assert.equal(signatures.size,150);
});

test('かな交じりの穴埋めは画面に出ている漢字の読みを問う',() => {
  const expected = new Map([
    ['火よう日','□ようび'],['山みち','□まみち'],['花びら','は□びら'],
    ['見つける','□つける'],['木かげ','□かげ'],['雨ぐつ','あ□ぐつ']
  ]);
  const fills = bank.questions.filter(q => q.subtype === 'one-kana-fill');
  for (const [word,pattern] of expected) {
    const q = fills.find(q => q.word === word);
    assert.equal(q.readingBefore + '□' + q.readingAfter,pattern,word);
  }
});

test('縦の分割は筆順の入力順より上から下の位置を優先し、濁点を含む文字をまとめられる',() => {
  const lower = [{x:24,y:137},{x:73,y:188}];
  const upper = [{x:21,y:28},{x:73,y:75}];
  const mark = [{x:74,y:18},{x:85,y:29}];
  const plan = planVerticalKana([lower,upper,mark]);
  const predictions = plan.segments.map(({strokes}) => {
    if (strokes.length === 2 && strokes.includes(upper) && strokes.includes(mark)) return [{char:'が',confidence:.99}];
    if (strokes.length === 1 && strokes[0] === lower) return [{char:'く',confidence:.99}];
    return [{char:'し',confidence:.02}];
  });
  assert.equal(decodeVerticalKana(plan,predictions)[0],'がく');
});

test('単元フィルターは対象字と周囲の漢字をすべて照合する',() => {
  const units = unitsFor(curriculum,1);
  const first = new Set(units[0].newCharacters.map(c => c.text));
  const filtered = questionsThrough(bank.questions,curriculum,1,units[0].id);
  assert.ok(filtered.length > 0 && filtered.length < bank.questions.length);
  assert.ok(filtered.every(q => q.targetChars.every(c => first.has(c))));
  assert.equal(questionsThrough(bank.questions,curriculum,1,units.at(-1).id).length,bank.questions.length);
});

test('△は模試で仮得点、確認切替・読みペアは個別採点',() => {
  const mark = {status:'review'};
  const rows = [{sectionId:bank.sections[2].id,marks:[{status:'correct'},{status:'wrong'}]},
    {sectionId:bank.sections[5].id,marks:[mark]}];
  assert.equal(scoreRows(rows,bank,true)[2].points,2);
  assert.equal(scoreRows(rows,bank,true)[5].points,2);
  assert.equal(scoreRows(rows,bank,false)[5].points,0);
  mark.manual = false;
  assert.equal(scoreRows(rows,bank,true)[5].points,0);
  assert.equal(secondsLeft({deadline:5000},6000),0);
  assert.equal(secondsLeft({deadline:null,remaining:61000},7000),61);
});


test('修正した二択は見えている仮名をそのまま比べる問題にしない',() => {
  const corrected = bank.questions.filter(q => q.reviewRevision === 2);
  assert.deepEqual(corrected.map(q=>[q.word,q.answer]),[
    ['大雨','おおあめ'],['正月','しょうがつ'],['小学校','しょうがっこう'],['一年中','いちねんじゅう']
  ]);
  assert.ok(corrected.every(q => /^\p{Unified_Ideograph}+$/u.test(q.word)));
  assert.ok(!bank.questions.some(q=>q.word==='ちゅう文'));
});

test('10級は要確認や認識失敗を苦手に追加せず、本当の誤答だけを数える',() => {
  const data = new Map();
  const old = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key) ?? null,setItem:(key,value)=>data.set(key,value)
  }});
  try {
    const {state,finish} = createStorage(10,()=>assert.fail('local storage'));
    const finishWith = status=>finish({rows:[{id:'sample',sectionId:'writing',marks:[{status}]}]});
    finishWith('review'); finishWith('unavailable');
    assert.equal(state.weak.sample,undefined);
    finishWith('wrong'); assert.equal(state.weak.sample,1);
    finishWith('review'); assert.equal(state.weak.sample,1);
    finishWith('correct'); assert.equal(state.weak.sample,0);
  } finally {
    if (old) Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  }
});
