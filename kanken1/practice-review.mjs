export function nextFormatQuestion(question,pool) {
  return pool.find(candidate=>
    candidate.id !== question.id &&
    candidate.sectionId === question.sectionId &&
    candidate.reviewKind === question.reviewKind &&
    (!question.passageId || candidate.passageId !== question.passageId)
  );
}
