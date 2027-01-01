import assert from 'node:assert/strict';
import test from 'node:test';
import {collectKanjiReview,distinctPracticeQuestions,kanjiPracticePool,kanjiReviewVersion,reviewQuestionFingerprints} from '../kanken/shared/kanji-review.mjs';
import {createStorage} from '../kanken/shared/kanken-storage.mjs';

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
