import {reviewQuestionFingerprints} from '../kanken/shared/kanji-review.mjs';
import {pre2LinkedPractice,grade2LinkedPractice} from '../kanken/shared/linked-literacy-practice.mjs';
import {practiceItems as preTwoPractice} from '../kanken-pre2/practice.mjs';
import {papers as preTwoPapers} from '../kanken-pre2/papers.mjs';
import {practiceItems as gradeTwoPractice} from '../kanken2/practice.mjs';
import {papers as gradeTwoPapers} from '../kanken2/papers.mjs';
import {exposureIndex,questionFingerprints} from '../kanken/shared/kanken-unseen.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {examSections,mockQuestions,scoreRows,sharedExamChoices} from '../kanken/shared/kanken-runner.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {questionsThrough} from '../kanken/shared/unit-filter.mjs';
import {markReading} from '../kanken/shared/modules/reading-choice.mjs';

import {grade3PracticeFormats} from '../kanken3/practice-formats.mjs';
import {practiceSections as grade3PracticeSections} from '../kanken3/format.mjs';
import {firstGrade3Paper} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {exposureIndex as grade3ExposureIndex,questionFingerprints as grade3Fingerprints} from '../kanken/shared/kanken-unseen.mjs';

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const curriculum = read('../data/curriculum.json');
const reference = {
  9:[240,40,150,[26,10,8,10,6,10,10,25],[1,1,1,1,1,2,2,2]],
  8:[440,40,150,[30,10,5,10,10,5,10,20],[1,1,2,2,2,2,1,2]],
  7:[642,60,200,[20,10,10,10,10,5,7,10,8,10,20],[1,1,2,1,2,2,2,2,2,2,2]],
  6:[835,60,200,[20,5,10,10,10,10,10,6,10,9,20],[1,2,1,1,2,2,2,2,2,2,2]],
  5:[1026,60,200,[20,10,10,5,10,10,10,5,10,10,20],[1,1,1,2,2,2,2,2,2,2,2]]
};
const glyphs = curriculum.glyphs;
const han = text => (text || '').match(/\p{Unified_Ideograph}/gu) || [];

