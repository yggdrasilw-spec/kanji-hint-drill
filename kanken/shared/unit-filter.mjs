import {selectScope} from '../../core.mjs';

export function unitsFor(curriculum, schoolGrade) {
  return curriculum.grades.find(grade => grade.grade === schoolGrade)?.units || [];
}

export function questionsThrough(questions, curriculum, schoolGrade, unitId) {
  if (!unitId) return questions;
  const units = unitsFor(curriculum, schoolGrade);
  const index = units.findIndex(unit => unit.id === unitId);
  const chars = new Set(selectScope(curriculum, schoolGrade, units.slice(0,index + 1).map(unit => unit.id)));
  return questions.filter(question => question.targetChars.every(char => chars.has(char)));
}

