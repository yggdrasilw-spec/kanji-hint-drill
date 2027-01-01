import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {upperGradeFormats,upperGradeScope} from '../kanken/upper-grade-formats.mjs';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {grade4PracticeExamDepth,grade4PracticeBatches} from '../kanken4/grade4-practice-exam-depth.mjs';
import {practiceSets4To6} from '../kanken4/grade4-practice-sets-4-6.mjs';
import {practiceSets7To10} from '../kanken4/grade4-practice-sets-7-10.mjs';
import {grade4MockQuestions} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper} from '../kanken4/grade4-mock-paper3.mjs';
import {questionFingerprints,exposureIndex} from '../kanken/shared/kanken-unseen.mjs';
import {han,normalized,validateGrade4Questions} from '../kanken4/grade4-validation.mjs';
import {assessGrade4Writing} from '../kanken4/grade4-writing.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const curriculum = read('data/curriculum.json');
const allocation = read('kanken/data/upper-allocation.json');
const references = Object.assign({},...['paths','practice-expansion','practice-batch2','practice-batch3','practice-coverage'].map(name=>read('kanken4/data/kanjivg-'+name+'.json')));
const elementary = new Set(Object.keys(curriculum.glyphs));
const grade4 = upperGradeScope('4',allocation,elementary);

test('配当の実集合を区別し、4級の全字が既存モデルのラベルにある', () => {
  const labels = read('assets/labels.json');
  const known = new Set(labels);
  assert.equal(known.size,6507);
  assert.equal(labels.length,known.size);
  assert.equal(elementary.size,1026);
  assert.equal(grade4.added.length,313);
  assert.equal(grade4.characters.size,1339);
  assert.deepEqual([...grade4.characters].filter(char => !known.has(char)),[]);
  assert.deepEqual(Object.keys(allocation),['4']);
  for (const grade of Object.values(upperGradeFormats)) {
    assert.equal(grade.paper.timeLimitMinutes,60);
    assert.equal(grade.paper.sections.reduce((total,s) => total+s.count*s.points+(s.meaning?.count*s.meaning?.points || 0),0),200);
  }
  assert.deepEqual(Object.values(upperGradeFormats).map(grade => grade.paper.sections.find(s => s.id === 'four-kanji').slots),[1]);
});

test('範囲と選択肢を確認し、読み・書き取りには互いに重ならない10問セットが三つある', () => {
  const paths = char => curriculum.glyphs[char]?.paths || references[char] || [];
  validateGrade4Questions(grade4Questions,grade4.characters,paths);
  const readWrite = grade4Questions.filter(q => ['reading','sentence-writing'].includes(q.sectionId));
  assert.equal(readWrite.length,60);
  for (const section of ['reading','sentence-writing']) {
    for (const set of [1,2,3]) {
      const rows = readWrite.filter(q => q.sectionId===section && q.set===set);
      assert.equal(rows.length,10);
      const newTargets = rows.filter(q => han(q.target || q.answer).some(char => !elementary.has(char))).length;
      assert.ok(newTargets >= 5 && newTargets < rows.length,`${section}/${set} new targets: ${newTargets}`);
    }
  }
  const suffix = grade4Questions.find(q => q.acceptedKanaTails);
  assert.deepEqual([suffix.answer,suffix.kanaTail,...suffix.acceptedKanaTails],['行','う','なう']);
  const idioms = grade4Questions.filter(q => q.sectionId==='four-kanji');
  assert.equal(idioms.filter(q => q.type==='handwriting').length,20);
  assert.equal(idioms.filter(q => q.type==='choice-generic').length,4);
});

function sentence(q) {
  const target = q.idiomWord || q.target || (q.type === 'handwriting' ? q.answer+(q.kanaTail || '') : q.reading);
  return normalized([q.before,target,q.after,q.word].filter(Boolean).join(''));
}

function distanceWithin(a,b,limit) {
  let row = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const next = [i];
    for (let j=1;j<=b.length;j++) {
      next[j] = Math.min(row[j]+1,next[j-1]+1,row[j-1]+Number(a[i-1]!==b[j-1]));
    }
    if (Math.min(...next)>limit) return false;
    row = next;
  }
  return row[b.length]<=limit;
}

