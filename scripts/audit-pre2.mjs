import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gradePre2Scope,mockSections,practiceSections} from '../kanken-pre2/format.mjs';
import {practiceItems} from '../kanken-pre2/practice.mjs';
import {papers} from '../kanken-pre2/papers.mjs';
import {context,exact,han,near,parts} from '../tests/kanken3-paper-audit.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {grade3PracticeCoverage} from '../kanken3/practice-coverage.mjs';
import {grade3PracticeExpansion} from '../kanken3/practice-expansion.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';

const json = path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const curriculum = json('data/curriculum.json');
const elementary = Object.keys(curriculum.glyphs);
const grade4 = json('kanken/data/upper-allocation.json')['4'];
const grade3 = json('kanken3/data/allocation.json');
const allocation = json('kanken-pre2/data/allocation.json');
const {added,prior,characters} = gradePre2Scope(elementary,grade4,grade3,allocation);
const newCharacters = new Set(added);
const references = json('kanken-pre2/data/paths.json');
const recognizerLabels = json('assets/labels.json');
const recognized = new Set(Array.isArray(recognizerLabels) ? recognizerLabels : Object.values(recognizerLabels));
const source = process.argv[2];
if (source) {
  // The first page is an index. Use the standalone grid characters in each grade's pages.
  const extract = (first,last) => {
    const text = execFileSync('pdftotext',['-f',first,'-l',last,'-layout',source,'-'],{encoding:'utf8'});
    return new Set(text.split(/\r?\n/u).flatMap(line=>
      line.match(/(?:^| )([\u4e00-\u9fff])(?= |$)/gu)?.map(char=>char.trim()) || []));
  };
  for (const [pages,expected] of [[[2,7],elementary],[[8,9],grade4],[[10,11],grade3],[[12,13],added]]) {
    assert.deepEqual(extract(...pages),new Set(expected),'級別漢字表 '+pages.join('–')+'ページ');
  }
}

// A supplied official PDF also checks the annotated readings against the table's 音訓 column.
const joyo = process.argv[3];
const officialReadings = new Map();
if (joyo) {
  const text = execFileSync('pdftotext',['-layout',joyo,'-'],{encoding:'utf8'});
  let readings;
  for (const line of text.split(/\r?\n/u)) {
    const start = /^ {8,28}([\u4e00-\u9fff])(?:（[^）]+）)?\s+([ぁ-ゖァ-ヺ]+)(?: {2,}|$)/u.exec(line);
    if (start) {
      if (!officialReadings.has(start[1])) officialReadings.set(start[1],new Set());
      readings = officialReadings.get(start[1]);
      readings.add(start[2]);
      continue;
    }
    const continued = /^ {26,34}([ぁ-ゖァ-ヺ]+)(?: {2,}|$)/u.exec(line);
    if (continued && readings) readings.add(continued[1]);
  }
  assert(officialReadings.size>2100,'常用漢字表の音訓欄を取得できません。');
}

assert.equal(practiceItems.filter(q=>q.sectionId==='radical-pair').length,18);
const extensionWriting = practiceItems.filter(q=>q.sectionId==='sentence-writing' && q.id.includes('-extension-'));
for (const [answer,reading,tail] of [['薄','うす','く'],['戒','いまし','める'],['偽','いつわ','って'],['挟','はさ','んで']]) {
  const q = extensionWriting.find(q=>q.answer===answer);
  assert.equal(q?.reading,reading,answer+' 書き取りの対象部分');
  assert(q.after.startsWith(tail),answer+' 表示される送り仮名');
}
const foodReading = practiceItems.find(q=>q.sectionId==='reading' && q.target==='堪能');
assert.equal(foodReading?.answer,'たんのう');
assert(!foodReading.acceptedReadings?.includes('かんのう'));

