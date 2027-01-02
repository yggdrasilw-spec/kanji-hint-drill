import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addPracticeContent} from '../kanken/shared/kanken-practice-content.mjs';
import {dedicatedPracticePool,expandMockBank} from '../kanken/shared/kanken-mock-content.mjs';
import {expandGradePools} from '../kanken/shared/kanken-grade-pools.mjs';
import {expandWritingPools} from '../kanken/shared/kanken-writing-pools.mjs';
import {expandFinalQuestions} from '../kanken/shared/kanken-final-questions.mjs';
import {examSections,mockQuestions,scoreRows} from '../kanken/shared/kanken-runner.mjs';

import {expandDedicatedSections} from '../kanken/shared/kanken-dedicated-sections.mjs';
import {drawUnseen,exposureIndex,questionFingerprints} from '../kanken/shared/kanken-unseen.mjs';
import {questionsThrough} from '../kanken/shared/unit-filter.mjs';
import {markReading} from '../kanken/shared/modules/reading-choice.mjs';

const read = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const curriculum = read('data/curriculum.json');
const parts = q => q.items || q.pair || [q];
const rng = seed => ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
const affected = {
  5:['sound-pair','relations'],
  6:['relations'],
  8:['homophone'],
  9:['kana-fill','kanji-choice','stroke-ending'],
  10:['sec5-fill']
};

function questionKey(q) {
  const word = [q.before,q.answer,q.after].join('');
  if (q.sectionId === 'sound-pair') return q.word.split('（')[0];
  if (q.sectionId === 'relations') return [q.cue,word].join('→');
  if (q.contextKind === 'kana') return q.word;
  if (q.sectionId === 'stroke-ending') return q.char+'-'+q.stroke;
  if (q.sectionId === 'kanji-choice') return word;
  return parts(q).map(p=>[p.before,p.answer,p.after].join('')).sort().join('/');
}

test('追加対象の模試は形式ごとに設問を再使用せず3回作れる',()=>{
  for (const [gradeText,affectedSections] of Object.entries(affected)) {
    const grade = Number(gradeText);
    const raw = read(grade === 10 ? 'kanken10/data/kanken10-questions.json' : 'kanken'+grade+'/data/questions.json');
    const prior = expandWritingPools(expandGradePools(expandMockBank(addPracticeContent(raw,curriculum),curriculum),curriculum),curriculum);
    const bank = expandFinalQuestions(prior,curriculum);
    const byId = new Map(bank.questions.map(q=>[q.id,q]));
    assert.equal(byId.size,bank.questions.length);
    for (const old of prior.questions) {
      const archived=byId.get(old.id);
      if (archived.supersededBy) {
        const {archiveNote,supersededBy,practiceOnly,examLegacy,...snapshot}=archived;
        const {practiceOnly:oldPractice,examLegacy:oldLegacy,...original}=old;
        assert.deepEqual(snapshot,original,old.id);
        assert.ok(archiveNote && practiceOnly && examLegacy,old.id);
        assert.equal(byId.get(supersededBy).supersedes,old.id);
        continue;
      }
      const {practiceOnly,...copy} = byId.get(old.id);
      const {practiceOnly:original,...originalQuestion} = old;
      assert.deepEqual(copy,originalQuestion,old.id);
      if (original) assert.ok(practiceOnly,old.id);
    }
    for (const format of grade === 9 ? ['current','stroke-ending'] : ['current']) {
      const sections = examSections(bank,format);
      let available = bank;
      const used = new Map(affectedSections.map(id=>[id,new Set()]));
      for (const seed of [37,38,39]) {
        const paper = mockQuestions(available,rng(seed),format);
        for (const section of sections) {
          const selected = paper.filter(q=>q.sectionId===section.id);
          assert.equal(selected.flatMap(parts).length,section.mockCount*section.parts);
          const keys = used.get(section.id);
          if (!keys) continue;
          for (const q of selected) {
            const key = questionKey(q);
            assert.ok(!keys.has(key),q.id);
            keys.add(key);
          }
        }
        const rows = paper.map(q=>({sectionId:q.sectionId,marks:parts(q).map(()=>({status:'correct'}))}));
        assert.equal(scoreRows(rows,bank).reduce((sum,row)=>sum+row.points,0),bank.maxScore);
        available = {...available,questions:available.questions.filter(q=>!used.get(q.sectionId)?.has(questionKey(q)))};
      }
    }
  }
});

test('early units gain distinct grade five and ten practice without changing unseen mocks',()=>{
  for(const [grade,units,expected] of [
    [5,['g6-01','g6-02'],{'radical-pair':[22,26],structure:[21,24]}],
    [10,['g1-01','g1-02'],{'sec3-onkun':[16,24],'sec4-kana':[10,11]}],
  ]){
    const dir='kanken'+grade+'/data/';
    const base=read(dir+(grade===10?'kanken10-questions':'questions')+'.json');
    const source=[...base.questions,...read(dir+'unit-practice.json'),...(grade===10?read(dir+'whole-practice.json'):[])];
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((bank,fn)=>fn(bank,curriculum),{...base,questions:source});
    const added=bank.questions.filter(q=>q.id.startsWith('k'+grade+'-practice-early-'));
    assert.equal(added.length,grade===5?29:16);
    assert.equal(new Set(added.map(q=>q.id)).size,added.length);
    for(const q of added){
      assert.ok(q.practiceOnly&&q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=bank.schoolGrade),q.id);
      for(const part of parts(q)){
        assert.equal(part.choices.filter(value=>markReading(part,value).status==='correct').length,1,q.id);
      }
      if(q.sectionId==='sec3-onkun'){
        assert.equal(q.pair[0].target,q.pair[1].target,q.id);
        assert.notEqual(q.pair[0].answer,q.pair[1].answer,q.id);
      }
    }
    for(const [section,counts] of Object.entries(expected)){
      const pool=dedicatedPracticePool(bank.questions.filter(q=>q.sectionId===section&&!q.examOnly&&!q.retired&&!q.examLegacy));
      for(const [i,unit] of units.entries()){
        const available=questionsThrough(pool,curriculum,bank.schoolGrade,unit);
        assert.equal(available.flatMap(parts).length,counts[i],section+'/'+unit);
      }
    }
    const seen=exposureIndex(added.map(q=>[q.id,questionFingerprints(q)]));
    const baseline={...bank,questions:bank.questions.filter(q=>!added.includes(q))};
    for(const q of baseline.questions.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy)){
      assert.ok(!seen.has(q.id,questionFingerprints(q)),q.id);
    }
    for(const seed of [1,7,23,99]){
      assert.deepEqual(mockQuestions(bank,rng(seed)),mockQuestions(baseline,rng(seed)));
      assert.deepEqual(drawUnseen(bank,'current',added.map(q=>[q.id,questionFingerprints(q)]),rng(seed)),
        drawUnseen(baseline,'current',[],rng(seed)));
    }
  }
});

