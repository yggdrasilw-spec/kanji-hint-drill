import assert from 'node:assert/strict';
import test from 'node:test';
import {fixedKanjiReviewPractice,collectKanjiReview,distinctPracticeQuestions,kanjiPracticePool,kanjiReviewVersion,reviewQuestionFingerprints} from '../kanken/shared/kanji-review.mjs';
import {fixedReviewPractice} from '../kanken/shared/fixed-review-practice.mjs';
import {createStorage} from '../kanken/shared/kanken-storage.mjs';

import {mockPapers as pre1Papers} from '../kanken-pre1/mock-questions.mjs';
import {practiceItems as pre1Practice} from '../kanken-pre1/questions.mjs';
import {linkedReviewPractice} from '../kanken-pre1/practice-linked-review.mjs';
import {studiedCharacters} from '../kanken-pre1/studied-characters.mjs';
import {firstGrade3Paper,grade3Practice} from '../kanken3/questions.mjs';
import {secondGrade3Paper} from '../kanken3/paper2.mjs';
import {thirdGrade3Paper} from '../kanken3/paper3.mjs';
import {grade4Questions} from '../kanken4/grade4-questions.mjs';
import {validateGrade4Questions} from '../kanken4/grade4-validation.mjs';
import {grade4PracticeExamDepth} from '../kanken4/grade4-practice-exam-depth.mjs';
import {grade4PracticeFull} from '../kanken4/grade4-practice-full.mjs';
import {grade3PracticeIdiomRadical} from '../kanken3/practice-idiom-radical.mjs';
import {grade3PracticeWordRelations} from '../kanken3/practice-word-relations.mjs';
import {editingContextPractice} from '../kanken/shared/editing-context-practice.mjs';
import {grade4PracticeExtra} from '../kanken4/grade4-practice-extra.mjs';
import {homophoneContextPractice,structureContextPractice} from '../kanken/shared/structure-homophone-practice.mjs';
import {grade3PracticeExamDepth} from '../kanken3/practice-exam-depth.mjs';
import {grade3PracticeFormats} from '../kanken3/practice-formats.mjs';
import {grade4PracticeFormats} from '../kanken4/grade4-practice-formats.mjs';
import {relationPractice} from '../kanken/shared/relation-context-practice.mjs';
import {compoundWritingPractice} from '../kanken/shared/compound-writing-practice.mjs';
import {compoundReadingPractice} from '../kanken/shared/compound-reading-practice.mjs';
import {phraseContextPractice} from '../kanken/shared/phrase-context-practice.mjs';
import {hasSamePhraseReview,phraseReviewErrors,phraseReviewFingerprints,phraseReviewPractice,phraseReviewTarget} from '../kanken/shared/phrase-review.mjs';
import {grade4MockQuestions} from '../kanken4/grade4-mock-questions.mjs';
import {secondGrade4Paper} from '../kanken4/grade4-mock-paper2.mjs';
import {thirdGrade4Paper} from '../kanken4/grade4-mock-paper3.mjs';
import {radicalReviewPractice} from '../kanken/shared/linked-radical-practice.mjs';

import {readFileSync} from 'node:fs';
import {pre2LinkedPractice,grade2LinkedPractice} from '../kanken/shared/linked-literacy-practice.mjs';
import {practiceItems as pre2Practice} from '../kanken-pre2/practice.mjs';
import {practiceItems as grade2Practice} from '../kanken2/practice.mjs';
import {papers as pre2Papers} from '../kanken-pre2/papers.mjs';
import {papers as grade2Papers} from '../kanken2/papers.mjs';

const curriculum = {
  grades:[{grade:1},{grade:5},{grade:6}],
  glyphs:{一:{grade:1},姿:{grade:6},認:{grade:6},筋:{grade:6},改:{grade:4},整:{grade:3},健:{grade:4},
    察:{grade:4},額:{grade:5},造:{grade:5},再:{grade:5},夢:{grade:5}}
};
const read = (id,target,before='') => ({id,sectionId:'reading',type:'reading-choice',target,answer:'かな',before,after:'。'});
const write = (id,answer,fields={})=>({id,sectionId:'sentence-writing',type:'handwriting',answer,boxes:[...answer].length,...fields});
const confirmInk = [[[{x:5,y:10}]]];
const mark = (q,status,answer='べつ',extra={}) => ({
  id:q.id,sectionId:q.sectionId,answer,kanjiKanaInk:[false],marks:[{status,...extra}]
});
const paper = (rows,fields={}) => ({
  mock:true,id:'current',date:5000,kanjiReviewVersion,reviewedBank:true,reviewRevision:4,rows,...fields
});
const model = (result,qs,history=[]) => collectKanjiReview(result,new Map(qs.map(q=>[q.id,q])),curriculum,history);
const get = (data,grade,char,skill) => data.groups.find(row=>row.grade===grade).asked.find(row=>row.char===char)?.skills.get(skill);

test('counts one explicit question at a time and keeps whole-word marks separate',()=>{
  const q=read('r','姿','選手の');
  const r=read('previous','一');
  const term=read('word','筋認','これを');
  const pair={id:'reading-pair',type:'reading-choice',sectionId:'reading',pair:[
    {target:'額',answer:'かな'},{target:'造',answer:'かな'}]};
  const result=paper([
    mark(q,'wrong'),mark(r,'correct','かな'),mark(term,'wrong'),
    {id:pair.id,sectionId:pair.sectionId,answer:['かな','ちがう'],kanjiKanaInk:[false,false],marks:[{status:'correct'},{status:'wrong'}]}]);
  const audit=model(result,[q,r,term,pair]);
  assert.equal(get(audit,6,'姿','reading').wrong,1);
  assert.equal(get(audit,6,'認','reading').unknown,1);
  assert.equal(get(audit,5,'額','reading').correct,1);
  assert.equal(get(audit,5,'造','reading').wrong,1);
  assert.deepEqual(audit.errors.map(e=>e.char),['姿','造']);
  assert.equal(audit.groups.find(g=>g.grade===6).unknown,2);
  assert.equal(audit.followups.get('word').size,1);
});

