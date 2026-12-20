import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';
import {grade3,grade3Scope,mockSections,practiceSections} from '../kanken3/format.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {normalizeReading} from '../reading.mjs';

const root = new URL('../',import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path,root)));
const curriculum = json('data/curriculum.json');
const labels = new Set(json('assets/labels.json'));
const references = Object.assign({},...['practice-coverage-paths','practice-expansion-paths','paths'].map(name=>json('kanken3/data/kanjivg-'+name+'.json')));
const allocation = json('kanken3/data/allocation.json');
const {added,characters} = grade3Scope(Object.keys(curriculum.glyphs),json('kanken/data/upper-allocation.json')['4'],allocation);
const exam = firstGrade3Paper.questions;
const parts = question => question.items || question.pair || [question];
const han = text => text.match(/\p{Unified_Ideograph}/gu) || [];
const normalize = value => normalizeReading(value ?? '').replace(/[\p{P}\p{S}\p{Z}\s]/gu,'');
const contextKey = question => normalize(question.before)+':'+normalize(question.after)+':'+normalize(question.before ? question.target : question.word);
const word = question => question.lessonWord || question.idiomWord ||
  (question.type === 'reading-choice' ? question.target : undefined) ||
  (question.sectionId === 'sentence-writing' ? question.word || question.answer+String(question.kanaTail || '') : undefined);

test('3級は284字追加、模試は120問・200点・60分、大問ごとに1小問単位で採点', () => {
  assert.equal(added.length,284);
  assert.equal(characters.size,1623);
  assert.deepEqual(mockSections.map(({mockCount,pointsPerQuestion}) => [mockCount,pointsPerQuestion]),
    [[30,1],[15,2],[5,2],[10,2],[10,1],[10,2],[5,2],[10,2],[5,2],[20,2]]);
  assert.equal(grade3.paper.timeLimitMinutes,60);
  assert.equal(exam.flatMap(parts).length,120);
  let offset = 0;
  for (const section of mockSections) {
    const block = exam.filter(q=>q.sectionId===section.id);
    assert.equal(block.flatMap(parts).length,section.mockCount);
    assert.deepEqual(exam.slice(offset,offset+block.length),block);
    offset += block.length;
  }
  const rows = exam.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
  const score = () => scoreRows(rows,{sections:mockSections},false).reduce((total,{points})=>total+points,0);
  assert.equal(score(),200);
  for (const id of ['okurigana','four-kanji','correction','sentence-writing']) {
    const index = exam.findIndex(q=>q.sectionId===id);
    assert.equal(rows[index].marks.length,1);
    rows[index].marks[0].status = 'wrong';
    assert.equal(score(),198);
    rows[index].marks[0].status = 'correct';
  }
});

test('解答・設問の配当範囲と手書きデータを確認', () => {
  const ids = new Set();
  for (const q of [...grade3Practice,...exam]) {
    assert.match(q.id,/^k3-(?:p1|m1)-/u);
    assert.ok(!ids.has(q.id),q.id);
    ids.add(q.id);
    for (const part of parts(q)) {
      const radical = q.sectionId === 'radical-pair';
      const texts = [part.target,part.before,part.after,part.word,part.idiomWord,
        ...(radical ? [] : [part.answer,...(part.choices || [])])];
      for (const char of han(texts.join(''))) assert.ok(characters.has(char),q.id+' 配当外 '+char);
      if (part.type === 'handwriting') {
        assert.equal(part.boxes,[...part.answer].length,q.id);
        for (const char of part.answer) {
          assert.ok((curriculum.glyphs[char]?.paths || references[char])?.length,q.id+' 筆順 '+char);
          assert.ok(labels.has(char),q.id+' 認識 '+char);
        }
      }
    }
  }
});