test('4級の文面に正規化一致または近似する既存級の設問がない', () => {
  const prior = new Map();
  for (const grade of [10,9,8,7,6,5]) {
    const directory = 'kanken'+grade+'/data/';
    const raw = read(directory+(grade===10 ? 'kanken10-questions.json' : 'questions.json'));
    const extra = [10,9,8,7].includes(grade) ? read(directory+'whole-practice.json') : [];
    const unit = [10,9,8,7,6,5].includes(grade) ? read(directory+'unit-practice.json') : [];
    const practice = addPracticeContent({...raw,questions:[...raw.questions,...extra,...unit]},curriculum);
    const gradePools = expandGradePools(expandMockBank(practice,curriculum),curriculum);
    const final = expandFinalQuestions(expandWritingPools(gradePools,curriculum),curriculum);
    for (const q of expandDedicatedSections(final,curriculum).questions) {
      const parts = q.items || q.pair || [q];
      for (const part of parts) {
        const key = sentence(part);
        if (key) prior.set(key,q.id);
      }
      const context = Array.isArray(q.context) ? normalized(q.context.map(part =>
        typeof part === 'string' ? part : part.text || parts[part.slot]?.answer).join('')) : null;
      if (context) prior.set(context,q.id);
    }
  }
  const matches = [];
  for (const q of grade4Questions) {
    const key = sentence(q);
    if (prior.has(key)) matches.push([q.id,prior.get(key),'一致']);
    for (const [other,id] of prior) {
      if (key === other || Math.min(key.length,other.length)<10) continue;
      const limit = Math.floor(.22 * Math.max(key.length,other.length));
      if (Math.abs(key.length-other.length)<=limit && distanceWithin(key,other,limit)) matches.push([q.id,id,'近似']);
    }
    prior.set(key,q.id);
  }
  assert.deepEqual(matches,[]);
});

test('筆跡の判定を自動正解・誤答・要確認に分け、旧字体の包括変換を行わない', () => {
  const good = {available:true,mean:1,missing:[],extras:[]};
  const partial = {...good,missing:[0]};
  const model = (char,confidence) => [{char,confidence},{char:'林',confidence:1-confidence}];
  assert.equal(assessGrade4Writing('闘',model('闘',.98),good).status,'correct');
  assert.equal(assessGrade4Writing('闘',model('闘',.98),partial).status,'review');
  assert.equal(assessGrade4Writing('闘',model('闘',.55),good).status,'review');
  assert.equal(assessGrade4Writing('闘',model('鬪',.99),partial).status,'wrong');
  assert.equal(assessGrade4Writing('闘',model('鬪',.99),good).status,'review');
  assert.equal(assessGrade4Writing('二',model('ニ',.99),good).status,'review');
});