test('requires an earlier versioned mock and different prompts for repeated errors',()=>{
  const first=read('old','姿','立つ'); const clone={...first,id:'copy'};
  const second=read('different','姿','見本の');
  const prior=paper([mark(first,'wrong')],{id:'before',date:4000});
  const errors=model(prior,[first]).errors;
  const history=[{id:prior.id,date:prior.date,kanjiReviewVersion,kanjiErrors:errors}];
  assert.equal(get(model(paper([mark(second,'wrong')]),[second],history),6,'姿','reading').repeat,true);
  assert.equal(get(model(paper([mark(clone,'wrong')]),[clone],history),6,'姿','reading').repeat,false);
  assert.equal(get(model(paper([mark(first,'wrong'),mark(second,'wrong')]),[first,second],[]),6,'姿','reading').repeat,false);
  assert.equal(get(model(paper([mark(second,'wrong')]),[second],[{...history[0],id:'current'}]),6,'姿','reading').repeat,false);
  assert.equal(get(model(paper([mark(second,'wrong')]),[second],[{...history[0],date:6000}]),6,'姿','reading').repeat,false);
  const otherSkill={...history[0],kanjiErrors:errors.map(x=>({...x,skill:'writing'}))};
  assert.equal(get(model(paper([mark(second,'wrong')]),[second],[otherSkill]),6,'姿','reading').repeat,false);
  assert.equal(get(model(paper([mark(second,'correct','かな')]),[second],history),6,'姿','reading').repeat,false);
});

test('does not declare kana recognition, automatic handwriting errors, hints or blanks to be weaknesses',()=>{
  const selected=read('direct','額');
  const recognized=read('kana-ink','造');
  const writing=write('writing','認');
  const verified=write('manual','筋');
  const hinted=write('hint','姿',{cue:'手がかり'});
  const word=write('compound','再造');
  const blank=read('blank','夢');
  const r=paper([
    mark(selected,'wrong'),{...mark(recognized,'wrong'),kanjiKanaInk:[true]},
    mark(writing,'wrong',confirmInk),mark(verified,'review',confirmInk,{manual:false}),
    mark(hinted,'wrong',confirmInk),mark(word,'wrong',confirmInk),
    mark(blank,'blank',null)
  ],{kanjiReviewTimedOut:true});
  const data=model(r,[selected,recognized,writing,verified,hinted,word,blank]);
  assert.deepEqual(data.errors.map(e=>e.char),['額','筋']);
  assert.equal(get(data,6,'認','writing').unknown,1);
  assert.equal(data.followups.get('timeout').has('blank'),true);
  assert.equal(data.followups.get('ink').size,2);
  assert.equal(data.followups.get('hint').has('hint'),true);
  assert.equal(data.followups.get('word').has('compound'),true);
  const prior=model({...r,kanjiReviewVersion:undefined},[selected,recognized,writing,verified,hinted,word,blank]);
  assert.equal(prior.recorded,false);
  assert.deepEqual(prior.errors,[]);
  assert.deepEqual(prior.groups.find(g=>g.grade===6).unasked,[]);
  assert.ok(data.groups.find(g=>g.grade===1).unasked.includes('一'));
});

test('requires a unique target for radical group errors and does not count option glyphs',()=>{
  const single={id:'single',sectionId:'radical-pair',target:'姿',items:[{type:'choice-generic',answer:'女'}]};
  const shared={id:'shared',sectionId:'radical-pair',target:'造再',items:[{type:'choice-generic',answer:'しんにょう'}]};
  const r=paper([{...mark(single,'wrong'),answer:['一']},{...mark(shared,'wrong'),answer:['めへん']}]);
  const data=model(r,[single,shared]);
  assert.deepEqual(data.errors.map(e=>e.char),['姿']);
  assert.equal(data.groups.find(g=>g.grade===1).asked.length,0);
  assert.equal(get(data,5,'造','radical').unknown,1);
});

test('practice uses a different single-target question from the same bank',()=>{
  const a=read('used','姿'); const b=read('next','姿');
  const bank={questions:[a,b,read('other','一'),{...b,id:'retired',retired:true},{...b,id:'exam',examOnly:true},
    write('other-skill','姿'),read('multi','姿筋')]};
  assert.deepEqual(kanjiPracticePool(bank,'姿','reading',new Set([a.id])),[b]);
  assert.deepEqual(kanjiPracticePool(bank,'認','reading',new Set()),[]);
});

test('stores only the evidence needed for recurrence in existing mock history',()=>{
  const fake = new Map();
  globalThis.localStorage={getItem:k=>fake.get(k)??null,setItem:(k,v)=>fake.set(k,v)};
  try {
    const {state,finish}=createStorage(5,()=>assert.fail('storage error'));
    state.saved={id:'current'};
    const q=read('past','姿');
    const result={...paper([mark(q,'wrong')]),score:2,sections:[]};
    result.kanjiErrors=model(result,[q]).errors;
    finish(result);
    assert.equal(state.saved,null);
    assert.equal(state.history.length,1);
    assert.deepEqual(state.history[0].kanjiErrors,result.kanjiErrors);
    assert.equal(state.history[0].rows,undefined);
    finish({...paper([]),id:'practice',mock:false},true,{rememberResult:false});
    assert.equal(state.lastResult.id,'current');
    finish({...result,kanjiErrors:[]},false);
    assert.equal(state.history.length,1);
    assert.deepEqual(state.history[0].kanjiErrors,[]);
    assert.equal(state.weak[q.id],1);
  } finally {delete globalThis.localStorage;}
});