test('grade three practice adds four formats with spelling paths and distinct fixed papers',()=>{
  assert.equal(grade3PracticeFormats.length,51);
  assert.equal(grade3PracticeFormats.flatMap(q=>q.items||[q]).length,63);
  const scope=new Set([...Object.keys(glyphs),...read('../kanken/data/upper-allocation.json')['4'],...read('../kanken3/data/allocation.json')]);
  const paths=Object.assign({},...['kanjivg-paths','kanjivg-practice-expansion-paths','kanjivg-practice-coverage-paths']
    .map(name=>read('../kanken3/data/'+name+'.json')));
  const paper=[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions);
  const normalize=text=>(text||'').replace(/[\p{P}\p{Z}\s]/gu,'');
  const signatures=q=>q.sectionId==='homophone'?
    (q.items||[q]).map(part=>['homophone-context',normalize(part.before)+part.answer+normalize(part.after)]):
    grade3Fingerprints(q);
  const seen=grade3ExposureIndex(paper.map(q=>[q.id,signatures(q)]));
  const sections=new Set(grade3PracticeSections.map(s=>s.id));
  const structureSets=Map.groupBy(grade3PracticeFormats.filter(q=>q.sectionId==='structure'),q=>q.set);
  for(const set of structureSets.values()) assert.equal(new Set(set.map(q=>q.answer)).size,5);
  for(const q of grade3PracticeFormats){
    assert.ok(q.practiceOnly&&sections.has(q.sectionId),q.id);
    assert.ok(!seen.has(q.id,signatures(q)),q.id);
    seen.add(q.id,signatures(q));
    if(q.type==='choice-generic'||q.items){
      for(const part of q.items||[q]){
        assert.equal(new Set(part.choices).size,part.choices.length,q.id);
        assert.equal(part.choices.filter(choice=>markReading(part,choice).status==='correct').length,1,q.id);
        assert.ok(han((part.word||'')+(part.before||'')+(part.after||'')).every(c=>scope.has(c)),q.id);
      }
    }
    if(q.type==='handwriting'){
      assert.ok(han((q.word||'')+(q.before||'')+(q.after||'')+q.answer).every(c=>scope.has(c)),q.id);
      assert.ok([...q.answer].every(c=>(glyphs[c]?.paths||paths[c])?.length),q.id);
      if(q.boxLabels){
        const [wrong,right]=q.answer;
        assert.equal([...q.word].filter(c=>c===wrong).length,1,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }else{
        assert.ok(q.kanaTail&&q.reading.endsWith(q.kanaTail),q.id);
      }
    }
  }
});

for (const [grade,[count,time,max,counts,points]] of Object.entries(reference)) {
  const bank = read('../kanken' + grade + '/data/questions.json');
  const scope = Object.keys(glyphs).filter(char => glyphs[char].grade <= bank.schoolGrade).sort();
  const sections = bank.sections.filter(s => s.mockCount);
  test(grade + '級の解答欄・配点・試験時間は2026年度第1回の形式に一致',() => {
    assert.equal(bank.targetCount,count);
    assert.equal(bank.timeLimitMinutes,time);
    assert.equal(bank.maxScore,max);
    assert.equal(bank.passScore,max === 150 ? 120 : 140);
    assert.deepEqual(sections.map(s => s.mockCount * s.parts),counts);
    assert.deepEqual(sections.map(s => s.pointsPerQuestion),points);
    const signature = new Set();
    for (let n = 0; n < 80; n++) {
      const selected = mockQuestions(bank);
      signature.add(selected.map(q => q.id).join());
      const rows = selected.map(q => ({sectionId:q.sectionId,marks:(q.items || [q]).map(() => ({status:'correct'}))}));
      assert.equal(scoreRows(rows,bank).reduce((sum,s) => sum + s.points,0),max);
      assert.equal(rows.flatMap(row => row.marks).length,counts.reduce((sum,c) => sum + c,0));
      if (Number(grade) <= 6) {
        assert.equal(selected.filter(q => q.sampleGroup === '対義語').length,5);
        assert.equal(selected.filter(q => q.sampleGroup === '類義語').length,5);
      }
    }
    assert.equal(signature.size,80);
  });
  test(grade + '級の問題データは配当漢字すべてを読み・書きで扱う',() => {
    assert.equal(scope.length,count);
    const reading = new Set(bank.questions.filter(q => q.sectionId === 'reading').flatMap(q => (q.items || [q]).flatMap(part => [...part.target])));
    const writing = new Set(bank.questions.filter(q => q.sectionId === 'sentence-writing').flatMap(q => (q.items || [q]).flatMap(part => [...part.answer])));
    assert.deepEqual([...reading].sort(),scope);
    assert.deepEqual([...writing].sort(),scope);
    const unique = new Set();
    for (const q of bank.questions) {
      assert.ok(!unique.has(q.id),q.id);
      unique.add(q.id);
      const section = bank.sections.find(s => s.id === q.sectionId);
      assert.ok([section.parts,...(section.examSizes || []),...(q.examLegacy ? [1] : [])]
        .includes((q.items || [q]).length),q.id);
      assert.ok(q.targetChars.every(char => scope.includes(char)),q.id);
      for (const part of q.items || [q]) {
        for (const char of han([part.word,part.target,part.before,part.after,part.char].filter(Boolean).join(''))) {
          assert.ok(q.targetChars.includes(char),q.id + ' ' + char);
        }
        if (part.choices) {
          assert.equal(new Set(part.choices).size,part.choices.length,q.id);
          assert.ok(part.choices.includes(part.answer),q.id);
        }
        if (part.type === 'stroke-order') {
          assert.equal(part.totalStrokes,glyphs[part.char].paths.length,q.id);
          assert.ok(part.answer >= 1 && part.answer <= part.totalStrokes,q.id);
        } else if (part.type === 'handwriting') {
          assert.equal(part.boxes,[...part.answer].length,q.id);
          assert.ok([...part.answer].every(char => scope.includes(char)),q.id);
          if (part.kanaTail) assert.match(part.kanaTail,/^[ぁ-ゖ]+$/u);
        } else if (part.type === 'compound-build') {
          assert.ok(part.firstChoices.includes(part.answer[0]) && part.secondChoices.includes(part.answer[1]),q.id);
        }
      }
    }
    const firstUnit = curriculum.grades[0].units[0];
    const firstScope = new Set(firstUnit.newCharacters.map(char => char.text));
    const filtered = questionsThrough(bank.questions,curriculum,bank.schoolGrade,firstUnit.id);
    assert.ok(filtered.length > 0 && filtered.length < bank.questions.length);
    assert.ok(filtered.every(q => q.targetChars.every(char => firstScope.has(char))));
  });
}

test('漢字選びの文脈と熟語作りの手がかりが指定の答えを区別する',() => {
  const seven = read('../kanken7/data/questions.json').questions;
  for (const [before,after,answer] of [
    ['放','後に図書室へ行く。','課'],['水道','を取りかえる。','管'],['','康のために歩く。','健']
  ]) {
    const q = seven.find(row => row.sectionId === 'kanji-choice' && row.before === before && row.after === after);
    assert.equal(q.answer,answer);
    assert.equal(q.revised,true);
  }
  assert.ok(seven.filter(q => q.sectionId === 'compound' && !q.examOnly).every(q =>
    q.items.every(part => /（[ぁ-ゖ]+）$/u.test(part.word))));
  const six = read('../kanken6/data/questions.json').questions;
  for (const [prefix,meaning] of [['□度（おんど）','熱さ'],['□員（いいん）','役目'],['□話（どうわ）','子ども向け']]) {
    assert.ok(six.some(q => q.sectionId === 'compound' && q.word.startsWith(prefix) && q.word.includes(meaning)),prefix);
  }
  const five = read('../kanken5/data/questions.json').questions;
  assert.ok(five.find(q => q.sectionId === 'compound' && q.answer === '記録').word.includes('きろく'));
});

test('5〜8級の読み問題に正答の露出・選択肢の欠落・同文の採点矛盾がない', () => {
  for (const grade of [5,6,7,8]) {
    const bank = JSON.parse(readFileSync(new URL('../kanken'+grade+'/data/questions.json',import.meta.url),'utf8'));
    const seen = new Map();
    for (const q of bank.questions) for (const p of q.items || q.pair || [q]) {
      if (p.type !== 'reading-choice') continue;
      const id = 'grade '+grade+': '+q.id;
      assert.ok(p.target || p.word || p.readingBefore !== undefined,id);
      assert.ok(p.target || !p.reading,id+'　答えをルビで表示しない');
      assert.ok(!p.word || p.readingBefore !== undefined || /\p{Unified_Ideograph}/u.test(p.word),id);
      assert.ok(p.answer && [...p.answer].length <= 7,id+'　手書きの枠に収まる');
      if (p.choices) {
        assert.ok(p.choices.includes(p.answer),id);
        assert.equal(new Set(p.choices).size,p.choices.length,id);
      }
      const display = JSON.stringify([p.target,p.before,p.after,p.word,p.readingBefore,p.readingAfter]);
      if (seen.has(display)) assert.equal(seen.get(display),p.answer,id);
      seen.set(display,p.answer);
    }
  }
});

test('9級は現行型ととめ・はね型で同じ満点に達し、旧形式の出題順も再現する',() => {
  const bank = read('../kanken9/data/questions.json');
  const sections = examSections(bank,'stroke-ending');
  assert.deepEqual(sections.map(s => s.mockCount*s.parts),[22,10,8,4,10,6,10,10,25]);
  for (let run = 0; run < 30; run++) {
    const questions = mockQuestions(bank,Math.random,'stroke-ending');
    const endings = questions.filter(q => q.sectionId === 'stroke-ending');
    assert.deepEqual(endings.map(q => q.answer).sort(),['とめ','とめ','はね','はね']);
    assert.ok(endings.every(q => q.type === 'exam-ink' && q.stroke > 0));
    const rows = questions.map(q => ({sectionId:q.sectionId,marks:(q.items || [q]).map(() => ({status:'correct'}))}));
    assert.equal(scoreRows(rows,bank,false).reduce((sum,s)=>sum+s.points,0),150);
  }
});

test('9級の同じなかまの漢字は共通の形につき短いことば2つを出す',() => {
  const bank = read('../kanken9/data/questions.json');
  const {characters} = read('../data/shape-components.json');
  const pairs = bank.questions.filter(q => q.sectionId === 'radical-writing' && !q.examLegacy);
  for (const q of pairs) {
    const answers = q.items.map(part => part.answer);
    assert.equal(new Set(answers).size,2,q.id);
    for (const part of q.items) {
      const clue = part.before + part.after;
      assert.equal(part.type,'handwriting');
      assert.equal(part.boxes,1);
      assert.match(clue,/^[\p{Script=Han}\p{Script=Hiragana}]{1,3}$/u);
      assert.ok(answers.every(answer => !clue.includes(answer)));
      assert.ok(characters[part.answer].components.some(({attributes}) =>
        attributes.radical && attributes.element === q.radical),q.id);
    }
  }
  for (const format of [undefined,'stroke-ending']) {
    for (let run = 0; run < 80; run++) {
      const sampled = mockQuestions(bank,Math.random,format).filter(q => q.sectionId === 'radical-writing');
      assert.equal(sampled.length,5);
      assert.equal(new Set(sampled.map(q => q.radical)).size,5);
      assert.ok(sampled.every(q => pairs.includes(q)));
    }
  }
});

test('5〜8級の対義語・類義語は、空欄に書く字がヒントに含まれない',() => {
  for (const grade of [5,6,7,8]) {
    const bank = read('../kanken'+grade+'/data/questions.json');
    const questions = bank.questions.filter(q => ['antonym','relations'].includes(q.sectionId) && !q.retired);
    assert.ok(questions.length > 0);
    for (const q of questions) {
      assert.ok(!(q.cue+q.before+q.after).includes(q.answer),q.id);
    }
    if (grade === 7) {
      const lowest = questions.find(q => q.cue.endsWith('最低'));
      assert.equal(lowest.before+'□'+lowest.after,'最□');
      assert.equal(lowest.answer,'高');
      assert.equal(lowest.reading,'こう');
      assert.equal(lowest.reviewRevision,3);
    }
  }
});

test('模試の筆順、部首、熟語は級ごとに該当する回答形式を使う',() => {
  const banks = Object.fromEntries([5,6,7,8,9].map(grade=>[grade,read('../kanken'+grade+'/data/questions.json')]));
  for (let run = 0; run < 40; run++) {
    const sample = (grade,section) => mockQuestions(banks[grade]).filter(q=>q.sectionId===section);
    const sevenStrokes = sample(7,'stroke-pair');
    assert.equal(new Set(sevenStrokes.flatMap(q=>q.items.map(p=>p.char))).size,10);
    assert.ok(sample(7,'compound').every(q=>q.items.every(p=>!p.word.includes('（'))));
    assert.ok(sample(6,'radical-pair').every(q=>q.items[1].type==='exam-ink' && [...q.target].length===2));
    assert.ok(sample(5,'radical-pair').every(q=>q.items.every(p=>p.type==='choice-generic')));
    assert.ok(sample(8,'okurigana').every(q=>q.givenKanji===q.answer));
    assert.ok(sample(5,'okurigana').every(q=>!q.givenKanji));
    assert.ok(sample(9,'kanji-choice').every(q=>q.choiceContext));
    assert.equal(new Set(sample(6,'compound').map(q=>q.sharedReading)).size,2);
    const five = sample(5,'compound');
    assert.equal(new Set(five.map(q=>q.examGroup)).size,1);
    assert.ok(five.every(q=>!q.word.startsWith('（') && q.firstChoices.length===10 &&
      [...q.answer].every(char=>!q.word.includes(char))));
  }
});

test('本番のまとまりと共有候補を維持し、答えの漢字を表示しない',() => {
  const formats = {
    10:{'sec1-reading':[4,2,4,4,2,4],'sec5-fill':[1,1,1,1,2],'sec7-sentence-write':[2,1,3,2,2,3,3,4]},
    9:{reading:[2,3,3,3,4,3,4,4],'kana-fill':[1,2,2,2,1],'sentence-writing':[2,2,2,2,2,3,3,5,4]},
    8:{'radical-writing':[2,2,2,2,2],'sentence-writing':[2,2,2,2,2,2,2,2,2,2]},
    7:{'radical-writing':[3,3,4],'stroke-pair':[5,5]},
    6:{compound:[3,3],homophone:[2,2,2,3]},
    5:{}
  };
  for (const [grade,sections] of Object.entries(formats)) {
    const bank = read(grade === '10' ? '../kanken10/data/kanken10-questions.json' : '../kanken'+grade+'/data/questions.json');
    for (let run = 0; run < 100; run++) {
      const selected = mockQuestions(bank);
      const shared = sharedExamChoices(selected,bank);
      for (const [id,sizes] of Object.entries(sections)) {
        assert.deepEqual(selected.filter(q=>q.sectionId===id).map(q=>q.items.length),sizes);
      }
      if (grade === '6') assert.equal(new Set(selected.filter(q=>q.sectionId==='homophone')
        .map(q=>q.items[0].reading)).size,4);
      for (const q of selected) {
        for (const [index,part] of (q.items || q.pair || [q]).entries()) {
          const text = q.context ? q.context.filter(item => typeof item === 'string').join('') :
            (part.before || '') + (part.after || '') + (part.practiceCue ? '' : part.cue || '');
          if (part.type === 'handwriting' && !part.givenKanji) assert.ok(!text.includes(part.answer),q.id);
          if (shared.has(q.id) && part.choices) {
            const choices = shared.get(q.id)[index];
            assert.equal(new Set(choices).size,10,q.id);
            assert.ok(choices.includes(part.answer),q.id);
          }
        }
      }
      const readings = Map.groupBy(selected.filter(q => q.sectionId === 'relations' ||
        (grade === '7' && q.sectionId === 'antonym')),q=>q.sampleGroup);
      for (const rows of readings.values()) assert.equal(new Set(rows.map(q => q.reading)).size,5);
      if (grade === '5') assert.ok(selected.filter(q=>q.sectionId==='sound-pair').every(q=>/^\p{Script=Han}{2}$/u.test(q.word)));
    }
  }
});

test('7級の熟語は各候補を両側に当てはめても別の既知語が成立しない',() => {
  const bank = read('../kanken7/data/questions.json');
  const dictionary = new Set(Object.values(glyphs).flatMap(glyph => glyph.words.map(word=>word.word)));
  for (const word of ['遠望','望遠','算計','雪球','千手','本島']) dictionary.add(word);
  for (const q of bank.questions.filter(q=>q.sectionId==='compound' && q.examOnly)) {
    for (const part of q.items) {
      dictionary.add(part.word.replace('□',part.answer));
      const candidates = part.choices.filter(letter=>dictionary.has(part.word.replace('□',letter)));
      assert.deepEqual(candidates,[part.answer],q.id+' '+part.word);
      assert.equal(markReading(part,part.answer).status,'correct');
    }
  }
});

test('6級の熟語は二組のどの組み合わせでも同音の別解を候補に入れない',() => {
  const bank = read('../kanken6/data/questions.json');
  const groups = bank.questions.filter(q => q.sectionId === 'compound' && q.sharedReading);
  const alternative = new Map([
    ['カン',['感光']],['シン',['前信']],['セイ',['性理']],['セン',['千手']],['トウ',['本島']]
  ]);
  for (const [index,first] of groups.entries()) for (const second of groups.slice(index+1)) {
    const shared = sharedExamChoices([first,second],bank);
    for (const group of [first,second]) for (const [partIndex,part] of group.items.entries()) {
      const options = shared.get(group.id)[partIndex];
      const formed = options.map(letter => part.word.replace('□',letter));
      assert.equal(new Set(options).size,10,group.id);
      assert.ok(options.includes(part.answer),group.id);
      assert.ok(formed.every(word => !(alternative.get(group.sharedReading) || []).includes(word)),group.id);
      assert.equal(markReading(part,part.answer).status,'correct');
    }
  }
});


test('6級の同音・同訓異字はシード459を含めて異なる読みの4組を作れる',() => {
  const raw = read('../kanken6/data/questions.json');
  const bank = expandGradePools(expandMockBank(addPracticeContent(raw,curriculum),curriculum),curriculum);
  const supplemental = bank.questions.find(q=>q.id === 'k6-mock-expansion-homophone-sei');
  assert.deepEqual(supplemental.items.map(part=>part.answer),['製','静','清']);
  assert.ok(supplemental.targetChars.every(char=>glyphs[char]?.grade <= bank.schoolGrade));
  const lexicon = Object.values(glyphs).flatMap(glyph=>glyph.words);
  for (const [reading,pattern,word] of [
    ['てせい',/^手\p{Unified_Ideograph}$/u,'手製'],
    ['せいし',/^\p{Unified_Ideograph}止$/u,'静止'],
    ['せいりゅう',/^\p{Unified_Ideograph}流$/u,'清流']
  ]) {
    const matches = new Set(lexicon.filter(entry=>entry.reading === reading && pattern.test(entry.word))
      .map(entry=>entry.word));
    assert.deepEqual([...matches],[word]);
  }
  const triples = new Set();
  for (let initial=1; initial<=1200; initial++) {
    let seed=initial;
    const random = ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
    const paper = mockQuestions(bank,random,'current');
    const groups = paper.filter(q=>q.sectionId === 'homophone');
    assert.deepEqual(groups.map(q=>q.items.length),[2,2,2,3],String(initial));
    assert.equal(new Set(groups.map(q=>q.groupKey)).size,4,String(initial));
    assert.equal(new Set(groups.flatMap(q=>q.items.map(part=>part.answer))).size,9,String(initial));
    triples.add(groups.at(-1).id);
    const marks = paper.map(q=>({sectionId:q.sectionId,marks:(q.items || [q]).map(()=>({status:'correct'}))}));
    const totals = scoreRows(marks,bank);
    assert.equal(totals.find(total=>total.id === 'homophone').possible,18);
    assert.equal(totals.reduce((sum,total)=>sum+total.points,0),200);
  }
  assert.equal(triples.size,4);
  assert.ok(triples.has(supplemental.id));
});

test('grade two added spelling formats have in-scope handwriting and distinct mock prompts',()=>{
  const additions=gradeTwoPractice.filter(q=>q.id.includes('-format-depth-'));
  assert.equal(additions.length,24);
  assert.equal(additions.flatMap(q=>q.items||[q]).length,30);
  assert.equal(new Set(gradeTwoPractice.map(q=>q.id)).size,gradeTwoPractice.length);
  const four=read('../kanken/data/upper-allocation.json')['4'];
  const allocation=[3,'pre2',2].flatMap(g=>[...read('../kanken'+(g==='pre2'?'-pre2':g)+'/data/allocation.json')]);
  const characters=new Set([...Object.keys(glyphs),...four,...allocation]);
  const tier2Paths=read('../kanken2/data/paths.json');
  const pre2Paths=read('../kanken-pre2/data/paths.json');
  const fixed=gradeTwoPapers.flatMap(p=>p.questions);
  const seen=exposureIndex(fixed.map(q=>[q.id,questionFingerprints(q)]));
  for(const q of additions){
    assert.equal(q.set,2,q.id);
    assert.equal(q.practiceOnly,true,q.id);
    assert.ok(!seen.has(q.id,questionFingerprints(q)),q.id);
    for(const part of q.items||[q]){
      const context=(part.before||'')+(part.after||'')+(part.word||'');
      assert.ok(han(context+part.answer).every(char=>characters.has(char)),q.id);
      assert.ok([...part.answer].every(char=>(glyphs[char]?.paths||tier2Paths[char]||pre2Paths[char])?.length),q.id);
      if(q.sectionId==='correction'){
        const [wrong,right]=part.answer;
        assert.equal([...context].filter(c=>c===wrong).length,1,q.id);
        assert.ok(!context.includes(right),q.id);
      }else{
        assert.ok(!context.includes(part.answer),q.id);
      }
    }
    if(q.items){
      assert.equal(q.items[0].reading,q.items[1].reading,q.id);
      assert.notEqual(q.items[0].answer,q.items[1].answer,q.id);
    }
  }
});

test('grade four practices three official formats with single answers and distinct fixed-paper prompts',async()=>{
  const [{grade4PracticeFormats:rows},{validateGrade4Questions},
    {grade4MockQuestions},{secondGrade4Paper},{thirdGrade4Paper},{exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken4/grade4-practice-formats.mjs'),import('../kanken4/grade4-validation.mjs'),
    import('../kanken4/grade4-mock-questions.mjs'),import('../kanken4/grade4-mock-paper2.mjs'),
    import('../kanken4/grade4-mock-paper3.mjs'),import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const scope=new Set([...Object.keys(glyphs),...read('../kanken/data/upper-allocation.json')['4']]);
  const paths=Object.assign({},...['kanjivg-paths','kanjivg-practice-expansion','kanjivg-practice-batch2',
    'kanjivg-practice-batch3','kanjivg-practice-coverage'].map(name=>read('../kanken4/data/'+name+'.json')));
  validateGrade4Questions(rows,scope,char=>glyphs[char]?.paths||paths[char]||[]);
  assert.equal(rows.length,35);
  const papers=[grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions].flat();
  const known=exposureIndex(papers.map(q=>[q.id,questionFingerprints(q)]));
  const words=new Set(papers.filter(q=>q.word).map(q=>q.sectionId+'/'+q.word));
  const structured=Map.groupBy(rows.filter(q=>q.sectionId==='structure'),q=>q.set);
  for(const set of structured.values()) assert.equal(new Set(set.map(q=>q.answer)).size,5);
  for(const q of rows){
    assert.ok(q.practiceOnly&&!known.has(q.id,questionFingerprints(q)),q.id);
    assert.ok(!q.word||!words.has(q.sectionId+'/'+q.word),q.id);
    if(q.choices) assert.equal(q.choices.filter(value=>markReading(q,value).status==='correct').length,1,q.id);
    if(q.kanaTail) assert.ok(q.reading.endsWith(q.kanaTail)&&!(q.before+q.after).includes(q.answer),q.id);
  }
});

test('grades three and four add scoped practice for the remaining question types',async()=>{
  const [{grade3PracticeExtra},{grade4PracticeExtra},{validateGrade4Questions},
    {firstGrade3Paper},{secondGrade3Paper},{thirdGrade3Paper},
    {grade4MockQuestions},{secondGrade4Paper},{thirdGrade4Paper},
    {exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken3/practice-extra.mjs'),import('../kanken4/grade4-practice-extra.mjs'),
    import('../kanken4/grade4-validation.mjs'),import('../kanken3/questions.mjs'),
    import('../kanken3/paper2.mjs'),import('../kanken3/paper3.mjs'),import('../kanken4/grade4-mock-questions.mjs'),
    import('../kanken4/grade4-mock-paper2.mjs'),import('../kanken4/grade4-mock-paper3.mjs'),
    import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const grade4=[...Object.keys(glyphs),...read('../kanken/data/upper-allocation.json')['4']];
  const matches = (grade, names) => Object.assign({},...names.map(name=>read('../kanken'+grade+'/data/'+name+'.json')));
  const paths3=matches(3,['kanjivg-paths','kanjivg-practice-expansion-paths','kanjivg-practice-coverage-paths']);
  const paths4=matches(4,['kanjivg-paths','kanjivg-practice-expansion','kanjivg-practice-batch2','kanjivg-practice-batch3','kanjivg-practice-coverage']);
  const groups=[
    {rows:grade3PracticeExtra,count:42,scope:new Set([...grade4,...read('../kanken3/data/allocation.json')]),paths:paths3,
      paper:[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions)},
    {rows:grade4PracticeExtra,count:32,scope:new Set(grade4),paths:paths4,
      paper:[grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions].flat()},
  ];
  validateGrade4Questions(grade4PracticeExtra,groups[1].scope,c=>glyphs[c]?.paths||paths4[c]||[]);
  for(const {rows,count,scope,paths,paper} of groups){
    assert.equal(rows.length,count);
    const prior=exposureIndex(paper.map(q=>[q.id,questionFingerprints(q)]));
    const words=new Set(paper.filter(q=>q.word).map(q=>q.sectionId+'/'+q.word));
    for(const q of rows){
      const context=(q.word||'')+(q.before||'')+(q.after||'');
      assert.ok(han(context+q.answer+(q.choices||[]).join('')).every(c=>scope.has(c)),q.id);
      assert.ok(q.practiceOnly&&!prior.has(q.id,questionFingerprints(q)),q.id);
      assert.ok(!q.word||!words.has(q.sectionId+'/'+q.word),q.id);
      prior.add(q.id,questionFingerprints(q));
      if(q.word) words.add(q.sectionId+'/'+q.word);
      if(q.type==='handwriting'){
        assert.ok([...q.answer].every(c=>(glyphs[c]?.paths||paths[c])?.length),q.id);
      }
      if(q.sectionId==='relations'){
        assert.equal(q.kanaBank.length,new Set(q.kanaBank).size,q.id);
        assert.equal(q.kanaBank.filter(reading=>reading===q.reading).length,1,q.id);
        assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal([...q.word].filter(c=>c===wrong).length,1,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
      if(q.choices) assert.equal(q.choices.filter(c=>markReading(q,c).status==='correct').length,1,q.id);
      if(q.words){
        assert.equal(q.words.length,3,q.id);
        assert.ok(q.words.every(word=>[...word].filter(char=>char==='□').length===1),q.id);
      }
    }
  }
});

test('pre-two spelling and grade-two lexical sets stay inside grade and outside fixed papers',async()=>{
  const [{practiceItems:pre},{practiceItems:two},{papers:prePapers},{papers:twoPapers}, {exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken-pre2/practice.mjs'),import('../kanken2/practice.mjs'),import('../kanken-pre2/papers.mjs'),import('../kanken2/papers.mjs'),
    import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const common=[...Object.keys(glyphs),...read('../kanken/data/upper-allocation.json')['4'],
    ...read('../kanken3/data/allocation.json'),...read('../kanken-pre2/data/allocation.json')];
  const prePaths=read('../kanken-pre2/data/paths.json'), twoPaths={...prePaths,...read('../kanken2/data/paths.json')};
  for(const [all,papers,tag,count,scope,paths] of [
    [pre,prePapers,'-spelling-',24,new Set(common),prePaths],
    [two,twoPapers,'-lexical-',23,new Set([...common,...read('../kanken2/data/allocation.json')]),twoPaths],
  ]){
    const newRows=all.filter(q=>q.id.includes(tag));
    assert.equal(newRows.length,count);
    assert.equal(new Set(all.map(q=>q.id)).size,all.length);
    const fixed=papers.flatMap(p=>p.questions);
    const known=exposureIndex(fixed.map(q=>[q.id,questionFingerprints(q)]));
    const words=new Set(fixed.filter(q=>q.word).map(q=>q.sectionId+'/'+q.word));
    const structures=Map.groupBy(newRows.filter(q=>q.sectionId==='structure'),q=>q.set);
    for(const set of structures.values()) assert.equal(new Set(set.map(q=>q.answer)).size,5);
    for(const q of newRows){
      const context=(q.word||'')+(q.before||'')+(q.after||'');
      assert.ok(q.practiceOnly&&!known.has(q.id,questionFingerprints(q)),q.id);
      assert.ok(!q.word||!words.has(q.sectionId+'/'+q.word),q.id);
      known.add(q.id,questionFingerprints(q));
      if(q.word) words.add(q.sectionId+'/'+q.word);
      assert.ok(han(context+(q.type==='handwriting'?q.answer:'')).every(c=>scope.has(c)),q.id);
      if(q.type==='handwriting'){
        assert.ok([...q.answer].every(c=>(glyphs[c]?.paths||paths[c])?.length),q.id);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal([...q.word].filter(c=>c===wrong).length,1,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }else if(q.kanaTail){
        assert.ok(q.reading.endsWith(q.kanaTail)&&!context.includes(q.answer),q.id);
      }else if(q.sectionId==='relations'){
        assert.equal(q.kanaBank.length,new Set(q.kanaBank).size,q.id);
        assert.equal(q.kanaBank.filter(reading=>reading===q.reading).length,1,q.id);
        assert.ok(!context.includes(q.answer),q.id);
      }else{
        assert.equal(q.choices.filter(c=>markReading(q,c).status==='correct').length,1,q.id);
      }
    }
  }
});

test('pre-one dictionary practice keeps the fixed papers separate and keeps selectable sets valid',async()=>{
  const [{practiceItems,mockPapers,practiceSections},{exposureIndex,questionFingerprints}]=await Promise.all([
    import('../kanken-pre1/questions.mjs'),import('../kanken/shared/kanken-unseen.mjs'),
  ]);
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-dictionary-'));
  assert.equal(added.length,88);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
  const old=practiceItems.filter(q=>!q.practiceOnly);
  const fixed=mockPapers.flatMap(p=>p.questions);
  assert.deepEqual(mockPapers.map(p=>p.questions.reduce((n,q)=>n+(q.items?.length||1),0)),[130,130,130]);
  const existing=exposureIndex([...old,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const seen=exposureIndex();
  const targets=new Set([...old,...fixed].flatMap(q=>(q.items||[q]).flatMap(p=>[p.target,p.idiomWord,p.type==='handwriting'?p.answer:null])).filter(Boolean));
  for(const q of added){
    assert.ok(!existing.has(q.id,questionFingerprints(q)),q.id);
    assert.ok(practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.explanation&&!q.examOnly,q.id);
    assert.ok(!targets.has(q.target||q.idiomWord||q.practiceWord),q.id);
    const fingerprints=questionFingerprints(q).filter(([kind])=>q.sectionId!=='article-read'||kind!=='sentence');
    // Passage sets deliberately share their paragraph, but their reading slots differ.
    assert.ok(!seen.has(q.id,fingerprints),q.id);
    seen.add(q.id,fingerprints);
    if(q.choices){
      assert.equal(new Set(q.choices).size,3,q.id);
      assert.equal(q.choices.filter(c=>markReading(q,c).status==='correct').length,1,q.id);
      assert.ok(!q.choices.some(c=>c.includes(q.word)),q.id);
    }
    if(q.acceptedReadings) assert.equal(new Set(q.acceptedReadings).size,q.acceptedReadings.length,q.id);
    if(q.kanaBank) assert.ok(q.kanaBank.length===4&&q.kanaBank.filter(c=>c.replace(/[〈〉]/gu,'')===q.idiomWord).length===1,q.id);
  }
  const meaningSets=Map.groupBy(added.filter(q=>q.sectionId==='four-kanji'),q=>q.set);
  for(const set of meaningSets.values()) assert.equal(new Set(set.map(q=>q.answer)).size,set.length);
});

test('pre-one depth sets add reviewed writing and vocabulary without exposing the fixed papers',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-depth-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,group])=>[id,group.length])),{
    'sentence-writing':18,common:13,relations:14,'four-kanji':18,proverbs:7,'article-write':9,'article-read':9,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-depth-')&&!q.id.startsWith('kp1-breadth-')&&!q.id.startsWith('kp1-context-')&&!q.id.startsWith('kp1-characters-')&&!q.id.startsWith('kp1-paired-')&&!q.id.startsWith('kp1-rare-')&&!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const papers=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...papers].map(q=>[q.id,questionFingerprints(q)]));
  const addedIndex=exposureIndex();
  for(const q of added){
    assert.ok(q.practiceOnly && q.explanation && practiceSections.some(s=>s.id===q.sectionId),q.id);
    const fingerprints=questionFingerprints(q);
    assert.ok(!existing.has(q.id,fingerprints),q.id);
    // Intentionally shared passages still have separate answer slots.
    const unique=q.sectionId.startsWith('article-') ? fingerprints.filter(([key])=>key!=='sentence') : fingerprints;
    assert.ok(unique.length && !addedIndex.has(q.id,unique),q.id);
    addedIndex.add(q.id,unique);
    if(q.type==='handwriting'){
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      for(const char of q.answer) assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
      if(q.sectionId==='sentence-writing'||q.sectionId==='article-write'){
        assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      }
    }else{
      assert.equal(markReading(q,q.answer).status,'correct',q.id);
      assert.equal(markReading(q,'あいうえお').status,'wrong',q.id);
    }
  }
  const oldSets=Map.groupBy(prior,q=>q.sectionId);
  for(const q of added) assert.ok(q.set>Math.max(...oldSets.get(q.sectionId).map(old=>old.set)),q.id);
  const variant=added.find(q=>q.answer==='遥');
  assert.equal(variant.after.startsWith('か'),true);
  assert.match(variant.explanation,/遙か/u);
});

test('pre-one contextual readings accept both attested variants without changing the canonical answers',async()=>{
  const {practiceItems}=await import('../kanken-pre1/questions.mjs');
  const targets=[
    ['kp1-dictionary-article-read-09','汀','みぎわ','なぎさ','しおさい'],
    ['kp1-dictionary-article-read-11','葦','あし','よし','すすき'],
    ['kp1-breadth-article-read-01','氷柱','つらら','ひょうちゅう','つゆ'],
    ['kp1-breadth-article-read-05','斑','むら','まだら','もよう'],
  ];
  for(const [id,target,canonical,alias,wrong] of targets){
    const q=practiceItems.find(q=>q.id===id);
    assert.ok(q,id);
    assert.equal(q.target,target,id);
    assert.equal(q.answer,canonical,id);
    assert.equal(markReading(q,canonical).status,'correct',id);
    assert.deepEqual(q.acceptedReadings,[alias],id);
    assert.equal(markReading(q,wrong).status,'wrong',id);
  }
});

test('pre-one breadth adds independent practice in correction, on-kun and passage formats',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-breadth-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,group])=>[id,group.length])),{
    correction:24,onkun:28,outside:9,jukujikun:6,'article-write':6,'article-read':6,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-breadth-')&&!q.id.startsWith('kp1-context-')&&!q.id.startsWith('kp1-characters-')&&!q.id.startsWith('kp1-paired-')&&!q.id.startsWith('kp1-rare-')&&!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const baseline=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const setFloor=Map.groupBy(prior,q=>q.sectionId);
  for(const q of added){
    assert.ok(q.practiceOnly && q.explanation && practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...setFloor.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!baseline.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-') ? signatures.filter(([key])=>key!=='sentence') : signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.sectionId==='correction'){
      const [wrong,right]=q.answer;
      assert.equal(q.word.split(wrong).length,2,q.id);
      assert.ok(wrong!==right&&q.boxes===2,q.id);
      assert.equal(confirmWriting(right,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
    }
    if(q.sectionId==='onkun'){
      assert.deepEqual(q.items.map(p=>p.target.includes(q.targetChar)),[true,true],q.id);
      const [on,kun]=q.items;
      assert.ok(on.target.length>1&&kun.target===q.targetChar,q.id);
      for(const part of q.items){
        assert.equal(markReading(part,part.answer).status,'correct',q.id);
        assert.equal(markReading(part,'あいうえお').status,'wrong',q.id);
      }
    }
    if(q.sectionId==='article-write') assert.ok(!(q.before+q.after).includes(q.answer),q.id);
  }
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
  assert.ok(fixed.every(q=>!q.practiceOnly));
});

test('pre-one contextual sets expand both passage skills and keep clue groups independent of mocks',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-context-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,group])=>[id,group.length])),{
    common:13,relations:12,proverbs:9,'four-kanji':24,'article-write':12,'article-read':12,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-context-')&&!q.id.startsWith('kp1-characters-')&&!q.id.startsWith('kp1-paired-')&&!q.id.startsWith('kp1-rare-')&&!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const priorKeys=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const priorSets=Map.groupBy(prior,q=>q.sectionId);
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...priorSets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!priorKeys.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-') ? signatures.filter(([key])=>key!=='sentence') : signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
    }else{
      assert.equal(markReading(q,q.answer).status,'correct',q.id);
    }
    if(q.sectionId==='article-write') assert.ok(!(q.before+q.after).includes(q.answer),q.id);
  }
  const sets=Map.groupBy(added,q=>q.sectionId+'/'+q.set);
  for(const group of sets.values()){
    const first=group[0];
    if(first.kanaBank){
      assert.equal(first.kanaBank.length,group.length,first.id);
      assert.equal(new Set(first.kanaBank).size,group.length,first.id);
    }
    if(first.sectionId.startsWith('article-')){
      assert.equal(new Set(group.map(q=>q.before.split('\n')[0])).size,1,first.id);
      assert.equal(group.length,3,first.id);
    }
  }
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one direct-character practice introduces reviewed targets with stable scoring and isolated papers',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-characters-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,group])=>[id,group.length])),{
    'sentence-writing':42,reading:41,outside:7,correction:7,'article-write':6,'article-read':6,
  });
  const baseline=practiceItems.filter(q=>!q.id.startsWith('kp1-characters-')&&!q.id.startsWith('kp1-paired-')&&!q.id.startsWith('kp1-rare-')&&!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const indexed=exposureIndex([...baseline,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const priorSets=Map.groupBy(baseline,q=>q.sectionId);
  for(const q of added){
    assert.ok(q.practiceOnly && q.explanation && practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...priorSets.get(q.sectionId).map(p=>p.set)),q.id);
    const keys=questionFingerprints(q);
    assert.ok(!indexed.has(q.id,keys),q.id);
    const own=q.sectionId.startsWith('article-')?keys.filter(([key])=>key!=='sentence'):keys;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      for(const char of q.answer)
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
      if(q.before != null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      assert.equal(markReading(q,q.answer).status,'correct',q.id);
    }
  }
  const variant=added.find(q=>q.target==='窄む');
  assert.deepEqual(variant.acceptedReadings,['つぼむ']);
  const lamp=added.find(q=>q.target==='灯火');
  assert.deepEqual(lamp.acceptedReadings,['ともしび']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired-literacy adds independent coverage while preserving the established question format',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-paired-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':29,reading:62,outside:2,'article-write':6,'article-read':6,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-paired-')&&!q.id.startsWith('kp1-rare-')&&!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer)
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
    }else{
      assert.equal(markReading(q,q.answer).status,'correct',q.id);
    }
  }
  for(const [word,alternate] of [['希う','ねがう'],['朱色','しゅしょく']]){
    assert.deepEqual(added.find(q=>q.target===word).acceptedReadings,[alternate],word);
  }
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one rare-character practice covers both passage skills and keeps added stroke references local to practice',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const additional=data('../kanken-pre1/data/rare-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const otherPaths={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json')};
  assert.equal(Object.keys(additional).length,65);
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-rare-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':50,reading:7,outside:2,'article-write':6,'article-read':6,
    proverbs:9,'four-kanji':16,jukujikun:5,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-rare-')&&!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||otherPaths[char]||additional[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(additional[char]) used.add(char);
      }
    }else{
      assert.equal(markReading(q,q.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(additional).sort());
  for(const [char,strokes] of Object.entries(additional)){
    assert.ok(!curriculum[char]?.paths?.length&&!otherPaths[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one extends uncommon vocabulary with attested readings and writing guides used only in practice',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/nonstandard-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json')};
  assert.equal(Object.keys(guides).length,39);
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-longform-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':41,reading:51,outside:4,'article-write':9,'article-read':9,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-longform-')&&!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      assert.equal(markReading(q,q.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  for(const [word,other] of [['閏月','じゅんげつ'],['笈摺','おいずり']]){
    assert.deepEqual(added.find(q=>q.target===word).acceptedReadings,[other],word);
  }
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one adds varied practice formats with separate question histories and verified writing guides',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/format-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-formats-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':14,reading:7,outside:1,correction:15,'article-write':6,'article-read':6,
    onkun:22,relations:11,proverbs:8,'four-kanji':20,jukujikun:9,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-formats-')&&!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
      if(q.sectionId==='onkun'){
        assert.equal(q.items.length,2,q.id);
        assert.equal(q.items[1].target,q.targetChar,q.id);
      }
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  for(const [word,other] of [['海象','かいぞう'],['東風','とうふう']]){
    assert.deepEqual(added.find(q=>q.target===word).acceptedReadings,[other],word);
  }
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one contextual practice preserves isolated mocks and accepts contextual readings',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/balanced-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-balanced-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':9,reading:12,outside:2,'article-write':5,'article-read':5,
    common:10,relations:4,proverbs:6,'four-kanji':10,jukujikun:6,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-balanced-')&&!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const flexible=added.find(q=>q.target==='歪む');
  assert.deepEqual(flexible.acceptedReadings,['ひずむ','いがむ']);
  assert.equal(markReading(flexible,'よろめく').status,'wrong');
  assert.deepEqual(added.find(q=>q.target==='鶏冠').acceptedReadings,['けいかん']);
  assert.match(added.find(q=>q.answer==='蚕豆').explanation,/空豆/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one cross-skill practice uses independent sets and proper correction and reading targets',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/cross-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-cross-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':36,reading:30,outside:3,correction:5,'article-write':7,'article-read':4,
    relations:5,proverbs:3,'four-kanji':10,jukujikun:2,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-cross-')&&!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const alternate=added.find(q=>q.target==='茸狩り');
  assert.deepEqual(alternate.acceptedReadings,['たけがり']);
  assert.equal(markReading(alternate,'きのこがり').status,'correct');
  assert.equal(markReading(alternate,'たけのこがり').status,'wrong');
  assert.match(added.find(q=>q.answer==='甘薯').explanation,/甘藷/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one contextual reading distinguishes on-kun pairs and preserves writing review',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/meaning-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-meaning-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':24,reading:20,outside:2,'article-write':7,'article-read':4,
    onkun:23,proverbs:1,'four-kanji':10,
  });
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-meaning-')&&!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
      if(q.sectionId==='onkun'){
        const [on,kun]=q.items;
        assert.equal(q.items.length,2,q.id);
        assert.ok(on.target.includes(q.targetChar),q.id);
        assert.equal(kun.target,q.targetChar,q.id);
        assert.ok(kun.after.trim(),q.id);
        assert.equal(markReading(on,kun.answer).status,'wrong',q.id);
        assert.equal(markReading(kun,on.answer).status,'wrong',q.id);
      }
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const alternate=added.find(q=>q.target==='反駁');
  assert.deepEqual(alternate.acceptedReadings,['はんぱく']);
  assert.equal(markReading(alternate,'はんばく').status,'correct');
  assert.equal(markReading(alternate,'はんぱつ').status,'wrong');
  assert.match(added.find(q=>q.answer==='窪').explanation,/凹む/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one contextual exercises preserve independent mocks and complete four-option practice sets',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/contextual-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-contextual-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':19,reading:25,outside:4,'article-write':6,'article-read':4,
    relations:6,'four-kanji':12,
  });
  const repaired=[
    ['kp1-balanced-relations-04','relations',15,'類義語'],
    ['kp1-cross-relations-01','relations',16,'対義語'],
    ['kp1-meaning-four-kanji-05','four-kanji',31,'completion'],
    ['kp1-meaning-four-kanji-10','four-kanji',33,'meaning'],
  ];
  for(const [id,section,set,kind] of repaired){
    const rows=practiceItems.filter(q=>q.sectionId===section&&q.set===set);
    assert.equal(rows.length,4,id);
    assert.ok(rows.some(q=>q.id===id),id);
    assert.ok(rows.every(q=>(q.sampleGroup||q.subtype)===kind),id);
    const candidates=rows.map(q=>kind==='meaning'?q.idiomWord:q.reading||q.explanation.match(/空欄の読み：([^）]+)/u)?.[1]);
    const bank=rows[0].kanaBank.map(option=>option.replace(/[〈〉]/gu,''));
    assert.equal(new Set(bank).size,4,id);
    for(const row of rows) assert.deepEqual(row.kanaBank,rows[0].kanaBank,row.id);
    if(kind==='completion'){
      const meanings=practiceItems.filter(q=>q.sectionId===section&&q.set===33);
      assert.deepEqual(new Set(bank),new Set(meanings.map(q=>q.answer)),id);
    }else{
      assert.deepEqual(new Set(bank),new Set(candidates),id);
    }
  }
  const proverb=practiceItems.find(q=>q.id==='kp1-meaning-proverbs-01');
  assert.equal(proverb.answer,'蒔');
  assert.match(proverb.explanation,/播かぬ種は生えぬ/u);
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-contextual-')&&!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    if(!q.id.startsWith('kp1-contextual-repair-')) assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const alternate=added.find(q=>q.target==='口腔');
  assert.deepEqual(alternate.acceptedReadings,['こうこう']);
  assert.equal(markReading(alternate,'こうくう').status,'correct');
  assert.equal(markReading(alternate,'くうこう').status,'wrong');
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one contextual vocabulary adds complete option sets and isolated writing guides',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/register-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-register-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':20,reading:15,outside:1,'article-write':6,'article-read':3,
    common:7,correction:5,'four-kanji':10,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=5);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-register-')&&!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const alternate=added.find(q=>q.target==='剰え');
  assert.deepEqual(alternate.acceptedReadings,['あまっさえ']);
  assert.equal(markReading(alternate,'あまつさえ').status,'correct');
  assert.equal(markReading(alternate,'あまつざえ').status,'wrong');
  assert.match(added.find(q=>q.answer==='日蝕').explanation,/日食/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one reinforcement keeps relationship and idiom options distinct and preserves practice histories',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/reinforcement-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-reinforcement-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':14,reading:11,outside:3,'article-write':4,'article-read':4,
    relations:10,proverbs:5,jukujikun:2,'four-kanji':12,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
    if(rows[0].sectionId==='relations'){
      assert.equal(new Set(rows.map(q=>q.sampleGroup)).size,1);
      assert.deepEqual(new Set(bank),new Set(rows.map(q=>q.reading)));
    }
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-reinforcement-')&&!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const alternate=added.find(q=>q.target==='凹み');
  assert.deepEqual(alternate.acceptedReadings,['くぼみ']);
  assert.equal(markReading(alternate,'へこみ').status,'correct');
  assert.equal(markReading(alternate,'ふくらみ').status,'wrong');
  assert.match(added.find(q=>q.answer==='内壕').explanation,/内堀/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one applied vocabulary preserves practice histories and gives each group distinct candidates',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/applied-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-applied-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':14,reading:8,outside:3,'article-write':5,'article-read':4,
    relations:7,proverbs:5,jukujikun:3,'four-kanji':14,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
    if(rows[0].sectionId==='relations'){
      assert.equal(new Set(rows.map(q=>q.sampleGroup)).size,1);
      assert.deepEqual(new Set(bank),new Set(rows.map(q=>q.reading)));
    }
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-applied-')&&!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const alternate=added.find(q=>q.target==='落葉松');
  assert.deepEqual(alternate.acceptedReadings,['らくようしょう']);
  assert.equal(markReading(alternate,'からまつ').status,'correct');
  assert.equal(markReading(alternate,'おちばまつ').status,'wrong');
  assert.match(added.find(q=>q.answer==='柏手').explanation,/拍手/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one reading-writing exercises distinguish on-kun answers with isolated guides',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/readwrite-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-readwrite-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':11,reading:13,'article-write':4,'article-read':2,
    onkun:9,proverbs:4,'four-kanji':12,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-readwrite-')&&!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
      if(q.sectionId==='onkun'){
        const [on,kun]=q.items;
        assert.equal(q.items.length,2,q.id);
        assert.ok(on.target.includes(q.targetChar),q.id);
        assert.equal(kun.target,q.targetChar,q.id);
        assert.equal(markReading(on,kun.answer).status,'wrong',q.id);
        assert.equal(markReading(kun,on.answer).status,'wrong',q.id);
      }
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const navigation=added.find(q=>q.target==='水脈');
  assert.equal(markReading(navigation,'みお').status,'correct');
  assert.equal(markReading(navigation,'すいみゃく').status,'wrong');
  assert.match(added.find(q=>q.answer==='箆').explanation,/篦/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one literate practice scores contextual readings and verifies option groups',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/literate-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-literate-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':11,reading:15,outside:3,'article-write':5,'article-read':3,
    onkun:7,common:5,jukujikun:4,'four-kanji':16,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-literate-')&&!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
      if(q.sectionId==='onkun'){
        const [on,kun]=q.items;
        assert.equal(q.items.length,2,q.id);
        assert.ok(on.target.includes(q.targetChar),q.id);
        assert.equal(kun.target,q.targetChar,q.id);
        assert.equal(markReading(on,kun.answer).status,'wrong',q.id);
        assert.equal(markReading(kun,on.answer).status,'wrong',q.id);
      }
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const whiteHotWater=added.find(q=>q.target==='白湯');
  assert.deepEqual(whiteHotWater.acceptedReadings,['はくとう','しらゆ']);
  assert.equal(markReading(whiteHotWater,'さゆ').status,'correct');
  assert.equal(markReading(whiteHotWater,'ぱいたん').status,'wrong');
  assert.match(added.find(q=>q.answer==='無碍').explanation,/無礙/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one balanced coverage keeps mock data separate and validates correction prompts',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/balanced-coverage-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':12,reading:13,outside:2,'article-write':5,'article-read':4,
    common:7,correction:5,jukujikun:3,'four-kanji':10,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage-')&&!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  const flower=added.find(q=>q.target==='百日紅');
  assert.deepEqual(flower.acceptedReadings,['ひゃくじつこう']);
  assert.equal(markReading(flower,'さるすべり').status,'correct');
  assert.equal(markReading(flower,'さるなめし').status,'wrong');
  assert.match(added.find(q=>q.answer==='連繋').explanation,/連携/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one usage practice gives common-kanji sets unique clues and keeps mock data separate',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/usage-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-usage-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':13,reading:10,outside:1,'article-write':4,'article-read':4,
    common:8,correction:8,jukujikun:1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-usage-')&&!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,2);
  const shrine=added.find(q=>q.target==='磐座');
  assert.equal(markReading(shrine,'いわくら').status,'correct');
  assert.equal(markReading(shrine,'ばんざ').status,'wrong');
  const liken=added.find(q=>q.target==='准える');
  assert.equal(markReading(liken,'なぞらえる').status,'correct');
  assert.deepEqual(liken.acceptedReadings,['なずらえる']);
  assert.equal(markReading(liken,'そなえる').status,'wrong');
  assert.match(added.find(q=>q.answer==='贋金').explanation,/偽金/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one practical practice preserves mock isolation, option banks and alternate readings',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/practical-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-practical-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':28,reading:42,'article-write':4,'article-read':2,
    common:4,correction:8,jukujikun:5,'four-kanji':10,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-practical-')&&!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,3);
  const birch=added.find(q=>q.target==='白樺');
  assert.deepEqual(birch.acceptedReadings,['しらかんば']);
  assert.equal(markReading(birch,'しらかば').status,'correct');
  assert.equal(markReading(birch,'はくか').status,'wrong');
  assert.match(added.find(q=>q.answer==='棲息地').explanation,/生息地/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one varied practice preserves stable mocks and validates independent clue banks',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/varied-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-varied-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':29,reading:35,'article-write':5,'article-read':4,
    common:7,correction:8,jukujikun:6,'four-kanji':20,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-varied-')&&!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,6);
  const appointment=added.find(q=>q.target==='抜擢');
  assert.deepEqual(appointment.acceptedReadings,['ばったく']);
  assert.equal(markReading(appointment,'ばってき').status,'correct');
  assert.equal(markReading(appointment,'ばつてき').status,'wrong');
  assert.match(added.find(q=>q.answer==='編輯').explanation,/編集/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one extended practice preserves prior IDs and exercises contextual reading and correction',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/breadth2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-breadth2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':24,reading:31,'article-write':5,'article-read':4,
    common:5,correction:8,jukujikun:6,'four-kanji':18,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-breadth2-')&&!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,3);
  const dog=added.find(q=>q.target==='柴犬');
  assert.deepEqual(dog.acceptedReadings,['しばけん']);
  const propagation=added.find(q=>q.target==='伝播');
  assert.equal(markReading(propagation,'でんぱ').status,'correct');
  assert.equal(markReading(propagation,'でんぱん').status,'wrong');
  assert.match(added.find(q=>q.answer==='火焔').explanation,/火炎/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one range practice retains independent clue banks and authentic alternate readings',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/range-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-range-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':27,reading:31,'article-write':5,'article-read':4,
    common:4,correction:6,jukujikun:6,'four-kanji':12,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-range-')&&!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,3);
  const hammer=added.find(q=>q.target==='鉄鎚');
  assert.deepEqual(hammer.acceptedReadings,['かなづち']);
  assert.equal(markReading(hammer,'てっつい').status,'correct');
  assert.equal(markReading(hammer,'てつづち').status,'wrong');
  assert.match(added.find(q=>q.answer==='手頚').explanation,/手首/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one diverse practice keeps stable IDs and offers enough candidates for each skill',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/diverse-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-diverse-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':27,reading:28,'article-write':5,'article-read':4,
    common:5,correction:6,jukujikun:4,'four-kanji':8,relations:7,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-diverse-')&&!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const roof=added.find(q=>q.target==='裳階');
  assert.deepEqual(roof.acceptedReadings,['しょうかい']);
  assert.equal(markReading(roof,'もこし').status,'correct');
  assert.equal(markReading(roof,'もがい').status,'wrong');
  assert.match(added.find(q=>q.answer==='祐筆').explanation,/右筆/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one depth practice verifies distinct options and supported readings',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/depth2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-depth2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':29,reading:24,'article-write':5,'article-read':4,
    common:3,correction:6,jukujikun:3,'four-kanji':14,relations:8,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-depth2-')&&!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const sowing=added.find(q=>q.target==='直播');
  assert.deepEqual(sowing.acceptedReadings,['ちょくはん','じきまき']);
  assert.equal(markReading(sowing,'じかまき').status,'correct');
  assert.equal(markReading(sowing,'なおは').status,'wrong');
  assert.match(added.find(q=>q.answer==='元兇').explanation,/元凶/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one fluency practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/fluency-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-fluency-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':32,reading:21,'article-write':5,'article-read':4,
    common:3,correction:6,jukujikun:2,'four-kanji':10,relations:9,proverbs:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-fluency-')&&!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const bird=added.find(q=>q.target==='金糸雀');
  assert.deepEqual(bird.acceptedReadings,['きんしじゃく']);
  assert.equal(markReading(bird,'かなりあ').status,'correct');
  assert.equal(markReading(bird,'きんいとすずめ').status,'wrong');
  assert.match(added.find(q=>q.answer==='款待').explanation,/歓待/u);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one applied vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/applied2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-applied2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':33,reading:22,'article-write':5,'article-read':4,
    common:3,correction:6,jukujikun:2,'four-kanji':18,relations:7,proverbs:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-applied2-')&&!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const moon=added.find(q=>q.target==='望月');
  assert.deepEqual(moon.acceptedReadings,['ぼうげつ']);
  assert.equal(markReading(moon,'もちづき').status,'correct');
  assert.equal(markReading(moon,'のぞみづき').status,'wrong');
  const fraud=added.find(q=>q.target==='如何様');
  assert.equal(markReading(fraud,'いかよう').status,'wrong');
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one literacy practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/literacy-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-literacy-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':35,reading:30,'article-write':5,'article-read':4,
    common:5,correction:7,jukujikun:1,'four-kanji':20,relations:8,proverbs:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-literacy-')&&!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const lantern=added.find(q=>q.target==='行灯');
  assert.deepEqual(lantern.acceptedReadings,['あんどう','あんど']);
  assert.equal(markReading(lantern,'あんどん').status,'correct');
  assert.equal(markReading(lantern,'ゆとう').status,'wrong');
  const office=added.find(q=>q.target==='国府');
  assert.deepEqual(office.acceptedReadings,['こくぶ','こふ','こう']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one field vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/field-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-field-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':30,reading:29,'article-write':5,'article-read':4,
    common:4,correction:7,jukujikun:4,'four-kanji':8,relations:8,proverbs:2,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-field-')&&!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const insect=added.find(q=>q.target==='浮塵子');
  assert.deepEqual(insect.acceptedReadings,['ふじんし']);
  assert.equal(markReading(insect,'うんか').status,'correct');
  assert.equal(markReading(insect,'ふんじんこ').status,'wrong');
  const honorific=added.find(q=>q.target==='大人');
  assert.equal(markReading(honorific,'うし').status,'correct');
  assert.equal(markReading(honorific,'おとな').status,'wrong');
  const movement=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='摺');
  assert.deepEqual(movement.items.map(q=>q.answer),['しゅうどう','す']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one contextual expansion practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/context2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-context2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':31,reading:35,'article-write':5,'article-read':4,
    common:6,correction:7,jukujikun:4,'four-kanji':12,relations:9,proverbs:2,onkun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-context2-')&&!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const hinge=added.find(q=>q.target==='蝶番');
  assert.deepEqual(hinge.acceptedReadings,['ちょうばん']);
  assert.equal(markReading(hinge,'ちょうつがい').status,'correct');
  assert.equal(markReading(hinge,'せつごう').status,'wrong');
  const paper=added.find(q=>q.target==='色紙');
  assert.equal(markReading(paper,'いろがみ').status,'correct');
  assert.equal(markReading(paper,'しきし').status,'wrong');
  const tear=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='裂');
  assert.deepEqual(tear.items.map(q=>q.answer),['ぶんれつ','さ']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one applied reading and writing practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/transfer-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-transfer-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':27,reading:30,'article-write':4,'article-read':4,
    common:8,correction:8,jukujikun:3,'four-kanji':10,relations:9,proverbs:3,onkun:8,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-transfer-')&&!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,6);
  const purveyor=added.find(q=>q.target==='御用達');
  assert.deepEqual(purveyor.acceptedReadings,['ごようたつ','ごようだつ','ごようだち']);
  assert.equal(markReading(purveyor,'ごようたし').status,'correct');
  assert.equal(markReading(purveyor,'ごようとどけ').status,'wrong');
  const sauce=added.find(q=>q.target==='塩汁');
  assert.equal(markReading(sauce,'しょっつる').status,'correct');
  assert.equal(markReading(sauce,'しおじる').status,'wrong');
  const manufacture=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='繰');
  assert.deepEqual(manufacture.items.map(q=>q.answer),['そうし','く']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one extended language practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/horizon-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-horizon-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':26,reading:33,'article-write':5,'article-read':4,
    common:7,correction:4,jukujikun:2,'four-kanji':12,relations:9,proverbs:2,onkun:6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-horizon-')&&!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,6);
  const soil=added.find(q=>q.target==='客土');
  assert.deepEqual(soil.acceptedReadings,['かくど']);
  assert.equal(markReading(soil,'きゃくど').status,'correct');
  assert.equal(markReading(soil,'きゃくつち').status,'wrong');
  const details=added.find(q=>q.target==='細目');
  assert.equal(markReading(details,'さいもく').status,'correct');
  assert.equal(markReading(details,'ほそめ').status,'wrong');
  const plan=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='企');
  assert.deepEqual(plan.items.map(q=>q.answer),['きかく','くわだ']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one expanded coverage practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/reach-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-reach-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':27,reading:28,'article-write':5,'article-read':4,
    common:7,correction:4,jukujikun:2,'four-kanji':12,relations:9,proverbs:3,onkun:3,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-reach-')&&!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,6);
  const river=added.find(q=>q.target==='川面');
  assert.deepEqual(river.acceptedReadings,['かわづら','かわつら']);
  assert.equal(markReading(river,'かわも').status,'correct');
  assert.equal(markReading(river,'かわめん').status,'wrong');
  const soup=added.find(q=>q.target==='御田');
  assert.equal(markReading(soup,'おでん').status,'correct');
  assert.equal(markReading(soup,'おた').status,'wrong');
  const bow=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='射');
  assert.deepEqual(bow.items.map(q=>q.answer),['しゃしゅつ','い']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one depth-three practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/depth3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-depth3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':23,reading:26,'article-write':5,'article-read':4,
    common:8,correction:5,jukujikun:4,'four-kanji':16,relations:9,proverbs:2,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-depth3-')&&!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  const retiredCorrectionGuides=new Set(['悩','穐']);
  assert.deepEqual([...used].sort(),Object.keys(guides).filter(char=>!retiredCorrectionGuides.has(char)).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,8);
  const tower=added.find(q=>q.target==='鐘楼');
  assert.deepEqual(tower.acceptedReadings,['しゅろう']);
  assert.equal(markReading(tower,'しょうろう').status,'correct');
  assert.equal(markReading(tower,'かねろう').status,'wrong');
  const even=added.find(q=>q.sectionId==='article-read'&&q.target==='均一');
  assert.deepEqual(even.acceptedReadings,['きんいち']);
  const customer=added.find(q=>q.target==='一見');
  assert.equal(markReading(customer,'いちげん').status,'correct');
  assert.equal(markReading(customer,'いっけん').status,'wrong');
  const deposit=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='預');
  assert.deepEqual(deposit.items.map(q=>q.answer),['よたく','あず']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one nuance practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/nuance-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-nuance-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':30,reading:30,'article-write':6,'article-read':3,
    common:5,correction:6,jukujikun:7,'four-kanji':16,relations:7,proverbs:3,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-nuance-')&&!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const woodcutter=added.find(q=>q.target==='樵夫');
  assert.deepEqual(woodcutter.acceptedReadings,['きこり']);
  assert.equal(markReading(woodcutter,'しょうふ').status,'correct');
  assert.equal(markReading(woodcutter,'しょうぶ').status,'wrong');
  const fish=added.find(q=>q.target==='小女子');
  assert.equal(markReading(fish,'こうなご').status,'correct');
  assert.equal(markReading(fish,'しょうじょし').status,'wrong');
  const sharp=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='鋭');
  assert.deepEqual(sharp.items.map(q=>q.answer),['せいえい','するど']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one applied usage practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/application-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-application-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':24,reading:29,outside:5,'article-write':6,'article-read':3,
    common:7,correction:7,jukujikun:9,'four-kanji':14,relations:9,proverbs:4,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-application-')&&!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const letter=added.find(q=>q.sectionId==='outside'&&q.target==='認める');
  assert.equal(markReading(letter,'したためる').status,'correct');
  assert.equal(markReading(letter,'みとめる').status,'wrong');
  const insect=added.find(q=>q.sectionId==='jukujikun'&&q.target==='長吻虻');
  assert.equal(markReading(insect,'つりあぶ').status,'correct');
  assert.equal(markReading(insect,'ちょうふんあぶ').status,'wrong');
  const till=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='耕');
  assert.deepEqual(till.items.map(q=>q.answer),['こうさく','たがや']);
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired kanji practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/paired2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-paired2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':26,reading:30,outside:1,'article-write':6,'article-read':3,
    common:5,correction:5,jukujikun:7,'four-kanji':18,relations:11,proverbs:2,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-paired2-')&&!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const dynasty=added.find(q=>q.sectionId==='reading'&&q.target==='後晋');
  assert.equal(markReading(dynasty,'こうしん').status,'correct');
  assert.deepEqual(dynasty.acceptedReadings,['ごしん']);
  assert.equal(markReading(dynasty,'こうじん').status,'wrong');
  const peak=added.find(q=>q.sectionId==='sentence-writing'&&q.answer==='峯');
  assert.match(peak.explanation,/別の解答例は「峰」/u);
  const hearing=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='聴');
  assert.deepEqual(hearing.items.map(q=>q.answer),['ちょうかく','き']);
  assert.ok(!Object.hasOwn(guides,'菟'),'writing guide held until its stroke count is verified');
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one expanded formats practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/depth4-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-depth4-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':18,reading:15,outside:9,'article-write':7,'article-read':5,
    common:4,correction:5,jukujikun:6,'four-kanji':8,relations:10,proverbs:4,onkun:7,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-depth4-')&&!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const skull=added.find(q=>q.target==='頭蓋');
  assert.equal(markReading(skull,'ずがい').status,'correct');
  assert.deepEqual(skull.acceptedReadings,['とうがい']);
  assert.equal(markReading(skull,'ずかい').status,'wrong');
  const compass=added.find(q=>q.sectionId==='sentence-writing'&&q.answer==='艮');
  assert.match(compass.explanation,/別の解答例は「丑寅」/u);
  const cover=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='覆');
  assert.deepEqual(cover.items.map(q=>q.answer),['ふくど','おお']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one format balance practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/formats2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-formats2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':19,reading:16,outside:8,'article-write':6,'article-read':3,
    common:3,correction:6,jukujikun:7,'four-kanji':14,relations:11,proverbs:6,onkun:7,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-formats2-')&&!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const esteem=added.find(q=>q.sectionId==='outside'&&q.target==='尚ぶ');
  assert.equal(markReading(esteem,'たっとぶ').status,'correct');
  assert.deepEqual(esteem.acceptedReadings,['とうとぶ']);
  assert.equal(markReading(esteem,'しょうぶ').status,'wrong');
  const plant=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='栽');
  assert.deepEqual(plant.items.map(q=>q.answer),['さいしょく','う']);
  const learning=added.find(q=>q.sectionId==='proverbs'&&q.answer==='温');
  assert.equal(learning.reading,'たず');
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one context and format practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/context3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-context3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':16,reading:14,outside:7,'article-write':10,'article-read':5,
    common:3,correction:5,jukujikun:10,'four-kanji':20,relations:7,proverbs:4,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-context3-')&&!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const ginkgo=added.find(q=>q.sectionId==='jukujikun'&&q.target==='銀杏');
  assert.equal(markReading(ginkgo,'いちょう').status,'correct');
  assert.equal(markReading(ginkgo,'ぎんなん').status,'wrong');
  const pause=added.find(q=>q.sectionId==='jukujikun'&&q.target==='一寸');
  assert.equal(markReading(pause,'ちょっと').status,'correct');
  assert.equal(markReading(pause,'いっすん').status,'wrong');
  const ornament=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='飾');
  assert.deepEqual(ornament.items.map(q=>q.answer),['しゅうしょく','かざ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one reading and form variety practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/forms3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-forms3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':13,reading:21,outside:6,'article-write':6,'article-read':3,
    common:9,correction:5,jukujikun:8,'four-kanji':18,relations:10,proverbs:3,onkun:7,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-forms3-')&&!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const mountainPath=added.find(q=>q.target==='岨道');
  assert.equal(markReading(mountainPath,'そわみち').status,'correct');
  assert.deepEqual(mountainPath.acceptedReadings,['そばみち']);
  assert.equal(markReading(mountainPath,'そじ').status,'wrong');
  const riceRack=added.find(q=>q.sectionId==='jukujikun'&&q.target==='稲架');
  assert.equal(markReading(riceRack,'はさ').status,'correct');
  assert.deepEqual(riceRack.acceptedReadings,['はざ']);
  const blow=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='鼓');
  assert.deepEqual(blow.items.map(q=>q.answer),['こどう','つづみ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one literary and practical usage keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/usage2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-usage2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':15,reading:14,outside:21,'article-write':6,'article-read':3,
    common:4,correction:7,jukujikun:3,'four-kanji':6,relations:6,proverbs:7,onkun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-usage2-')&&!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const title=added.find(q=>q.target==='称える');
  assert.equal(markReading(title,'たたえる').status,'correct');
  assert.equal(markReading(title,'となえる').status,'wrong');
  const outdoorTea=added.find(q=>q.sectionId==='jukujikun'&&q.target==='野点');
  assert.equal(markReading(outdoorTea,'のだて').status,'correct');
  assert.equal(markReading(outdoorTea,'のてん').status,'wrong');
  const exhaust=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='尽');
  assert.deepEqual(exhaust.items.map(q=>q.answer),['じんりょく','つ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one lexical and documentary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/lexical3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-lexical3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':22,reading:15,outside:15,'article-write':6,'article-read':3,
    common:5,correction:11,jukujikun:3,'four-kanji':8,relations:8,proverbs:7,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-lexical3-')&&!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  const retiredCorrectionGuides=new Set(['互']);
  assert.deepEqual([...used].sort(),Object.keys(guides).filter(char=>!retiredCorrectionGuides.has(char)).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const sand=added.find(q=>q.target==='白砂');
  assert.equal(markReading(sand,'はくさ').status,'correct');
  assert.deepEqual(sand.acceptedReadings,['しらすな','はくしゃ']);
  assert.equal(markReading(sand,'はくすな').status,'wrong');
  const owl=added.find(q=>q.sectionId==='jukujikun'&&q.target==='木菟');
  assert.equal(markReading(owl,'みみずく').status,'correct');
  assert.deepEqual(owl.acceptedReadings,['ずく']);
  assert.equal(markReading(owl,'もくと').status,'wrong');
  const craftsman=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='匠');
  assert.deepEqual(craftsman.items.map(q=>q.answer),['いしょう','たくみ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one mixed-format practice and alternate readings keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/practice4-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-practice4-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':19,reading:14,outside:12,'article-write':6,'article-read':3,
    common:8,correction:7,jukujikun:5,'four-kanji':6,relations:9,proverbs:7,onkun:3,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-practice4-')&&!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const zodiac=added.find(q=>q.target==='干支');
  assert.equal(markReading(zodiac,'えと').status,'correct');
  assert.deepEqual(zodiac.acceptedReadings,['かんし']);
  assert.equal(markReading(zodiac,'かんしん').status,'wrong');
  const warmWater=added.find(q=>q.sectionId==='jukujikun'&&q.target==='微温湯');
  assert.equal(markReading(warmWater,'ぬるまゆ').status,'correct');
  assert.deepEqual(warmWater.acceptedReadings,['ぬるゆ','びおんとう']);
  assert.equal(markReading(warmWater,'びおんゆ').status,'wrong');
  const serve=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='侍');
  assert.deepEqual(serve.items.map(q=>q.answer),['じじゅう','はべ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one source-checked practice and two-way coverage keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/mastery-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-mastery-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':19,reading:10,outside:11,'article-write':6,'article-read':3,
    common:6,correction:7,jukujikun:5,'four-kanji':12,relations:10,proverbs:10,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-mastery-')&&!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const moon=added.find(q=>q.target==='水無月');
  assert.equal(markReading(moon,'みなづき').status,'correct');
  assert.deepEqual(moon.acceptedReadings,['みなつき']);
  assert.equal(markReading(moon,'みむつき').status,'wrong');
  const stone=added.find(q=>q.target==='独鈷石');
  assert.equal(markReading(stone,'とっこいし').status,'correct');
  assert.equal(markReading(stone,'どっこせき').status,'wrong');
  const close=added.find(q=>q.answer==='逼');
  assert.equal(close.reading,'せま');
  assert.match(close.after,/^る」/u);
  const palm=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='掌');
  assert.deepEqual(palm.items.map(q=>q.answer),['しょうちゅう','つかさど']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one balanced practice with contextual variants keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/breadth3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-breadth3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':33,reading:13,outside:11,'article-write':6,'article-read':3,
    common:5,correction:5,jukujikun:2,'four-kanji':8,relations:7,proverbs:11,onkun:6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-breadth3-')&&!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  const retiredCorrectionGuides=new Set(['替']);
  assert.deepEqual([...used].sort(),Object.keys(guides).filter(char=>!retiredCorrectionGuides.has(char)).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const moon=added.find(q=>q.target==='文月');
  assert.equal(markReading(moon,'ふみづき').status,'correct');
  assert.deepEqual(moon.acceptedReadings,['ふづき','ふつき','ふんづき']);
  assert.equal(markReading(moon,'ぶんづき').status,'wrong');
  const mountain=added.find(q=>q.target==='岱宗');
  assert.equal(markReading(mountain,'たいそう').status,'correct');
  assert.equal(markReading(mountain,'だいしゅう').status,'wrong');
  const reeds=added.find(q=>q.target==='葦原');
  assert.deepEqual(reeds.acceptedReadings,['あしわら','よしわら']);
  const bell=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='鐘');
  assert.deepEqual(bell.items.map(q=>q.answer),['しょうこ','かね']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one practice guides load on demand and preserve source priority under retry',async()=>{
  const {createPracticeGuideLoader}=await import('../kanken-pre1/practice-guide-loader.mjs');
  const calls=[];
  let allowFirst;
  const blocked=new Promise(resolve=>{allowFirst=resolve;});
  const load=createPracticeGuideLoader(['first','later','broken'],async file=>{
    calls.push('read:'+file);
    if(file==='first') await blocked;
    if(file!=='later') throw Error('fixture 404');
    return {友:['later'],和:['fallback']};
  },async file=>{
    calls.push('retry:'+file);
    if(file==='broken') throw Error('fixture 404');
    return {友:['preferred']};
  });
  assert.deepEqual(calls,[]);
  const preferred=load('友');
  const fallback=load('和');
  assert.deepEqual(calls,['read:first','read:later','read:broken']);
  allowFirst();
  assert.deepEqual(await preferred,['preferred']);
  assert.deepEqual(await fallback,['fallback']);
  assert.deepEqual(await load('無'),[]);
  assert.deepEqual(await load('友'),['preferred']);
  assert.deepEqual(calls.sort(),['read:broken','read:first','read:later','retry:broken','retry:first']);
});

test('pre-one precision practice and contextual readings keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/precision-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-precision-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':26,reading:12,outside:10,'article-write':6,'article-read':3,
    common:5,correction:5,jukujikun:4,'four-kanji':6,relations:8,proverbs:7,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-precision-')&&!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const waxTree=added.find(q=>q.target==='黄櫨');
  assert.equal(markReading(waxTree,'はぜ').status,'correct');
  assert.deepEqual(waxTree.acceptedReadings,['はぜのき','こうろ']);
  assert.equal(markReading(waxTree,'おうろ').status,'wrong');
  const bundle=added.find(q=>q.target==='梱');
  assert.equal(markReading(bundle,'こり').status,'correct');
  assert.equal(markReading(bundle,'こん').status,'wrong');
  const reminisce=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='懐');
  assert.deepEqual(reminisce.items.map(q=>q.answer),['じゅっかい','なつ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one literacy practice with distinct variants keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/literacy2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-literacy2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':25,reading:20,outside:8,'article-write':6,'article-read':3,
    common:6,correction:5,jukujikun:4,'four-kanji':10,relations:9,proverbs:8,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-literacy2-')&&!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const blade=added.find(q=>q.target==='白刃');
  assert.equal(markReading(blade,'はくじん').status,'correct');
  assert.deepEqual(blade.acceptedReadings,['しらは']);
  assert.equal(markReading(blade,'しろは').status,'wrong');
  const rock=added.find(q=>q.target==='閃緑岩');
  assert.equal(markReading(rock,'せんりょくがん').status,'correct');
  assert.equal(markReading(rock,'ぜんりょくがん').status,'wrong');
  const easy=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='霧');
  assert.deepEqual(easy.items.map(q=>q.answer),['ふんむ','きり']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one breadth practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/breadth4-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-breadth4-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':19,reading:15,outside:7,'article-write':6,'article-read':3,
    common:4,correction:8,jukujikun:4,'four-kanji':12,relations:8,proverbs:5,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-breadth4-')&&!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const ground=added.find(q=>q.target==='荒地');
  assert.deepEqual(ground.acceptedReadings,['こうち']);
  assert.equal(markReading(ground,'あれち').status,'correct');
  assert.equal(markReading(ground,'あれじ').status,'wrong');
  const bird=added.find(q=>q.target==='斑鳩');
  assert.equal(markReading(bird,'いかる').status,'correct');
  assert.equal(markReading(bird,'いかるが').status,'wrong');
  const hair=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='髪');
  assert.deepEqual(hair.items.map(q=>q.answer),['とうはつ','かみ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one field and craft practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/depth5-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-depth5-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':22,reading:30,outside:2,'article-write':6,'article-read':3,
    common:5,correction:6,jukujikun:2,'four-kanji':14,relations:6,proverbs:5,onkun:7,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-depth5-')&&!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  const retiredCorrectionGuides=new Set(['窒']);
  assert.deepEqual([...used].sort(),Object.keys(guides).filter(char=>!retiredCorrectionGuides.has(char)).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const furrow=added.find(q=>q.target==='田畝');
  assert.deepEqual(furrow.acceptedReadings,['でんぼ']);
  assert.equal(markReading(furrow,'でんぽ').status,'correct');
  assert.equal(markReading(furrow,'てんぽ').status,'wrong');
  const pollen=added.find(q=>q.target==='雄蕊');
  assert.deepEqual(pollen.acceptedReadings,['ゆうずい']);
  const weir=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='築');
  assert.deepEqual(weir.items.map(q=>q.answer),['ちくてい','きず']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one local history and natural vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/extension-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-extension-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':18,reading:17,outside:3,'article-write':5,'article-read':3,
    common:6,correction:4,jukujikun:3,'four-kanji':20,relations:7,proverbs:7,onkun:11,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-extension-')&&!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const statue=added.find(q=>q.target==='石仏');
  assert.deepEqual(statue.acceptedReadings,['いしぼとけ']);
  assert.equal(markReading(statue,'せきぶつ').status,'correct');
  assert.equal(markReading(statue,'せきぶっ').status,'wrong');
  const construction=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='建');
  assert.deepEqual(construction.items.map(q=>q.answer),['こんりゅう','た']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one everyday terms and first-level kanji practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/lexical4-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-lexical4-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':25,reading:16,outside:2,'article-write':5,'article-read':3,
    common:4,correction:5,jukujikun:5,'four-kanji':18,relations:7,proverbs:6,onkun:6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-lexical4-')&&!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const dependency=added.find(q=>q.target==='依存症');
  assert.deepEqual(dependency.acceptedReadings,['いそんしょう']);
  assert.equal(markReading(dependency,'いぞんしょう').status,'correct');
  assert.equal(markReading(dependency,'いそうしょう').status,'wrong');
  const freezing=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='凍');
  assert.deepEqual(freezing.items.map(q=>q.answer),['とうけつ','こお']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one vocabulary and contextual reading practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/context4-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-context4-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':22,reading:19,outside:4,'article-write':3,'article-read':3,
    common:4,correction:7,jukujikun:4,'four-kanji':24,relations:7,proverbs:3,onkun:6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-context4-')&&!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const overlap=added.find(q=>q.target==='重複');
  assert.deepEqual(overlap.acceptedReadings,['じゅうふく']);
  assert.equal(markReading(overlap,'ちょうふく').status,'correct');
  assert.equal(markReading(overlap,'じゅうぷく').status,'wrong');
  const handshake=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='握');
  assert.deepEqual(handshake.items.map(q=>q.answer),['あくしゅ','にぎ']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one technological vocabulary and idiom practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/precision2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-precision2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':16,reading:20,outside:2,'article-write':3,'article-read':3,
    common:5,correction:5,jukujikun:3,'four-kanji':28,relations:7,proverbs:3,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-precision2-')&&!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const painted=added.find(q=>q.target==='彩色');
  assert.deepEqual(painted.acceptedReadings,['さいしょく']);
  assert.equal(markReading(painted,'さいしき').status,'correct');
  assert.equal(markReading(painted,'さいしっく').status,'wrong');
  const delay=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='遅');
  assert.deepEqual(delay.items.map(q=>q.answer),['ちえん','おく']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one contextual writing and field vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/consolidation-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-consolidation-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':21,reading:25,outside:2,'article-write':3,'article-read':3,
    common:3,correction:8,jukujikun:3,'four-kanji':22,relations:9,proverbs:4,onkun:5,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-consolidation-')&&!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const groundwater=added.find(q=>q.target==='伏流水');
  assert.equal(markReading(groundwater,'ふくりゅうすい').status,'correct');
  assert.equal(markReading(groundwater,'ふたりゅうすい').status,'wrong');
  const sprinkling=added.find(q=>q.answer==='水撒');
  assert.equal(sprinkling.boxes,2);
  assert.equal(sprinkling.reading,'みずま');
  assert.match(sprinkling.after,/^き/u);
  const guideReading=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='導');
  assert.deepEqual(guideReading.items.map(q=>q.answer),['しどう','みちび']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one two-way character and everyday vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/variety2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-variety2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':23,reading:25,outside:3,'article-write':5,'article-read':3,
    common:4,correction:8,jukujikun:4,'four-kanji':20,relations:9,proverbs:3,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-variety2-')&&!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,7);
  const frown=added.find(q=>q.target==='渋面');
  assert.deepEqual(frown.acceptedReadings,['しぶづら','しぶつら','しぶっつら']);
  assert.equal(markReading(frown,'じゅうめん').status,'correct');
  assert.equal(markReading(frown,'じゅめん').status,'wrong');
  const boxwood=added.find(q=>q.answer==='柘植');
  assert.equal(boxwood.boxes,2);
  assert.match(boxwood.explanation,/黄楊/u);
  const writing=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='執');
  assert.deepEqual(writing.items.map(q=>q.answer),['しっぴつ','と']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one character coverage and field vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/field2-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-field2-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':27,reading:28,outside:2,'article-write':4,'article-read':3,
    common:4,correction:3,jukujikun:2,'four-kanji':10,relations:9,proverbs:3,onkun:4,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-field2-')&&!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const deity=added.find(q=>q.target==='海神');
  assert.deepEqual(deity.acceptedReadings,['わだつみ','かいじん']);
  assert.equal(markReading(deity,'わたつみ').status,'correct');
  assert.equal(markReading(deity,'かいしん').status,'wrong');
  const woodcutter=added.find(q=>q.answer==='樵夫');
  assert.equal(woodcutter.boxes,2);
  assert.match(woodcutter.explanation,/山で木を切って/u);
  const obstacle=added.find(q=>q.sectionId==='onkun'&&q.targetChar==='妨');
  assert.deepEqual(obstacle.items.map(q=>q.answer),['ぼうがい','さまた']);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one correction keeps the original question IDs and uses context-specific homophones',async()=>{
  const {practiceItems}=await import('../kanken-pre1/questions.mjs');
  const examples=[
    ['kp1-consolidation-correction-02','判囲','判範','範囲','はんい'],
    ['kp1-precision2-correction-05','阻成','阻組','組成','そせい'],
    ['kp1-context4-correction-02','琉子','琉粒','粒子','りゅうし'],
    ['kp1-lexical4-correction-03','接嫡','嫡着','接着','せっちゃく'],
  ];
  for(const [id,misspelling,answer,word,reading] of examples){
    const item=practiceItems.find(q=>q.id===id);
    assert.equal(item.sectionId,'correction');
    assert.equal(item.answer,answer);
    assert.equal(item.word.split(misspelling).length,2);
    assert.ok(item.explanation.includes(word+'（'+reading+'）'));
    assert.equal(item.boxes,2);
  }
  const coating=practiceItems.find(q=>q.sectionId==='correction'&&q.word.includes('皮漠'));
  assert.equal(coating.answer,'漠膜');
  assert.ok(coating.explanation.includes('皮膜（ひまく）'));
});

test('pre-one craft and everyday vocabulary practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/craft-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-craft-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':27,reading:36,outside:2,'article-write':3,'article-read':3,
    common:4,correction:4,jukujikun:1,'four-kanji':10,relations:8,proverbs:1,onkun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-craft-')&&!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const lantern=added.find(q=>q.answer==='舷灯');
  assert.equal(lantern.boxes,2);
  assert.match(lantern.explanation,/船の左右/u);
  const powder=added.find(q=>q.target==='澱粉');
  assert.equal(markReading(powder,'でんぷん').status,'correct');
  assert.equal(markReading(powder,'でんふん').status,'wrong');
  const exercise=added.find(q=>q.sectionId==='correction'&&q.answer==='両良');
  assert.match(exercise.word,/改両/u);
  assert.match(exercise.explanation,/改良（かいりょう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one two-way coverage and field terminology practice keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/botany-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-botany-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':29,reading:40,outside:2,'article-write':3,'article-read':4,
    common:3,correction:3,jukujikun:1,'four-kanji':8,relations:7,onkun:1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-botany-')&&!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const paste=added.find(q=>q.answer==='澱粉糊');
  assert.equal(paste.boxes,3);
  assert.match(paste.explanation,/でんぷんのり/u);
  const maple=added.find(q=>q.target==='唐楓');
  assert.equal(markReading(maple,'とうかえで').status,'correct');
  assert.equal(markReading(maple,'とうかえて').status,'wrong');
  const diagnostic=added.find(q=>q.sectionId==='correction'&&q.answer==='恩温');
  assert.match(diagnostic.word,/検恩/u);
  assert.match(diagnostic.explanation,/検温（けんおん）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one reading distinctions and varied usage keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/varied3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-varied3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':34,reading:33,outside:2,'article-write':3,'article-read':3,
    common:4,correction:5,jukujikun:1,'four-kanji':8,relations:7,proverbs:2,onkun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-varied3-')&&!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const chain=added.find(q=>q.target==='錨鎖');
  assert.equal(markReading(chain,'びょうさ').status,'correct');
  assert.equal(markReading(chain,'びょうざ').status,'wrong');
  const patience=added.find(q=>q.target==='堪える');
  assert.equal(patience.answer,'こらえる');
  assert.deepEqual(patience.acceptedReadings,['たえる']);
  const exercise=added.find(q=>q.sectionId==='correction'&&q.answer==='粛縮');
  assert.match(exercise.word,/凝粛/u);
  assert.match(exercise.explanation,/凝縮（ぎょうしゅく）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one gap-focused reading and writing keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/repair-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-repair-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':33,reading:34,outside:2,'article-write':3,'article-read':3,
    common:3,correction:5,jukujikun:1,'four-kanji':6,relations:10,proverbs:2,onkun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-repair-')&&!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const birth=added.find(q=>q.target==='初産');
  assert.equal(markReading(birth,'ういざん').status,'correct');
  assert.deepEqual(birth.acceptedReadings,['しょさん']);
  const spine=added.find(q=>q.answer==='脊椎');
  assert.equal(spine.boxes,2);
  assert.match(spine.explanation,/せきつい/u);
  const exercise=added.find(q=>q.sectionId==='correction'&&q.answer==='副復');
  assert.match(exercise.word,/副旧/u);
  assert.match(exercise.explanation,/復旧（ふっきゅう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one targeted coverage and reading variants keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/balance3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-balance3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':33,reading:34,outside:2,'article-write':3,'article-read':3,
    common:3,correction:3,'four-kanji':8,relations:7,proverbs:1,onkun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-balance3-')&&!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const cousin=added.find(q=>q.target==='従兄');
  assert.equal(markReading(cousin,'いとこ').status,'correct');
  assert.deepEqual(cousin.acceptedReadings,['じゅうけい']);
  const pursuit=added.find(q=>q.answer==='夙夜');
  assert.equal(pursuit.boxes,2);
  assert.match(pursuit.explanation,/しゅくや/u);
  const stone=added.find(q=>q.sectionId==='correction'&&q.answer==='阻礎');
  assert.match(stone.word,/阻石/u);
  assert.match(stone.explanation,/礎石（そせき）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one one-sided gaps and attested reading variants keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/paired3-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-paired3-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':31,reading:44,outside:3,'article-write':3,'article-read':3,
    common:5,correction:2,'four-kanji':8,relations:6,proverbs:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-paired3-')&&!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,5);
  const fields=added.find(q=>q.target==='田畑');
  assert.equal(markReading(fields,'たはた').status,'correct');
  assert.deepEqual(fields.acceptedReadings,['でんぱた','たはたけ','でんばた']);
  const exercise=added.find(q=>q.sectionId==='correction'&&q.answer==='方報');
  assert.match(exercise.word,/情方/u);
  assert.match(exercise.explanation,/情報（じょうほう）/u);
  const travel=added.find(q=>q.answer==='旅券');
  assert.equal(travel.boxes,2);
  assert.match(travel.explanation,/りょけん/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one reading and writing gaps use attested vocabulary and compatible practice sets keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage4-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage4-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':38,reading:40,outside:4,correction:1,'article-write':1,'article-read':3,
    common:3,relations:3,'four-kanji':6,onkun:2,jukujikun:2,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage4-')&&!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,4);
  const machine=added.find(q=>q.target==='洗濯機');
  assert.equal(markReading(machine,'せんたくき').status,'correct');
  assert.deepEqual(machine.acceptedReadings,['せんたっき']);
  assert.notEqual(markReading(machine,'せんたき').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='接設');
  assert.match(correction.word,/増接/u);
  assert.match(correction.explanation,/増設（ぞうせつ）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one directional coverage and contextual vocabulary practice keep distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage5-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage5-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':35,reading:54,outside:3,correction:1,'article-write':1,'article-read':1,
    relations:3,'four-kanji':6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage5-')&&!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,3);
  const solitary=added.find(q=>q.target==='寂しい');
  assert.equal(markReading(solitary,'さびしい').status,'correct');
  assert.deepEqual(solitary.acceptedReadings,['さみしい']);
  assert.notEqual(markReading(solitary,'さばしい').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='新診');
  assert.match(correction.word,/往新/u);
  assert.match(correction.explanation,/往診（おうしん）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one gap-focused reading and writing sets keep distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage6-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage6-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':41,reading:52,correction:2,'article-write':1,'article-read':1,
    relations:3,'four-kanji':6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage6-')&&!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,3);
  const respect=added.find(q=>q.target==='尊ぶ');
  assert.equal(markReading(respect,'とうとぶ').status,'correct');
  assert.deepEqual(respect.acceptedReadings,['たっとぶ']);
  assert.notEqual(markReading(respect,'たつとぶ').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='項考');
  assert.match(correction.word,/参項/u);
  assert.match(correction.explanation,/参考（さんこう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired practice for previously untested characters keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage7-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage7-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':53,reading:43,correction:2,'article-write':1,'article-read':1,
    'four-kanji':6,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage7-')&&!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,2);
  const pairedTargets='個君塾寮悠憲救汎看硫硬禁箇純翌膝買貿';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>q.sectionId==='reading'&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>q.sectionId==='sentence-writing'&&q.answer.includes(char)),char+' writing');
  }
  const nextMorning=added.find(q=>q.target==='翌朝');
  assert.equal(markReading(nextMorning,'よくあさ').status,'correct');
  assert.deepEqual(nextMorning.acceptedReadings,['よくちょう']);
  assert.notEqual(markReading(nextMorning,'よっちょう').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='腺線');
  assert.match(correction.word,/白腺/u);
  assert.match(correction.explanation,/白線（はくせん）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one directional gaps and newly paired targets keep distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage8-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage8-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':57,reading:41,correction:1,'article-write':1,'article-read':1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage8-')&&!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='倍吐嚇壮姿島抵招捜揮欲祉票窒肋胃腎腺誕貞販賠酬陥魅';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>q.sectionId==='sentence-writing'&&q.answer.includes(char)),char+' writing');
  }
  const summerWind=added.find(q=>q.target==='青嵐');
  assert.equal(markReading(summerWind,'あおあらし').status,'correct');
  assert.deepEqual(summerWind.acceptedReadings,['せいらん']);
  assert.notEqual(markReading(summerWind,'あおらん').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='葬送');
  assert.match(correction.word,/返葬/u);
  assert.match(correction.explanation,/返送（へんそう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one remaining reading gaps and new contextual pairs keep distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage9-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage9-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':65,reading:37,correction:1,'article-write':1,'article-read':1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage9-')&&!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='京各含喩嫁嫌孝巡帝幸恋愉憎曜枚欺毎汽沖烈痴瞬秀臣臭般詐誉豪輝附韓項駐';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>q.sectionId==='sentence-writing'&&q.answer.includes(char)),char+' writing');
  }
  const twinkle=added.find(q=>q.target==='瞬く');
  assert.equal(markReading(twinkle,'またたく').status,'correct');
  assert.notEqual(markReading(twinkle,'またぐ').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='妖用');
  assert.match(correction.word,/引妖/u);
  assert.match(correction.explanation,/引用（いんよう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired practice and remaining writing gaps keep distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage10-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json'),...data('../kanken-pre1/data/coverage9-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage10-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':64,reading:41,correction:1,'article-write':1,'article-read':1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage10-')&&!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='伺侶俊偵傑冥凄刑剖叫堀塑墜娘婿宰幻悟慨杉棺洪渦猫痘癖皿菊虜褐覇該謎謹貪超逝遜郊酪錠顎';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>['sentence-writing','article-write'].includes(q.sectionId)&&q.answer.includes(char)),char+' writing');
  }
  const reward=added.find(q=>q.target==='冥利');
  assert.equal(markReading(reward,'みょうり').status,'correct');
  assert.notEqual(markReading(reward,'めり').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='壇暖');
  assert.match(correction.word,/温壇/u);
  assert.match(correction.explanation,/温暖（おんだん）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired practice for previously untested targets keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage11-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json'),...data('../kanken-pre1/data/coverage9-paths.json'),...data('../kanken-pre1/data/coverage10-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage11-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':50,reading:51,correction:3,'article-write':1,'article-read':1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage11-')&&!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='侯卜哲唯嘘噂坪堕墾央恣悦慄憧憬戚披拶挨捉搭斤斬昭曽殉浦牲犠男畔畿祥秒稗紬紳紹肱膿茨虐蚤裸謬賭跨践踪酉阜頃餌';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>['sentence-writing','article-write'].includes(q.sectionId)&&q.answer.includes(char)),char+' writing');
  }
  const descendant=added.find(q=>q.target==='曽孫');
  assert.equal(markReading(descendant,'ひまご').status,'correct');
  assert.deepEqual(descendant.acceptedReadings,['ひひこ','ひこまご']);
  assert.notEqual(markReading(descendant,'ひひまご').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='口航');
  assert.match(correction.word,/運口/u);
  assert.match(correction.explanation,/運航（うんこう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired practice for new technical and everyday uses keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage12-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json'),...data('../kanken-pre1/data/coverage9-paths.json'),...data('../kanken-pre1/data/coverage10-paths.json'),...data('../kanken-pre1/data/coverage11-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage12-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':52,reading:51,correction:1,'article-write':1,'article-read':1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage12-')&&!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='俺億凶勺咲坂埼壬奴嫡尉岡崎庚彰拷挟曖曹殴涯滝澄痔痢癌粁粍糎絞聾肢芦芯葎蔀蕪蛮詫誰諜迭逮遁釦阪雰靖鴫';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>['sentence-writing','article-write'].includes(q.sectionId)&&q.answer.includes(char)),char+' writing');
  }
  const birth=added.find(q=>q.target==='嫡出');
  assert.equal(markReading(birth,'ちゃくしゅつ').status,'correct');
  assert.deepEqual(birth.acceptedReadings,['てきしゅつ']);
  assert.notEqual(markReading(birth,'ちゃくで').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='互護');
  assert.match(correction.word,/保互/u);
  assert.match(correction.explanation,/保護（ほご）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired practice with historical and natural-history examples keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage13-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json'),...data('../kanken-pre1/data/coverage9-paths.json'),...data('../kanken-pre1/data/coverage10-paths.json'),...data('../kanken-pre1/data/coverage11-paths.json'),...data('../kanken-pre1/data/coverage12-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage13-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':52,reading:53,correction:1,'article-write':1,'article-read':1,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage13-')&&!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='丙丞亥亨僕儲劾哉喋噸姐娠媛嶋弐惧或拳晃桝桧椛榛槻樗橡浩浬潅燦甥甫硲穆竃竺筑苓荏萱薮貰郁釧銃錮陛頰騨鴎鵡麿黛';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>['sentence-writing','article-write'].includes(q.sectionId)&&q.answer.includes(char)),char+' writing');
  }
  const calendar=added.find(q=>q.target==='己亥');
  assert.equal(markReading(calendar,'きがい').status,'correct');
  assert.deepEqual(calendar.acceptedReadings,['つちのとい']);
  assert.notEqual(markReading(calendar,'きがき').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='笑衝');
  assert.match(correction.word,/緩笑/u);
  assert.match(correction.explanation,/緩衝（かんしょう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one paired practice for newly covered uncommon glyphs keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage14-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json'),...data('../kanken-pre1/data/coverage9-paths.json'),...data('../kanken-pre1/data/coverage10-paths.json'),...data('../kanken-pre1/data/coverage11-paths.json'),...data('../kanken-pre1/data/coverage12-paths.json'),...data('../kanken-pre1/data/coverage13-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage14-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':49,reading:55,correction:3,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage14-')&&!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const pairedTargets='亙凌匪吋哩唖妾姦娃宕巽廠廼悌惇惟戊戎朕桓汝淫渥湘灘狙猷玲瑛畷矧碩祁禎秦肇舛荊蔚虞覗諌賎這酋釆鉦鎗鑓';
  for(const char of pairedTargets){
    assert.ok(added.some(q=>['reading','article-read'].includes(q.sectionId)&&q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>['sentence-writing','article-write'].includes(q.sectionId)&&q.answer.includes(char)),char+' writing');
  }
  const rapids=added.find(q=>q.target==='急灘');
  assert.equal(markReading(rapids,'きゅうなん').status,'correct');
  assert.deepEqual(rapids.acceptedReadings,['きゅうだん']);
  assert.notEqual(markReading(rapids,'きゅうたん').status,'correct');
  const correction=added.find(q=>q.sectionId==='correction'&&q.answer==='焦礁');
  assert.match(correction.word,/環焦/u);
  assert.match(correction.explanation,/環礁（かんしょう）/u);
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('pre-one last coverage batch for names, historical vocabulary and single-character writing keeps distinct options, contextual readings and mock isolation',async()=>{
  const {practiceItems,mockPapers,practiceSections}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const data=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const guides=data('../kanken-pre1/data/coverage15-paths.json');
  const curriculum=data('../data/curriculum.json').glyphs;
  const oldGuides={...data('../kanken-pre1/data/paths.json'),...data('../kanken-pre2/data/paths.json'),
    ...data('../kanken2/data/paths.json'),...data('../kanken-pre1/data/rare-paths.json'),
    ...data('../kanken-pre1/data/nonstandard-paths.json'),...data('../kanken-pre1/data/format-paths.json'),...data('../kanken-pre1/data/balanced-paths.json'),...data('../kanken-pre1/data/cross-paths.json'),...data('../kanken-pre1/data/meaning-paths.json'),...data('../kanken-pre1/data/contextual-paths.json'),...data('../kanken-pre1/data/register-paths.json'),...data('../kanken-pre1/data/reinforcement-paths.json'),...data('../kanken-pre1/data/applied-paths.json'),...data('../kanken-pre1/data/readwrite-paths.json'),...data('../kanken-pre1/data/literate-paths.json'),...data('../kanken-pre1/data/balanced-coverage-paths.json'),...data('../kanken-pre1/data/usage-paths.json'),...data('../kanken-pre1/data/practical-paths.json'),...data('../kanken-pre1/data/varied-paths.json'),...data('../kanken-pre1/data/breadth2-paths.json'),...data('../kanken-pre1/data/range-paths.json'),...data('../kanken-pre1/data/diverse-paths.json'),...data('../kanken-pre1/data/depth2-paths.json'),...data('../kanken-pre1/data/fluency-paths.json'),...data('../kanken-pre1/data/applied2-paths.json'),...data('../kanken-pre1/data/literacy-paths.json'),...data('../kanken-pre1/data/field-paths.json'),...data('../kanken-pre1/data/context2-paths.json'),...data('../kanken-pre1/data/transfer-paths.json'),...data('../kanken-pre1/data/horizon-paths.json'),...data('../kanken-pre1/data/reach-paths.json'),...data('../kanken-pre1/data/depth3-paths.json'),...data('../kanken-pre1/data/nuance-paths.json'),...data('../kanken-pre1/data/application-paths.json'),...data('../kanken-pre1/data/paired2-paths.json'),...data('../kanken-pre1/data/depth4-paths.json'),...data('../kanken-pre1/data/formats2-paths.json'),...data('../kanken-pre1/data/context3-paths.json'),...data('../kanken-pre1/data/forms3-paths.json'),...data('../kanken-pre1/data/usage2-paths.json'),...data('../kanken-pre1/data/lexical3-paths.json'),...data('../kanken-pre1/data/practice4-paths.json'),...data('../kanken-pre1/data/mastery-paths.json'),...data('../kanken-pre1/data/breadth3-paths.json'),...data('../kanken-pre1/data/precision-paths.json'),...data('../kanken-pre1/data/literacy2-paths.json'),...data('../kanken-pre1/data/breadth4-paths.json'),...data('../kanken-pre1/data/depth5-paths.json'),...data('../kanken-pre1/data/extension-paths.json'),...data('../kanken-pre1/data/lexical4-paths.json'),...data('../kanken-pre1/data/context4-paths.json'),...data('../kanken-pre1/data/precision2-paths.json'),...data('../kanken-pre1/data/consolidation-paths.json'),...data('../kanken-pre1/data/variety2-paths.json'),...data('../kanken-pre1/data/field2-paths.json'),...data('../kanken-pre1/data/craft-paths.json'),...data('../kanken-pre1/data/botany-paths.json'),...data('../kanken-pre1/data/varied3-paths.json'),...data('../kanken-pre1/data/repair-paths.json'),...data('../kanken-pre1/data/balance3-paths.json'),...data('../kanken-pre1/data/paired3-paths.json'),...data('../kanken-pre1/data/coverage4-paths.json'),...data('../kanken-pre1/data/coverage5-paths.json'),...data('../kanken-pre1/data/coverage6-paths.json'),...data('../kanken-pre1/data/coverage7-paths.json'),...data('../kanken-pre1/data/coverage8-paths.json'),...data('../kanken-pre1/data/coverage9-paths.json'),...data('../kanken-pre1/data/coverage10-paths.json'),...data('../kanken-pre1/data/coverage11-paths.json'),...data('../kanken-pre1/data/coverage12-paths.json'),...data('../kanken-pre1/data/coverage13-paths.json'),...data('../kanken-pre1/data/coverage14-paths.json')};
  const added=practiceItems.filter(q=>q.id.startsWith('kp1-coverage15-'));
  assert.deepEqual(Object.fromEntries([...Map.groupBy(added,q=>q.sectionId)].map(([id,rows])=>[id,rows.length])),{
    'sentence-writing':48,reading:31,
  });
  const clueGroups=Map.groupBy(added.filter(q=>q.kanaBank),q=>q.sectionId+':'+q.set);
  for(const rows of clueGroups.values()){
    const bank=rows[0].kanaBank;
    assert.equal(new Set(bank).size,rows.length);
    assert.ok(bank.length>=3);
    for(const q of rows) assert.deepEqual(q.kanaBank,bank,q.id);
  }
  const prior=practiceItems.filter(q=>!q.id.startsWith('kp1-coverage15-')&&!q.id.startsWith('kp1-scope-review-')&&!q.id.startsWith('kp1-format-round-')&&!q.id.startsWith('kp1-format-final-'));
  const fixed=mockPapers.flatMap(p=>p.questions);
  const existing=exposureIndex([...prior,...fixed].map(q=>[q.id,questionFingerprints(q)]));
  const batch=exposureIndex();
  const sets=Map.groupBy(prior,q=>q.sectionId);
  const used=new Set();
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation&&practiceSections.some(s=>s.id===q.sectionId),q.id);
    assert.ok(q.set>Math.max(...sets.get(q.sectionId).map(p=>p.set)),q.id);
    const signatures=questionFingerprints(q);
    assert.ok(!existing.has(q.id,signatures),q.id);
    const own=q.sectionId.startsWith('article-')?signatures.filter(([key])=>key!=='sentence'):signatures;
    assert.ok(own.length&&!batch.has(q.id,own),q.id);
    batch.add(q.id,own);
    if(q.type==='handwriting'){
      assert.match(q.answer,/^\p{Unified_Ideograph}+$/u,q.id);
      assert.equal(q.boxes,[...q.answer].length,q.id);
      if(q.before!=null) assert.ok(!(q.before+q.after).includes(q.answer),q.id);
      for(const char of q.answer){
        assert.ok((curriculum[char]?.paths||oldGuides[char]||guides[char])?.length,q.id+' '+char);
        assert.equal(confirmWriting(char,[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable',q.id);
        if(guides[char]) used.add(char);
      }
      if(q.sectionId==='correction'){
        const [wrong,right]=q.answer;
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert.ok(!q.word.includes(right),q.id);
      }
    }else{
      for(const part of q.items||[q]) assert.equal(markReading(part,part.answer).status,'correct',q.id);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(guides).sort());
  for(const [char,strokes] of Object.entries(guides)){
    assert.ok(!curriculum[char]?.paths?.length&&!oldGuides[char],char);
    assert.ok(strokes.every(path=>typeof path==='string'&&/^[Mm]/u.test(path)),char);
  }
  assert.equal(clueGroups.size,0);
  const directReading=practiceItems.flatMap(q=>q.items||[q]).filter(q=>q.type==='reading-choice'&&q.target);
  for(const char of '云孜怜於珂穐舘鰍偲堺婁岳湊祢紘𠮟佼劉匝咋埜塙姶娼嬬尭彪斌柁栢梼椙楳渚瀧玖砺碕粂絢舜蒋薗蜘諏頴鴛砿也'){
    assert.ok(directReading.some(q=>q.target.includes(char)),char+' reading');
    assert.ok(added.some(q=>q.sectionId==='sentence-writing'&&q.answer.includes(char)),char+' writing');
  }
  const patterned=added.find(q=>q.target==='彪蔚');
  assert.equal(markReading(patterned,'ひゅううつ').status,'correct');
  assert.deepEqual(patterned.acceptedReadings,['ひょううつ']);
  for(const [char,suffix,reading] of [['絢','爛','ケン'],['怜','悧','レイ'],['𠮟','咤','シッ'],['偲','ぶ','シノ']]){
    const q=added.find(item=>item.answer===char);
    assert.equal(q.boxes,1);
    assert.equal(q.reading,reading);
    assert.ok(q.after.startsWith(suffix));
    assert.ok(!q.target);
  }
  assert.ok(!Object.hasOwn(guides,'菟'));
  assert.ok(!added.some(q=>q.type==='handwriting'&&q.answer.includes('菟')));
  assert.equal(new Set(practiceItems.map(q=>q.id)).size,practiceItems.length);
});

test('Pre-1 fixed mock and B4 supplements load without the practice bank',()=>{
  const result=execFileSync(process.execPath,['--input-type=module','-e',String.raw`
    import assert from 'node:assert/strict';
    import {createHash} from 'node:crypto';
    import {registerHooks} from 'node:module';
    registerHooks({load(url,context,next){
      if (/\/kanken-pre1\/(?:questions|practice-[^/]+)\.mjs(?:[?#]|$)/u.test(url)) {
        throw Error('Unexpected practice bank load: '+url);
      }
      return next(url,context);
    }});
    const {mockPapers,mockSections,pre1Previous}=await import('./kanken-pre1/mock-questions.mjs');
    const {supplementaryMock}=await import('./kanken/mock-print-scope.mjs');
    const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    assert.equal(mockPapers.length,3);
    const [{examLegacy,supersededBy,archiveNote,...previous}]=pre1Previous;
    const current=mockPapers[2].questions.find(q=>q.id===supersededBy);
    assert.equal(previous.id,'kp1-m3-correction-01');
    assert.ok(examLegacy && archiveNote);
    assert.match(previous.word,/方陳/);
    assert.equal(previous.answer,'陳針');
    assert.match(current.word,/方新/);
    assert.equal(current.answer,'新針');
    const historical=mockPapers.map(p=>({...p,questions:p.questions.map(q=>q.id===supersededBy?previous:q)}));
    assert.equal(hash(historical),'ae1c2d47d343637b973e40618c2b619a39415089758f7c1adaca6d47c465d728');
    for(const paper of mockPapers){
      const parts=section=>paper.questions.filter(q=>q.sectionId===section.id)
        .reduce((total,q)=>total+(q.items?.length??1),0);
      assert.equal(mockSections.reduce((total,section)=>total+parts(section),0),130);
      assert.equal(mockSections.reduce((total,section)=>total+parts(section)*section.pointsPerQuestion,0),200);
    }
    const supplements=await supplementaryMock('pre1',{questions:[]},mockPapers[0].questions);
    assert.equal(hash(supplements),'4f455881fc7009a831506a8016c7c7b97dcc30db49b9ea9714b7879109675262');
  `],{cwd:new URL('../',import.meta.url),encoding:'utf8'});
  assert.equal(result,'');
});

test('Pre-1 review character metadata matches the fixed and practice questions',async()=>{
  const {collectStudyCharacters}=await import('../scripts/build-pre1-study-characters.mjs');
  const {studiedCharacters}=await import('../kanken-pre1/studied-characters.mjs');
  const {mockPapers,practiceItems}=await import('../kanken-pre1/questions.mjs');
  assert.equal(studiedCharacters,collectStudyCharacters([...mockPapers.flatMap(paper=>paper.questions),...practiceItems]),
    'Regenerate with node scripts/build-pre1-study-characters.mjs');
});

test('Pre-1 詑語 practice uses the documented glyph and reading',async()=>{
  const {practiceItems,mockPapers}=await import('../kanken-pre1/questions.mjs');
  const {confirmWriting}=await import('../kanken-pre1/writing-policy.mjs');
  const guide=read('../kanken-pre1/data/scope-review-paths.json');
  const [write,reading]=practiceItems.filter(q=>q.id.startsWith('kp1-scope-review-'));
  assert.equal(write.answer,'詑語');
  assert.equal(write.boxes,2);
  assert.equal(reading.target,'詑語');
  assert.equal(markReading(reading,'たご').status,'correct');
  assert.equal(markReading(reading,'たこ').status,'wrong');
  assert.equal(guide['詑'].length,12);
  assert.equal(confirmWriting('詑',[[{x:0,y:0},{x:1,y:1}]]).status,'unavailable');
  const baseline=[...practiceItems.filter(q=>q!==write&&q!==reading),...mockPapers.flatMap(paper=>paper.questions)];
  const seen=exposureIndex(baseline.map(q=>[q.id,questionFingerprints(q)]));
  for(const q of [write,reading]){
    assert.ok(q.practiceOnly);
    assert.ok(!seen.has(q.id,questionFingerprints(q)),q.id);
    seen.add(q.id,questionFingerprints(q));
  }
});

test('Pre-1 format practice supplies complete groups with unique answer cues',async()=>{
  const {practiceItems,mockPapers}=await import('../kanken-pre1/questions.mjs');
  const isNew=q=>q.id.startsWith('kp1-format-round-');
  const added=practiceItems.filter(isNew);
  const key=q=>q.sectionId+(q.subtype ? '/'+q.subtype : '');
  const grouped=Map.groupBy(added,key);
  const sizes={
    common:[5,5,5],relations:[10,10],'four-kanji/completion':[10],'four-kanji/meaning':[5],
    proverbs:[10,10],onkun:[5,5],correction:[5],'article-write':[5],'article-read':[10],
  };
  const prior=[...practiceItems.filter(q=>!isNew(q)),...mockPapers.flatMap(paper=>paper.questions)];
  const exposed=exposureIndex(prior.map(q=>[q.id,questionFingerprints(q)]));
  assert.equal(added.length,100);
  assert.equal(grouped.size,Object.keys(sizes).length);
  for(const [format,counts] of Object.entries(sizes)){
    const sets=Map.groupBy(grouped.get(format),q=>q.set);
    assert.deepEqual([...sets.values()].map(set=>set.length),counts);
    for(const set of sets.values()){
      if(set[0].kanaBank){
        const bank=set[0].kanaBank;
        assert.equal(new Set(bank).size,bank.length);
        assert.equal(bank.length,set.length+(format==='common'?2:0));
        for(const q of set) assert.deepEqual(q.kanaBank,bank);
      }
      if(format==='relations'){
        assert.equal(set.filter(q=>q.sampleGroup==='対義語').length,5);
        assert.equal(set.filter(q=>q.sampleGroup==='類義語').length,5);
      }
      if(format==='onkun') assert.ok(set.every(q=>q.items.length===2));
    }
  }
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation,q.id);
    const keys=questionFingerprints(q).filter(([key])=>!q.sectionId.startsWith('article-')||key!=='sentence');
    assert.ok(keys.length&&!exposed.has(q.id,keys),q.id);
    exposed.add(q.id,keys);
    if(q.type==='handwriting'&&q.before){
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.ok(!(q.before+q.after).includes(q.answer),q.id);
    }
    if(q.sectionId==='correction'){
      const [wrong,right]=q.answer;
      assert.equal(q.word.split(wrong).length,2,q.id);
      assert.ok(!q.word.includes(right),q.id);
    }
  }
});

test('Pre-1 final practice adds complete sets for five underrepresented formats',async()=>{
  const {practiceItems,mockPapers}=await import('../kanken-pre1/questions.mjs');
  const isNew=q=>q.id.startsWith('kp1-format-final-');
  const added=practiceItems.filter(isNew);
  const key=q=>q.sectionId+(q.subtype ? '/'+q.subtype : '');
  const grouped=Map.groupBy(added,key);
  const sizes={
    common:[5,5,5],relations:[10,10],'four-kanji/completion':[10],'four-kanji/meaning':[5],
    proverbs:[10,10],'article-write':[5,5],'article-read':[10,10],
  };
  const prior=[...practiceItems.filter(q=>!isNew(q)),...mockPapers.flatMap(paper=>paper.questions)];
  const exposed=exposureIndex(prior.map(q=>[q.id,questionFingerprints(q)]));
  assert.equal(added.length,100);
  assert.equal(grouped.size,Object.keys(sizes).length);
  for(const [format,counts] of Object.entries(sizes)){
    const sets=Map.groupBy(grouped.get(format),q=>q.set);
    assert.deepEqual([...sets.values()].map(set=>set.length),counts);
    for(const set of sets.values()){
      if(set[0].kanaBank){
        const bank=set[0].kanaBank;
        assert.equal(new Set(bank).size,bank.length);
        assert.equal(bank.length,set.length+(format==='common'?2:0));
        for(const q of set) assert.deepEqual(q.kanaBank,bank);
      }
      if(format==='relations'){
        assert.equal(set.filter(q=>q.sampleGroup==='対義語').length,5);
        assert.equal(set.filter(q=>q.sampleGroup==='類義語').length,5);
      }
      if(format==='onkun') assert.ok(set.every(q=>q.items.length===2));
    }
  }
  for(const q of added){
    assert.ok(q.practiceOnly&&q.explanation,q.id);
    const keys=questionFingerprints(q).filter(([key])=>!q.sectionId.startsWith('article-')||key!=='sentence');
    assert.ok(keys.length&&!exposed.has(q.id,keys),q.id);
    exposed.add(q.id,keys);
    if(q.type==='handwriting'&&q.before){
      assert.equal(q.boxes,[...q.answer].length,q.id);
      assert.ok(!(q.before+q.after).includes(q.answer),q.id);
    }

  }
});

test('2級・準2級の既習字を直接問う練習と本番形式の組を追加する',async()=>{
  const [{practiceItems:pre2},{papers:pre2Mock},{papers:twoMock},{kanjiPracticePool}]=await Promise.all([
    import('../kanken-pre2/practice.mjs'),import('../kanken-pre2/papers.mjs'),
    import('../kanken2/papers.mjs'),import('../kanken/shared/kanji-review.mjs'),
  ]);
  const school=Object.keys(glyphs);
  const four=[...read('../kanken/data/upper-allocation.json')['4']];
  const three=[...read('../kanken3/data/allocation.json')];
  const pre2Chars=[...read('../kanken-pre2/data/allocation.json')];
  const twoChars=[...read('../kanken2/data/allocation.json')];
  const labels=new Set(Object.values(read('../assets/labels.json')));
  const extraPaths=read('../kanken-pre2/data/coverage-round-paths.json');
  const pre2Paths=read('../kanken-pre2/data/paths.json');
  const twoPaths=read('../kanken2/data/paths.json');
  const isDirect=q=>q.id.includes('-direct-review-');
  const isFormat=q=>q.id.includes('-coverage-round-');
  const fingerprints=q=>questionFingerprints(q.type==='handwriting' ? {...q,target:undefined} : q);
  const allExisting=[...gradeTwoPractice,...pre2].filter(q=>!isDirect(q)&&!isFormat(q))
    .concat([...twoMock,...pre2Mock].flatMap(paper=>paper.questions));
  const existingIds=new Set(allExisting.map(q=>q.id));
  const exposures=exposureIndex(allExisting.map(q=>[q.id,fingerprints(q)]));
  const configurations=[
    {items:gradeTwoPractice,prior:[...school,...four,...three,...pre2Chars],own:twoChars,refs:{...pre2Paths,...twoPaths},width:2,n:95},
    {items:pre2,prior:[...school,...four,...three],own:pre2Chars,refs:pre2Paths,width:1,n:105},
  ];
  for(const {items,prior,own,refs,width,n} of configurations){
    const direct=items.filter(isDirect), additions=items.filter(q=>isDirect(q)||isFormat(q));
    const bank={questions:items};
    const scope=new Set([...prior,...own]);
    assert.equal(additions.length,n);
    const characters=Map.groupBy(direct,q=>q.targetChar);
    assert.equal(characters.size,40);
    for(const [char,rows] of characters){
      assert.ok(prior.includes(char));
      assert.deepEqual(rows.map(q=>q.sectionId),['reading','sentence-writing']);
      assert.equal(rows[0].target,char);
      assert.ok(rows[0].requireHiragana);
      assert.equal(rows[1].answer,char);
      assert.equal(rows[1].boxes,1);
      assert.ok(kanjiPracticePool(bank,char,'reading',new Set()).includes(rows[0]));
      assert.ok(kanjiPracticePool(bank,char,'writing',new Set()).includes(rows[1]));
    }
    for(const section of ['reading','sentence-writing']){
      assert.deepEqual([...Map.groupBy(direct.filter(q=>q.sectionId===section),q=>q.set).values()].map(set=>set.length),[10,10,10,10]);
    }
    assert.ok(additions.filter(isFormat).every(q=>q.practiceInOrder));
    const idioms=additions.filter(q=>q.sectionId==='four-kanji');
    const [fill,meaning]=['completion','meaning'].map(kind=>idioms.filter(q=>q.subtype===kind));
    assert.equal(fill.length,10);
    assert.equal(meaning.length,5);
    assert.equal(new Set(fill[0].kanaBank).size,10);
    assert.ok(fill.every(q=>q.boxes===width&&q.explanation));
    assert.ok(meaning.every(q=>q.choices.length===10&&q.choices.filter(choice=>choice===q.answer).length===1));
    const relations=additions.filter(q=>q.sectionId==='relations');
    assert.equal(relations.length,width===1?10:0);
    if(relations.length){
      assert.equal(relations.filter(q=>q.sampleGroup==='対義語').length,5);
      assert.equal(relations.filter(q=>q.sampleGroup==='類義語').length,5);
      assert.ok(relations.every(q=>new Set(q.kanaBank).size===10&&q.boxes===2));
    }
    for(const q of additions){
      assert.ok(q.practiceOnly&&!existingIds.has(q.id),q.id);
      existingIds.add(q.id);
      const fp=fingerprints(q);
      assert.ok(fp.length&&!exposures.has(q.id,fp),q.id);
      exposures.add(q.id,fp);
      const text=[q.target,q.answer,q.before,q.after,q.word,q.idiomWord,...q.choices||[]].filter(Boolean).join('');
      assert.ok(han(text).every(char=>scope.has(char)),q.id+' 配当外');
      if(q.type==='handwriting'){
        assert.ok(!(q.before+q.after).includes(q.answer),q.id);
        assert.ok([...q.answer].every(char=>labels.has(char)&&
          (glyphs[char]?.paths?.length||refs[char]?.length||extraPaths[char]?.length)),q.id+' 筆順見本');
      }
    }
  }
});

for(const round of [3,4,5]) test(`2級・準2級の片側不足と追加練習の仕様を確認する（第${round}便）`,async()=>{
  const [{practiceItems:pre2},{papers:pre2Mock},{papers:twoMock}]=await Promise.all([
    import('../kanken-pre2/practice.mjs'),import('../kanken-pre2/papers.mjs'),import('../kanken2/papers.mjs'),
  ]);
  const school=Object.keys(glyphs);
  const four=[...read('../kanken/data/upper-allocation.json')['4']];
  const three=[...read('../kanken3/data/allocation.json')];
  const pre2Chars=[...read('../kanken-pre2/data/allocation.json')];
  const twoChars=[...read('../kanken2/data/allocation.json')];
  const paths=Object.assign({},...['kanken2/data/paths.json','kanken-pre2/data/paths.json',
    'kanken-pre2/data/coverage-round-paths.json'].map(path=>read('../'+path)));
  const labels=new Set(Object.values(read('../assets/labels.json')));
  const isAdded=q=>q.id.includes(`-r${round}-`);
  const parts=q=>q.items||[q];
  const normalizePart=p=>p.type==='handwriting' ? {...p,target:undefined} : p;
  const signatures=q=>questionFingerprints(q.items ? {...q,items:q.items.map(normalizePart)} : normalizePart(q));
  const previous=[...gradeTwoPractice,...pre2].filter(q=>!isAdded(q))
    .concat([...twoMock,...pre2Mock].flatMap(paper=>paper.questions));
  const index=exposureIndex(previous.map(q=>[q.id,signatures(q)]));
  const configurations=[
    {rows:gradeTwoPractice,prior:[...school,...four,...three,...pre2Chars],own:twoChars,compoundPairs:4,singleSided:round===5?23:31,paired:round===5?51:40},
    {rows:pre2,prior:[...school,...four,...three],own:pre2Chars,compoundPairs:0,singleSided:round===5?19:56,paired:round===5?50:40},
  ];
  for(const {rows,prior,own,compoundPairs,singleSided,paired} of configurations){
    const added=rows.filter(isAdded), scope=new Set([...prior,...own]);
    const directCount=round===3?100:2*paired+singleSided;
    assert.equal(added.flatMap(parts).length,directCount+(round===5?0:30));
    const direct=added.filter(q=>q.id.includes(`-r${round}-direct-`));
    assert.equal(direct.length,directCount);
    const letters=Map.groupBy(direct,q=>q.targetChar);
    assert.equal(letters.size,directCount-paired);
    assert.equal([...letters.values()].filter(qs=>qs.length===2).length,paired);
    if(round>=4){
      const old=rows.filter(q=>!isAdded(q)).flatMap(parts);
      const reading=new Set(old.filter(q=>q.type==='reading-choice').flatMap(q=>Array.from(q.target||'')));
      const writing=new Set(rows.filter(q=>!isAdded(q)).flatMap(q=>parts(q)
        .filter(p=>p.type==='handwriting').flatMap(p=>Array.from(q.sectionId==='correction'?p.answer.slice(-1):p.answer))));
      let filled=0;
      for(const [char,questions] of letters){
        if(questions.length!==1){
          if(round===5) assert.ok(!reading.has(char)&&!writing.has(char),char+' 両側未出');
          continue;
        }
        const read=questions[0].type==='reading-choice';
        assert.equal(reading.has(char),!read,char+' 既存の読み');
        assert.equal(writing.has(char),read,char+' 既存の書き');
        filled++;
      }
      assert.equal(filled,singleSided);
    }
    for(const q of direct){
      const tested=q.type==='reading-choice' ? q.target : q.answer;
      assert.equal(tested,q.targetChar);
      assert.ok(prior.includes(tested),q.id+' 既習字');
    }
    const formats=added.filter(q=>q.id.includes(`-r${round}-exam-`));
    const grouped=Map.groupBy(formats,q=>q.sectionId);
    assert.deepEqual([...grouped].map(([section,set])=>[section,set.flatMap(parts).length]),
      round===5 ? [] : [['onkun',10],['homophone',10],['correction',5],['okurigana',5]]);
    for(const [section,set] of grouped){
      assert.ok(set.every(q=>q.practiceInOrder),section);
      const pool=rows.filter(q=>q.sectionId===section&&q.set===set[0].set);
      assert.deepEqual(pool,set);
    }
    for(const q of grouped.get('onkun')||[]){
      assert.ok(q.items.every(part=>part.requireHiragana&&part.target.includes(q.targetChar)&&part.after));
      assert.equal(q.items[1].target,q.targetChar);
    }
    for(const [i,q] of (grouped.get('homophone')||[]).entries()){
      assert.equal(new Set(q.items.map(part=>part.reading)).size,1);
      assert.equal(new Set(q.items.map(part=>part.answer)).size,2);
      assert.ok(q.items.every(part=>part.boxes===(i<compoundPairs?2:1)));
    }
    for(const q of grouped.get('correction')||[]){
      const [wrong,right]=q.answer;
      assert.notEqual(wrong,right);
      assert.equal(q.boxes,2);
      assert.equal(q.word.split(q.correctionWord.replace(right,wrong)).length,2);
      assert.equal(q.correctionReading.split(q.correctionSound).length,2);
      assert.ok(q.explanation.includes(q.correctionWord+'（'+q.correctionReading+'）'));
    }
    for(const q of grouped.get('okurigana')||[]){
      assert.ok(q.requireHiragana&&q.requireWholeAnswer&&q.reading.endsWith(q.kanaTail));
    }
    for(const q of added){
      const fp=signatures(q);
      assert.ok(q.practiceOnly&&fp.length&&!index.has(q.id,fp),q.id+' 類似');
      index.add(q.id,fp);
      for(const p of parts(q)){
        const text=[p.before,p.after,p.target,p.answer,p.word].filter(Boolean).join('');
        assert.ok(han(text).every(char=>scope.has(char)),q.id+' 配当');
        if(p.type==='handwriting'){
          assert.ok(![p.before,p.after].filter(Boolean).join('').includes(p.answer),q.id+' 正答の露出');
          assert.ok([...p.answer].every(char=>labels.has(char)&&(glyphs[char]?.paths?.length||paths[char]?.length)),
            q.id+' 手書き見本');
        }
      }
    }
  }
});

test('準2級と2級の新出字を、別々の文脈で一字ずつ読み書きする',()=>{
  const grade3=read('../kanken3/data/allocation.json');
  const grade4=read('../kanken/data/upper-allocation.json')['4'];
  const pre2=read('../kanken-pre2/data/allocation.json');
  const commonScope=new Set([...Object.keys(glyphs),...grade3,...grade4,...pre2]);
  const marks=new Set(read('../assets/labels.json'));
  const refs=folder=>read('../'+folder+'/data/paths.json');
  for(const [practice,papers,allocation,paths] of [
    [[...preTwoPractice,...pre2LinkedPractice],preTwoPapers,pre2,refs('kanken-pre2')],
    [[...gradeTwoPractice,...grade2LinkedPractice],gradeTwoPapers,read('../kanken2/data/allocation.json'),refs('kanken2')],
  ]){
    const scope=new Set([...commonScope,...allocation]);
    const fresh=practice.filter(q=>q.id.includes('new-direct'));
    const original=practice.filter(q=>!q.id.includes('new-direct'));
    const originalRead=new Set(original.flatMap(q=>(q.items||q.pair||[q]).filter(p=>p.type==='reading-choice').map(p=>p.target)));
    const originalWrite=new Set(original.flatMap(q=>(q.items||q.pair||[q]).filter(p=>p.type==='handwriting'&&p.boxes===1&&!p.kanaTail&&!p.givenKanji&&!p.cue).map(p=>p.answer)));
    const exposed=exposureIndex(papers.flatMap(p=>p.questions).map(q=>[q.id,questionFingerprints(q)]));
    const sets=Map.groupBy(original,q=>q.sectionId);
    const ids=new Set(original.map(q=>q.id));
    for(const reading of fresh.filter(q=>q.type==='reading-choice')){
      const writing=fresh.find(q=>q.type==='handwriting'&&q.answer===reading.target);
      assert(writing && writing.boxes===1 && writing.reading===reading.answer,reading.id);
      assert(!originalRead.has(reading.target) && !originalWrite.has(writing.answer),reading.id);
      assert(allocation.includes(reading.target) && marks.has(writing.answer) && paths[writing.answer]?.length,reading.id);
      assert(reading.requireHiragana && reading.practiceOnly && writing.practiceOnly,reading.id);
      assert(reading.before!==writing.before || reading.after!==writing.after,reading.id);
      for(const q of [reading,writing]){
        assert(!ids.has(q.id) && !(sets.get(q.sectionId)||[]).some(old=>old.set===q.set),q.id);
        assert(han(q.before+q.after).every(char=>scope.has(char)),q.id);
        const fingerprints=questionFingerprints(q.type==='handwriting'?{...q,target:undefined}:q);
        assert(!exposed.has(q.id,fingerprints),q.id);
        ids.add(q.id);
        exposed.add(q.id,fingerprints);
      }
    }
    assert.equal(fresh.length,fresh.filter(q=>q.sectionId==='reading').length*2);
  }
});

for (const [folder,practice,linked,papers] of [
  ['kanken2',gradeTwoPractice,grade2LinkedPractice,gradeTwoPapers],
  ['kanken-pre2',preTwoPractice,pre2LinkedPractice,preTwoPapers],
]) {
  test(folder+'の新出字を一字ずつ読む・書く練習が全てそろい、固定模試や既存文と分離する',()=>{
    const allocation=[...read('../'+folder+'/data/allocation.json')];
    const allocated=new Set(allocation);
    const allowed=new Set([...Object.keys(glyphs),...read('../kanken/data/upper-allocation.json')['4'],
      ...read('../kanken3/data/allocation.json'),...read('../kanken-pre2/data/allocation.json'),...allocation]);
    const paths=read('../'+folder+'/data/paths.json');
    const labels=new Set(read('../assets/labels.json'));
    const added=practice.filter(q=>q.id.includes('direct-finish'));
    const old=[...practice.filter(q=>!added.includes(q)),...linked];
    const newTargets=(items,skill)=>new Set(items.flatMap(q=>{
      if (q.retired || q.examOnly || q.examLegacy || q.radical) return [];
      return (q.items||q.pair||[q]).filter(p=>!p.givenKanji && (!p.cue || p.practiceCue)).flatMap(p=>{
        if (skill==='reading' && ['reading','reading-choice'].includes(p.type||q.type)) return allocated.has(p.target)?[p.target]:[];
        if (skill==='writing' && p.type==='handwriting' && p.boxes===1 && !p.kanaTail &&
          !['relations','antonym','four-kanji','proverbs','common'].includes(q.sectionId)) return allocated.has(p.answer)?[p.answer]:[];
        return [];
      });
    }));
    for(const skill of ['reading','writing']){
      const prior=newTargets(old,skill);
      const fresh=newTargets(added,skill);
      assert.deepEqual([...fresh].sort(),allocation.filter(c=>!prior.has(c)).sort());
      assert.equal(added.filter(q=>q.sectionId===(skill==='reading'?'reading':'sentence-writing')).length,fresh.size);
    }
    const fixed=papers.flatMap(p=>p.questions);
    const seen=exposureIndex([...fixed,...old].map(q=>[q.id,reviewQuestionFingerprints(q)]));
    const normalize=text=>text.normalize('NFKC').replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96))
      .replace(/[\p{P}\p{Z}\p{S}\s]/gu,'');
    const format=q=>normalize([q.before,['handwriting','correction'].includes(q.type)?q.answer:q.target,q.kanaTail,q.after].join(''));
    const prompts=new Set([...old,...fixed].flatMap(q=>q.items||q.pair||[q]).filter(q=>q.before!=null).map(format));
    const ids=new Set([...old,...fixed].map(q=>q.id));
    const sets=Map.groupBy(old,q=>q.sectionId);
    for(const q of added){
      const target=q.type==='handwriting'?q.answer:q.target;
      const signatures=reviewQuestionFingerprints(q);
      assert(q.practiceOnly && allocated.has(target) && !ids.has(q.id) &&
        !(sets.get(q.sectionId)||[]).some(old=>old.set===q.set),q.id);
      assert(han(q.before+q.after).every(c=>allowed.has(c)),q.id);
      if(q.type==='handwriting') assert(q.boxes===1 && labels.has(target) && paths[target]?.length,q.id);
      else assert(q.requireHiragana && /^[ぁ-ゖー]+$/u.test(q.answer),q.id);
      assert(!seen.has(q.id,signatures) && !prompts.has(format(q)),q.id);
      seen.add(q.id,signatures);
      prompts.add(format(q));
      ids.add(q.id);
    }
  });
}

test('Grade 2 fixed mock revises the linking ending and retains the historical key', async ()=>{
  const {papers,grade2Previous}=await import('../kanken2/papers.mjs');
  assert.equal(papers.length,3);
  assert.equal(grade2Previous.length,1);
  const [old]=grade2Previous;
  assert.equal(old.id,'k2-okurigana-m3-02');
  assert.equal(old.kanaTail,'える');
  assert.equal(old.reading,'たずさえる');
  assert.ok(old.examLegacy && old.archiveNote);
  const current=papers[2].questions.find(q=>q.id===old.supersededBy);
  assert.equal(current.before+current.answer+current.kanaTail+current.after,'記者は録音機を携えて取材に向かった。');
  assert.equal(current.reading,'たずさえて');
  assert.ok(current.requireHiragana && current.requireWholeAnswer);
  assert.ok(papers.every(p=>p.questions.every(q=>q.id!==old.id)));
});
