import {newCharacterPrompts} from './practice-literacy-new.mjs';
import {remainingCharacterPrompts} from './practice-direct-finish.mjs';
import * as roundFive from './practice-coverage-r5.mjs';
import * as roundFour from './practice-coverage-r4.mjs';
import {examPracticeSets} from './practice-exam-items.mjs';
import * as roundThree from './practice-coverage-r3.mjs';
import {directCharacterPractice} from './practice-direct-items.mjs';
import {direct,idioms,relationRows} from './practice-coverage-round.mjs';
import {coreA} from './practice-core-a.mjs';
import {coreB} from './practice-core-b.mjs';
import {secondContexts} from './practice-second-context.mjs';
import {moreContexts} from './practice-more-contexts.mjs';
import {extraSpelling} from './practice-spelling.mjs';
import {extras} from './practice-extras.mjs';
import {correction,fourKanji,okurigana,onkun,question,radical,reading,relations,structure,writing} from './items.mjs';

const practice = (section,id,set,fields) => question(section,id,{...fields,practiceOnly:true,set});
function contextualQuestions(source,setOffset,series) {
  return source.trim().split('\n').flatMap((line,index)=>{
    const [targetChar,word,kana,focusReading,readContext,writeContext,note] = line.split('|');
    const key = series+'-'+targetChar.codePointAt(0).toString(16);
    const set = setOffset+Math.floor(index/12);
    const tags = {targetChar,focusReading,lessonWord:word,explanation:word+'（'+kana+'）'+(note ? '。'+note : '')};
    const [answer] = word.match(/^\p{Unified_Ideograph}+/u) || [];
    if (!answer?.includes(targetChar)) throw Error('書き取りの対象字を確認してください。 '+line);
    const tail = word.slice(answer.length);
    if (tail && !kana.endsWith(tail)) throw Error('読みと送り仮名を確認してください。 '+line);
    const writeKana = tail ? kana.slice(0,-tail.length) : kana;
    return [
      practice('reading',key,set,reading([word,kana,readContext],tags)),
      practice('sentence-writing',key,set,writing([answer,writeKana,writeContext.replace('□','□'+tail)],tags)),
    ];
  });
}
const core = [...contextualQuestions(coreA,1,'core'),...contextualQuestions(coreB,15,'core')];
const supplemental = [
  ['reading',extras.reading.map(([word,kana,context,targetChar,focusReading])=>
    reading([word,kana,context],{targetChar,focusReading,lessonWord:word}))],
  ['sentence-writing',extras.writing.map(([word,kana,context,targetChar,focusReading])=>
    writing([word,kana,context],{targetChar,focusReading,lessonWord:word}))],
  ['onkun',extras.onkun.map(onkun)],
  ['radical-pair',extras.radical.map(radical)],
  ['structure',extras.structure.map(structure)],
  ['four-kanji',fourKanji(extras.idioms)],
  ['relations',relations(extras.relations).map(q=>({...q,kanaBank:q.sharedKanaBank}))],
  ['homophone',extras.homophones.map(rows=>({items:rows.map(row=>writing(row))}))],
  ['correction',extras.correction.map(correction)],
  ['okurigana',extras.okurigana.map(okurigana)],
];
export const practiceItems = [
  ...core,
  ...supplemental.flatMap(([section,items])=>{
    const set = Math.max(0,...core.filter(q=>q.sectionId===section).map(q=>q.set))+1;
    return items.map((fields,index)=>practice(section,'extension-'+(index+1),set,fields));
  }),
  ...extraSpelling.correction.map((fields,index)=>practice('correction','spelling-'+(index+1),2+Math.floor(index/6),correction(fields))),
  ...extraSpelling.okurigana.map(([answer,stem,tail,word,explanation],index)=>
    practice('okurigana','spelling-'+(index+1),2+Math.floor(index/6),{...okurigana([answer,stem,tail,word]),explanation})),
  ...contextualQuestions(secondContexts,30,'context2'),
  ...contextualQuestions(moreContexts,32,'context3'),
  ...directCharacterPractice(direct,practice,39),
  ...fourKanji(idioms).slice(0,15).map((row,index)=>practice('four-kanji','coverage-round-'+(index+1),2,{...row,practiceInOrder:true})),
  ...relations(relationRows).map((row,index)=>practice('relations','coverage-round-'+(index+1),2,
    {...row,practiceInOrder:true,kanaBank:row.sharedKanaBank,explanation:relationRows[index][4]})),
  ...directCharacterPractice(roundThree.direct,practice,43,'r3-direct'),
  ...examPracticeSets(roundThree,practice,{onkun:2,homophone:2,okurigana:4,correction:4}),
  ...directCharacterPractice(roundFour.direct,practice,49,'r4-direct'),
  ...examPracticeSets(roundFour,practice,{onkun:3,homophone:3,okurigana:5,correction:5},'r4-exam'),
  ...directCharacterPractice(roundFive.direct,practice,59,'r5-direct'),
  ...directCharacterPractice(newCharacterPrompts,practice,70,'new-direct'),
  ...directCharacterPractice(remainingCharacterPrompts,practice,73,'direct-finish'),
];