test('keeps assisted and one-box vocabulary answers out of individual weaknesses',()=>{
  const relation={...write('relation','認'),sectionId:'relations'};
  const idiom={...write('idiom','筋'),sectionId:'four-kanji'};
  const assisted=read('assisted','姿');
  const group=paper([
    mark(relation,'review',confirmInk,{manual:false}),
    mark(idiom,'review',confirmInk,{manual:false}),
    {...mark(assisted,'wrong'),assisted:true},
  ]);
  const data=model(group,[relation,idiom,assisted]);
  assert.deepEqual(data.errors,[]);
  assert.equal(data.followups.get('hint').has('assisted'),true);
  assert.deepEqual(kanjiPracticePool({questions:[relation,idiom]},'認','writing',new Set()),[]);
});

test('filters out every fixed paper ID and equivalent practice prompts',()=>{
  const first={...read('fixed-paper','姿','練習の前に、鏡の前で立つ'),after:'を確かめた。'};
  const near={...first,id:'near',after:'を確かめろ。'};
  const same={...first,id:'copy'};
  const alias={...first,id:'reused',sourceId:first.id,before:'別の文章'};
  const later=read('later','姿','山で遠ざかる動物の');
  const duplicate={...later,id:'later-copy'};
  assert.deepEqual(distinctPracticeQuestions([first,same,near,alias,later,duplicate],[[first.id,reviewQuestionFingerprints(first)]]),[later]);
});


test('compares writing sentences by their kanji and context, including when the printed clue is kana',()=>{
  const first=write('w-mock','兜',{target:'カブト',reading:'かぶと',before:'武具の展示で、頭を守る',after:'を横から観察した。'});
  const duplicate={...first,id:'w-copy'};
  const different={...first,id:'w-practice',before:'古い絵から、武将が頭に載せた',after:'の飾りを描き写した。'};
  assert.deepEqual(distinctPracticeQuestions([duplicate,different],[[first.id,reviewQuestionFingerprints(first)]]),[different]);
});


test('部首の形と名前を区別し、3・4級の固定模試で問う全対象字に部首名の復習がある',()=>{
  const groups = {
    '3':[firstGrade3Paper.questions,secondGrade3Paper.questions,thirdGrade3Paper.questions],
    '4':[grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions],
  };
  for (const [grade,papers] of Object.entries(groups)) {
    const targets = papers.flat().filter(q=>q.sectionId==='radical-pair');
    const drills = radicalReviewPractice(grade);
    const signatures = targets.map(q=>[q.id,reviewQuestionFingerprints(q)]);
    assert.deepEqual(new Set(drills.map(q=>q.targetChar)),new Set(targets.map(q=>q.targetChar || q.target)));
    assert.equal(drills.length,30);
    assert.deepEqual([...Map.groupBy(drills,q=>q.set).values()].map(list=>list.length),[10,10,10]);
    for (const q of drills) {
      assert.equal(q.practiceOnly,true);
      assert.equal(q.choices.length,4);
      assert.equal(new Set(q.choices).size,4);
      assert.ok(q.choices.includes(q.answer));
      assert.match(q.answer,/^[ぁ-ゖ]+$/u);
      const pool = kanjiPracticePool({questions:drills},q.targetChar,'radical',new Set());
      const copy = {...q,id:q.id+'-copy',choices:q.choices.slice().reverse()};
      assert.deepEqual(distinctPracticeQuestions([...pool,copy],signatures),[q]);
    }
  }
});

test('準1級の別文脈の練習は模試の一字課題に対応し、模試の題を再利用しない',()=>{
  const fixed = pre1Papers.flatMap(paper=>paper.questions);
  const signatures = fixed.map(q=>[q.id,reviewQuestionFingerprints(q)]);
  const scope = new Set(studiedCharacters);
  const observed = new Set();
  const prior = [...signatures,...pre1Practice.map(q=>[q.id,reviewQuestionFingerprints(q)])];
  assert.equal(distinctPracticeQuestions(linkedReviewPractice,prior,linkedReviewPractice.length).length,linkedReviewPractice.length);
  for (const q of linkedReviewPractice) {
    const skill = q.type==='handwriting' ? 'writing' : 'reading';
    const target = skill==='writing' ? q.answer : q.target;
    assert.deepEqual((q.before+target+q.after).match(/\p{Unified_Ideograph}/gu).filter(char=>!scope.has(char)),[],q.id);
    assert.equal(q.practiceOnly,true);
    assert.ok(typeof q.before==='string' && q.after && !q.before.includes('□') && !q.after.includes('□'),q.id);
    assert.ok(fixed.some(p=>(p.items || [p]).some(part=>
      skill==='writing' ? part.type==='handwriting' && part.answer===target :
      part.type==='reading-choice' && part.target===target)),q.id);
    assert.equal(observed.has(skill+target),false,q.id);
    observed.add(skill+target);
    assert.deepEqual(distinctPracticeQuestions([q],signatures),[q]);
    if (skill==='writing') {
      assert.equal(q.boxes,1);
      assert.equal((q.before+q.after).includes(q.answer),false,q.id);
    } else assert.equal(q.requireHiragana,true);
  }
});