test('elementary mock review separates the same word, the same skill and a single-kanji weakness', async ()=>{
  const {elementaryFormatCandidates,elementaryFormatErrors,elementaryFormatPractice,elementaryHomophoneNote}=await import('../kanken/shared/elementary-format-review.mjs');
  const {elementaryHomophoneContexts}=await import('../kanken/shared/elementary-homophone-contexts.mjs');
  const {collectKanjiReview,kanjiReviewVersion}=await import('../kanken/shared/kanji-review.mjs');
  const make=grade=>{
    const raw=read('kanken'+grade+'/data/questions.json');
    const source={...raw,questions:[...raw.questions,...read('kanken'+grade+'/data/unit-practice.json')]};
    return [addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((bank,fn)=>fn(bank,curriculum),source);
  };
  for (const grade of [5,6,7,8]) {
    const bank=make(grade);
    const mock=bank.questions.filter(q=>!q.practiceOnly && !q.retired && !q.examLegacy);
    const newItems=elementaryHomophoneContexts(curriculum,bank.schoolGrade);
    const candidates=elementaryFormatCandidates([...bank.questions,...newItems],mock);
    assert.ok(newItems.length>=12,grade);
    for (const q of newItems) {
      assert.ok(q.targetChars.every(c=>curriculum.glyphs[c]?.grade<=bank.schoolGrade),q.id);
      const [before,after]=q.reviewWord.split(q.answer);
      assert.ok(q.before.endsWith(before) && q.after.startsWith(after),q.id);
      assert.ok(!q.before.includes(q.answer) && !q.after.includes(q.answer),q.id);
    }
    const seen=new Map();
    for (const seed of [11,19,23,37,71,93]) {
      const original=mockQuestions(bank,rng(seed));
      assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...newItems]},rng(seed)),original);
      for (const q of original) seen.set(q.id,q);
    }
    const result={mock:true,kanjiReviewVersion,rows:[...seen.values()].map(q=>({
      id:q.id,sectionId:q.sectionId,
      answer:parts(q).map(()=>[[{x:1,y:2},{x:5,y:7}]]),
      marks:parts(q).map(()=>({status:'wrong',manual:false})),
    }))};
    const errors=elementaryFormatErrors(result,seen).filter(e=>['homophone','structure','sound-pair'].includes(e.target.section));
    assert.ok(errors.some(e=>e.target.section==='homophone'),grade);
    for (const {id,target} of errors) {
      const other=elementaryFormatPractice(candidates,target,'other',2);
      assert.equal(other.length,2,id);
      assert.ok(other.every(q=>!seen.has(q.id)),id);
    }
    const homophones=result.rows.filter(q=>q.sectionId==='homophone');
    assert.equal(collectKanjiReview({...result,rows:homophones},seen,curriculum,[]).errors.length,0);
    const pending={...result,rows:homophones.map(row=>({
      ...row,marks:row.marks.map(()=>({status:'review'}))
    }))};
    assert.equal(elementaryFormatErrors(pending,seen).length,0);
    const assisted={...result,rows:homophones.map(row=>({...row,assisted:true}))};
    assert.equal(elementaryFormatErrors(assisted,seen).length,0);
  }
  const bank=make(8);
  const q=bank.questions.find(q=>q.id==='k8-final-homophone-意医');
  const corpus=bank.questions.filter(q=>!q.practiceOnly);
  const imitation={...q,id:'imitation',examOnly:false,practiceOnly:true};
  const candidates=elementaryFormatCandidates([imitation,...elementaryHomophoneContexts(curriculum,3)],corpus);
  assert.ok(!candidates.some(({q})=>q.id===imitation.id));
  const byId=new Map([[q.id,q]]);
  const [slot]=elementaryFormatErrors({mock:true,kanjiReviewVersion,
    rows:[{id:q.id,sectionId:'homophone',marks:[{status:'blank'},{status:'wrong'}]}]},byId);
  assert.equal(slot.index,1);
  assert.equal(elementaryFormatPractice(candidates,slot.target,'same',1)[0]?.reviewWord,'医者');
  const short=make(7).questions.find(q=>q.id==='k7-homophone-14');
  const faulty=short.items.find(p=>p.answer==='短');
  assert.match(elementaryHomophoneNote(short,faulty),/みじか/);
  assert.deepEqual(elementaryFormatCandidates([{...short,practiceOnly:true}],[]),[]);
});

