import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {drawUnseen,exposureIndex,questionFingerprints,legacyExposures,reserveUnseen,rememberQuestions} from '../kanken/shared/kanken-unseen.mjs';
import {assessmentSections,assessmentText} from '../kanken/shared/kanken-assessment.mjs';
import {createStorage,storageKey} from '../kanken/shared/kanken-storage.mjs';
import {elementaryOnlineSupplement} from '../kanken/mock-print-scope.mjs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {examSections,mockQuestions} from '../kanken/shared/kanken-runner.mjs';
import {questionsThrough,unitsFor} from '../kanken/shared/unit-filter.mjs';
import {elementaryRadicalReview} from '../kanken/shared/elementary-radical-review.mjs';
import {elementaryReadingDetail} from '../kanken/shared/elementary-reading-detail.mjs';
import {elementaryWholeWordRepeatSlots,elementaryWordReadingReview,grade7WordReadingReview,wordReadingFor} from '../kanken/shared/grade7-word-reading.mjs';
import {grade6ReadingReview} from '../kanken/shared/grade6-reading-review.mjs';
import {assignedElementaryPractice,elementarySharedReview,sharedElementaryReviewFor} from '../kanken/shared/elementary-shared-review.mjs';
import {sharedWritingSourceReferences} from '../kanken/shared/elementary-writing-sources.mjs';
import {readingSourceReferences,sharedReadingSourceReferences} from '../kanken/shared/elementary-reading-sources.mjs';
import {grade5ReadingReview} from '../kanken/shared/grade5-reading-review.mjs';
import {grade5RadicalReview} from '../kanken/shared/grade5-radical-review.mjs';
import {collectKanjiReview,distinctPracticeQuestions,kanjiPracticePool,kanjiReviewVersion,matchesReadingReference,matchesWritingReference,readingReviewPractice,radicalSlotMistakes,radicalSlotReviewSource,reviewQuestionFingerprints} from '../kanken/shared/kanji-review.mjs';
import {markReading} from '../kanken/shared/modules/reading-choice.mjs';