test('準2・2級の追加復習は同じ字と技能に対応し、固定模試と既存練習の重複を避ける',()=>{
  const load = path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
  const glyphs = load('data/curriculum.json').glyphs;
  const pre2Scope = new Set([...Object.keys(glyphs),...load('kanken/data/upper-allocation.json')['4'],
    ...load('kanken3/data/allocation.json'),...load('kanken-pre2/data/allocation.json')]);
  const grade2Scope = new Set([...pre2Scope,...load('kanken2/data/allocation.json')]);
  const guides = {...load('kanken-pre2/data/paths.json'),...load('kanken2/data/paths.json'),
    ...load('kanken-pre2/data/coverage-round-paths.json')};
  for (const [items,counts,scope,practice,papers] of [
    [pre2LinkedPractice,[35,15],pre2Scope,pre2Practice,pre2Papers],
    [grade2LinkedPractice,[29,12],grade2Scope,grade2Practice,grade2Papers],
  ]) {
    assert.deepEqual([...Map.groupBy(items,q=>q.sectionId).values()].map(rows=>rows.length),counts);
    const fixed = papers.flatMap(paper=>paper.questions);
    const signatures = [...fixed,...practice].map(q=>[q.id,reviewQuestionFingerprints(q)]);
    assert.equal(distinctPracticeQuestions(items,signatures,items.length).length,items.length);
    for (const q of items) {
      const read = q.type==='reading-choice';
      const target = read ? q.target : q.answer;
      const skill = read ? 'reading' : 'writing';
      assert.ok(q.practiceOnly && q.before && q.after,q.id);
      assert.equal([...target].length,1,q.id);
      assert.deepEqual((q.before+target+q.after).match(/\p{Unified_Ideograph}/gu).filter(c=>!scope.has(c)),[],q.id);
      assert.ok(fixed.some(p=>(p.items || [p]).some(part=>
        read ? part.type==='reading-choice' && part.target===target : part.type==='handwriting' && part.answer===target)),q.id);
      assert.deepEqual(kanjiPracticePool({questions:practice},target,skill,new Set(fixed.map(item=>item.id))),[],q.id);
      assert.deepEqual(kanjiPracticePool({questions:items},target,skill,new Set()),[q]);
      if (!read) {
        assert.equal(q.boxes,1,q.id);
        assert.ok((glyphs[target]?.paths || guides[target])?.length,q.id);
        assert.equal((q.before+q.after).includes(target),false,q.id);
      }
    }
  }
});

test('固定模試の復習は同字同読・許容読みを使い、表層が同じ出題を除く',()=>{
  const old={...read('old','退','横に'),after:'いた。',answer:'しりぞ'};
  const repeat={...old,id:'repeat'};
  const different={...read('different','退','予定より早く'),after:'職した。',answer:'たい'};
  const alternate={...read('alternate','退','危険な現場から'),after:'いた。',answer:'しりぞ'};
  assert.deepEqual(fixedKanjiReviewPractice({questions:[repeat,different,alternate]},'退','reading',
    [[old.id,reviewQuestionFingerprints(old)]],['しりぞ']).map(q=>q.id),['alternate']);
  const k={...read('hammer','鎚','木に'),after:'を打ちつけた。',answer:'つち',acceptedReadings:['かなづち']};
  assert.deepEqual(fixedKanjiReviewPractice({questions:[k]},'鎚','reading',[],['かなづち']),[k]);
});

test('準1級の熟字訓や異体字の保留欄は、字別の誤答に数えず表記を確認できる',()=>{
  const byId=new Map(pre1Papers.flatMap(p=>p.questions).map(q=>[q.id,q]));
  for(const id of ['kp1-m3-outside-03','kp1-m2-outside-10','kp1-m2-onkun-05','kp1-m1-sentence-writing-08',
    'kp1-m2-sentence-writing-14','kp1-m2-sentence-writing-15','kp1-m2-article-write-04']){
    const q=byId.get(id);
    const parts=q.items||[q];
    const result={id:'form-review',date:2,kanjiReviewVersion,mock:true,rows:[
      {id,sectionId:q.sectionId,answer:'あ',marks:parts.map(()=>({status:'wrong'})),kanjiKanaInk:parts.map(()=>false)},
    ]};
    const model=collectKanjiReview(result,byId,curriculum,[],null);
    assert(model.followups.get('form')?.get(id)?.note,id);
    assert(!model.errors.some(e=>e.id===id),id);
  }
});

test('上位の追加復習は全固定模試と重複せず、再利用は元のIDを保つ',async ()=>{
  const all=[
    ...grade4MockQuestions,...secondGrade4Paper.questions,...thirdGrade4Paper.questions,
    ...[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper,...pre2Papers,...grade2Papers,...pre1Papers].flatMap(p=>p.questions),
  ];
  const prior=all.map(q=>[q.id,reviewQuestionFingerprints(q)]);
  const localFetch=async url=>({ok:true,json:()=>JSON.parse(readFileSync(url,'utf8'))});
  for(const grade of ['4','3','pre2','2','pre1']){
    const practice=await fixedReviewPractice(grade,localFetch);
    assert(practice.length>0);
    assert(practice.every(q=>q.practiceOnly&&q.gradeId===grade));
    assert.equal(distinctPracticeQuestions(practice,prior,practice.length).length,practice.length,grade);
    if(grade==='4')assert(practice.some(q=>q.id==='k5-unit-practice-046'));
    if(grade==='3')assert(practice.some(q=>q.id==='k4-x56-w-8352'));
  }
});

