export function reviseElementaryContextReadings(bank) {
  if (![7,10].includes(bank.kankenGrade)) return bank;
  const questions=bank.questions.flatMap(q=>{
    let updated,archiveNote;
    if (q.id==='k7-kanji-choice-58' && q.answer==='短' && q.target==='タン' && q.after?.startsWith('い時間')) {
      updated={...q,target:'ミジカ'};
      archiveNote='訂正前の記録です。「短い時間」の「短」は「みじか」と読みます。「たん」は「短時間」などで使います。';
    } else if (q.id==='k10-unit-elementary2-g1-10-学-w' && q.answer==='学' && q.reading==='がく' && q.after?.startsWith('こう')) {
      updated={...q,reading:'がっ'};
      archiveNote='訂正前の記録です。「学校」は「がっこう」と読みます。';
    } else return [q];
    const id=q.id+'-r2';
    return [
      {...q,examLegacy:true,practiceOnly:true,supersededBy:id,archiveNote},
      {...updated,id,supersedes:q.id,revisedPart:0},
    ];
  });
  return {...bank,questions};
}
