import {build} from './build.mjs';
import {authored} from './specialist-source.mjs';
import {holdWords} from './specialist-evidence.mjs';

export function buildSpecialistPractice(rows,firstSet,idPrefix='') {
  return rows.flatMap(({id,word,kana,anchor,sense,readContext,writeContext,note,acceptedReadings},index)=>{
    const fields = {
      set:firstSet+Math.floor(index/10),practiceWord:word,lexicalPair:idPrefix+id,specialistAnchor:anchor,
      specialistSense:sense,
    };
    return [
      ...build('practice-specialist-r','reading',[idPrefix+id,word,kana,readContext,note].join('|'))
        .map(question=>({...question,...fields,acceptedReadings})),
      ...build('practice-specialist-w','sentence-writing',[idPrefix+id,word,kana,writeContext,note].join('|'))
        .map(question=>({...question,...fields})),
    ];
  });
}

export const specialistPractice = buildSpecialistPractice(
  authored.filter(row=>!Object.hasOwn(holdWords,row.word)),13,
);