const ids = new Set();
const allContexts = [];
const writingChars = new Set();
const sectionStats = {};
const getParts = q=>q.items || [q];
function verifyPool(label,questions,sections) {
  for (const q of questions) {
    assert.match(q.id,/^kp2-/u);
    assert.equal(q.gradeId,'pre2');
    assert(!ids.has(q.id),q.id);
    ids.add(q.id);
    assert(sections.some(section=>section.id===q.sectionId),q.id);
    assert.equal(Boolean(q.practiceOnly),label==='practice');
    assert.equal(Boolean(q.examOnly),label!=='practice');
    if (q.practiceOnly) assert(Number.isInteger(q.set) && q.set>0,q.id);
    if (q.sectionId==='homophone') {
      assert.equal(q.items.length,2,q.id);
      assert.equal(new Set(q.items.map(item=>item.reading)).size,1,q.id+' 二つの語の読み');
      assert.equal(new Set(q.items.map(item=>item.answer)).size,2,q.id+' 二つの答え字');
    }
    if (q.sectionId==='okurigana') {
      assert(q.requireWholeAnswer && q.requireHiragana,q.id);
      assert(q.reading.endsWith(q.kanaTail),q.id+' 下線と送り仮名');
      if (q.answer==='挟' && q.kanaTail==='まる') assert.equal(q.reading,'はさまる',q.id);
    }
    if (q.sectionId==='four-kanji') {
      assert(q.explanation && !q.explanation.endsWith('undefined'),q.id+' 四字熟語の解説');
      if (q.subtype==='meaning') assert(!q.choices.includes(q.idiomWord),q.id+' 補充欄の答え字');
    }
    for (const [i,p] of getParts(q).entries()) {
      assert.equal(typeof p.answer,'string',q.id);
      assert(p.answer.trim(),q.id);
      assert(p.target || p.word || p.before || p.after,q.id);
      if (p.type==='reading-choice') assert.match(p.answer,/^[ぁ-ゖ]+$/u,q.id);
      if (p.choices) {
        assert.equal(new Set(p.choices).size,p.choices.length,q.id);
        assert(p.choices.includes(p.answer),q.id);
      }
      if (p.type==='handwriting') {
        assert.equal(p.boxes,[...p.answer].length,q.id);
        const visible = (p.before || '')+(p.after || '');
        assert(!visible.includes(p.answer),q.id+' 答えが設問に表示される');
        if (q.sectionId==='correction') {
          assert.equal(p.word.split(p.answer[0]).length,2,q.id+' 誤字の位置');
          assert(!p.word.includes(p.answer[1]),q.id+' 正字が文中に現れる');
        }
        for (const c of p.answer) {
          assert(characters.has(c),q.id+' 書き取り字 '+c);
          assert((curriculum.glyphs[c]?.paths || references[c])?.length,q.id+' 筆順 '+c);
          writingChars.add(c);
        }
      }
      if (p.targetChar) assert(characters.has(p.targetChar),q.id);
      const displayed = [p.target,p.word,p.idiomWord,p.before,p.after].filter(Boolean).join('');
      for (const c of han(displayed)) assert(characters.has(c),q.id+' 表示字 '+c);
      if (p.before || p.after || q.sectionId==='correction') {
        if (['relations','four-kanji'].includes(q.sectionId)) continue;
        const content = q.sectionId==='correction' ? p.word.replace(p.answer[0],p.answer[1]) :
          p.before+(p.type==='reading-choice' ? p.target : p.answer+(p.kanaTail || ''))+p.after;
        allContexts.push({id:q.id+'/'+(i+1),context:exact(content),text:content});
      }
    }
  }
  sectionStats[label] = Object.fromEntries(sections.map(s=>{
    const qs = questions.filter(q=>q.sectionId===s.id);
    const targets = new Set(qs.flatMap(q=>getParts(q).flatMap(p=>{
      if (q.sectionId==='correction') return [p.answer[1]];
      if (q.sectionId==='four-kanji' && p.subtype==='meaning') return han(p.idiomWord);
      if (p.type==='handwriting') return han(p.answer);
      return p.targetChar ? [p.targetChar] : han(p.target || p.word || '');
    })));
    return [s.id,{items:qs.flatMap(getParts).length,targets:[...targets].sort().join(''),
      new:[...targets].filter(c=>newCharacters.has(c)).length,
      prior:[...targets].filter(c=>prior.has(c)).length}];
  }));
}

