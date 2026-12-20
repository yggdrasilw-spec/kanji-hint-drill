import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {grade2,mockSections} from '../kanken2/format.mjs';
import {practiceItems} from '../kanken2/practice.mjs';
import {papers,paperSources} from '../kanken2/papers.mjs';
import {practiceItems as pre2Practice} from '../kanken-pre2/practice.mjs';
import {papers as pre2Papers} from '../kanken-pre2/papers.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {grade3PracticeCoverage} from '../kanken3/practice-coverage.mjs';
import {grade3PracticeExpansion} from '../kanken3/practice-expansion.mjs';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {grade4MockQuestions} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper} from '../kanken4/grade4-mock-paper3.mjs';
import {practiceSets4To6} from '../kanken4/grade4-practice-sets-4-6.mjs';
import {practiceSets7To10} from '../kanken4/grade4-practice-sets-7-10.mjs';
import {practiceSets11To17} from '../kanken4/grade4-practice-sets-11-17.mjs';
import {practiceSets18To24} from '../kanken4/grade4-practice-sets-18-24.mjs';
import {practiceSets25To30} from '../kanken4/grade4-practice-sets-25-30.mjs';
import {practiceSets31To35} from '../kanken4/grade4-practice-sets-31-35.mjs';
import {practiceSets36To43} from '../kanken4/grade4-practice-sets-36-43.mjs';
import {finishingPracticeSets} from '../kanken4/grade4-practice-finish.mjs';
import {grade4SelectionPractice} from '../kanken4/grade4-practice-selection.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {scoreRows} from '../kanken/shared/kanken-runner.mjs';
import {context,exact,han,near,parts} from '../tests/kanken3-paper-audit.mjs';

const json = path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const curriculum = json('data/curriculum.json');
const prior = new Set([...Object.keys(curriculum.glyphs),...json('kanken/data/upper-allocation.json')['4'],
  ...json('kanken3/data/allocation.json'),...json('kanken-pre2/data/allocation.json')]);
const added = [...json('kanken2/data/allocation.json')];
const allowed = new Set([...prior,...added]);
assert.equal(prior.size,1951);
assert.equal(added.length,185);
assert.equal(allowed.size,2136);

