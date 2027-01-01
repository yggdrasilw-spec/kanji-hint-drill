import {selectScope} from '../../core.mjs';
import {practiceTargets} from './kanken-practice-content.mjs';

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

export function isUnitPracticeQuestion(question) {
  return question.unitDedicated || question.unitDedicatedReading || question.unitDedicatedWriting;
}

export function dedicatedUnitPractice(pool, curriculum, schoolGrade, unitId) {
  const unit = curriculum.grades.filter(grade => grade.grade <= schoolGrade)
    .flatMap(grade => grade.units).find(item => item.id === unitId);
  const current = [];
  const review = [];
  if (!unit) return {current,review};
  const newChars = new Set(unit.newCharacters.map(item => item.text));
  const dedicated = pool.filter(q => isUnitPracticeQuestion(q) || q.wholeGradeReading || q.wholeGradeWriting || q.ownerGrade);
  for (const q of questionsThrough(dedicated,curriculum,schoolGrade,unitId)) {
    const tier = practiceTargets(q).some(char => newChars.has(char)) ? current : review;
    tier.push(q);
  }
  return {current,review};
}