test('stroke review deduplicates grouping and separates the target stroke from total count', async ()=>{
  const {elementaryStrokeErrors,strokeReviewTarget,strokePracticeGlyphs,strokePracticeQuestion}=await import('../kanken/shared/elementary-stroke-review.mjs');
  const glyphs=strokePracticeGlyphs(curriculum,2);
  const char='右';
  const count=curriculum.glyphs[char].paths.length;
  const one={type:'stroke-order',char,totalStrokes:count,highlightStroke:1,answer:1,subtype:'which-stroke'};
  const two={...one,highlightStroke:2,answer:2};
  const total={type:'stroke-order',char,totalStrokes:count,answer:count,subtype:'total-strokes'};
  assert.notEqual(strokeReviewTarget(one).key,strokeReviewTarget(two).key);
  assert.notEqual(strokeReviewTarget(one).key,strokeReviewTarget(total).key);
  const qs=[{id:'group-a',sectionId:'stroke-pair',items:[one,total]},{id:'group-b',sectionId:'stroke-pair',items:[one,two]}];
  const wrong={status:'wrong'};
  const rows=qs.map((q,index)=>({id:q.id,sectionId:q.sectionId,marks:[wrong,index===0?wrong:{status:'blank'}]}));
  const errors=elementaryStrokeErrors({mock:true,kanjiReviewVersion:1,rows},new Map(qs.map(q=>[q.id,q])));
  assert.deepEqual(errors.map(e=>[e.target.key,e.refs.length]),[['右/order/1',2],['右/count',1]]);
  for (const {target} of errors) {
    const same=strokePracticeQuestion(target,glyphs,'same');
    const other=strokePracticeQuestion(target,glyphs,'other');
    assert.equal(same.char,char);
    assert.notEqual(other.char,char);
    assert.equal(same.kind,other.kind);
    assert.ok(same.options.includes(same.answer)&&other.options.includes(other.answer));
  }
  const first=strokeReviewTarget({...one,char:'一',totalStrokes:1});
  assert.equal(strokePracticeQuestion(first,glyphs,'same'),null);
  assert.ok(strokePracticeQuestion(first,glyphs,'other'));
  const extended=strokePracticeQuestion({char:'一',kind:'order',count:9,stroke:9},
    [{char:'一',grade:1,count:9},{char:'二',grade:1,count:2}],'other');
  assert.equal(extended.answer,2);
});

test('elementary homophone revision keeps exam history and resumes only the corrected blank', async ()=>{
  const {migrateElementaryRevisions}=await import('../kanken/shared/elementary-homophone-revision.mjs');
  const {legacyExposures}=await import('../kanken/shared/kanken-unseen.mjs');
  for (const [grade,ids] of [[5,['k5-homophone-19']],[6,['k6-homophone-34','k6-homophone-pair-単短']],[7,['k7-homophone-14']]]) {
    const raw=read('kanken'+grade+'/data/questions.json');
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((current,fn)=>fn(current,curriculum),raw);
    const byId=new Map(bank.questions.map(q=>[q.id,q]));
    for (const id of ids) {
      const old=byId.get(id), current=byId.get(old?.supersededBy);
      assert.ok(old.examLegacy&&current,id);
      assert.match(parts(old)[current.revisedPart].after,/^い時間/);
      assert.match(parts(current)[current.revisedPart].after,/^時間/);
      assert.equal(parts(current)[current.revisedPart].answer,'短');
      const present=parts(old).map((_,i)=>'work-'+i);
      const session={ids:[id],assessmentMode:'unseen',deadline:12345,index:0,choices:{[id]:[null,null]},
        answers:{[id]:present},kanaInk:{[id]:present},rows:{}};
      assert.ok(migrateElementaryRevisions(session,byId));
      assert.deepEqual(session.ids,[current.id]);
      assert.equal(session.assessmentMode,'retry');
      assert.equal(session.deadline,12345);
      assert.equal(session.index,0);
      const expected=present.map((value,index)=>index===current.revisedPart?null:value);
      assert.deepEqual(session.answers,current.items ? {[current.id]:expected} : {});
      assert.deepEqual(session.kanaInk,current.items ? {[current.id]:expected} : {});
      assert.equal(legacyExposures({lastResult:{rows:[{id}]}},byId)[0],old);
      if (grade===7) {
        const tiny={...bank,questions:[old,current],sections:[{id:'homophone',mockCount:1,parts:2}]};
        assert.equal(drawUnseen(tiny,'current',[],rng(91))?.[0].id,current.id);
        assert.equal(drawUnseen(tiny,'current',[[id,[]]],rng(91)),null);
      }
    }
    for (const seed of [8,17,93]) {
      assert.ok(mockQuestions(bank,rng(seed)).every(q=>!ids.includes(q.id)));
    }
  }
});

test('elementary language review keeps whole words and individual kana blanks distinct', async ()=>{
  const {elementaryLanguageTarget,elementaryLanguageErrors,elementaryLanguageCandidates,elementaryLanguagePractice}=await import('../kanken/shared/elementary-language-review.mjs');
  const {elementaryLanguageContexts}=await import('../kanken/shared/elementary-language-contexts.mjs');
  const {collectKanjiReview,kanjiReviewVersion}=await import('../kanken/shared/kanji-review.mjs');
  const wordQ={id:'k7-reading-631',sectionId:'reading',type:'reading-choice',target:'果',answer:'くだ',before:'店で',after:'物を買う。'};
  const target=elementaryLanguageTarget(wordQ);
  assert.deepEqual([target.word,target.reading],['果物','くだもの']);
  assert.equal(elementaryLanguageTarget({...wordQ,id:'ordinary',target:'果'}),null);
  const row={id:wordQ.id,sectionId:wordQ.sectionId,answer:'か',kanjiKanaInk:[false],marks:[{status:'wrong'}]};
  const wordResult={mock:true,kanjiReviewVersion,rows:[row]};
  const wordById=new Map([[wordQ.id,wordQ]]);
  assert.equal(collectKanjiReview(wordResult,wordById,curriculum,[]).errors.length,0);
  assert.equal(elementaryLanguageErrors(wordResult,wordById)[0].target.word,'果物');
  assert.equal(elementaryLanguageErrors({...wordResult,rows:[{...row,assisted:true}]},wordById).length,0);
  const same={id:'word-review',sectionId:'reading',type:'reading-choice',target:'果物',
    answer:'くだもの',before:'あまい',after:'を食べた。',practiceOnly:true};
  const other={...same,id:'other-review',target:'果汁',answer:'かじゅう'};
  const possible=elementaryLanguageCandidates([same,other],[wordQ]);
  assert.deepEqual(elementaryLanguagePractice(possible,target,'same'),[same]);
  assert.deepEqual(elementaryLanguagePractice(possible,target,'other'),[other]);
  assert.equal(elementaryLanguageCandidates([{...same,id:'copy'}],[same]).length,0);

  for (const grade of [9,10]) {
    const dir='kanken'+grade+'/data/';
    const raw=read(dir+(grade===9?'questions':'kanken10-questions')+'.json');
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((bank,fn)=>fn(bank,curriculum),{...raw,questions:[...raw.questions,...read(dir+'whole-practice.json'),...read(dir+'unit-practice.json')]});
    const mocks=bank.questions.filter(q=>!q.practiceOnly);
    const current=elementaryLanguageCandidates(bank.questions,mocks);
    const newItems=elementaryLanguageContexts(bank,curriculum,current);
    const candidates=[...current,...elementaryLanguageCandidates(newItems,mocks)];
    let count=0;
    for (const q of mocks.filter(q=>!q.retired && !q.examLegacy && q.contextKind==='kana' && q.examOnly)) {
      const targets=parts(q).map((_,index)=>elementaryLanguageTarget(q,index));
      assert.equal(new Set(targets.map(t=>t.key)).size,targets.length,q.id);
      for (const t of targets) {
        const same=elementaryLanguagePractice(candidates,t,'same',1)[0];
        const other=elementaryLanguagePractice(candidates,t,'other',1)[0];
        assert.equal(elementaryLanguageTarget(same).key,t.key,q.id);
        assert.notEqual(elementaryLanguageTarget(other).word,t.word,q.id);
        assert.equal(elementaryLanguageTarget(other).kind,t.kind,q.id);
        count++;
      }
      const result={mock:true,kanjiReviewVersion,rows:[{id:q.id,sectionId:q.sectionId,
        marks:parts(q).map((_,i)=>({status:i===0?'wrong':'blank'}))}]};
      assert.deepEqual(elementaryLanguageErrors(result,new Map([[q.id,q]])).map(x=>x.target.key),[targets[0].key]);
    }
    assert.equal(count,grade===9?27:32);
    for (const seed of [8,17,93]) {
      assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...newItems]},rng(seed)),
        mockQuestions(bank,rng(seed)));
    }
  }
  const exercise={answer:'ょ'};
  assert.equal(markReading(exercise,'よ').status,'wrong');
  assert.equal(markReading(exercise,'ょ').status,'correct');
});