const {timeLimitMinutes,maxScore,passPercent} = grade2.paper;
assert.deepEqual([timeLimitMinutes,maxScore,passPercent],[60,200,80]);
const items = [...practiceItems,...papers.flatMap(paper=>paper.questions)];
assert.equal(new Set(items.map(q=>q.id)).size,items.length);
assert(items.every(q=>q.id.startsWith('k2-') && q.gradeId==='grade2'));
const paths = {...json('kanken-pre2/data/paths.json'),...json('kanken2/data/paths.json')};
const labels = new Set(Object.values(json('assets/labels.json')));
const complaints = [];
const bodyOutsideAllocation = [];
const complain = (q,reason,value)=>complaints.push({id:q.id,reason,value});
for (const q of items.flatMap(parts)) {
  for (const key of ['target','answer','word','idiomWord']) {
    if (key==='answer' && q.sectionId==='radical-pair') continue;
    for (const char of han(q[key] || '')) if (!allowed.has(char)) complain(q,'outside allocation',char+' '+q[key]);
  }
  if (q.type==='handwriting') {
    for (const char of q.answer) {
      if (!paths[char]?.length && !curriculum.glyphs[char]?.paths?.length) complain(q,'missing stroke paths',char);
      if (!labels.has(char)) complain(q,'missing recognition label',char);
    }
    if (q.sectionId==='correction') {
      assert.equal([...q.answer].length,2);
      assert.equal(q.word.split(q.answer[0]).length,2,q.word);
      if (q.word.includes(q.answer[1])) complain(q,'correction answer shown',q.word);
    } else if ([q.before,q.after].some(text=>text?.includes(q.answer))) {
      complain(q,'written answer shown',q.answer);
    }
  }
  if (q.targetChar && q.lessonWord) {
    const asked = q.type==='reading-choice' ? q.target : q.answer;
    if (!asked?.includes(q.targetChar)) complain(q,'uncovered target',q.targetChar);
  }
  if (q.sectionId!=='radical-pair') {
    for (const field of ['before','after','word','explanation']) {
      const outside = [...new Set(han(q[field] || '').filter(char=>!allowed.has(char)))];
      if (outside.length) bodyOutsideAllocation.push([q.id,field,outside]);
    }
  }
}
const pointsFor = rows=>scoreRows(rows,{sections:mockSections}).reduce((sum,row)=>sum+row.points,0);
for (const [index,paper] of papers.entries()) {
  assert.deepEqual(mockSections.map(section=>paper.questions.filter(q=>q.sectionId===section.id).flatMap(parts).length),
    [30,10,10,15,10,10,5,5,25]);
  const rows = paper.questions.map(q=>({
    sectionId:q.sectionId,marks:(q.items || [q]).map(()=>({status:'correct'})),
  }));
  assert.equal(pointsFor(rows),200);
  const bySection = name=>paper.questions.filter(q=>q.sectionId===name);
  const idioms = bySection('four-kanji');
  for (const q of idioms.slice(0,10)) {
    assert.equal(q.boxes,2);
    assert.equal((q.before+'□'+q.after).length,4);
    assert.equal(pointsFor([{sectionId:q.sectionId,marks:[{status:'wrong'}]}]),0);
  }
  assert.equal(idioms.filter(q=>q.subtype==='meaning').length,5);
  assert(idioms.slice(10).every(q=>q.choices.length===10 && q.answer.includes('□□')));
  for (const section of ['onkun','homophone']) {
    const all = bySection(section);
    assert.equal(all.length,5);
    assert(all.every(q=>q.items.length===2));
  }
  assert.deepEqual(bySection('homophone').map(q=>q.items.map(part=>part.boxes)),[[2,2],[2,2],[2,2],[2,2],[1,1]]);
  assert.equal(pointsFor([{sectionId:'onkun',marks:[{status:'correct'},{status:'wrong'}]}]),1);
  for (const [left,right] of paperSources[index].homophones) {
    assert.equal(left[1],right[1]);
    assert.notEqual(left[0],right[0]);
  }
}

const contexts = qs=>qs.flatMap(parts).filter(q=>typeof q.answer==='string' && (q.before || q.after || (q.sectionId==='correction' && typeof q.word==='string')))
  .map(q=>[q.id,context(q)]).filter(([,text])=>text.length>=12);
const upperQuestions = [
  ...pre2Practice,...pre2Papers.flatMap(p=>p.questions),
  ...grade3Practice,...grade3PracticeCoverage,...grade3PracticeExpansion,
  ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions),
  ...grade4Questions,...grade4SelectionPractice,...grade4MockQuestions,...secondGrade4Paper.questions,...thirdGrade4Paper.questions,
  ...[practiceSets4To6,practiceSets7To10,practiceSets11To17,practiceSets18To24,practiceSets25To30,
    practiceSets31To35,practiceSets36To43,finishingPracticeSets].flat(),
];
const elementaryQuestions = [];
for (let grade=5;grade<=10;grade++) {
  const dir='kanken'+grade+'/data/';
  const raw=json(dir+(grade===10 ? 'kanken10-questions.json' : 'questions.json'));
  const whole=grade>=7 ? json(dir+'whole-practice.json') : [];
  const unit=json(dir+'unit-practice.json');
  let bank=addPracticeContent({...raw,questions:[...raw.questions,...whole,...unit]},curriculum);
  for (const expand of [expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]) {
    bank=expand(bank,curriculum);
  }
  elementaryQuestions.push(...bank.questions);
}
const lower = [...upperQuestions,...elementaryQuestions];
const lowerParts = lower.flatMap(q=>q.pair ? parts({...q,items:q.pair}) : parts(q));
const mockParts = papers.flatMap(paper=>paper.questions.flatMap(parts));
const questionText = q=>[
  q.target,q.word,q.prompt,q.sentence,q.before,q.after,
  [q.before,q.type==='reading-choice' ? q.target : q.answer,q.after].join(''),
  q.answer,q.idiomWord,q.lessonWord,...(Array.isArray(q.choices) ? q.choices : []),
].filter(value=>typeof value==='string').map(exact);
const reviewedWords = new Map([
  ['羅針盤',['k2-reading-m1-17']],
  ['不遜',['k2-structure-m2-10']],
  ['衣錦還郷',['k2-four-kanji-m3-02','k2-four-kanji-m3-12']],
  ['金泥',['k2-reading-m3-02']],
  ['森羅万象',['k2-four-kanji-m2-07']],
  ['万象',['k2-four-kanji-m2-07']],
  ['不詳',[]],
  ['取捨選択',[]],
]);
const occurrences = (questions,term)=>[...new Set(questions
  .filter(q=>questionText(q).some(text=>text.includes(term)))
  .map(q=>q.id))].sort();