const load = file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const curriculum = load('data/curriculum.json');
const parts = q=>q.items||q.pair||[q];
const random = seed=>()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
const store = () => {
  const map = new Map();
  return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};
};
function bankFor(grade,extra = []) {
  const dir = 'kanken'+grade+'/data/';
  const base = load(dir+(grade===10?'kanken10-questions':'questions')+'.json');
  const questions = [...base.questions,...(grade>=7?load(dir+'whole-practice.json'):[]),...load(dir+'unit-practice.json'),...extra];
  return [addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
    .reduce((bank,expand)=>expand(bank,curriculum),{...base,questions});
}

test('renamed and near-duplicate prompts are rejected as well as historical IDs',()=>{
  const sectionId='reading';
  const make=(id,before)=>({id,sectionId,type:'reading-choice',target:'山',answer:'やま',before,after:'にみんなで登ります'});
  const old=make('old','あしたの朝は');
  const modified=make('modified','あさたの朝は');
  const other=make('other','高くそびえる');
  const bank={kankenGrade:8,schoolGrade:3,questions:[old,modified,other],
    sections:[{id:sectionId,mockCount:1,parts:1}]};
  const storage=store();
  rememberQuestions(storage,[old]);
  assert.deepEqual(reserveUnseen(storage,bank,'current',[],random(10))?.map(q=>q.id),['other']);
  assert.equal(reserveUnseen(storage,bank,'current',[],random(10)),null);
  assert.notDeepEqual(questionFingerprints(old),questionFingerprints(modified));
  assert.throws(()=>reserveUnseen({...store(),setItem(){throw Error('quota');}},bank,'current',[],random(10)),/quota/);
});

test('enumerates the legacy evidence still tied to question IDs',()=>{
  const ids=['p','m','old','w','h','w2'];
  const state={saved:{ids:['p']},lastResult:{rows:[{id:'m'}]},lastMockResult:{rows:[{id:'old'}]},
    weak:{w:1},history:[{questionIds:['h'],kanjiErrors:[{id:'w2'}]}]};
  const index=new Map(ids.slice(0,-1).map(id=>[id,{id}]));
  assert.deepEqual(legacyExposures(state,index).map(q=>q.id).sort(),ids.sort());
});

test('reserves a complete elementary mock or refuses it, with no partial paper',()=>{
  for(const [grade,expected,count] of [[5,120,5],[6,120,0],[7,120,9],[8,100,9],[9,105,5],[10,81,5]]){
    const bank=bankFor(grade);
    const storage=store();
    for(const format of grade===9?['current','stroke-ending']:['current']){
      const paper=reserveUnseen(store(),bank,format,[],random(17));
      assert.equal(paper?.flatMap(parts).length,expected,grade+'/'+format);
    }
    rememberQuestions(storage,bank.questions);
    assert.equal(reserveUnseen(storage,bank,'current',[],random(17)),null);
    const supplemental=elementaryOnlineSupplement(String(grade),bank);
    assert.equal(supplemental.questions.length,count);
    assert.ok(supplemental.sections.every(section=>section.pointsPerQuestion===1));
    assert.ok(supplemental.questions.every(q=>q.examOnly&&q.sourceId));
  }
});

test('keeps practice, unseen and support apart and updates manual grading without recounting',()=>{
  globalThis.localStorage=store();
  const legacy={version:1,weak:{old:2},attempts:{reading:{attempted:4,correct:3}},history:[{id:'old'}],saved:{id:'old',ids:['q']}};
  localStorage.setItem(storageKey(7),JSON.stringify(legacy));
  const saved=createStorage(7,assert.fail);
  const mark={status:'review'};
  const practice={id:'p',mock:false,assessmentMode:'practice',rows:[
    {id:'assisted',sectionId:'reading',assisted:true,marks:[{status:'wrong'}]},
    {id:'blank',sectionId:'reading',marks:[{status:'blank'}]},
    {id:'pending',sectionId:'reading',marks:[mark]}
  ]};
  saved.finish(practice);
  assert.equal(saved.state.saved.id,'old');
  assert.deepEqual(saved.state.weak,legacy.weak);
  assert.deepEqual(saved.state.assessmentsV1.practice.reading,assessmentSections(practice).reading);
  saved.setManualMark(practice,'reading',mark,true);
  saved.finish(practice,false);
  assert.equal(assessmentText(saved.state.assessmentsV1.practice.reading),'100%（1/1）・未解答 1・支援あり 1');
  const unseen={id:'m',mock:true,assessmentMode:'unseen',score:0,pending:0,rows:[
    {id:'q',sectionId:'reading',marks:[{status:'wrong'}]}
  ]};
  saved.finish(unseen,true,{resultSlot:'lastUnseenResult'});
  assert.equal(saved.state.assessmentsV1.unseen.reading.wrong,1);
  assert.deepEqual(saved.state.history[0].questionIds,['q']);
  assert.equal(saved.state.lastUnseenResult.id,'m');
  assert.equal(saved.state.lastResult.id,'p');
});

test('語義ヒントは確認した問題と語義にだけ結びつき、正答の表記や読みを出さない', async () => {
  const {vocabularyHint} = await import('../kanken/shared/kanken-vocabulary-hints.mjs');
  const reading = {id:'k8-unit-coverage3-r-6cb9',type:'reading-choice',target:'油田',answer:'ゆでん'};
  const oil = vocabularyHint(reading);
  assert.equal(oil.senseId,100080);
  assert.match(oil.definition,/石油/);
  assert.doesNotMatch(oil.definition,/油田|ゆでん/);
  assert.equal(oil.image.url,'https://shiritori-images.yggdrasil-learning.workers.dev/assets/shiritori/general1218o-word-100080.png');
  assert.doesNotMatch(oil.image.alt,/油田|ゆでん/);
  assert.equal(vocabularyHint({...reading,id:'different-context'}),null);
  assert.equal(vocabularyHint({...reading,answer:'あぶらだ'}),null);
  assert.equal(vocabularyHint({...reading,examOnly:true}),null);
  const writing = {id:'k9-unit-elementary2-word-地図-w',type:'handwriting',answer:'地図',reading:'チズ'};
  assert.equal(vocabularyHint(writing).senseId,3438);
  assert.equal(vocabularyHint(writing).image,undefined);
  assert.doesNotMatch(vocabularyHint(writing).definition,/地図|ちず/);
});

test('語義ヒントは同じ字でも出題の読み・形式・意味が一致するときだけ使う', async () => {
  const {vocabularyHint} = await import('../kanken/shared/kanken-vocabulary-hints.mjs');
  const pressure = {id:'k6-elementary-wave4-g5-19-r-圧-圧力-あつりょく',type:'reading-choice',target:'圧力',answer:'あつりょく'};
  assert.equal(vocabularyHint(pressure).senseId,6782);
  assert.match(vocabularyHint(pressure).definition,/空気や 水/);
  assert.equal(vocabularyHint(pressure).image,undefined);
  assert.equal(vocabularyHint({...pressure,answer:'おす'}),null);
  assert.equal(vocabularyHint({...pressure,id:'social-pressure-example'}),null);
  assert.equal(vocabularyHint({...pressure,type:'choice-generic'}),null);
  const organ = {id:'k5-elementary-next-g6-08-w-臓-内臓-ないぞう',type:'handwriting',answer:'内臓',reading:'ナイゾウ'};
  assert.equal(vocabularyHint(organ).senseId,70704);
  assert.doesNotMatch(vocabularyHint(organ).definition,/内臓|ないぞう/);
});

test('同じ表記と読みの別義は問題IDで分け、関係する出題形式でだけ語義を返す', async () => {
  const {vocabularyHint} = await import('../kanken/shared/kanken-vocabulary-hints.mjs');
  const station = {id:'k9-unit-exhaustive-delta-交番-w',type:'handwriting',answer:'交番',reading:'コウバン'};
  const hint = vocabularyHint(station);
  assert.equal(hint.senseId,13231);
  assert.match(hint.definition,/おまわりさん/);
  assert.doesNotMatch(hint.definition,/交番|こうばん/);
  assert.equal(hint.image,undefined);
  assert.equal(vocabularyHint({...station,id:'alternating-current-practice'}),null);
  assert.equal(vocabularyHint({...station,type:'choice-generic'}),null);
  assert.equal(vocabularyHint({...station,reading:'こうはん'}),null);
  assert.equal(vocabularyHint({...station,examOnly:true}),null);
});

test('教科語彙の説明は読みと出題形式の一致を要求し、同音の別語に出ない', async () => {
  const {vocabularyHint} = await import('../kanken/shared/kanken-vocabulary-hints.mjs');
  const needle = {id:'k5-elementary-wave5-g6-26-r-磁-磁針-じしん',type:'reading-choice',target:'磁針',answer:'じしん'};
  const definition = vocabularyHint(needle).definition;
  assert.match(definition,/南北/);
  assert.doesNotMatch(definition,/磁針|じしん/);
  assert.equal(vocabularyHint({...needle,target:'地震'}),null);
  assert.equal(vocabularyHint({...needle,answer:'ししん'}),null);
  assert.equal(vocabularyHint({...needle,type:'choice-generic'}),null);
});

test('grade six practises negating prefixes once all prompt characters are in scope',()=>{
  const bank = bankFor(6);
  const prefix = 'k6-practice-structure-negation-';
  const questions = bank.questions.filter(q=>q.id.startsWith(prefix));
  assert.equal(questions.length,16);
  assert.equal(new Set(questions.map(q=>q.word)).size,questions.length);
  assert.deepEqual(new Set(questions.map(q=>q.word[0])),new Set(['不','無','未']));
  const gradeFour = unitsFor(curriculum,4);
  const lastGradeThree = unitsFor(curriculum,3).at(-1).id;
  assert.deepEqual(questionsThrough(questions,curriculum,5,lastGradeThree),[]);
  for (const q of questions) {
    assert.equal(q.practiceOnly,true,q.word);
    assert.equal(q.choices.length,5,q.word);
    assert.equal(new Set(q.choices).size,5,q.word);
    assert.ok([...q.word].every(char=>q.targetChars.includes(char)),q.word);
    for (const choice of q.choices) {
      assert.equal(markReading(q,choice).status,choice===q.answer?'correct':'wrong',q.word);
    }
    const first = gradeFour.findIndex(unit=>questionsThrough([q],curriculum,5,unit.id).length);
    assert.ok(first>=0,q.word);
    if (first>0) assert.deepEqual(questionsThrough([q],curriculum,5,gradeFour[first-1].id),[]);
  }
  assert.deepEqual(questionsThrough(questions,curriculum,5,unitsFor(curriculum,5)[0].id),questions);
  const comparisons = bank.questions.filter(q=>q.id.startsWith('k6-practice-structure-unit-'));
  assert.equal(new Set(comparisons.map(q=>q.answer)).size,4);
  assert.ok(comparisons.every(q=>q.choices.includes(questions[0].answer) &&
    markReading(q,questions[0].answer).status==='wrong'));

  const base = {...bank,questions:bank.questions.filter(q=>!q.id.startsWith(prefix))};
  for (let seed=1;seed<=32;seed++) {
    assert.deepEqual(mockQuestions(bank,random(seed)),mockQuestions(base,random(seed)));
  }
});

test('grade eight and nine format practice stays in scope and out of every mock',()=>{
  for (const [grade,depth] of [[8,{'homophone':10}],[9,{'kanji-choice':10,'word-writing':10}]]) {
    const bank=bankFor(grade);
    const added=bank.questions.filter(q=>q.id.includes('-format-depth-'));
    assert.equal(added.length,grade===8?15:38);
    assert.equal(new Set(bank.questions.map(q=>q.id)).size,bank.questions.length);
    const seen=exposureIndex(added.map(q=>[q.id,questionFingerprints(q)]));
    for (const q of added) {
      assert.equal(q.practiceOnly,true,q.id);
      for (const part of parts(q)) {
        const text=part.before+part.after;
        assert.ok(!text.includes(part.answer),q.id);
        assert.ok([...text+part.answer+(part.choices||[]).join('')].filter(c=>/\p{Unified_Ideograph}/u.test(c))
          .every(c=>q.targetChars.includes(c)&&curriculum.glyphs[c]?.grade<=bank.schoolGrade),q.id);
        if (part.choices) {
          assert.equal(part.choices.length,2,q.id);
          assert.equal(part.choices.filter(choice=>markReading(part,choice).status==='correct').length,1,q.id);
        }
      }
      if (q.sectionId==='homophone') {
        assert.equal(q.items[0].reading,q.items[1].reading,q.id);
        assert.notEqual(q.items[0].answer,q.items[1].answer,q.id);
      }
    }
    for (const q of bank.questions.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy)) {
      assert.ok(!seen.has(q.id,questionFingerprints(q)),q.id);
    }
    const baseline={...bank,questions:bank.questions.filter(q=>!added.includes(q))};
    const unit=unitsFor(curriculum,bank.schoolGrade)[0].id;
    for (const [section,min] of Object.entries(depth)) {
      const pool=bank.questions.filter(q=>q.sectionId===section&&!q.retired&&!q.examOnly&&!q.examLegacy);
      assert.ok(questionsThrough(pool,curriculum,bank.schoolGrade,unit).flatMap(parts).length>=min,section);
    }
    for (const format of grade===9?['current','stroke-ending']:['current']) {
      for (const seed of [1,7,23,99]) {
        assert.deepEqual(mockQuestions(bank,random(seed),format),mockQuestions(baseline,random(seed),format));
        assert.deepEqual(drawUnseen(bank,format,added.map(q=>[q.id,questionFingerprints(q)]),random(seed)),
          drawUnseen(baseline,format,[],random(seed)));
      }
    }
  }
});

