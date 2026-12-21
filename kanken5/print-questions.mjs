// Reviewed selections from the app's own original question bank; no official exam contents.
const reading = [ [907, 961, 972, 1178, 1214, 1233, 1276, 1327], [1188, 1200, 1219, 1251, 1267, 1270, 1356, 1387] ];
const writing = [ [1172, 1347, 1249, 1308, 1341, 1390, 1206, 1187], [888, 1112, 1217, 1278, 1318, 1352, 1368, 1387] ];

export function worksheet(bank, set) {
  const index = Number(set) - 1;
  if (bank.kankenGrade !== 5 || ![0, 1].includes(index)) throw Error('Unknown worksheet');
  const questions = new Map(bank.questions.map(question => [question.id, question]));
  function select(section, ids) {
    return ids.map(number => {
      const id = 'k5-' + section + '-' + number;
      const question = questions.get(id);
      const isReading = section === 'reading';
      if (!question || question.focusGrade !== 6 || question.sectionId !== section ||
          question.type !== (isReading ? 'reading-choice' : 'handwriting') ||
          !question.answer || !(isReading ? question.target : question.reading) ||
          (!isReading && question.boxes !== [...question.answer].length)) {
        throw Error('Invalid worksheet question: ' + id);
      }
      return question;
    });
  }
  return {reading: select('reading', reading[index]), writing: select('sentence-writing', writing[index])};
}
