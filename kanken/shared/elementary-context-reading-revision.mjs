export function reviseElementaryContextReadings(bank) {
  if (![5,6,7,9,10].includes(bank.kankenGrade)) return bank;
  const questions=bank.questions.flatMap(q=>{
    let updated,archiveNote,revisedPart=0;
    if (q.id==='k7-kanji-choice-58' && q.answer==='短' && q.target==='タン' && q.after?.startsWith('い時間')) {
      updated={...q,target:'ミジカ'};
      archiveNote='訂正前の記録です。「短い時間」の「短」は「みじか」と読みます。「たん」は「短時間」などで使います。';
    } else if (q.id==='k10-unit-elementary2-g1-10-学-w' && q.answer==='学' && q.reading==='がく' && q.after?.startsWith('こう')) {
      updated={...q,reading:'がっ'};
      archiveNote='訂正前の記録です。「学校」は「がっこう」と読みます。';
    } else if (['k5-reading-895','k6-reading-891'].includes(q.id) && q.target==='易' &&
        q.answer==='やす' && q.before?.endsWith('た') && q.after?.startsWith('なので')) {
      updated={...q,after:'いので'+q.after.slice('なので'.length)};
      archiveNote='訂正前の記録です。「た易い」と書くため、訂正版には送り仮名の「い」があります。';
    } else if (q.sectionId==='radical-writing' && /^k9-radical-pair-池[海活汽]$/u.test(q.id)) {
      revisedPart=q.items?.findIndex(p=>p.answer==='池' && p.before==='電' && !p.after && p.reading==='いけ');
      if (!(revisedPart>=0)) return [q];
      updated={...q,items:q.items.map((part,i)=>i===revisedPart?{...part,reading:'ち'}:part)};
      archiveNote='訂正前の記録です。「電池」は「でんち」と読みます。';
    } else return [q];
    const id=q.id+'-r2';
    return [
      {...q,examLegacy:true,practiceOnly:true,supersededBy:id,archiveNote},
      {...updated,id,supersedes:q.id,revisedPart},
    ];
  });
  return {...bank,questions};
}
