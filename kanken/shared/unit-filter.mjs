import {selectScope} from '../../core.mjs';

export function unitsFor(curriculum, schoolGrade) {
  return curriculum.grades.find(grade => grade.grade === schoolGrade)?.units || [];
}

export function questionsThrough(questions, curriculum, schoolGrade, unitId) {
  if (!unitId) return questions;
  const units = curriculum.grades.filter(grade => grade.grade <= schoolGrade).flatMap(grade =>
    grade.units.map(unit => ({...unit,schoolGrade:grade.grade})));
  const index = units.findIndex(unit => unit.id === unitId);
  const past = units.slice(0,index + 1);
  const chars = new Set(curriculum.grades.filter(grade => grade.grade <= schoolGrade).flatMap(grade =>
    selectScope(curriculum,grade.grade,past.filter(unit => unit.schoolGrade === grade.grade).map(unit => unit.id))));
  return questions.filter(question => question.targetChars.every(char => chars.has(char)));
}
