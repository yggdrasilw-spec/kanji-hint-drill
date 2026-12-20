import {expansionSource} from './practice-expansion-source.mjs';

const katakana = text => text.replace(/[ぁ-ゖ]/gu,char=>String.fromCharCode(char.charCodeAt(0)+96));

export function buildPractice(source,pool = 'p2') {
  const questions = [];
  let set, targetChar;
  for (const line of source.trim().split('\n')) {
    if (line.startsWith('@')) {
      set = Number(line.slice(1));
      continue;
    }
    if (!line.includes('|')) {
      targetChar = line;
      continue;
    }
    const fields = line.split('|');
    if (fields.length!==7) throw Error('練習問題の列数 '+line);
    const [slot,officialReading,word,reading,focusReading,before,after] = fields;
    const focusKind = officialReading==='熟字訓' ? '語' : /^[ァ-ヶ]/u.test(officialReading) ? '音' : '訓';
    const item = {
      id:`k3-${pool}-${targetChar.codePointAt(0).toString(16)}-${slot}`,gradeId:'3',practiceOnly:true,
      set,targetChar,officialReading,focusKind,focusReading,lessonWord:word,lessonReading:reading,
      before,after,explanation:`${word}（${reading}）`,
    };
    if (slot==='w' || slot==='w2') {
      const [answer] = word.match(/^\p{Unified_Ideograph}+/u);
      const tail = word.slice(answer.length);
      const stem = reading.slice(0,reading.length-tail.length);
      if (!answer.includes(targetChar) || !reading.endsWith(tail) || !/^[ぁ-ゖ]*$/u.test(tail)) {
        throw Error('書き取りの出題範囲 '+item.id);
      }
      questions.push({...item,sectionId:'sentence-writing',type:'handwriting',answer,boxes:[...answer].length,
        target:katakana(stem),reading:stem,after:tail+after});
    } else {
      questions.push({...item,sectionId:'reading',type:'reading-choice',target:word,answer:reading});
    }
  }
  return questions;
}

export const grade3PracticeExpansion = buildPractice(expansionSource);