test('準1級の表外訓「将いる」は下線の「ひき」で採点し、二つの別文脈へ進める',async ()=>{
  const original=pre1Papers.flatMap(p=>p.questions).find(q=>q.id==='kp1-m3-outside-07');
  assert.equal(original.target,'将');
  assert.match(original.after,/^いる/u);
  assert.equal(original.answer,'ひき');
  const practice=await fixedReviewPractice('pre1');
  const exclusions=pre1Papers.flatMap(p=>p.questions.map(q=>[q.id,reviewQuestionFingerprints(q)]));
  const candidates=fixedKanjiReviewPractice({questions:practice},'将','reading',exclusions,['ひき'],undefined,2);
  assert.equal(candidates.length,2);
  for(const q of candidates){
    assert.equal(q.answer,'ひき');
    assert.match(q.after,/^い[るて]/u,q.id);
    assert(!q.before.includes('将'),q.id);
    assert(q.practiceOnly,q.id);
  }
});

test('固定模試の四字熟語195欄と故事30欄に同形式の別語があり、同じ語は別文脈だけを出す',()=>{
  const grades=[
    ['4',[{questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper],[...grade4Questions,...grade4PracticeExamDepth]],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper],[...grade3Practice,...grade3PracticeIdiomRadical]],
    ['pre2',pre2Papers,pre2Practice],['2',grade2Papers,grade2Practice],['pre1',pre1Papers,pre1Practice],
  ];
  let idioms=0,proverbs=0,sameCount=0;
  for(const [grade,fixed,practice] of grades){
    const originals=fixed.flatMap(p=>p.questions);
    const seen=originals.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const bank=[...practice,...phraseContextPractice(grade)];
    for(const q of originals)for(const [index] of (q.items||q.pair||[q]).entries()){
      const target=phraseReviewTarget(q,index);
      if(!target || !['four-kanji','proverbs'].includes(target.section))continue;
      if(target.section==='four-kanji')idioms++;
      else proverbs++;
      const other=phraseReviewPractice(bank,target,'other',seen);
      assert(other.length>=2,q.id);
      assert.equal(new Set(other.map(item=>phraseReviewTarget(item).term)).size,other.length,q.id);
      for(const item of other){
        const t=phraseReviewTarget(item);
        assert.notEqual(t.term,target.term,q.id);
        assert.deepEqual([t.section,t.skill,t.type,t.boxes,t.withBank],
          [target.section,target.skill,target.type,target.boxes,target.withBank],q.id);
      }
      const same=phraseReviewPractice(bank,target,'same',seen);
      assert.equal(same.length>0,hasSamePhraseReview(q.id,index),q.id);
      if(same.length)sameCount++;
      for(const item of same){
        const candidate=phraseReviewTarget(item);
        assert.equal(candidate.term,target.term,q.id);
        assert.equal(candidate.answer,target.answer,q.id);
        assert.notEqual(candidate.context,target.context,q.id);
        if(item.choices)assert.equal(item.choices.filter(choice=>choice===item.answer).length,1,item.id);
      }
    }
  }
  assert.equal(idioms,195);
  assert.equal(proverbs,30);
  assert.equal(sameCount,37);
});

test('語句の復習は採点済みの誤答だけを扱い、候補が尽きたら空のまま返す',()=>{
  const q=grade2Papers[0].questions.find(item=>item.id==='k2-four-kanji-m1-01');
  const byId=new Map([[q.id,q]]);
  const row={id:q.id,sectionId:q.sectionId,marks:[{status:'review'}]};
  const result={mock:true,kanjiReviewVersion,reviewedBank:true,reviewRevision:999,rows:[row]};
  assert.equal(phraseReviewErrors(result,byId).length,0);
  row.marks[0].manual=false;
  const [mistake]=phraseReviewErrors(result,byId);
  assert.equal(mistake.target.skill,'completion');
  assert.equal(phraseReviewErrors({...result,mock:false},byId).length,0);
  assert.equal(phraseReviewErrors({...result,rows:[{...row,assisted:true}]},byId).length,0);
  const bank=phraseContextPractice('2');
  const exclusions=bank.map(item=>[item.id,phraseReviewFingerprints(item)]);
  assert.deepEqual(phraseReviewPractice(bank,mistake.target,'same',exclusions),[]);
  assert.deepEqual(phraseReviewPractice(bank,mistake.target,'other',exclusions),[]);
});

test('4級の語句別文脈は練習バンクの配当と表示契約を満たす',()=>{
  const load = path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const school = load('../data/curriculum.json');
  const allocation = load('../kanken/data/upper-allocation.json');
  const scope = new Set([...Object.keys(school.glyphs),...allocation['4']]);
  validateGrade4Questions([...phraseContextPractice('4'),...compoundReadingPractice('4'),...compoundWritingPractice('4'),...relationPractice('4'),...homophoneContextPractice('4'),...structureContextPractice('4'),...editingContextPractice('4')],scope,()=>[1]);
});


