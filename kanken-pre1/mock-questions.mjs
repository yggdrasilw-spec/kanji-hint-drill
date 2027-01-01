import {buildQuestions, poolsFor} from './question-builders.mjs';
import * as paper1 from './paper-1.mjs';
import * as paper2 from './paper-2.mjs';
import * as paper3 from './paper-3.mjs?v=fixed-spelling-2';

export const pre1Previous = [];

export const mockPapers=[paper1,paper2,paper3].map((source,index)=>{
  const number=index+1;
  const questions = buildQuestions(poolsFor(source),'m'+number).map(q=>{
    if (q.id !== 'kp1-m3-correction-01') return q;
    const revisedId = q.id+'-r2';
    pre1Previous.push({...q,word:'風が強く、河原の運動会は延期の方陳が示された。',answer:'陳針',
      explanation:q.explanation.replace('新 → 針','陳 → 針'),examLegacy:true,supersededBy:revisedId,
      archiveNote:'訂正前の記録です。受験時の問題と採点を表示しています。訂正版は「方新」の「新（シン）」を「針（シン）」に直します。'});
    return {...q,id:revisedId};
  });
  return {id:'kp1-mock-'+number,label:'第'+number+'回・独自模試',questions};
});
export const mockItems=mockPapers[0].questions;
export const mockPaper=mockPapers[0];

export const section=(id,title,sectionNo,mockCount,pointsPerQuestion,instruction)=>({id,title,sectionNo,mockCount,pointsPerQuestion,instruction,parts:1});
export const kana='下線部分の読みを、ひらがなで答えましょう。';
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
