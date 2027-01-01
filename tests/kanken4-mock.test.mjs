import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {grade4MockQuestions as first,firstGrade4Previous} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper,secondGrade4Previous} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper,thirdGrade4Previous} from '../kanken4/grade4-mock-paper3.mjs';
import {grade4Questions as practice} from '../kanken4/grade4-questions.mjs';
import {normalized} from '../kanken4/grade4-validation.mjs';
import {validateGrade4Mock,mockSections} from '../kanken4/grade4-mock-format.mjs';
import {upperGradeFormats,upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';

const require = createRequire(import.meta.url);
const curriculum = require('../data/curriculum.json');
const scope = upperGradeScope('4',require('../kanken/data/upper-allocation.json'),new Set(Object.keys(curriculum.glyphs)));
const paths = {...require('../kanken4/data/kanjivg-paths.json'),...require('../kanken4/data/kanjivg-mock-paths.json')};
const sections = mockSections(upperGradeFormats['4']);
const parts = q => q.items || q.pair || [q];
const knownWords = new Set(Object.values(curriculum.glyphs).flatMap(glyph=>(glyph.words || []).map(w=>w.word)));
const allPapers = [first,secondGrade4Paper.questions,thirdGrade4Paper.questions];
const papers = process.env.GRADE4_PAPER_LIMIT ? allPapers.slice(0,Number(process.env.GRADE4_PAPER_LIMIT)) : allPapers;
for (const [index,questions] of papers.entries()) {

test('第'+(index+1)+'回は10大問・120問・200点・60分', () => {
  validateGrade4Mock(questions,sections,scope.characters,c=>curriculum.glyphs[c]?.paths || paths[c] || []);
  assert.deepEqual(sections.map(s=>[s.mockCount,s.pointsPerQuestion]),[[30,1],[15,2],[5,2],[10,2],[10,1],[10,2],[5,2],[10,2],[5,2],[20,2]]);
  assert.equal(upperGradeFormats['4'].paper.timeLimitMinutes,60);
  assert.equal(questions.flatMap(parts).length,120);
  const rows = questions.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
  const sum = marks => scoreRows(marks,{sections},false).reduce((s,row)=>s+row.points,0);
  assert.equal(sum(rows),200);
  rows[0].marks[0].status='review';
  assert.equal(sum(rows),199);
  rows[0].marks[0].manual=true;
  assert.equal(sum(rows),200);
});

test('第'+(index+1)+'回の候補と欄の組を確認し、正答が手がかりに露出しない', () => {
  const forSection = id => questions.filter(q=>q.sectionId===id);
  assert.deepEqual(forSection('homophone').map(q=>q.items.length),[3,3,3,3,3]);
  assert.ok(forSection('homophone').every(q=>new Set(q.items.map(p=>p.answer)).size===3));
  assert.ok(forSection('kanji-identification').every(q=>q.words.length===3 && q.words.every(word=>word.split('□').length===2)));
  assert.ok(forSection('homophone').every(q=>q.items.length===3 && q.items.every(p=>p.choices.length===5)));
  assert.ok(forSection('structure').every(q=>q.choices.length===5));
  assert.ok(forSection('radical-pair').every(q=>q.choices.length===4));
  const ident = forSection('kanji-identification');
  for (const q of ident) {
    assert.equal(q.choices.length,10);
    for (const candidate of q.choices.filter(letter=>letter!==q.answer)) {
      assert.ok(!q.words.every(word=>knownWords.has(word.replace('□',candidate))),q.id+' '+candidate);
    }
  }
  for (const q of forSection('homophone')) assert.equal(new Set(q.items.map(part=>part.reading)).size,1);
  const chars = forSection('relations');
  const readings = new Set(chars.map(q=>q.reading));
  assert.equal(readings.size,10);
  for (const q of chars) assert.deepEqual(new Set(q.sharedKanaBank),readings);
  assert.equal(chars.filter(q=>q.sampleGroup==='対義語').length,5);
  assert.ok(chars.every(q=>q.boxes===1 && q.sharedKanaBank.length===10 && !normalized(q.before+q.after).includes(q.answer)));
  assert.ok(forSection('okurigana').every(q=>q.boxes===1 && q.kanaTail && q.reading.endsWith(q.kanaTail)));
  assert.ok(forSection('four-kanji').every(q=>q.boxes===1 && q.slotIndices.length===1 &&
    q.idiomWord[q.slotIndices[0]]===q.answer && !normalized(q.before+q.after).includes(q.idiomWord)));
  assert.ok(forSection('correction').every(q=>q.boxes===2 && q.boxLabels.length===2 &&
    q.word.split(q.answer[0]).length===2 && !q.word.includes(q.answer[1])));
  assert.ok(forSection('sentence-writing').some(q=>q.boxes>1));
});
}

test('変更した小問の旧IDと解答条件を保持し、4級の新出字を公式例に近い割合で問う', () => {
  const archives = [firstGrade4Previous,secondGrade4Previous,thirdGrade4Previous];
  const added = new Set(scope.added);
  for (const [index,questions] of allPapers.entries()) {
    const previous = new Map(archives[index].map(question=>[question.id,question]));
    const revised = questions.filter(question=>question.id.endsWith('-r2'));
    assert.equal(previous.size,revised.length);
    for (const question of revised) {
      const legacy = previous.get(question.id.slice(0,-3));
      assert.equal(question.sectionId,legacy.sectionId);
      assert.equal(parts(question).length,parts(legacy).length);
      assert.ok(!questions.some(current=>current.id===legacy.id));
      if (question.sectionId==='reading' || question.sectionId==='okurigana') {
        assert.equal(legacy.requireHiragana,undefined);
        const {id,requireHiragana,...content} = question;
        assert.equal(requireHiragana,true);
        assert.deepEqual({...content,id:legacy.id},legacy);
      }
    }
    const newAnswers = section => questions.filter(q=>q.sectionId===section)
      .flatMap(parts).filter(part=>added.has(part.answer)).length;
    assert.equal(newAnswers('homophone'),[15,12,13][index]);
    assert.equal(newAnswers('kanji-identification'),4);
    assert.equal(questions.filter(q=>q.sectionId==='reading' && q.requireHiragana).length,30);
  }
  assert.deepEqual(secondGrade4Paper.questions.find(q=>q.target==='紫色').acceptedReadings,['ししょく']);
});

test('四字熟語・補充字、漢字識別の組と解答字を3回で重複させない', () => {
  assert.equal(new Set(papers.flat().map(q=>q.id)).size,papers.flat().length);
  const idioms = papers.flat().filter(q=>q.sectionId==='four-kanji');
  assert.equal(new Set(idioms.map(q=>q.idiomWord)).size,idioms.length);
  assert.equal(new Set(idioms.map(q=>q.answer)).size,idioms.length);
  const groups = papers.flat().filter(q=>q.sectionId==='kanji-identification');
  assert.equal(new Set(groups.map(q=>q.answer)).size,groups.length);
  const terms = groups.flatMap(q=>q.words.map(word=>word.replace('□',q.answer)));
  assert.equal(new Set(terms).size,terms.length);
});

function key(q) {
  const target = q.target || (q.type==='handwriting' && q.before ? q.answer+(q.kanaTail||'') : q.reading);
  return normalized([q.before,target,q.after,q.word,q.text].filter(Boolean).join(''));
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

test('実際に展開される5～10級・4級通常練習と設問文の同文・近似を照合', () => {
  const seen = new Map();
  const add = q => {
    for (const part of parts(q)) {
      const text=key(part);
      if (text) seen.set(text,q.id);
    }
    if (q.context) seen.set(normalized(q.context.map(piece=>typeof piece==='string' ? piece : piece.text || parts(q)[piece.slot]?.answer).join('')),q.id);
  };
  for (const grade of [5,6,7,8,9,10]) {
    const dir='../kanken'+grade+'/data/';
    const raw=require(dir+(grade===10?'kanken10-questions.json':'questions.json'));
    const whole=grade>=7 ? require(dir+'whole-practice.json') : [];
    const unit=require(dir+'unit-practice.json');
    const p=addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
    const g=expandGradePools(expandMockBank(p,curriculum),curriculum);
    const bank=expandDedicatedSections(expandFinalQuestions(expandWritingPools(g,curriculum),curriculum),curriculum);
    bank.questions.forEach(add);
  }
  practice.forEach(add);
  const overlaps=[];
  for (const q of papers.flat()) {
    for (const part of parts(q)) {
      const text=key(part);
      for (const [older,id] of seen) {
        if (text===older || near(text,older)) overlaps.push([q.id,id,text,older]);
      }
    }
    add(q);
  }
  assert.deepEqual(overlaps,[]);
});


test('第2回の作業は「仕□」に「事」を書き、旧記録の採点キーを別IDのまま保持する',()=>{
  const current=secondGrade4Paper.questions.find(q=>q.id==='k4-m2-relations-09-r2');
  const legacy=secondGrade4Previous.find(q=>q.id==='k4-m2-relations-09');
  assert.equal(current.before,'作業 ― 仕');
  assert.equal(current.after,'');
  assert.equal(current.answer,'事');
  assert.equal(current.reading,'じ');
  assert.deepEqual(current.sharedKanaBank,legacy.sharedKanaBank);
  assert.equal(legacy.before,'作業 ― 事');
  assert.equal(legacy.answer,'仕');
  assert.equal(legacy.supersededBy,current.id);
  assert(legacy.examLegacy);
  assert.match(legacy.archiveNote,/受験時のまま/);
  assert(!secondGrade4Paper.questions.some(q=>q.id===legacy.id));
});
