import {compoundNotes,choiceNote} from './elementary-word-formation-notes.mjs';

const repeatIds={
  5:new Set('1 11 18 20 24 30 31'.split(' ').map(n=>'k5-compound-'+n)),
  6:new Set('125 128 129 130 131 132 134 135 136 137 138 139 140 141 142 143 144 145 146 147'.split(' ').map(n=>'k6-compound-'+n)),
  7:new Set('3 4 6 7 9 10 12 13 14 15 18 19 20 21 22 23 24 25 26 27 29'.split(' ').map(n=>'k7-compound-'+n)),
  9:new Set('2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 19 20 21 22 23 24 27 28 30'.split(' ').map(n=>'k9-kanji-choice-'+n)),
};
const valid5=new Set(['腹痛','誤解','縮小','刻印','障害','処理','操縦','暖流','投票','沿岸','補足','模様','純金','貴重','磁力']);

export function elementaryFormationTarget(q,p) {
  if(q.sectionId==='compound'){
    if(p.type==='compound-build' && /^\p{Unified_Ideograph}{2}$/u.test(p.answer)){
      return {section:q.sectionId,kind:'pair',word:p.answer,answer:p.answer,formation:true,
        explanation:compoundNotes.get(p.answer),construction:[...p.answer].join(' ＋ ')};
    }
    if(p.type!=='choice-generic' || !p.word?.includes('□')) return null;
    const frame=p.word.split(/[（(]/u)[0].trim();
    if([...frame.matchAll(/□/gu)].length!==1) return null;
    const word=frame.replace('□',p.answer);
    const compound=compoundNotes.get(word);
    const clue=q.sharedReading || p.word.match(/□の読み[：:]([^）)]+)/u)?.[1];
    return {section:q.sectionId,kind:clue?'sound':'pivot',word,answer:p.answer,formation:true,
      explanation:compound,construction:frame+' → '+word,clue};
  }
  if(q.sectionId!=='kanji-choice' || p.type!=='choice-generic' || !p.choices?.includes(p.answer)) return null;
  const explanation=choiceNote(q,p);
  const frame=p.choiceContext;
  const word=explanation?.word || (frame ? frame.before+p.answer+frame.after : p.reviewWord||p.answer);
  return {section:q.sectionId,kind:'choice',word,answer:p.answer,formation:true,explanation,
    construction:word===p.answer?p.answer:'選ぶ字「'+p.answer+'」を使うことば「'+word+'」'};
}

export function approvedElementaryFormation(q) {
  if (!q.practiceOnly) return false;
  if(q.id.startsWith('k5-practice-expansion-compound-'))return valid5.has(q.answer);
  if(q.id.startsWith('k7-choice-review-'))return true;
  return repeatIds[Number(q.id[1])]?.has(q.id) ?? false;
}

const choice7=[
 ['安心','安','アン','家に着いて','心した。','案','暗'],
 ['病院','病','ビョウ','熱が出たので','院へ行った。','品','表'],
 ['雪山','雪','ユキ','白い','山が遠くに見える。','雲','雨'],
];

export function elementaryFormationPractice(bank,curriculum){
  if(bank.kankenGrade!==7)return [];
  return choice7.flatMap(([reviewWord,answer,target,before,after,...wrong])=>{
    const choices=[answer,...wrong];
    const text=before+after+choices.join('');
    const chars=text.match(/\p{Unified_Ideograph}/gu)||[];
    if (!chars.every(char=>curriculum.glyphs[char]?.grade<=bank.schoolGrade)) return [];
    return [{id:'k7-choice-review-'+reviewWord,sectionId:'kanji-choice',type:'choice-generic',
      reviewWord,answer,target,before,after,choices,practiceOnly:true}];
  });
}
