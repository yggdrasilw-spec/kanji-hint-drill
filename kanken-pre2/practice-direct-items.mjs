import {reading,writing} from './items.mjs';

// Put only the tested character in the answer slot. Kana that follows the
// character stays in the sentence, so word recognition adds no character credit.
export function directCharacterPractice(source, practice, firstSet, prefix = 'direct-review') {
  let readIndex = 0, writeIndex = 0;
  return source.trim().split('\n').flatMap(line=>{
    const [char,kana,readContext,writeContext] = line.split('|');
    const key = prefix+'-'+char.codePointAt(0).toString(16);
    const fields = {targetChar:char,focusKind:'character',focusReading:kana};
    return [
      ...(readContext ? [practice('reading',key,firstSet+Math.floor(readIndex++/10),reading([char,kana,readContext],fields))] : []),
      ...(writeContext ? [practice('sentence-writing',key,firstSet+Math.floor(writeIndex++/10),writing([char,kana,writeContext],fields))] : []),
    ];
  });
}