test('elementary word writing and okurigana keep the exact assessed answer and practice skill', async ()=>{
  const {elementaryLanguageTarget,elementaryLanguageErrors,elementaryLanguageCandidates,elementaryLanguagePractice}=await import('../kanken/shared/elementary-language-review.mjs');
  const {elementaryLanguageContexts}=await import('../kanken/shared/elementary-language-contexts.mjs');
  const {collectKanjiReview,kanjiReviewVersion}=await import('../kanken/shared/kanji-review.mjs');
  const word={id:'word',sectionId:'sentence-writing',type:'handwriting',answer:'正答',reading:'せいとう',boxes:2,
    before:'二つの',after:'を確かめる。'};
  const same={...word,id:'same',before:'解説と',after:'を読みくらべた。',practiceOnly:true};
  const homophone={...same,id:'other',answer:'政党',before:'新しい',after:'をつくった。'};
  const shown={id:'shown',sectionId:'okurigana',type:'handwriting',answer:'大',reading:'おおきい',boxes:1,
    givenKanji:'大',kanaTail:'きい',before:'今年は',after:'実がなった。'};
  const recall={...shown,id:'recall',givenKanji:undefined,before:'池に',after:'魚がいた。',practiceOnly:true};
  const shownPractice={...shown,id:'shown-practice',before:'とびらの横に',after:'かがみがある。',practiceOnly:true};
  const candidates=elementaryLanguageCandidates([same,homophone,recall,shownPractice,
    {...word,id:'copy',practiceOnly:true}], [word,shown]);
  const target=elementaryLanguageTarget(word);
  assert.equal(target.key,'writing/正答/せいとう');
  assert.deepEqual(elementaryLanguagePractice(candidates,target,'same'),[same]);
  assert.deepEqual(elementaryLanguagePractice(candidates,target,'other'),[homophone]);
  assert.equal(elementaryLanguageTarget({...word,answer:'正',boxes:1}),null);
  const suffixTarget=elementaryLanguageTarget(shown);
  assert.deepEqual([suffixTarget.kanji,suffixTarget.stem,suffixTarget.tail],['大','おお','きい']);
  assert.deepEqual(elementaryLanguagePractice(candidates,suffixTarget,'same'),[shownPractice]);
  assert.deepEqual(elementaryLanguagePractice(candidates,elementaryLanguageTarget(recall),'same'),[recall]);

  const byId=new Map([[word.id,word],[shown.id,shown]]);
  const result={mock:true,kanjiReviewVersion,rows:[word,shown].map(q=>({
    id:q.id,sectionId:q.sectionId,marks:[{status:'wrong'}],
  }))};
  assert.equal(collectKanjiReview(result,byId,curriculum,[]).errors.length,0);
  assert.deepEqual(elementaryLanguageErrors(result,byId).map(e=>e.target.key),[target.key,suffixTarget.key]);
  assert.deepEqual(elementaryLanguageErrors({...result,rows:[{...result.rows[0],assisted:true}]},byId),[]);

  for (const grade of [5,6,7,8]) {
    const dir='kanken'+grade+'/data/';
    const raw=read(dir+'questions.json');
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((bank,fn)=>fn(bank,curriculum),{...raw,questions:[...raw.questions,...(grade>=7?read(dir+'whole-practice.json'):[]),
        ...read(dir+'unit-practice.json')]});
    const mocks=bank.questions.filter(q=>!q.practiceOnly);
    const existing=elementaryLanguageCandidates(bank.questions,mocks);
    const added=elementaryLanguageContexts(bank,curriculum,existing);
    assert.equal(new Set(added.map(q=>q.id)).size,added.length);
    const practice=[...existing,...elementaryLanguageCandidates(added,mocks)];
    for (const seed of [8,17,93,221]) {
      const drawing=mockQuestions(bank,rng(seed));
      assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...added]},rng(seed)),drawing);
      for (const q of drawing) for (const [index,part] of parts(q).entries()) {
        if(q.sectionId!=='okurigana' && !(q.sectionId==='sentence-writing' && part.boxes>1)) continue;
        const t=elementaryLanguageTarget(q,index);
        assert.ok(t,q.id);
        const sameQuestion=elementaryLanguagePractice(practice,t,'same',1)[0];
        const otherQuestion=elementaryLanguagePractice(practice,t,'other',1)[0];
        assert.ok(sameQuestion&&otherQuestion,q.id+' '+t.key);
        assert.equal(elementaryLanguageTarget(sameQuestion).key,t.key,q.id);
        assert.equal(sameQuestion.boxes,part.boxes,q.id);
        assert.notEqual(elementaryLanguageTarget(otherQuestion).word,t.word,q.id);
        assert.equal(elementaryLanguageTarget(otherQuestion).kind,t.kind,q.id);
      }
    }
  }
});