verifyPool('practice',practiceItems,practiceSections);
const expansion = practiceItems.filter(q=>q.id.includes('-context3-'));
assert.equal(expansion.length,132);
for (const form of ['reading','sentence-writing']) {
  const questions = expansion.filter(q=>q.sectionId===form);
  assert.equal(questions.length,66);
  assert.equal(new Set(questions.map(q=>q.targetChar)).size,66);
}
for (const q of expansion) {
  assert(newCharacters.has(q.targetChar),q.id);
  assert(!q.before.includes(q.targetChar) && !q.after.includes(q.targetChar),q.id+' 主対象字の露出');
  assert(!practiceItems.some(other=>other.lessonWord===q.lessonWord && !other.id.includes('-context3-')),q.id+' 既出語');
}
for (const paper of papers) {
  verifyPool(paper.id,paper.questions,mockSections);
  const rows = paper.questions.map(q=>({sectionId:q.sectionId,marks:getParts(q).map(()=>({status:'correct'}))}));
  const scores = scoreRows(rows,{sections:mockSections});
  assert.deepEqual(scores.map(s=>s.points),[30,10,20,30,20,20,10,10,50]);
  assert.equal(rows.reduce((sum,row)=>sum+row.marks.length,0),120);
  assert.equal(scores.reduce((sum,section)=>sum+section.possible,0),200);
  const idioms = paper.questions.filter(q=>q.sectionId==='four-kanji');
  assert.equal(idioms.filter(q=>q.subtype==='completion' && q.boxes===1).length,10);
  assert.equal(idioms.filter(q=>q.subtype==='meaning' && q.choices.length===10).length,5);
  assert.equal(new Set(idioms[0].kanaBank).size,10);
  const masks = idioms.slice(0,10).map(q=>q.before+'□'+q.after);
  assert.equal(new Set(masks).size,10);
  for (const q of idioms.slice(10)) assert.deepEqual(q.choices,masks,q.id+' 意味選択の候補');
  const onkun = paper.questions.filter(q=>q.sectionId==='onkun');
  assert.equal(onkun.length,5);
  assert.equal(new Set(onkun.map(q=>q.targetChar)).size,5);
  for (const q of onkun) {
    assert.equal(q.items.length,2);
    assert(q.items.every(p=>p.target.includes(q.targetChar)),q.id);
  }
  assert.equal(new Set(paper.questions.find(q=>q.sectionId==='relations').sharedKanaBank).size,10);
}
const formCoverage = (form)=>{
  const matched = practiceItems.filter(q=>q.sectionId===form && q.targetChar);
  const chars = added.map(char=>{
    const qs = matched.filter(q=>q.targetChar===char);
    const contexts = new Set(qs.map(q=>exact(q.before+'□'+q.after)));
    const sounds = new Set(qs.map(q=>q.focusReading).filter(s=>s && !s.includes(':')).map(focus=>{
      if (!joyo) return exact(focus);
      const options = [...(officialReadings.get(char) || [])].filter(reading=>reading.startsWith(focus));
      const label = options.includes(focus) ? focus : options.length===1 ? options[0] : undefined;
      assert(label,char+' '+focus+' は音訓欄に一意に対応しません。'+options.join('・'));
      return label;
    }));
    return {char,contexts:contexts.size,sounds:sounds.size};
  });
  const one = chars.filter(row=>row.contexts>=1).length;
  assert.equal(one,328,form+'の新出漢字に未出題字があります。');
  return {one,two:chars.filter(row=>row.contexts>=2).length,
    representativeOne:chars.filter(row=>row.sounds>=1).length,
    representativeTwo:chars.filter(row=>row.sounds>=2).length,
    needsSecond:chars.filter(row=>row.contexts<2).map(row=>row.char).join('')};
};

const duplicates = [];
const nearPairs = [];
for (const [i,a] of allContexts.entries()) {
  for (let j=0;j<i;j++) {
    const b = allContexts[j];
    if (a.context===b.context) duplicates.push([a,b]);
    else if (near(a.context,b.context)) nearPairs.push([a,b]);
  }
}
assert.equal(duplicates.length,0,JSON.stringify(duplicates));
const grade3Contexts = [...grade3Practice,...grade3PracticeExpansion,...grade3PracticeCoverage,
  ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(paper=>paper.questions)
].flatMap(parts).map(q=>({id:q.id,context:context(q)})).filter(row=>row.context.length>=12);
const grade3Near = [];
for (const a of allContexts.filter(row=>row.context.length>=12)) {
  for (const b of grade3Contexts) if (a.context===b.context || near(a.context,b.context)) grade3Near.push([a,b]);
}
console.log(JSON.stringify({
  officialAllocationChecked:Boolean(source),officialSoundLabelsChecked:Boolean(joyo),scope:characters.size,new:newCharacters.size,
  practice:practiceItems.flatMap(getParts).length,papers:papers.length,sectionStats,
  coverage:{reading:formCoverage('reading'),writing:formCoverage('sentence-writing')},
  missingRecognitionLabels:[...writingChars].filter(c=>!recognized.has(c)).sort().join(''),
  duplicateContexts:duplicates.length,nearPairs,grade3Near,
},null,2));
