import {normalizeReading} from '../reading.mjs';
import {reading, writing, ink, relations, katakana} from '../kanken-pre2/items.mjs';
import * as paper1 from './paper-1.mjs';
import * as paper2 from './paper-2.mjs';
import * as paper3 from './paper-3.mjs';
import * as practice from './practice-data.mjs';
import * as extra from './practice-extra.mjs';
import * as next from './practice-next.mjs';
import * as dictionary from './practice-dictionary.mjs';
import * as depth from './practice-depth.mjs';
import * as breadth from './practice-breadth.mjs';
import * as contextual from './practice-context.mjs';
import * as gapCharacters from './practice-gap-characters.mjs';
import * as pairedLiteracy from './practice-paired-literacy.mjs';
import * as rareLiteracy from './practice-rare-literacy.mjs';
import * as nonstandardContexts from './practice-nonstandard-contexts.mjs';
import * as formatCoverage from './practice-format-coverage.mjs';
import * as balancedLiteracy from './practice-balanced-literacy.mjs';
import * as crossSkills from './practice-cross-skills.mjs';
import * as meaningDepth from './practice-meaning-depth.mjs';
import * as contextualGaps from './practice-contextual-gaps.mjs';
import * as registerCoverage from './practice-register-coverage.mjs';
import * as reinforcement from './practice-reinforcement.mjs';
import * as appliedVocabulary from './practice-applied-vocabulary.mjs';
import * as readingWriting from './practice-reading-writing.mjs';
import * as literatePractice from './practice-literate.mjs';
import * as balancedCoverage from './practice-balanced-coverage.mjs';
import * as usagePractice from './practice-usage.mjs';
import * as practicalPractice from './practice-practical.mjs';
import * as variedPractice from './practice-varied.mjs';
import * as extendedPractice from './practice-breadth2.mjs';
import * as rangePractice from './practice-range.mjs';
import * as diversePractice from './practice-diverse.mjs';
import * as depthTwoPractice from './practice-depth2.mjs';
import * as fluencyPractice from './practice-fluency.mjs';
import * as appliedTwoPractice from './practice-applied2.mjs';
import * as literacyPractice from './practice-literacy.mjs';
import * as fieldPractice from './practice-field.mjs';
import * as contextualTwoPractice from './practice-context2.mjs';
import * as transferPractice from './practice-transfer.mjs';
import * as horizonPractice from './practice-horizon.mjs';
import * as reachPractice from './practice-reach.mjs';
import * as depthThreePractice from './practice-depth3.mjs';
import * as nuancePractice from './practice-nuance.mjs';
import * as applicationPractice from './practice-application.mjs';
import * as pairedTwoPractice from './practice-paired2.mjs';
import * as depthFourPractice from './practice-depth4.mjs';
import * as formatsTwoPractice from './practice-formats2.mjs';
import * as contextThreePractice from './practice-context3.mjs';
import * as formsThreePractice from './practice-forms3.mjs';
import * as usageTwoPractice from './practice-usage2.mjs';
import * as lexicalThreePractice from './practice-lexical3.mjs';
import * as practiceFour from './practice-practice4.mjs';
import * as masteryPractice from './practice-mastery.mjs';
import * as breadthThreePractice from './practice-breadth3.mjs';
import * as precisionPractice from './practice-precision.mjs';
import * as literacyTwoPractice from './practice-literacy2.mjs';
import * as breadthFourPractice from './practice-breadth4.mjs';
import * as depthFivePractice from './practice-depth5.mjs';
import * as extensionPractice from './practice-extension.mjs';
import * as lexicalFourPractice from './practice-lexical4.mjs';
import * as contextFourPractice from './practice-context4.mjs';
import * as precisionTwoPractice from './practice-precision2.mjs';
import * as consolidationPractice from './practice-consolidation.mjs';
import * as varietyTwoPractice from './practice-variety2.mjs';
import * as fieldTwoPractice from './practice-field2.mjs';
import * as craftPractice from './practice-craft.mjs';
import * as botanyPractice from './practice-botany.mjs';
import * as variedThreePractice from './practice-varied3.mjs';
import * as repairPractice from './practice-repair.mjs';
import * as balanceThreePractice from './practice-balance3.mjs';
import * as pairedThreePractice from './practice-paired3.mjs';
import * as coverageFourPractice from './practice-coverage4.mjs';
import * as coverageFivePractice from './practice-coverage5.mjs';
import * as coverageSixPractice from './practice-coverage6.mjs';
import * as coverageSevenPractice from './practice-coverage7.mjs';
import * as coverageEightPractice from './practice-coverage8.mjs';
import * as coverageNinePractice from './practice-coverage9.mjs';
import * as coverageTenPractice from './practice-coverage10.mjs';
import * as coverageElevenPractice from './practice-coverage11.mjs';
import * as coverageTwelvePractice from './practice-coverage12.mjs';
import * as coverageThirteenPractice from './practice-coverage13.mjs';
import * as coverageFourteenPractice from './practice-coverage14.mjs';
import * as coverageFifteenPractice from './practice-coverage15.mjs';

const rows = source => source.trim().split('\n').map(line => line.split('|'));
const comment = (answer,note) => ({explanation:note ? answer+'。'+note : answer});
const readRow = ([word,kana,text,note,aliases]) =>
  reading([word,kana,text,aliases?.split('、')],comment(word+'（'+kana+'）',
    [aliases && 'この文で成り立つ別の読みは「'+aliases+'」',note].filter(Boolean).join('。')));
const writeRow = ([word,kana,text,note,aliases]) =>
  writing([word,kana,text],comment(word+'（'+kana+'）',
    [aliases && 'この出題の別の解答例は「'+aliases+'」。検定の許容字体を示すものではありません。',note].filter(Boolean).join(' ')));

function poolsFor(paper) {
  const commonRows = rows(paper.common);
  const commonBank = [...new Set([...commonRows.map(row=>row[1]),'こう','さい'])].sort();
  const fillRows = rows(paper.idiomFill);
  const fillBank = fillRows.map(row=>row[2]).sort();
  const meanings = rows(paper.idiomMeaning);
  const meaningBank = meanings.map(([word,part])=>word.replace(part,'〈'+part+'〉'));
  const targetsFor = (source,kind) => source.flatMap(({label,text,write,read}) => {
    const hiding = new Map(write.map(([word,kana])=>[word,katakana(kana)]));
    const marked = [...text.matchAll(/〔([^〕]+)〕/gu)].map(match=>match[1]);
    const targets = [...write,...read].map(([word])=>word);
    if (new Set(marked).size !== marked.length || new Set(targets).size !== targets.length ||
        !targets.every(word=>marked.includes(word))) {
      throw Error('文章題の出題箇所と解答欄が一致しません。 '+label);
    }
    return (kind==='write' ? write : read).map(([word,kana,aliases]) => {
      const excerpt = label+'\n'+text.replace(/〔([^〕]+)〕/gu,(_,term)=>
        term===word ? '□' : hiding.get(term) || term);
      return (kind==='write' ? writeRow : readRow)([word,kana,excerpt,undefined,aliases]);
    });
  });

  return [
    ['reading',rows(paper.reading).map(readRow)],
    ['outside',rows(paper.hyogai).map(readRow)],
    ['onkun',rows(paper.onkun).map(([word,on,char,kun,context])=>{
      const [before,after]=context.split('□');
      return {targetChar:char,items:[readRow([word,on,'音　□']),readRow([char,kun,'訓　'+before+'□'+after])]};
    })],
    ['common',commonRows.map(([char,kana,first,second])=>ink(char,{
      before:first+'\n'+second+'\n解答欄　',after:'',blankWithoutReading:true,kanaBank:commonBank,
      ...comment(char+'（'+kana+'）',first.replace('□',char)+' ／ '+second.replace('□',char)),
    }))],
    ['sentence-writing',rows(paper.writing).map(writeRow)],
    ['correction',rows(paper.corrections).map(([text,wrong,right,note])=>ink(wrong+right,{
      word:text,boxLabels:['誤字','正字'],...comment(wrong+' → '+right,note),
    }))],
    ['four-kanji',[
      ...fillRows.map(([word,offset,kana,note])=>{
        const start=Number(offset);
        return ink(word.slice(start,start+2),{
          before:word.slice(0,start)+'□',after:word.slice(start+2),blankWithoutReading:true,kanaBank:fillBank,
          idiomWord:word,subtype:'completion',instruction:'問1　読みの候補から選び、熟語を完成させる二字を書きましょう。',
          ...comment(word,note),
        });
      }),
      ...meanings.filter(row=>row[3]).map(([word,part,kana,meaning])=>({
        type:'reading-choice',word:meaning,kanaBank:meaningBank,requireHiragana:true,answer:kana,
        idiomWord:word,subtype:'meaning',instruction:'問2　意味に合う熟語を選び、〈 〉の部分の読みだけを書きましょう。',
        ...comment(word+'（'+part+'＝'+kana+'）',meaning),
      })),
    ]],
    ['relations',relations(rows(paper.relations))],
    ['proverbs',rows(paper.proverbs).map(writeRow)],
    ['article-write',targetsFor(paper.passages,'write')],
    ['article-read',targetsFor(paper.passages,'read')],
  ];
}

