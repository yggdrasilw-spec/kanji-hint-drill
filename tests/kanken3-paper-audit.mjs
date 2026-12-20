import {normalizeReading} from '../reading.mjs';

export const parts = q => q.items ? q.items.map(part=>({...part,id:q.id,sectionId:q.sectionId})) : [q];
export const han = text => text.match(/\p{Unified_Ideograph}/gu) || [];
export const exact = value => normalizeReading(value ?? '').replace(/[\p{P}\p{S}\p{Z}\s]/gu,'');

export function around(before,char,after) {
  const left = before.match(/\p{Unified_Ideograph}+$/u)?.[0] || '';
  const right = after.match(/^\p{Unified_Ideograph}+/u)?.[0] || '';
  return left+char+right;
}

export function vocabulary(q) {
  if (q.lessonWord || q.idiomWord) return [q.lessonWord || q.idiomWord];
  if (q.words) return q.words.map(word=>word.replace('□',q.answer));
  switch (q.sectionId) {
    case 'reading': return [q.target];
    case 'homophone': return [around(q.before,q.answer,q.after)];
    case 'structure': return [q.word];
    case 'relations': return [q.word,q.before.split(' ― ')[1]+q.answer+q.after];
    case 'correction': {
      const [before,after] = q.word.split(q.answer[0]);
      return [around(before,q.answer[1],after)];
    }
    case 'okurigana': return [q.answer+q.kanaTail];
    case 'sentence-writing': return [q.word];
    default: return [];
  }
}

export function context(q) {
  if (['relations','structure','kanji-identification','radical-pair'].includes(q.sectionId)) return '';
  if (q.sectionId==='correction') return exact(q.word.replace(q.answer[0],q.answer[1]));
  const target = q.type==='reading-choice' ? q.target :
    q.sectionId==='okurigana' ? q.answer+q.kanaTail : q.answer;
  return exact([q.before,target,q.after].join(''));
}

export function near(a,b) {
  const limit = Math.floor(.2*Math.max(a.length,b.length));
  if (Math.min(a.length,b.length)<12 || Math.abs(a.length-b.length)>limit) return false;
  let previous = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const row = [i];
    for (let j=1;j<=b.length;j++) {
      row[j] = Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
    }
    if (Math.min(...row)>limit) return false;
    previous = row;
  }
  return previous[b.length]<=limit;
}
