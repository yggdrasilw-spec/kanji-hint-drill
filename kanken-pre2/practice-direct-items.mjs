import {reading,writing} from './items.mjs';

// Put only the tested character in the answer slot. Kana that follows the
// character stays in the sentence, so word recognition adds no character credit.
export function directCharacterPractice(source, practice, firstSet) {
  return source.trim().split('\n').flatMap((line,index)=>{
    const [char,kana,readContext,writeContext] = line.split('|');
    const key = 'direct-review-'+char.codePointAt(0).toString(16);
    const set = firstSet+Math.floor(index/10);
    const fields = {targetChar:char,focusKind:'character',focusReading:kana};
    return [
      practice('reading',key,set,reading([char,kana,readContext],fields)),
      practice('sentence-writing',key,set,writing([char,kana,writeContext],fields)),
    ];
  });
}