test('grade nine kana fill adds distinct one-character answers to the first unit',()=>{
  const bank=bankFor(9);
  const added=bank.questions.filter(q=>q.id.startsWith('k9-format-kana-fill-'));
  assert.equal(added.length,30);
  const seen=exposureIndex(added.map(q=>[q.id,questionFingerprints(q)]));
  const baseline={...bank,questions:bank.questions.filter(q=>!added.includes(q))};
  const otherWords=new Set(baseline.questions.filter(q=>q.sectionId==='kana-fill').flatMap(parts).map(q=>q.word));
  assert.equal(new Set(added.map(q=>q.word)).size,added.length);
  for (const q of added) {
    assert.equal(q.practiceOnly,true,q.id);
    assert.ok(!otherWords.has(q.word),q.id);
    assert.ok(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=2),q.id);
    assert.ok(q.choices.every(choice=>/^\p{Script=Hiragana}$/u.test(choice)),q.id);
    assert.equal(q.choices.filter(choice=>markReading(q,choice).status==='correct').length,1,q.id);
  }
  for (const q of baseline.questions.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy)) {
    assert.ok(!seen.has(q.id,questionFingerprints(q)),q.id);
  }
  const unit=unitsFor(curriculum,2)[0].id;
  assert.ok(questionsThrough(added,curriculum,2,unit).length>=20);
  for (const format of ['current','stroke-ending']) {
    for (const seed of [1,7,23,99]) {
      assert.deepEqual(mockQuestions(bank,random(seed),format),mockQuestions(baseline,random(seed),format));
      assert.deepEqual(drawUnseen(bank,format,added.map(q=>[q.id,questionFingerprints(q)]),random(seed)),
        drawUnseen(baseline,format,[],random(seed)));
    }
  }
});

test('5・9・10級の序盤単元に本番2回分以上の候補を残し、追加練習を模試から分ける',async()=>{
  const [{dedicatedPracticePool},{isUnitPracticeQuestion},{wholeGradeReadingPool},{wholeGradeWritingPool}]=await Promise.all([
    import('../kanken/shared/kanken-mock-content.mjs'),import('../kanken/shared/unit-filter.mjs'),
    import('../kanken/shared/kanken-grade-pools.mjs'),import('../kanken/shared/kanken-writing-pools.mjs'),
  ]);
  const configs=[
    [5,'sound-pair','k5-early-sound-',[['g6-01',24]],16],
    [9,'radical-writing','k9-early-family-',[['g2-01',24],['g2-02',24],['g2-03',28]],20],
    [10,'sec6-word-write','k10-early-number-word-',[['g1-01',22]],14],
  ];
  for(const [grade,section,prefix,units,added] of configs){
    const bank=bankFor(grade);
    const candidates=bank.questions.filter(q=>q.sectionId===section&&!q.examLegacy&&!q.retired);
    const pool=dedicatedPracticePool(candidates.filter(q=>!q.examOnly&&!isUnitPracticeQuestion(q)));
    const fresh=pool.filter(q=>q.id.startsWith(prefix));
    assert.equal(fresh.flatMap(parts).length,added);
    for(const [unit,expected] of units){
      const active=questionsThrough(wholeGradeWritingPool(wholeGradeReadingPool(pool,unit),unit),curriculum,bank.schoolGrade,unit);
      assert.equal(active.flatMap(parts).length,expected,grade+' '+unit);
      assert.ok(active.flatMap(parts).length>=20,grade+' '+unit);
    }
    const radicals={木:'木村林校',口:'名右',言:'読話記',儿:'元光先'};
    const existing=exposureIndex(candidates.filter(q=>!q.id.startsWith(prefix)).map(q=>[q.id,questionFingerprints(q)]));
    let classified={};
    for(const q of fresh){
      assert.ok(q.practiceOnly&&!q.examOnly&&!q.mockDedicated,q.id);
      assert.ok(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=bank.schoolGrade),q.id);
      const fp=questionFingerprints(q);
      assert.ok(fp.length&&!existing.has(q.id,fp),q.id);
      existing.add(q.id,fp);
      if(grade===5){
        assert.equal(new Set(q.choices).size,4);
        assert.ok(q.choices.includes(q.answer)&&q.referenceReading.split('・').length===2&&q.explanation);
        classified[q.answer]=(classified[q.answer]||0)+1;
      }else if(grade===9){
        assert.equal(q.items.length,2);
        assert.equal(new Set(q.items.map(p=>p.answer)).size,2);
        assert.ok(q.radicalName&&q.items.every(p=>p.boxes===1&&radicals[q.radical]?.includes(p.answer)));
      }else{
        assert.equal(q.boxes,1);
        assert.ok('一二三四五六七八九十'.includes(q.answer)&&q.cue);
      }
    }
    if(grade===5)assert.deepEqual(classified,{'音・音':6,'音・訓':4,'訓・音':3,'訓・訓':3});
  }
});


