export function inventory(characters, questions) {
  const rows = new Map([...characters].map(char=>[char,{char,reading:[],writing:[]}]));
  for (const question of questions) {
    const form = {reading:'reading','sentence-writing':'writing'}[question.sectionId];
    if (!form || question.examOnly || question.retired || question.examLegacy) continue;
    const target = form==='reading' ? question.target : question.answer;
    for (const char of new Set(target)) {
      const row = rows.get(char);
      if (row) row[form].push({
        id:question.id,word:question.lessonWord || target,set:question.set,
        wordReading:question.lessonReading || (form==='reading' ? question.answer :
          question.reading + (question.lessonWord?.slice(question.answer.length) || '')),
        context:question.before+'【'+target+'】'+question.after,
        focus:question.targetChar===char,
        officialReading:question.targetChar===char ? question.officialReading || null : null,
      });
    }
  }
  return [...rows.values()].map(row=>({...row,missing:['reading','writing'].filter(form=>!row[form].length)}));
}