const practicePools = [
  ['reading',rows(practice.readDrills).map(readRow)],
  ['outside',rows(practice.outsideDrills).map(readRow)],
  ['jukujikun',rows(practice.jukujikun).map(readRow)],
  ['sentence-writing',rows(practice.writeDrills).map(writeRow)],
  ['proverbs',rows(practice.proverbDrills).map(writeRow)],
];
function questions(pools,series) {
  return pools.flatMap(([sectionId,list])=>list.map((fields,index)=>({
    ...fields,id:'kp1-'+series+'-'+sectionId+'-'+String(index+1).padStart(2,'0'),sectionId,gradeId:'pre1',set:series==='practice-extra' && practicePools.some(([id])=>id===sectionId) ? 2 : 1,
  })));
}
const releasedPractice=[
  ...questions(practicePools,'practice'),
  ...questions([...poolsFor(extra),['jukujikun',rows(extra.jukujikun).map(readRow)]],'practice-extra'),
];
const addedPractice=questions([...poolsFor(next),['jukujikun',rows(next.jukujikun).map(readRow)]],'practice-next');
const lastSet = new Map(releasedPractice.map(q=>[q.sectionId,q.set]));
const sectionCounts = new Map();
for (const q of addedPractice) {
  const count = sectionCounts.get(q.sectionId) || 0;
  const group = q.sectionId === 'four-kanji' ? Number(q.subtype === 'meaning') : Math.floor(count / 12);
  q.set = (lastSet.get(q.sectionId) || 0) + 1 + group;
  sectionCounts.set(q.sectionId,count + 1);
}
function practiceBatch(prior,series) {
  const latestSets=new Map();
  for(const q of prior){
    latestSets.set(q.sectionId,Math.max(latestSets.get(q.sectionId)||0,q.set));
  }
  return (sectionId,list)=>list.map(({group,...fields},index)=>({
    ...fields,id:'kp1-'+series+'-'+sectionId+'-'+String(index+1).padStart(2,'0'),
    sectionId,gradeId:'pre1',practiceOnly:true,set:(latestSets.get(sectionId)||0)+1+group,
  }));
}
function dictionaryPractice(prior) {
  const make=practiceBatch(prior,'dictionary');
  const reads=['reading','outside','jukujikun'].flatMap(id=>
    make(id,rows(dictionary[id]).map((row,index)=>({...readRow(row),group:Math.floor(index/10)}))));
  const four=rows(dictionary.four);
  const meanings=make('four-kanji',four.map(([word,,part,kana,meaning],index)=>{
    const group=Math.floor(index/4);
    const kanaBank=four.slice(group*4,(group+1)*4).map(([option,,highlight])=>option.replace(highlight,'〈'+highlight+'〉'));
    return {group,type:'reading-choice',word:meaning,kanaBank,requireHiragana:true,answer:kana,
      idiomWord:word,subtype:'meaning',groupInstruction:'意味に合う熟語を選び、〈 〉の部分だけをひらがなで答えましょう。',
      ...comment(word+'（'+part+'＝'+kana+'）',meaning)};
  }));
  const proverbs=make('proverbs',rows(dictionary.proverbs).map(([word,kana,answer,...wrong],index)=>({
    group:Math.floor(index/5),type:'choice-generic',word,practiceWord:word,answer:normalizeReading(answer),choices:[answer,...wrong],
    groupInstruction:'故事・ことわざの意味に合う説明を一つ選びましょう。',...comment(word+'（'+kana+'）',answer),
  })));
  const source=rows(dictionary.articleRead);
  const labels=['朝の山行','書庫の調査','入り江'];
  const passages=make('article-read',source.map(([term,kana,,note,aliases],index)=>{
    const group=Math.floor(index/4);
    const excerpt=source.slice(group*4,(group+1)*4)
      .map(([other,,line],slot)=>index%4===slot ? line : line.replace('□',other)).join('');
    return {group,...readRow([term,kana,labels[group]+'　'+excerpt,note,aliases])};
  }));
  return [...reads,...meanings,...proverbs,...passages];
}
function articlePractice(make,articles,sectionId,kind) {
  return make(sectionId,articles.flatMap(({label,text,cards},group)=>{
    const writeTargets=new Map(cards.filter(([type])=>type==='W').map(([,word,kana])=>[word,katakana(kana)]));
    return cards.filter(([type])=>type===kind).map(([,word,kana,note,aliases])=>{
      const excerpt=label+'\n'+text.replace(/〔([^〕]+)〕/gu,(_,term)=>
        term===word ? '□' : writeTargets.get(term) || term);
      const row=[word,kana,excerpt,note,aliases];
      return {group,...(kind==='W' ? writeRow(row) : readRow(row))};
    });
  }));
}

function commonPractice(make,groups) {
  return make('common',groups.flatMap((rows,group)=>{
    const kanaBank=rows.map(row=>row[1]).sort();
    return rows.map(([char,kana,first,second])=>({group,...ink(char,{
      before:first+'\n'+second+'\n解答欄　',after:'',blankWithoutReading:true,kanaBank,
      ...comment(char+'（'+kana+'）',first.replace('□',char)+' ／ '+second.replace('□',char)),
    })}));
  }));
}
function relationPractice(make,groups) {
  return make('relations',groups.flatMap((list,group)=>relations(list.map(([word,,answer,kana,kind])=>[word,answer,kana,kind]))
    .map((q,index)=>({group,...q,kanaBank:q.sharedKanaBank,...comment(q.answer,list[index][5])}))));
}
function idiomPractice(make,groups) {
  const fill=groups.flatMap((list,group)=>
    list.map(([word,,offset,kana,note])=>{
      const start=Number(offset);
      return {group,...ink(word.slice(start,start+2),{
        before:word.slice(0,start)+'□',after:word.slice(start+2),blankWithoutReading:true,
        kanaBank:list.map(row=>row[3]).sort(),idiomWord:word,subtype:'completion',
        groupInstruction:'読みの候補から選び、空欄の漢字二字を書きましょう。',
        ...comment(word,note),
      })};
    }));
  const meaning=groups.flatMap((list,group)=>
    list.map(([word,,offset,kana,note])=>({
      group:group+groups.length,type:'reading-choice',word:note,requireHiragana:true,answer:kana,
      kanaBank:list.map(([option,,start])=>option.slice(0,Number(start))+'〈'+
        option.slice(Number(start),Number(start)+2)+'〉'+option.slice(Number(start)+2)),
      idiomWord:word,subtype:'meaning',
      groupInstruction:'意味に合う語を選び、〈 〉の部分をひらがなで答えましょう。',
      ...comment(word+'（空欄の読み：'+kana+'）',note),
    })));
  return make('four-kanji',[...fill,...meaning]);
}
function proverbPractice(make,source,size) {
  return make('proverbs',source.map(([word,,part,kana,text,note],index)=>({
    group:Math.floor(index/size),...writing([part,kana,text],comment(word,note)),
  })));
}

function practiceWriteRow([word,kana,text,note,aliases]) {
  const suffix=word.match(/[ぁ-ゖ]+$/u)?.[0] || '';
  if (!suffix) return writeRow([word,kana,text,note,aliases]);
  const stem=word.slice(0,-suffix.length);
  const reading=kana.slice(0,-suffix.length);
  return writing([stem,reading,text.replace('□','□'+suffix)],comment(word+'（'+kana+'）',note));
}

function depthPractice(prior) {
  const make=practiceBatch(prior,'depth');
  const write=make('sentence-writing',depth.writing.map((row,index)=>({
    group:Math.floor(index/9),...practiceWriteRow(row),
  })));
  const common=commonPractice(make,[depth.common.slice(0,5),depth.common.slice(5,10),depth.common.slice(10)]);
  const pairs=relationPractice(make,[
    depth.relationRows.slice(0,4),depth.relationRows.slice(4,7),
    depth.relationRows.slice(7,11),depth.relationRows.slice(11),
  ]);
  const idioms=idiomPractice(make,[depth.idioms.slice(0,5),depth.idioms.slice(5)]);
  const proverbs=proverbPractice(make,depth.proverbs,7);
  return [...write,...common,...pairs,...idioms,...proverbs,
    ...articlePractice(make,depth.articles,'article-write','W'),
    ...articlePractice(make,depth.articles,'article-read','R')];
}
function correctionPractice(make,source) {
  return make('correction',source.map(([text,wrong,right,word,kana,note],index)=>({
    group:Math.floor(index/8),...ink(wrong+right,{word:text,boxLabels:['誤字','正字'],
      ...comment(wrong+' → '+right+'　'+word+'（'+kana+'）',note),
    }),
  })));
}

function onkunPractice(make,source,size) {
  return make('onkun',source.map(([char,word,on,kun,text,written,fullKun,kunNote,onNote],index)=>({
    group:Math.floor(index/size),
    targetChar:char,
    items:[readRow([word,on,'音　□',onNote]),readRow([char,kun,'訓　'+text])],
    ...comment(word+'（'+on+'）と'+written+'（'+fullKun+'）',onNote+' '+kunNote),
  })));
}