test('5級の全部首候補から、別形式の部首復習を選べる',()=>{
  const bank=bankFor(5);
  const eligible=bank.questions.filter(q=>q.sectionId==='radical-pair'&&!q.practiceOnly&&!q.retired&&!q.examLegacy);
  const targets=new Set(eligible.map(q=>q.target || q.targetChar));
  assert.equal(eligible.length,46);
  assert.equal(targets.size,45);
  assert.equal(grade5RadicalReview.length,targets.size);
  assert.deepEqual(new Set(grade5RadicalReview.map(q=>q.targetChar)),targets);
  const exclusions=eligible.map(q=>[q.id,reviewQuestionFingerprints(q)]);
  const pool={questions:grade5RadicalReview};
  assert.deepEqual(distinctPracticeQuestions(grade5RadicalReview,exclusions,grade5RadicalReview.length),grade5RadicalReview);
  for(const q of grade5RadicalReview){
    assert.equal(q.practiceOnly,true);
    assert.equal(q.choices.length,4);
    assert.equal(new Set(q.choices).size,4);
    assert.ok(q.choices.includes(q.answer));
    assert.notEqual(q.answer,q.targetChar);
    assert.ok([q.targetChar,...q.choices].every(c=>curriculum.glyphs[c]?.grade<=6));
    assert.equal(bank.questions.some(item=>item.id===q.id),false);
    assert.deepEqual(kanjiPracticePool(pool,q.targetChar,'radical',new Set()),[q]);
  }
  const asked=eligible.find(q=>q.target==='潮' || q.targetChar==='潮');
  const row={id:asked.id,sectionId:asked.sectionId,answer:['扌','さんずい'],
    marks:[{status:'wrong'},{status:'correct'}],kanjiKanaInk:[false,false]};
  const result={id:'radical-result',date:1,rows:[row],reviewedBank:true,reviewRevision:4,kanjiReviewVersion};
  const model=collectKanjiReview(result,new Map([[asked.id,asked]]),curriculum,[]);
  assert.deepEqual(model.errors.map(e=>[e.char,e.skill]),[['潮','radical']]);
  const retry=distinctPracticeQuestions(kanjiPracticePool(pool,'潮','radical',new Set([asked.id])),exclusions);
  assert.equal(retry.length,1);
  assert.equal(retry[0].subtype,'radical-membership');
});


test('6〜8級の全部首候補に、元の欄と同じ技能の復習が一つずつある',()=>{
  for (const [grade,count,section] of [[6,40,'radical-pair'],[7,28,'radical-writing'],[8,28,'radical-writing']]) {
    const bank=bankFor(grade);
    const groups=bank.questions.filter(q=>q.sectionId===section&&!q.retired&&!q.examLegacy&&!q.practiceOnly);
    const keys=new Set(groups.flatMap(q=>q.items.map(p=>radicalSlotReviewSource(q,p)?.key)));
    const practice=elementaryRadicalReview(grade);
    assert.equal(keys.size,count);
    assert.equal(practice.length,count);
    assert.deepEqual(new Set(practice.map(q=>q.slotReviewKey)),keys);
    assert.equal(distinctPracticeQuestions(practice,groups.map(q=>[q.id,reviewQuestionFingerprints(q)]),count).length,count);
    for (const q of practice) {
      assert.equal(q.practiceOnly,true);
      assert.equal(q.sectionId,section);
      assert.ok(!bank.questions.some(x=>x.id===q.id));
      const prompt=q.word || q.before+q.answer+q.after;
      assert.deepEqual(prompt.match(/\p{Unified_Ideograph}/gu).filter(c=>!(curriculum.glyphs[c]?.grade<=bank.schoolGrade)),[],q.id);
      if (q.type==='exam-ink') assert.ok(q.indices.every(i=>curriculum.glyphs[q.char].paths[i-1]),q.id);
    }
  }
});

test('対象欄の誤答だけを連結し、要確認の部首書字や単字の弱点と混同しない',()=>{
  for(const grade of [6,7,8]){
    const bank=bankFor(grade);
    const q=bank.questions.find(q=>q.sectionId===(grade===6?'radical-pair':'radical-writing')&&!q.examLegacy&&!q.retired);
    const ink=[[{x:0,y:0},{x:1,y:1}]];
    const row={id:q.id,sectionId:q.sectionId,answer:q.items.map((part,i)=>grade===6?(i===0?'別の部首名':ink):[ink]),
      marks:q.items.map((part,i)=>({status:grade===6&&i===0?'wrong':'review'})),
      kanjiKanaInk:q.items.map(()=>false)};
    const result={id:'result',date:1,rows:[row],reviewedBank:true,reviewRevision:4,kanjiReviewVersion,mock:true};
    const byId=new Map([[q.id,q]]);
    const linked=()=>radicalSlotMistakes(result,byId).map(item=>item.key);
    assert.deepEqual(linked(),grade===6?[radicalSlotReviewSource(q,q.items[0]).key]:[]);
    row.marks[1].manual=false;
    assert.deepEqual(linked(),grade===6?q.items.map(part=>radicalSlotReviewSource(q,part).key):[radicalSlotReviewSource(q,q.items[1]).key]);
    assert.equal(collectKanjiReview(result,byId,curriculum,[]).errors.length,0);
    row.assisted=true;
    assert.deepEqual(linked(),[]);
  }
});