test('上位5級の熟語読み318欄に独立した同語練習があり、異読と単字の扱いを維持する',()=>{
  const grades=[
    ['4',[{questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper],77],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper],63],
    ['pre2',pre2Papers,60],['2',grade2Papers,58],['pre1',pre1Papers,60],
  ];
  const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
  const scope=new Set(Object.keys(load('../data/curriculum.json').glyphs));
  const allocations={
    4:load('../kanken/data/upper-allocation.json')['4'],
    3:load('../kanken3/data/allocation.json'),
    pre2:load('../kanken-pre2/data/allocation.json'),
    2:load('../kanken2/data/allocation.json'),
  };
  for(const [grade,papers,count] of grades){
    for(const c of allocations[grade] || [])scope.add(c);
    const originals=papers.flatMap(p=>p.questions);
    const byId=new Map(originals.map(q=>[q.id,q]));
    const exclusions=originals.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const reused=pre1Practice.filter(q=>q.id==='kp1-context-article-read-10');
    const authored=compoundReadingPractice(grade);
    if(allocations[grade])for(const q of authored){
      const glyphs=(q.before+q.target+q.after).match(/\p{Unified_Ideograph}/gu);
      assert(glyphs.every(c=>scope.has(c)),q.id);
    }
    const practice=grade==='pre1' ? [...authored,...reused] : authored;
    const sources=originals.filter(q=>phraseReviewTarget(q)?.skill==='reading');
    assert.equal(sources.length,count,grade);
    assert.equal(practice.length,count,grade);
    assert.equal(new Set(practice.map(q=>q.id)).size,count,grade);

    for(const q of sources){
      const result={mock:true,reviewedBank:true,reviewRevision:999,kanjiReviewVersion,
        rows:[{id:q.id,sectionId:q.sectionId,answer:'あ',marks:[{status:'wrong'}]}]};
      const [error]=phraseReviewErrors(result,byId);
      assert.equal(error.target.term,q.target,q.id);
      assert.equal(error.target.skill,'reading',q.id);
      assert.equal(error.target.hiragana,true,q.id);
      assert.equal(hasSamePhraseReview(q.id,0,error.target),true,q.id);
      const [same,...others]=phraseReviewPractice(practice,error.target,'same',exclusions);
      assert(same,q.id);
      assert.equal(others.length,0,q.id);
      assert.equal(same.target,q.target,q.id);
      assert.equal(same.answer,q.answer,q.id);
      assert.deepEqual(same.acceptedReadings||[],q.acceptedReadings||[],q.id);
      assert.notEqual(phraseReviewTarget(same).context,error.target.context,q.id);
      const alternatives=phraseReviewPractice(practice,error.target,'other',exclusions);
      assert.equal(alternatives.length,3,q.id);
      assert(alternatives.every(alt=>alt.target!==q.target && alt.gradeId===q.gradeId && alt.requireHiragana),q.id);
    }
    const single=originals.find(q=>q.sectionId==='reading' && /^\p{Unified_Ideograph}$/u.test(q.target));
    assert(single && !phraseReviewTarget(single),grade);
  }
});


test('固定模試229欄の語句書き取りは、同語別文脈と同じ字数の別語へ進める',()=>{
  const grades=[
    ['4',[{questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper],48],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper],47],
    ['pre2',pre2Papers,51],['2',grade2Papers,55],['pre1',pre1Papers,28],
  ];
  let reused=0;
  for(const [grade,papers,count] of grades){
    const originals=papers.flatMap(p=>p.questions);
    const byId=new Map(originals.map(q=>[q.id,q]));
    const exclusions=originals.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const authored=compoundWritingPractice(grade);
    const practice=grade==='4' ? [...authored,...grade4Questions] : authored;
    const sources=originals.filter(q=>phraseReviewTarget(q)?.skill==='writing');
    assert.equal(sources.length,count,grade);
    assert.equal(new Set(authored.map(q=>q.id)).size,authored.length,grade);
    for(const q of sources){
      const row={id:q.id,sectionId:q.sectionId,answer:Array.from({length:q.boxes},()=>confirmInk),
        marks:[{status:'unavailable',manual:false}]};
      const result={mock:true,reviewedBank:true,reviewRevision:999,kanjiReviewVersion,rows:[row]};
      const [error]=phraseReviewErrors(result,byId);
      assert(error,q.id);
      assert.equal(error.target.term,q.answer,q.id);
      assert.equal(hasSamePhraseReview(q.id,0,error.target),true,q.id);
      assert.deepEqual(collectKanjiReview(result,byId,curriculum,[]).errors,[],q.id);
      const same=phraseReviewPractice(practice,error.target,'same',exclusions);
      assert.equal(same.length,1,q.id);
      const [candidate]=same;
      assert.equal(candidate.answer,q.answer,q.id);
      assert.equal(candidate.reading,q.reading,q.id);
      assert.equal(candidate.boxes,q.boxes,q.id);
      assert.notEqual(phraseReviewTarget(candidate).context,error.target.context,q.id);
      if(!candidate.id.startsWith('compound-writing-'))reused++;
      const alternatives=phraseReviewPractice(practice,error.target,'other',exclusions);
      assert(alternatives.length>=2,q.id);
      assert(alternatives.every(alt=>alt.answer!==q.answer && alt.boxes===q.boxes && alt.reading!==q.reading),q.id);
      assert(!q.practiceWritingVariant,q.id);
    }
    const single=originals.find(q=>q.sectionId==='sentence-writing'&&q.boxes===1);
    assert(single && !phraseReviewTarget(single),grade);
  }
  assert.equal(reused,2);
  const futon=compoundWritingPractice('pre1').find(q=>q.answer==='蒲団');
  assert.equal(futon.practiceWritingVariant,'布団');
  assert.match(futon.explanation,/布団/u);
});