test('4級の熟語構成・部首・対義語と類義語は10小問の本番量セットを各2回分追加する',async()=>{
  const [{grade4PracticeFull:fresh},{grade4PracticeFormats},{grade4PracticeExtra},{structureOptions},
    {grade4MockQuestions},{secondGrade4Paper},{thirdGrade4Paper},{exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken4/grade4-practice-full.mjs'),import('../kanken4/grade4-practice-formats.mjs'),
    import('../kanken4/grade4-practice-extra.mjs'),import('../kanken4/grade4-mock-build.mjs'),
    import('../kanken4/grade4-mock-questions.mjs'),import('../kanken4/grade4-mock-paper2.mjs'),
    import('../kanken4/grade4-mock-paper3.mjs'),import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const previous=[...grade4PracticeFormats,...grade4PracticeExtra,...grade4MockQuestions,
    ...secondGrade4Paper.questions,...thirdGrade4Paper.questions];
  const known=exposureIndex(previous.map(q=>[q.id,questionFingerprints(q)]));
  const words=new Map(['structure','radical-pair','relations'].map(section=>[
    section,new Set(previous.filter(q=>q.sectionId===section).flatMap(q=>section==='relations'?
      [q.word,(q.before+q.answer+q.after).split(' ― ').at(-1)]:[q.word])),
  ]));
  const paths=char=>curriculum.glyphs[char]?.paths||references[char]||[];
  validateGrade4Questions([...grade4PracticeFormats,...grade4PracticeExtra,...fresh],grade4.characters,paths);
  assert.equal(fresh.length,60);
  for(const [section,items] of Map.groupBy(fresh,q=>q.sectionId)){
    const sets=Map.groupBy(items,q=>q.set);
    assert.equal(sets.size,2);
    for(const [set,qs] of sets){
      assert.equal(qs.length,upperGradeFormats['4'].paper.sections.find(s=>s.id===section).count);
      assert.ok(!previous.some(q=>q.practiceOnly&&q.sectionId===section&&q.set===set));
      if(section==='structure'){
        assert.deepEqual(structureOptions.map(c=>qs.filter(q=>q.answer===c).length),[2,2,2,2,2]);
      }else if(section==='radical-pair'){
        for(const q of qs){
          assert.equal(q.radicalAnswerForm,'shape');
          assert.equal(new Set(q.choices).size,4);
          assert.ok(q.choices.every(c=>Array.from(c).length===1)&&q.choices.includes(q.answer));
          assert.ok(q.radicalNumber>=1&&q.radicalNumber<=214);
        }
      }else{
        const readingBank=new Set(qs.map(q=>q.reading));
        assert.equal(readingBank.size,10);
        assert.deepEqual(qs.map(q=>q.sampleGroup),[...Array(5).fill('対義語'),...Array(5).fill('類義語')]);
        for(const q of qs){
          assert.deepEqual(new Set(q.kanaBank),readingBank);
          assert.equal(q.kanaBank.length,10);
          assert.ok(q.blankWithoutReading&&q.boxes===1&&q.wordReading.includes(q.reading));
          assert.ok(!(q.before+q.after).includes(q.answer));
          assert.equal(q.relatedWord,(q.before+q.answer+q.after).split(' ― ').at(-1));
        }
      }
    }
  }
  for(const q of fresh){
    const fp=questionFingerprints(q);
    assert.ok(q.practiceOnly&&!q.examOnly&&q.practiceInOrder&&fp.length&&!known.has(q.id,fp),q.id);
    known.add(q.id,fp);
    const seen=words.get(q.sectionId);
    for(const term of [q.word,q.relatedWord].filter(Boolean)){
      assert.ok(!seen.has(term),term);
      seen.add(term);
    }
  }
});


test('4級の同音・同訓異字、四字熟語、送り仮名を本番量で3セットずつ練習できる', () => {
  const fresh = grade4PracticeExamDepth;
  validateGrade4Questions(fresh,grade4.characters,char=>curriculum.glyphs[char]?.paths || references[char] || []);
  const mock = [...grade4MockQuestions,...secondGrade4Paper.questions,...thirdGrade4Paper.questions];
  const known = exposureIndex(mock.map(q=>[q.id,questionFingerprints(q)]));
  const terms = new Set();
  for (const q of fresh) {
    const fingerprints = questionFingerprints(q);
    assert.equal(known.has(q.id,fingerprints),false,q.id);
    known.add(q.id,fingerprints);
    assert.equal(q.practiceOnly,true);
    for (const p of q.items || [q]) {
      const term = p.word || p.idiomWord || p.answer+p.kanaTail;
      assert.equal(terms.has(term),false,term);
      terms.add(term);
      assert.deepEqual(han(p.before+p.after+term).filter(c=>!grade4.characters.has(c)),[]);
      if (q.sectionId==='homophone') {
        assert.equal(p.choices.length,5);
        assert.equal(new Set(p.choices).size,5);
        assert.ok(p.choices.includes(p.answer));
        assert.equal(p.word.includes(p.answer),true);
        assert.equal(p.wordReading.includes(p.reading),true);
      } else {
        assert.equal(p.boxes,1);
        if (q.sectionId==='four-kanji') {
          assert.equal(term.length,4);
          assert.equal(term[p.slotIndices[0]],p.answer);
        } else {
          assert.equal(p.requireWholeAnswer,true);
          assert.equal(p.requireHiragana,true);
          assert.ok(p.reading.endsWith(p.kanaTail));
        }
      }
    }
  }
  assert.equal(terms.size,90);
  for (const sectionId of ['homophone','four-kanji','okurigana']) {
    const rows = fresh.filter(q=>q.sectionId===sectionId);
    const sets = [...new Set(rows.map(q=>q.set))];
    const format = upperGradeFormats['4'].paper.sections.find(row=>row.id===sectionId);
    assert.equal(sets.length,3);
    for (const set of sets) {
      const questions = rows.filter(q=>q.set===set);
      assert.equal(questions.reduce((n,q)=>n+(q.items?.length || 1),0),format.count);
      if (sectionId==='homophone') for (const group of questions) {
        assert.equal(group.sameChoices,true);
        assert.equal(group.items.length,3);
        assert.equal(new Set(group.items.map(p=>p.answer)).size,3);
        assert.ok(group.items.every(p=>p.choices===group.items[0].choices));
      }
    }
  }
});

test('4級の読みと書き取りの本番量セットは既存の問題IDを再利用する', () => {
  const rows = [...practiceSets4To6,...practiceSets7To10];
  for (const [sectionId,batches] of Object.entries(grade4PracticeBatches)) {
    const format = upperGradeFormats['4'].paper.sections.find(row=>row.id===sectionId);
    assert.equal(batches.length,2);
    const seen = new Set();
    for (const sets of batches) {
      const questions = rows.filter(q=>q.sectionId===sectionId && sets.includes(q.set));
      assert.equal(questions.length,format.count);
      for (const q of questions) {
        assert.equal(seen.has(q.id),false,q.id);
        seen.add(q.id);
      }
    }
  }
});