test('elementary relation errors lead to the same pair explanation and a different pair of the same kind', async ()=>{
  const {elementaryFormatCandidates,elementaryFormatErrors,elementaryFormatPractice}=await import('../kanken/shared/elementary-format-review.mjs');
  const {elementaryRelationExplanation,elementaryRelationPractice,elementaryRelationTarget}=await import('../kanken/shared/elementary-relation-review.mjs');
  const question={id:'test',sectionId:'relations',type:'handwriting',cue:'対義語　笑う',sampleGroup:'対義語',answer:'泣く'};
  const opposite=elementaryRelationTarget(question,question);
  const reverse=elementaryRelationTarget({...question,cue:'対義語　泣く',answer:'笑う'},
    {...question,cue:'対義語　泣く',answer:'笑う'});
  assert.equal(opposite.key,reverse.key);

  for (const [grade,counts] of [[5,[16,16]],[6,[15,17]],[7,[53,0]],[8,[34,0]]]) {
    const dir='kanken'+grade+'/data/';
    const raw=read(dir+'questions.json');
    raw.questions.push(...read(dir+'unit-practice.json'),...(grade>=7?read(dir+'whole-practice.json'):[]));
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((current,expand)=>expand(current,curriculum),raw);
    const active=bank.questions.filter(q=>!q.practiceOnly&&!q.examLegacy&&!q.retired);
    const relationExam=active.filter(q=>grade<=6?q.sectionId==='relations':q.sectionId==='antonym' && (grade===8 || q.dedicatedSection));
    const extra=elementaryRelationPractice(bank,curriculum);
    if(grade===8) assert.ok(extra.length>=5);
    const practice=elementaryFormatCandidates([...bank.questions,...extra],active);
    const result={mock:true,kanjiReviewVersion:1,reviewedBank:true,reviewRevision:999,rows:relationExam.map(q=>({
      id:q.id,sectionId:q.sectionId,marks:[{status:'wrong'}],
    }))};
    const byId=new Map(relationExam.map(q=>[q.id,q]));
    const checked=elementaryFormatErrors(result,byId);
    assert.deepEqual(['opposite','similar'].map(kind=>checked.filter(row=>row.target.kind===kind).length),counts);
    assert.deepEqual(elementaryFormatErrors({...result,rows:result.rows.map(row=>({...row,assisted:true}))},byId),[]);
    for(const {target,id} of checked) {
      assert.ok(elementaryRelationExplanation(grade,target),id);
      const alternatives=elementaryFormatPractice(practice,target,'other',3);
      assert.equal(alternatives.length,3,id);
      for(const q of alternatives){
        assert.ok(q.practiceOnly);
        assert.ok(!byId.has(q.id));
        const t=elementaryRelationTarget(q,q);
        assert.equal(t.kind,target.kind,id);
        assert.notEqual(t.key,target.key,id);
        assert.ok(![t.left,t.right].some(word=>[target.left,target.right].includes(word)));
        const content=[t.left,t.right,q.cue,q.word,...(q.choices||[])].filter(Boolean).join('');
        for(const c of content.match(/\p{Unified_Ideograph}/gu)||[]){
          assert.ok(curriculum.glyphs[c]?.grade<=bank.schoolGrade,q.id+' '+c);
        }
        if(q.choices) assert.equal(q.choices.filter(option=>option===q.answer).length,1,q.id);
      }
    }
    assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...extra]},rng(211)),mockQuestions(bank,rng(211)));
  }
});

test('elementary compound writing errata replace only six prompts and migrate only those answers', async ()=>{
  const {migrateElementaryRevisions}=await import('../kanken/shared/elementary-homophone-revision.mjs');
  const {legacyExposures}=await import('../kanken/shared/kanken-unseen.mjs');
  for (const [grade,ids] of [[5,[452,748,1335]],[6,[449,745]],[7,[445]]]){
    const raw=read('kanken'+grade+'/data/questions.json');
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((current,fn)=>fn(current,curriculum),raw);
    const byId=new Map(bank.questions.map(q=>[q.id,q]));
    const originalIds=ids.map(n=>'k'+grade+'-sentence-writing-'+n);
    const revisions=new Map(originalIds.map(id=>[id+'-r2',id]));
    const originalBank={...bank,questions:bank.questions.flatMap(q=>{
      if(originalIds.includes(q.id)){
        const {examLegacy,practiceOnly,archiveNote,supersededBy,...original}=q;
        return [original];
      }
      return revisions.has(q.id)?[]:[q];
    })};
    for(const id of originalIds){
      const legacy=byId.get(id),updated=byId.get(id+'-r2');
      assert.ok(legacy.examLegacy && legacy.practiceOnly && legacy.archiveNote,id);
      const {id:oldId,examLegacy,practiceOnly,supersededBy,archiveNote,before,after,...oldContent}=legacy;
      const {id:newId,supersedes,revisedPart,before:newBefore,after:newAfter,...newContent}=updated;
      assert.deepEqual(oldContent,newContent,id);
      assert.equal(supersedes,oldId);
      assert.equal(supersededBy,newId);
      assert.match(newBefore+updated.answer+newAfter,/対話を|成績が|運賃を/);
      const history={lastMockResult:{rows:[{id,marks:[{status:'correct'}]}]},history:[{questionIds:[id]}]};
      assert.equal(legacyExposures(history,byId)[0],legacy);
      const session={ids:['untouched',id],index:1,deadline:17,assessmentMode:'unseen',
        choices:{untouched:[null],[id]:[null]},answers:{untouched:'keep',[id]:[[],[]]},
        rows:{untouched:{},[id]:{}},kanaInk:{untouched:[],[id]:[]}};
      assert.ok(migrateElementaryRevisions(session,byId));
      assert.deepEqual(session.ids,['untouched',updated.id]);
      assert.deepEqual(session.answers,{untouched:'keep'});
      assert.deepEqual(session.rows,{untouched:{}});
      assert.deepEqual(session.kanaInk,{untouched:[]});
      assert.equal(session.index,1);
      assert.equal(session.deadline,17);
      assert.equal(session.assessmentMode,'retry');
      assert.ok(!migrateElementaryRevisions(session,byId));
      const tiny={...bank,questions:[legacy,updated],sections:[{id:'sentence-writing',mockCount:1,parts:1}]};
      assert.equal(drawUnseen(tiny,'current',[[id,[]]],rng(19)),null);
    }
    for (const seed of [8,17,93,221]) {
      const revisedPaper=mockQuestions(bank,rng(seed)).map(q=>revisions.get(q.id)||q.id);
      assert.deepEqual(revisedPaper,mockQuestions(originalBank,rng(seed)).map(q=>q.id));
    }
  }
});