test('固定模試の対義語75欄・類義語75欄は別々の技能として文脈復習に進める',()=>{
  const grades=[
    ['4',[{questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper],[...grade4PracticeExamDepth,...grade4PracticeFull]],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper],[...grade3PracticeIdiomRadical,...grade3PracticeWordRelations]],
    ['pre2',pre2Papers,pre2Practice],['2',grade2Papers,grade2Practice],['pre1',pre1Papers,pre1Practice],
  ];
  for(const [grade,papers,existing] of grades){
    const originals=papers.flatMap(p=>p.questions);
    const byId=new Map(originals.map(q=>[q.id,q]));
    const authored=relationPractice(grade);
    const practice=[...existing,...authored];
    const exclusions=originals.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const sources=originals.filter(q=>q.sectionId==='relations' && phraseReviewTarget(q));
    assert.equal(sources.filter(q=>phraseReviewTarget(q).skill==='antonym').length,15,grade);
    assert.equal(sources.filter(q=>phraseReviewTarget(q).skill==='synonym').length,15,grade);
    assert.equal(authored.length,30,grade);
    assert.equal(new Set(authored.map(q=>q.id)).size,30,grade);
    assert(authored.every(q=>q.practiceOnly&&!byId.has(q.id)));
    for(const q of authored) assert(!(q.word+q.before+q.after).includes(q.answer),q.id);
    for(const q of sources){
      const row={id:q.id,sectionId:q.sectionId,answer:confirmInk,marks:[{status:'unavailable',manual:false}]};
      const result={mock:true,reviewedBank:true,reviewRevision:999,kanjiReviewVersion,rows:[row]};
      const [error]=phraseReviewErrors(result,byId);
      assert(error,q.id);
      const same=phraseReviewPractice(practice,error.target,'same',exclusions);
      assert.equal(same.length,1,q.id);
      assert(same[0].practiceOnly,q.id);
      const target=phraseReviewTarget(same[0]);
      assert.notEqual(target.context,error.target.context,q.id);
      assert.equal(target.word,error.target.word,q.id);
      assert.equal(target.skill,error.target.skill,q.id);
      assert.equal(target.answer,error.target.answer,q.id);
      assert.equal(target.partner,error.target.partner,q.id);
      assert.equal(target.reading,error.target.reading,q.id);
      if(q.id==='k4-m2-relations-09-r2'){
        assert.equal(target.partner,'仕事');
        assert.equal(same[0].answer,'事');
        assert.equal(target.reading,'じ');
      }
      const alternatives=phraseReviewPractice(practice,error.target,'other',exclusions);
      assert(alternatives.length>=3,q.id);
      for(const other of alternatives){
        assert(!other.relationSource,q.id);
        assert(!byId.has(other.id),q.id);
        const next=phraseReviewTarget(other);
        assert.equal(next.skill,target.skill,q.id);
        assert.equal(next.boxes,target.boxes,q.id);
        assert(![next.word,next.partner].some(word=>word===target.word||word===target.partner),q.id);
        assert(!sources.some(source=>{
          const fixed=phraseReviewTarget(source);
          return fixed.skill===next.skill && [fixed.word,fixed.partner].sort().join('/')===[next.word,next.partner].sort().join('/');
        }),q.id);
      }
    }
  }
});


test('熟語構成120欄と同音・同訓114欄は固定模試の基準を保持して別文脈に進める',()=>{
  const grades=[
    ['4',[{questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper],
      [...grade4PracticeExamDepth,...grade4PracticeFull,...grade4PracticeFormats]],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper],
      [...grade3PracticeExamDepth,...grade3PracticeFormats,...grade3PracticeWordRelations]],
    ['pre2',pre2Papers,pre2Practice],['2',grade2Papers,grade2Practice],
  ];
  const counts={structure:0,'homophone-on':0,'homophone-kun':0};
  let reused=0;
  for(const [grade,papers,existing] of grades){
    const originals=papers.flatMap(p=>p.questions);
    const byId=new Map(originals.map(q=>[q.id,q]));
    const exclusions=originals.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const authored=[...structureContextPractice(grade),...homophoneContextPractice(grade)];
    const practice=[...existing,...authored];
    assert(authored.every(q=>q.practiceOnly&&!byId.has(q.id)),grade);
    assert.equal(new Set(authored.map(q=>q.id)).size,authored.length,grade);
    for(const q of originals)for(const [index] of (q.items||q.pair||[q]).entries()){
      const target=phraseReviewTarget(q,index);
      if(!target || !Object.hasOwn(counts,target.skill))continue;
      counts[target.skill]++;
      const row={id:q.id,sectionId:q.sectionId,marks:(q.items||q.pair||[q]).map((_,i)=>
        i===index?{status:'wrong'}:{status:'blank'})};
      const result={mock:true,reviewedBank:true,reviewRevision:999,kanjiReviewVersion,rows:[row]};
      assert.deepEqual(phraseReviewErrors(result,byId).map(x=>x.index),[index],q.id);
      const same=phraseReviewPractice(practice,target,'same',exclusions);
      assert.equal(same.length,1,q.id+'/'+index);
      const candidate=phraseReviewTarget(same[0]);
      assert.equal(candidate.term,target.term,q.id);
      assert.equal(candidate.reading,target.reading,q.id);
      assert.equal(candidate.answer,target.answer,q.id);
      assert.notEqual(candidate.context,target.context,q.id);
      if(!authored.includes(same[0]))reused++;
      const others=phraseReviewPractice(practice,target,'other',exclusions);
      assert(others.length>=2,q.id+'/'+index);
      for(const other of others)for(const [i] of (other.items||[other]).entries()){
        const alternate=phraseReviewTarget(other,i);
        assert.equal(alternate.skill,target.skill,q.id);
        assert.equal(alternate.category,target.category,q.id);
        assert.equal(alternate.type,target.type,q.id);
        assert.notEqual(alternate.term,target.term,q.id);
      }
    }
  }
  assert.deepEqual(counts,{structure:120,'homophone-on':108,'homophone-kun':6});
  assert.equal(reused,1);
});


