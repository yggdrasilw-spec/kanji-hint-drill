// Columns: target, model reading, reading context, writing cue,
// writing context, and short explanations for the two independent questions.
export function practiceBatch(set, text) {
  return text.trim().split('\n').flatMap(line => {
    const [targetChar, readings, readBefore, readAfter, reading, writeBefore, writeAfter, readNote, writeNote] = line.trim().split('|');
    const [answer,...acceptedReadings] = readings.split('、');
    const code = targetChar.codePointAt(0).toString(16);
    const common = {gradeId:'4',set,targetChar};
    return [
      {...common,id:`k4-x${set}-r-${code}`,sectionId:'reading',type:'reading-choice',target:targetChar,
        targetReading:answer,answer,acceptedReadings,before:readBefore,after:readAfter,explanation:readNote},
      {...common,id:`k4-x${set}-w-${code}`,sectionId:'sentence-writing',type:'handwriting',answer:targetChar,
        targetReading:reading,boxes:1,reading,before:writeBefore,after:writeAfter,explanation:writeNote},
    ];
  });
}

// The last two columns identify the complete Joyo readings behind the
// displayed kana, including dictionary endings and unvoiced forms.
export function reviewedPracticeBatch(set, text) {
  const rows = text.trim().split('\n').map(line => line.split('|'));
  const readings = new Map(rows.map(row => [row[0],row.slice(9)]));
  const questions = practiceBatch(set,rows.map(row => row.slice(0,9).join('|')).join('\n'));
  return questions.map(q => ({
    ...q,officialReading:readings.get(q.targetChar)[q.type==='reading-choice' ? 0 : 1],
  }));
}