test('grade five one-kanji reading reviews reuse independent practice and fill gaps outside the mock bank',()=>{
  const bank=bankFor(5);
  const existingIds=new Set(bank.questions.map(q=>q.id));
  const sources=Map.groupBy(bank.questions.filter(q=>
    q.sectionId==='reading' && !q.practiceOnly && !q.examLegacy && !q.retired &&
    ['reading-choice','reading'].includes(q.type) && /^\p{Unified_Ideograph}$/u.test(q.target)),q=>q.target);
  const byChar=new Map(grade5ReadingReview.map(q=>[q.target,q]));
  assert.equal(byChar.size,grade5ReadingReview.length);
  const bankWithPractice={...bank,questions:[...bank.questions,...grade5ReadingReview]};
  for (const seed of [1,17,69,126]) {
    assert.deepEqual(mockQuestions(bankWithPractice,random(seed)),mockQuestions(bank,random(seed)));
    assert.deepEqual(drawUnseen(bankWithPractice,'current',[],random(seed)),drawUnseen(bank,'current',[],random(seed)));
  }
  const prompts=exposureIndex(bank.questions.filter(q=>q.sectionId==='reading')
    .map(q=>[q.id,reviewQuestionFingerprints(q)]));
  const untouched=ids=>ids;
  const review=(q,replacements)=>readingReviewPractice(bank,replacements,q.target,
    [[q.id,reviewQuestionFingerprints(q)]],untouched);
  for (const q of grade5ReadingReview) {
    assert(q.practiceOnly && !existingIds.has(q.id),q.id);
    const fingerprints=reviewQuestionFingerprints(q);
    assert(!prompts.has(q.id,fingerprints),q.id);
    prompts.add(q.id,fingerprints);
    assert(sources.has(q.target) && curriculum.glyphs[q.target]?.grade<=6,q.id);
    assert.equal(markReading(q,q.answer).status,'correct');
    assert.equal(markReading(q,'まちがい').status,'wrong');
    const orig=sources.get(q.target);
    assert(orig.some(source=>review(source,[]).length===0),q.id);
    for (const source of orig) {
      const regular=review(source,[]);
      const actual=review(source,grade5ReadingReview);
      assert.deepEqual(actual,regular.length ? regular : [q],source.id);
    }
  }
  const known=[...sources].find(([char,list])=>!byChar.has(char) && review(list[0],[]).length)[1][0];
  const [existing]=review(known,[]);
  const lookalike={...known,id:'renamed',before:' '+known.before};
  const compound={...known,id:'compound',target:known.target+'字'};
  const candidates={questions:[known,lookalike,compound,existing]};
  assert.deepEqual(readingReviewPractice(candidates,[],known.target,
    [[known.id,reviewQuestionFingerprints(known)]],untouched),[existing]);
  const mockRow={id:compound.id,sectionId:compound.sectionId,answer:'あ',marks:[{status:'wrong'}],kanjiKanaInk:[false]};
  const result={mock:true,date:2,kanjiReviewVersion,rows:[mockRow]};
  const model=collectKanjiReview(result,new Map([[compound.id,compound]]),curriculum,[],null);
  assert.deepEqual(model.errors,[]);
  assert(model.followups.get('word').has(compound.id));
});

test('5–8級の読み復習は配当内の同じ読みを参照し、模試に同文・近似文を持ち込まない',()=>{
  const banks=new Map([5,6,7,8].map(g=>[g,bankFor(g)]));
  const readingPapers=new Map([...banks].map(([g,bank])=>[g,exposureIndex(bank.questions
    .filter(q=>q.sectionId.includes('reading') && !q.practiceOnly && !q.retired && !q.examLegacy)
    .map(q=>[q.id,reviewQuestionFingerprints(q)]))]));
  const refs=new Set();
  const files=new Map();
  const sample=readingSourceReferences[0];
  for (const reference of readingSourceReferences) {
    const [grade,char,reading,file,id]=reference;
    const g=Number(grade);
    assert.match(file,new RegExp('^kanken(?:'+(g+1)+'|'+(g+2)+')/'));
    assert.match(file,/\/data\/(unit-practice|whole-practice)\.json$/u);
    if (!files.has(file)) files.set(file,new Map(load(file).map(q=>[q.id,q])));
    const q=files.get(file).get(id);
    const bank=banks.get(g);
    assert(matchesReadingReference(q,reference,curriculum,bank.schoolGrade),id);
    assert(!matchesReadingReference({...q,answer:'べつ'},reference,curriculum,bank.schoolGrade),id);
    assert(!matchesReadingReference({...q,after:q.after+'鬱'},reference,curriculum,bank.schoolGrade),id);
    assert(!bank.questions.some(q=>q.id===id),id);
    const key=grade+'/'+char+'/'+reading;
    assert(!refs.has(key),key);
    refs.add(key);
    assert(!readingPapers.get(g).has(id,reviewQuestionFingerprints(q)),id);
  }
  const known=files.get(sample[3]).get(sample[4]);
  const alternate={...known,id:'other-reading',answer:'あ'};
  const near={...known,id:'different-id',before:'  '+known.before};
  const [grade,char,answer]=sample;
  const expected=new Set([answer]);
  const identity=items=>items;
  assert.deepEqual(readingReviewPractice({questions:[alternate]},[known],char,[],identity,expected),[known]);
  assert.deepEqual(readingReviewPractice({questions:[alternate]},[near],char,
    [[known.id,reviewQuestionFingerprints(known)]],identity,expected),[]);
  const bank=banks.get(6);
  const newByChar=new Map(grade6ReadingReview.map(q=>[q.target,q]));
  assert.equal(newByChar.size,grade6ReadingReview.length);
  for (const q of grade6ReadingReview) {
    const sources=bank.questions.filter(source=>source.sectionId==='reading' && !source.practiceOnly &&
      !source.retired && !source.examLegacy && source.target===q.target && source.answer===q.answer);
    assert(sources.length,q.id);
    assert.equal(curriculum.glyphs[q.target].grade,5);
    assert(matchesReadingReference(q,['6',q.target,q.answer,'',q.id],curriculum,bank.schoolGrade),q.id);
    assert(q.practiceOnly && !readingPapers.get(6).has(q.id,reviewQuestionFingerprints(q)),q.id);
    for (const source of sources) {
      assert(readingReviewPractice(bank,grade6ReadingReview,q.target,
        [[source.id,reviewQuestionFingerprints(source)]],identity,new Set([source.answer])).length,source.id);
    }
  }
  const extended={...bank,questions:[...bank.questions,...grade6ReadingReview]};
  for (const seed of [1,17,69,126]) {
    assert.deepEqual(mockQuestions(extended,random(seed)),mockQuestions(bank,random(seed)));
    assert.deepEqual(drawUnseen(extended,'current',[],random(seed)),drawUnseen(bank,'current',[],random(seed)));
  }
});