function breadthPractice(prior) {
  const make=practiceBatch(prior,'breadth');
  const split=(list,size,build)=>list.map((row,index)=>({group:Math.floor(index/size),...build(row)}));
  const corrections=correctionPractice(make,breadth.correction);
  const onkun=onkunPractice(make,breadth.onkun,7);
  const words=['outside','jukujikun'].flatMap(id=>make(id,split(breadth[id],9,readRow)));
  return [...corrections,...onkun,...words,
    ...articlePractice(make,breadth.articles,'article-write','W'),
    ...articlePractice(make,breadth.articles,'article-read','R')];
}
function contextPractice(prior) {
  const make=practiceBatch(prior,'context');
  const opposites=contextual.relationRows.filter(row=>row[4]==='対義語');
  const synonyms=contextual.relationRows.filter(row=>row[4]==='類義語');
  const halves=list=>[list.slice(0,Math.ceil(list.length/2)),list.slice(Math.ceil(list.length/2))];
  return [
    ...commonPractice(make,[contextual.common.slice(0,4),contextual.common.slice(4,7),
      contextual.common.slice(7,10),contextual.common.slice(10)]),
    ...relationPractice(make,[...halves(opposites),...halves(synonyms)]),
    ...proverbPractice(make,contextual.proverbs,5),
    ...idiomPractice(make,[contextual.idioms.slice(0,4),contextual.idioms.slice(4,8),contextual.idioms.slice(8)]),
    ...articlePractice(make,contextual.articles,'article-write','W'),
    ...articlePractice(make,contextual.articles,'article-read','R'),
  ];
}
function characterPractice(prior,source,series) {
  const make=practiceBatch(prior,series);
  const grouped=(sectionId,rows,build)=>make(sectionId,rows.map((row,index)=>({
    group:Math.floor(index/9),...build(row),
  })));
  return [
    ...grouped('sentence-writing',source.writing,practiceWriteRow),
    ...grouped('reading',source.reading,readRow),
    ...grouped('outside',source.outside,readRow),
    ...correctionPractice(make,source.correction || []),
    ...articlePractice(make,source.articles,'article-write','W'),
    ...articlePractice(make,source.articles,'article-read','R'),
  ];
}
const priorPractice=[...releasedPractice,...addedPractice];
priorPractice.push(...dictionaryPractice(priorPractice));
priorPractice.push(...depthPractice(priorPractice));
priorPractice.push(...breadthPractice(priorPractice));
priorPractice.push(...contextPractice(priorPractice));
priorPractice.push(...characterPractice(priorPractice,gapCharacters,'characters'));
priorPractice.push(...characterPractice(priorPractice,pairedLiteracy,'paired'));
const makeRarePractice=practiceBatch(priorPractice,'rare');
priorPractice.push(
  ...characterPractice(priorPractice,rareLiteracy,'rare'),
  ...proverbPractice(makeRarePractice,rareLiteracy.proverbs,5),
  ...idiomPractice(makeRarePractice,[rareLiteracy.idioms.slice(0,4),rareLiteracy.idioms.slice(4)]),
  ...makeRarePractice('jukujikun',rareLiteracy.jukujikun.map(row=>({group:0,...readRow(row)}))),
);
priorPractice.push(...characterPractice(priorPractice,nonstandardContexts,'longform'));
const makeFormatPractice=practiceBatch(priorPractice,'formats');
const formatSynonyms=formatCoverage.relations.filter(row=>row[4]==='類義語');
priorPractice.push(
  ...characterPractice(priorPractice,formatCoverage,'formats'),
  ...onkunPractice(makeFormatPractice,formatCoverage.onkun,8),
  ...relationPractice(makeFormatPractice,[
    formatCoverage.relations.filter(row=>row[4]==='対義語'),
    formatSynonyms.slice(0,4),formatSynonyms.slice(4),
  ]),
  ...proverbPractice(makeFormatPractice,formatCoverage.proverbs,4),
  ...idiomPractice(makeFormatPractice,[formatCoverage.idioms.slice(0,5),formatCoverage.idioms.slice(5)]),
  ...makeFormatPractice('jukujikun',formatCoverage.jukujikun.map((row,index)=>({
    group:Math.floor(index/5),...readRow(row),
  }))),
);

