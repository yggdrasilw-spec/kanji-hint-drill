import {buildQuestions, poolsFor} from './question-builders.mjs';
import * as paper1 from './paper-1.mjs';
import * as paper2 from './paper-2.mjs';
import * as paper3 from './paper-3.mjs';

export const mockPapers=[paper1,paper2,paper3].map((source,index)=>{
  const number=index+1;
  return {id:'kp1-mock-'+number,label:'第'+number+'回・独自模試',questions:buildQuestions(poolsFor(source),'m'+number)};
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
