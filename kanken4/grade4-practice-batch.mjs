// Columns: target, model reading, reading context, writing cue,
// writing context, and short explanations for the two independent questions.
export function practiceBatch(set, text) {
  return text.trim().split('\n').flatMap(line => {
    const [targetChar, readings, readBefore, readAfter, reading, writeBefore, writeAfter, readNote, writeNote] = line.trim().split('|');
    const [answer,...acceptedReadings] = readings.split('、');
    const code = targetChar.codePointAt(0).toString(16);
    const common = {gradeId:'4',set,targetChar};
    const questions=[];
    if (answer) questions.push({...common,id:`k4-x${set}-r-${code}`,sectionId:'reading',type:'reading-choice',target:targetChar,
        targetReading:answer,answer,acceptedReadings,before:readBefore,after:readAfter,explanation:readNote});
    if (reading) questions.push({...common,id:`k4-x${set}-w-${code}`,sectionId:'sentence-writing',type:'handwriting',answer:targetChar,
        targetReading:reading,boxes:1,reading,before:writeBefore,after:writeAfter,explanation:writeNote});
    return questions;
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

// Columns for one form: target, kana, text before/after, note, Joyo reading.
export function reviewedPracticeSection(set, sectionId, text) {
  const rows=text.trim().split('\n').map(line=>{
    const [char,kana,before,after,note,official]=line.split('|');
    return (sectionId==='reading' ?
      [char,kana,before,after,'','','',note,'',official,''] :
      [char,'','','',kana,before,after,'',note,'',official]).join('|');
  });
  return reviewedPracticeBatch(set,rows.join('\n'));
}
