import {newCharacterPrompts} from './practice-literacy-new.mjs';
import {remainingCharacterPrompts} from './practice-direct-finish.mjs';
import * as roundFive from './practice-coverage-r5.mjs';
import * as roundFour from './practice-coverage-r4.mjs';
import {examPracticeSets} from '../kanken-pre2/practice-exam-items.mjs';
import * as roundThree from './practice-coverage-r3.mjs';
import {directCharacterPractice} from '../kanken-pre2/practice-direct-items.mjs';
import {direct,idioms} from './practice-coverage-round.mjs';
import {correction,okurigana,onkun,radical,reading,relations,structure,writing} from '../kanken-pre2/items.mjs';
import {firstContextsA} from './practice-first-a.mjs';
import {firstContextsB} from './practice-first-b.mjs';
import {firstContextsC} from './practice-first-c.mjs';
import {secondContextsA} from './practice-second-a.mjs';
import {secondContextsB} from './practice-second-b.mjs';
import {secondContextsC} from './practice-second-c.mjs';
import {secondContextsD} from './practice-second-d.mjs';
import {secondContextsE} from './practice-second-e.mjs';
import {secondContextsF} from './practice-second-f.mjs';
import {secondContextsG} from './practice-second-g.mjs';
import {lexicalDepth} from './practice-lexical.mjs';
import {extras,formatDepth} from './practice-formats.mjs?v=format-depth-1';
import {fourKanji,question} from './items.mjs';

const practice = (section,key,set,fields)=>question(section,key,{...fields,practiceOnly:true,set});

function contextualQuestions(source,setOffset,series) {
  return source.trim().split('\n').flatMap((line,index)=>{
    const [targetChar,word,kana,focus,readContext,writeContext,note,alternates] = line.split('|');
    const focusKind = focus.startsWith('語:') ? 'word' : 'character';
    const focusReading = focus.replace(/^語:/u,'');
    const key = series+'-'+targetChar.codePointAt(0).toString(16);
    const set = setOffset+Math.floor(index/12);
    const tags = {
      targetChar,focusKind,focusReading,lessonWord:word,
      explanation:word+'（'+[kana,alternates].filter(Boolean).join('、')+'）'+(note ? '。'+note : ''),
    };
    const [answer] = word.match(/^\p{Unified_Ideograph}+/u) || [];
    if (!answer?.includes(targetChar)) throw Error('書き取りの対象字を確認してください。 '+line);
    const tail = word.slice(answer.length);
    if (tail && !kana.endsWith(tail)) throw Error('読みと送り仮名を確認してください。 '+line);
    const writeKana = tail ? kana.slice(0,-tail.length) : kana;
    return [
      practice('reading',key,set,reading([word,kana,readContext,alternates?.split('、')],tags)),
      practice('sentence-writing',key,set,writing([answer,writeKana,writeContext.replace('□','□'+tail)],tags)),
    ];
  });
}
const supplemental = [
  ['onkun',extras.onkun.map(onkun)],
  ['radical-pair',extras.radical.map(radical)],
  ['structure',extras.structure.map(structure)],
  ['four-kanji',fourKanji(extras.idioms,'practice-idioms-1')],
  ['relations',relations(extras.relations).map(q=>({...q,kanaBank:q.sharedKanaBank}))],
  ['homophone',extras.homophones.map(rows=>({items:rows.map(row=>writing(row))}))],
  ['correction',extras.correction.map(correction)],
  ['okurigana',extras.okurigana.map(okurigana)],
];
const formatDepthRows = [
  ['homophone',formatDepth.homophones.map(rows=>({items:rows.map(row=>writing(row))}))],
  ['correction',formatDepth.correction.map(correction)],
  ['okurigana',formatDepth.okurigana.map(okurigana)],
];
export const practiceItems = [
  ...contextualQuestions(firstContextsA,1,'first-a'),
  ...contextualQuestions(firstContextsB,7,'first-b'),
  ...contextualQuestions(firstContextsC,13,'first-c'),
  ...contextualQuestions(secondContextsA,21,'second-a'),
  ...contextualQuestions(secondContextsB,24,'second-b'),
  ...contextualQuestions(secondContextsC,26,'second-c'),
  ...contextualQuestions(secondContextsD,29,'second-d'),
  ...contextualQuestions(secondContextsE,33,'second-e'),
  ...contextualQuestions(secondContextsF,37,'second-f'),
  ...contextualQuestions(secondContextsG,41,'second-g'),
  ...supplemental.flatMap(([section,items])=>items.map((fields,index)=>practice(section,'format-'+(index+1),1,fields))),
  ...lexicalDepth.structure.map((row,index)=>practice('structure','lexical-'+(index+1),2+Math.floor(index/5),structure(row))),
  ...[lexicalDepth.opposites,lexicalDepth.synonyms].flatMap((rows,set)=>relations(rows).map((q,index)=>
    practice('relations','lexical-'+(set+1)+'-'+(index+1),set+2,{...q,kanaBank:q.sharedKanaBank}))),
  ...formatDepthRows.flatMap(([section,items])=>items.map((fields,index)=>practice(section,'format-depth-'+(index+1),2,fields))),
  ...directCharacterPractice(direct,practice,46),
  ...fourKanji(idioms,'practice-coverage-idioms').map((row,index)=>practice('four-kanji','coverage-round-'+(index+1),2,{...row,practiceInOrder:true})),
  ...directCharacterPractice(roundThree.direct,practice,50,'r3-direct'),
  ...examPracticeSets(roundThree,practice,{onkun:2,homophone:3,okurigana:3,correction:3}),
  ...directCharacterPractice(roundFour.direct,practice,56,'r4-direct'),
  ...examPracticeSets(roundFour,practice,{onkun:3,homophone:4,okurigana:4,correction:4},'r4-exam'),
  ...directCharacterPractice(roundFive.direct,practice,63,'r5-direct'),
  ...directCharacterPractice(newCharacterPrompts,practice,74,'new-direct'),
  ...directCharacterPractice(remainingCharacterPrompts,practice,76,'direct-finish'),
];