test('elementary compound and kanji choice mistakes explain the tested word and link independent practice', async ()=>{
  const {elementaryFormatCandidates,elementaryFormatErrors,elementaryFormatPractice}=await import('../kanken/shared/elementary-format-review.mjs');
  const {elementaryFormationPractice,elementaryFormationTarget}=await import('../kanken/shared/elementary-word-formation.mjs');
  for(const [grade,counts] of [[5,[25,0]],[6,[36,0]],[7,[48,78]],[9,[0,26]]]){
    const dir='kanken'+grade+'/data/';
    const raw=read(dir+'questions.json');
    raw.questions.push(...read(dir+'unit-practice.json'),...(grade>=7?read(dir+'whole-practice.json'):[]));
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((current,expand)=>expand(current,curriculum),raw);
    const active=bank.questions.filter(q=>!q.practiceOnly&&!q.retired&&!q.examLegacy);
    const exam=active.filter(q=>{
      if(q.sectionId==='kanji-choice')return grade===7||grade===9;
      if(q.sectionId!=='compound')return false;
      if(grade===5)return Boolean(q.examGroup);
      if(grade===6)return q.examOnly&&q.items?.length===3;
      return grade===7&&q.examOnly&&q.items?.length===2;
    });
    const byId=new Map(exam.map(q=>[q.id,q]));
    const result={mock:true,kanjiReviewVersion:1,reviewedBank:true,reviewRevision:999,rows:exam.map(q=>({
      id:q.id,sectionId:q.sectionId,marks:parts(q).map(()=>({status:'wrong'})),
    }))};
    const extra=elementaryFormationPractice(bank,curriculum);
    assert.equal(extra.length,grade===7?3:0);
    const pool=elementaryFormatCandidates([...bank.questions,...extra],active);
    const misses=elementaryFormatErrors(result,byId);
    assert.deepEqual(['compound','kanji-choice'].map(section=>misses.filter(e=>e.target.section===section).length),counts);
    for(const {id,index,target} of misses){
      assert.ok(target.explanation?.reading && target.explanation?.note,id);
      assert.ok(target.word.includes(target.answer),id+' '+target.word);
      const p=parts(byId.get(id))[index];
      assert.equal(target.answer,p.answer,id);
      if(id==='k7-kanji-choice-58-r2')assert.equal(target.explanation.reading,'みじかい');
      if(id==='k9-final-choice-赤字')assert.match(target.explanation.note,/赤い色/);
      for(const c of target.explanation.note.match(/\p{Unified_Ideograph}/gu)||[]){
        assert.ok(curriculum.glyphs[c]?.grade<=bank.schoolGrade,id+' '+c);
      }
      const practice=elementaryFormatPractice(pool,target,'other',3);
      assert.equal(practice.length,3,id);
      for(const q of practice){
        assert.ok(q.practiceOnly&&!byId.has(q.id),q.id);
        for(const part of parts(q)){
          const t=elementaryFormationTarget(q,part);
          assert.notEqual(t.word,target.word,id);
          assert.equal(t.kind,target.kind,id);
          if(part.choices)assert.equal(part.choices.filter(c=>c===part.answer).length,1,q.id);
          for(const c of [part.word,part.before,part.after,...(part.choices||[]),...(part.firstChoices||[]),...(part.secondChoices||[])]
            .join('').match(/\p{Unified_Ideograph}/gu)||[]){
            assert.ok(curriculum.glyphs[c]?.grade<=bank.schoolGrade,q.id+' '+c);
          }
        }
      }
    }
    const first=exam.find(q=>parts(q).length>1);
    if(first){
      const marks=parts(first).map((_,i)=>({status:i===1?'wrong':'blank'}));
      const group={...result,rows:[{id:first.id,sectionId:first.sectionId,marks}]};
      assert.deepEqual(elementaryFormatErrors(group,byId).map(e=>e.index),[1]);
      assert.deepEqual(elementaryFormatErrors({...group,rows:group.rows.map(row=>({...row,assisted:true}))},byId),[]);
    }
    for(const seed of [8,17,93]){
      assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...extra]},rng(seed)),mockQuestions(bank,rng(seed)));
    }
  }
});