test('算定した新出字の読みごとに別の復習問題を持ち、模試プールには混ぜない',()=>{
  const banks=new Map([5,6,7,8].map(grade=>[grade,bankFor(grade)]));
  const fingerprints=exposureIndex([...banks.values()].flatMap(bank=>bank.questions.filter(q=>
    q.sectionId.includes('reading') && !q.retired).map(q=>[q.id,reviewQuestionFingerprints(q)])));
  const identity=items=>items;
  const authored=(grade,char)=>elementaryReadingDetail(grade).filter(q=>q.target===char);
  assert.deepEqual(authored(6,'易').map(q=>q.answer),['やす','えき']);
  assert.deepEqual(authored(6,'告').map(q=>q.answer),['つ','こく']);
  assert.deepEqual(authored(7,'法').map(q=>q.answer),['ほう','ぽう']);
  assert.deepEqual(authored(8,'去').map(q=>q.answer),['きょ','こ']);
  for (const [grade,bank] of banks) {
    const details=elementaryReadingDetail(grade);
    const sources=bank.questions.filter(q=>q.sectionId.includes('reading') &&
      !q.practiceOnly && !q.retired && !q.examLegacy);
    for (const q of details) {
      const signatures=reviewQuestionFingerprints(q);
      assert(q.practiceOnly && !fingerprints.has(q.id,signatures),q.id);
      fingerprints.add(q.id,signatures);
      assert.equal(curriculum.glyphs[q.target]?.grade,bank.schoolGrade,q.id);
      assert(matchesReadingReference(q,[grade,q.target,q.answer,'',q.id],curriculum,bank.schoolGrade),q.id);
      const matching=sources.filter(source=>parts(source).some(p=>
        ['reading','reading-choice'].includes(p.type || source.type) && p.target===q.target && p.answer===q.answer));
      assert(matching.length,q.id);
      for (const source of matching) {
        const selected=readingReviewPractice(bank,details,q.target,
          [[source.id,reviewQuestionFingerprints(source)]],identity,new Set([q.answer]));
        assert(selected.length && selected.every(candidate=>candidate.answer===q.answer),source.id);
      }
    }
    const augmented={...bank,questions:[...bank.questions,...details]};
    for (const seed of [17,69]) {
      assert.deepEqual(mockQuestions(augmented,random(seed)),mockQuestions(bank,random(seed)));
      assert.deepEqual(drawUnseen(augmented,'current',[],random(seed)),drawUnseen(bank,'current',[],random(seed)));
    }
  }
});

test('果物・昨日の部分問題を単字の弱点から外し、同語の別文を復習に使う',()=>{
  const bank=bankFor(7);
  const byId=new Map(bank.questions.map(q=>[q.id,q]));
  const picked=['k7-reading-631','k7-reading-632','k7-reading-715','k7-reading-716','k7-reading-pair-51'];
  const rows=picked.map(id=>{
    const q=byId.get(id);
    const indexes=parts(q).map((_,i)=>i);
    const answer=indexes.map(i=>wordReadingFor(q,i)?'あ':'');
    return {id,sectionId:q.sectionId,answer:q.items?answer:answer[0],
      marks:indexes.map(i=>({status:wordReadingFor(q,i)?'wrong':'blank'})),kanjiKanaInk:indexes.map(()=>false)};
  });
  const result={id:'word-review',date:2,kanjiReviewVersion,mock:true,rows};
  const model=collectKanjiReview(result,byId,curriculum,[],null);
  assert.deepEqual(model.errors,[]);
  assert.deepEqual(model.wordMistakes.map(({word,reading})=>[word,reading]),[['果物','くだもの'],['昨日','きのう']]);
  for (const entry of model.groups.flatMap(g=>g.asked)) for (const skill of entry.skills.values()) {
    assert(skill.refs.every(ref=>!wordReadingFor(byId.get(ref.id),ref.index)));
  }
  for (const {word,reading} of model.wordMistakes) {
    const candidates=[...bank.questions,...grade7WordReadingReview].filter(q=>!q.retired&&!q.examLegacy&&!q.examOnly &&
      q.target===word && q.answer===reading);
    const exclusions=rows.map(row=>[row.id,reviewQuestionFingerprints(byId.get(row.id))]);
    const practice=distinctPracticeQuestions(candidates,exclusions);
    assert(practice.length>=2);
    assert(!practice.some(q=>['k7-reading-633','k7-reading-717'].includes(q.id)));
  }
  const full=byId.get('k7-reading-633');
  assert.equal(markReading(full,'くだもの').status,'correct');
  assert.equal(markReading(byId.get('k7-reading-631'),'くだ').status,'correct');
  assert.equal(markReading(byId.get('k7-reading-716'),'う').status,'correct');
  const oral={...rows[0],kanjiKanaInk:[true]};
  const assisted={...rows[0],assisted:true};
  const correct={...rows[0],answer:'くだ',marks:[{status:'correct'}]};
  for (const row of [oral,assisted,correct]) {
    const review=collectKanjiReview({...result,rows:[row]},byId,curriculum,[],null);
    assert.deepEqual(review.wordMistakes,[]);
    assert.deepEqual(review.errors,[]);
  }
  assert(!kanjiPracticePool(bank,'果','reading',new Set()).some(q=>q.id==='k7-reading-631'));
  const standalone={id:'fruit-character',sectionId:'reading',type:'reading-choice',target:'果',answer:'か',before:'結',after:'を伝えた。'};
  byId.set(standalone.id,standalone);
  const old={id:'old',date:1,kanjiReviewVersion,kanjiErrors:[
    {char:'果',skill:'reading',id:'k7-reading-631',context:'果/くだ//やさいと/物をまいにちたべます/'},
  ]};
  const singleRow={id:standalone.id,sectionId:'reading',answer:'あ',marks:[{status:'wrong'}],kanjiKanaInk:[false]};
  const single=collectKanjiReview({...result,rows:[singleRow]},byId,curriculum,[old],null);
  assert.equal(single.errors.length,1);
  assert(!single.groups.flatMap(g=>g.asked).find(item=>item.char==='果').skills.get('reading').repeat);
  for(const seed of [17,69]) {
    const candidate={...bank,questions:[...bank.questions,...grade7WordReadingReview]};
    assert.deepEqual(mockQuestions(candidate,random(seed)),mockQuestions(bank,random(seed)));
    assert.deepEqual(drawUnseen(candidate,'current',[],random(seed)),drawUnseen(bank,'current',[],random(seed)));
  }
});