test('模試の選択・複数欄に矛盾や解答の露出がない', () => {
  const section = id => exam.filter(q=>q.sectionId===id);
  const gradeVocabulary = new Set(Object.values(curriculum.glyphs).flatMap(glyph=>(glyph.words || []).map(entry=>entry.word)));
  const homophoneForms = [
    [['貫通','かんつう'],['勘','かん'],['換気','かんき']],
    [['硬度','こうど'],['拘束','こうそく'],['抗議文','こうぎぶん']],
    [['開催','かいさい'],['負債','ふさい'],['決裁','けっさい']],
    [['就く','つく'],['着いた','ついた'],['突いた','ついた']],
    [['捕らえる','とらえる'],['撮った','とった'],['執った','とった']],
  ];
  for (const [index,group] of section('homophone').entries()) {
    for (const [slot,part] of group.items.entries()) {
      const [word,kana] = homophoneForms[index][slot];
      assert.ok((part.before+part.answer+part.after).includes(word),group.id+' '+word);
      assert.equal(part.reading,/^[\u3040-\u309f]/u.test(word.slice(-1)) ?
        kana.slice(0,part.reading.length) : (word.startsWith(part.answer) ? kana.slice(0,part.reading.length) : kana.slice(-part.reading.length)),
        group.id+' '+word);
    }
    assert.equal(group.items.length,3);
    assert.equal(new Set(group.items.map(p=>p.reading)).size,1);
    assert.equal(new Set(group.items.map(p=>p.answer)).size,3);
    for (const item of group.items) assert.equal(item.choices.length,5);
  }
  const relations = section('relations');
  const relationKana = new Set(relations.map(q=>q.reading));
  assert.equal(relationKana.size,10);
  assert.equal(relations.filter(q=>q.sampleGroup==='対義語').length,5);
  for (const q of relations) {
    assert.deepEqual(new Set(q.sharedKanaBank),relationKana);
    assert.ok(q.groupInstruction.includes(q.sampleGroup),q.id);
  }
  for (const q of section('kanji-identification')) {
    assert.equal(q.choices.length,10);
    assert.equal(q.words.length,3);
    assert.ok(q.words.every(term=>term.includes('□') && term.split('□').length===2));
    for (const option of q.choices.filter(option=>option!==q.answer)) {
      assert.ok(!q.words.every(term=>gradeVocabulary.has(term.replace('□',option))),q.id+' '+option);
    }
  }
  for (const q of section('structure')) assert.equal(q.choices.length,5);
  for (const q of section('radical-pair')) assert.equal(q.choices.length,4);
  for (const q of [...exam,...grade3Practice]) {
    for (const p of parts(q)) {
      const prompt = normalize([p.before,p.after,p.target].join(''));
      if (p.choices) {
        assert.equal(new Set(p.choices).size,p.choices.length,q.id);
        assert.ok(p.choices.includes(p.answer),q.id);
      }
      if (p.boxes || q.sectionId === 'homophone') assert.ok(!prompt.includes(p.answer),q.id);
      if (q.examOnly) assert.ok(!p.cue && !p.givenKanji && !p.choices?.some(choice=>!choice),q.id);
    }
  }
  for (const q of section('okurigana')) assert.ok(q.boxes===1 && q.kanaTail && q.reading.endsWith(q.kanaTail));
  for (const q of section('correction')) {
    assert.deepEqual(q.boxLabels,['誤字','正字']);
    assert.equal(q.word.split(q.answer[0]).length,2,q.id);
    assert.ok(!q.word.includes(q.answer[1]),q.id);
  }
  for (const q of [...section('four-kanji'),...grade3Practice.filter(q=>q.sectionId==='four-kanji')]) {
    assert.equal(q.boxes,2,q.id);
    assert.equal(q.slotIndices.map(index=>q.idiomWord[index]).join(''),q.answer,q.id);
  }
});

test('授業用プールの字別カバーを計測でき、読みと書きを別の文で練習できる', () => {
  const rows = lessonCoverage();
  assert.equal(grade3Practice.length,180);
  assert.equal(rows.length,288);
  const newGroup = rows.filter(row=>row.newCharacter && row.readingContexts);
  assert.equal(newGroup.length,35);
  assert.ok(newGroup.every(row=>row.both && row.readingContexts>=2 && row.writingContexts>=2));
  assert.ok(newGroup.filter(row=>row.distinctReadings>=2).length>=30);
  for (const section of practiceSections.slice(0,2)) {
    const pool = grade3Practice.filter(q=>q.sectionId===section.id);
    assert.deepEqual([1,2,3,4,5].map(set=>pool.filter(q=>q.set===set).length),[16,16,16,16,16]);
    assert.ok(pool.every(q=>q.targetChar && (section.id==='reading' ? q.target : q.answer).includes(q.targetChar)));
    assert.ok(pool.every(q=>q.lessonWord.includes(q.targetChar)));
  }
});

