// Load only the selected grade's original question source. No official exam copy or mock session.
import {picks} from './print-picks.mjs';

export const grades = ['10','9','8','7','6','5','4','3','pre2','2','pre1'];

export function gradeInfo(grade) {
  if (!grades.includes(grade)) throw Error('Unknown worksheet grade');
  const title = grade === 'pre1' ? '準1級' : grade === 'pre2' ? '準2級' : grade + '級';
  const folder = 'kanken' + (grade.startsWith('pre') ? '-' : '') + grade;
  return {title, folder, schoolGrade: Number(grade) >= 5 ? 11 - Number(grade) : null};
}

export async function loadQuestions(grade, download = async url => {
  const response = await fetch(url);
  if (!response.ok) throw Error('Question bank could not be loaded');
  return response.json();
}) {
  const {folder, schoolGrade} = gradeInfo(grade);
  if (schoolGrade) {
    const file = grade === '10' ? 'kanken10-questions.json' : 'questions.json';
    const bank = await download(new URL('../' + folder + '/data/' + file, import.meta.url));
    return bank.questions;
  }
  switch (grade) {
    case '4': return (await import('../kanken4/grade4-questions.mjs')).grade4Questions;
    case '3': return (await import('../kanken3/questions.mjs')).grade3Practice;
    case 'pre2': return (await import('../kanken-pre2/practice.mjs')).practiceItems;
    case '2': return (await import('../kanken2/practice.mjs')).practiceItems;
    case 'pre1': return (await import('../kanken-pre1/questions.mjs')).practiceItems;
  }
}

export function worksheet(grade, questions, set) {
  const {schoolGrade} = gradeInfo(grade);
  const ids = picks[grade]?.[Number(set) - 1];
  if (!ids) throw Error('Unknown worksheet set');
  const bank = new Map(questions.map(question => [question.id, question]));
  function resolve(id, reading) {
    const q = bank.get(id);
    const onGrade = grade === '10' ? q?.grade === 1 : !schoolGrade || q?.focusGrade === schoolGrade;
    const section = reading
      ? ['reading', 'outside', 'jukujikun', 'sec1-reading']
      : ['sentence-writing', 'sec7-sentence-write'];
    if (!onGrade || !q || !section.includes(q.sectionId) || !q.answer ||
        (reading ? q.type !== 'reading-choice' || !q.target
          : q.type !== 'handwriting' || !q.reading || q.boxes !== [...q.answer].length)) {
      throw Error('Invalid B4 worksheet question: ' + id);
    }
    return q;
  }
  return {reading:ids[0].map(id=>resolve(id,true)), writing:ids[1].map(id=>resolve(id,false))};
}