test('elementary reading-use and word-slot mistakes have independent direct practice for every target', async ()=>{
  const {elementaryFormatCandidates,elementaryFormatErrors,elementaryFormatPractice}=await import('../kanken/shared/elementary-format-review.mjs');
  const {assignedElementaryPractice}=await import('../kanken/shared/elementary-shared-review.mjs');
  const {elementaryWordSlotPractice}=await import('../kanken/shared/elementary-context-reading-review.mjs');
  const {migrateElementaryRevisions}=await import('../kanken/shared/elementary-homophone-revision.mjs');
  for (const [grade,sections,expected] of [[7,['onkun'],[50]],[10,['sec6-word-write','sec3-onkun'],[64,36]]]){
    const dir='kanken'+grade+'/data/';
    const raw=read(dir+(grade===10?'kanken10-questions':'questions')+'.json');
    raw.questions.push(...read(dir+'unit-practice.json'),...read(dir+'whole-practice.json'),...assignedElementaryPractice(grade));
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((current,expand)=>expand(current,curriculum),raw);
    const active=bank.questions.filter(q=>!q.practiceOnly&&!q.examLegacy&&!q.retired);
    const inScope=q=>sections.includes(q.sectionId)||(grade===10&&q.sectionId==='sec7-sentence-write');
    const exam=active.filter(q=>sections.includes(q.sectionId));
    const byId=new Map(exam.map(q=>[q.id,q]));
    const extra=elementaryWordSlotPractice(bank);
    assert.equal(extra.length,grade===10?7:0);
    const pool=elementaryFormatCandidates([...bank.questions,...extra].filter(inScope),active.filter(inScope));
    const result={mock:true,kanjiReviewVersion:1,reviewedBank:true,reviewRevision:999,rows:exam.map(q=>({
      id:q.id,sectionId:q.sectionId,marks:parts(q).map(()=>({status:'wrong'})),
    }))};
    const wrong=elementaryFormatErrors(result,byId);
    assert.deepEqual(sections.map(section=>wrong.filter(e=>e.target.section===section).length),expected);
    for(const {id,index,target} of wrong){
      const exact=parts(byId.get(id))[index];
      const writing=target.kind==='word-slot';
      assert.equal(writing?target.answer:target.word,writing?exact.answer:grade===10?exact.target:exact.word[0],id);
      if(grade===7)assert.ok(target.example?.reading,id);
      else if(!writing)assert.equal(target.contexts[0],exact);
      const together=elementaryFormatPractice(pool,target,'other',writing?2:3);
      assert.equal(together.length,writing?2:3,id);
      assert.equal(new Set(together.map(q=>q.id)).size,together.length,id);
      const examples=together.map(q=>pool.find(entry=>entry.q.id===q.id));
      for(const {q,targets} of examples){
        assert.ok(q.practiceOnly&&!q.examLegacy&&!byId.has(q.id),q.id);
        assert.ok(targets.every(t=>t.word!==target.word),q.id);
        if(writing)assert.equal(q.answer,exact.answer,q.id);
        const text=parts(q).flatMap(p=>[p.word,p.cue,p.before,p.after,p.target,p.answer,...(p.choices||[])]).join('');
        for(const char of text.match(/\p{Unified_Ideograph}/gu)||[])assert.ok(curriculum.glyphs[char]?.grade<=bank.schoolGrade,q.id+' '+char);
      }
      if(grade===7)assert.deepEqual(new Set(together.map(q=>q.answer)),new Set(['音読み','訓読み']),id);
      if(writing)assert.equal(examples[0].targets[0].reading,target.reading);
    }
    const oldId=grade===7?'k7-kanji-choice-58':'k10-unit-elementary2-g1-10-学-w';
    const all=new Map(bank.questions.map(q=>[q.id,q]));
    const old=all.get(oldId), revised=all.get(oldId+'-r2');
    assert.ok(old.examLegacy&&old.archiveNote);
    assert.equal(revised.answer,old.answer);
    assert.equal(revised.supersedes,oldId);
    if(grade===7){
      assert.equal(old.target,'タン');
      assert.equal(revised.target,'ミジカ');
      const saved={ids:[oldId],answers:{[oldId]:'短'},assessmentMode:'unseen'};
      assert.ok(migrateElementaryRevisions(saved,all));
      assert.deepEqual(saved.ids,[revised.id]);
      assert.deepEqual(saved.answers,{});
      assert.deepEqual(saved.choices[revised.id],[revised.choices]);
      const shuffled=[...old.choices].reverse();
      const otherSaved={ids:[oldId],choices:{[oldId]:[shuffled]},answers:{[oldId]:'単'}};
      assert.ok(migrateElementaryRevisions(otherSaved,all));
      assert.deepEqual(otherSaved.choices[revised.id],[shuffled]);
      assert.equal(saved.assessmentMode,'retry');
    }else{
      assert.ok(revised.practiceOnly);
      assert.equal(old.reading,'がく');
      assert.equal(revised.reading,'がっ');
    }
    for(const seed of [8,17,93]){
      assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...extra]},rng(seed)),mockQuestions(bank,rng(seed)));
    }
  }
});