const reviewWordMatches = Object.fromEntries([...reviewedWords.keys()].map(term=>[
  term,{mock:occurrences(mockParts,term),lower:occurrences(lowerParts,term)},
]));
for (const [term,expected] of reviewedWords) {
  assert.deepEqual(reviewWordMatches[term].mock,expected,term);
}
for (const term of ['羅針盤','不遜','衣錦還郷','金泥']) {
  assert.deepEqual(reviewWordMatches[term].lower,[],term);
}
assert(reviewWordMatches['不詳'].lower.includes('kp2-structure-m3-05'));
assert(reviewWordMatches['取捨選択'].lower.includes('k3-p1-sentence-writing-76'));
const reviewedQuestion = id=>mockParts.find(q=>q.id===id);
assert.equal(reviewedQuestion('k2-reading-m1-17').answer,'らしんばん');
const insolent = reviewedQuestion('k2-structure-m2-10');
assert.equal(insolent.sectionId,'structure');
assert.equal(insolent.choices.length,5);
assert.equal(insolent.answer,insolent.choices[4]);
const goldInk = reviewedQuestion('k2-reading-m3-02');
assert.deepEqual([goldInk.answer,...goldInk.acceptedReadings],['きんでい','こんでい']);
const idiomCompletion = reviewedQuestion('k2-four-kanji-m3-02');
const idiomMeaning = reviewedQuestion('k2-four-kanji-m3-12');
assert.deepEqual([idiomCompletion.boxes,idiomCompletion.answer,idiomCompletion.reading],[2,'衣錦','いきん']);
assert.equal(idiomMeaning.answer,idiomCompletion.before+'□'+idiomCompletion.after);
const priorContext = contexts(lowerParts);
const lowerIdioms = new Map();
const lowerWords = new Map();
const collect = (registry,word,id)=>{
  if (!registry.has(word)) registry.set(word,new Set());
  registry.get(word).add(id);
};
const words = q=>[q.lessonWord,q.idiomWord,q.type==='reading-choice' ? q.target : null, q.type==='handwriting' && ['sentence-writing','homophone','relations'].includes(q.sectionId) ? q.answer : null]
  .filter(word=>typeof word==='string' && /^\p{Unified_Ideograph}{2,}$/u.test(word));
for (const q of lowerParts) {
  if (q.idiomWord) collect(lowerIdioms,exact(q.idiomWord),q.id);
  for (const word of words(q)) collect(lowerWords,exact(word),q.id);
}
const lowerIdiomRepeats = [];
const lowerWordRepeats = new Map();
const idiomSources = new Map();
const blockFor = q=>q.examOnly ? q.id.match(/-m\d+-/u)?.[0] : 'practice';
for (const q of items.flatMap(parts)) {
  if (q.idiomWord) {
    const word = exact(q.idiomWord);
    if (lowerIdioms.has(word)) lowerIdiomRepeats.push([q.id,word,[...lowerIdioms.get(word)]]);
    collect(idiomSources,word,blockFor(q));
  }
  for (const word of words(q)) if (lowerWords.has(exact(word))) collect(lowerWordRepeats,word,q.id);
}
const grade2IdiomRepeats = [...idiomSources].filter(([,blocks])=>blocks.size>1)
  .map(([word,blocks])=>[word,[...blocks]]);
