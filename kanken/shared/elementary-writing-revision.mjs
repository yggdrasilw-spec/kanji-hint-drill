const errata=[
  {ids:['k5-sentence-writing-452','k6-sentence-writing-449','k7-sentence-writing-445'],
    answer:'対話',reading:'タイワ',field:'after',extra:'わ'},
  {ids:['k5-sentence-writing-748','k6-sentence-writing-745'],
    answer:'成績',reading:'セイセキ',field:'before',extra:'せい'},
  {ids:['k5-sentence-writing-1335'],answer:'運賃',reading:'ウンチン',field:'after',extra:'ちん'},
];

const byLegacyId=new Map(errata.flatMap(entry=>entry.ids.map(id=>[id,entry])));

export function reviseElementaryWriting(bank) {
  if (![5,6,7].includes(bank.kankenGrade)) return bank;
  const questions=bank.questions.flatMap(q=>{
    const entry=byLegacyId.get(q.id);
    if (!entry || q.type!=='handwriting' || q.sectionId!=='sentence-writing' || q.answer!==entry.answer ||
        q.reading!==entry.reading || q.boxes!==2) return [q];
    const {field,extra}=entry;
    const text=q[field];
    const revised=field==='before' ? text.endsWith(extra) && text.slice(0,-extra.length) :
      text.startsWith(extra) && text.slice(extra.length);
    if (!revised) return [q];
    const id=q.id+'-r2';
    return [
      {...q,examLegacy:true,practiceOnly:true,supersededBy:id,
        archiveNote:'訂正前の記録です。「'+q.answer+'」の外に重複していた「'+extra+'」を、訂正版では取り除きました。'},
      {...q,[field]:revised,id,supersedes:q.id,revisedPart:0},
    ];
  });
  return {...bank,questions};
}