test('elementary one-character completions and kana spelling link all mock targets to reviewed practice', async ()=>{
  const {elementaryFormatCandidates,elementaryFormatErrors,elementaryFormatPractice}=await import('../kanken/shared/elementary-format-review.mjs');
  const {elementaryCompletionTarget,elementaryKanaSpellingPractice}=await import('../kanken/shared/elementary-completion-review.mjs');
  const {assignedElementaryPractice}=await import('../kanken/shared/elementary-shared-review.mjs');
  for (const [grade,section,count] of [[5,'four-kanji',38],[6,'three-kanji',36],[10,'sec4-kana',26]]) {
    const dir='kanken'+grade+'/data/';
    const raw=read(dir+(grade===10?'kanken10-questions':'questions')+'.json');
    raw.questions.push(...read(dir+'unit-practice.json'),...assignedElementaryPractice(grade),
      ...(grade===10?read(dir+'whole-practice.json'):[]));
    const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
      .reduce((current,expand)=>expand(current,curriculum),raw);
    const active=bank.questions.filter(q=>!q.practiceOnly&&!q.examLegacy&&!q.retired);
    const legal=active.filter(q=>q.sectionId===section);
    const byId=new Map(legal.map(q=>[q.id,q]));
    const extra=elementaryKanaSpellingPractice(bank);
    const pool=elementaryFormatCandidates([...bank.questions,...extra],active);
    const errors=elementaryFormatErrors({mock:true,kanjiReviewVersion:1,reviewedBank:true,reviewRevision:999,
      rows:legal.map(q=>({id:q.id,sectionId:section,marks:[{status:'wrong'}]}))},byId);
    assert.equal(errors.length,count);
    assert.equal(new Set(errors.map(e=>e.target.word)).size,count);
    for (const {id,target} of errors) {
      const original=byId.get(id);
      assert.equal(target.answer,original.answer,id);
      assert.ok(target.explanation,id);
      if(target.kind==='completion'){
        assert.equal([...target.word][target.index],target.answer,id);
        assert.ok(target.explanation.reading && target.explanation.meaning,id);
        for(const c of target.explanation.meaning.match(/\p{Unified_Ideograph}/gu)||[]){
          assert.ok(curriculum.glyphs[c]?.grade<=bank.schoolGrade,id+' '+c);
        }
      }else if(id==='k10-s4-677')assert.equal(target.skill,'long-mark');
      const repeat=elementaryFormatPractice(pool,target,'other',3);
      assert.equal(repeat.length,3,id);
      for(const q of repeat){
        assert.ok(q.practiceOnly&&!byId.has(q.id),q.id);
        if(grade!==10)assert.ok(bank.questions.includes(q),q.id);
        const next=elementaryCompletionTarget(q,q);
        assert.equal(next.kind,target.kind,id);
        assert.notEqual(next.word,target.word,id);
        if(next.kind==='kana-spelling'){
          assert.equal(next.skill,target.skill,id);
          assert.equal(q.choices.filter(c=>c===q.answer).length,1,q.id);
          for(const c of (q.word+q.explanation).match(/\p{Unified_Ideograph}/gu)||[]){
            assert.ok(curriculum.glyphs[c]?.grade<=bank.schoolGrade,q.id+' '+c);
          }
        }
      }
    }
    for (const seed of [8,17,93]) {
      assert.deepEqual(mockQuestions({...bank,questions:[...bank.questions,...extra]},rng(seed)),mockQuestions(bank,rng(seed)));
    }
  }
});

test('grade nine radical and stroke-end reviews retain slot identity and migrate only the wrong reading', async ()=>{
  const {elementaryGrade9RadicalPractice}=await import('../kanken/shared/elementary-grade9-radical-review.mjs');
  const {elementaryStrokeErrors,strokeEndingExamples,strokePracticeGlyphs,strokePracticeQuestion}=await import('../kanken/shared/elementary-stroke-review.mjs');
  const {radicalSlotReviewSource,distinctPracticeQuestions,reviewQuestionFingerprints}=await import('../kanken/shared/kanji-review.mjs');
  const {migrateElementaryRevisions}=await import('../kanken/shared/elementary-homophone-revision.mjs');
  const raw=read('kanken9/data/questions.json');
  raw.questions.push(...read('kanken9/data/unit-practice.json'),...read('kanken9/data/whole-practice.json'));
  const bank=[addPracticeContent,expandMockBank,expandGradePools,expandWritingPools,expandFinalQuestions,expandDedicatedSections]
    .reduce((current,expand)=>expand(current,curriculum),raw);
  const byId=new Map(bank.questions.map(q=>[q.id,q]));
  const practice=elementaryGrade9RadicalPractice(bank,curriculum);
  const slots=new Map(practice.map(q=>[q.slotReviewKey,q]));
  assert.equal(slots.size,35);
  const groups=bank.questions.filter(q=>q.sectionId==='radical-writing'&&q.radical&&!q.examLegacy&&!q.retired&&!q.practiceOnly);
  assert.equal(groups.flatMap(parts).length,88);
  for(const q of groups)for(const p of parts(q)){
    const {key,label}=radicalSlotReviewSource(q,p);
    assert.ok(!label.includes('undefined'));
    const exercise=slots.get(key);
    assert.ok(exercise,key);
    assert.equal(exercise.answer,p.answer);
    assert.equal(exercise.radical,q.radical);
    assert.ok(byId.get(exercise.sourceId)?.examLegacy);
    assert.deepEqual(distinctPracticeQuestions([exercise],[[q.id,reviewQuestionFingerprints(q)]],1),[exercise]);
  }
  for(const id of ['k9-radical-pair-池海','k9-radical-pair-池活','k9-radical-pair-池汽']){
    const previous=byId.get(id),newId=id+'-r2',revised=byId.get(newId);
    assert.equal(previous.items[0].reading,'いけ');
    assert.equal(revised.items[0].reading,'ち');
    assert.equal(revised.items[0].answer,previous.items[0].answer);
    assert.equal(revised.items[1],previous.items[1]);
    assert.ok(previous.examLegacy&&previous.archiveNote);
    const session={ids:[id],assessmentMode:'unseen',deadline:5678,answers:{[id]:['first','second']},
      kanaInk:{[id]:['first-ink','second-ink']},choices:{[id]:[null,null]}};
    assert.ok(migrateElementaryRevisions(session,byId));
    assert.deepEqual(session.ids,[newId]);
    assert.deepEqual(session.answers,{[newId]:[null,'second']});
    assert.deepEqual(session.kanaInk,{[newId]:[null,'second-ink']});
    assert.equal(session.deadline,5678);
    assert.equal(session.assessmentMode,'retry');
  }
  const endings=strokeEndingExamples(bank.questions);
  assert.equal(endings.length,14);
  const glyphs=strokePracticeGlyphs(curriculum,bank.schoolGrade);
  const result={mock:true,kanjiReviewVersion:1,rows:endings.map(target=>{
    const source=bank.questions.find(q=>q.sectionId==='stroke-ending'&&q.char===target.char&&q.stroke===target.stroke);
    return {id:source.id,sectionId:source.sectionId,marks:[{status:'wrong'}]};
  })};
  const mistakes=elementaryStrokeErrors(result,byId);
  assert.equal(mistakes.length,14);
  for(const {target} of mistakes){
    const q=strokePracticeQuestion(target,glyphs,'other',0,endings);
    assert.notEqual(q.char,target.char);
    assert.ok(q.options.includes(q.answer));
    assert.ok(q.stroke<=curriculum.glyphs[q.char].paths.length);
  }
});