const makeBalancedPractice=practiceBatch(priorPractice,'balanced');
priorPractice.push(
  ...characterPractice(priorPractice,balancedLiteracy,'balanced'),
  ...commonPractice(makeBalancedPractice,[balancedLiteracy.common.slice(0,5),balancedLiteracy.common.slice(5)]),
  ...relationPractice(makeBalancedPractice,[
    balancedLiteracy.relations.filter(row=>row[4]==='対義語'),
    balancedLiteracy.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...proverbPractice(makeBalancedPractice,balancedLiteracy.proverbs,5),
  ...idiomPractice(makeBalancedPractice,[balancedLiteracy.idioms]),
  ...makeBalancedPractice('jukujikun',balancedLiteracy.jukujikun.map((row,index)=>({
    group:Math.floor(index/3),...readRow(row),
  }))),
);

const makeCrossPractice=practiceBatch(priorPractice,'cross');
priorPractice.push(
  ...characterPractice(priorPractice,crossSkills,'cross'),
  ...relationPractice(makeCrossPractice,[
    crossSkills.relations.filter(row=>row[4]==='対義語'),
    crossSkills.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...proverbPractice(makeCrossPractice,crossSkills.proverbs,5),
  ...idiomPractice(makeCrossPractice,[crossSkills.idioms]),
  ...makeCrossPractice('jukujikun',crossSkills.jukujikun.map((row,index)=>({
    group:Math.floor(index/5),...readRow(row),
  }))),
);

const makeMeaningPractice=practiceBatch(priorPractice,'meaning');
priorPractice.push(
  ...characterPractice(priorPractice,meaningDepth,'meaning'),
  ...onkunPractice(makeMeaningPractice,meaningDepth.onkun,7),
  ...proverbPractice(makeMeaningPractice,meaningDepth.proverbs,5),
  ...idiomPractice(makeMeaningPractice,[meaningDepth.idioms.slice(0,4),meaningDepth.idioms.slice(4)]),
);

function expandPracticeSets(anchorIds,build,groups) {
  const anchors=anchorIds.map(id=>priorPractice.find(q=>q.id===id));
  return build((sectionId,questions)=>questions.flatMap(({group,...q},index)=>{
    const anchor=anchors[group];
    if(q.idiomWord ? q.idiomWord===anchor.idiomWord : q.word===anchor.word){
      // Preserve the original card and update the candidate bank for the same unit.
      anchor.kanaBank=q.kanaBank;
      if(q.sharedKanaBank) anchor.sharedKanaBank=q.sharedKanaBank;
      return [];
    }
    return [{...q,id:'kp1-contextual-repair-'+sectionId+'-'+String(index+1).padStart(2,'0'),
      sectionId,gradeId:'pre1',practiceOnly:true,set:anchor.set}];
  }),groups);
}
const relationRepairs=expandPracticeSets(['kp1-balanced-relations-04','kp1-cross-relations-01'],relationPractice,[
  [balancedLiteracy.relations.find(row=>row[0]==='拘泥'),...contextualGaps.relations.filter(row=>row[4]==='類義語')],
  [crossSkills.relations.find(row=>row[0]==='廃絶'),...contextualGaps.relations.filter(row=>row[4]==='対義語')],
]);
const idiomRepairs=expandPracticeSets(['kp1-meaning-four-kanji-05','kp1-meaning-four-kanji-10'],idiomPractice,[
  [meaningDepth.idioms.find(row=>row[0]==='天衣無縫'),...contextualGaps.idioms.slice(0,3)],
]);
const seedProverb=priorPractice.find(q=>q.id==='kp1-meaning-proverbs-01');
seedProverb.explanation+=' 漢字ペディアには「播かぬ種は生えぬ」の表記もあります。';

const makeContextualPractice=practiceBatch(priorPractice,'contextual');
priorPractice.push(
  ...relationRepairs,
  ...idiomRepairs,
  ...characterPractice(priorPractice,contextualGaps,'contextual'),
  ...idiomPractice(makeContextualPractice,[contextualGaps.idioms.slice(3)]),
);

const makeRegisterPractice=practiceBatch(priorPractice,'register');
priorPractice.push(
  ...characterPractice(priorPractice,registerCoverage,'register'),
  ...commonPractice(makeRegisterPractice,[registerCoverage.common]),
  ...idiomPractice(makeRegisterPractice,[registerCoverage.idioms]),
);

const makeReinforcement=practiceBatch(priorPractice,'reinforcement');
priorPractice.push(
  ...characterPractice(priorPractice,reinforcement,'reinforcement'),
  ...relationPractice(makeReinforcement,[
    reinforcement.relations.filter(row=>row[4]==='対義語'),
    reinforcement.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...proverbPractice(makeReinforcement,reinforcement.proverbs,6),
  ...idiomPractice(makeReinforcement,[reinforcement.idioms.slice(0,3),reinforcement.idioms.slice(3)]),
  ...makeReinforcement('jukujikun',reinforcement.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeAppliedPractice=practiceBatch(priorPractice,'applied');
priorPractice.push(
  ...characterPractice(priorPractice,appliedVocabulary,'applied'),
  ...relationPractice(makeAppliedPractice,[
    appliedVocabulary.relations.filter(row=>row[4]==='対義語'),
    appliedVocabulary.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...proverbPractice(makeAppliedPractice,appliedVocabulary.proverbs,6),
  ...idiomPractice(makeAppliedPractice,[appliedVocabulary.idioms.slice(0,4),appliedVocabulary.idioms.slice(4)]),
  ...makeAppliedPractice('jukujikun',appliedVocabulary.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeReadingWriting=practiceBatch(priorPractice,'readwrite');
priorPractice.push(
  ...characterPractice(priorPractice,readingWriting,'readwrite'),
  ...onkunPractice(makeReadingWriting,readingWriting.onkun,6),
  ...proverbPractice(makeReadingWriting,readingWriting.proverbs,6),
  ...idiomPractice(makeReadingWriting,[readingWriting.idioms.slice(0,3),readingWriting.idioms.slice(3)]),
);

const makeLiteratePractice=practiceBatch(priorPractice,'literate');
priorPractice.push(
  ...characterPractice(priorPractice,literatePractice,'literate'),
  ...onkunPractice(makeLiteratePractice,literatePractice.onkun,4),
  ...commonPractice(makeLiteratePractice,[literatePractice.common]),
  ...idiomPractice(makeLiteratePractice,[literatePractice.idioms.slice(0,4),literatePractice.idioms.slice(4)]),
  ...makeLiteratePractice('jukujikun',literatePractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeBalancedCoverage=practiceBatch(priorPractice,'coverage');
priorPractice.push(
  ...characterPractice(priorPractice,balancedCoverage,'coverage'),
  ...commonPractice(makeBalancedCoverage,[balancedCoverage.common]),
  ...idiomPractice(makeBalancedCoverage,[balancedCoverage.idioms]),
  ...makeBalancedCoverage('jukujikun',balancedCoverage.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeUsagePractice=practiceBatch(priorPractice,'usage');
priorPractice.push(
  ...characterPractice(priorPractice,usagePractice,'usage'),
  ...commonPractice(makeUsagePractice,[usagePractice.common.slice(0,4),usagePractice.common.slice(4)]),
  ...makeUsagePractice('jukujikun',usagePractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makePracticalPractice=practiceBatch(priorPractice,'practical');
priorPractice.push(
  ...characterPractice(priorPractice,practicalPractice,'practical'),
  ...commonPractice(makePracticalPractice,[practicalPractice.common]),
  ...idiomPractice(makePracticalPractice,[practicalPractice.idioms]),
  ...makePracticalPractice('jukujikun',practicalPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeVariedPractice=practiceBatch(priorPractice,'varied');
priorPractice.push(
  ...characterPractice(priorPractice,variedPractice,'varied'),
  ...commonPractice(makeVariedPractice,[variedPractice.common.slice(0,4),variedPractice.common.slice(4)]),
  ...idiomPractice(makeVariedPractice,[variedPractice.idioms.slice(0,5),variedPractice.idioms.slice(5)]),
  ...makeVariedPractice('jukujikun',variedPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeExtendedPractice=practiceBatch(priorPractice,'breadth2');
priorPractice.push(
  ...characterPractice(priorPractice,extendedPractice,'breadth2'),
  ...commonPractice(makeExtendedPractice,[extendedPractice.common]),
  ...idiomPractice(makeExtendedPractice,[extendedPractice.idioms]),
  ...makeExtendedPractice('jukujikun',extendedPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeRangePractice=practiceBatch(priorPractice,'range');
priorPractice.push(
  ...characterPractice(priorPractice,rangePractice,'range'),
  ...commonPractice(makeRangePractice,[rangePractice.common]),
  ...idiomPractice(makeRangePractice,[rangePractice.idioms]),
  ...makeRangePractice('jukujikun',rangePractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeDiversePractice=practiceBatch(priorPractice,'diverse');
priorPractice.push(
  ...characterPractice(priorPractice,diversePractice,'diverse'),
  ...commonPractice(makeDiversePractice,[diversePractice.common]),
  ...relationPractice(makeDiversePractice,[
    diversePractice.relations.filter(row=>row[4]==='対義語'),
    diversePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeDiversePractice,[diversePractice.idioms]),
  ...makeDiversePractice('jukujikun',diversePractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeDepthTwoPractice=practiceBatch(priorPractice,'depth2');
priorPractice.push(
  ...characterPractice(priorPractice,depthTwoPractice,'depth2'),
  ...commonPractice(makeDepthTwoPractice,[depthTwoPractice.common]),
  ...relationPractice(makeDepthTwoPractice,[
    depthTwoPractice.relations.filter(row=>row[4]==='対義語'),
    depthTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeDepthTwoPractice,[depthTwoPractice.idioms.slice(0,4),depthTwoPractice.idioms.slice(4)]),
  ...makeDepthTwoPractice('jukujikun',depthTwoPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeFluencyPractice=practiceBatch(priorPractice,'fluency');
priorPractice.push(
  ...characterPractice(priorPractice,fluencyPractice,'fluency'),
  ...commonPractice(makeFluencyPractice,[fluencyPractice.common]),
  ...relationPractice(makeFluencyPractice,[
    fluencyPractice.relations.filter(row=>row[4]==='対義語'),
    fluencyPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeFluencyPractice,[fluencyPractice.idioms]),
  ...proverbPractice(makeFluencyPractice,fluencyPractice.proverbs,7),
  ...makeFluencyPractice('jukujikun',fluencyPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
);

const makeAppliedTwoPractice=practiceBatch(priorPractice,'applied2');
const earlierPractice=[
  ...priorPractice,
  ...characterPractice(priorPractice,appliedTwoPractice,'applied2'),
  ...commonPractice(makeAppliedTwoPractice,[appliedTwoPractice.common]),
  ...relationPractice(makeAppliedTwoPractice,[
    appliedTwoPractice.relations.filter(row=>row[4]==='対義語'),
    appliedTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeAppliedTwoPractice,[appliedTwoPractice.idioms.slice(0,5),appliedTwoPractice.idioms.slice(5)]),
  ...proverbPractice(makeAppliedTwoPractice,appliedTwoPractice.proverbs,7),
  ...makeAppliedTwoPractice('jukujikun',appliedTwoPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
];

const makeLiteracyPractice=practiceBatch(earlierPractice,'literacy');
const throughLiteracy=[
  ...earlierPractice,
  ...characterPractice(earlierPractice,literacyPractice,'literacy'),
  ...commonPractice(makeLiteracyPractice,[literacyPractice.common]),
  ...relationPractice(makeLiteracyPractice,[
    literacyPractice.relations.filter(row=>row[4]==='対義語'),
    literacyPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeLiteracyPractice,[literacyPractice.idioms.slice(0,5),literacyPractice.idioms.slice(5)]),
  ...proverbPractice(makeLiteracyPractice,literacyPractice.proverbs,7),
  ...makeLiteracyPractice('jukujikun',literacyPractice.jukujikun.map(row=>({group:0,...readRow(row)}))),
];

const makeFieldPractice=practiceBatch(throughLiteracy,'field');
const throughField=[
  ...throughLiteracy,
  ...characterPractice(throughLiteracy,fieldPractice,'field'),
  ...commonPractice(makeFieldPractice,[fieldPractice.common]),
  ...relationPractice(makeFieldPractice,[
    fieldPractice.relations.filter(row=>row[4]==='対義語'),
    fieldPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeFieldPractice,[fieldPractice.idioms]),
  ...proverbPractice(makeFieldPractice,fieldPractice.proverbs,7),
  ...onkunPractice(makeFieldPractice,fieldPractice.onkun ?? [],7),
  ...makeFieldPractice('jukujikun',(fieldPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeContextualTwoPractice=practiceBatch(throughField,'context2');
const throughContextualTwo=[
  ...throughField,
  ...characterPractice(throughField,contextualTwoPractice,'context2'),
  ...commonPractice(makeContextualTwoPractice,[contextualTwoPractice.common]),
  ...relationPractice(makeContextualTwoPractice,[
    contextualTwoPractice.relations.filter(row=>row[4]==='対義語'),
    contextualTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeContextualTwoPractice,[contextualTwoPractice.idioms]),
  ...proverbPractice(makeContextualTwoPractice,contextualTwoPractice.proverbs,7),
  ...onkunPractice(makeContextualTwoPractice,contextualTwoPractice.onkun ?? [],7),
  ...makeContextualTwoPractice('jukujikun',(contextualTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeTransferPractice=practiceBatch(throughContextualTwo,'transfer');
const throughTransfer=[
  ...throughContextualTwo,
  ...characterPractice(throughContextualTwo,transferPractice,'transfer'),
  ...commonPractice(makeTransferPractice,[transferPractice.common.slice(0,4),transferPractice.common.slice(4)]),
  ...relationPractice(makeTransferPractice,[
    transferPractice.relations.filter(row=>row[4]==='対義語'),
    transferPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeTransferPractice,[transferPractice.idioms]),
  ...proverbPractice(makeTransferPractice,transferPractice.proverbs,7),
  ...onkunPractice(makeTransferPractice,transferPractice.onkun,4),
  ...makeTransferPractice('jukujikun',(transferPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeHorizonPractice=practiceBatch(throughTransfer,'horizon');
const throughHorizon=[
  ...throughTransfer,
  ...characterPractice(throughTransfer,horizonPractice,'horizon'),
  ...commonPractice(makeHorizonPractice,[horizonPractice.common.slice(0,4),horizonPractice.common.slice(4)]),
  ...relationPractice(makeHorizonPractice,[
    horizonPractice.relations.filter(row=>row[4]==='対義語'),
    horizonPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeHorizonPractice,[horizonPractice.idioms]),
  ...proverbPractice(makeHorizonPractice,horizonPractice.proverbs,7),
  ...onkunPractice(makeHorizonPractice,horizonPractice.onkun ?? [],7),
  ...makeHorizonPractice('jukujikun',(horizonPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeReachPractice=practiceBatch(throughHorizon,'reach');
const throughReach=[
  ...throughHorizon,
  ...characterPractice(throughHorizon,reachPractice,'reach'),
  ...commonPractice(makeReachPractice,[reachPractice.common.slice(0,4),reachPractice.common.slice(4)]),
  ...relationPractice(makeReachPractice,[
    reachPractice.relations.filter(row=>row[4]==='対義語'),
    reachPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeReachPractice,[reachPractice.idioms]),
  ...proverbPractice(makeReachPractice,reachPractice.proverbs,7),
  ...onkunPractice(makeReachPractice,reachPractice.onkun ?? [],6),
  ...makeReachPractice('jukujikun',(reachPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeDepthThreePractice=practiceBatch(throughReach,'depth3');
const throughDepthThree=[
  ...throughReach,
  ...characterPractice(throughReach,depthThreePractice,'depth3'),
  ...commonPractice(makeDepthThreePractice,[depthThreePractice.common.slice(0,4),depthThreePractice.common.slice(4)]),
  ...relationPractice(makeDepthThreePractice,[
    depthThreePractice.relations.filter(row=>row[4]==='対義語'),
    depthThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeDepthThreePractice,[depthThreePractice.idioms.slice(0,4),depthThreePractice.idioms.slice(4)]),
  ...proverbPractice(makeDepthThreePractice,depthThreePractice.proverbs,7),
  ...onkunPractice(makeDepthThreePractice,depthThreePractice.onkun ?? [],6),
  ...makeDepthThreePractice('jukujikun',(depthThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeNuancePractice=practiceBatch(throughDepthThree,'nuance');
const throughNuance=[
  ...throughDepthThree,
  ...characterPractice(throughDepthThree,nuancePractice,'nuance'),
  ...commonPractice(makeNuancePractice,[nuancePractice.common]),
  ...relationPractice(makeNuancePractice,[
    nuancePractice.relations.filter(row=>row[4]==='対義語'),
    nuancePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeNuancePractice,[nuancePractice.idioms]),
  ...proverbPractice(makeNuancePractice,nuancePractice.proverbs,7),
  ...onkunPractice(makeNuancePractice,nuancePractice.onkun ?? [],6),
  ...makeNuancePractice('jukujikun',(nuancePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeApplicationPractice=practiceBatch(throughNuance,'application');
const throughApplication=[
  ...throughNuance,
  ...characterPractice(throughNuance,applicationPractice,'application'),
  ...commonPractice(makeApplicationPractice,[applicationPractice.common]),
  ...relationPractice(makeApplicationPractice,[
    applicationPractice.relations.filter(row=>row[4]==='対義語'),
    applicationPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeApplicationPractice,[applicationPractice.idioms]),
  ...proverbPractice(makeApplicationPractice,applicationPractice.proverbs,7),
  ...onkunPractice(makeApplicationPractice,applicationPractice.onkun ?? [],6),
  ...makeApplicationPractice('jukujikun',(applicationPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makePairedTwoPractice=practiceBatch(throughApplication,'paired2');
const throughPairedTwo=[
  ...throughApplication,
  ...characterPractice(throughApplication,pairedTwoPractice,'paired2'),
  ...commonPractice(makePairedTwoPractice,[pairedTwoPractice.common]),
  ...relationPractice(makePairedTwoPractice,[
    pairedTwoPractice.relations.filter(row=>row[4]==='対義語'),
    pairedTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makePairedTwoPractice,[pairedTwoPractice.idioms]),
  ...proverbPractice(makePairedTwoPractice,pairedTwoPractice.proverbs,7),
  ...onkunPractice(makePairedTwoPractice,pairedTwoPractice.onkun ?? [],6),
  ...makePairedTwoPractice('jukujikun',(pairedTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeDepthFourPractice=practiceBatch(throughPairedTwo,'depth4');
const throughDepthFour=[
  ...throughPairedTwo,
  ...characterPractice(throughPairedTwo,depthFourPractice,'depth4'),
  ...commonPractice(makeDepthFourPractice,[depthFourPractice.common]),
  ...relationPractice(makeDepthFourPractice,[
    depthFourPractice.relations.filter(row=>row[4]==='対義語'),
    depthFourPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeDepthFourPractice,[depthFourPractice.idioms]),
  ...proverbPractice(makeDepthFourPractice,depthFourPractice.proverbs,7),
  ...onkunPractice(makeDepthFourPractice,depthFourPractice.onkun ?? [],6),
  ...makeDepthFourPractice('jukujikun',(depthFourPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeFormatsTwoPractice=practiceBatch(throughDepthFour,'formats2');
const throughFormatsTwo=[
  ...throughDepthFour,
  ...characterPractice(throughDepthFour,formatsTwoPractice,'formats2'),
  ...commonPractice(makeFormatsTwoPractice,[formatsTwoPractice.common]),
  ...relationPractice(makeFormatsTwoPractice,[
    formatsTwoPractice.relations.filter(row=>row[4]==='対義語'),
    formatsTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeFormatsTwoPractice,[formatsTwoPractice.idioms]),
  ...proverbPractice(makeFormatsTwoPractice,formatsTwoPractice.proverbs,7),
  ...onkunPractice(makeFormatsTwoPractice,formatsTwoPractice.onkun ?? [],6),
  ...makeFormatsTwoPractice('jukujikun',(formatsTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeContextThreePractice=practiceBatch(throughFormatsTwo,'context3');
const throughContextThree=[
  ...throughFormatsTwo,
  ...characterPractice(throughFormatsTwo,contextThreePractice,'context3'),
  ...commonPractice(makeContextThreePractice,[contextThreePractice.common]),
  ...relationPractice(makeContextThreePractice,[
    contextThreePractice.relations.filter(row=>row[4]==='対義語'),
    contextThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeContextThreePractice,[contextThreePractice.idioms]),
  ...proverbPractice(makeContextThreePractice,contextThreePractice.proverbs,7),
  ...onkunPractice(makeContextThreePractice,contextThreePractice.onkun ?? [],6),
  ...makeContextThreePractice('jukujikun',(contextThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeFormsThreePractice=practiceBatch(throughContextThree,'forms3');
const throughFormsThree=[
  ...throughContextThree,
  ...characterPractice(throughContextThree,formsThreePractice,'forms3'),
  ...commonPractice(makeFormsThreePractice,[formsThreePractice.common]),
  ...relationPractice(makeFormsThreePractice,[
    formsThreePractice.relations.filter(row=>row[4]==='対義語'),
    formsThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeFormsThreePractice,[formsThreePractice.idioms]),
  ...proverbPractice(makeFormsThreePractice,formsThreePractice.proverbs,7),
  ...onkunPractice(makeFormsThreePractice,formsThreePractice.onkun ?? [],6),
  ...makeFormsThreePractice('jukujikun',(formsThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeUsageTwoPractice=practiceBatch(throughFormsThree,'usage2');
const throughUsageTwo=[
  ...throughFormsThree,
  ...characterPractice(throughFormsThree,usageTwoPractice,'usage2'),
  ...commonPractice(makeUsageTwoPractice,[usageTwoPractice.common]),
  ...relationPractice(makeUsageTwoPractice,[
    usageTwoPractice.relations.filter(row=>row[4]==='対義語'),
    usageTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeUsageTwoPractice,[usageTwoPractice.idioms]),
  ...proverbPractice(makeUsageTwoPractice,usageTwoPractice.proverbs,7),
  ...onkunPractice(makeUsageTwoPractice,usageTwoPractice.onkun ?? [],6),
  ...makeUsageTwoPractice('jukujikun',(usageTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeLexicalThreePractice=practiceBatch(throughUsageTwo,'lexical3');
const throughLexicalThree=[
  ...throughUsageTwo,
  ...characterPractice(throughUsageTwo,lexicalThreePractice,'lexical3'),
  ...commonPractice(makeLexicalThreePractice,[lexicalThreePractice.common]),
  ...relationPractice(makeLexicalThreePractice,[
    lexicalThreePractice.relations.filter(row=>row[4]==='対義語'),
    lexicalThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeLexicalThreePractice,[lexicalThreePractice.idioms]),
  ...proverbPractice(makeLexicalThreePractice,lexicalThreePractice.proverbs,7),
  ...onkunPractice(makeLexicalThreePractice,lexicalThreePractice.onkun ?? [],6),
  ...makeLexicalThreePractice('jukujikun',(lexicalThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makePracticeFour=practiceBatch(throughLexicalThree,'practice4');
const throughPracticeFour=[
  ...throughLexicalThree,
  ...characterPractice(throughLexicalThree,practiceFour,'practice4'),
  ...commonPractice(makePracticeFour,[practiceFour.common]),
  ...relationPractice(makePracticeFour,[
    practiceFour.relations.filter(row=>row[4]==='対義語'),
    practiceFour.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makePracticeFour,[practiceFour.idioms]),
  ...proverbPractice(makePracticeFour,practiceFour.proverbs,7),
  ...onkunPractice(makePracticeFour,practiceFour.onkun ?? [],6),
  ...makePracticeFour('jukujikun',(practiceFour.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeMasteryPractice=practiceBatch(throughPracticeFour,'mastery');
const throughMastery=[
  ...throughPracticeFour,
  ...characterPractice(throughPracticeFour,masteryPractice,'mastery'),
  ...commonPractice(makeMasteryPractice,[masteryPractice.common]),
  ...relationPractice(makeMasteryPractice,[
    masteryPractice.relations.filter(row=>row[4]==='対義語'),
    masteryPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeMasteryPractice,[masteryPractice.idioms]),
  ...proverbPractice(makeMasteryPractice,masteryPractice.proverbs,7),
  ...onkunPractice(makeMasteryPractice,masteryPractice.onkun ?? [],6),
  ...makeMasteryPractice('jukujikun',(masteryPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeBreadthThreePractice=practiceBatch(throughMastery,'breadth3');
const throughBreadthThree=[
  ...throughMastery,
  ...characterPractice(throughMastery,breadthThreePractice,'breadth3'),
  ...commonPractice(makeBreadthThreePractice,[breadthThreePractice.common]),
  ...relationPractice(makeBreadthThreePractice,[
    breadthThreePractice.relations.filter(row=>row[4]==='対義語'),
    breadthThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeBreadthThreePractice,[breadthThreePractice.idioms]),
  ...proverbPractice(makeBreadthThreePractice,breadthThreePractice.proverbs,7),
  ...onkunPractice(makeBreadthThreePractice,breadthThreePractice.onkun ?? [],6),
  ...makeBreadthThreePractice('jukujikun',(breadthThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makePrecisionPractice=practiceBatch(throughBreadthThree,'precision');
const throughPrecision=[
  ...throughBreadthThree,
  ...characterPractice(throughBreadthThree,precisionPractice,'precision'),
  ...commonPractice(makePrecisionPractice,[precisionPractice.common]),
  ...relationPractice(makePrecisionPractice,[
    precisionPractice.relations.filter(row=>row[4]==='対義語'),
    precisionPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makePrecisionPractice,[precisionPractice.idioms]),
  ...proverbPractice(makePrecisionPractice,precisionPractice.proverbs,7),
  ...onkunPractice(makePrecisionPractice,precisionPractice.onkun ?? [],6),
  ...makePrecisionPractice('jukujikun',(precisionPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeLiteracyTwoPractice=practiceBatch(throughPrecision,'literacy2');
const throughLiteracyTwo=[
  ...throughPrecision,
  ...characterPractice(throughPrecision,literacyTwoPractice,'literacy2'),
  ...commonPractice(makeLiteracyTwoPractice,[literacyTwoPractice.common]),
  ...relationPractice(makeLiteracyTwoPractice,[
    literacyTwoPractice.relations.filter(row=>row[4]==='対義語'),
    literacyTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeLiteracyTwoPractice,[literacyTwoPractice.idioms]),
  ...proverbPractice(makeLiteracyTwoPractice,literacyTwoPractice.proverbs,7),
  ...onkunPractice(makeLiteracyTwoPractice,literacyTwoPractice.onkun ?? [],6),
  ...makeLiteracyTwoPractice('jukujikun',(literacyTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeBreadthFourPractice=practiceBatch(throughLiteracyTwo,'breadth4');
const throughBreadthFour=[
  ...throughLiteracyTwo,
  ...characterPractice(throughLiteracyTwo,breadthFourPractice,'breadth4'),
  ...commonPractice(makeBreadthFourPractice,[breadthFourPractice.common]),
  ...relationPractice(makeBreadthFourPractice,[
    breadthFourPractice.relations.filter(row=>row[4]==='対義語'),
    breadthFourPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeBreadthFourPractice,[breadthFourPractice.idioms]),
  ...proverbPractice(makeBreadthFourPractice,breadthFourPractice.proverbs,7),
  ...onkunPractice(makeBreadthFourPractice,breadthFourPractice.onkun ?? [],6),
  ...makeBreadthFourPractice('jukujikun',(breadthFourPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeDepthFivePractice=practiceBatch(throughBreadthFour,'depth5');
const throughDepthFive=[
  ...throughBreadthFour,
  ...characterPractice(throughBreadthFour,depthFivePractice,'depth5'),
  ...commonPractice(makeDepthFivePractice,[depthFivePractice.common]),
  ...relationPractice(makeDepthFivePractice,[
    depthFivePractice.relations.filter(row=>row[4]==='対義語'),
    depthFivePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeDepthFivePractice,[depthFivePractice.idioms]),
  ...proverbPractice(makeDepthFivePractice,depthFivePractice.proverbs,7),
  ...onkunPractice(makeDepthFivePractice,depthFivePractice.onkun ?? [],6),
  ...makeDepthFivePractice('jukujikun',(depthFivePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeExtensionPractice=practiceBatch(throughDepthFive,'extension');
const throughExtension=[
  ...throughDepthFive,
  ...characterPractice(throughDepthFive,extensionPractice,'extension'),
  ...commonPractice(makeExtensionPractice,[extensionPractice.common]),
  ...relationPractice(makeExtensionPractice,[
    extensionPractice.relations.filter(row=>row[4]==='対義語'),
    extensionPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeExtensionPractice,[extensionPractice.idioms]),
  ...proverbPractice(makeExtensionPractice,extensionPractice.proverbs,7),
  ...onkunPractice(makeExtensionPractice,extensionPractice.onkun ?? [],6),
  ...makeExtensionPractice('jukujikun',(extensionPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeLexicalFourPractice=practiceBatch(throughExtension,'lexical4');
const throughLexicalFour=[
  ...throughExtension,
  ...characterPractice(throughExtension,lexicalFourPractice,'lexical4'),
  ...commonPractice(makeLexicalFourPractice,[lexicalFourPractice.common]),
  ...relationPractice(makeLexicalFourPractice,[
    lexicalFourPractice.relations.filter(row=>row[4]==='対義語'),
    lexicalFourPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeLexicalFourPractice,[lexicalFourPractice.idioms]),
  ...proverbPractice(makeLexicalFourPractice,lexicalFourPractice.proverbs,7),
  ...onkunPractice(makeLexicalFourPractice,lexicalFourPractice.onkun ?? [],6),
  ...makeLexicalFourPractice('jukujikun',(lexicalFourPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeContextFourPractice=practiceBatch(throughLexicalFour,'context4');
const throughContextFour=[
  ...throughLexicalFour,
  ...characterPractice(throughLexicalFour,contextFourPractice,'context4'),
  ...commonPractice(makeContextFourPractice,[contextFourPractice.common]),
  ...relationPractice(makeContextFourPractice,[
    contextFourPractice.relations.filter(row=>row[4]==='対義語'),
    contextFourPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeContextFourPractice,[
    contextFourPractice.idioms.slice(0,6),
    contextFourPractice.idioms.slice(6),
  ]),
  ...proverbPractice(makeContextFourPractice,contextFourPractice.proverbs,7),
  ...onkunPractice(makeContextFourPractice,contextFourPractice.onkun ?? [],6),
  ...makeContextFourPractice('jukujikun',(contextFourPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makePrecisionTwoPractice=practiceBatch(throughContextFour,'precision2');
const throughPrecisionTwo=[
  ...throughContextFour,
  ...characterPractice(throughContextFour,precisionTwoPractice,'precision2'),
  ...commonPractice(makePrecisionTwoPractice,[precisionTwoPractice.common]),
  ...relationPractice(makePrecisionTwoPractice,[
    precisionTwoPractice.relations.filter(row=>row[4]==='対義語'),
    precisionTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makePrecisionTwoPractice,[
    precisionTwoPractice.idioms.slice(0,7),
    precisionTwoPractice.idioms.slice(7),
  ]),
  ...proverbPractice(makePrecisionTwoPractice,precisionTwoPractice.proverbs,7),
  ...onkunPractice(makePrecisionTwoPractice,precisionTwoPractice.onkun ?? [],6),
  ...makePrecisionTwoPractice('jukujikun',(precisionTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeConsolidationPractice=practiceBatch(throughPrecisionTwo,'consolidation');
const throughConsolidation=[
  ...throughPrecisionTwo,
  ...characterPractice(throughPrecisionTwo,consolidationPractice,'consolidation'),
  ...commonPractice(makeConsolidationPractice,[consolidationPractice.common]),
  ...relationPractice(makeConsolidationPractice,[
    consolidationPractice.relations.filter(row=>row[4]==='対義語'),
    consolidationPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeConsolidationPractice,[
    consolidationPractice.idioms.slice(0,5),
    consolidationPractice.idioms.slice(5),
  ]),
  ...proverbPractice(makeConsolidationPractice,consolidationPractice.proverbs,7),
  ...onkunPractice(makeConsolidationPractice,consolidationPractice.onkun ?? [],6),
  ...makeConsolidationPractice('jukujikun',(consolidationPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeVarietyTwoPractice=practiceBatch(throughConsolidation,'variety2');
const throughVarietyTwo=[
  ...throughConsolidation,
  ...characterPractice(throughConsolidation,varietyTwoPractice,'variety2'),
  ...commonPractice(makeVarietyTwoPractice,[varietyTwoPractice.common]),
  ...relationPractice(makeVarietyTwoPractice,[
    varietyTwoPractice.relations.filter(row=>row[4]==='対義語'),
    varietyTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeVarietyTwoPractice,[
    varietyTwoPractice.idioms.slice(0,5),
    varietyTwoPractice.idioms.slice(5),
  ]),
  ...proverbPractice(makeVarietyTwoPractice,varietyTwoPractice.proverbs,7),
  ...onkunPractice(makeVarietyTwoPractice,varietyTwoPractice.onkun ?? [],6),
  ...makeVarietyTwoPractice('jukujikun',(varietyTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeFieldTwoPractice=practiceBatch(throughVarietyTwo,'field2');
const throughFieldTwo=[
  ...throughVarietyTwo,
  ...characterPractice(throughVarietyTwo,fieldTwoPractice,'field2'),
  ...commonPractice(makeFieldTwoPractice,[fieldTwoPractice.common]),
  ...relationPractice(makeFieldTwoPractice,[
    fieldTwoPractice.relations.filter(row=>row[4]==='対義語'),
    fieldTwoPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeFieldTwoPractice,[
    fieldTwoPractice.idioms,
  ]),
  ...proverbPractice(makeFieldTwoPractice,fieldTwoPractice.proverbs,7),
  ...onkunPractice(makeFieldTwoPractice,fieldTwoPractice.onkun ?? [],6),
  ...makeFieldTwoPractice('jukujikun',(fieldTwoPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCraftPractice=practiceBatch(throughFieldTwo,'craft');
const throughCraft=[
  ...throughFieldTwo,
  ...characterPractice(throughFieldTwo,craftPractice,'craft'),
  ...commonPractice(makeCraftPractice,[craftPractice.common]),
  ...relationPractice(makeCraftPractice,[
    craftPractice.relations.filter(row=>row[4]==='対義語'),
    craftPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCraftPractice,[
    craftPractice.idioms,
  ]),
  ...proverbPractice(makeCraftPractice,craftPractice.proverbs,7),
  ...onkunPractice(makeCraftPractice,craftPractice.onkun ?? [],6),
  ...makeCraftPractice('jukujikun',(craftPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeBotanyPractice=practiceBatch(throughCraft,'botany');
const throughBotany=[
  ...throughCraft,
  ...characterPractice(throughCraft,botanyPractice,'botany'),
  ...commonPractice(makeBotanyPractice,[botanyPractice.common]),
  ...relationPractice(makeBotanyPractice,[
    botanyPractice.relations.filter(row=>row[4]==='対義語'),
    botanyPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeBotanyPractice,[
    botanyPractice.idioms,
  ]),
  ...proverbPractice(makeBotanyPractice,botanyPractice.proverbs,7),
  ...onkunPractice(makeBotanyPractice,botanyPractice.onkun ?? [],6),
  ...makeBotanyPractice('jukujikun',(botanyPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeVariedThreePractice=practiceBatch(throughBotany,'varied3');
const throughVariedThree=[
  ...throughBotany,
  ...characterPractice(throughBotany,variedThreePractice,'varied3'),
  ...commonPractice(makeVariedThreePractice,[variedThreePractice.common]),
  ...relationPractice(makeVariedThreePractice,[
    variedThreePractice.relations.filter(row=>row[4]==='対義語'),
    variedThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeVariedThreePractice,[
    variedThreePractice.idioms,
  ]),
  ...proverbPractice(makeVariedThreePractice,variedThreePractice.proverbs,7),
  ...onkunPractice(makeVariedThreePractice,variedThreePractice.onkun ?? [],6),
  ...makeVariedThreePractice('jukujikun',(variedThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeRepairPractice=practiceBatch(throughVariedThree,'repair');
const throughRepair=[
  ...throughVariedThree,
  ...characterPractice(throughVariedThree,repairPractice,'repair'),
  ...commonPractice(makeRepairPractice,[repairPractice.common]),
  ...relationPractice(makeRepairPractice,[
    repairPractice.relations.filter(row=>row[4]==='対義語'),
    repairPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeRepairPractice,[
    repairPractice.idioms,
  ]),
  ...proverbPractice(makeRepairPractice,repairPractice.proverbs,7),
  ...onkunPractice(makeRepairPractice,repairPractice.onkun ?? [],6),
  ...makeRepairPractice('jukujikun',(repairPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeBalanceThreePractice=practiceBatch(throughRepair,'balance3');
const throughBalanceThree=[
  ...throughRepair,
  ...characterPractice(throughRepair,balanceThreePractice,'balance3'),
  ...commonPractice(makeBalanceThreePractice,[balanceThreePractice.common]),
  ...relationPractice(makeBalanceThreePractice,[
    balanceThreePractice.relations.filter(row=>row[4]==='対義語'),
    balanceThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeBalanceThreePractice,[
    balanceThreePractice.idioms,
  ]),
  ...proverbPractice(makeBalanceThreePractice,balanceThreePractice.proverbs,7),
  ...onkunPractice(makeBalanceThreePractice,balanceThreePractice.onkun ?? [],6),
  ...makeBalanceThreePractice('jukujikun',(balanceThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makePairedThreePractice=practiceBatch(throughBalanceThree,'paired3');
const throughPairedThree=[
  ...throughBalanceThree,
  ...characterPractice(throughBalanceThree,pairedThreePractice,'paired3'),
  ...commonPractice(makePairedThreePractice,[pairedThreePractice.common]),
  ...relationPractice(makePairedThreePractice,[
    pairedThreePractice.relations.filter(row=>row[4]==='対義語'),
    pairedThreePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makePairedThreePractice,[
    pairedThreePractice.idioms,
  ]),
  ...proverbPractice(makePairedThreePractice,pairedThreePractice.proverbs,7),
  ...onkunPractice(makePairedThreePractice,pairedThreePractice.onkun ?? [],6),
  ...makePairedThreePractice('jukujikun',(pairedThreePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageFourPractice=practiceBatch(throughPairedThree,'coverage4');
const throughCoverageFour=[
  ...throughPairedThree,
  ...characterPractice(throughPairedThree,coverageFourPractice,'coverage4'),
  ...commonPractice(makeCoverageFourPractice,[coverageFourPractice.common]),
  ...relationPractice(makeCoverageFourPractice,[
    coverageFourPractice.relations.filter(row=>row[4]==='対義語'),
    coverageFourPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageFourPractice,[
    coverageFourPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageFourPractice,coverageFourPractice.proverbs,7),
  ...onkunPractice(makeCoverageFourPractice,coverageFourPractice.onkun ?? [],6),
  ...makeCoverageFourPractice('jukujikun',(coverageFourPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageFivePractice=practiceBatch(throughCoverageFour,'coverage5');
const throughCoverageFive=[
  ...throughCoverageFour,
  ...characterPractice(throughCoverageFour,coverageFivePractice,'coverage5'),
  ...commonPractice(makeCoverageFivePractice,[coverageFivePractice.common]),
  ...relationPractice(makeCoverageFivePractice,[
    coverageFivePractice.relations.filter(row=>row[4]==='対義語'),
    coverageFivePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageFivePractice,[
    coverageFivePractice.idioms,
  ]),
  ...proverbPractice(makeCoverageFivePractice,coverageFivePractice.proverbs,7),
  ...onkunPractice(makeCoverageFivePractice,coverageFivePractice.onkun ?? [],6),
  ...makeCoverageFivePractice('jukujikun',(coverageFivePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageSixPractice=practiceBatch(throughCoverageFive,'coverage6');
const throughCoverageSix=[
  ...throughCoverageFive,
  ...characterPractice(throughCoverageFive,coverageSixPractice,'coverage6'),
  ...commonPractice(makeCoverageSixPractice,[coverageSixPractice.common]),
  ...relationPractice(makeCoverageSixPractice,[
    coverageSixPractice.relations.filter(row=>row[4]==='対義語'),
    coverageSixPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageSixPractice,[
    coverageSixPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageSixPractice,coverageSixPractice.proverbs,7),
  ...onkunPractice(makeCoverageSixPractice,coverageSixPractice.onkun ?? [],6),
  ...makeCoverageSixPractice('jukujikun',(coverageSixPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageSevenPractice=practiceBatch(throughCoverageSix,'coverage7');
const throughCoverageSeven=[
  ...throughCoverageSix,
  ...characterPractice(throughCoverageSix,coverageSevenPractice,'coverage7'),
  ...commonPractice(makeCoverageSevenPractice,[coverageSevenPractice.common]),
  ...relationPractice(makeCoverageSevenPractice,[
    coverageSevenPractice.relations.filter(row=>row[4]==='対義語'),
    coverageSevenPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageSevenPractice,[
    coverageSevenPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageSevenPractice,coverageSevenPractice.proverbs,7),
  ...onkunPractice(makeCoverageSevenPractice,coverageSevenPractice.onkun ?? [],6),
  ...makeCoverageSevenPractice('jukujikun',(coverageSevenPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageEightPractice=practiceBatch(throughCoverageSeven,'coverage8');
const throughCoverageEight=[
  ...throughCoverageSeven,
  ...characterPractice(throughCoverageSeven,coverageEightPractice,'coverage8'),
  ...commonPractice(makeCoverageEightPractice,[coverageEightPractice.common]),
  ...relationPractice(makeCoverageEightPractice,[
    coverageEightPractice.relations.filter(row=>row[4]==='対義語'),
    coverageEightPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageEightPractice,[
    coverageEightPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageEightPractice,coverageEightPractice.proverbs,7),
  ...onkunPractice(makeCoverageEightPractice,coverageEightPractice.onkun ?? [],6),
  ...makeCoverageEightPractice('jukujikun',(coverageEightPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageNinePractice=practiceBatch(throughCoverageEight,'coverage9');
const throughCoverageNine=[
  ...throughCoverageEight,
  ...characterPractice(throughCoverageEight,coverageNinePractice,'coverage9'),
  ...commonPractice(makeCoverageNinePractice,[coverageNinePractice.common]),
  ...relationPractice(makeCoverageNinePractice,[
    coverageNinePractice.relations.filter(row=>row[4]==='対義語'),
    coverageNinePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageNinePractice,[
    coverageNinePractice.idioms,
  ]),
  ...proverbPractice(makeCoverageNinePractice,coverageNinePractice.proverbs,7),
  ...onkunPractice(makeCoverageNinePractice,coverageNinePractice.onkun ?? [],6),
  ...makeCoverageNinePractice('jukujikun',(coverageNinePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageTenPractice=practiceBatch(throughCoverageNine,'coverage10');
const throughCoverageTen=[
  ...throughCoverageNine,
  ...characterPractice(throughCoverageNine,coverageTenPractice,'coverage10'),
  ...commonPractice(makeCoverageTenPractice,[coverageTenPractice.common]),
  ...relationPractice(makeCoverageTenPractice,[
    coverageTenPractice.relations.filter(row=>row[4]==='対義語'),
    coverageTenPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageTenPractice,[
    coverageTenPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageTenPractice,coverageTenPractice.proverbs,7),
  ...onkunPractice(makeCoverageTenPractice,coverageTenPractice.onkun ?? [],6),
  ...makeCoverageTenPractice('jukujikun',(coverageTenPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageElevenPractice=practiceBatch(throughCoverageTen,'coverage11');
const throughCoverageEleven=[
  ...throughCoverageTen,
  ...characterPractice(throughCoverageTen,coverageElevenPractice,'coverage11'),
  ...commonPractice(makeCoverageElevenPractice,[coverageElevenPractice.common]),
  ...relationPractice(makeCoverageElevenPractice,[
    coverageElevenPractice.relations.filter(row=>row[4]==='対義語'),
    coverageElevenPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageElevenPractice,[
    coverageElevenPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageElevenPractice,coverageElevenPractice.proverbs,7),
  ...onkunPractice(makeCoverageElevenPractice,coverageElevenPractice.onkun ?? [],6),
  ...makeCoverageElevenPractice('jukujikun',(coverageElevenPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageTwelvePractice=practiceBatch(throughCoverageEleven,'coverage12');
const throughCoverageTwelve=[
  ...throughCoverageEleven,
  ...characterPractice(throughCoverageEleven,coverageTwelvePractice,'coverage12'),
  ...commonPractice(makeCoverageTwelvePractice,[coverageTwelvePractice.common]),
  ...relationPractice(makeCoverageTwelvePractice,[
    coverageTwelvePractice.relations.filter(row=>row[4]==='対義語'),
    coverageTwelvePractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageTwelvePractice,[
    coverageTwelvePractice.idioms,
  ]),
  ...proverbPractice(makeCoverageTwelvePractice,coverageTwelvePractice.proverbs,7),
  ...onkunPractice(makeCoverageTwelvePractice,coverageTwelvePractice.onkun ?? [],6),
  ...makeCoverageTwelvePractice('jukujikun',(coverageTwelvePractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageThirteenPractice=practiceBatch(throughCoverageTwelve,'coverage13');
const throughCoverageThirteen=[
  ...throughCoverageTwelve,
  ...characterPractice(throughCoverageTwelve,coverageThirteenPractice,'coverage13'),
  ...commonPractice(makeCoverageThirteenPractice,[coverageThirteenPractice.common]),
  ...relationPractice(makeCoverageThirteenPractice,[
    coverageThirteenPractice.relations.filter(row=>row[4]==='対義語'),
    coverageThirteenPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageThirteenPractice,[
    coverageThirteenPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageThirteenPractice,coverageThirteenPractice.proverbs,7),
  ...onkunPractice(makeCoverageThirteenPractice,coverageThirteenPractice.onkun ?? [],6),
  ...makeCoverageThirteenPractice('jukujikun',(coverageThirteenPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageFourteenPractice=practiceBatch(throughCoverageThirteen,'coverage14');
const throughCoverageFourteen=[
  ...throughCoverageThirteen,
  ...characterPractice(throughCoverageThirteen,coverageFourteenPractice,'coverage14'),
  ...commonPractice(makeCoverageFourteenPractice,[coverageFourteenPractice.common]),
  ...relationPractice(makeCoverageFourteenPractice,[
    coverageFourteenPractice.relations.filter(row=>row[4]==='対義語'),
    coverageFourteenPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageFourteenPractice,[
    coverageFourteenPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageFourteenPractice,coverageFourteenPractice.proverbs,7),
  ...onkunPractice(makeCoverageFourteenPractice,coverageFourteenPractice.onkun ?? [],6),
  ...makeCoverageFourteenPractice('jukujikun',(coverageFourteenPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

const makeCoverageFifteenPractice=practiceBatch(throughCoverageFourteen,'coverage15');
export const practiceItems=[
  ...throughCoverageFourteen,
  ...makeCoverageFifteenPractice('sentence-writing',[
    ...coverageFifteenPractice.writing.map((row,index)=>({
      group:Math.floor(index/9),...practiceWriteRow(row),
    })),
    ...coverageFifteenPractice.partialWriting.map(([char,reading,before,after,note])=>({
      group:Math.ceil(coverageFifteenPractice.writing.length/9),
      ...ink(char,{reading:katakana(reading),before,after,...comment(note)}),
    })),
  ]),
  ...characterPractice(throughCoverageFourteen,{...coverageFifteenPractice,writing:[]},'coverage15'),
  ...commonPractice(makeCoverageFifteenPractice,[coverageFifteenPractice.common]),
  ...relationPractice(makeCoverageFifteenPractice,[
    coverageFifteenPractice.relations.filter(row=>row[4]==='対義語'),
    coverageFifteenPractice.relations.filter(row=>row[4]==='類義語'),
  ]),
  ...idiomPractice(makeCoverageFifteenPractice,[
    coverageFifteenPractice.idioms,
  ]),
  ...proverbPractice(makeCoverageFifteenPractice,coverageFifteenPractice.proverbs,7),
  ...onkunPractice(makeCoverageFifteenPractice,coverageFifteenPractice.onkun ?? [],6),
  ...makeCoverageFifteenPractice('jukujikun',(coverageFifteenPractice.jukujikun ?? []).map(row=>({group:0,...readRow(row)}))),
];

export const mockPapers=[paper1,paper2,paper3].map((source,index)=>{
  const number=index+1;
  return {id:'kp1-mock-'+number,label:'第'+number+'回・独自模試',questions:questions(poolsFor(source),'m'+number)};
});
export const mockItems=mockPapers[0].questions;
export const mockPaper=mockPapers[0];

const section=(id,title,sectionNo,mockCount,pointsPerQuestion,instruction)=>({id,title,sectionNo,mockCount,pointsPerQuestion,instruction,parts:1});
const kana='下線部分の読みを、ひらがなで答えましょう。';
const inkPrompt='カタカナの部分を漢字で書きましょう。';
export const mockSections=[
  section('reading','漢字の読み（音・訓）',1,30,1,kana),
  section('outside','表外の読み',2,10,1,kana),
  section('onkun','熟語の読み・一字訓読み',3,10,1,kana),
  section('common','共通の漢字',4,5,2,'読みの候補を使い、二つの文に共通して入る常用漢字一字を書きましょう。'),
  section('sentence-writing','書き取り',5,20,2,inkPrompt),
  section('correction','誤字訂正',6,5,2,'同音の誤字を見つけ、誤字・正字を一字ずつ書きましょう。'),
  section('four-kanji','四字熟語（二字補充・意味と読み）',7,15,2,'四字熟語を答えましょう。'),
  section('relations','対義語・類義語',8,10,2,'読みの候補から選び、対応する熟語を漢字で書きましょう。'),
  section('proverbs','故事・諺',9,10,2,inkPrompt),
  section('article-write','文章題・書き取り',10,5,2,inkPrompt),
  section('article-read','文章題・読み',10,10,1,'下線部分の読みを、現代仮名遣いのひらがなで答えましょう。'),
];
const practiceSectionIds=['reading','outside','jukujikun','onkun','common','sentence-writing','correction','four-kanji','relations','proverbs','article-write','article-read'];
export const practiceSections=practiceSectionIds.map((id,index)=>({
  ...(mockSections.find(s=>s.id===id) || section(id,'熟字訓・当て字',0,0,1,kana)),
  sectionNo:index+1,mockCount:0,pointsPerQuestion:1,
}));
