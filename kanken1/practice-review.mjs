export function nextFormatQuestion(question,pool) {
  const candidates=pool.filter(candidate=>
    candidate.id !== question.id &&
    candidate.sectionId === question.sectionId &&
    candidate.reviewKind === question.reviewKind &&
    (!question.passageId || candidate.passageId !== question.passageId)
  );
  const target=question.type==='handwriting' ? question.answer : question.target;
  return candidates.find(candidate=>candidate.practiceWord===target && target &&
    (question.type==='handwriting' ? candidate.reading===question.reading : candidate.answer===question.answer)) || candidates[0];
}

export function counterpartTarget(question) {
  const parts=question.items || [question];
  for (const [index,part] of parts.entries()) {
    const wrote=part.type==='handwriting';
    const character=wrote ? part.answer : part.target;
    const reading=wrote ? part.reading : part.answer;
    const word=Boolean(part.lexicalPair);
    if (!(word || /^\p{Unified_Ideograph}$/u.test(character)) || !reading) continue;
    const sectionId=wrote ? 'reading' : 'sentence-writing';
    const unit=word && [...character].length>1 ? '語' : '字';
    const label='同じ'+unit+(wrote ? 'の読みを練習' : 'の書き取りを練習');
    return {character,reading,sectionId,label,index,lexicalPair:part.lexicalPair};
  }
}

export function counterpartPractice(target,pool) {
  return pool.find(candidate=>candidate.practiceWord===target.character &&
    candidate.sectionId===target.sectionId && (!target.lexicalPair || candidate.lexicalPair===target.lexicalPair) &&
    (candidate.type==='handwriting' ? candidate.reading : candidate.answer)===target.reading);
}