const practiceContext = contexts(practiceItems);
const mockContext = contexts(papers.flatMap(p=>p.questions));
const corpus = [...practiceContext,...mockContext];
const duplicateContexts = [];
const nearContexts = [];
for (let i=0;i<corpus.length;i++) {
  const [id,text] = corpus[i];
  for (const [other,otherText] of [...priorContext,...corpus.slice(0,i)]) {
    if (text===otherText) duplicateContexts.push([id,other,text]);
    else if (near(text,otherText)) nearContexts.push([id,other,text,otherText]);
  }
}
const sectionCount = Object.fromEntries([...new Set(practiceItems.map(q=>q.sectionId))]
  .map(section=>[section,practiceItems.filter(q=>q.sectionId===section).flatMap(parts).length]));
const coverage = Object.fromEntries(added.map(char=>{
  const get = section=>practiceItems.filter(q=>q.targetChar===char && q.sectionId===section && q.lessonWord);
  const read = get('reading');
  const write = get('sentence-writing');
  return [char,{
    read:read.length,write:write.length,
    distinctReadings:new Set(read.filter(q=>q.focusKind!=='word').map(q=>q.focusReading)).size,
    wholeWordReadings:read.filter(q=>q.focusKind==='word').map(q=>q.focusReading),
    words:read.map(q=>q.lessonWord),
  }];
}));
const counts = minimum=>Object.values(coverage).reduce((acc,record)=>({
  read:acc.read+Number(record.read>=minimum),write:acc.write+Number(record.write>=minimum),
  both:acc.both+Number(record.read>=minimum && record.write>=minimum),
  distinctReadings:acc.distinctReadings+Number(record.distinctReadings>=minimum),
}),{read:0,write:0,both:0,distinctReadings:0});
const missing = added.filter(char=>!coverage[char].read);
const paperTerms = papers.flatMap(paper=>paper.questions.flatMap(parts))
  .flatMap(q=>[q.type==='reading-choice' ? q.target : null,q.answer,q.idiomWord])
  .filter(value=>value && han(value).length>1);
const practiceWords = new Map(practiceItems.filter(q=>q.lessonWord).map(q=>[exact(q.lessonWord),q.targetChar]));
const sharedTerms = [...new Set(paperTerms.filter(word=>practiceWords.has(exact(word))))];
const output = {
  scope:allowed.size,added:added.length,practiceQuestions:practiceItems.flatMap(parts).length,
  mockPapers:papers.length,points:maxScore,timeLimitMinutes,
  sectionCount,atLeastOne:counts(1),atLeastTwo:counts(2),missing,coverage,
  sharedTerms,complaints,bodyOutsideAllocation,duplicateContexts,nearContexts,
  lowerScoringUnits:lowerParts.length,lowerContextCount:priorContext.length,
  lowerIdiomRepeats,grade2IdiomRepeats,reviewWordMatches,
  lowerWordRepeats:Object.fromEntries([...lowerWordRepeats].map(([word,ids])=>[word,[...ids]])),
};
console.log(JSON.stringify(output,null,2));
assert.deepEqual(complaints,[]);
assert.deepEqual(bodyOutsideAllocation,[]);
assert.equal(counts(2).both,added.length);
assert.deepEqual(duplicateContexts,[]);
assert.deepEqual(nearContexts,[]);
assert.deepEqual(sharedTerms,[]);
assert.deepEqual(lowerIdiomRepeats,[]);
assert.deepEqual(grade2IdiomRepeats,[]);