test('地名と熟字訓は級をまたいで語全体の復習に進み、旧版の採点は保持する',()=>{
  for (const [grade,id,expectedWord,expectedReading,legacyAnswer] of [
    [5,'k5-reading-557','茨城県','いばらきけん','き'],
    [6,'k6-reading-568','岐阜県','ぎふけん','ぎ'],
    [8,'k8-reading-149','時計','とけい','と'],
    [9,'k9-reading-304','栃木県','とちぎけん','ぎ'],
    [9,'k9-reading-315','昨日','きのう','う'],
    [5,'k5-reading-895',null,null,'やす'],
  ]) {
    const bank=bankFor(grade);
    const byId=new Map(bank.questions.map(q=>[q.id,q]));
    const q=byId.get(id);
    const result={id:'regional-review',date:2,kanjiReviewVersion,mock:true,reviewedBank:true,reviewRevision:999,rows:[
      {id,sectionId:q.sectionId,answer:'あ',marks:[{status:'wrong'}],kanjiKanaInk:[false]},
    ]};
    assert.equal(markReading(q,legacyAnswer).status,'correct',id);
    const model=collectKanjiReview(result,byId,curriculum,[],null);
    assert.deepEqual(model.errors,[],id);
    if (expectedWord) {
      assert.deepEqual(model.wordMistakes.map(({word,reading})=>[word,reading]),[[expectedWord,expectedReading]],id);
      const candidates=elementaryWordReadingReview(grade).filter(p=>p.target===expectedWord);
      const independent=distinctPracticeQuestions(candidates,[[id,reviewQuestionFingerprints(q)]]);
      assert(independent.some(p=>p.practiceOnly&&p.answer===expectedReading),id);
    } else {
      assert.equal(model.wordMistakes.length,0,id);
      assert.match(wordReadingFor(q,0).note,/送り仮名/u,id);
    }
  }
});

test('地名・接尾要素の模試欄は元の採点を保持し、語全体で二つの別文を選べる',()=>{
  const legacyAnswers={愛媛県:'ひめ',岡山県:'おか',埼玉県:'さい',宮崎県:'ざき',滋賀県:'し',
    鹿児島県:'か',奈良県:'な',大阪府:'さか',佐賀県:'さ',子供:'ども',皇后:'ごう'};
  const banks=new Map([5,6,7].map(grade=>[grade,bankFor(grade)]));
  const indexes=new Map([...banks].map(([grade,bank])=>[grade,new Map(bank.questions.map(q=>[q.id,q]))]));
  for(const [{word,reading},slots] of elementaryWholeWordRepeatSlots){
    for(const slot of slots.split(' ')){
      const [id,indexText]=slot.split('/');
      const grade=Number(id[1]), index=Number(indexText);
      const byId=indexes.get(grade), q=byId.get(id);
      assert(q,id);
      assert.equal(markReading(q,legacyAnswers[word]).status,'correct',id);
      assert.deepEqual(wordReadingFor(q,index),{word,reading},id);
      const result={id:'whole-word-review',date:2,kanjiReviewVersion,mock:true,reviewedBank:true,reviewRevision:999,
        rows:[{id,sectionId:q.sectionId,answer:'あ',marks:[{status:'wrong'}],kanjiKanaInk:[false]}]};
      const model=collectKanjiReview(result,byId,curriculum,[],null);
      assert.deepEqual(model.errors,[],id);
      assert.deepEqual(model.wordMistakes.map(item=>[item.word,item.reading]),[[word,reading]],id);
      const candidates=elementaryWordReadingReview(grade).filter(p=>p.target===word&&p.answer===reading);
      const independent=distinctPracticeQuestions(candidates,[[id,reviewQuestionFingerprints(q)]],2);
      assert.equal(independent.length,2,id);
      assert(independent.every(p=>p.practiceOnly&&!byId.has(p.id)),id);
    }
  }
});

