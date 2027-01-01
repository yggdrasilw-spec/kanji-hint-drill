import {normalizeReading} from '../reading.mjs';

export const han = text => typeof text === 'string' ? text.match(/\p{Unified_Ideograph}/gu) || [] : [];
export const normalized = text => normalizeReading(text ?? '').replace(/[\p{P}\p{S}\p{Z}\s]/gu,'');
const kana = text => typeof text === 'string' && /^[ぁ-ゖー]+$/u.test(normalizeReading(text));

export function validateGrade4Questions(questions,scope,paths) {
  const issues = [];
  const ids = new Set(), contexts = new Set();
  const parts = questions.flatMap(q=>q.items ? q.items.map((part,i)=>({
    ...part,id:q.id+'-'+(i+1),gradeId:q.gradeId,explanation:q.explanation,
  })) : [q]);
  for (const q of parts) {
    const prompt = [q.before,q.target || q.idiomWord,q.after,q.word].filter(Boolean).join('');
    const key = normalized(prompt);
    const radicalShapes = q.sectionId === 'radical-pair' && q.radicalAnswerForm === 'shape';
    const fields = radicalShapes ? [prompt] : [prompt,q.answer,...(q.choices || [])];
    const outside = [...new Set(fields.flatMap(han).filter(char => !scope.has(char)))];
    if (outside.length) issues.push(q.id+' 配当外 '+outside.join(''));
    if (!q.explanation || !key || ids.has(q.id) || contexts.has(key) || q.gradeId !== '4') {
      issues.push(q.id+' ID・文脈・解説を確認');
    }
    if (q.type === 'reading-choice') {
      const readings = [q.answer,...(q.acceptedReadings || [])];
      if (!q.target || readings.some(answer => !kana(answer)) ||
          new Set(readings.map(normalized)).size !== readings.length) issues.push(q.id+' 読みを確認');
    } else if (q.type === 'handwriting') {
      const letters = han(q.answer);
      if (letters.length !== q.boxes || letters.join('') !== q.answer || letters.some(char => !paths(char).length)) {
        issues.push(q.id+' 解答欄・筆順データを確認');
      }
      if (q.slotIndices && (han(q.idiomWord).length !== 4 ||
          new Set(q.slotIndices).size !== q.slotIndices.length ||
          q.slotIndices.some((position,i) => han(q.idiomWord)[position] !== letters[i]) ||
          q.slotIndices.length !== q.boxes)) issues.push(q.id+' 四字熟語の解答欄を確認');
      if (q.kanaTail && (!kana(q.kanaTail) || (q.acceptedKanaTails || []).some(tail => !kana(tail)))) {
        issues.push(q.id+' 送り仮名を確認');
      }
    } else if (q.type === 'choice-generic') {
      const choices = q.choices.map(normalized);
      if (radicalShapes && q.choices.some(choice=>Array.from(choice).length!==1)) issues.push(q.id+' 部首の形を確認');
      if (new Set(choices).size !== choices.length || choices.filter(value => value === normalized(q.answer)).length !== 1) {
        issues.push(q.id+' 選択肢の正答を確認');
      }
    } else issues.push(q.id+' 問題形式を確認');
    ids.add(q.id);
    contexts.add(key);
  }
  if (issues.length) throw Error(issues.join('\n'));
}