function lessonCoverage() {
  const byChar = Map.groupBy(grade3Practice.filter(q=>q.targetChar),q=>q.targetChar);
  const newChars = new Set(added);
  return [...new Set([...added,...byChar.keys()])].map(char => {
    const pool = byChar.get(char) || [];
    const contexts = section => new Set(pool.filter(q=>q.sectionId===section).map(contextKey)).size;
    const readingContexts = contexts('reading');
    const writingContexts = contexts('sentence-writing');
    return {char,newCharacter:newChars.has(char),readingContexts,writingContexts,
      both:Boolean(readingContexts && writingContexts),distinctReadings:new Set(pool.map(q=>q.focusReading)).size};
  });
}

function near(a,b) {
  const limit = Math.floor(.22*Math.max(a.length,b.length));
  if (Math.min(a.length,b.length)<10 || Math.abs(a.length-b.length)>limit) return false;
  let previous = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const row = [i];
    for (let j=1;j<=b.length;j++) {
      row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
    }
    if (Math.min(...row)>limit) return false;
    previous=row;
  }
  return previous[b.length]<=limit;
}

test('同文・近似・同一の出題語を既公開教材と照合する', async () => {
  const lower = [];
  for (const filename of readdirSync(new URL('kanken4/',root))) {
    if (!/^grade4-(?:questions|practice-sets-\d+-\d+|mock-questions|mock-paper\d+)\.mjs$/u.test(filename)) continue;
    for (const exported of Object.values(await import(new URL('kanken4/'+filename,root)))) {
      lower.push(...(exported.questions || exported));
    }
  }
  for (let grade=5; grade<=10; grade++) {
    const folder = `kanken${grade}/data/`;
    const raw = json(folder+(grade===10 ? 'kanken10-questions.json' : 'questions.json'));
    const whole = grade>=7 ? json(folder+'whole-practice.json') : [];
    const unit = json(folder+'unit-practice.json');
    const original = addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    const mock = expandMockBank(original,curriculum);
    const pool = expandWritingPools(expandGradePools(mock,curriculum),curriculum);
    const bank = expandDedicatedSections(expandFinalQuestions(pool,curriculum),curriculum);
    lower.push(...bank.questions);
  }
  const lowerParts = lower.flatMap(parts);
  const masked = q => normalize(q.before)+'□'+normalize(q.after);
  const lowerContexts = new Set(lowerParts.filter(q=>q.before || q.after).map(masked));
  const compared = new Map(lowerParts.filter(q=>q.before || q.after || q.sectionId==='correction').map(q=>[
    q.before || q.after ? masked(q) : normalize(q.word),q.id,
  ]));
  const byLength = Map.groupBy(compared.keys(),text=>text.length);
  const close=[];
  const lowerWords = new Set(lowerParts.map(word).filter(value=>value?.length>1));
  const contexts = new Set();
  const terms = new Set();
  for (const q of [...grade3Practice,...exam].flatMap(parts)) {
    const context = contextKey(q);
    if (q.before || q.after) assert.ok(!lowerContexts.has(masked(q)),q.id+' 既存の文');
    assert.ok(!contexts.has(context),q.id+' 同文');
    contexts.add(context);
    if (q.before || q.after || q.sectionId==='correction') {
      const text=q.before || q.after ? masked(q) : normalize(q.word);
      for (let len=Math.ceil(.78*text.length);len<=Math.floor(text.length/.78);len++) {
        for (const previous of byLength.get(len) || []) {
          if (text===previous || near(text,previous)) close.push([q.id,compared.get(previous),text,previous]);
        }
      }
      compared.set(text,q.id);
      if (!byLength.has(text.length)) byLength.set(text.length,[]);
      byLength.get(text.length).push(text);
    }
    const term = word(q);
    if (term?.length>1) {
      assert.ok(!terms.has(term) && !lowerWords.has(term),q.id+' '+term);
      terms.add(term);
    }
  }
  assert.deepEqual(close,[]);
});

if (process.env.GRADE3_COVERAGE) {
  console.log('字,3級新出,読みの文脈,書きの文脈,両形式,異なる読み');
  for (const row of lessonCoverage()) console.log(Object.values(row).join(','));
}