test('誤字訂正75欄・送り仮名60欄に同じ語と別語の練習があり、出題単位を保つ',()=>{
  const grades=[
    ['4',[{questions:grade4MockQuestions},secondGrade4Paper,thirdGrade4Paper],grade4PracticeExtra],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper],[...grade3PracticeFormats,...grade3PracticeExamDepth]],
    ['pre2',pre2Papers,pre2Practice],['2',grade2Papers,grade2Practice],['pre1',pre1Papers,pre1Practice],
  ];
  const counts={correction:0,okurigana:0};
  let reused=0;
  for(const [grade,fixed,existing] of grades){
    const originals=fixed.flatMap(p=>p.questions);
    const exclusions=originals.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const authored=editingContextPractice(grade);
    const practice=[...existing,...authored];
    for(const q of authored){
      assert(q.practiceOnly,q.id);
      if(q.sectionId==='correction'){
        const [wrong,correct]=[...q.answer];
        assert.equal(q.word.split(wrong).length,2,q.id);
        assert(!q.word.includes(correct),q.id);
      }
    }
    for(const q of originals){
      const target=phraseReviewTarget(q);
      if(!target||!Object.hasOwn(counts,target.skill))continue;
      counts[target.skill]++;
      const same=phraseReviewPractice(practice,target,'same',exclusions);
      assert.equal(same.length,1,q.id);
      if(!authored.includes(same[0]))reused++;
      const linked=phraseReviewTarget(same[0]);
      assert.notEqual(linked.context,target.context,q.id);
      if(target.skill==='correction'){
        assert.equal(linked.correct,target.correct,q.id);
        assert.equal(linked.answer,target.answer,q.id);
      }else{
        assert.equal(linked.answer,target.answer,q.id);
        assert.equal(linked.reading,target.reading,q.id);
        assert.equal(linked.tail,target.tail,q.id);
        assert.equal(linked.needsWhole,target.needsWhole,q.id);
        assert.equal(linked.hiragana,target.hiragana,q.id);
        assert.equal(linked.alternates,target.alternates,q.id);
      }
      const others=phraseReviewPractice(practice,target,'other',exclusions);
      assert(others.length>=2,q.id);
      assert(others.every(item=>item.sectionId===q.sectionId && item.boxes===q.boxes && item.answer!==q.answer),q.id);
    }
  }
  assert.deepEqual(counts,{correction:75,okurigana:60});
  assert.equal(reused,3);
});

test('Remaining upper mock slots have distinct and correctly classified review practice', async ()=>{
  const {remainingFormatSources}=await import('../kanken/shared/remaining-format-sources.mjs');
  const {remainingFormatPractice}=await import('../kanken/shared/remaining-format-practice.mjs');
  const {phraseReviewTarget,phraseReviewPractice,phraseReviewFingerprints,phraseReviewErrors}=await import('../kanken/shared/phrase-review.mjs');
  const {grade4MockQuestions}=await import('../kanken4/grade4-mock-questions.mjs');
  const {secondGrade4Paper}=await import('../kanken4/grade4-mock-paper2.mjs');
  const {thirdGrade4Paper}=await import('../kanken4/grade4-mock-paper3.mjs');
  const {firstGrade3Paper}=await import('../kanken3/questions.mjs');
  const {secondGrade3Paper}=await import('../kanken3/paper2.mjs');
  const {thirdGrade3Paper}=await import('../kanken3/paper3.mjs');
  const grades=[
    ['4',[grade4MockQuestions,secondGrade4Paper.questions,thirdGrade4Paper.questions].flat(),
      (await import('../kanken4/grade4-practice-selection.mjs')).grade4SelectionPractice],
    ['3',[firstGrade3Paper,secondGrade3Paper,thirdGrade3Paper].flatMap(p=>p.questions),
      (await import('../kanken3/practice-extra.mjs')).grade3PracticeExtra],
    ['pre2',(await import('../kanken-pre2/papers.mjs')).papers.flatMap(p=>p.questions),
      (await import('../kanken-pre2/practice.mjs')).practiceItems],
    ['2',(await import('../kanken2/papers.mjs')).papers.flatMap(p=>p.questions),
      (await import('../kanken2/practice.mjs')).practiceItems],
    ['pre1',(await import('../kanken-pre1/mock-questions.mjs')).mockPapers.flatMap(p=>p.questions),
      (await import('../kanken-pre1/questions.mjs')).practiceItems],
  ];
  let checked=0;
  for(const [grade,exams,practice] of grades){
    const byId=new Map(exams.map(q=>[q.id,q]));
    const exclusions=exams.map(q=>[q.id,phraseReviewFingerprints(q)]);
    const pool=[...practice,...remainingFormatPractice(grade)];
    for(const q of exams.filter(q=>remainingFormatSources.has(q.id))){
      const target=phraseReviewTarget(q);
      const marks=(q.items||[q]).map((_,i)=>({status:i?'blank':'wrong'}));
      const result={mock:true,reviewedBank:true,reviewRevision:999,kanjiReviewVersion,
        rows:[{id:q.id,sectionId:q.sectionId,marks}]};
      assert.deepEqual(phraseReviewErrors(result,byId),[{id:q.id,index:0,target}],q.id);
      const same=phraseReviewPractice(pool,target,'same',exclusions);
      const other=phraseReviewPractice(pool,target,'other',exclusions);
      assert.deepEqual(same.map(p=>p.id),[remainingFormatSources.get(q.id)],q.id);
      assert.ok(other.length>=2,q.id);
      assert.notEqual(phraseReviewTarget(same[0]).context,target.context,q.id);
      assert.ok(other.every(p=>!byId.has(p.id) && phraseReviewTarget(p).term!==target.term),q.id);
      checked++;
    }
  }
  assert.equal(checked,108);
  assert.equal(remainingFormatSources.size,108);
});