test('配当級に一度だけ置いた設問を、上の級で同じID・技能の別問として使う',()=>{
  const digits=/^[ぁ-ゖー]+$/u;
  const ids=new Set();
  const all=new Map([5,6,7,8,9,10].map(grade=>[grade,bankFor(grade)]));
  const refs=new Map();
  const exposures=new Map([...all].map(([grade,bank])=>[grade,exposureIndex(bank.questions
    .filter(q=>!q.retired && !q.practiceOnly && !q.examLegacy)
    .map(q=>[q.id,reviewQuestionFingerprints(q)]))]));
  const sharedSet=new Map();
  for(const q of elementarySharedReview){
    const writing=q.type==='handwriting';
    const target=writing?q.answer:q.target;
    const expected=writing?q.reading:q.answer;
    assert(!ids.has(q.id) && q.practiceOnly && digits.test(expected),q.id);
    ids.add(q.id);
    assert.equal(curriculum.glyphs[target].grade,11-q.ownerGrade,q.id);
    assert(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=11-q.ownerGrade),q.id);
    assert.equal(assignedElementaryPractice(q.ownerGrade).filter(item=>item.id===q.id).length,1,q.id);
    if(writing) assert.equal(q.boxes,1,q.id);
    for (const grade of q.reviewGrades) {
      assert(grade<q.ownerGrade && sharedElementaryReviewFor(grade).includes(q),q.id);
      assert(!all.get(grade).questions.some(item=>item.id===q.id),q.id);
      assert(!exposures.get(grade).has(q.id,reviewQuestionFingerprints(q)),q.id);
      const key=grade+'/'+(writing?'w/'+target:'r/'+target+'/'+expected);
      const earlier=sharedSet.get(key);
      if(earlier) assert.equal(distinctPracticeQuestions([earlier,q],[]).length,2,q.id);
      sharedSet.set(key,q);
    }
    const pool={questions:[q]};
    assert.deepEqual(kanjiPracticePool(pool,target,writing?'writing':'reading',new Set()),[q]);
    assert.deepEqual(distinctPracticeQuestions([q],[[q.id,[]]]),[]);
  }
  for(const reference of sharedReadingSourceReferences){
    const [grade,target,kana,file,id]=reference;
    if(!refs.has(file)) refs.set(file,new Map(load(file).map(q=>[q.id,q])));
    const q=refs.get(file).get(id);
    assert(matchesReadingReference(q,reference,curriculum,11-Number(grade)),id);
    assert(!wordReadingFor(q,0) && !ids.has(id),id);
    const refKey=grade+'/r/'+target+'/'+kana;
    const authored=sharedSet.get(refKey);
    if(authored) assert.equal(distinctPracticeQuestions([authored,q],[]).length,2,refKey);
    sharedSet.set(refKey,q);
    assert(!exposures.get(Number(grade)).has(q.id,reviewQuestionFingerprints(q)),q.id);
  }
  for(const reference of sharedWritingSourceReferences){
    const [grade,target,,file,id]=reference;
    if(!refs.has(file)) refs.set(file,new Map(load(file).map(q=>[q.id,q])));
    const q=refs.get(file).get(id);
    assert(matchesWritingReference(q,reference,curriculum,11-Number(grade)),id);
    assert(!matchesWritingReference({...q,givenKanji:'字'},reference,curriculum,11-Number(grade)),id);
    assert(!matchesWritingReference({...q,boxes:2},reference,curriculum,11-Number(grade)),id);
    assert(!ids.has(id) && !all.get(Number(grade)).questions.some(item=>item.id===id),id);
    const refKey=grade+'/w/'+target;
    const authored = sharedSet.get(refKey);
    if (authored) assert.equal(distinctPracticeQuestions([authored,q],[]).length,2,refKey);
    sharedSet.set(refKey,q);
    for(const exposuresForGrade of exposures.values()){
      assert(!exposuresForGrade.has(id,reviewQuestionFingerprints(q)),id);
    }
  }
  for(const [grade,bank] of all){
    const originals=assignedElementaryPractice(grade);
    const expanded=bankFor(grade,originals);
    for(const format of grade===9?['current','stroke-ending']:['current']){
      for(const seed of [17,126]){
        assert.deepEqual(mockQuestions(expanded,random(seed),format),mockQuestions(bank,random(seed),format));
        assert.deepEqual(drawUnseen(expanded,format,[],random(seed)),drawUnseen(bank,format,[],random(seed)));
      }
    }
  }
});

test('5〜10級の模試の直接一字課題には既出と異なる同技能の別問が二つある',()=>{
  const sourceBanks=new Map();
  for(const grade of [5,6,7,8,9,10]){
    const bank=bankFor(grade,assignedElementaryPractice(grade));
    const isReading=p=>['reading','reading-choice'].includes(p.type) && /^\p{Unified_Ideograph}$/u.test(p.target||'');
    const isWriting=(q,p)=>p.type==='handwriting' && p.boxes===1 && !p.givenKanji && !p.kanaTail &&
      /^\p{Unified_Ideograph}$/u.test(p.answer||'') && !['relations','antonym','four-kanji','proverbs','common'].includes(q.sectionId);
    const key=(q,p)=>isReading(p)?'r/'+p.target+'/'+p.answer:isWriting(q,p)?'w/'+p.answer:null;
    const pool=[...bank.questions,...sharedElementaryReviewFor(grade),...elementaryReadingDetail(grade),
      ...(grade===5?grade5ReadingReview:grade===6?grade6ReadingReview:[])].filter(q=>
      !q.items&&!q.pair&&!q.retired&&!q.examLegacy&&!q.examOnly&&!q.radical&&!q.cue&&!wordReadingFor(q,0));
    for(const [references,matches] of [[readingSourceReferences,matchesReadingReference],
      [sharedReadingSourceReferences,matchesReadingReference],[sharedWritingSourceReferences,matchesWritingReference]]){
      for(const ref of references.filter(([destination])=>Number(destination)===grade)){
        const [,,,file,id]=ref;
        if(!sourceBanks.has(file)) sourceBanks.set(file,new Map(load(file).map(q=>[q.id,q])));
        const q=sourceBanks.get(file).get(id);
        if(matches(q,ref,curriculum,bank.schoolGrade)) pool.push(q);
      }
    }
    const byKey=Map.groupBy(pool,q=>key(q,q));
    const formats=grade===9?['current','stroke-ending']:['current'];
    const mock=new Map();
    for(const section of formats.flatMap(format=>examSections(bank,format))){
      const active=bank.questions.filter(q=>q.sectionId===section.id&&!q.practiceOnly&&!q.retired&&!q.examLegacy);
      const dedicated=active.filter(q=>q.dedicatedSection);
      const candidates=dedicated.length?dedicated:section.examSizes?
        active.filter(q=>(q.radical||q.examOnly)&&section.examSizes.includes(q.items?.length)):active;
      for(const q of candidates) mock.set(q.id,q);
    }
    let checked=0;
    for(const q of mock.values()){
      if(q.radical) continue;
      for(const [index,p] of parts(q).entries()){
        const direct=key(q,p);
        if(!direct||p.cue||wordReadingFor(q,index)) continue;
        const candidates=byKey.get(direct)||[];
        const available=distinctPracticeQuestions(candidates,[[q.id,reviewQuestionFingerprints(q)]],2);
        assert.equal(available.length,2,grade+'級 '+q.id+'/'+index+' '+direct);
        checked++;
      }
    }
    assert(checked>0);
  }
});

test('同字で別々の読みを誤ったときは、双方の別文を同時に選べる',()=>{
  const reading=(id,answer,before,after)=>({id,answer,before,after,target:'日',type:'reading-choice'});
  const a=reading('day-1','ひ','雨がやんで','が差した。');
  const b=reading('day-2','ひ','雲にかくれて','が見えない。');
  const c=reading('sun-1','にち','はがきに八月五','と書いた。');
  const d=reading('sun-2','にち','夏休みは三十','ある。');
  const other=reading('other-reading','び','日よう','に行く。');
  const questions=readingReviewPractice({questions:[a,b,c,other]},[d],'日',[],items=>items,new Set(['ひ','にち']));
  assert.deepEqual(questions.map(q=>q.id),['day-1','sun-1','day-2']);
});
