import {build} from './build.mjs';
import {authored} from './specialist-source.mjs';
import {holdWords} from './specialist-evidence.mjs';

export const specialistPractice = authored.filter(row=>!Object.hasOwn(holdWords,row.word))
  .flatMap(({id,word,kana,anchor,sense,readContext,writeContext,note},index)=>{
    const fields = {
      set:13+Math.floor(index/10),practiceWord:word,lexicalPair:id,specialistAnchor:anchor,
      specialistSense:sense,
    };
    return [
      ...build('practice-specialist-r','reading',[id,word,kana,readContext,note].join('|'))
        .map(question=>({...question,...fields})),
      ...build('practice-specialist-w','sentence-writing',[id,word,kana,writeContext,note].join('|'))
        .map(question=>({...question,...fields})),
    ];
  });
