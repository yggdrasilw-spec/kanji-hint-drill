export function assessmentMark(row,mark) {
  if (row.assisted) return 'assisted';
  if (typeof mark.manual==='boolean') return mark.manual?'correct':'wrong';
  if (mark.status==='review'||mark.status==='unavailable') return 'pending';
  return ['correct','wrong','blank'].includes(mark.status)?mark.status:'pending';
}

export function assessmentSections(result) {
  const sections = {};
  for (const row of result.rows) {
    const counts = sections[row.sectionId] ??= {correct:0,wrong:0,blank:0,pending:0,assisted:0};
    for (const mark of row.marks) counts[assessmentMark(row,mark)]++;
  }
  return sections;
}

export function assessmentText(count) {
  if (!count) return '未出題';
  const answered = count.correct + count.wrong;
  const rate = answered ? Math.round(100*count.correct/answered)+'%（'+count.correct+'/'+answered+'）' : '確定した解答なし';
  return rate + [
    count.blank ? '未解答 '+count.blank : '',
    count.pending ? '採点待ち '+count.pending : '',
    count.assisted ? '支援あり '+count.assisted : ''
  ].filter(Boolean).map(label=>'・'+label).join('');
}
